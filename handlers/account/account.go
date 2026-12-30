package account

import (
	"net/http"
	"strings"

	"app/models"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

func safeNext(raw string) string {
	v := strings.TrimSpace(raw)
	if v == "" || !strings.HasPrefix(v, "/") || strings.HasPrefix(v, "//") || strings.HasPrefix(v, "/\\") {
		return ""
	}
	return v
}

func accountActive(r *web.Request, userID int64) (bool, error) {
	return db.SelectOne[bool](
		r,
		"select coalesce((select active from rail_account_status where user_id=?), true)",
		userID,
	)
}

func Page(mode string) func(*web.Request) *web.Response {
	return func(r *web.Request) *web.Response {
		props := inertia.Props{"mode": mode}
		if next := safeNext(r.URL.Query().Get("next")); next != "" {
			props["next"] = next
		}
		if mode == "reset" {
			props["token"] = r.PathValue("token")
			props["email"] = r.URL.Query().Get("email")
		}
		if user := models.CurrentUser(r); user != nil {
			props["name"] = user.Name
			props["email"] = user.Email
		}
		return inertia.Render("Account", props)
	}
}

func Register(r *web.Request) *web.Response {
	var input struct {
		Name     string `json:"name"`
		Email    string `json:"email" transform:"lowercase"`
		Password string `json:"password"`
		Next     string `json:"next"`
	}
	err := r.ValidateInto(&input,
		rule.Field(&input.Name, rule.Required, rule.Max(255)),
		rule.Field(&input.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.User]()),
		rule.Field(&input.Password, rule.Required, rule.Password, hash.Password, rule.Confirmed),
	)
	if err != nil {
		return web.Fail(err)
	}
	password, err := hash.Make(r, input.Password)
	if err != nil {
		return web.Fail(err)
	}
	user := models.User{Name: input.Name, Email: input.Email, Password: password}
	if err := model.Create(r, &user); err != nil {
		if db.IsUniqueViolation(err) {
			return web.Abort(http.StatusConflict)
		}
		return web.Fail(err)
	}
	if err := auth.Login(r, &user, false); err != nil {
		return web.Fail(err)
	}
	if next := safeNext(input.Next); next != "" {
		return web.Redirect(next)
	}
	return web.Redirect("/account")
}

func Login(r *web.Request) *web.Response {
	var input struct {
		Email    string `json:"email" transform:"lowercase"`
		Password string `json:"password"`
		Next     string `json:"next"`
	}
	err := r.ValidateInto(&input,
		rule.Field(&input.Email, rule.Required, rule.Email),
		rule.Field(&input.Password, rule.Required),
	)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Attempt(r, input.Email, input.Password, false); err != nil {
		return web.Fail(err)
	}
	var role string
	if user := models.CurrentUser(r); user != nil {
		active, err := accountActive(r, user.ID)
		if err != nil {
			return web.Fail(err)
		}
		if !active {
			_ = auth.Logout(r)
			inertia.Flash(r, "error", "Akun Anda sedang dinonaktifkan oleh administrator.")
			return web.Redirect("/login")
		}
		role, _ = db.SelectOne[string](
			r,
			"select coalesce((select role from rail_staff where user_id=?), 'PENGGUNA')",
			user.ID,
		)
	}
	if next := safeNext(input.Next); next != "" {
		return web.Redirect(next)
	}
	switch role {
	case "ADMIN":
		return web.Redirect("/admin")
	case "OPERATOR":
		return web.Redirect("/admin/data")
	case "INSPECTOR":
		return web.Redirect("/inspector")
	}
	return auth.RedirectIntendedRoute("dashboard")
}

func Logout(r *web.Request) *web.Response {
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}
	return web.Redirect("/")
}

func UpdateName(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	active, err := accountActive(r, user.ID)
	if err != nil {
		return web.Fail(err)
	}
	if !active {
		_ = auth.Logout(r)
		return web.Abort(http.StatusForbidden)
	}

	var input struct {
		Name string `json:"name"`
	}
	if err := r.ValidateInto(&input, rule.Field(&input.Name, rule.Required, rule.Max(255))); err != nil {
		return web.Fail(err)
	}
	_, err = db.Exec(r, "update users set name=?, updated_at=current_timestamp where id=?",
		input.Name, user.ID)
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "notice", "Nama profil berhasil diperbarui.")
	return web.Redirect("/account")
}

func ChangePassword(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	active, err := accountActive(r, user.ID)
	if err != nil {
		return web.Fail(err)
	}
	if !active {
		_ = auth.Logout(r)
		return web.Abort(http.StatusForbidden)
	}

	var input struct {
		Current  string `json:"current_password"`
		Password string `json:"password"`
	}
	err = r.ValidateInto(&input,
		rule.Field(&input.Current, rule.Required, auth.CurrentPassword),
		rule.Field(&input.Password, rule.Required, rule.Password, hash.Password, rule.Confirmed),
	)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.UpdatePassword(r, input.Password); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "notice", "Kata sandi berhasil diperbarui.")
	return web.Redirect("/account")
}

func SendReset(r *web.Request) *web.Response {
	var input struct {
		Email string `json:"email" transform:"lowercase"`
	}
	if err := r.ValidateInto(&input, rule.Field(&input.Email, rule.Required, rule.Email)); err != nil {
		return web.Fail(err)
	}
	if err := auth.SendResetLink[models.User](r, input.Email); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "notice", "Jika alamat tersebut terdaftar, tautan pemulihan akan dikirim.")
	return web.Redirect("/forgot-password")
}

func Reset(r *web.Request) *web.Response {
	var input struct {
		Email    string `json:"email" transform:"lowercase"`
		Token    string `json:"token"`
		Password string `json:"password"`
	}
	err := r.ValidateInto(&input,
		rule.Field(&input.Email, rule.Required, rule.Email),
		rule.Field(&input.Token, rule.Required),
		rule.Field(&input.Password, rule.Required, rule.Password, hash.Password, rule.Confirmed),
	)
	if err != nil {
		return web.Fail(err)
	}
	if _, err := auth.ResetPassword[models.User](r, input.Email, input.Token, input.Password); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "notice", "Kata sandi berhasil diatur ulang. Silakan masuk.")
	return web.Redirect("/login")
}