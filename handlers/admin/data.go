package admin

import (
	"app/models"
	"context"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

const timezoneLayout = "2006-01-02T15:04"

type StationRow struct {
	Code      string `json:"code"`
	Name      string `json:"name"`
	Timezone  string `json:"timezone"`
	Schedules int64  `json:"schedules"`
}

type ScheduleRow struct {
	ID           int64  `json:"id"`
	Train        string `json:"train"`
	Origin       string `json:"origin"`
	Destination  string `json:"destination"`
	Departs      string `json:"departs"`
	Arrives      string `json:"arrives"`
	DepartsLocal string `json:"departs_local"`
	ArrivesLocal string `json:"arrives_local"`
	Fare         int64  `json:"fare"`
	Seats        int64  `json:"seats"`
	Reservations int64  `json:"reservations"`
}

type UserRow struct {
	ID           int64  `json:"id"`
	Name         string `json:"name"`
	Email        string `json:"email"`
	Role         string `json:"role"`
	Reservations int64  `json:"reservations"`
}

type ReservationRow struct {
	ID          string `json:"id"`
	User        string `json:"user"`
	Email       string `json:"email"`
	Train       string `json:"train"`
	Origin      string `json:"origin"`
	Destination string `json:"destination"`
	Departs     string `json:"departs"`
	Status      string `json:"status"`
	Total       int64  `json:"total"`
	Expires     string `json:"expires"`
}

var stationCodePattern = regexp.MustCompile(`^[A-Z0-9_-]{1,10}$`)

func currentAdmin(r *web.Request) (*models.User, *web.Response) {
	user := models.CurrentUser(r)
	if user == nil {
		return nil, web.Abort(http.StatusUnauthorized)
	}

	allowed, err := db.SelectOne[bool](
		r,
		"select exists(select from rail_staff where user_id=? and role='ADMIN')",
		user.ID,
	)
	if err != nil {
		return nil, web.Fail(err)
	}

	if !allowed {
		return nil, web.Abort(http.StatusForbidden)
	}

	return user, nil
}

func currentOperator(r *web.Request) (*models.User, *web.Response) {
	user := models.CurrentUser(r)
	if user == nil {
		return nil, web.Abort(http.StatusUnauthorized)
	}

	allowed, err := db.SelectOne[bool](
		r,
		"select exists(select from rail_staff where user_id=? and role in ('ADMIN','OPERATOR'))",
		user.ID,
	)
	if err != nil {
		return nil, web.Fail(err)
	}

	if !allowed {
		return nil, web.Abort(http.StatusForbidden)
	}

	return user, nil
}

func flashError(r *web.Request, message string) *web.Response {
	inertia.Flash(r, "error", message)
	return web.Redirect("/admin/data")
}

func flashNotice(r *web.Request, message string) *web.Response {
	inertia.Flash(r, "notice", message)
	return web.Redirect("/admin/data")
}

func parseScheduleTime(value string) (time.Time, bool) {
	location, err := time.LoadLocation("Asia/Jakarta")
	if err != nil {
		return time.Time{}, false
	}

	parsed, err := time.ParseInLocation(timezoneLayout, strings.TrimSpace(value), location)
	if err != nil {
		return time.Time{}, false
	}

	return parsed, true
}

func stationExists(r *web.Request, code string) (bool, error) {
	return db.SelectOne[bool](r, "select exists(select 1 from stations where code=?)", code)
}

// Data renders the operational data console: stations, schedules, users and
// recent reservations, all readable by administrators and operators.
func Data(r *web.Request) *web.Response {
	if _, res := currentOperator(r); res != nil {
		return res
	}

	stations, err := db.Select[StationRow](r, `
		select s.code,s.name,s.timezone,
            (select count(*) from schedules x where x.origin=s.code or x.destination=s.code) as schedules
		from stations s
		order by s.name,s.code`)
	if err != nil {
		return web.Fail(err)
	}

	schedules, err := db.Select[ScheduleRow](r, `
		select s.id,s.train,s.origin,s.destination,
            to_char(s.departs at time zone 'Asia/Jakarta','DD Mon YYYY HH24:MI') as departs,
            to_char(s.arrives at time zone 'Asia/Jakarta','DD Mon YYYY HH24:MI') as arrives,
            to_char(s.departs at time zone 'Asia/Jakarta','YYYY-MM-DD"T"HH24:MI') as departs_local,
            to_char(s.arrives at time zone 'Asia/Jakarta','YYYY-MM-DD"T"HH24:MI') as arrives_local,
            s.fare,
            (select count(*) from schedule_seats k where k.schedule_id=s.id) as seats,
            (select count(*) from reservations r where r.schedule_id=s.id) as reservations
		from schedules s
		order by s.departs desc
		limit 200`)
	if err != nil {
		return web.Fail(err)
	}

	users, err := db.Select[UserRow](r, `
		select u.id,u.name,u.email,
            coalesce(st.role,'PENGGUNA') as role,
            (select count(*) from reservations r where r.user_id=u.id) as reservations
		from users u
		left join rail_staff st on st.user_id=u.id
		order by u.created_at desc,u.id
		limit 200`)
	if err != nil {
		return web.Fail(err)
	}

	reservations, err := db.Select[ReservationRow](r, `
		select r.id::text,
            u.name as user,
            u.email,
            s.train,
            s.origin,
            s.destination,
            to_char(s.departs at time zone 'Asia/Jakarta','DD Mon YYYY HH24:MI') as departs,
            r.status,
            r.total,
            to_char(r.expires at time zone 'Asia/Jakarta','DD Mon YYYY HH24:MI') as expires
		from reservations r
		join users u on u.id=r.user_id
		join schedules s on s.id=r.schedule_id
		order by r.created_at desc,r.id
		limit 100`)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("AdminData", inertia.Props{
		"stations":     stations,
		"schedules":    schedules,
		"users":        users,
		"reservations": reservations,
	})
}

func StoreStation(r *web.Request) *web.Response {
	if _, res := currentOperator(r); res != nil {
		return res
	}

	var input struct {
		Code     string `json:"code"`
		Name     string `json:"name"`
		Timezone string `json:"timezone"`
	}
	if err := r.BindInto(&input); err != nil {
		return web.Fail(err)
	}

	code := strings.ToUpper(strings.TrimSpace(input.Code))
	name := strings.TrimSpace(input.Name)
	timezone := strings.TrimSpace(input.Timezone)
	if timezone == "" {
		timezone = "Asia/Jakarta"
	}

	if !stationCodePattern.MatchString(code) {
		return flashError(r, "Kode stasiun harus 1-10 karakter: huruf besar, angka, garis bawah, atau tanda hubung.")
	}

	if name == "" || len(name) > 120 {
		return flashError(r, "Nama stasiun wajib diisi dan maksimal 120 karakter.")
	}

	if _, err := time.LoadLocation(timezone); err != nil {
		return flashError(r, "Zona waktu tidak valid. Contoh: Asia/Jakarta.")
	}

	result, err := db.Exec(
		r,
		"insert into stations(code,name,timezone) values(?,?,?) on conflict(code) do nothing",
		code,
		name,
		timezone,
	)
	if err != nil {
		return web.Fail(err)
	}

	if affected, _ := result.RowsAffected(); affected == 0 {
		return flashError(r, "Kode stasiun sudah terpakai.")
	}

	return flashNotice(r, "Stasiun berhasil ditambahkan.")
}

func UpdateStation(r *web.Request) *web.Response {
	if _, res := currentOperator(r); res != nil {
		return res
	}

	code := strings.ToUpper(strings.TrimSpace(r.PathValue("code")))
	if !stationCodePattern.MatchString(code) {
		return flashError(r, "Kode stasiun tidak valid.")
	}

	var input struct {
		Name     string `json:"name"`
		Timezone string `json:"timezone"`
	}
	if err := r.BindInto(&input); err != nil {
		return web.Fail(err)
	}

	name := strings.TrimSpace(input.Name)
	timezone := strings.TrimSpace(input.Timezone)
	if timezone == "" {
		timezone = "Asia/Jakarta"
	}

	if name == "" || len(name) > 120 {
		return flashError(r, "Nama stasiun wajib diisi dan maksimal 120 karakter.")
	}

	if _, err := time.LoadLocation(timezone); err != nil {
		return flashError(r, "Zona waktu tidak valid. Contoh: Asia/Jakarta.")
	}

	result, err := db.Exec(
		r,
		"update stations set name=?,timezone=? where code=?",
		name,
		timezone,
		code,
	)
	if err != nil {
		return web.Fail(err)
	}

	if affected, _ := result.RowsAffected(); affected == 0 {
		return flashError(r, "Stasiun tidak ditemukan.")
	}

	return flashNotice(r, "Data stasiun berhasil diperbarui.")
}

func DeleteStation(r *web.Request) *web.Response {
	if _, res := currentOperator(r); res != nil {
		return res
	}

	code := strings.ToUpper(strings.TrimSpace(r.PathValue("code")))

	used, err := db.SelectOne[int64](
		r,
		"select count(*) from schedules where origin=? or destination=?",
		code,
		code,
	)
	if err != nil {
		return web.Fail(err)
	}

	if used > 0 {
		return flashError(r, "Stasiun tidak dapat dihapus karena masih dipakai jadwal.")
	}

	if _, err := db.Exec(r, "delete from stations where code=?", code); err != nil {
		return web.Fail(err)
	}

	return flashNotice(r, "Stasiun berhasil dihapus.")
}

func StoreSchedule(r *web.Request) *web.Response {
	if _, res := currentOperator(r); res != nil {
		return res
	}

	var input struct {
		Train       string `json:"train"`
		Origin      string `json:"origin"`
		Destination string `json:"destination"`
		Departs     string `json:"departs"`
		Arrives     string `json:"arrives"`
		Fare        int64  `json:"fare"`
		Seats       int64  `json:"seats"`
	}
	if err := r.BindInto(&input); err != nil {
		return web.Fail(err)
	}

	train := strings.TrimSpace(input.Train)
	origin := strings.ToUpper(strings.TrimSpace(input.Origin))
	destination := strings.ToUpper(strings.TrimSpace(input.Destination))
	departs, departsOK := parseScheduleTime(input.Departs)
	arrives, arrivesOK := parseScheduleTime(input.Arrives)

	if train == "" || len(train) > 80 {
		return flashError(r, "Nama kereta wajib diisi dan maksimal 80 karakter.")
	}

	if origin == destination {
		return flashError(r, "Asal dan tujuan harus berbeda.")
	}

	if !departsOK || !arrivesOK {
		return flashError(r, "Format tanggal dan waktu tidak valid. Gunakan format tanggal dan waktu.")
	}

	if !arrives.After(departs) {
		return flashError(r, "Waktu tiba harus setelah waktu berangkat.")
	}

	if input.Fare <= 0 || input.Fare > 1_000_000_000 {
		return flashError(r, "Tarif harus lebih dari nol dan maksimal Rp 1 miliar.")
	}

	if input.Seats < 4 || input.Seats > 128 {
		return flashError(r, "Jumlah kursi harus antara 4 dan 128.")
	}

	originOK, err := stationExists(r, origin)
	if err != nil {
		return web.Fail(err)
	}

	destinationOK, err := stationExists(r, destination)
	if err != nil {
		return web.Fail(err)
	}

	if !originOK || !destinationOK {
		return flashError(r, "Asal atau tujuan tidak ditemukan. Tambahkan stasiun terlebih dahulu.")
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		id, err := db.SelectOne[int64](
			ctx,
			`insert into schedules(train,origin,destination,departs,arrives,fare)
             values(?,?,?,?,?,?)
             returning id`,
			train,
			origin,
			destination,
			departs,
			arrives,
			input.Fare,
		)
		if err != nil {
			return err
		}

		_, err = db.Exec(
			ctx,
			`insert into schedule_seats(schedule_id,label)
             select ?,
                    lpad(((n-1)/4+1)::text,2,'0') || substr('ABCD',((n-1)%4)+1,1)
             from generate_series(1,?::int) as n`,
			id,
			input.Seats,
		)

		return err
	})
	if err != nil {
		return web.Fail(err)
	}

	return flashNotice(r, "Jadwal dan kursi berhasil ditambahkan.")
}

func UpdateSchedule(r *web.Request) *web.Response {
	if _, res := currentOperator(r); res != nil {
		return res
	}

	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		return flashError(r, "Identitas jadwal tidak valid.")
	}

	var input struct {
		Train       string `json:"train"`
		Origin      string `json:"origin"`
		Destination string `json:"destination"`
		Departs     string `json:"departs"`
		Arrives     string `json:"arrives"`
		Fare        int64  `json:"fare"`
	}
	if err := r.BindInto(&input); err != nil {
		return web.Fail(err)
	}

	train := strings.TrimSpace(input.Train)
	origin := strings.ToUpper(strings.TrimSpace(input.Origin))
	destination := strings.ToUpper(strings.TrimSpace(input.Destination))
	departs, departsOK := parseScheduleTime(input.Departs)
	arrives, arrivesOK := parseScheduleTime(input.Arrives)

	if train == "" || len(train) > 80 {
		return flashError(r, "Nama kereta wajib diisi dan maksimal 80 karakter.")
	}

	if origin == destination {
		return flashError(r, "Asal dan tujuan harus berbeda.")
	}

	if !departsOK || !arrivesOK {
		return flashError(r, "Format tanggal dan waktu tidak valid.")
	}

	if !arrives.After(departs) {
		return flashError(r, "Waktu tiba harus setelah waktu berangkat.")
	}

	if input.Fare <= 0 || input.Fare > 1_000_000_000 {
		return flashError(r, "Tarif harus lebih dari nol dan maksimal Rp 1 miliar.")
	}

	originOK, err := stationExists(r, origin)
	if err != nil {
		return web.Fail(err)
	}

	destinationOK, err := stationExists(r, destination)
	if err != nil {
		return web.Fail(err)
	}

	if !originOK || !destinationOK {
		return flashError(r, "Asal atau tujuan tidak ditemukan.")
	}

	result, err := db.Exec(
		r,
		`update schedules
         set train=?,origin=?,destination=?,departs=?,arrives=?,fare=?
         where id=?`,
		train,
		origin,
		destination,
		departs,
		arrives,
		input.Fare,
		id,
	)
	if err != nil {
		return web.Fail(err)
	}

	if affected, _ := result.RowsAffected(); affected == 0 {
		return flashError(r, "Jadwal tidak ditemukan.")
	}

	return flashNotice(r, "Jadwal berhasil diperbarui. Kursi tidak berubah.")
}

func DeleteSchedule(r *web.Request) *web.Response {
	if _, res := currentOperator(r); res != nil {
		return res
	}

	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		return flashError(r, "Identitas jadwal tidak valid.")
	}

	reservations, err := db.SelectOne[int64](r, "select count(*) from reservations where schedule_id=?", id)
	if err != nil {
		return web.Fail(err)
	}

	if reservations > 0 {
		return flashError(r, "Jadwal tidak dapat dihapus karena memiliki reservasi.")
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		if _, err := db.Exec(ctx, "delete from schedule_seats where schedule_id=?", id); err != nil {
			return err
		}

		_, err := db.Exec(ctx, "delete from schedules where id=?", id)

		return err
	})
	if err != nil {
		return web.Fail(err)
	}

	return flashNotice(r, "Jadwal berhasil dihapus.")
}

func UpdateUserRole(r *web.Request) *web.Response {
	if _, res := currentAdmin(r); res != nil {
		return res
	}

	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		return flashError(r, "Identitas pengguna tidak valid.")
	}

	var input struct {
		Role string `json:"role"`
	}
	if err := r.BindInto(&input); err != nil {
		return web.Fail(err)
	}

	role := strings.ToUpper(strings.TrimSpace(input.Role))
	if role != "ADMIN" && role != "OPERATOR" && role != "INSPECTOR" && role != "PENGGUNA" {
		return flashError(r, "Peran tidak valid.")
	}

	if id == models.CurrentUser(r).ID {
		return flashError(r, "Akun Anda tidak dapat mengubah perannya sendiri.")
	}

	if role == "PENGGUNA" {
		if _, err := db.Exec(r, "delete from rail_staff where user_id=?", id); err != nil {
			return web.Fail(err)
		}

		return flashNotice(r, "Peran pengguna dihapus; akun kembali menjadi pengguna biasa.")
	}

	_, err = db.Exec(
		r,
		`insert into rail_staff(user_id,role) values(?,?)
         on conflict(user_id) do update set role=excluded.role`,
		id,
		role,
	)
	if err != nil {
		return web.Fail(err)
	}

	return flashNotice(r, "Peran pengguna berhasil diperbarui.")
}

func ExpireReservations(r *web.Request) *web.Response {
	if _, res := currentOperator(r); res != nil {
		return res
	}

	var expired int64

	err := db.Transaction(r, func(ctx context.Context) error {
		ids, err := db.Select[string](
			ctx,
			`select id::text from reservations
             where status='PENDING_PAYMENT' and expires<=clock_timestamp()
             order by expires,id
             limit 500
             for update skip locked`,
		)
		if err != nil {
			return err
		}

		for _, id := range ids {
			expired++

			if _, err := db.SelectOne[bool](ctx, "select rail_expire(?::uuid)", id); err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	return flashNotice(r, "Berhasil menghapus reservasi kedaluwarsa: "+strconv.FormatInt(expired, 10))
}
