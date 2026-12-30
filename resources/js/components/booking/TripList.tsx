import { Link } from '@inertiajs/react';
import { AlertTriangle, Armchair, TrainFront } from 'lucide-react';
import { useState } from 'react';

import { money, panel, primary, secondary } from '@/components/RailShell';
import { Badge } from '@/components/ui/badge';
import { NativeSelect } from '@/components/ui/native-select';
import type { Filters, Station, Trip } from './types';

const LOW_STOCK = 5;

function splitTime(value: string) {
    const parts = value.split(' ');

    return { date: parts.slice(0, 3).join(' '), time: parts.slice(3).join(' ') };
}

function durationLabel(departure: string, arrival: string) {
    const start = Date.parse(departure);
    const end = Date.parse(arrival);
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
    const mins = Math.round((end - start) / 60000);
    const h = Math.floor(mins / 60);
    const m = mins % 60;

    return h > 0 ? `${h}j ${m}m` : `${m}m`;
}

function formatDate(value: string) {
    if (!value) return null;
    const date = new Date(`${value}T00:00:00`);

    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(date);
}

export default function TripList({
    trips,
    stations,
    filters,
    selected,
}: {
    trips: Trip[];
    stations: Station[];
    filters: Filters;
    selected: number;
}) {
    const [sort, setSort] = useState('departure');
    const sorted = sort === 'price' ? [...trips].sort((a, b) => a.fare - b.fare || a.id - b.id) : trips;
    const name = (code: string) => stations.find((s) => s.code === code)?.name ?? code;
    const heading =
        filters.origin && filters.destination
            ? `${name(filters.origin)} (${filters.origin}) → ${name(filters.destination)} (${filters.destination})`
            : filters.origin
              ? `Dari ${name(filters.origin)} (${filters.origin})`
              : filters.destination
                ? `Ke ${name(filters.destination)} (${filters.destination})`
                : 'Semua Jadwal Tersedia';
    const date = formatDate(filters.date);

    const hasFilter = Boolean(filters.origin || filters.destination || filters.date || filters.count > 1);

    return (
        <section aria-labelledby="jadwal" className="rail-schedules space-y-4 print:hidden">
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-muted p-4 sm:p-5 md:flex-row md:items-center">
                <div className="min-w-0">
                    <h2 id="jadwal" className="font-heading text-xl font-semibold text-foreground sm:text-2xl">
                        {heading}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                        {date ? `${date} · ` : ''}
                        {filters.count} Penumpang · {trips.length} Jadwal Tersedia
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                    {hasFilter && (
                        <Link href="/" className={secondary}>
                            Reset Filter
                        </Link>
                    )}
                    <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
                        <span className="shrink-0">Urutkan:</span>
                        <NativeSelect value={sort} onChange={(e) => setSort(e.target.value)} className="w-48 bg-card">
                            <option value="departure">Berangkat Paling Awal</option>
                            <option value="price">Tarif Terendah</option>
                        </NativeSelect>
                    </label>
                </div>
            </div>

            {!trips.length && (
                <div className={`${panel} rounded-xl p-8 text-center`}>
                    <p className="font-heading text-lg font-semibold">Belum ada jadwal yang sesuai</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Coba ubah tanggal, rute, atau kurangi jumlah penumpang.
                    </p>
                </div>
            )}

            <div className="space-y-3">
                {sorted.map((t) => {
                    const dep = splitTime(t.departure);
                    const arr = splitTime(t.arrival);
                    const duration = durationLabel(t.departure, t.arrival);
                    const isSelected = selected === t.id;
                    const isLow = t.free <= LOW_STOCK;
                    const href = `/?${new URLSearchParams({
                        ...filters,
                        count: String(filters.count),
                        trip: String(t.id),
                    })}#kursi`;

                    return (
                        <article
                            key={t.id}
                            aria-current={isSelected ? 'true' : undefined}
                            className={`grid grid-cols-1 items-center gap-4 rounded-xl border bg-card p-4 transition-colors duration-100 sm:gap-5 sm:p-5 md:grid-cols-12 ${
                                isSelected
                                    ? 'border-primary ring-1 ring-primary'
                                    : 'border-border hover:border-primary/50'
                            }`}
                        >
                            <div className="space-y-1 md:col-span-4">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="font-heading text-lg font-semibold text-foreground">{t.train}</h3>
                                    <span className="rounded bg-surface-container px-2 py-0.5 font-mono text-xs text-muted-foreground">
                                        KA #{t.id}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground">{dep.date}</p>
                            </div>

                            <div className="flex items-center justify-between gap-4 md:col-span-4">
                                <div>
                                    <p className="font-heading text-xl font-bold text-foreground tabular-nums">
                                        {dep.time}
                                    </p>
                                    <p className="font-mono text-xs text-muted-foreground">{t.origin} · WIB</p>
                                </div>

                                <div className="flex flex-1 flex-col items-center gap-1">
                                    {duration && (
                                        <span className="text-xs text-muted-foreground tabular-nums">{duration}</span>
                                    )}
                                    <div className="relative flex w-full justify-center border-t border-dashed border-border">
                                        <TrainFront
                                            aria-hidden="true"
                                            className="-mt-2 size-4 bg-card px-0.5 text-primary"
                                        />
                                    </div>
                                    <span className="text-[11px] text-muted-foreground">Langsung</span>
                                </div>

                                <div className="text-right">
                                    <p className="font-heading text-xl font-bold text-foreground tabular-nums">
                                        {arr.time}
                                    </p>
                                    <p className="font-mono text-xs text-muted-foreground">{t.destination} · WIB</p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-4 border-t border-dashed border-border pt-4 md:col-span-4 md:justify-end md:border-t-0 md:border-l md:pt-0 md:pl-5">
                                <div className="flex flex-col gap-1 md:items-end">
                                    <p className="font-mono text-xl font-bold text-primary tabular-nums">
                                        {money.format(t.fare)}
                                    </p>
                                    <span className="text-xs text-muted-foreground">per penumpang</span>
                                    <Badge variant={isLow ? 'warning' : 'success'} className="rounded-full">
                                        {isLow ? <AlertTriangle aria-hidden="true" /> : <Armchair aria-hidden="true" />}
                                        Tersisa {t.free} kursi
                                    </Badge>
                                </div>
                                <Link className={isSelected ? secondary : primary} href={href}>
                                    {isSelected ? 'Dipilih' : 'Pilih Kursi'}
                                </Link>
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
