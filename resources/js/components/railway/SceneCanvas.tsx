import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { ACESFilmicToneMapping, PCFShadowMap } from 'three';

function ContextMonitor({ onLost }: { onLost: () => void }) {
    const { gl, setDpr, size } = useThree();
    const slow = useRef(0);

    useEffect(() => {
        setDpr(size.width < 640 ? 1 : Math.min(window.devicePixelRatio, 1.5));
    }, [setDpr, size.width]);

    useEffect(() => {
        const canvas = gl.domElement;
        const lost = (event: Event) => {
            event.preventDefault();
            onLost();
        };
        canvas.addEventListener('webglcontextlost', lost);
        return () => canvas.removeEventListener('webglcontextlost', lost);
    }, [gl, onLost]);

    useFrame((_, delta) => {
        if (delta > 0.035 && delta < 0.2) slow.current += 1;
        if (slow.current === 20) {
            setDpr(1);
            slow.current += 1;
        }
    });

    return null;
}

export default function SceneCanvas({ children, ...props }: ComponentProps<typeof Canvas>) {
    const [lost, setLost] = useState(false);
    if (lost) throw new Error('WebGL context unavailable');

    return (
        <Canvas
            {...props}
            shadows={{ type: PCFShadowMap }}
            frameloop="demand"
            dpr={[1, 1.5]}
            gl={{
                antialias: true,
                powerPreference: 'default',
                toneMapping: ACESFilmicToneMapping,
                toneMappingExposure: 1.06,
            }}
        >
            <ContextMonitor onLost={() => setLost(true)} />
            {children}
        </Canvas>
    );
}
