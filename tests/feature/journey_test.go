package feature_test

import (
	"fmt"
	"sync"
	"testing"

	"app/database/factories"
	"app/tests"

	"go.laravel.com/db"
)

func TestConcurrentBookingAllocatesSeatOnce(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()
	seedStations(t, client)
	trip, err := db.SelectOne[int64](ctx, `
		insert into schedules(train,origin,destination,departs,arrives,fare)
		values ('Concurrent Test','BKS','BD',now()+interval '1 day',now()+interval '2 days',100000)
		returning id`)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(ctx, "insert into schedule_seats(schedule_id,label) values (?,'01A')", trip); err != nil {
		t.Fatal(err)
	}
	actors := make([]int64, 12)
	for i := range actors {
		actors[i] = client.Create(factories.User).ID
	}
	results := make(chan string, len(actors))
	start := make(chan struct{})
	var workers sync.WaitGroup
	for i, actor := range actors {
		workers.Go(func() {
			<-start
			result, err := db.SelectOne[string](ctx, "select rail_book(?,?,?::uuid,?::jsonb)", actor, trip,
				fmt.Sprintf("30000000-0000-4000-8000-%012d", i), `[{"seat":"01A","name":"Concurrent Passenger"}]`)
			if err != nil {
				t.Errorf("concurrent booking: %v", err)
			}
			results <- result
		})
	}
	close(start)
	workers.Wait()
	close(results)
	winners := 0
	for result := range results {
		if len(result) == 36 {
			winners++
		} else if result != "CONFLICT" {
			t.Errorf("unexpected booking result %q", result)
		}
	}
	if winners != 1 {
		t.Fatalf("got %d bookings for one seat", winners)
	}
}

func TestPaymentTicketCheckinAndRefundIntegrity(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	other := client.Create(factories.User)
	inspector := client.Create(factories.User)
	ctx := client.Context()
	seedStations(t, client)
	if _, err := db.Exec(ctx, "insert into rail_staff(user_id,role) values (?,'INSPECTOR')", inspector.ID); err != nil {
		t.Fatal(err)
	}
	trip, err := db.SelectOne[int64](ctx, `
		insert into schedules(train,origin,destination,departs,arrives,fare)
		values ('Journey Test','BKS','BD',now()+interval '90 minutes',now()+interval '3 hours',100000)
		returning id`)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(ctx, "insert into schedule_seats(schedule_id,label) values (?,'01A'),(?,'01B')", trip, trip); err != nil {
		t.Fatal(err)
	}

	book := func(key, people string) string {
		t.Helper()
		id, err := db.SelectOne[string](ctx, "select rail_book(?,?,?::uuid,?::jsonb)", owner.ID, trip, key, people)
		if err != nil || len(id) != 36 {
			t.Fatalf("booking failed: %s, %v", id, err)
		}
		return id
	}
	check := func(want, query string, args ...any) {
		t.Helper()
		got, err := db.SelectOne[string](ctx, query, args...)
		if err != nil || got != want {
			t.Fatalf("operation: got %s, want %s, error %v", got, want, err)
		}
	}
	first := book("20000000-0000-4000-8000-000000000001", `[{"seat":"01A","name":"Synthetic Passenger"}]`)
	check("MISSING", "select rail_action(?,?::uuid,'pay')", other.ID, first)
	check("OK", "select rail_action(?,?::uuid,'pay')", owner.ID, first)
	check("OK", "select rail_action(?,?::uuid,'pay')", owner.ID, first)
	check("1", "select count(*)::text from payments where reservation_id=?::uuid", first)
	check("1", "select count(*)::text from tickets where reservation_id=?::uuid", first)
	token, err := db.SelectOne[string](ctx, "select token::text from tickets where reservation_id=?::uuid", first)
	if err != nil {
		t.Fatal(err)
	}
	check("DENIED", "select rail_checkin(?,?,?::uuid)", owner.ID, trip, token)
	check("OK", "select rail_checkin(?,?,?::uuid)", inspector.ID, trip, token)
	check("CONFLICT", "select rail_checkin(?,?,?::uuid)", inspector.ID, trip, token)
	check("CLOSED", "select rail_action(?,?::uuid,'cancel')", owner.ID, first)

	second := book("20000000-0000-4000-8000-000000000002", `[{"seat":"01B","name":"Synthetic Refund"}]`)
	check("OK", "select rail_action(?,?::uuid,'pay')", owner.ID, second)
	check("OK", "select rail_action(?,?::uuid,'cancel')", owner.ID, second)
	check("OK", "select rail_action(?,?::uuid,'cancel')", owner.ID, second)
	check("1", "select count(*)::text from refunds where reservation_id=?::uuid", second)
	check("90000", "select amount::text from refunds where reservation_id=?::uuid", second)
	check("1", "select count(*)::text from tickets where reservation_id=?::uuid and cancelled", second)
	check("1", "select count(*)::text from schedule_seats where schedule_id=? and label='01B' and holder is null", trip)
}
