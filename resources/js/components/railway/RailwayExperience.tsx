import { ChevronLeft, ChevronRight } from 'lucide-react';
import { lazy, memo, useEffect, useState } from 'react';

import { secondary } from '@/components/RailShell';
import type { CameraView } from './RailwayScene';
import SceneFrame from './SceneFrame';
import { STORY_STAGES } from './scrollytelling';

const RailwayScene = lazy(() => import('./RailwayScene'));

const viewOptions: { id: CameraView; label: string }[] = [
    { id: 'story', label: 'Storyboard' },
    { id: 'platform', label: 'Peron' },
    { id: 'aerial', label: 'Udara' },
    { id: 'front', label: 'Depan' },
];

export default memo(function RailwayExperience({
    train,
    description,
    departing = false,
    tripKey,
    stage = 0,
}: {
    train?: string;
    description?: string;
    departing?: boolean;
    tripKey?: string | number;
    stage?: number;
}) {
    const [enabled, setEnabled] = useState(true);
    const [paused, setPaused] = useState(false);
    const [cameraView, setCameraView] = useState<CameraView>('story');
    const [activeStage, setActiveStage] = useState(departing ? 5 : stage);

    useEffect(() => {
        setActiveStage(departing ? 5 : stage);
    }, [departing, stage]);

    const currentStage = STORY_STAGES[activeStage] ?? STORY_STAGES[0];

    function stepStage(delta: number) {
        setCameraView('story');
        setActiveStage((prev) => (prev + delta + STORY_STAGES.length) % STORY_STAGES.length);
    }

    return (
        <figure className="overflow-hidden rounded-xl border border-border bg-card text-foreground print:hidden">
            {enabled && (
                <SceneFrame
                    variant="scenic"
                    label={departing ? 'Animasi keberangkatan setelah pembayaran' : 'Stasiun kereta tiga dimensi'}
                    heightClass={departing ? 'h-[280px] sm:h-[340px]' : 'h-[340px] sm:h-[440px]'}
                >
                    <RailwayScene
                        paused={paused}
                        departing={departing}
                        cameraView={cameraView}
                        stageIndex={activeStage}
                        tripKey={tripKey}
                    />
                </SceneFrame>
            )}

            <figcaption className="space-y-4 border-t border-border bg-muted px-4 py-4 text-sm sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-primary px-2 py-0.5 font-mono text-[11px] font-semibold text-primary-foreground tabular-nums">
                                {currentStage.stepLabel}
                            </span>
                            <p className="font-heading font-semibold text-primary">
                                {train ?? `RailSync · ${currentStage.title}`}
                            </p>
                        </div>
                        <p className="my-1 max-w-2xl text-sm text-muted-foreground">
                            {description ?? currentStage.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Ilustrasi rangkaian 3D interaktif, bukan pelacakan langsung.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {enabled && !departing && (
                            <div className="flex flex-wrap gap-1" role="group" aria-label="Sudut kamera 3D">
                                {viewOptions.map((option) => (
                                    <button
                                        key={option.id}
                                        type="button"
                                        aria-pressed={cameraView === option.id}
                                        onClick={() => setCameraView(option.id)}
                                        className={`min-h-11 rounded-md border px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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
                </div>

                {!departing && (
                    <div className="flex flex-col gap-2 border-t border-border pt-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-foreground">
                                Tahapan Perjalanan Visual (6 Frame Storyboard)
                            </span>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => stepStage(-1)}
                                    aria-label="Tahap storyboard sebelumnya"
                                    className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary hover:text-primary"
                                >
                                    <ChevronLeft aria-hidden="true" className="size-3.5" />
                                    Sebelumnya
                                </button>
                                <button
                                    type="button"
                                    onClick={() => stepStage(1)}
                                    aria-label="Tahap storyboard berikutnya"
                                    className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary hover:text-primary"
                                >
                                    Berikutnya
                                    <ChevronRight aria-hidden="true" className="size-3.5" />
                                </button>
                            </div>
                        </div>

                        <div
                            className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6"
                            role="group"
                            aria-label="Pilih tahap storyboard 3D"
                        >
                            {STORY_STAGES.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    aria-pressed={activeStage === item.index}
                                    onClick={() => {
                                        setCameraView('story');
                                        setActiveStage(item.index);
                                    }}
                                    className={`flex min-h-11 flex-col items-start justify-center rounded-lg border px-3 py-1.5 text-left transition-colors duration-100 ${
                                        activeStage === item.index
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-card text-foreground hover:border-primary'
                                    }`}
                                >
                                    <span
                                        className={`font-mono text-[10px] font-semibold tabular-nums ${
                                            activeStage === item.index
                                                ? 'text-primary-container-foreground'
                                                : 'text-muted-foreground'
                                        }`}
                                    >
                                        {item.stepLabel}
                                    </span>
                                    <span className="text-xs font-semibold">{item.tab}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </figcaption>
        </figure>
    );
});
