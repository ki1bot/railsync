package seeders

import (
	"context"

	"app/database/factories"
	"app/models"

	laravel "go.laravel.com"
	"go.laravel.com/db"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database, WithoutEvents: true},
	{Name: "rail-demo", Run: railDemo, WithoutEvents: true},
}

func database(ctx context.Context) error {
	_, err := factories.User.Create(ctx, func(user *models.User) {
		user.Name = "Test User"
		user.Email = "test@example.com"
	})
	return err
}

func railDemo(ctx context.Context) error {
	statements := []string{
		`insert into stations(code,name) values
		    ('BKS','Bekasi'),('BD','Bandung')
		 on conflict(code) do nothing`,
		`insert into schedules(train,origin,destination,departs,arrives,fare)
		 select 'Parahyangan Demo','BKS','BD',
		        ((now() at time zone 'Asia/Jakarta')::date+d+time '08:00') at time zone 'Asia/Jakarta',
		        ((now() at time zone 'Asia/Jakarta')::date+d+time '10:50') at time zone 'Asia/Jakarta',
		        95000
		 from generate_series(1,7) as days(d)
		 on conflict(train,departs) do nothing`,
		`insert into schedule_seats(schedule_id,label)
		 select s.id,lpad(n::text,2,'0') || side
		 from schedules s cross join generate_series(1,8) rows(n)
		 cross join (values('A'),('B'),('C'),('D')) sides(side)
		 where s.train='Parahyangan Demo' and s.origin='BKS'
		   and s.destination='BD' and s.departs>now()
		 on conflict(schedule_id,label) do nothing`,
	}
	for _, statement := range statements {
		if _, err := db.Exec(ctx, statement); err != nil {
			return err
		}
	}
	return nil
}