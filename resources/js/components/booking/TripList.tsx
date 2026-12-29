import { Link } from '@inertiajs/react';
import { Armchair } from 'lucide-react';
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
            ? `${name(filters.origin)} → ${name(filters.destination)}`
            : filters.origin
              ? `Dari ${name(filters.origin)}`
              : filters.destination
                ? `Ke ${name(filters.destination)}`
                : 'Semua jadwal tersedia';
    const date = formatDate(filters.date);

    return (
        <section aria-labelledby="jadwal" className="space-y-4 print:hidden">
            <div className={`${panel} flex flex-wrap items-end justify-between gap-4 bg-muted p-4 sm:p-6`}>
                <div>
                    <h2 id="jadwal" className="font-heading text-title-lg text-xl font-semibold">
                        {heading}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {date ? `${date} · ` : ''}
                        {filters.count} penumpang · {trips.length} jadwal tersedia
                    </p>
                </div>

                <label className="w-full sm:w-56">
                    <span className="mb-1.5 block text-xs font-semibold">Urutkan</span>
                    <NativeSelect value={sort} onChange={(e) => setSort(e.target.value)}>
                        <option value="departure">Berangkat paling awal</option>
                        <option value="price">Harga terendah</option>
                    </NativeSelect>
                </label>
            </div>

            {!trips.length && (
                <div className={`${panel} p-8 text-center`}>
                    <p className="font-heading text-lg font-semibold">Belum ada jadwal yang sesuai</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Coba ubah tanggal, rute, atau kurangi jumlah penumpang.
                    </p>
                </div>
            )}

            {sorted.map((t) => {
                const dep = splitTime(t.departure);
                const arr = splitTime(t.arrival);
                const isSelected = selected === t.id;
                const href = `/?${new URLSearchParams({
                    ...filters,
                    count: String(filters.count),
                    trip: String(t.id),
                })}#kursi`;

                return (
                    <article
                        key={t.id}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`${panel} grid gap-4 p-4 sm:p-5 lg:grid-cols-[1.1fr_1.6fr_auto] lg:items-center ${
                            isSelected ? 'border-primary ring-1 ring-primary' : ''
                        }`}
                    >
                        <div>
                            <h3 className="font-heading text-lg font-semibold">{t.train}</h3>
                            <p className="mt-1 text-xs text-muted-foreground">{dep.date}</p>
                        </div>

                        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                            <div>
                                <p className="font-heading text-2xl font-semibold tabular-nums">{dep.time}</p>
                                <p className="font-mono text-xs text-muted-foreground">
                                    {t.origin} · {name(t.origin)}
                                </p>
                            </div>
                            <span
                                aria-hidden="true"
                                className="h-px w-10 border-t border-dashed border-border sm:w-20"
                            />
                            <div className="text-right sm:text-left">
                                <p className="font-heading text-2xl font-semibold tabular-nums">{arr.time}</p>
                                <p className="font-mono text-xs text-muted-foreground">
                                    {t.destination} · {name(t.destination)}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-border pt-4 lg:grid lg:justify-items-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                            <div className="lg:text-right">
                                <p className="font-mono text-xl font-semibold text-primary tabular-nums">
                                    {money.format(t.fare)}
                                </p>
                                <p className="text-xs text-muted-foreground">per penumpang</p>
                            </div>
                            <Badge variant={t.free <= LOW_STOCK ? 'warning' : 'success'}>
                                <Armchair aria-hidden="true" />
                                Tersisa {t.free} kursi
                            </Badge>
                            <Link className={isSelected ? secondary : primary} href={href}>
                                {isSelected ? 'Dipilih' : 'Pilih kursi'}
                            </Link>
                        </div>
                    </article>
                );
            })}
        </section>
    );
}
