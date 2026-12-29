import { Form, Head, Link, usePage } from '@inertiajs/react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';

import { Errors, field, money, Notice, panel, primary, RailShell, secondary } from '@/components/RailShell';
import BookingRow from '@/components/booking/BookingRow';
import InspectorSection from '@/components/booking/InspectorSection';
import SeatForm from '@/components/booking/SeatForm';
import { paymentMethods, statuses } from '@/components/booking/types';
import type {
    Booking,
    Filters,
    InspectionRecord,
    InspectorTrip,
    PaymentEvent,
    Station,
    Ticket,
    Trip,
} from '@/components/booking/types';
import RailwayExperience from '@/components/railway/RailwayExperience';
import type { Seat } from '@/components/railway/seat-layout';

type Props = {
    signed: boolean;
    inspector: boolean;
    admin: boolean;
    operator?: boolean;
    maximum: number;
    feePercent?: number;
    serverUnix: number;
    stations: Station[];
    filters: Filters;
    trips: Trip[];
    trip: number;
    seats: Seat[];
    bookings: Booking[];
    paymentEvents?: PaymentEvent[];
    tickets: Ticket[];
    inspectorTrips?: InspectorTrip[];
    inspections?: InspectionRecord[];
};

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

    const activeStations = p.stations.filter((s) => s.active !== false);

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
        <RailShell signed={p.signed} admin={p.admin} operator={p.operator}>
            <Head title="Cari perjalanan kereta" />

            <div className="bg-[#17344f] text-white print:hidden">
                <div className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12">
                    <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-slate-300">
                        RailSync / Railway experience
                    </p>
                    <h1 className="max-w-xl text-3xl font-semibold tracking-tight sm:text-5xl">
                        Perjalanan berikutnya, dimulai di sini.
                    </h1>

                    <p className="mt-2 text-sm text-slate-200">Pilih rute dan tanggal keberangkatan.</p>
                    <a
                        href="#pencarian"
                        className="mt-5 inline-flex min-h-11 items-center border-b border-slate-400 text-sm font-semibold"
                    >
                        Cari perjalanan ↓
                    </a>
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

                <section
                    id="pencarian"
                    aria-label="Cari perjalanan"
                    className={`${panel} scroll-mt-4 p-4 sm:p-5 print:hidden`}
                >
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

                                        {activeStations.map((s) => (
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

                                        {activeStations.map((s) => (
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

                <RailwayExperience
                    train={selectedTrip?.train}
                    tripKey={selectedTrip?.id}
                    description={
                        selectedTrip
                            ? `${station(selectedTrip.origin)} → ${station(selectedTrip.destination)} · ${selectedTrip.departure} sampai ${selectedTrip.arrival} · ${money.format(selectedTrip.fare)} / orang · ${selectedTrip.free} kursi tersedia`
                            : undefined
                    }
                />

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
                                <p className="font-semibold tabular-nums">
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
                            <BookingRow key={booking.id} booking={booking} now={now} feePercent={p.feePercent} />
                        ))}

                        {!!p.paymentEvents?.length && (
                            <div className="border-t border-slate-200 p-4 sm:p-5">
                                <h3 className="mb-3 text-sm font-semibold">Riwayat percobaan pembayaran</h3>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                        <thead className="bg-slate-50">
                                            <tr>
                                                <th className="p-2">Waktu (WIB)</th>
                                                <th className="p-2">Reservasi</th>
                                                <th className="p-2">Metode</th>
                                                <th className="p-2">Hasil</th>
                                                <th className="p-2">Nominal</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {p.paymentEvents.map((ev) => (
                                                <tr key={ev.id} className="border-t border-slate-200">
                                                    <td className="whitespace-nowrap p-2">{ev.created}</td>
                                                    <td className="p-2 font-mono">{ev.reservation.slice(0, 8)}</td>
                                                    <td className="p-2">{paymentMethods[ev.method] ?? ev.method}</td>
                                                    <td className="p-2 font-semibold">
                                                        {statuses[ev.outcome] ?? ev.outcome}
                                                    </td>
                                                    <td className="whitespace-nowrap p-2 tabular-nums">
                                                        {money.format(ev.amount)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {p.signed && (
                    <section className={panel}>
                        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                            <div>
                                <h2 className="text-xl font-semibold">E-ticket saya</h2>
                                <p className="text-xs text-slate-600">
                                    Tiket simulasi, bukan dokumen perjalanan resmi operator kereta api.
                                </p>
                            </div>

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

                                    <p className="break-all font-mono text-xs text-slate-600">Nomor tiket: {t.token}</p>
                                </div>

                                {t.status === 'ISSUED' && <QRCodeSVG value={t.token} size={128} marginSize={4} />}
                            </article>
                        ))}
                    </section>
                )}

                {p.inspector && <InspectorSection trips={p.inspectorTrips ?? []} inspections={p.inspections ?? []} />}
            </div>
        </RailShell>
    );
}
