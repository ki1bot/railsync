package welcome

import (
	"encoding/json"
	"net/http"
	"regexp"
	"time"

	"app/models"

	laravel "go.laravel.com"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type Filters struct {
	Origin      string `json:"origin"`
	Destination string `json:"destination"`
	Date        string `json:"date"`
	Count       int    `json:"count"`
	Trip        int64  `json:"trip"`
}

type Station struct {
	Code string `json:"code"`
	Name string `json:"name"`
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

type Booking struct {
	ID       string `json:"id"`
	Train    string `json:"train"`
	Status   string `json:"status"`
	Total    int64  `json:"total"`
	Deadline string `json:"deadline"`
	Refund   int64  `json:"refund"`
}

type Ticket struct {
	Token     string `json:"token"`
	Train     string `json:"train"`
	Passenger string `json:"passenger"`
	Seat      string `json:"seat"`
	Status    string `json:"status"`
}

var uuidPattern = regexp.MustCompile(`(?i)^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`)

const searchSQL = `
	select s.id,s.train,s.origin,s.destination,s.fare,
	    to_char(s.departs at time zone a.timezone,'DD Mon YYYY HH24:MI') as departure,
	    to_char(s.arrives at time zone b.timezone,'DD Mon YYYY HH24:MI') as arrival,
	    count(k.label) as free
	from schedules s
	join stations a on a.code=s.origin
	join stations b on b.code=s.destination
	join schedule_seats k on k.schedule_id=s.id and k.holder is null
	cross join rail_settings cfg
	where s.departs > now()+make_interval(mins=>cfg.booking_cutoff_minutes)
	  and (nullif(?,'') is null or s.origin=?)
	  and (nullif(?,'') is null or s.destination=?)
	  and (nullif(?,'') is null or
	       (s.departs at time zone a.timezone)::date=nullif(?,'')::date)
	group by s.id,a.timezone,b.timezone
	having count(k.label)>=?
	order by s.departs,s.id
	limit 100`

func Show(r *web.Request) *web.Response {
	f := Filters{Count: 1}
	if err := r.QueryInto(&f); err != nil {
		return web.Fail(err)
	}
	maximum, err := db.SelectOne[int](r, "select max_passengers from rail_settings")
	if err != nil {
		return web.Fail(err)
	}
	if f.Count < 1 || f.Count > maximum || f.Trip < 0 {
		return web.Abort(http.StatusUnprocessableEntity)
	}
	if f.Date != "" {
		if _, err := time.Parse("2006-01-02", f.Date); err != nil {
			return web.Abort(http.StatusUnprocessableEntity)
		}
	}
	stations, err := db.Select[Station](r, "select code,name from stations order by name,code")
	if err != nil {
		return web.Fail(err)
	}
	trips, err := db.Select[Trip](r, searchSQL,
		f.Origin, f.Origin, f.Destination, f.Destination, f.Date, f.Date, f.Count)
	if err != nil {
		return web.Fail(err)
	}

	seats := []string{}
	selected := int64(0)
	for _, trip := range trips {
		if trip.ID == f.Trip {
			selected = trip.ID
			seats, err = db.Select[string](r,
				"select label from schedule_seats where schedule_id=? and holder is null order by label", selected)
			if err != nil {
				return web.Fail(err)
			}
			break
		}
	}

	user := models.CurrentUser(r)
	bookings := []Booking{}
	tickets := []Ticket{}
	inspector := false
	if user != nil {
		inspector, err = db.SelectOne[bool](r,
			"select exists(select from rail_staff where user_id=? and role='INSPECTOR')", user.ID)
		if err != nil {
			return web.Fail(err)
		}
		bookings, err = db.Select[Booking](r, `
			select r.id::text,s.train,r.status,r.total,coalesce(f.amount,0) as refund,
			    to_char(r.expires at time zone 'Asia/Jakarta','DD Mon YYYY HH24:MI') || ' WIB' as deadline
			from reservations r join schedules s on s.id=r.schedule_id
			left join refunds f on f.reservation_id=r.id
			where r.user_id=? order by r.created_at desc,r.id limit 100`, user.ID)
		if err != nil {
			return web.Fail(err)
		}
		tickets, err = db.Select[Ticket](r, `
			select t.token::text,s.train,t.passenger,t.seat,
			    case when t.cancelled then 'CANCELLED'
			         when t.checked_at is not null then 'CHECKED_IN'
			         else 'ISSUED' end as status
			from tickets t join reservations r on r.id=t.reservation_id
			join schedules s on s.id=r.schedule_id
			where r.user_id=? order by s.departs desc,t.seat limit 400`, user.ID)
		if err != nil {
			return web.Fail(err)
		}
	}

	return inertia.Render("Welcome", inertia.Props{
		"laravelVersion": laravel.Version,
		"signed": user != nil, "inspector": inspector, "maximum": maximum,
		"stations": stations, "filters": f, "trips": trips, "trip": selected,
		"seats": seats, "bookings": bookings, "tickets": tickets,
	})
}

func Reserve(r *web.Request) *web.Response {
	var input struct {
		Trip       int64  `json:"trip"`
		RequestKey string `json:"request_key"`
		People     string `json:"people"`
	}
	err := r.ValidateInto(&input,
		rule.Field(&input.Trip, rule.Required),
		rule.Field(&input.RequestKey, rule.Required),
		rule.Field(&input.People, rule.Required, rule.Max(32000)),
	)
	if err != nil {
		return web.Fail(err)
	}
	if input.Trip < 1 || !uuidPattern.MatchString(input.RequestKey) || !json.Valid([]byte(input.People)) {
		return web.Abort(http.StatusUnprocessableEntity)
	}
	result, err := db.SelectOne[string](r, "select rail_book(?,?,?::uuid,?::jsonb)",
		models.CurrentUser(r).ID, input.Trip, input.RequestKey, input.People)
	return transactionResponse(r, result, err, "Reservasi tercatat. Periksa batas pembayaran pada riwayat.")
}

func Action(operation string) func(*web.Request) *web.Response {
	return func(r *web.Request) *web.Response {
		id := r.PathValue("booking")
		if !uuidPattern.MatchString(id) {
			return web.Abort(http.StatusNotFound)
		}
		result, err := db.SelectOne[string](r, "select rail_action(?,?::uuid,?)",
			models.CurrentUser(r).ID, id, operation)
		return transactionResponse(r, result, err, "Status reservasi sudah diperbarui.")
	}
}

func Inspect(r *web.Request) *web.Response {
	var input struct {
		Trip  int64  `json:"trip"`
		Token string `json:"token"`
	}
	err := r.ValidateInto(&input,
		rule.Field(&input.Trip, rule.Required),
		rule.Field(&input.Token, rule.Required),
	)
	if err != nil {
		return web.Fail(err)
	}
	if input.Trip < 1 || !uuidPattern.MatchString(input.Token) {
		return web.Abort(http.StatusUnprocessableEntity)
	}
	result, err := db.SelectOne[string](r, "select rail_checkin(?,?,?::uuid)",
		models.CurrentUser(r).ID, input.Trip, input.Token)
	return transactionResponse(r, result, err, "Check-in berhasil dicatat.")
}

func transactionResponse(r *web.Request, result string, err error, notice string) *web.Response {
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
	}
	inertia.Flash(r, "notice", notice)
	return web.Redirect("/")
}