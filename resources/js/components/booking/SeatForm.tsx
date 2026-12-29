import { Form, Link, usePage } from '@inertiajs/react';
import { Box, Check, Grid2x2, Lock, LockKeyhole, User, X } from 'lucide-react';
import { lazy, useState } from 'react';

import { Errors, field, money, panel, primary } from '@/components/RailShell';
import SceneFrame from '@/components/railway/SceneFrame';
import { canSelectSeat } from '@/components/railway/seat-layout';
import type { Seat } from '@/components/railway/seat-layout';
import { seatColors, statuses } from './types';
import type { Trip } from './types';

const SeatScene = lazy(() => import('@/components/railway/SeatScene'));

function requestId() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));

    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;

    const hex = Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join('');

    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

export default function SeatForm({
    trip,
    seats,
    count,
    signed,
}: {
    trip: Trip;
    seats: Seat[];
    count: number;
    signed: boolean;
}) {
    const [names, setNames] = useState<Record<string, string>>({});
    const [key, setKey] = useState('');
    const [mode, setMode] = useState<'2d' | '3d'>('2d');

    const selected = seats.filter((s) => s.status === 'AVAILABLE' && Object.hasOwn(names, s.label)).map((s) => s.label);

    const preset = seats.length > 0 && seats.every((s) => /^\d+[A-D]$/.test(s.label));

    const rows = Array.from(new Set(seats.map((s) => s.label.slice(0, -1))));

    const byLabel = new Map(seats.map((s) => [s.label, s]));

    function change(values: Record<string, string>) {
        setNames(values);
        setKey(requestId());
    }

    function selectSeat(seat: Seat, processing: boolean) {
        if (!canSelectSeat(seat, selected, count, !signed || processing)) return;
        const next = { ...names };
        if (selected.includes(seat.label)) delete next[seat.label];
        else next[seat.label] = '';
        change(next);
    }

    const icons = { AVAILABLE: null, HELD: Lock, BOOKED: User, UNAVAILABLE: X } as const;

    function seatButton(seat: Seat | undefined, fallback: string, processing: boolean) {
        if (!seat) {
            return <span key={fallback} aria-hidden="true" />;
        }

        const active = selected.includes(seat.label);
        const Icon = active ? Check : icons[seat.status];

        return (
            <button
                key={seat.label}
                type="button"
                aria-pressed={active}
                aria-label={`Kursi ${seat.label}: ${active ? 'dipilih' : statuses[seat.status]}`}
                disabled={!canSelectSeat(seat, selected, count, !signed || processing)}
                className={`flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-md border px-1 py-2 font-mono text-sm font-semibold transition-colors duration-100 disabled:cursor-not-allowed ${
                    active ? 'border-primary bg-primary text-primary-foreground' : seatColors[seat.status]
                }`}
                onClick={() => selectSeat(seat, processing)}
            >
                {Icon && <Icon aria-hidden="true" className="size-3.5 shrink-0" />}
                {seat.label}
            </button>
        );
    }

    const currentUrl = usePage().url;
    const loginHref = `/login?next=${encodeURIComponent(currentUrl.includes('#') ? currentUrl : `${currentUrl}#kursi`)}`;
    const total = trip.fare * selected.length;
    const ready = selected.length === count && selected.every((seat) => names[seat]?.trim());

    return (
        <Form action="/reservations" method="post" className="grid gap-6 lg:grid-cols-[1fr_340px]">
            {({ processing, errors }) => {
                const action = signed ? (
                    <button className={`${primary} w-full`} type="submit" disabled={processing || !ready}>
                        {processing ? 'Memproses…' : 'Buat reservasi'}
                    </button>
                ) : (
                    <Link href={loginHref} className={`${primary} w-full`}>
                        Masuk untuk memesan
                    </Link>
                );

                return (
                    <>
                        <input type="hidden" name="trip" value={trip.id} />
                        <input type="hidden" name="request_key" value={key} />
                        <input
                            type="hidden"
                            name="people"
                            value={JSON.stringify(selected.map((seat) => ({ seat, name: names[seat] })))}
                        />

                        <div className="grid min-w-0 content-start gap-6">
                            <fieldset className={`${panel} min-w-0 space-y-4 p-4 sm:p-6`} disabled={processing}>
                                <legend className="sr-only">
                                    {signed ? `Pilih ${count} kursi` : 'Ketersediaan kursi'}
                                </legend>
                                <div>
                                    <h3 className="font-heading text-xl font-semibold">
                                        {signed ? `Pilih kursi penumpang (${count} kursi)` : 'Ketersediaan kursi'}
                                    </h3>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {signed
                                            ? 'Memilih kursi belum menahan inventori. Kursi ditahan setelah reservasi dibuat.'
                                            : 'Masuk terlebih dahulu untuk memilih kursi dan membuat reservasi.'}
                                    </p>
                                </div>

                                <ul
                                    aria-label="Keterangan status kursi"
                                    className="flex flex-wrap gap-2 rounded-md bg-muted p-3 text-xs"
                                >
                                    {(
                                        [
                                            ['AVAILABLE', null],
                                            ['HELD', Lock],
                                            ['BOOKED', User],
                                            ['UNAVAILABLE', X],
                                        ] as const
                                    ).map(([status, Icon]) => (
                                        <li
                                            key={status}
                                            className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 font-medium ${seatColors[status]}`}
                                        >
                                            {Icon && <Icon aria-hidden="true" className="size-3" />}
                                            {statuses[status]}
                                        </li>
                                    ))}
                                    <li className="inline-flex items-center gap-1.5 rounded border border-primary bg-primary px-2 py-1 font-medium text-primary-foreground">
                                        <Check aria-hidden="true" className="size-3" />
                                        Dipilih
                                    </li>
                                </ul>

                                <div
                                    className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
                                    role="group"
                                    aria-label="Tampilan kursi"
                                >
                                    <button
                                        type="button"
                                        className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors duration-100 ${
                                            mode === '2d'
                                                ? 'bg-card text-primary shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                        aria-pressed={mode === '2d'}
                                        onClick={() => setMode('2d')}
                                    >
                                        <Grid2x2 aria-hidden="true" className="size-4" />
                                        Denah Kursi 2D
                                    </button>
                                    <button
                                        type="button"
                                        className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors duration-100 ${
                                            mode === '3d'
                                                ? 'bg-card text-primary shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                        aria-pressed={mode === '3d'}
                                        onClick={() => setMode('3d')}
                                    >
                                        <Box aria-hidden="true" className="size-4" />
                                        Interior Gerbong 3D
                                    </button>
                                </div>

                                {mode === '3d' && (
                                    <div className="space-y-2">
                                        <SceneFrame
                                            label={`Interior ilustratif ${trip.train}`}
                                            heightClass="h-[340px] sm:h-[420px]"
                                        >
                                            <SeatScene
                                                seats={seats}
                                                selected={selected}
                                                count={count}
                                                disabled={!signed || processing}
                                                onSelect={(seat) => selectSeat(seat, processing)}
                                            />
                                        </SceneFrame>
                                        <p className="text-xs text-muted-foreground">
                                            Posisi gerbong ilustratif; nomor dan status kursi dari server. Geser untuk
                                            memutar, gunakan kontrol untuk zoom. Denah 2D tetap dapat digunakan.
                                        </p>
                                    </div>
                                )}

                                {preset ? (
                                    <div className="mx-auto max-w-lg space-y-2.5 rounded-xl border border-border bg-muted/60 p-4 sm:p-5">
                                        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-2 text-center font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                            <span className="col-span-2">Jendela Kiri (A, B)</span>
                                            <span>Lorong</span>
                                            <span className="col-span-2">Jendela Kanan (C, D)</span>
                                        </div>

                                        {rows.map((row) => (
                                            <div
                                                key={row}
                                                className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-2"
                                            >
                                                {seatButton(byLabel.get(row + 'A'), row + 'A', processing)}
                                                {seatButton(byLabel.get(row + 'B'), row + 'B', processing)}
                                                <span className="self-center text-center font-mono text-xs text-muted-foreground">
                                                    {row}
                                                </span>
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

                            <section className={`${panel} space-y-4 p-4 sm:p-6`} aria-labelledby="data-penumpang">
                                <div>
                                    <h3 id="data-penumpang" className="font-heading text-xl font-semibold">
                                        Data penumpang
                                    </h3>
                                    <p className="mt-1 text-sm text-muted-foreground" role="status">
                                        {selected.length} dari {count} kursi dipilih. Nama 1–120 karakter untuk
                                        e-ticket.
                                    </p>
                                </div>

                                {!selected.length && (
                                    <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
                                        Pilih kursi pada denah untuk mengisi nama penumpang.
                                    </p>
                                )}

                                <div className="grid gap-4 sm:grid-cols-2">
                                    {selected.map((seat, index) => (
                                        <label key={seat} className="block text-sm font-semibold">
                                            Penumpang {index + 1} · Kursi {seat}
                                            <input
                                                className={field}
                                                value={names[seat]}
                                                required
                                                maxLength={120}
                                                onChange={(e) => change({ ...names, [seat]: e.target.value })}
                                            />
                                        </label>
                                    ))}
                                </div>
                            </section>
                        </div>

                        <aside className="lg:sticky lg:top-4 lg:self-start" aria-label="Ringkasan perjalanan">
                            <div className={`${panel} space-y-4 p-4 sm:p-6`}>
                                <div>
                                    <h3 className="font-heading text-xl font-semibold">Ringkasan perjalanan</h3>
                                    <p className="mt-1 text-sm text-muted-foreground">{trip.train}</p>
                                </div>

                                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-y border-dashed border-border py-4 text-sm">
                                    <dt className="text-muted-foreground">Rute</dt>
                                    <dd className="text-right font-mono font-semibold">
                                        {trip.origin} → {trip.destination}
                                    </dd>
                                    <dt className="text-muted-foreground">Berangkat</dt>
                                    <dd className="text-right font-mono">{trip.departure}</dd>
                                    <dt className="text-muted-foreground">Tiba</dt>
                                    <dd className="text-right font-mono">{trip.arrival}</dd>
                                    <dt className="text-muted-foreground">Kursi</dt>
                                    <dd className="text-right font-mono font-semibold text-primary">
                                        {selected.length ? selected.join(', ') : '—'}
                                    </dd>
                                    <dt className="text-muted-foreground">
                                        Tarif ({selected.length} × {money.format(trip.fare)})
                                    </dt>
                                    <dd className="text-right font-mono">{money.format(total)}</dd>
                                </dl>

                                <div className="flex items-baseline justify-between">
                                    <span className="text-sm font-semibold">Total sementara</span>
                                    <strong className="font-mono text-2xl text-primary tabular-nums">
                                        {money.format(total)}
                                    </strong>
                                </div>

                                <p className="flex gap-2 rounded-md border border-border bg-muted p-3 text-xs text-muted-foreground">
                                    <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                                    Kursi ditahan setelah reservasi dibuat dan dilepas bila pembayaran melewati batas
                                    waktu. Total final dihitung server.
                                </p>

                                <Errors errors={errors} />

                                <div className="hidden lg:block">{action}</div>
                            </div>
                        </aside>

                        <div className="sticky bottom-0 z-20 -mx-4 flex items-center justify-between gap-4 border-t border-border bg-card px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden print:hidden">
                            <div>
                                <p className="text-xs text-muted-foreground">Total ({selected.length} kursi)</p>
                                <p className="font-mono text-lg font-semibold text-primary tabular-nums">
                                    {money.format(total)}
                                </p>
                            </div>
                            <div className="min-w-44">{action}</div>
                        </div>
                    </>
                );
            }}
        </Form>
    );
}
