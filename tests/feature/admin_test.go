package feature_test

import (
	"net/url"
	"strconv"
	"testing"

	"app/database/factories"
	"app/models"
	"app/tests"

	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/webtest"
)

func newAdminClient(t *testing.T) *laraveltest.Client {
	t.Helper()

	client := tests.New(t)
	admin := client.Create(factories.User, func(user *models.User) {
		user.Name = "Admin"
		user.Email = "admin@test.local"
	})

	if _, err := db.Exec(client.Context(), "insert into rail_staff(user_id,role) values(?, 'ADMIN')", admin.ID); err != nil {
		t.Fatal(err)
	}

	return client.ActingAs(&admin)
}

func newOperatorClient(t *testing.T) *laraveltest.Client {
	t.Helper()

	client := tests.New(t)
	operator := client.Create(factories.User, func(user *models.User) {
		user.Name = "Operator"
		user.Email = "operator@test.local"
	})

	if _, err := db.Exec(client.Context(), "insert into rail_staff(user_id,role) values(?, 'OPERATOR')", operator.ID); err != nil {
		t.Fatal(err)
	}

	return client.ActingAs(&operator)
}

func post(client *laraveltest.Client, path string, values url.Values) *webtest.Response {
	return client.WithHeader("Sec-Fetch-Site", "same-origin").Post(path, values)
}

func seedStations(t *testing.T, client *laraveltest.Client) {
	t.Helper()

	if _, err := db.Exec(
		client.Context(),
		"insert into stations(code,name) values ('BKS','Bekasi'),('BD','Bandung') on conflict do nothing",
	); err != nil {
		t.Fatal(err)
	}
}

func TestAdminDataRequiresRole(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	if res := client.ActingAs(&user).Get("/admin/data"); res.Status != 403 {
		t.Fatalf("expected 403 for plain user, got %d", res.Status)
	}

	if res := client.ActingAs(&user).Get("/inspector"); res.Status != 403 {
		t.Fatalf("expected 403 for plain user on /inspector, got %d", res.Status)
	}

	if res := newOperatorClient(t).Get("/admin/data"); res.Status != 200 {
		t.Fatalf("expected 200 for operator, got %d", res.Status)
	}

	inspectorClient := tests.New(t)
	inspectorUser := inspectorClient.Create(factories.User, func(u *models.User) {
		u.Email = "inspector@test.local"
	})
	if _, err := db.Exec(inspectorClient.Context(), "insert into rail_staff(user_id,role) values (?, 'INSPECTOR')", inspectorUser.ID); err != nil {
		t.Fatal(err)
	}
	if res := inspectorClient.ActingAs(&inspectorUser).Get("/inspector"); res.Status != 200 {
		t.Fatalf("expected 200 for inspector on /inspector, got %d", res.Status)
	}
}

func TestStationCrud(t *testing.T) {
	client := newAdminClient(t)
	seedStations(t, client)

	post(client, "/admin/stations", url.Values{
		"code":     {"JKT"},
		"name":     {"Jakarta"},
		"timezone": {"Asia/Jakarta"},
	})

	var name string
	if err := db.SelectOneInto(client.Context(), &name, "select name from stations where code='JKT'"); err != nil {
		t.Fatalf("station was not created: %v", err)
	}
	if name != "Jakarta" {
		t.Fatalf("unexpected station name %q", name)
	}

	post(client, "/admin/stations", url.Values{
		"code":     {"JKT"},
		"name":     {"Duplicate"},
		"timezone": {"Asia/Jakarta"},
	})

	var count int64
	if err := db.SelectOneInto(client.Context(), &count, "select count(*) from stations where code='JKT'"); err != nil {
		t.Fatal(err)
	}
	if count != 1 {
		t.Fatalf("duplicate station created, count=%d", count)
	}

	post(client, "/admin/stations/JKT/update", url.Values{
		"name":     {"Jakarta Pusat"},
		"timezone": {"Asia/Jakarta"},
	})

	if err := db.SelectOneInto(client.Context(), &name, "select name from stations where code='JKT'"); err != nil {
		t.Fatal(err)
	}
	if name != "Jakarta Pusat" {
		t.Fatalf("station not updated, got %q", name)
	}

	// A station used by a schedule must not be deleted.
	if _, err := db.Exec(client.Context(), `
		insert into schedules(train,origin,destination,departs,arrives,fare)
		values ('Test','JKT','BD', now()+interval '1 day', now()+interval '1 day 2 hours', 50000)
	`); err != nil {
		t.Fatal(err)
	}

	post(client, "/admin/stations/JKT/delete", url.Values{})

	if err := db.SelectOneInto(client.Context(), &count, "select count(*) from stations where code='JKT'"); err != nil {
		t.Fatal(err)
	}
	if count != 1 {
		t.Fatalf("station in use was deleted, count=%d", count)
	}

	post(client, "/admin/stations/BD/delete", url.Values{})

	if err := db.SelectOneInto(client.Context(), &count, "select count(*) from stations where code='BD'"); err != nil {
		t.Fatal(err)
	}
	if count != 1 {
		t.Fatalf("station in use was deleted, count=%d", count)
	}
}

func TestScheduleCrudAndSeatGeneration(t *testing.T) {
	client := newAdminClient(t)
	seedStations(t, client)

	date, err := db.SelectOne[string](client.Context(), "select to_char((now() at time zone 'Asia/Jakarta') + interval '2 days', 'YYYY-MM-DD')")
	if err != nil {
		t.Fatal(err)
	}

	post(client, "/admin/stations", url.Values{
		"code":     {"JKT"},
		"name":     {"Jakarta"},
		"timezone": {"Asia/Jakarta"},
	})

	post(client, "/admin/schedules", url.Values{
		"train":       {"Serayu Test"},
		"origin":      {"JKT"},
		"destination": {"BD"},
		"departs":     {date + "T09:00"},
		"arrives":     {date + "T11:00"},
		"fare":        {"120000"},
		"seats":       {"8"},
	})

	var scheduleID int64
	if err := db.SelectOneInto(client.Context(), &scheduleID, "select id from schedules where train='Serayu Test'"); err != nil {
		t.Fatalf("schedule was not created: %v", err)
	}

	var seats int64
	if err := db.SelectOneInto(client.Context(), &seats, "select count(*) from schedule_seats where schedule_id=?", scheduleID); err != nil {
		t.Fatal(err)
	}
	if seats != 8 {
		t.Fatalf("expected 8 seats, got %d", seats)
	}

	post(client, "/admin/schedules/"+strconv.FormatInt(scheduleID, 10)+"/update", url.Values{
		"train":       {"Serayu Test"},
		"origin":      {"JKT"},
		"destination": {"BD"},
		"departs":     {date + "T10:00"},
		"arrives":     {date + "T12:00"},
		"fare":        {"150000"},
	})

	var fare int64
	if err := db.SelectOneInto(client.Context(), &fare, "select fare from schedules where id=?", scheduleID); err != nil {
		t.Fatal(err)
	}
	if fare != 150000 {
		t.Fatalf("fare not updated, got %d", fare)
	}

	// A schedule with a reservation cannot be deleted.
	actor := client.Create(factories.User)
	reservation, err := db.SelectOne[string](
		client.Context(),
		"select rail_book(?,?,?::uuid,?::jsonb)",
		actor.ID,
		scheduleID,
		"30000000-0000-4000-8000-000000000001",
		`[{"seat":"01A","name":"Test Passenger"}]`,
	)
	if err != nil {
		t.Fatal(err)
	}
	if len(reservation) != 36 {
		t.Fatalf("reservation setup failed: %s", reservation)
	}

	post(client, "/admin/schedules/"+strconv.FormatInt(scheduleID, 10)+"/delete", url.Values{})

	var still int64
	if err := db.SelectOneInto(client.Context(), &still, "select count(*) from schedules where id=?", scheduleID); err != nil {
		t.Fatal(err)
	}
	if still != 1 {
		t.Fatalf("schedule with reservation was deleted")
	}
}

func TestUserRoleManagement(t *testing.T) {
	client := newAdminClient(t)
	target := client.Create(factories.User, func(user *models.User) {
		user.Email = "target@test.local"
	})

	post(client, "/admin/users/"+strconv.FormatInt(target.ID, 10)+"/role", url.Values{"role": {"OPERATOR"}})

	var role string
	if err := db.SelectOneInto(client.Context(), &role, "select role from rail_staff where user_id=?", target.ID); err != nil {
		t.Fatalf("role was not assigned: %v", err)
	}
	if role != "OPERATOR" {
		t.Fatalf("unexpected role %q", role)
	}

	post(client, "/admin/users/"+strconv.FormatInt(target.ID, 10)+"/role", url.Values{"role": {"PENGGUNA"}})

	var staffCount int64
	if err := db.SelectOneInto(client.Context(), &staffCount, "select count(*) from rail_staff where user_id=?", target.ID); err != nil {
		t.Fatal(err)
	}
	if staffCount != 0 {
		t.Fatalf("staff role was not removed, count=%d", staffCount)
	}

	// Admins cannot change their own role.
	adminID := int64(0)
	if err := db.SelectOneInto(client.Context(), &adminID, "select id from users where email='admin@test.local'"); err != nil {
		t.Fatal(err)
	}
	post(client, "/admin/users/"+strconv.FormatInt(adminID, 10)+"/role", url.Values{"role": {"INSPECTOR"}})

	var selfRole string
	if err := db.SelectOneInto(client.Context(), &selfRole, "select role from rail_staff where user_id=?", adminID); err != nil {
		t.Fatalf("admin role changed: %v", err)
	}
	if selfRole != "ADMIN" {
		t.Fatalf("admin role changed to %q", selfRole)
	}
}
