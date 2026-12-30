package routes

import (
	"net/http"

	"app/handlers/account"
	"app/handlers/admin"
	"app/handlers/welcome"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", welcome.Show)

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/login", account.Page("login")).Name("login")
		route.Get("/register", account.Page("register"))
		route.Get("/forgot-password", account.Page("forgot"))
		route.Get("/reset-password/{token}", account.Page("reset")).Name("password.reset")

		route.Post("/login", account.Login).
			Middleware(middleware.ThrottlePerMinute(10))

		route.Post("/register", account.Register).
			Middleware(middleware.ThrottlePerMinute(5))

		route.Post("/forgot-password", account.SendReset).
			Middleware(middleware.ThrottlePerMinute(5))

		route.Post("/reset-password", account.Reset).
			Middleware(middleware.ThrottlePerMinute(5))
	})

	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Get("/account", account.Page("profile")).Name("dashboard")
		route.Post("/account/profile", account.UpdateName)

		route.Post("/account/password", account.ChangePassword).
			Middleware(middleware.ThrottlePerMinute(5))

		route.Post("/logout", account.Logout)

		route.Get("/admin", admin.Index)
		route.Get("/admin/data", admin.Data)
		route.Get("/inspector", welcome.InspectorPage)

		route.Post("/admin/stations", admin.StoreStation)
		route.Post("/admin/stations/{code}/update", admin.UpdateStation)
		route.Post("/admin/stations/{code}/toggle", admin.ToggleStation)
		route.Post("/admin/stations/{code}/delete", admin.DeleteStation)

		route.Post("/admin/schedules", admin.StoreSchedule)
		route.Post("/admin/schedules/{id}/update", admin.UpdateSchedule)
		route.Post("/admin/schedules/{id}/status", admin.UpdateScheduleStatus)
		route.Post("/admin/schedules/{id}/delete", admin.DeleteSchedule)

		route.Post("/admin/users/{id}/role", admin.UpdateUserRole)
		route.Post("/admin/users/{id}/status", admin.UpdateUserStatus)
		route.Post("/admin/settings", admin.UpdateSettings)
		route.Post("/admin/expired", admin.ExpireReservations)

		route.Post("/reservations", welcome.Reserve)
		route.Post("/reservations/{booking}/pay", welcome.Pay)
		route.Post("/reservations/{booking}/cancel", welcome.Action("cancel"))
		route.Post("/inspection", welcome.Inspect)
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
