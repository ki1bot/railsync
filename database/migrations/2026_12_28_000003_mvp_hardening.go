package migrations

import (
	"context"

	"go.laravel.com/db"
)

func mvpHardening(ctx context.Context) error {
	statements := []string{
		`alter table stations add column if not exists active boolean not null default true`,
		`alter table schedules add column if not exists status text not null default 'SCHEDULED' check (status in ('SCHEDULED','DEPARTED','CANCELLED'))`,
		`alter table reservations
			add column if not exists train_snapshot text,
			add column if not exists origin_snapshot text,
			add column if not exists destination_snapshot text,
			add column if not exists departs_snapshot timestamptz,
			add column if not exists arrives_snapshot timestamptz`,
		`update reservations r
		 set train_snapshot = coalesce(r.train_snapshot, s.train),
		     origin_snapshot = coalesce(r.origin_snapshot, s.origin),
		     destination_snapshot = coalesce(r.destination_snapshot, s.destination),
		     departs_snapshot = coalesce(r.departs_snapshot, s.departs),
		     arrives_snapshot = coalesce(r.arrives_snapshot, s.arrives)
		 from schedules s
		 where s.id = r.schedule_id
		   and r.train_snapshot is null`,
		`alter table payments add column if not exists method text not null default 'VIRTUAL_ACCOUNT'`,
		`create table if not exists payment_events (
			id bigint generated always as identity primary key,
			reservation_id uuid not null references reservations(id),
			reference uuid,
			method text not null,
			outcome text not null check (outcome in ('SUCCEEDED','FAILED')),
			amount bigint not null check (amount > 0),
			actor_id bigint references users(id),
			reason text not null default '',
			created_at timestamptz not null default now()
		)`,
		`create index if not exists payment_events_by_reservation on payment_events(reservation_id, created_at desc)`,
		`create table if not exists rail_account_status (
			user_id bigint primary key references users(id),
			active boolean not null default true,
			updated_at timestamptz not null default now()
		)`,
		`create table if not exists system_audit_logs (
			id bigint generated always as identity primary key,
			actor_id bigint references users(id),
			entity_type text not null,
			entity_id text not null,
			action text not null,
			detail jsonb not null default '{}'::jsonb,
			created_at timestamptz not null default now()
		)`,
		`create index if not exists system_audit_logs_created on system_audit_logs(created_at desc, id desc)`,
		`create table if not exists ticket_validations (
			id bigint generated always as identity primary key,
			schedule_id bigint not null references schedules(id),
			ticket_ref text not null,
			inspector_id bigint not null references users(id),
			outcome text not null,
			created_at timestamptz not null default now()
		)`,
		`create index if not exists ticket_validations_inspector on ticket_validations(inspector_id, created_at desc)`,
		`create or replace function rail_book(actor bigint, trip bigint, request_id uuid, people jsonb)
returns text language plpgsql as $$
declare
    cfg rail_settings%rowtype;
    journey schedules%rowtype;
    prior reservations%rowtype;
    booking uuid;
    n integer;
    available integer;
    expired_id uuid;
begin
    perform pg_advisory_xact_lock(hashtextextended(actor::text || ':' || request_id::text,0));

    select * into prior from reservations
    where user_id=actor and request_key=request_id;

    if found then
        if prior.schedule_id=trip and prior.passengers=people then
            return prior.id::text;
        end if;

        return 'CONFLICT';
    end if;

    select * into strict cfg from rail_settings;

    if jsonb_typeof(people) is distinct from 'array' then
        return 'INVALID';
    end if;

    n := jsonb_array_length(people);

    if n not between 1 and cfg.max_passengers then
        return 'INVALID';
    end if;

    if exists(
        select from jsonb_array_elements(people) p where
            jsonb_typeof(p->'name') is distinct from 'string' or
            jsonb_typeof(p->'seat') is distinct from 'string' or
            length(trim(p->>'name')) not between 1 and 120
    ) then
        return 'INVALID';
    end if;

    select * into journey from schedules where id=trip for update;

    if not found then
        return 'MISSING';
    end if;

    if journey.status <> 'SCHEDULED'
        or journey.departs <= clock_timestamp()+make_interval(mins=>cfg.booking_cutoff_minutes) then
        return 'CLOSED';
    end if;

    for expired_id in
        select r.id from reservations r
        where r.schedule_id=trip
          and r.status='PENDING_PAYMENT'
          and r.expires<=clock_timestamp()
          and exists(
              select 1 from schedule_seats k
              where k.holder=r.id
                and k.label in (
                    select p->>'seat' from jsonb_array_elements(people) p
                )
          )
        order by r.id for update
    loop
        perform rail_expire(expired_id);
    end loop;

    perform label from schedule_seats
    where schedule_id=trip
      and label in (
          select p->>'seat' from jsonb_array_elements(people) p
      )
    order by label for update;

    select count(*) into available
    from schedule_seats
    where schedule_id=trip and holder is null
      and label in (
          select p->>'seat' from jsonb_array_elements(people) p
      );

    if available <> n then
        return 'CONFLICT';
    end if;

    insert into reservations(
        user_id,
        schedule_id,
        request_key,
        passengers,
        total,
        status,
        expires,
        train_snapshot,
        origin_snapshot,
        destination_snapshot,
        departs_snapshot,
        arrives_snapshot
    )
    values(
        actor,
        trip,
        request_id,
        people,
        journey.fare::bigint*n,
        'PENDING_PAYMENT',
        least(
            journey.departs,
            clock_timestamp()+make_interval(mins=>cfg.hold_minutes)
        ),
        journey.train,
        journey.origin,
        journey.destination,
        journey.departs,
        journey.arrives
    )
    returning id into booking;

    update schedule_seats
    set holder=booking
    where schedule_id=trip
      and label in (
          select p->>'seat' from jsonb_array_elements(people) p
      );

    insert into audit_logs(reservation_id,actor_id,action)
    values(booking,actor,'RESERVED');

    return booking::text;
end $$;`,
		`create or replace function rail_pay(actor bigint, booking uuid, pay_method text, simulate_fail boolean)
returns text language plpgsql as $$
declare
    res reservations%rowtype;
    chosen_method text;
    pay_ref uuid;
begin
    chosen_method := coalesce(nullif(upper(trim(pay_method)), ''), 'VIRTUAL_ACCOUNT');
    if chosen_method not in ('VIRTUAL_ACCOUNT','EWALLET','BANK_TRANSFER','QRIS') then
        return 'INVALID';
    end if;

    select * into res from reservations where id=booking and user_id=actor for update;
    if not found then return 'MISSING'; end if;
    if rail_expire(booking) or res.status='EXPIRED' then return 'EXPIRED'; end if;
    if res.status='CONFIRMED' then return 'OK'; end if;
    if res.status<>'PENDING_PAYMENT' then return 'CONFLICT'; end if;

    if simulate_fail then
        insert into payment_events(reservation_id, method, outcome, amount, actor_id, reason)
        values(booking, chosen_method, 'FAILED', res.total, actor, 'Simulasi pembayaran ditolak');
        insert into audit_logs(reservation_id, actor_id, action)
        values(booking, actor, 'PAYMENT_FAILED');
        return 'FAILED';
    end if;

    insert into payments(reservation_id, amount, method)
    values(booking, res.total, chosen_method)
    returning reference into pay_ref;

    insert into payment_events(reservation_id, reference, method, outcome, amount, actor_id)
    values(booking, pay_ref, chosen_method, 'SUCCEEDED', res.total, actor);

    insert into tickets(reservation_id, seat, passenger)
    select booking, p->>'seat', trim(p->>'name') from jsonb_array_elements(res.passengers) p;

    update reservations set status='CONFIRMED' where id=booking;
    insert into audit_logs(reservation_id, actor_id, action) values(booking, actor, 'PAID');
    return 'OK';
end $$;`,
		`create or replace function rail_checkin(actor bigint, trip bigint, code uuid) returns text language plpgsql as $$
declare
    booking uuid;
    departure timestamptz;
    window_minutes integer;
    ref text := left(code::text, 8);
begin
    if not exists(select from rail_staff where user_id=actor and role='INSPECTOR') then return 'DENIED'; end if;
    select r.id, coalesce(r.departs_snapshot, s.departs) into booking, departure
    from reservations r
    join tickets t on t.reservation_id=r.id
    join schedules s on s.id=r.schedule_id
    where t.token=code and r.schedule_id=trip and r.status='CONFIRMED'
    for update of r;

    if not found then
        if exists(select 1 from schedules where id=trip) then
            insert into ticket_validations(schedule_id, ticket_ref, inspector_id, outcome)
            values(trip, ref, actor, 'MISSING');
        end if;
        return 'MISSING';
    end if;

    select checkin_minutes into strict window_minutes from rail_settings;
    if clock_timestamp() not between departure-make_interval(mins=>window_minutes) and departure then
        insert into ticket_validations(schedule_id, ticket_ref, inspector_id, outcome)
        values(trip, ref, actor, 'CLOSED');
        return 'CLOSED';
    end if;

    update tickets set checked_at=clock_timestamp(), inspector_id=actor
    where token=code and checked_at is null and not cancelled;
    if not found then
        insert into ticket_validations(schedule_id, ticket_ref, inspector_id, outcome)
        values(trip, ref, actor, 'CONFLICT');
        return 'CONFLICT';
    end if;

    insert into ticket_validations(schedule_id, ticket_ref, inspector_id, outcome)
    values(trip, ref, actor, 'OK');
    insert into audit_logs(reservation_id, actor_id, action) values(booking, actor, 'CHECKED_IN');
    return 'OK';
end $$;`,
	}

	for _, statement := range statements {
		if _, err := db.Exec(ctx, statement); err != nil {
			return err
		}
	}

	return nil
}
