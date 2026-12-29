import { Form } from '@inertiajs/react';
import { ArrowLeftRight, MapPin, Search, TrainFront } from 'lucide-react';
import { useState } from 'react';

import { primary } from '@/components/RailShell';
import { NativeSelect } from '@/components/ui/native-select';
import { inputStyles } from '@/components/ui/input';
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
        <Form action="/" method="get" className="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-end">
            {({ processing }) => (
                <>
                    <label>
                        <span className={label}>Stasiun asal</span>
                        <NativeSelect
                            name="origin"
                            value={origin}
                            onChange={(e) => setOrigin(e.target.value)}
                            icon={<TrainFront />}
                        >
                            {options}
                        </NativeSelect>
                    </label>

                    <button
                        type="button"
                        onClick={swap}
                        aria-label="Tukar stasiun asal dan tujuan"
                        className="mx-auto flex size-11 items-center justify-center rounded-full border border-border bg-card text-primary transition-colors duration-100 hover:bg-muted lg:mb-0"
                    >
                        <ArrowLeftRight aria-hidden="true" className="size-4" />
                    </button>

                    <label>
                        <span className={label}>Stasiun tujuan</span>
                        <NativeSelect
                            name="destination"
                            value={destination}
                            onChange={(e) => setDestination(e.target.value)}
                            icon={<MapPin />}
                        >
                            {options}
                        </NativeSelect>
                    </label>

                    <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end lg:col-span-3">
                        <label>
                            <span className={label}>Tanggal berangkat</span>
                            <input type="date" name="date" defaultValue={filters.date} className={inputStyles} />
                        </label>

                        <label>
                            <span className={label}>Penumpang</span>
                            <NativeSelect name="count" defaultValue={String(filters.count)}>
                                {Array.from({ length: maximum }, (_, i) => i + 1).map((n) => (
                                    <option key={n} value={n}>
                                        {n} penumpang
                                    </option>
                                ))}
                            </NativeSelect>
                        </label>

                        <button className={`${primary} gap-2 sm:min-w-44`} disabled={processing || invalidRoute}>
                            <Search aria-hidden="true" />
                            {processing ? 'Mencari…' : 'Cari kereta'}
                        </button>
                    </div>

                    {invalidRoute && (
                        <p role="alert" className="text-sm text-destructive lg:col-span-3">
                            Stasiun asal dan tujuan harus berbeda.
                        </p>
                    )}
                </>
            )}
        </Form>
    );
}
