package admin

import (
	"context"
	"encoding/json"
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
	Method      string `json:"method"`
	Amount      int64  `json:"amount"`
	PaidAt      string `json:"paid_at"`
}

type PaymentEventRow struct {
	ID          int64  `json:"id"`
	Reservation string `json:"reservation"`
	Method      string `json:"method"`
	Outcome     string `json:"outcome"`
	Amount      int64  `json:"amount"`
	Reason      string `json:"reason"`
	Created     string `json:"created"`
}

type SystemAuditRow struct {
	ID         int64  `json:"id"`
	Actor      string `json:"actor"`
	EntityType string `json:"entity_type"`
	EntityID   string `json:"entity_id"`
	Action     string `json:"action"`
	Created    string `json:"created"`
}

type SettingsRow struct {
	MaxPassengers        int `json:"max_passengers"`
	HoldMinutes          int `json:"hold_minutes"`
	BookingCutoffMinutes int `json:"booking_cutoff_minutes"`
	CheckinMinutes       int `json:"checkin_minutes"`
	CancelMinutes        int `json:"cancel_minutes"`
	FeePercent           int `json:"fee_percent"`
}

func Index(r *web.Request) *web.Response {
	if _, res := currentAdmin(r); res != nil {
		return res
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
		    method,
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

	paymentEvents, err := db.Select[PaymentEventRow](r, `
		select id,
		    reservation_id::text as reservation,
		    method,
		    outcome,
		    amount,
		    reason,
		    to_char(created_at at time zone 'Asia/Jakarta','DD Mon YYYY HH24:MI') as created
		from payment_events
		order by created_at desc, id desc
		limit 50`)
	if err != nil {
		return web.Fail(err)
	}

	systemAudit, err := db.Select[SystemAuditRow](r, `
		select id,
		    coalesce(actor_id::text,'Sistem') as actor,
		    entity_type,
		    entity_id,
		    action,
		    to_char(created_at at time zone 'Asia/Jakarta','DD Mon YYYY HH24:MI') as created
		from system_audit_logs
		order by created_at desc, id desc
		limit 50`)
	if err != nil {
		return web.Fail(err)
	}

	settings, err := db.SelectOne[SettingsRow](r, `
		select max_passengers,hold_minutes,booking_cutoff_minutes,
		    checkin_minutes,cancel_minutes,fee_percent
		from rail_settings`)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin", inertia.Props{
		"stats":         stats,
		"payments":      payments,
		"paymentEvents": paymentEvents,
		"audit":         audit,
		"systemAudit":   systemAudit,
		"settings":      settings,
	})
}

func UpdateSettings(r *web.Request) *web.Response {
	actor, res := currentAdmin(r)
	if res != nil {
		return res
	}

	var input SettingsRow
	if err := r.BindInto(&input); err != nil {
		return web.Fail(err)
	}

	if input.MaxPassengers < 1 || input.MaxPassengers > 32 ||
		input.HoldMinutes <= 0 || input.HoldMinutes > 1440 ||
		input.BookingCutoffMinutes < 0 || input.BookingCutoffMinutes > 1440 ||
		input.CheckinMinutes <= 0 || input.CheckinMinutes > 1440 ||
		input.CancelMinutes < 0 || input.CancelMinutes > 10080 ||
		input.FeePercent < 0 || input.FeePercent > 100 {
		inertia.Flash(r, "error", "Nilai konfigurasi bisnis di luar batas yang diperbolehkan.")
		return web.Redirect("/admin")
	}

	detail, _ := json.Marshal(input)
	err := db.Transaction(r, func(ctx context.Context) error {
		if _, err := db.Exec(
			ctx,
			`update rail_settings
			 set max_passengers=?,hold_minutes=?,booking_cutoff_minutes=?,
			     checkin_minutes=?,cancel_minutes=?,fee_percent=?
			 where singleton`,
			input.MaxPassengers,
			input.HoldMinutes,
			input.BookingCutoffMinutes,
			input.CheckinMinutes,
			input.CancelMinutes,
			input.FeePercent,
		); err != nil {
			return err
		}

		return writeSystemAudit(ctx, actor.ID, "SETTINGS", "rail_settings", "UPDATE", string(detail))
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "notice", "Konfigurasi bisnis berhasil diperbarui.")
	return web.Redirect("/admin")
}

var _ = models.CurrentUser
var _ = http.StatusOK
