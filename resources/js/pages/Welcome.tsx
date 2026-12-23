import { Form, Head, Link, usePage } from '@inertiajs/react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';

import { Errors, field, money, Notice, panel, primary, RailShell, secondary } from '@/components/RailShell';

type Trip = {
    id: number;
    train: string;
    origin: string;
    destination: string;
    departure: string;
    arrival: string;
    fare: number;
    free: number;
};

type Seat = {
    label: string;
    status: 'AVAILABLE' | 'HELD' | 'BOOKED' | 'UNAVAILABLE';
};

type Booking = {
    id: string;
    train: string;
    origin: string;
    destination: string;
    status: string;
    total: number;
    deadline: string;
    deadline_unix: number;
    can_cancel: boolean;
    refund: number;
    payment_reference: string;
    paid_at: string;
};

type Ticket = {
    token: string;
    trip: number;
    train: string;
    origin: string;
    destination: string;
    departure: string;
    arrival: string;
    passenger: string;
    seat: string;
    status: string;
};

type Filters = {
    origin: string;
    destination: string;
    date: string;
    count: number;
};

type Props = {
    signed: boolean;
    inspector: boolean;
    admin: boolean;
    maximum: number;
    serverUnix: number;
    stations: { code: string; name: string }[];
    filters: Filters;
    trips: Trip[];
    trip: number;
    seats: Seat[];
    bookings: Booking[];
    tickets: Ticket[];
};

const statuses: Record<string, string> = {
    AVAILABLE: 'Tersedia',
    HELD: 'Ditahan',
    BOOKED: 'Terisi',
    UNAVAILABLE: 'Tidak tersedia',
    PENDING_PAYMENT: 'Menunggu pembayaran',
    CONFIRMED: 'Terkonfirmasi',
    EXPIRED: 'Kedaluwarsa',
    CANCELLED: 'Dibatalkan',
    ISSUED: 'Tiket aktif',
    CHECKED_IN: 'Sudah check-in',
};

const seatColors: Record<Seat['status'], string> = {
    AVAILABLE: 'border-slate-300 bg-white text-[#174b79] hover:border-[#174b79]',
    HELD: 'border-amber-200 bg-amber-50 text-amber-900',
    BOOKED: 'border-slate-300 bg-slate-200 text-slate-700',
    UNAVAILABLE: 'border-slate-200 bg-slate-100 text-slate-500 line-through',
};

function requestId() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));

    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;

    const hex = Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join('');

    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

function SeatForm({ trip, seats, count, signed }: { trip: Trip; seats: Seat[]; count: number; signed: boolean }) {
    const [names, setNames] = useState<Record<string, string>>({});
    const [key, setKey] = useState('');

    const selected = seats.filter((s) => s.status === 'AVAILABLE' && Object.hasOwn(names, s.label)).map((s) => s.label);

    const preset = seats.length > 0 && seats.every((s) => /^\d+[A-D]$/.test(s.label));

    const rows = Array.from(new Set(seats.map((s) => s.label.slice(0, -1))));

    const byLabel = new Map(seats.map((s) => [s.label, s]));

    function change(values: Record<string, string>) {
        setNames(values);
        setKey(requestId());
    }

    function seatButton(seat: Seat | undefined, fallback: string, processing: boolean) {
        if (!seat) {
            return <span key={fallback} aria-hidden="true" />;
        }

        const active = selected.includes(seat.label);

        return (
            <button
                key={seat.label}
                type="button"
                aria-pressed={active}
                aria-label={`Kursi ${seat.label}: ${active ? 'dipilih' : statuses[seat.status]}`}
                disabled={!signed || processing || seat.status !== 'AVAILABLE' || (!active && selected.length >= count)}
                className={`min-h-12 rounded-md border px-2 py-2 text-sm font-semibold disabled:cursor-default ${
                    active ? 'border-[#174b79] bg-[#174b79] text-white' : seatColors[seat.status]
                }`}
                onClick={() => {
                    const next = { ...names };

                    if (active) {
                        delete next[seat.label];
                    } else {
                        next[seat.label] = '';
                    }

                    change(next);
                }}
            >
                {seat.label}

                <span className="block text-[10px] font-normal">{active ? 'Dipilih' : statuses[seat.status]}</span>
            </button>
        );
    }

    return (
        <Form action="/reservations" method="post" className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            {({ processing, errors }) => (
                <>
                    <input type="hidden" name="trip" value={trip.id} />

                    <input type="hidden" name="request_key" value={key} />

                    <input
                        type="hidden"
                        name="people"
                        value={JSON.stringify(
                            selected.map((seat) => ({
                                seat,
                                name: names[seat],
                            })),
                        )}
                    />

                    <fieldset className="min-w-0 space-y-3" disabled={processing}>
                        <legend className="font-semibold">
                            {signed ? `Pilih ${count} kursi` : 'Ketersediaan kursi'}
                        </legend>

                        <div className="flex flex-wrap gap-2 text-xs">
                            {Object.entries(seatColors).map(([status, color]) => (
                                <span key={status} className={`rounded border px-2 py-1 ${color}`}>
                                    {statuses[status]}
                                </span>
                            ))}

                            <span className="rounded bg-[#174b79] px-2 py-1 text-white">Dipilih</span>
                        </div>

                        {preset ? (
                            <div className="mx-auto max-w-md space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                <div className="grid grid-cols-[1fr_1fr_24px_1fr_1fr] gap-2 text-center text-xs font-semibold">
                                    <span>A</span>
                                    <span>B</span>
                                    <span />
                                    <span>C</span>
                                    <span>D</span>
                                </div>

                                {rows.map((row) => (
                                    <div key={row} className="grid grid-cols-[1fr_1fr_24px_1fr_1fr] gap-2">
                                        {seatButton(byLabel.get(row + 'A'), row + 'A', processing)}

                                        {seatButton(byLabel.get(row + 'B'), row + 'B', processing)}

                                        <span className="self-center text-center text-xs text-slate-500">{row}</span>

                                        {seatButton(byLabel.get(row + 'C'), row + 'C', processing)}

                                        {seatButton(byLabel.get(row + 'D'), row + 'D', processing)}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                {seats.map((seat) => seatButton(seat, seat.label, processing))}
                            </div>
                        )}
                    </fieldset>

                    <div className="space-y-4 rounded-md bg-slate-50 p-4">
                        <h3 className="font-semibold">Data penumpang dan total</h3>

                        <p className="text-sm text-slate-600">
                            {selected.length} dari {count} kursi dipilih
                        </p>

                        {selected.map((seat) => (
                            <label key={seat} className="block text-sm font-medium">
                                Nama penumpang · {seat}
                                <input
                                    className={field}
                                    value={names[seat]}
                                    required
                                    maxLength={120}
                                    onChange={(e) =>
                                        change({
                                            ...names,
                                            [seat]: e.target.value,
                                        })
                                    }
                                />
                            </label>
                        ))}

                        <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                            <span className="text-sm">Total sementara</span>

                            <strong className="text-xl">{money.format(trip.fare * selected.length)}</strong>
                        </div>

                        <Errors errors={errors} />

                        {signed ? (
                            <button
                                className={`${primary} w-full`}
                                type="submit"
                                disabled={
                                    processing ||
                                    selected.length !== count ||
                                    selected.some((seat) => !names[seat].trim())
                                }
                            >
                                {processing ? 'Memproses…' : 'Pesan kursi'}
                            </button>
                        ) : (
                            <Link href="/login" className={`${primary} w-full`}>
                                Masuk untuk memesan
                            </Link>
                        )}
                    </div>
                </>
            )}
        </Form>
    );
}

function BookingRow({ booking, now }: { booking: Booking; now: number }) {
    const left = Math.max(0, booking.deadline_unix - now);

    const pending = booking.status === 'PENDING_PAYMENT' && left > 0;

    const status = booking.status === 'PENDING_PAYMENT' && !pending ? 'EXPIRED' : booking.status;

    const countdown = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

    return (
        <article className="grid gap-4 border-t border-slate-200 p-4 sm:grid-cols-[1fr_auto] sm:p-5">
            <div className="min-w-0 space-y-2">
                <p className="text-lg font-semibold">{booking.train}</p>

                <p className="text-sm">
                    {booking.origin} → {booking.destination} · {statuses[status] ?? status}
                </p>

                <p className="break-all text-xs text-slate-600">Kode reservasi: {booking.id}</p>

                {pending && (
                    <p className="text-sm text-amber-900">
                        Bayar sebelum {booking.deadline} · <strong className="tabular-nums">{countdown}</strong>
                    </p>
                )}

                {booking.payment_reference && (
                    <div className="space-y-1 text-sm text-slate-600">
                        <p className="break-all">Referensi pembayaran: {booking.payment_reference}</p>

                        <p>Dibayar: {booking.paid_at}</p>

                        {status === 'CANCELLED' && <p>Refund simulasi: {money.format(booking.refund)}</p>}
                    </div>
                )}
            </div>

            <div className="grid content-start gap-2 sm:text-right">
                <strong className="text-lg">{money.format(booking.total)}</strong>

                {pending && (
                    <Form action={`/reservations/${booking.id}/pay`} method="post">
                        {({ processing }) => (
                            <button disabled={processing} className={primary}>
                                {processing ? 'Memproses…' : 'Bayar simulasi'}
                            </button>
                        )}
                    </Form>
                )}

                {booking.can_cancel && (pending || status === 'CONFIRMED') && (
                    <Form
                        action={`/reservations/${booking.id}/cancel`}
                        method="post"
                        onBefore={() => window.confirm('Batalkan reservasi beserta seluruh tiketnya?')}
                    >
                        {({ processing }) => (
                            <button
                                disabled={processing}
                                className="min-h-10 text-sm font-medium text-red-700 underline"
                            >
                                Batalkan reservasi
                            </button>
                        )}
                    </Form>
                )}
            </div>
        </article>
    );
}

export default function Welcome(p: Props) {
    const flash = usePage().flash;
    const notice = flash?.notice;

    const [clock, setClock] = useState({
        base: p.serverUnix,
        elapsed: 0,
    });

    const [origin, setOrigin] = useState(p.filters.origin);
    const [destination, setDestination] = useState(p.filters.destination);

    const [sort, setSort] = useState('departure');

    const invalidRoute = origin !== '' && origin === destination;

    const selectedTrip = p.trips.find((trip) => trip.id === p.trip);

    const trips = sort === 'price' ? [...p.trips].sort((a, b) => a.fare - b.fare || a.id - b.id) : p.trips;

    const now = p.serverUnix + (clock.base === p.serverUnix ? clock.elapsed : 0);

    useEffect(() => {
        const start = performance.now();

        const timer = window.setInterval(() => {
            setClock({
                base: p.serverUnix,
                elapsed: Math.floor((performance.now() - start) / 1000),
            });
        }, 1000);

        return () => window.clearInterval(timer);
    }, [p.serverUnix]);

    function station(code: string) {
        return p.stations.find((station) => station.code === code)?.name ?? code;
    }

    return (
        <RailShell signed={p.signed} admin={p.admin}>
            <Head title="Cari perjalanan kereta" />

            <div className="bg-[#17344f] text-white print:hidden">
                <div className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12">
                    <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Pesan tiket kereta</h1>

                    <p className="mt-2 text-sm text-slate-200">Pilih rute dan tanggal keberangkatan.</p>
                </div>
            </div>

            <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6">
                {typeof flash?.error === 'string' && (
                    <div className="print:hidden">
                        <Errors errors={{ error: flash.error }} />
                    </div>
                )}

                {typeof notice === 'string' && (
                    <div className="print:hidden">
                        <Notice value={notice} />
                    </div>
                )}

                <section className={`${panel} p-4 sm:p-5 print:hidden`}>
                    <Form
                        action="/"
                        method="get"
                        className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_110px_auto]"
                    >
                        {({ processing }) => (
                            <>
                                <label className="text-sm font-medium">
                                    Asal
                                    <select
                                        name="origin"
                                        value={origin}
                                        onChange={(e) => setOrigin(e.target.value)}
                                        className={field}
                                    >
                                        <option value="">Semua stasiun</option>

                                        {p.stations.map((s) => (
                                            <option key={s.code} value={s.code}>
                                                {s.name} ({s.code})
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="text-sm font-medium">
                                    Tujuan
                                    <select
                                        name="destination"
                                        value={destination}
                                        onChange={(e) => setDestination(e.target.value)}
                                        className={field}
                                    >
                                        <option value="">Semua stasiun</option>

                                        {p.stations.map((s) => (
                                            <option key={s.code} value={s.code}>
                                                {s.name} ({s.code})
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="text-sm font-medium">
                                    Tanggal
                                    <input type="date" name="date" defaultValue={p.filters.date} className={field} />
                                </label>

                                <label className="text-sm font-medium">
                                    Penumpang
                                    <input
                                        type="number"
                                        name="count"
                                        className={field}
                                        min={1}
                                        max={p.maximum}
                                        defaultValue={p.filters.count}
                                        required
                                    />
                                </label>

                                <button className={primary} disabled={processing || invalidRoute}>
                                    {processing ? 'Mencari…' : 'Cari jadwal'}
                                </button>
                            </>
                        )}
                    </Form>

                    {invalidRoute && (
                        <p role="alert" className="mt-3 text-sm text-red-700">
                            Stasiun asal dan tujuan harus berbeda.
                        </p>
                    )}
                </section>

                <section className={`${panel} print:hidden`} aria-labelledby="jadwal">
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                        <div>
                            <h2 id="jadwal" className="text-xl font-semibold">
                                Jadwal perjalanan
                            </h2>

                            <p className="text-sm text-slate-600">{trips.length} perjalanan ditampilkan</p>
                        </div>

                        <label className="text-sm">
                            Urutkan
                            <select className={field} value={sort} onChange={(e) => setSort(e.target.value)}>
                                <option value="departure">Keberangkatan</option>
                                <option value="price">Harga terendah</option>
                            </select>
                        </label>
                    </div>

                    {!trips.length && (
                        <p className="border-t p-6 text-sm text-slate-600">
                            Tidak ada jadwal dengan kriteria pencarian tersebut. Coba tanggal atau rute lain.
                        </p>
                    )}

                    {trips.map((t) => (
                        <article
                            key={t.id}
                            className="grid gap-4 border-t border-slate-200 p-4 sm:p-5 lg:grid-cols-[1fr_1.3fr_auto] lg:items-center"
                        >
                            <div>
                                <h3 className="text-lg font-semibold">{t.train}</h3>

                                <p className="text-sm text-slate-600">{t.free} kursi tersedia</p>
                            </div>

                            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                                <div>
                                    <strong className="block">{station(t.origin)}</strong>

                                    <span className="text-sm text-slate-600">{t.departure}</span>
                                </div>

                                <span aria-hidden="true" className="text-slate-400">
                                    →
                                </span>

                                <div>
                                    <strong className="block">{station(t.destination)}</strong>

                                    <span className="text-sm text-slate-600">{t.arrival}</span>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 lg:grid lg:text-right">
                                <p className="font-semibold">
                                    {money.format(t.fare)}{' '}
                                    <span className="text-xs font-normal text-slate-600">/ orang</span>
                                </p>

                                <Link
                                    className={p.trip === t.id ? secondary : primary}
                                    href={`/?${new URLSearchParams({
                                        ...p.filters,
                                        count: String(p.filters.count),
                                        trip: String(t.id),
                                    })}#kursi`}
                                >
                                    {p.trip === t.id ? 'Dipilih' : 'Pilih kereta'}
                                </Link>
                            </div>
                        </article>
                    ))}
                </section>

                {selectedTrip && (
                    <section id="kursi" className={`${panel} scroll-mt-4 p-4 sm:p-5 print:hidden`}>
                        <h2 className="mb-5 text-xl font-semibold">Kursi · {selectedTrip.train}</h2>

                        <SeatForm
                            key={`${p.trip}:${p.filters.count}`}
                            trip={selectedTrip}
                            count={p.filters.count}
                            seats={p.seats}
                            signed={p.signed}
                        />
                    </section>
                )}

                {p.signed && (
                    <section id="reservasi" className={`${panel} scroll-mt-4 print:hidden`}>
                        <h2 className="p-4 text-xl font-semibold sm:p-5">Reservasi saya</h2>

                        {!p.bookings.length && (
                            <p className="border-t p-5 text-sm text-slate-600">Belum ada reservasi.</p>
                        )}

                        {p.bookings.map((booking) => (
                            <BookingRow key={booking.id} booking={booking} now={now} />
                        ))}
                    </section>
                )}

                {p.signed && (
                    <section className={panel}>
                        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                            <h2 className="text-xl font-semibold">E-ticket saya</h2>

                            {!!p.tickets.length && (
                                <button
                                    type="button"
                                    className={`${secondary} print:hidden`}
                                    onClick={() => window.print()}
                                >
                                    Cetak tiket
                                </button>
                            )}
                        </div>

                        {!p.tickets.length && (
                            <p className="border-t p-5 text-sm text-slate-600">
                                Tiket diterbitkan setelah pembayaran berhasil.
                            </p>
                        )}

                        {p.tickets.map((t) => (
                            <article
                                key={t.token}
                                className="grid break-inside-avoid gap-4 border-t border-slate-200 p-4 sm:grid-cols-[1fr_auto] sm:p-5"
                            >
                                <div className="min-w-0 space-y-2">
                                    <p className="text-lg font-semibold">
                                        {t.train} · {statuses[t.status] ?? t.status}
                                    </p>

                                    <div className="text-sm">
                                        <strong>
                                            {station(t.origin)} → {station(t.destination)}
                                        </strong>

                                        <p>
                                            {t.departure} → {t.arrival}
                                        </p>
                                    </div>

                                    <p className="text-sm">
                                        Penumpang: {t.passenger} · Kursi {t.seat} · Perjalanan #{t.trip}
                                    </p>

                                    <p className="break-all text-xs text-slate-600">Nomor tiket: {t.token}</p>
                                </div>

                                {t.status === 'ISSUED' && <QRCodeSVG value={t.token} size={128} marginSize={4} />}
                            </article>
                        ))}
                    </section>
                )}

                {p.inspector && (
                    <section className={`${panel} p-4 sm:p-5 print:hidden`}>
                        <h2 className="mb-4 text-xl font-semibold">Validasi tiket</h2>

                        <Form
                            action="/inspection"
                            method="post"
                            className="grid items-end gap-3 sm:grid-cols-[160px_1fr_auto]"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <label className="text-sm font-medium">
                                        ID perjalanan
                                        <input className={field} type="number" name="trip" min={1} required />
                                    </label>

                                    <label className="text-sm font-medium">
                                        Kode tiket
                                        <input className={field} name="token" required />
                                    </label>

                                    <button disabled={processing} className={primary}>
                                        {processing ? 'Memvalidasi…' : 'Check-in'}
                                    </button>

                                    <Errors errors={errors} />
                                </>
                            )}
                        </Form>
                    </section>
                )}
            </div>
        </RailShell>
    );
}
