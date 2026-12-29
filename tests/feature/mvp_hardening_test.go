package feature_test

import (
	"net/url"
	"strconv"
	"sync"
	"testing"

	"app/database/factories"
	"app/tests"

	"go.laravel.com/db"
)

func TestPaymentMethodFailureAndRetryIntegrity(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	ctx := client.Context()
	seedStations(t, client)

	trip, err := db.SelectOne[int64](ctx, `
		insert into schedules(train,origin,destination,departs,arrives,fare)
		values ('Payment Method Test','BKS','BD',now()+interval '4 hours',now()+interval '7 hours',125000)
		returning id`)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(ctx, "insert into schedule_seats(schedule_id,label) values (?,'01A')", trip); err != nil {
		t.Fatal(err)
	}

	booking, err := db.SelectOne[string](ctx, "select rail_book(?,?,?::uuid,?::jsonb)",
		owner.ID, trip, "40000000-0000-4000-8000-000000000001", `[{"seat":"01A","name":"Retry Passenger"}]`)
	if err != nil || len(booking) != 36 {
		t.Fatalf("booking failed: %s, %v", booking, err)
	}

	authed := client.ActingAs(&owner)

	res := post(authed, "/reservations/"+booking+"/pay", url.Values{
		"method":        {"QRIS"},
		"simulate_fail": {"true"},
	})
	if res.Status != 200 {
		t.Fatalf("expected 200 after redirect on simulated failure, got %d", res.Status)
	}

	status, err := db.SelectOne[string](ctx, "select status from reservations where id=?::uuid", booking)
	if err != nil || status != "PENDING_PAYMENT" {
		t.Fatalf("expected PENDING_PAYMENT after failed attempt, got %s (%v)", status, err)
	}

	failedEvents, err := db.SelectOne[int64](ctx, "select count(*) from payment_events where reservation_id=?::uuid and outcome='FAILED' and method='QRIS'", booking)
	if err != nil || failedEvents != 1 {
		t.Fatalf("expected 1 failed payment event, got %d (%v)", failedEvents, err)
	}

	res = post(authed, "/reservations/"+booking+"/pay", url.Values{
		"method": {"EWALLET"},
	})
	if res.Status != 200 {
		t.Fatalf("expected 200 after redirect on successful retry, got %d", res.Status)
	}

	status, err = db.SelectOne[string](ctx, "select status from reservations where id=?::uuid", booking)
	if err != nil || status != "CONFIRMED" {
		t.Fatalf("expected CONFIRMED after retry, got %s (%v)", status, err)
	}

	method, err := db.SelectOne[string](ctx, "select method from payments where reservation_id=?::uuid", booking)
	if err != nil || method != "EWALLET" {
		t.Fatalf("expected payment method EWALLET, got %s (%v)", method, err)
	}

	totalEvents, err := db.SelectOne[int64](ctx, "select count(*) from payment_events where reservation_id=?::uuid", booking)
	if err != nil || totalEvents != 2 {
		t.Fatalf("expected 2 payment events (FAILED + SUCCEEDED), got %d (%v)", totalEvents, err)
	}

	tickets, err := db.SelectOne[int64](ctx, "select count(*) from tickets where reservation_id=?::uuid", booking)
	if err != nil || tickets != 1 {
		t.Fatalf("expected 1 ticket, got %d (%v)", tickets, err)
	}
}

func TestHistoricalScheduleProtectionAndOverlapPrevention(t *testing.T) {
	client := newAdminClient(t)
	ctx := client.Context()
	seedStations(t, client)

	post(client, "/admin/schedules", url.Values{
		"train":       {"Argo Overlap"},
		"origin":      {"BKS"},
		"destination": {"BD"},
		"departs":     {"2027-02-01T08:00"},
		"arrives":     {"2027-02-01T11:00"},
		"fare":        {"110000"},
		"seats":       {"8"},
	})

	post(client, "/admin/schedules", url.Values{
		"train":       {"Argo Overlap"},
		"origin":      {"BKS"},
		"destination": {"BD"},
		"departs":     {"2027-02-01T09:30"},
		"arrives":     {"2027-02-01T12:30"},
		"fare":        {"110000"},
		"seats":       {"8"},
	})

	count, err := db.SelectOne[int64](ctx, "select count(*) from schedules where train='Argo Overlap'")
	if err != nil || count != 1 {
		t.Fatalf("expected overlap rejection leaving 1 schedule, got %d (%v)", count, err)
	}

	tripID, err := db.SelectOne[int64](ctx, "select id from schedules where train='Argo Overlap'")
	if err != nil {
		t.Fatal(err)
	}

	customer := client.Create(factories.User)
	booking, err := db.SelectOne[string](ctx, "select rail_book(?,?,?::uuid,?::jsonb)",
		customer.ID, tripID, "40000000-0000-4000-8000-000000000002", `[{"seat":"01A","name":"Snapshot Passenger"}]`)
	if err != nil || len(booking) != 36 {
		t.Fatalf("booking failed: %s, %v", booking, err)
	}

	snapshotTrain, err := db.SelectOne[string](ctx, "select coalesce(train_snapshot,'') from reservations where id=?::uuid", booking)
	if err != nil || snapshotTrain != "Argo Overlap" {
		t.Fatalf("expected journey train_snapshot 'Argo Overlap', got %q (%v)", snapshotTrain, err)
	}

	post(client, "/admin/schedules/"+strconv.FormatInt(tripID, 10)+"/update", url.Values{
		"train":       {"Changed Name"},
		"origin":      {"BKS"},
		"destination": {"BD"},
		"departs":     {"2027-02-01T08:00"},
		"arrives":     {"2027-02-01T11:00"},
		"fare":        {"200000"},
	})

	currentTrain, err := db.SelectOne[string](ctx, "select train from schedules where id=?", tripID)
	if err != nil || currentTrain != "Argo Overlap" {
		t.Fatalf("expected schedule with reservations to remain protected, got %q (%v)", currentTrain, err)
	}
}

func TestStationDeactivationAndScheduleStatus(t *testing.T) {
	client := newAdminClient(t)
	ctx := client.Context()
	seedStations(t, client)

	post(client, "/admin/stations/BD/toggle", url.Values{})

	active, err := db.SelectOne[bool](ctx, "select active from stations where code='BD'")
	if err != nil || active {
		t.Fatalf("expected station BD to be inactive, got active=%v (%v)", active, err)
	}

	post(client, "/admin/schedules", url.Values{
		"train":       {"Inactive Station Train"},
		"origin":      {"BKS"},
		"destination": {"BD"},
		"departs":     {"2027-03-01T08:00"},
		"arrives":     {"2027-03-01T11:00"},
		"fare":        {"95000"},
		"seats":       {"8"},
	})

	created, err := db.SelectOne[int64](ctx, "select count(*) from schedules where train='Inactive Station Train'")
	if err != nil || created != 0 {
		t.Fatalf("expected schedule using inactive station to be rejected, got %d (%v)", created, err)
	}

	post(client, "/admin/stations/BD/toggle", url.Values{})

	trip, err := db.SelectOne[int64](ctx, `
		insert into schedules(train,origin,destination,departs,arrives,fare)
		values ('Cancelled Status Train','BKS','BD',now()+interval '1 day',now()+interval '2 days',100000)
		returning id`)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(ctx, "insert into schedule_seats(schedule_id,label) values (?,'01A')", trip); err != nil {
		t.Fatal(err)
	}

	post(client, "/admin/schedules/"+strconv.FormatInt(trip, 10)+"/status", url.Values{
		"status": {"CANCELLED"},
	})

	customer := client.Create(factories.User)
	result, err := db.SelectOne[string](ctx, "select rail_book(?,?,?::uuid,?::jsonb)",
		customer.ID, trip, "40000000-0000-4000-8000-000000000003", `[{"seat":"01A","name":"Blocked Passenger"}]`)
	if err != nil || result != "CLOSED" {
		t.Fatalf("expected CLOSED when booking cancelled schedule, got %q (%v)", result, err)
	}
}

func TestAccountSuspensionSettingsAndOperatorAuthorization(t *testing.T) {
	adminClient := newAdminClient(t)
	ctx := adminClient.Context()
	target := adminClient.Create(factories.User)

	post(adminClient, "/admin/users/"+strconv.FormatInt(target.ID, 10)+"/status", url.Values{})

	active, err := db.SelectOne[bool](ctx, "select active from rail_account_status where user_id=?", target.ID)
	if err != nil || active {
		t.Fatalf("expected target user to be suspended, got active=%v (%v)", active, err)
	}

	post(adminClient, "/admin/settings", url.Values{
		"max_passengers":         {"6"},
		"hold_minutes":           {"20"},
		"booking_cutoff_minutes": {"30"},
		"checkin_minutes":        {"120"},
		"cancel_minutes":         {"60"},
		"fee_percent":            {"15"},
	})

	fee, err := db.SelectOne[int](ctx, "select fee_percent from rail_settings")
	if err != nil || fee != 15 {
		t.Fatalf("expected updated fee_percent 15, got %d (%v)", fee, err)
	}

	auditCount, err := db.SelectOne[int64](ctx, "select count(*) from system_audit_logs where entity_type in ('USER_ACCOUNT','SETTINGS')")
	if err != nil || auditCount < 2 {
		t.Fatalf("expected system audit entries for user account and settings, got %d (%v)", auditCount, err)
	}

	operatorClient := newOperatorClient(t)
	if res := post(operatorClient, "/admin/users/"+strconv.FormatInt(target.ID, 10)+"/status", url.Values{}); res.Status != 403 {
		t.Fatalf("expected 403 for operator changing user status, got %d", res.Status)
	}
	if res := post(operatorClient, "/admin/settings", url.Values{"max_passengers": {"4"}}); res.Status != 403 {
		t.Fatalf("expected 403 for operator updating settings, got %d", res.Status)
	}
}

func TestConcurrentCheckinAllowsOnce(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	inspector := client.Create(factories.User)
	ctx := client.Context()
	seedStations(t, client)

	if _, err := db.Exec(ctx, "insert into rail_staff(user_id,role) values (?,'INSPECTOR')", inspector.ID); err != nil {
		t.Fatal(err)
	}

	trip, err := db.SelectOne[int64](ctx, `
		insert into schedules(train,origin,destination,departs,arrives,fare)
		values ('Concurrent Checkin','BKS','BD',now()+interval '60 minutes',now()+interval '3 hours',100000)
		returning id`)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(ctx, "insert into schedule_seats(schedule_id,label) values (?,'01A')", trip); err != nil {
		t.Fatal(err)
	}

	booking, err := db.SelectOne[string](ctx, "select rail_book(?,?,?::uuid,?::jsonb)",
		owner.ID, trip, "40000000-0000-4000-8000-000000000004", `[{"seat":"01A","name":"Checkin Passenger"}]`)
	if err != nil || len(booking) != 36 {
		t.Fatalf("booking failed: %s, %v", booking, err)
	}
	if got, err := db.SelectOne[string](ctx, "select rail_pay(?,?::uuid,'VIRTUAL_ACCOUNT',false)", owner.ID, booking); err != nil || got != "OK" {
		t.Fatalf("payment failed: %s, %v", got, err)
	}
	token, err := db.SelectOne[string](ctx, "select token::text from tickets where reservation_id=?::uuid", booking)
	if err != nil {
		t.Fatal(err)
	}

	const workersCount = 12
	results := make(chan string, workersCount)
	start := make(chan struct{})
	var wg sync.WaitGroup
	for range workersCount {
		wg.Go(func() {
			<-start
			got, err := db.SelectOne[string](ctx, "select rail_checkin(?,?,?::uuid)", inspector.ID, trip, token)
			if err != nil {
				t.Errorf("concurrent checkin: %v", err)
			}
			results <- got
		})
	}
	close(start)
	wg.Wait()
	close(results)

	okCount := 0
	for res := range results {
		if res == "OK" {
			okCount++
		} else if res != "CONFLICT" {
			t.Errorf("unexpected checkin result %q", res)
		}
	}
	if okCount != 1 {
		t.Fatalf("expected exactly 1 successful check-in, got %d", okCount)
	}

	validations, err := db.SelectOne[int64](ctx, "select count(*) from ticket_validations where schedule_id=? and inspector_id=?", trip, inspector.ID)
	if err != nil || validations != workersCount {
		t.Fatalf("expected %d ticket validation records, got %d (%v)", workersCount, validations, err)
	}
}
