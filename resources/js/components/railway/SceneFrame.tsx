import { Component, Suspense, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    render() {
        return this.state.failed ? this.props.fallback : this.props.children;
    }
}

export function useReducedMotion() {
    const [reduced, setReduced] = useState(true);

    useEffect(() => {
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        const update = () => setReduced(media.matches);
        update();
        media.addEventListener('change', update);
        return () => media.removeEventListener('change', update);
    }, []);

    return reduced;
}

export function RailwayBackdropFallback({
    message = 'Visual 3D tidak aktif. Pencarian dan pemilihan kursi tetap tersedia dalam tampilan 2D.',
    subtle = false,
}: {
    message?: string;
    subtle?: boolean;
}) {
    return (
        <div
            className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-primary text-center text-sm text-primary-foreground"
            role="status"
        >
            <img
                src="/images/railway/sky.webp"
                alt=""
                width={1820}
                height={864}
                aria-hidden="true"
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <img
                src="/images/railway/landscape.webp"
                alt=""
                width={1914}
                height={820}
                aria-hidden="true"
                decoding="async"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[82%] w-full object-cover object-bottom"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/35 to-transparent"
            />
            {!subtle && (
                <div className="relative z-10 flex max-w-md flex-col items-center gap-2 rounded-xl border border-primary-foreground/20 bg-primary/85 px-5 py-4">
                    <div
                        aria-hidden="true"
                        className="flex items-center gap-2 font-mono text-xs text-primary-container-foreground uppercase"
                    >
                        <span className="h-0.5 w-8 bg-primary-foreground/60" />
                        <span>RailSync 2D</span>
                        <span className="h-0.5 w-8 bg-secondary-container" />
                    </div>
                    <p className="text-xs text-primary-foreground/95 sm:text-sm">{message}</p>
                </div>
            )}
        </div>
    );
}

export default function SceneFrame({
    children,
    label,
    heightClass = 'h-[320px] sm:h-[420px]',
    fallback,
    loadingFallback,
    variant = 'default',
}: {
    children: ReactNode;
    label: string;
    heightClass?: string;
    fallback?: ReactNode;
    loadingFallback?: ReactNode;
    variant?: 'default' | 'scenic';
}) {
    const container = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(false);
    const [supported, setSupported] = useState<boolean | null>(null);

    useEffect(() => {
        const canvas = document.createElement('canvas');
        try {
            const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
            setSupported(Boolean(gl));
            gl?.getExtension('WEBGL_lose_context')?.loseContext();
        } catch {
            setSupported(false);
        }

        let intersecting = false;
        const update = () => setVisible(intersecting && !document.hidden);
        const observer = new IntersectionObserver(([entry]) => {
            intersecting = entry.isIntersecting;
            update();
        });
        if (container.current) observer.observe(container.current);
        document.addEventListener('visibilitychange', update);
        return () => {
            observer.disconnect();
            document.removeEventListener('visibilitychange', update);
        };
    }, []);

    const defaultFallback =
        variant === 'scenic' ? (
            <RailwayBackdropFallback />
        ) : (
            <div
                className="flex h-full flex-col items-center justify-center gap-3 bg-muted p-6 text-center text-sm text-muted-foreground"
                role="status"
            >
                <div aria-hidden="true" className="flex items-center gap-2 font-mono text-xs text-primary uppercase">
                    <span className="h-0.5 w-8 bg-primary" />
                    <span>RailSync 2D</span>
                    <span className="h-0.5 w-8 bg-secondary-container" />
                </div>
                <p className="max-w-md">
                    Visual 3D tidak aktif. Pencarian dan pemilihan kursi tetap tersedia dalam tampilan 2D.
                </p>
            </div>
        );

    const defaultLoading =
        variant === 'scenic' ? (
            <RailwayBackdropFallback subtle />
        ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-muted p-6 text-center text-sm text-muted-foreground">
                <span aria-hidden="true" className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-container">
                    <span className="block h-full w-1/2 bg-primary" />
                </span>
                <p>Memuat visual 3D…</p>
            </div>
        );

    const resolvedFallback = fallback ?? defaultFallback;
    const resolvedLoading = loadingFallback ?? defaultLoading;

    return (
        <div ref={container} aria-label={label} className={`${heightClass} overflow-hidden bg-muted`}>
            {supported === false ? (
                resolvedFallback
            ) : supported && visible ? (
                <SceneBoundary fallback={resolvedFallback}>
                    <Suspense fallback={resolvedLoading}>{children}</Suspense>
                </SceneBoundary>
            ) : (
                resolvedLoading
            )}
        </div>
    );
}
