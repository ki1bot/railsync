import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { Group } from 'three';

import { Station, Train } from './Models';
import { useReducedMotion } from './SceneFrame';
import SceneCanvas from './SceneCanvas';

export type CameraView = 'platform' | 'aerial' | 'front';

const cameraPresets: Record<
    CameraView,
    { pos: [number, number, number]; mobileZ: number; look: [number, number, number] }
> = {
    platform: { pos: [17, 10.5, 21], mobileZ: 30, look: [0, 1.2, -1.8] },
    aerial: { pos: [20, 21, 24], mobileZ: 34, look: [0, 0.5, -2.5] },
    front: { pos: [15.5, 4.2, 6.2], mobileZ: 10.5, look: [2.5, 1.4, -0.4] },
};

function Journey({
    moving,
    departing,
    reduced,
    cameraView,
    tripKey,
}: {
    moving: boolean;
    departing: boolean;
    reduced: boolean;
    cameraView: CameraView;
    tripKey?: string | number;
}) {
    const train = useRef<Group>(null);
    const progress = useRef(0);
    const scroll = useRef(0);
    const { camera, invalidate, size } = useThree();

    useEffect(() => {
        if (reduced) return;
        progress.current = 0;
        if (moving) invalidate();
    }, [departing, invalidate, moving, reduced, tripKey]);

    useEffect(() => {
        const update = () => {
            scroll.current = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1);
            if (moving) invalidate();
        };
        update();
        window.addEventListener('scroll', update, { passive: true });
        return () => window.removeEventListener('scroll', update);
    }, [invalidate, moving]);

    useEffect(() => {
        const preset = cameraPresets[cameraView];
        const z = size.width < 640 ? preset.mobileZ : preset.pos[2];
        if (reduced || !moving) {
            camera.position.set(preset.pos[0], preset.pos[1], z);
            camera.lookAt(...preset.look);
        }
        invalidate();
    }, [camera, cameraView, invalidate, moving, reduced, size.width]);

    useFrame((_, delta) => {
        if (!train.current) return;
        const preset = cameraPresets[cameraView];
        const targetZ = size.width < 640 ? preset.mobileZ : preset.pos[2];

        if (reduced) {
            train.current.position.x = 0;
            camera.position.set(preset.pos[0], preset.pos[1], targetZ);
            camera.lookAt(...preset.look);
            return;
        }

        if (!moving) return;

        const dt = Math.min(delta, 0.05);
        progress.current = Math.min(progress.current + dt / 4, 1);
        const t = progress.current;

        train.current.position.x = departing ? 48 * t * t : -42 * Math.pow(1 - t, 3);

        const scrollOffset = cameraView === 'platform' ? scroll.current * 2.6 : 0;
        const targetX = departing ? preset.pos[0] + t * 5 : preset.pos[0] - scrollOffset * 0.6;
        const targetY = preset.pos[1] - scrollOffset;

        const lerp = Math.min(dt * 4.5, 1);
        const dx = targetX - camera.position.x;
        const dy = targetY - camera.position.y;
        const dz = targetZ - camera.position.z;

        camera.position.x += dx * lerp;
        camera.position.y += dy * lerp;
        camera.position.z += dz * lerp;

        camera.lookAt(departing ? preset.look[0] + t * 8 : preset.look[0], preset.look[1], preset.look[2]);

        if (t < 1 || Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01 || Math.abs(dz) > 0.01) {
            invalidate();
        }
    });

    return (
        <>
            <Station />
            <group ref={train}>
                <Train headlightsBright={departing} />
            </group>
        </>
    );
}

export default function RailwayScene({
    paused = false,
    departing = false,
    cameraView = 'platform',
    tripKey,
}: {
    paused?: boolean;
    departing?: boolean;
    cameraView?: CameraView;
    tripKey?: string | number;
}) {
    const reduced = useReducedMotion();

    return (
        <SceneCanvas
            camera={{ position: [17, 10.5, 21], fov: 42 }}
            aria-label="Ilustrasi tiga dimensi stasiun dan kereta RailSync"
        >
            <color attach="background" args={['#e5ecf0']} />
            <fog attach="fog" args={['#e5ecf0', 46, 95]} />
            <hemisphereLight args={['#f4f8fc', '#73857e', 1.85]} />
            <directionalLight position={[12, 18, 12]} intensity={2.6} color="#ffebd2" />
            <directionalLight position={[-14, 10, -10]} intensity={0.85} color="#c7ddf0" />
            <Journey
                moving={!reduced && !paused}
                departing={departing}
                reduced={reduced}
                cameraView={cameraView}
                tripKey={tripKey}
            />
        </SceneCanvas>
    );
}
