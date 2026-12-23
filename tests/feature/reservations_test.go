package feature_test

import (
	"testing"

	"app/database/factories"
	"app/tests"

	"go.laravel.com/db"
)

func TestExpiredSeatCanBeReservedWithoutScheduler(t *testing.T) {
	client := tests.New(t)
	first := client.Create(factories.User)
	second := client.Create(factories.User)
	ctx := client.Context()

	_, err := db.Exec(
		ctx,
		"insert into stations(code,name) values ('TSTA','Test A'),('TSTB','Test B')",
	)
	if err != nil {
		t.Fatal(err)
	}

	trip, err := db.SelectOne[int64](ctx, `
		insert into schedules(
		    train,origin,destination,departs,arrives,fare
		)
		values(
		    'Test',
		    'TSTA',
		    'TSTB',
		    now()+interval '1 day',
		    now()+interval '1 day 2 hours',
		    90000
		)
		returning id`)

	if err != nil {
		t.Fatal(err)
	}

	_, err = db.Exec(
		ctx,
		"insert into schedule_seats(schedule_id,label) values (?,'01A')",
		trip,
	)
	if err != nil {
		t.Fatal(err)
	}

	book := func(actor int64, key string) string {
		t.Helper()

		result, err := db.SelectOne[string](
			ctx,
			"select rail_book(?,?,?::uuid,?::jsonb)",
			actor,
			trip,
			key,
			`[{"seat":"01A","name":"Test Passenger"}]`,
		)
		if err != nil {
			t.Fatal(err)
		}

		return result
	}

	old := book(
		first.ID,
		"10000000-0000-4000-8000-000000000001",
	)

	if len(old) != 36 {
		t.Fatalf("first booking: %s", old)
	}

	result := book(
		second.ID,
		"10000000-0000-4000-8000-000000000002",
	)

	if result != "CONFLICT" {
		t.Fatalf("active seat should conflict: %s", result)
	}

	_, err = db.Exec(
		ctx,
		"update reservations set expires=clock_timestamp()-interval '1 minute' where id=?::uuid",
		old,
	)
	if err != nil {
		t.Fatal(err)
	}

	next := book(
		second.ID,
		"10000000-0000-4000-8000-000000000002",
	)

	if len(next) != 36 || next == old {
		t.Fatalf("expired seat was not reallocated: %s", next)
	}

	again := book(
		second.ID,
		"10000000-0000-4000-8000-000000000002",
	)

	if again != next {
		t.Fatalf(
			"idempotent request returned %s, want %s",
			again,
			next,
		)
	}

	status, err := db.SelectOne[string](
		ctx,
		"select status from reservations where id=?::uuid",
		old,
	)

	if err != nil || status != "EXPIRED" {
		t.Fatalf(
			"old reservation: %s, error: %v",
			status,
			err,
		)
	}

	holder, err := db.SelectOne[string](
		ctx,
		"select holder::text from schedule_seats where schedule_id=? and label='01A'",
		trip,
	)

	if err != nil || holder != next {
		t.Fatalf(
			"seat holder: %s, error: %v",
			holder,
			err,
		)
	}

	result, err = db.SelectOne[string](
		ctx,
		"select rail_action(?,?::uuid,'pay')",
		first.ID,
		old,
	)

	if err != nil || result != "EXPIRED" {
		t.Fatalf(
			"expired payment: %s, error: %v",
			result,
			err,
		)
	}
}
