package migrations

import (
	"context"

	"go.laravel.com/db"
)

func lazyExpiry(ctx context.Context) error {
	_, err := db.Exec(ctx, `create or replace function rail_book(actor bigint, trip bigint, request_id uuid, people jsonb)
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

    if journey.departs <= clock_timestamp()+make_interval(mins=>cfg.booking_cutoff_minutes) then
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
        expires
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
        )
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
end $$;`)

	return err
}
