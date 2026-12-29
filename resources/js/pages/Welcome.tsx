import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Errors, money, Notice, panel, RailShell } from '@/components/RailShell';
import BookingRow from '@/components/booking/BookingRow';
import BookingSteps from '@/components/booking/BookingSteps';
import HeroBanner from '@/components/booking/HeroBanner';
import InspectorSection from '@/components/booking/InspectorSection';
import SearchForm from '@/components/booking/SearchForm';
import SeatForm from '@/components/booking/SeatForm';
import TicketSection from '@/components/booking/TicketSection';
import TripList from '@/components/booking/TripList';
import { Badge } from '@/components/ui/badge';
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
import { stageFromBookingContext } from '@/components/railway/scrollytelling';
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

    const [bookingTab, setBookingTab] = useState<'all' | 'active' | 'history'>('all');

    const selectedTrip = p.trips.find((trip) => trip.id === p.trip);

    const now = p.serverUnix + (clock.base === p.serverUnix ? clock.elapsed : 0);

    const isPendingActive = (b: Booking) => b.status === 'PENDING_PAYMENT' && b.deadline_unix > now;
    const activeBookings = p.bookings.filter((b) => isPendingActive(b) || b.status === 'CONFIRMED');
    const historyBookings = p.bookings.filter((b) => !isPendingActive(b) && b.status !== 'CONFIRMED');
    const visibleBookings =
        bookingTab === 'active' ? activeBookings : bookingTab === 'history' ? historyBookings : p.bookings;
    const currentStep: 1 | 2 | 3 | 4 = selectedTrip
        ? 2
        : p.bookings.some(isPendingActive)
          ? 3
          : p.tickets.some((t) => t.status === 'ISSUED')
            ? 4
            : 1;
    const journeyStage = stageFromBookingContext({
        hasSelectedTrip: Boolean(selectedTrip),
        hasPendingBooking: p.bookings.some(isPendingActive),
        hasConfirmedTicket: p.tickets.some((t) => t.status === 'ISSUED'),
    });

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

    const availableRoutes = Array.from(
        p.trips
            .reduce((acc, t) => {
                const key = `${t.origin}->${t.destination}`;
                const existing = acc.get(key);
                if (!existing || t.fare < existing.minFare) {
                    acc.set(key, {
                        key,
                        origin: t.origin,
                        destination: t.destination,
                        train: t.train,
                        minFare: t.fare,
                        count: (existing?.count ?? 0) + 1,
                    });
                } else {
                    existing.count += 1;
                }

                return acc;
            }, new Map<string, { key: string; origin: string; destination: string; train: string; minFare: number; count: number }>())
            .values(),
    ).slice(0, 3);

    return (
        <RailShell signed={p.signed} admin={p.admin} operator={p.operator} inspector={p.inspector}>
            <Head title="Cari perjalanan kereta" />

            <HeroBanner
                initialStage={journeyStage}
                searchCard={
                    <section
                        id="pencarian"
                        aria-label="Cari perjalanan"
                        className="scroll-mt-20 rounded-xl border border-border bg-card p-4 shadow-md sm:p-5 print:hidden"
                    >
                        <SearchForm stations={p.stations} filters={p.filters} maximum={p.maximum} />
                    </section>
                }
            />

            <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-8 pb-12 sm:px-6">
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

                {availableRoutes.length > 0 && !p.filters.origin && !p.filters.destination && (
                    <section aria-labelledby="rute-tersedia" className="space-y-4 print:hidden">
                        <div className="flex flex-wrap items-end justify-between gap-2">
                            <div>
                                <h2 id="rute-tersedia" className="font-heading text-2xl font-semibold text-foreground">
                                    Rute Tersedia
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Pilih rute langsung dari jadwal aktif untuk memeriksa ketersediaan kursi terkini.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-3">
                            {availableRoutes.map((route) => (
                                <Link
                                    key={route.key}
                                    href={`/?${new URLSearchParams({
                                        origin: route.origin,
                                        destination: route.destination,
                                        date: p.filters.date,
                                        count: String(p.filters.count),
                                    })}#jadwal`}
                                    className="group flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 transition-colors duration-100 hover:border-primary"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="font-heading text-lg font-semibold text-foreground">
                                                {station(route.origin)} ({route.origin}) → {station(route.destination)}{' '}
                                                ({route.destination})
                                            </p>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                {route.train} · {route.count} jadwal aktif
                                            </p>
                                        </div>
                                        <ArrowRight
                                            aria-hidden="true"
                                            className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-100 group-hover:translate-x-0.5 group-hover:text-primary"
                                        />
                                    </div>

                                    <div className="flex items-baseline justify-between border-t border-dashed border-border pt-3">
                                        <span className="text-xs text-muted-foreground">Mulai dari</span>
                                        <span className="font-mono text-base font-bold text-primary tabular-nums">
                                            {money.format(route.minFare)}
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {p.signed && (
                    <nav
                        aria-label="Pintasan akun"
                        className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3 print:hidden"
                    >
                        <a
                            href="#reservasi"
                            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-muted px-3 text-xs font-semibold text-foreground transition-colors duration-100 hover:border-primary hover:text-primary"
                        >
                            Reservasi saya
                            <span className="rounded-full bg-card px-2 py-0.5 font-mono text-[11px] text-primary">
                                {p.bookings.length}
                            </span>
                        </a>
                        <a
                            href="#tiket"
                            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-muted px-3 text-xs font-semibold text-foreground transition-colors duration-100 hover:border-primary hover:text-primary"
                        >
                            E-ticket saya
                            <span className="rounded-full bg-card px-2 py-0.5 font-mono text-[11px] text-primary">
                                {p.tickets.length}
                            </span>
                        </a>
                        {p.inspector && (
                            <a
                                href="#inspeksi"
                                className="inline-flex min-h-10 items-center gap-2 rounded-md border border-primary bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors duration-100 hover:bg-primary-container"
                            >
                                Pemeriksaan tiket (Inspector)
                            </a>
                        )}
                    </nav>
                )}

                <div className="print:hidden">
                    <BookingSteps current={currentStep} />
                </div>

                <TripList trips={p.trips} stations={p.stations} filters={p.filters} selected={p.trip} />

                <div id="visual-3d" className="scroll-mt-20">
                    <RailwayExperience
                        train={selectedTrip?.train}
                        tripKey={selectedTrip?.id}
                        stage={journeyStage}
                        description={
                            selectedTrip
                                ? `${station(selectedTrip.origin)} → ${station(selectedTrip.destination)} · ${selectedTrip.departure} sampai ${selectedTrip.arrival} · ${money.format(selectedTrip.fare)} / orang · ${selectedTrip.free} kursi tersedia`
                                : undefined
                        }
                    />
                </div>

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
                        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
                            <div>
                                <h2 className="font-heading text-xl font-semibold">Reservasi saya</h2>
                                <p className="text-xs text-muted-foreground">
                                    Kelola pembayaran simulasi, status reservasi, dan pembatalan.
                                </p>
                            </div>
                            {!!p.bookings.length && (
                                <div
                                    role="tablist"
                                    aria-label="Filter riwayat reservasi"
                                    className="flex gap-1 rounded-md bg-muted p-1"
                                >
                                    {(
                                        [
                                            ['all', `Semua (${p.bookings.length})`],
                                            ['active', `Aktif (${activeBookings.length})`],
                                            ['history', `Riwayat (${historyBookings.length})`],
                                        ] as const
                                    ).map(([id, label]) => (
                                        <button
                                            key={id}
                                            type="button"
                                            role="tab"
                                            aria-selected={bookingTab === id}
                                            onClick={() => setBookingTab(id)}
                                            className={`min-h-9 rounded px-3 text-xs font-semibold transition-colors duration-100 ${
                                                bookingTab === id
                                                    ? 'bg-card text-primary shadow-xs'
                                                    : 'text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {!visibleBookings.length && (
                            <p className="border-t border-border p-6 text-center text-sm text-muted-foreground">
                                {p.bookings.length ? 'Tidak ada reservasi pada kategori ini.' : 'Belum ada reservasi.'}
                            </p>
                        )}

                        {visibleBookings.map((booking) => (
                            <BookingRow
                                key={booking.id}
                                booking={booking}
                                now={now}
                                feePercent={p.feePercent}
                                failure={p.paymentEvents?.find(
                                    (ev) => ev.reservation === booking.id && ev.outcome === 'FAILED',
                                )}
                            />
                        ))}

                        {!!p.paymentEvents?.length && (
                            <div className="border-t border-border p-4 sm:p-6">
                                <h3 className="mb-3 font-heading text-sm font-semibold">
                                    Riwayat percobaan pembayaran
                                </h3>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                        <thead className="bg-muted text-muted-foreground">
                                            <tr>
                                                <th className="p-2.5 font-semibold">Waktu (WIB)</th>
                                                <th className="p-2.5 font-semibold">Reservasi</th>
                                                <th className="p-2.5 font-semibold">Metode</th>
                                                <th className="p-2.5 font-semibold">Hasil</th>
                                                <th className="p-2.5 font-semibold">Nominal</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {p.paymentEvents.map((ev) => (
                                                <tr key={ev.id} className="border-t border-border">
                                                    <td className="whitespace-nowrap p-2.5">{ev.created}</td>
                                                    <td className="p-2.5 font-mono">{ev.reservation.slice(0, 8)}</td>
                                                    <td className="p-2.5">{paymentMethods[ev.method] ?? ev.method}</td>
                                                    <td className="p-2.5">
                                                        <Badge
                                                            variant={
                                                                ev.outcome === 'SUCCEEDED' ? 'success' : 'destructive'
                                                            }
                                                        >
                                                            {statuses[ev.outcome] ?? ev.outcome}
                                                        </Badge>
                                                    </td>
                                                    <td className="whitespace-nowrap p-2.5 font-mono tabular-nums">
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

                {p.signed && <TicketSection tickets={p.tickets} stations={p.stations} />}

                {p.inspector && <InspectorSection trips={p.inspectorTrips ?? []} inspections={p.inspections ?? []} />}
            </div>
        </RailShell>
    );
}
