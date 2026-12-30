package welcome

import (
	"encoding/json"
	"net/http"
	"regexp"
	"strings"
	"time"

	"app/models"

	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

func ensureActiveUser(r *web.Request) (*models.User, *web.Response) {
	user := models.CurrentUser(r)
	if user == nil {
		return nil, web.Abort(http.StatusUnauthorized)
	}
	active, err := db.SelectOne[bool](
		r,
		"select coalesce((select active from rail_account_status where user_id=?), true)",
		user.ID,
	)
	if err != nil {
		return nil, web.Fail(err)
	}
	if !active {
		_ = auth.Logout(r)
		return nil, web.Abort(http.StatusForbidden)
	}
	return user, nil
}

type Filters struct {
	Origin      string `json:"origin"`
	Destination string `json:"destination"`
	Date        string `json:"date"`
	Count       int    `json:"count"`
	Trip        int64  `json:"trip"`
}

type Station struct {
	Code   string `json:"code"`
	Name   string `json:"name"`
	Active bool   `json:"active"`
}

type Trip struct {
	ID          int64  `json:"id"`
	Train       string `json:"train"`
	Origin      string `json:"origin"`
	Destination string `json:"destination"`
	Departure   string `json:"departure"`
	Arrival     string `json:"arrival"`
	Fare        int    `json:"fare"`
	Free        int    `json:"free"`
}

type Seat struct {
	Label  string `json:"label"`
	Status string `json:"status"`
}

type Booking struct {
	ID               string `json:"id"`
	Train            string `json:"train"`
	Status           string `json:"status"`
	Total            int64  `json:"total"`
	Deadline         string `json:"deadline"`
	Refund           int64  `json:"refund"`
	EstimatedRefund  int64  `json:"estimated_refund"`
	DeadlineUnix     int64  `json:"deadline_unix"`
	CanCancel        bool   `json:"can_cancel"`
	PaymentReference string `json:"payment_reference"`
	PaymentMethod    string `json:"payment_method"`
	PaidAt           string `json:"paid_at"`
	Origin           string `json:"origin"`
	Destination      string `json:"destination"`
}

type PaymentEvent struct {
	ID          int64  `json:"id"`
	Reservation string `json:"reservation"`
	Method      string `json:"method"`
	Outcome     string `json:"outcome"`
	Amount      int64  `json:"amount"`
	Reason      string `json:"reason"`
	Created     string `json:"created"`
}

type Ticket struct {
	Token       string `json:"token"`
	Train       string `json:"train"`
	Passenger   string `json:"passenger"`
	Seat        string `json:"seat"`
	Status      string `json:"status"`
	Trip        int64  `json:"trip"`
	Origin      string `json:"origin"`
	Destination string `json:"destination"`
	Departure   string `json:"departure"`
	Arrival     string `json:"arrival"`
}

type InspectorTrip struct {
	ID          int64  `json:"id"`
	Train       string `json:"train"`
	Origin      string `json:"origin"`
	Destination string `json:"destination"`
	Departure   string `json:"departure"`
}

type InspectionRecord struct {
	ID        int64  `json:"id"`
	Trip      int64  `json:"trip"`
	Train     string `json:"train"`
	TicketRef string `json:"ticket_ref"`
	Outcome   string `json:"outcome"`
	Created   string `json:"created"`
}

var uuidPattern = regexp.MustCompile(
	`(?i)^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`,
)

const searchSQL = `
	select s.id,s.train,s.origin,s.destination,s.fare,
	    to_char(s.departs at time zone a.timezone,'DD Mon YYYY HH24:MI') as departure,
	    to_char(s.arrives at time zone b.timezone,'DD Mon YYYY HH24:MI') as arrival,
	    count(k.label) as free
	from schedules s
	join stations a on a.code=s.origin
	join stations b on b.code=s.destination
	join schedule_seats k on k.schedule_id=s.id
	left join reservations held on held.id=k.holder
	cross join rail_settings cfg
	where s.status='SCHEDULED'
	  and a.active
	  and b.active
	  and (
	    k.holder is null or
	    (held.status='PENDING_PAYMENT' and held.expires<=now())
	  )
	  and s.departs > now()+make_interval(mins=>cfg.booking_cutoff_minutes)
	  and (nullif(?,'') is null or s.origin=?)
	  and (nullif(?,'') is null or s.destination=?)
	  and (
	      nullif(?,'') is null or
	      (s.departs at time zone a.timezone)::date=nullif(?,'')::date
	  )
	group by s.id,a.timezone,b.timezone
	having count(k.label)>=?
	order by s.departs,s.id
	limit 100`

func Show(r *web.Request) *web.Response {
	f := Filters{Count: 1}

	if err := r.QueryInto(&f); err != nil {
		return web.Fail(err)
	}

	var cfg struct {
		MaxPassengers int `json:"max_passengers"`
		FeePercent    int `json:"fee_percent"`
	}
	cfg, err := db.SelectOne[struct {
		MaxPassengers int `json:"max_passengers"`
		FeePercent    int `json:"fee_percent"`
	}](r, "select max_passengers, fee_percent from rail_settings")
	if err != nil {
		return web.Fail(err)
	}
	maximum := cfg.MaxPassengers

	f.Origin = strings.TrimSpace(f.Origin)
	f.Destination = strings.TrimSpace(f.Destination)

	if f.Count < 1 || f.Count > maximum || f.Trip < 0 ||
		(f.Origin != "" && f.Origin == f.Destination) {
		return web.Abort(http.StatusUnprocessableEntity)
	}

	if f.Date != "" {
		if _, err := time.Parse("2006-01-02", f.Date); err != nil {
			return web.Abort(http.StatusUnprocessableEntity)
		}
	}

	stations, err := db.Select[Station](
		r,
		"select code,name,active from stations order by name,code",
	)
	if err != nil {
		return web.Fail(err)
	}

	trips, err := db.Select[Trip](
		r,
		searchSQL,
		f.Origin,
		f.Origin,
		f.Destination,
		f.Destination,
		f.Date,
		f.Date,
		f.Count,
	)
	if err != nil {
		return web.Fail(err)
	}

	seats := []Seat{}
	selected := int64(0)

	for _, trip := range trips {
		if trip.ID == f.Trip {
			selected = trip.ID

			seats, err = db.Select[Seat](r, `
				select k.label,case
				    when k.holder is null or
				        (h.status='PENDING_PAYMENT' and h.expires<=now())
				        then 'AVAILABLE'
				    when h.status='PENDING_PAYMENT' then 'HELD'
				    when h.status='CONFIRMED' then 'BOOKED'
				    else 'UNAVAILABLE'
				end as status
				from schedule_seats k
				left join reservations h on h.id=k.holder
				where k.schedule_id=?
				order by k.label`, selected)

			if err != nil {
				return web.Fail(err)
			}

			break
		}
	}

	user := models.CurrentUser(r)
	bookings := []Booking{}
	tickets := []Ticket{}
	paymentEvents := []PaymentEvent{}
	inspector := false
	admin := false
	operator := false

	if user != nil {
		inspector, err = db.SelectOne[bool](
			r,
			"select exists(select from rail_staff where user_id=? and role='INSPECTOR')",
			user.ID,
		)
		if err != nil {
			return web.Fail(err)
		}

		admin, err = db.SelectOne[bool](
			r,
			"select exists(select from rail_staff where user_id=? and role='ADMIN')",
			user.ID,
		)
		if err != nil {
			return web.Fail(err)
		}

		operator, err = db.SelectOne[bool](
			r,
			"select exists(select from rail_staff where user_id=? and role in ('ADMIN','OPERATOR'))",
			user.ID,
		)
		if err != nil {
			return web.Fail(err)
		}

		bookings, err = db.Select[Booking](r, `
			select r.id::text,
			    coalesce(r.train_snapshot, s.train) as train,
			    coalesce(r.origin_snapshot, s.origin) as origin,
			    coalesce(r.destination_snapshot, s.destination) as destination,
			    case when r.status='PENDING_PAYMENT' and r.expires<=now()
			        then 'EXPIRED' else r.status end as status,
			    r.total,
			    coalesce(f.amount,0) as refund,
			    case when r.status='CONFIRMED'
			        then (r.total*(100-cfg.fee_percent)/100)
			        else 0 end as estimated_refund,
			    to_char(
			        r.expires at time zone 'Asia/Jakarta',
			        'DD Mon YYYY HH24:MI'
			    ) || ' WIB' as deadline,
			    floor(extract(epoch from r.expires))::bigint as deadline_unix,
			    (
			        (r.status='PENDING_PAYMENT' and r.expires>now()) or
			        (
			            r.status='CONFIRMED'
			            and now()<coalesce(r.departs_snapshot, s.departs)-make_interval(mins=>cfg.cancel_minutes)
			            and not exists(
			                select 1 from tickets t
			                where t.reservation_id=r.id and t.checked_at is not null
			            )
			        )
			    ) as can_cancel,
			    coalesce(p.reference::text,'') as payment_reference,
			    coalesce(p.method,'') as payment_method,
			    coalesce(
			        to_char(
			            p.paid_at at time zone 'Asia/Jakarta',
			            'DD Mon YYYY HH24:MI'
			        ) || ' WIB',
			        ''
			    ) as paid_at
			from reservations r
			join schedules s on s.id=r.schedule_id
			cross join rail_settings cfg
			left join payments p on p.reservation_id=r.id
			left join refunds f on f.reservation_id=r.id
			where r.user_id=?
			order by r.created_at desc,r.id
			limit 100`, user.ID)

		if err != nil {
			return web.Fail(err)
		}

		paymentEvents, err = db.Select[PaymentEvent](r, `
			select pe.id,
			    pe.reservation_id::text as reservation,
			    pe.method,
			    pe.outcome,
			    pe.amount,
			    pe.reason,
			    to_char(pe.created_at at time zone 'Asia/Jakarta','DD Mon YYYY HH24:MI') as created
			from payment_events pe
			join reservations r on r.id=pe.reservation_id
			where r.user_id=?
			order by pe.created_at desc, pe.id desc
			limit 20`, user.ID)
		if err != nil {
			return web.Fail(err)
		}

		tickets, err = db.Select[Ticket](r, `
			select t.token::text,s.id as trip,
			    coalesce(r.train_snapshot, s.train) as train,
			    coalesce(r.origin_snapshot, s.origin) as origin,
			    coalesce(r.destination_snapshot, s.destination) as destination,
			    t.passenger,t.seat,
			    to_char(
			        coalesce(r.departs_snapshot, s.departs) at time zone a.timezone,
			        'DD Mon YYYY HH24:MI'
			    ) as departure,
			    to_char(
			        coalesce(r.arrives_snapshot, s.arrives) at time zone b.timezone,
			        'DD Mon YYYY HH24:MI'
			    ) as arrival,
			    case
			        when t.cancelled then 'CANCELLED'
			        when t.checked_at is not null then 'CHECKED_IN'
			        else 'ISSUED'
			    end as status
			from tickets t
			join reservations r on r.id=t.reservation_id
			join schedules s on s.id=r.schedule_id
			join stations a on a.code=coalesce(r.origin_snapshot, s.origin)
			join stations b on b.code=coalesce(r.destination_snapshot, s.destination)
			where r.user_id=?
			order by coalesce(r.departs_snapshot, s.departs) desc,t.seat
			limit 400`, user.ID)

		if err != nil {
			return web.Fail(err)
		}
	}

	serverUnix, err := db.SelectOne[int64](
		r,
		"select floor(extract(epoch from clock_timestamp()))::bigint",
	)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Welcome", inertia.Props{
		"laravelVersion": laravel.Version,
		"signed":         user != nil,
		"inspector":      inspector,
		"admin":          admin,
		"operator":       operator,
		"maximum":        maximum,
		"feePercent":     cfg.FeePercent,
		"serverUnix":     serverUnix,
		"stations":       stations,
		"filters":        f,
		"trips":          trips,
		"trip":           selected,
		"seats":          seats,
		"bookings":       bookings,
		"paymentEvents":  paymentEvents,
		"tickets":        tickets,
	})
}

func InspectorPage(r *web.Request) *web.Response {
	user, res := ensureActiveUser(r)
	if res != nil {
		return res
	}

	allowed, err := db.SelectOne[bool](
		r,
		"select exists(select from rail_staff where user_id=? and role='INSPECTOR')",
		user.ID,
	)
	if err != nil {
		return web.Fail(err)
	}
	if !allowed {
		return web.Abort(http.StatusForbidden)
	}

	inspectorTrips, err := db.Select[InspectorTrip](r, `
		select s.id,s.train,s.origin,s.destination,
		    to_char(s.departs at time zone 'Asia/Jakarta','DD Mon YYYY HH24:MI') as departure
		from schedules s
		where s.departs > now() - interval '6 hours'
		order by s.departs asc
		limit 50`)
	if err != nil {
		return web.Fail(err)
	}

	inspections, err := db.Select[InspectionRecord](r, `
		select tv.id,tv.schedule_id as trip,s.train,tv.ticket_ref,tv.outcome,
		    to_char(tv.created_at at time zone 'Asia/Jakarta','DD Mon YYYY HH24:MI') as created
		from ticket_validations tv
		join schedules s on s.id=tv.schedule_id
		where tv.inspector_id=?
		order by tv.created_at desc, tv.id desc
		limit 30`, user.ID)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Inspector", inertia.Props{
		"trips":       inspectorTrips,
		"inspections": inspections,
	})
}

func Reserve(r *web.Request) *web.Response {
	user, res := ensureActiveUser(r)
	if res != nil {
		return res
	}

	var input struct {
		Trip       int64  `json:"trip"`
		RequestKey string `json:"request_key"`
		People     string `json:"people"`
	}

	err := r.ValidateInto(
		&input,
		rule.Field(&input.Trip, rule.Required),
		rule.Field(&input.RequestKey, rule.Required),
		rule.Field(&input.People, rule.Required, rule.Max(32000)),
	)
	if err != nil {
		return web.Fail(err)
	}

	if input.Trip < 1 ||
		!uuidPattern.MatchString(input.RequestKey) ||
		!json.Valid([]byte(input.People)) {
		return web.Abort(http.StatusUnprocessableEntity)
	}

	result, err := db.SelectOne[string](
		r,
		"select rail_book(?,?,?::uuid,?::jsonb)",
		user.ID,
		input.Trip,
		input.RequestKey,
		input.People,
	)

	return transactionResponse(
		r,
		result,
		err,
		"Reservasi tercatat. Periksa batas pembayaran pada riwayat.",
		"/#reservasi",
	)
}

func Pay(r *web.Request) *web.Response {
	user, res := ensureActiveUser(r)
	if res != nil {
		return res
	}

	id := r.PathValue("booking")
	if !uuidPattern.MatchString(id) {
		return web.Abort(http.StatusNotFound)
	}

	var input struct {
		Method       string `json:"method"`
		SimulateFail string `json:"simulate_fail"`
	}
	_ = r.BindInto(&input)

	method := strings.ToUpper(strings.TrimSpace(input.Method))
	if method == "" {
		method = "VIRTUAL_ACCOUNT"
	}
	simulateFail := strings.EqualFold(strings.TrimSpace(input.SimulateFail), "true") ||
		strings.TrimSpace(input.SimulateFail) == "1"

	result, err := db.SelectOne[string](
		r,
		"select rail_pay(?,?::uuid,?,?)",
		user.ID,
		id,
		method,
		simulateFail,
	)
	if err != nil {
		return web.Fail(err)
	}

	if result == "FAILED" {
		inertia.Flash(
			r,
			"error",
			"Pembayaran simulasi gagal. Anda dapat mencoba kembali sebelum batas waktu berakhir.",
		)
		return web.Redirect("/#reservasi")
	}

	return transactionResponse(
		r,
		result,
		nil,
		"Pembayaran simulasi berhasil. E-ticket telah diterbitkan.",
		"/#tiket",
	)
}

func Action(operation string) func(*web.Request) *web.Response {
	return func(r *web.Request) *web.Response {
		user, res := ensureActiveUser(r)
		if res != nil {
			return res
		}

		id := r.PathValue("booking")

		if !uuidPattern.MatchString(id) {
			return web.Abort(http.StatusNotFound)
		}

		result, err := db.SelectOne[string](
			r,
			"select rail_action(?,?::uuid,?)",
			user.ID,
			id,
			operation,
		)

		return transactionResponse(
			r,
			result,
			err,
			"Status reservasi sudah diperbarui.",
			"/#reservasi",
		)
	}
}

func Inspect(r *web.Request) *web.Response {
	user, res := ensureActiveUser(r)
	if res != nil {
		return res
	}

	var input struct {
		Trip  int64  `json:"trip"`
		Token string `json:"token"`
	}

	err := r.ValidateInto(
		&input,
		rule.Field(&input.Trip, rule.Required),
		rule.Field(&input.Token, rule.Required),
	)
	if err != nil {
		return web.Fail(err)
	}

	if input.Trip < 1 || !uuidPattern.MatchString(input.Token) {
		return web.Abort(http.StatusUnprocessableEntity)
	}

	result, err := db.SelectOne[string](
		r,
		"select rail_checkin(?,?,?::uuid)",
		user.ID,
		input.Trip,
		input.Token,
	)

	return transactionResponse(r, result, err, "Check-in berhasil dicatat.", "/inspector")
}

func transactionResponse(
	r *web.Request,
	result string,
	err error,
	notice string,
	target string,
) *web.Response {
	if err != nil {
		return web.Fail(err)
	}

	switch result {
	case "DENIED":
		return web.Abort(http.StatusForbidden)
	case "MISSING":
		return web.Abort(http.StatusNotFound)
	case "INVALID":
		return web.Abort(http.StatusUnprocessableEntity)
	case "CONFLICT", "EXPIRED", "CLOSED":
		return web.Abort(http.StatusConflict)
	case "OK":
	default:
		if !uuidPattern.MatchString(result) {
			return web.Abort(http.StatusInternalServerError)
		}
	}

	inertia.Flash(r, "notice", notice)

	return web.Redirect(target)
}
