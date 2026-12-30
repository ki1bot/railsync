import { ArrowRight, Eye, EyeOff, Pause, Play } from 'lucide-react';
import { lazy, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import SceneFrame, { RailwayBackdropFallback } from '@/components/railway/SceneFrame';
import { progressForStage, stageIndexFromProgress, STORY_STAGES } from '@/components/railway/scrollytelling';

const HeroRailwayScene = lazy(() => import('@/components/railway/HeroRailwayScene'));

const HERO_PRESETS = [
    { label: 'Stasiun', mobileLabel: 'Stasiun', stageIndex: 0 },
    { label: 'Pemesanan', mobileLabel: 'Pesan', stageIndex: 2 },
    { label: 'Bayar', mobileLabel: 'Bayar', stageIndex: 3 },
    { label: 'Berangkat', mobileLabel: 'Berangkat', stageIndex: 5 },
] as const;

export default function HeroBanner({
    initialStage = 0,
    searchCard,
}: {
    initialStage?: number;
    searchCard?: ReactNode;
}) {
    const [enabled3D, setEnabled3D] = useState(true);
    const [paused, setPaused] = useState(false);
    const [manualStage, setManualStage] = useState<number | null>(null);
    const [progress, setProgress] = useState(() => progressForStage(initialStage));

    useEffect(() => {
        if (paused || manualStage !== null) return;
        const update = () => {
            if (window.scrollY < 16) {
                setProgress(progressForStage(initialStage));
                return;
            }
            setProgress(Math.max(0, Math.min(1, window.scrollY / Math.max(window.innerHeight * 1.4, 680))));
        };
        window.addEventListener('scroll', update, { passive: true });
        return () => window.removeEventListener('scroll', update);
    }, [initialStage, manualStage, paused]);

    const activeStageIndex = manualStage ?? stageIndexFromProgress(progress);
    const activeStage = STORY_STAGES[activeStageIndex] ?? STORY_STAGES[0];

    function chooseStage(stageIndex: number) {
        setManualStage(stageIndex);
        setProgress(progressForStage(stageIndex));
    }

    const activePreset =
        HERO_PRESETS.reduce((closest, preset) =>
            Math.abs(preset.stageIndex - activeStageIndex) < Math.abs(closest.stageIndex - activeStageIndex)
                ? preset
                : closest,
        ) ?? HERO_PRESETS[0];

    return (
        <section aria-label="Beranda RailSync" className="rail-hero print:hidden">
            <div className="rail-hero-band">
                <div className="rail-hero-stage" aria-hidden="true">
                    {enabled3D ? (
                        <SceneFrame
                            label="Ilustrasi 3D stasiun dan kereta RailSync"
                            heightClass="h-full w-full"
                            fallback={<RailwayBackdropFallback subtle />}
                            loadingFallback={<RailwayBackdropFallback subtle />}
                        >
                            <HeroRailwayScene progress={progress} paused={paused} />
                        </SceneFrame>
                    ) : (
                        <RailwayBackdropFallback subtle />
                    )}
                </div>
                <div className="rail-hero-scrim" aria-hidden="true" />

                <div className="rail-hero-content">
                    <div className="rail-hero-copy">
                        <h1 className="font-heading text-display-mobile font-bold tracking-tight text-primary-foreground sm:text-display">
                            Pesan Tiket Kereta Api dengan Ketersediaan Kursi Presisi
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-primary-foreground/95 sm:mt-4 sm:text-base">
                            Cari jadwal perjalanan antarkota, pilih posisi kursi langsung dari peta gerbong 2D maupun
                            interior 3D, dan selesaikan simulasi pembayaran dengan batas waktu server.
                        </p>
                    </div>

                    <div className="rail-hero-controls">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-xs font-medium text-primary-container-foreground">
                                Latar 3D Interaktif ({activeStage.stepLabel})
                            </span>
                            <div className="flex items-center gap-1.5">
                                {enabled3D && (
                                    <button
                                        type="button"
                                        aria-pressed={paused}
                                        onClick={() => setPaused((p) => !p)}
                                        className="rail-scene-button"
                                    >
                                        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                                        <span>{paused ? 'Putar' : 'Jeda'}</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    aria-pressed={!enabled3D}
                                    onClick={() => setEnabled3D((v) => !v)}
                                    className="rail-scene-button"
                                >
                                    {enabled3D ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                                    <span>{enabled3D ? 'Mode 2D' : 'Mode 3D'}</span>
                                </button>
                            </div>
                        </div>

                        <p className="font-heading text-sm font-semibold text-primary-foreground sm:text-base">
                            {activeStage.caption}
                        </p>

                        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Pilih adegan latar 3D">
                            {HERO_PRESETS.map((preset) => {
                                const selected = activePreset.stageIndex === preset.stageIndex;
                                return (
                                    <button
                                        key={preset.label}
                                        type="button"
                                        data-stage-pill="true"
                                        aria-pressed={selected}
                                        onClick={() => chooseStage(preset.stageIndex)}
                                        className="rail-scene-button px-2 text-center"
                                    >
                                        <span className="hidden sm:inline">{preset.label}</span>
                                        <span className="sm:hidden">{preset.mobileLabel}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                            <a
                                href="#visual-3d"
                                className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-primary-container-foreground underline hover:text-primary-foreground"
                            >
                                <span>Lihat 6 Frame Storyboard 3D</span>
                                <ArrowRight aria-hidden="true" className="size-3.5" />
                            </a>
                            {manualStage !== null && (
                                <button
                                    type="button"
                                    onClick={() => setManualStage(null)}
                                    className="inline-flex min-h-11 items-center text-xs font-semibold text-primary-container-foreground underline hover:text-primary-foreground"
                                >
                                    Ikuti scroll
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {searchCard && <div className="rail-search-wrap">{searchCard}</div>}
        </section>
    );
}
