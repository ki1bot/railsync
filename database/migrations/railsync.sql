create table rail_settings (
    singleton boolean primary key default true check (singleton),
    max_passengers integer not null default 4 check (max_passengers between 1 and 32),
    hold_minutes integer not null default 15 check (hold_minutes > 0),
    booking_cutoff_minutes integer not null default 30 check (booking_cutoff_minutes >= 0),
    checkin_minutes integer not null default 120 check (checkin_minutes > 0),
    cancel_minutes integer not null default 60 check (cancel_minutes >= 0),
    fee_percent integer not null default 10 check (fee_percent between 0 and 100)
);

insert into rail_settings(singleton) values (true);

create table stations (
    code text primary key,
    name text not null,
    timezone text not null default 'Asia/Jakarta'
);

create table schedules (
    id bigint generated always as identity primary key,
    train text not null,
    origin text not null references stations,
    destination text not null references stations,
    departs timestamptz not null,
    arrives timestamptz not null,
    fare integer not null check (fare > 0),
    check (origin <> destination and arrives > departs),
    unique(train, departs)
);

create index schedules_search on schedules(origin, destination, departs);

create table reservations (
    id uuid primary key default gen_random_uuid(),
    user_id bigint not null references users(id),
    schedule_id bigint not null references schedules,
    request_key uuid not null,
    passengers jsonb not null,
    total bigint not null check (total > 0),
    status text not null check (status in ('PENDING_PAYMENT','CONFIRMED','EXPIRED','CANCELLED')),
    expires timestamptz not null,
    created_at timestamptz not null default now(),
    unique(user_id, request_key),
    unique(id, schedule_id)
);

create index reservations_expiry on reservations(expires) where status='PENDING_PAYMENT';

create table schedule_seats (
    schedule_id bigint not null references schedules,
    label text not null,
    holder uuid,
    primary key(schedule_id, label),
    foreign key(holder, schedule_id) references reservations(id, schedule_id)
);

create index seats_by_holder on schedule_seats(holder) where holder is not null;

create table payments (
    reservation_id uuid primary key references reservations,
    reference uuid not null unique default gen_random_uuid(),
    amount bigint not null check (amount > 0),
    paid_at timestamptz not null default now()
);

create table tickets (
    token uuid primary key default gen_random_uuid(),
    reservation_id uuid not null references payments(reservation_id),
    seat text not null,
    passenger text not null,
    checked_at timestamptz,
    inspector_id bigint references users(id),
    cancelled boolean not null default false,
    unique(reservation_id,seat),
    check ((checked_at is null) = (inspector_id is null))
);

create table rail_staff (
    user_id bigint primary key references users(id),
    role text not null check (role in ('ADMIN','OPERATOR','INSPECTOR'))
);

create table refunds (
    reservation_id uuid primary key references payments(reservation_id),
    amount bigint not null check (amount >= 0),
    created_at timestamptz not null default now()
);

create table audit_logs (
    id bigint generated always as identity primary key,
    reservation_id uuid not null references reservations,
    actor_id bigint references users(id),
    action text not null,
    created_at timestamptz not null default now()
);

create function rail_book(actor bigint, trip bigint, request_id uuid, people jsonb)
returns text language plpgsql as $$
declare
    cfg rail_settings%rowtype;
    journey schedules%rowtype;
    prior reservations%rowtype;
    booking uuid;
    n integer;
    available integer;
begin
    perform pg_advisory_xact_lock(hashtextextended(actor::text || ':' || request_id::text,0));
    select * into prior from reservations where user_id=actor and request_key=request_id;
    if found then
        if prior.schedule_id=trip and prior.passengers=people then return prior.id::text; end if;
        return 'CONFLICT';
    end if;
    select * into strict cfg from rail_settings;
    if jsonb_typeof(people) is distinct from 'array' then return 'INVALID'; end if;
    n := jsonb_array_length(people);
    if n not between 1 and cfg.max_passengers then return 'INVALID'; end if;
    if exists(select from jsonb_array_elements(people) p where
        jsonb_typeof(p->'name') is distinct from 'string' or
        jsonb_typeof(p->'seat') is distinct from 'string' or
        length(trim(p->>'name')) not between 1 and 120) then return 'INVALID'; end if;
    select * into journey from schedules where id=trip for update;
    if not found then return 'MISSING'; end if;
    if journey.departs <= clock_timestamp()+make_interval(mins=>cfg.booking_cutoff_minutes)
        then return 'CLOSED'; end if;
    select count(*) into available from schedule_seats
        where schedule_id=trip and holder is null
        and label in (select p->>'seat' from jsonb_array_elements(people) p);
    if available <> n then return 'CONFLICT'; end if;
    insert into reservations(user_id,schedule_id,request_key,passengers,total,status,expires)
        values(actor,trip,request_id,people,journey.fare::bigint*n,'PENDING_PAYMENT',
        least(journey.departs,clock_timestamp()+make_interval(mins=>cfg.hold_minutes))) returning id into booking;
    update schedule_seats set holder=booking where schedule_id=trip
        and label in (select p->>'seat' from jsonb_array_elements(people) p);
    insert into audit_logs(reservation_id,actor_id,action) values(booking,actor,'RESERVED');
    return booking::text;
end $$;

create function rail_expire(booking uuid) returns boolean language plpgsql as $$
begin
    update reservations set status='EXPIRED' where id=booking and status='PENDING_PAYMENT'
        and expires<=clock_timestamp();
    if not found then return false; end if;
    update schedule_seats set holder=null where holder=booking;
    insert into audit_logs(reservation_id,action) values(booking,'EXPIRED');
    return true;
end $$;

create function rail_action(actor bigint, booking uuid, operation text)
returns text language plpgsql as $$
declare
    res reservations%rowtype;
    trip schedules%rowtype;
    cfg rail_settings%rowtype;
begin
    select * into res from reservations where id=booking and user_id=actor for update;
    if not found then return 'MISSING'; end if;
    if rail_expire(booking) or res.status='EXPIRED' then return 'EXPIRED'; end if;
    select * into strict trip from schedules where id=res.schedule_id;
    select * into strict cfg from rail_settings;
    if operation='pay' then
        if res.status='CONFIRMED' then return 'OK'; end if;
        if res.status<>'PENDING_PAYMENT' then return 'CONFLICT'; end if;
        insert into payments(reservation_id,amount) values(booking,res.total);
        insert into tickets(reservation_id,seat,passenger)
            select booking,p->>'seat',trim(p->>'name') from jsonb_array_elements(res.passengers) p;
        update reservations set status='CONFIRMED' where id=booking;
        insert into audit_logs(reservation_id,actor_id,action) values(booking,actor,'PAID');
    elsif operation='cancel' then
        if res.status='CANCELLED' then return 'OK'; end if;
        if res.status='CONFIRMED' then
            if clock_timestamp()>=trip.departs-make_interval(mins=>cfg.cancel_minutes)
                or exists(select from tickets where reservation_id=booking and checked_at is not null)
                then return 'CLOSED'; end if;
            insert into refunds(reservation_id,amount) values(booking,res.total*(100-cfg.fee_percent)/100);
            update tickets set cancelled=true where reservation_id=booking;
        end if;
        update reservations set status='CANCELLED' where id=booking;
        update schedule_seats set holder=null where holder=booking;
        insert into audit_logs(reservation_id,actor_id,action) values(booking,actor,'CANCELLED');
    else return 'INVALID';
    end if;
    return 'OK';
end $$;

create function rail_checkin(actor bigint, trip bigint, code uuid) returns text language plpgsql as $$
declare
    booking uuid;
    departure timestamptz;
    window_minutes integer;
begin
    if not exists(select from rail_staff where user_id=actor and role='INSPECTOR') then return 'DENIED'; end if;
    select r.id,s.departs into booking,departure from reservations r join tickets t on t.reservation_id=r.id
        join schedules s on s.id=r.schedule_id
        where t.token=code and r.schedule_id=trip and r.status='CONFIRMED' for update of r;
    if not found then return 'MISSING'; end if;
    select checkin_minutes into strict window_minutes from rail_settings;
    if clock_timestamp() not between departure-make_interval(mins=>window_minutes) and departure
        then return 'CLOSED'; end if;
    update tickets set checked_at=clock_timestamp(),inspector_id=actor
        where token=code and checked_at is null and not cancelled;
    if not found then return 'CONFLICT'; end if;
    insert into audit_logs(reservation_id,actor_id,action) values(booking,actor,'CHECKED_IN');
    return 'OK';
end $$;