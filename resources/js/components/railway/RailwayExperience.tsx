import { lazy, memo, useState } from 'react';

import { secondary } from '@/components/RailShell';
import type { CameraView } from './RailwayScene';
import SceneFrame from './SceneFrame';

const RailwayScene = lazy(() => import('./RailwayScene'));

const viewOptions: { id: CameraView; label: string }[] = [
    { id: 'platform', label: 'Peron' },
    { id: 'aerial', label: 'Udara' },
    { id: 'front', label: 'Depan' },
];

export default memo(function RailwayExperience({
    train,
    description,
    departing = false,
    tripKey,
}: {
    train?: string;
    description?: string;
    departing?: boolean;
    tripKey?: string | number;
}) {
    const [enabled, setEnabled] = useState(true);
    const [paused, setPaused] = useState(false);
    const [cameraView, setCameraView] = useState<CameraView>('platform');

    return (
        <figure className="overflow-hidden rounded-lg border border-border bg-card text-foreground print:hidden">
            {enabled && (
                <SceneFrame
                    label={departing ? 'Animasi keberangkatan setelah pembayaran' : 'Stasiun kereta tiga dimensi'}
                    heightClass={departing ? 'h-[280px] sm:h-[340px]' : 'h-[340px] sm:h-[440px]'}
                >
                    <RailwayScene paused={paused} departing={departing} cameraView={cameraView} tripKey={tripKey} />
                </SceneFrame>
            )}
            <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted px-4 py-3 text-sm sm:px-6">
                <div className="min-w-0">
                    <p className="font-semibold text-primary">{train ?? 'RailSync · Perjalanan dimulai di sini'}</p>
                    {description && <p className="my-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
                    <p className="text-xs text-muted-foreground">Ilustrasi rangkaian, bukan pelacakan langsung.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {enabled && !departing && (
                        <div className="flex gap-1" role="group" aria-label="Sudut kamera 3D">
                            {viewOptions.map((option) => (
                                <button
                                    key={option.id}
                                    type="button"
                                    aria-pressed={cameraView === option.id}
                                    onClick={() => setCameraView(option.id)}
                                    className={`min-h-11 rounded-md border px-3 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                                        cameraView === option.id
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-card text-primary hover:bg-muted'
                                    }`}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    )}
                    {enabled && (
                        <button
                            type="button"
                            className={secondary}
                            aria-pressed={paused}
                            onClick={() => setPaused(!paused)}
                        >
                            {paused ? 'Lanjutkan animasi' : 'Jeda animasi'}
                        </button>
                    )}
                    <button
                        type="button"
                        className={secondary}
                        aria-pressed={enabled}
                        onClick={() => setEnabled(!enabled)}
                    >
                        {enabled ? 'Nonaktifkan 3D' : 'Aktifkan 3D'}
                    </button>
                </div>
            </figcaption>
        </figure>
    );
});
