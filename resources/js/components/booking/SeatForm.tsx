import { Form, Link } from '@inertiajs/react';
import { lazy, useState } from 'react';

import { Errors, field, money, primary, secondary } from '@/components/RailShell';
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
                disabled={!canSelectSeat(seat, selected, count, !signed || processing)}
                className={`min-h-12 min-w-0 rounded-md border px-1 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-default sm:px-2 ${
                    active ? 'border-[#174b79] bg-[#174b79] text-white' : seatColors[seat.status]
                }`}
                onClick={() => selectSeat(seat, processing)}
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

                        <div className="flex gap-2" role="group" aria-label="Tampilan kursi">
                            <button
                                type="button"
                                className={mode === '2d' ? primary : secondary}
                                aria-pressed={mode === '2d'}
                                onClick={() => setMode('2d')}
                            >
                                Denah 2D
                            </button>
                            <button
                                type="button"
                                className={mode === '3d' ? primary : secondary}
                                aria-pressed={mode === '3d'}
                                onClick={() => setMode('3d')}
                            >
                                Interior 3D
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
                                <p className="text-xs text-slate-600">
                                    Posisi gerbong ilustratif; nomor dan status kursi dari server. Geser untuk memutar,
                                    gunakan kontrol untuk zoom. Denah 2D di bawah tetap dapat digunakan.
                                </p>
                            </div>
                        )}

                        {preset ? (
                            <div className="mx-auto max-w-md space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_16px_minmax(0,1fr)_minmax(0,1fr)] gap-1 text-center text-xs font-semibold sm:gap-2">
                                    <span>A</span>
                                    <span>B</span>
                                    <span />
                                    <span>C</span>
                                    <span>D</span>
                                </div>

                                {rows.map((row) => (
                                    <div
                                        key={row}
                                        className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_16px_minmax(0,1fr)_minmax(0,1fr)] gap-1 sm:gap-2"
                                    >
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

                        <p className="text-sm text-slate-600" role="status">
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

                            <strong className="text-xl tabular-nums">
                                {money.format(trip.fare * selected.length)}
                            </strong>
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
