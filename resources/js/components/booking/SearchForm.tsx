import { Form } from '@inertiajs/react';
import { ArrowLeftRight, MapPin, Search, TrainFront } from 'lucide-react';
import { useState } from 'react';

import { primary } from '@/components/RailShell';
import { inputStyles } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import type { Filters, Station } from './types';

const label = 'mb-1.5 block text-xs font-semibold text-foreground';

export default function SearchForm({
    stations,
    filters,
    maximum,
}: {
    stations: Station[];
    filters: Filters;
    maximum: number;
}) {
    const [origin, setOrigin] = useState(filters.origin);
    const [destination, setDestination] = useState(filters.destination);
    const invalidRoute = origin !== '' && origin === destination;
    const active = stations.filter((s) => s.active !== false);

    function swap() {
        setOrigin(destination);
        setDestination(origin);
    }

    const options = (
        <>
            <option value="">Semua stasiun</option>
            {active.map((s) => (
                <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                </option>
            ))}
        </>
    );

    return (
        <Form action="/" method="get" className="grid grid-cols-1 items-end gap-4 md:grid-cols-12">
            {({ processing }) => (
                <>
                    <label className="md:col-span-5">
                        <span className={label}>Stasiun Asal</span>
                        <NativeSelect
                            name="origin"
                            value={origin}
                            onChange={(e) => setOrigin(e.target.value)}
                            icon={<TrainFront />}
                        >
                            {options}
                        </NativeSelect>
                    </label>

                    <div className="flex justify-center md:col-span-2">
                        <button
                            type="button"
                            onClick={swap}
                            aria-label="Tukar stasiun asal dan tujuan"
                            className="inline-flex size-11 items-center justify-center rounded-full border border-border bg-muted text-primary transition-colors duration-100 hover:bg-accent"
                        >
                            <ArrowLeftRight aria-hidden="true" className="size-4" />
                        </button>
                    </div>

                    <label className="md:col-span-5">
                        <span className={label}>Stasiun Tujuan</span>
                        <NativeSelect
                            name="destination"
                            value={destination}
                            onChange={(e) => setDestination(e.target.value)}
                            icon={<MapPin />}
                        >
                            {options}
                        </NativeSelect>
                    </label>

                    <label className="md:col-span-4">
                        <span className={label}>Tanggal Berangkat</span>
                        <input
                            type="date"
                            name="date"
                            defaultValue={filters.date}
                            className={`${inputStyles} tabular-nums`}
                        />
                    </label>

                    <label className="md:col-span-4">
                        <span className={label}>Penumpang</span>
                        <NativeSelect name="count" defaultValue={String(filters.count)} className="tabular-nums">
                            {Array.from({ length: maximum }, (_, i) => i + 1).map((n) => (
                                <option key={n} value={n}>
                                    {n} Penumpang
                                </option>
                            ))}
                        </NativeSelect>
                    </label>

                    <div className="md:col-span-4">
                        <button className={`${primary} w-full gap-2`} disabled={processing || invalidRoute}>
                            <Search aria-hidden="true" />
                            {processing ? 'Mencari…' : 'Cari Kereta'}
                        </button>
                    </div>

                    {invalidRoute && (
                        <p role="alert" className="text-sm font-medium text-destructive md:col-span-12">
                            Stasiun asal dan tujuan harus berbeda.
                        </p>
                    )}
                </>
            )}
        </Form>
    );
}
