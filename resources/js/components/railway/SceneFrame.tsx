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

export default function SceneFrame({
    children,
    label,
    heightClass = 'h-[320px] sm:h-[420px]',
}: {
    children: ReactNode;
    label: string;
    heightClass?: string;
}) {
    const container = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(false);
    const [supported, setSupported] = useState(false);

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

    const fallback = (
        <div
            className="flex h-full flex-col items-center justify-center gap-3 bg-muted p-6 text-center text-sm text-muted-foreground"
            role="status"
        >
            <div aria-hidden="true" className="flex items-center gap-2 text-xs font-mono uppercase text-primary">
                <span className="h-0.5 w-8 bg-primary" />
                <span>RailSync 2D</span>
                <span className="h-0.5 w-8 bg-secondary-container" />
            </div>
            <p className="max-w-md">
                Visual 3D tidak aktif. Pencarian dan pemilihan kursi tetap tersedia dalam tampilan 2D.
            </p>
        </div>
    );

    const loading = (
        <div className="flex h-full flex-col items-center justify-center gap-2 bg-muted p-6 text-center text-sm text-muted-foreground">
            <span aria-hidden="true" className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-container">
                <span className="block h-full w-1/2 bg-primary" />
            </span>
            <p>Memuat visual 3D…</p>
        </div>
    );

    return (
        <div ref={container} aria-label={label} className={`${heightClass} overflow-hidden bg-muted`}>
            {supported && visible ? (
                <SceneBoundary fallback={fallback}>
                    <Suspense fallback={loading}>{children}</Suspense>
                </SceneBoundary>
            ) : (
                fallback
            )}
        </div>
    );
}
