import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Box, Plus, Search, Ticket as TicketIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Errors, money, Notice, panel, primary, RailShell } from '@/components/RailShell';
import BookingRow from '@/components/booking/BookingRow';
import BookingSteps from '@/components/booking/BookingSteps';
import HeroBanner from '@/components/booking/HeroBanner';
import SearchForm from '@/components/booking/SearchForm';
import SeatForm from '@/components/booking/SeatForm';
import TicketSection from '@/components/booking/TicketSection';
import TripList from '@/components/booking/TripList';
import { Badge } from '@/components/ui/badge';
import { paymentMethods, statuses } from '@/components/booking/types';
import type { Booking, Filters, PaymentEvent, Station, Ticket, Trip } from '@/components/booking/types';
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
};

function durationLabel(departure: string, arrival: string) {
    const start = Date.parse(departure);
    const end = Date.parse(arrival);
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
    const mins = Math.round((end - start) / 60000);
    const h = Math.floor(mins / 60);
    const m = mins % 60;

    return h > 0 ? `${h}j ${m}m` : `${m}m`;
}

export default function Welcome(p: Props) {
    const page = usePage();
    const flash = page.flash;
    const notice = flash?.notice;

    const [clock, setClock] = useState({
        base: p.serverUnix,
        elapsed: 0,
    });

    const [bookingTab, setBookingTab] = useState<'all' | 'active' | 'history'>('all');

    const selectedTrip = p.trips.find((trip) => trip.id === p.trip);
    const hasSearch = Boolean(
        p.filters.origin || p.filters.destination || p.filters.date || p.filters.count > 1 || p.trip,
    );
    const [showExperience, setShowExperience] = useState(false);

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
        return p.stations.find((s) => s.code === code)?.name ?? code;
    }

    const availableRoutes = Array.from(
        p.trips
            .reduce((acc, t) => {
                const key = `${t.origin}->${t.destination}`;
                const existing = acc.get(key);
                const dur = durationLabel(t.departure, t.arrival);
                if (!existing || t.fare < existing.minFare) {
                    acc.set(key, {
                        key,
                        origin: t.origin,
                        destination: t.destination,
                        train: t.train,
                        duration: dur,
                        minFare: t.fare,
                        count: (existing?.count ?? 0) + 1,
                    });
                } else {
                    existing.count += 1;
                }

                return acc;
            }, new Map<string, { key: string; origin: string; destination: string; train: string; duration: string | null; minFare: number; count: number }>())
            .values(),
    ).slice(0, 3);

    return (
        <RailShell signed={p.signed} admin={p.admin} operator={p.operator} inspector={p.inspector}>
            <Head title="Beranda & Pencarian Kereta Api" />

            {!hasSearch ? (
                <HeroBanner
                    initialStage={journeyStage}
                    searchCard={
                        <section
                            id="pencarian"
                            aria-label="Cari perjalanan"
                            className="scroll-mt-20 rounded-xl border border-border bg-card p-4 sm:p-6 print:hidden"
                        >
                            <SearchForm
                                key={JSON.stringify(p.filters)}
                                stations={p.stations}
                                filters={p.filters}
                                maximum={p.maximum}
                            />
                        </section>
                    }
                />
            ) : (
                <section id="pencarian" className="rail-search-results print:hidden" aria-label="Ubah pencarian">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="font-heading text-headline-mobile font-bold text-primary">
                                Pencarian Jadwal Kereta
                            </h1>
                            <p className="text-xs text-muted-foreground">
                                Sesuaikan stasiun, tanggal keberangkatan, atau jumlah penumpang.
                            </p>
                        </div>
                        <Link
                            href="/"
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-muted px-3.5 text-sm font-semibold text-primary hover:bg-surface-container"
                        >
                            <ArrowLeft aria-hidden="true" className="size-4" />
                            <span>Kembali ke Beranda</span>
                        </Link>
                    </div>
                    <SearchForm
                        key={JSON.stringify(p.filters)}
                        stations={p.stations}
                        filters={p.filters}
                        maximum={p.maximum}
                    />
                </section>
            )}

            <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-4 pt-8 pb-14 sm:px-6">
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

                {availableRoutes.length > 0 && !hasSearch && (
                    <section aria-labelledby="rute-tersedia" className="space-y-4 print:hidden">
                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                            <div>
                                <h2 id="rute-tersedia" className="font-heading text-2xl font-semibold text-foreground">
                                    Rute Populer Tersedia
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Pilih rute langsung dari jadwal aktif untuk memeriksa ketersediaan kursi terkini.
                                </p>
                            </div>
                            <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                Jadwal Simulasi Aktif · IDR
                            </span>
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
                                    className="group flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 transition-colors duration-100 hover:border-primary hover:bg-muted/50"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <h3 className="font-heading text-lg font-semibold text-foreground">
                                                {station(route.origin)} ({route.origin}) → {station(route.destination)}{' '}
                                                ({route.destination})
                                            </h3>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                {route.train}
                                                {route.duration ? ` · ${route.duration}` : ''} · {route.count} jadwal
                                            </p>
                                        </div>
                                        <ArrowRight
                                            aria-hidden="true"
                                            className="mt-1 size-4 shrink-0 text-primary transition-transform duration-100 group-hover:translate-x-0.5"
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
                        aria-label="Pintasan perjalanan penumpang"
                        className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3 print:hidden"
                    >
                        <a
                            href="#reservasi"
                            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-muted px-3.5 text-xs font-semibold text-foreground transition-colors duration-100 hover:border-primary hover:text-primary"
                        >
                            <span>Reservasi Saya</span>
                            <span className="rounded-full bg-card px-2 py-0.5 font-mono text-[11px] font-bold text-primary tabular-nums">
                                {p.bookings.length}
                            </span>
                        </a>
                        <a
                            href="#tiket"
                            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-muted px-3.5 text-xs font-semibold text-foreground transition-colors duration-100 hover:border-primary hover:text-primary"
                        >
                            <span>E-Ticket Saya</span>
                            <span className="rounded-full bg-card px-2 py-0.5 font-mono text-[11px] font-bold text-primary tabular-nums">
                                {p.tickets.length}
                            </span>
                        </a>
                    </nav>
                )}

                <div className="rail-journey-steps print:hidden">
                    <BookingSteps current={currentStep} hasTrip={Boolean(selectedTrip)} signed={p.signed} />
                </div>

                <TripList trips={p.trips} stations={p.stations} filters={p.filters} selected={p.trip} />

                {selectedTrip && (
                    <section id="kursi" className="min-w-0 scroll-mt-20 print:hidden">
                        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <h2 className="font-heading text-headline-mobile font-bold">
                                    Pilih Kursi &amp; Penumpang · {selectedTrip.train}
                                </h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {station(selectedTrip.origin)} ({selectedTrip.origin}) →{' '}
                                    {station(selectedTrip.destination)} ({selectedTrip.destination}) ·{' '}
                                    <span className="font-mono">{selectedTrip.departure} WIB</span>
                                </p>
                            </div>
                            <Link
                                href={`/?${new URLSearchParams({
                                    origin: p.filters.origin,
                                    destination: p.filters.destination,
                                    date: p.filters.date,
                                    count: String(p.filters.count),
                                })}#jadwal`}
                                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                            >
                                <ArrowLeft aria-hidden="true" className="size-4" />
                                <span>Ganti Jadwal</span>
                            </Link>
                        </div>
                        <SeatForm
                            key={`${p.trip}:${p.filters.count}`}
                            trip={selectedTrip}
                            stations={p.stations}
                            count={p.filters.count}
                            seats={p.seats}
                            signed={p.signed}
                        />
                    </section>
                )}

                <section
                    id="visual-3d"
                    className="rail-experience scroll-mt-20 print:hidden"
                    aria-label="Jelajahi perjalanan tiga dimensi"
                >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <Box aria-hidden="true" className="size-6 shrink-0 text-primary" />
                            <div>
                                <h2 className="font-heading text-xl font-semibold">
                                    Storyboard Perjalanan 3D (6 Frame Interaktif)
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Jelajahi enam adegan perjalanan kereta dari peron stasiun hingga keberangkatan.
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowExperience(!showExperience)}
                            aria-expanded={showExperience}
                            aria-controls="railway-experience"
                            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-4 text-sm font-semibold text-primary hover:bg-surface-container"
                        >
                            {showExperience ? 'Tutup Storyboard 3D' : 'Buka Storyboard 3D'}
                        </button>
                    </div>
                    <div id="railway-experience" hidden={!showExperience}>
                        {showExperience && (
                            <RailwayExperience
                                train={selectedTrip?.train}
                                tripKey={selectedTrip?.id}
                                stage={journeyStage}
                                description={
                                    selectedTrip
                                        ? `${station(selectedTrip.origin)} → ${station(selectedTrip.destination)} · ${selectedTrip.departure} sampai ${selectedTrip.arrival} · ${money.format(selectedTrip.fare)} / penumpang · ${selectedTrip.free} kursi tersedia`
                                        : undefined
                                }
                            />
                        )}
                    </div>
                </section>

                {p.signed && (
                    <section id="reservasi" className={`${panel} min-w-0 scroll-mt-20 print:hidden`}>
                        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
                            <div>
                                <h2 className="font-heading text-xl font-semibold">Reservasi &amp; Pembayaran Saya</h2>
                                <p className="text-xs text-muted-foreground">
                                    Kelola pembayaran simulasi, status batas waktu, dan pembatalan reservasi.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {!!p.bookings.length && (
                                    <div
                                        role="group"
                                        aria-label="Filter riwayat reservasi"
                                        className="flex gap-1 rounded-lg bg-muted p-1"
                                    >
                                        {(
                                            [
                                                ['all', `Semua (${p.bookings.length})`],
                                                ['active', `Tiket Aktif (${activeBookings.length})`],
                                                ['history', `Riwayat & Batal (${historyBookings.length})`],
                                            ] as const
                                        ).map(([id, label]) => (
                                            <button
                                                key={id}
                                                type="button"
                                                aria-pressed={bookingTab === id}
                                                onClick={() => setBookingTab(id)}
                                                className={`min-h-11 rounded-md px-3 text-xs font-semibold transition-colors duration-100 ${
                                                    bookingTab === id
                                                        ? 'border border-border bg-card text-primary'
                                                        : 'text-muted-foreground hover:text-foreground'
                                                }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <a href="#pencarian" className={`${primary} gap-1.5`}>
                                    <Plus aria-hidden="true" className="size-4" />
                                    <span>Pesan Tiket Baru</span>
                                </a>
                            </div>
                        </div>

                        {!visibleBookings.length && (
                            <div className="flex flex-col items-center gap-3 border-t border-border px-6 py-10 text-center">
                                <TicketIcon aria-hidden="true" className="size-8 text-primary" />
                                <h3 className="font-heading text-xl font-semibold">
                                    {p.bookings.length
                                        ? 'Tidak ada reservasi pada kategori ini'
                                        : 'Perjalanan berikutnya menanti'}
                                </h3>
                                <p className="max-w-sm text-sm text-muted-foreground">
                                    Cari jadwal kereta dan pilih kursi. Reservasi serta rincian tagihan simulasi Anda
                                    akan tampil di sini.
                                </p>
                                <a
                                    href="#pencarian"
                                    className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline"
                                >
                                    <Search aria-hidden="true" className="size-4" />
                                    <span>Cari Jadwal Kereta</span>
                                </a>
                            </div>
                        )}

                        {visibleBookings.map((booking) => (
                            <BookingRow
                                key={booking.id}
                                booking={booking}
                                stations={p.stations}
                                now={now}
                                feePercent={p.feePercent}
                                failure={p.paymentEvents?.find(
                                    (ev) => ev.reservation === booking.id && ev.outcome === 'FAILED',
                                )}
                            />
                        ))}

                        {!!p.paymentEvents?.length && (
                            <div className="min-w-0 border-t border-border p-4 sm:p-6">
                                <h3 className="mb-3 font-heading text-sm font-semibold">
                                    Riwayat Percobaan Pembayaran Simulasi
                                </h3>
                                <div className="overflow-x-auto rounded-lg border border-border">
                                    <table className="w-full text-left text-xs">
                                        <thead className="bg-muted text-muted-foreground">
                                            <tr>
                                                <th className="p-3 font-semibold">Waktu (WIB)</th>
                                                <th className="p-3 font-semibold">Reservasi</th>
                                                <th className="p-3 font-semibold">Metode</th>
                                                <th className="p-3 font-semibold">Hasil</th>
                                                <th className="p-3 font-semibold">Nominal</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {p.paymentEvents.map((ev) => (
                                                <tr key={ev.id} className="border-t border-border">
                                                    <td className="whitespace-nowrap p-3 font-mono tabular-nums">
                                                        {ev.created}
                                                    </td>
                                                    <td className="p-3 font-mono">
                                                        #{ev.reservation.slice(0, 8).toUpperCase()}
                                                    </td>
                                                    <td className="p-3">{paymentMethods[ev.method] ?? ev.method}</td>
                                                    <td className="p-3">
                                                        <Badge
                                                            variant={
                                                                ev.outcome === 'SUCCEEDED' ? 'success' : 'destructive'
                                                            }
                                                        >
                                                            {statuses[ev.outcome] ?? ev.outcome}
                                                        </Badge>
                                                    </td>
                                                    <td className="whitespace-nowrap p-3 font-mono font-semibold tabular-nums">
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
            </div>
        </RailShell>
    );
}
