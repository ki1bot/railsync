package migrations

import (
	"context"
	_ "embed"
	"strings"

	"go.laravel.com/db"
)

//go:embed railsync.sql
var railSQL string

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_users_table", Run: createUsersTable},
	{Name: "0001_01_01_000001_create_cache_table", Run: createCacheTable},
	{Name: "0001_01_01_000002_create_jobs_table", Run: createJobsTable},
	{Name: "2026_12_23_000001_create_rail_system", Run: createRailSystem},
	{Name: "2026_12_23_000002_lazy_expiry", Run: lazyExpiry},
	{Name: "2026_12_28_000003_mvp_hardening", Run: mvpHardening},
}

func createRailSystem(ctx context.Context) error {
	for _, statement := range strings.Split(railSQL, "\n\n") {
		if strings.TrimSpace(statement) == "" {
			continue
		}

		if _, err := db.Exec(ctx, statement); err != nil {
			return err
		}
	}

	return nil
}
