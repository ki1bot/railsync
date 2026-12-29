import { Head, usePage } from '@inertiajs/react';
import { TrainFront } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Errors, money, Notice, panel, RailShell } from '@/components/RailShell';
import BookingRow from '@/components/booking/BookingRow';
import BookingSteps from '@/components/booking/BookingSteps';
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

            <section className="bg-primary text-primary-foreground print:hidden">
                <div className="mx-auto max-w-6xl px-4 pt-10 pb-20 sm:px-6 sm:pt-14 sm:pb-24">
                    <p className="inline-flex items-center gap-2 rounded-full bg-primary-container px-3 py-1 text-xs font-semibold text-primary-container-foreground">
                        <TrainFront aria-hidden="true" className="size-3.5" />
                        Simulasi reservasi kereta api
                    </p>
                    <h1 className="mt-4 max-w-2xl font-heading text-display-mobile font-bold sm:text-display">
                        Pesan tiket kereta api dengan ketersediaan kursi presisi
                    </h1>
                    <p className="mt-3 max-w-xl text-base text-primary-container-foreground">
                        Cari jadwal, pilih kursi langsung dari denah, lalu selesaikan pembayaran simulasi sebelum batas
                        waktu berakhir.
                    </p>
                </div>
            </section>

            <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-8 sm:px-6">
                <section
                    id="pencarian"
                    aria-label="Cari perjalanan"
                    className={`${panel} relative -mt-12 scroll-mt-4 p-4 sm:p-6 print:hidden`}
                >
                    <SearchForm stations={p.stations} filters={p.filters} maximum={p.maximum} />
                </section>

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

                <div className="print:hidden">
                    <BookingSteps current={currentStep} />
                </div>

                <TripList trips={p.trips} stations={p.stations} filters={p.filters} selected={p.trip} />

                <RailwayExperience
                    train={selectedTrip?.train}
                    tripKey={selectedTrip?.id}
                    description={
                        selectedTrip
                            ? `${station(selectedTrip.origin)} → ${station(selectedTrip.destination)} · ${selectedTrip.departure} sampai ${selectedTrip.arrival} · ${money.format(selectedTrip.fare)} / orang · ${selectedTrip.free} kursi tersedia`
                            : undefined
                    }
                />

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
