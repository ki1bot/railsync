package commands

import (
	"context"

	"go.laravel.com/db"
	"go.laravel.com/schedule"
)

func Schedule(ctx context.Context, s *schedule.Schedule) {
	s.Command("inspire").Hourly()
	s.Call("expire-rail-reservations", expireReservations).EveryMinute().WithoutOverlapping()
}

func expireReservations(ctx context.Context) error {
	return db.Transaction(ctx, func(ctx context.Context) error {
		ids, err := db.Select[string](ctx, `
			select id::text from reservations
			where status='PENDING_PAYMENT' and expires<=clock_timestamp()
			order by expires,id limit 500 for update skip locked`)
		if err != nil {
			return err
		}
		for _, id := range ids {
			if _, err := db.SelectOne[bool](ctx, "select rail_expire(?::uuid)", id); err != nil {
				return err
			}
		}
		return nil
	})
}