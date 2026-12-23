package admin

import (
	"net/http"

	"app/models"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

type Stats struct {
	Users        int64 `json:"users"`
	Reservations int64 `json:"reservations"`
	Payments     int64 `json:"payments"`
	Revenue      int64 `json:"revenue"`
	Passengers   int64 `json:"passengers"`
	Expired      int64 `json:"expired"`
	BookedSeats  int64 `json:"booked_seats"`
	TotalSeats   int64 `json:"total_seats"`
}

type Audit struct {
	ID          int64  `json:"id"`
	Reservation string `json:"reservation"`
	Actor       string `json:"actor"`
	Action      string `json:"action"`
	Created     string `json:"created"`
}

type Payment struct {
	Reference   string `json:"reference"`
	Reservation string `json:"reservation"`
	Amount      int64  `json:"amount"`
	PaidAt      string `json:"paid_at"`
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	if user == nil {
		return web.Abort(http.StatusUnauthorized)
	}

	allowed, err := db.SelectOne[bool](
		r,
		"select exists(select from rail_staff where user_id=? and role='ADMIN')",
		user.ID,
	)
	if err != nil {
		return web.Fail(err)
	}

	if !allowed {
		return web.Abort(http.StatusForbidden)
	}

	stats, err := db.SelectOne[Stats](r, `
		select
		    (select count(*) from users) as users,
		    (select count(*) from reservations) as reservations,
		    (select count(*) from payments) as payments,
		    (
		        (select coalesce(sum(p.amount),0) from payments p) -
		        (select coalesce(sum(f.amount),0) from refunds f)
		    )::bigint as revenue,
		    (select count(*) from tickets where not cancelled) as passengers,
		    (
		        select count(*) from reservations
		        where status='EXPIRED'
		           or (status='PENDING_PAYMENT' and expires<=now())
		    ) as expired,
		    (
		        select count(*) from schedule_seats k
		        join schedules s on s.id=k.schedule_id
		        join reservations r on r.id=k.holder
		        where s.departs>now() and r.status='CONFIRMED'
		    ) as booked_seats,
		    (
		        select count(*) from schedule_seats k
		        join schedules s on s.id=k.schedule_id
		        where s.departs>now()
		    ) as total_seats`)

	if err != nil {
		return web.Fail(err)
	}

	audit, err := db.Select[Audit](r, `
		select id,reservation_id::text as reservation,
		    coalesce(actor_id::text,'Sistem') as actor,
		    action,
		    to_char(
		        created_at at time zone 'Asia/Jakarta',
		        'DD Mon YYYY HH24:MI'
		    ) as created
		from audit_logs
		order by created_at desc,id desc
		limit 50`)

	if err != nil {
		return web.Fail(err)
	}

	payments, err := db.Select[Payment](r, `
		select reference::text,
		    reservation_id::text as reservation,
		    amount,
		    to_char(
		        paid_at at time zone 'Asia/Jakarta',
		        'DD Mon YYYY HH24:MI'
		    ) as paid_at
		from payments
		order by paid_at desc,reference
		limit 50`)

	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin", inertia.Props{
		"stats":    stats,
		"payments": payments,
		"audit":    audit,
	})
}
