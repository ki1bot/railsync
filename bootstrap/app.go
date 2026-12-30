package bootstrap

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/postgres"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/jobs"
	"app/listeners"
	"app/models"
	"app/resources"
	"app/routes"
	"app/services"
)

func Options() laravel.Options {
	return laravel.Options{
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Web.Append(auth.Session[models.User]{})

			m.Web.Append(inertia.Middleware{
				Share:     share,
				ErrorPage: "Error",
			})
		},
		Views: resources.Views,

		Drivers:    []db.Driver{postgres.Driver},
		Migrations: migrations.All,
		Schema:     schema.Dumps,
		Seeders:    seeders.All,

		Commands:  commands.All,
		Schedule:  commands.Schedule,
		Listeners: listeners.All,
		Jobs:      jobs.All,

		Services: laravel.BuildServices(services.New),
	}
}

func share(r *web.Request) (inertia.Props, error) {
	authProps := map[string]any{
		"signed":    false,
		"admin":     false,
		"operator":  false,
		"inspector": false,
		"role":      "",
		"name":      "",
		"email":     "",
	}

	if user := models.CurrentUser(r); user != nil {
		role, err := db.SelectOne[string](
			r,
			"select coalesce((select role from rail_staff where user_id=?), 'PENGGUNA')",
			user.ID,
		)
		if err == nil {
			authProps["signed"] = true
			authProps["role"] = role
			authProps["name"] = user.Name
			authProps["email"] = user.Email
			authProps["admin"] = role == "ADMIN"
			authProps["operator"] = role == "ADMIN" || role == "OPERATOR"
			authProps["inspector"] = role == "INSPECTOR"
		}
	}

	return inertia.Props{
		"name":   config.From(r).App.Name,
		"status": r.Session().Get("status"),
		"auth":   authProps,
	}, nil
}
