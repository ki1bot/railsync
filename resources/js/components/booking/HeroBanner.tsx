import { Eye, EyeOff, Pause, Play } from 'lucide-react';
import { lazy, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import SceneFrame, { RailwayBackdropFallback } from '@/components/railway/SceneFrame';
import { progressForStage } from '@/components/railway/scrollytelling';

const HeroRailwayScene = lazy(() => import('@/components/railway/HeroRailwayScene'));

export default function HeroBanner({
    initialStage = 0,
    searchCard,
}: {
    initialStage?: number;
    searchCard?: ReactNode;
}) {
    const [enabled3D, setEnabled3D] = useState(true);
    const [paused, setPaused] = useState(false);
    const [scrollProgress, setScrollProgress] = useState(() => progressForStage(initialStage));

    useEffect(() => {
        if (paused) return;

        const updateFromScroll = () => {
            const scrollRange = Math.max(window.innerHeight * 1.4, 680);
            const next = Math.max(0, Math.min(1, window.scrollY / scrollRange));
            setScrollProgress(next);
        };

        updateFromScroll();
        window.addEventListener('scroll', updateFromScroll, { passive: true });
        return () => window.removeEventListener('scroll', updateFromScroll);
    }, [paused]);

    return (
        <section aria-label="Beranda RailSync" className="relative bg-background print:hidden">
            <div className="relative flex min-h-[480px] flex-col justify-between overflow-hidden bg-surface-container sm:min-h-[calc(100svh-4.25rem)]">
                <div className="absolute inset-0">
                    {enabled3D ? (
                        <SceneFrame
                            label="Lingkungan 3D stasiun heritage dan rangkaian The Nusantara Explorer"
                            heightClass="h-full w-full"
                            fallback={<RailwayBackdropFallback subtle />}
                            loadingFallback={<RailwayBackdropFallback subtle />}
                        >
                            <HeroRailwayScene progress={scrollProgress} paused={paused} />
                        </SceneFrame>
                    ) : (
                        <RailwayBackdropFallback subtle />
                    )}

                    {/* Minimal sky-edge veil strictly behind the top title bar so the 3D station & train stay vivid */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-background/90 via-background/55 to-transparent sm:h-40"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background/85 via-background/20 to-transparent sm:h-24"
                    />
                </div>

                <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-start justify-between gap-3 px-4 pt-5 sm:flex-nowrap sm:gap-6 sm:px-6 sm:pt-6">
                    <div className="max-w-lg sm:max-w-xl">
                        <h1 className="font-heading text-[24px] leading-[1.16] font-bold tracking-tight text-primary text-balance sm:text-[36px] lg:text-[42px] lg:leading-[48px]">
                            Pesan Tiket Kereta Api dengan Ketersediaan Kursi Presisi
                        </h1>
                        <p className="mt-1.5 max-w-md text-[13px] leading-5 font-medium text-foreground/90 text-pretty sm:max-w-lg sm:text-[15px]">
                            Pilih jadwal antar kota, tentukan kursi langsung dari denah gerbong, dan selesaikan simulasi
                            pembayaran.
                        </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2" role="group" aria-label="Kontrol visual 3D">
                        {enabled3D && (
                            <button
                                type="button"
                                aria-pressed={paused}
                                onClick={() => setPaused((p) => !p)}
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-semibold text-primary shadow-xs transition-colors duration-100 hover:bg-muted"
                            >
                                {paused ? (
                                    <Play aria-hidden="true" className="size-3.5" />
                                ) : (
                                    <Pause aria-hidden="true" className="size-3.5" />
                                )}
                                <span>{paused ? 'Lanjutkan' : 'Jeda'}</span>
                            </button>
                        )}
                        <button
                            type="button"
                            aria-pressed={enabled3D}
                            onClick={() => setEnabled3D((prev) => !prev)}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors duration-100 hover:bg-muted"
                        >
                            {enabled3D ? (
                                <EyeOff aria-hidden="true" className="size-3.5" />
                            ) : (
                                <Eye aria-hidden="true" className="size-3.5" />
                            )}
                            <span>{enabled3D ? 'Mode 2D' : 'Mode 3D'}</span>
                        </button>
                    </div>
                </div>

                {/* Unobstructed central stage for the 3D heritage station, locomotive & carriages */}
                <div aria-hidden="true" className="min-h-60 flex-1" />

                {/* Desktop: SearchForm anchored cleanly at the bottom of the 1-viewport hero */}
                {searchCard && (
                    <div className="relative z-10 mx-auto hidden w-full max-w-6xl px-6 pb-7 sm:block">{searchCard}</div>
                )}
            </div>

            {/* Mobile: SearchForm positioned directly below the unobstructed 3D locomotive stage */}
            {searchCard && (
                <div className="relative z-20 mx-auto -mt-4 w-full max-w-6xl px-4 sm:hidden">{searchCard}</div>
            )}
        </section>
    );
}
