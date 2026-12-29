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
        <figure className="overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 print:hidden">
            {enabled && (
                <SceneFrame
                    label={departing ? 'Animasi keberangkatan setelah pembayaran' : 'Stasiun kereta tiga dimensi'}
                    heightClass={departing ? 'h-[280px] sm:h-[340px]' : 'h-[340px] sm:h-[440px]'}
                >
                    <RailwayScene paused={paused} departing={departing} cameraView={cameraView} tripKey={tripKey} />
                </SceneFrame>
            )}
            <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-sm sm:px-6">
                <div className="min-w-0">
                    <p className="font-semibold text-[#172c40]">{train ?? 'RailSync · Perjalanan dimulai di sini'}</p>
                    {description && <p className="my-1 max-w-2xl text-sm text-slate-700">{description}</p>}
                    <p className="text-xs text-slate-600">Ilustrasi rangkaian, bukan pelacakan langsung.</p>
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
                                    className={`min-h-11 rounded-md border px-3 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174b79] ${
                                        cameraView === option.id
                                            ? 'border-[#174b79] bg-[#174b79] text-white'
                                            : 'border-slate-300 bg-white text-[#174b79] hover:bg-slate-50'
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
