import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';

import RailwayEnvironment from './RailwayEnvironment';
import { RailwayWorldGLB } from './RailwayModelsGLB';
import SceneCanvas from './SceneCanvas';
import { useReducedMotion } from './SceneFrame';
import { progressForStage, sampleStoryPose, STORY_STAGES } from './scrollytelling';
import type { SignalAspect } from './scrollytelling';

export type CameraView = 'story' | 'platform' | 'aerial' | 'front';

const fixedPresets: Record<
    Exclude<CameraView, 'story'>,
    { pos: [number, number, number]; mobilePullback: number; look: [number, number, number] }
> = {
    platform: { pos: [-29.5, 3.7, 20.4], mobilePullback: 9, look: [-2.0, 2.8, 6.2] },
    aerial: { pos: [-8, 22, 34], mobilePullback: 12, look: [0, 1.8, 7.5] },
    front: { pos: [-30.5, 3.2, 14.5], mobilePullback: 7, look: [-10.5, 2.2, 9.7] },
};

function JourneyGLB({
    moving,
    departing,
    reduced,
    cameraView,
    stageIndex,
    tripKey,
}: {
    moving: boolean;
    departing: boolean;
    reduced: boolean;
    cameraView: CameraView;
    stageIndex: number;
    tripKey?: string | number;
}) {
    const trainOffsetRef = useRef(13.5);
    const animProgressRef = useRef(0);
    const lookTargetRef = useRef(new Vector3(-2.0, 2.8, 6.2));
    const { camera, invalidate, size } = useThree();

    const effectiveStage = departing ? 5 : stageIndex;
    const stageConfig = STORY_STAGES[effectiveStage] ?? STORY_STAGES[0];
    const signal: SignalAspect = departing ? 'green' : stageConfig.signal;
    const headlightsBright = departing || stageConfig.headlightsBright;

    useEffect(() => {
        if (reduced) {
            trainOffsetRef.current = departing ? -14 : stageConfig.trainOffsetX;
            invalidate();
            return;
        }
        animProgressRef.current = 0;
        if (moving) invalidate();
    }, [departing, invalidate, moving, reduced, stageConfig.trainOffsetX, stageIndex, tripKey]);

    useEffect(() => {
        const isMobile = size.width < 640;
        if (cameraView === 'story') {
            const pose = sampleStoryPose(progressForStage(effectiveStage), size.width);
            if (reduced || !moving) {
                camera.position.set(...pose.position);
                lookTargetRef.current.set(...pose.lookAt);
                camera.lookAt(lookTargetRef.current);
            }
        } else {
            const preset = fixedPresets[cameraView];
            const pull = isMobile ? preset.mobilePullback : 0;
            if (reduced || !moving) {
                camera.position.set(preset.pos[0], preset.pos[1] + pull * 0.2, preset.pos[2] + pull);
                lookTargetRef.current.set(...preset.look);
                camera.lookAt(lookTargetRef.current);
            }
        }
        invalidate();
    }, [camera, cameraView, effectiveStage, invalidate, moving, reduced, size.width]);

    useFrame((_, delta) => {
        const isMobile = size.width < 640;
        const dt = Math.min(delta, 0.05);

        let targetCamPos: [number, number, number];
        let targetLook: [number, number, number];

        if (cameraView === 'story') {
            const pose = sampleStoryPose(progressForStage(effectiveStage), size.width);
            targetCamPos = pose.position;
            targetLook = pose.lookAt;
        } else {
            const preset = fixedPresets[cameraView];
            const pull = isMobile ? preset.mobilePullback : 0;
            targetCamPos = [preset.pos[0], preset.pos[1] + pull * 0.2, preset.pos[2] + pull];
            targetLook = preset.look;
        }

        if (reduced) {
            trainOffsetRef.current = departing ? -14 : stageConfig.trainOffsetX;
            camera.position.set(...targetCamPos);
            lookTargetRef.current.set(...targetLook);
            camera.lookAt(lookTargetRef.current);
            return;
        }

        if (!moving) return;

        animProgressRef.current = Math.min(animProgressRef.current + dt / 4.2, 1);
        const t = animProgressRef.current;

        let desiredTrainX = stageConfig.trainOffsetX;
        if (departing) {
            desiredTrainX = 13.5 - 46 * t * t;
        } else if (effectiveStage === 5) {
            desiredTrainX = 13.5 - 38 * t * t;
        } else if (tripKey !== undefined && effectiveStage <= 2) {
            desiredTrainX = 13.5 + 28 * Math.pow(1 - t, 3);
        }

        trainOffsetRef.current += (desiredTrainX - trainOffsetRef.current) * Math.min(dt * 4.5, 1);

        const panOffset = departing || effectiveStage === 5 ? (trainOffsetRef.current - 13.5) * 0.25 : 0;
        const camX = targetCamPos[0] + panOffset;
        const camY = targetCamPos[1];
        const camZ = targetCamPos[2];

        const lerp = Math.min(dt * 4.5, 1);
        const dx = camX - camera.position.x;
        const dy = camY - camera.position.y;
        const dz = camZ - camera.position.z;

        camera.position.x += dx * lerp;
        camera.position.y += dy * lerp;
        camera.position.z += dz * lerp;

        const lookX = targetLook[0] + (trainOffsetRef.current - 13.5) * 0.3;
        lookTargetRef.current.x += (lookX - lookTargetRef.current.x) * lerp;
        lookTargetRef.current.y += (targetLook[1] - lookTargetRef.current.y) * lerp;
        lookTargetRef.current.z += (targetLook[2] - lookTargetRef.current.z) * lerp;
        camera.lookAt(lookTargetRef.current);

        if (
            t < 1 ||
            Math.abs(desiredTrainX - trainOffsetRef.current) > 0.02 ||
            Math.abs(dx) > 0.02 ||
            Math.abs(dy) > 0.02 ||
            Math.abs(dz) > 0.02
        ) {
            invalidate();
        }
    });

    return (
        <>
            <RailwayEnvironment />
            <RailwayWorldGLB
                offsetXRef={trainOffsetRef}
                signalAspect={signal}
                headlightsBright={headlightsBright}
                reduced={reduced || !moving}
            />
        </>
    );
}

export default function RailwayScene({
    paused = false,
    departing = false,
    cameraView = 'story',
    stageIndex = 0,
    tripKey,
}: {
    paused?: boolean;
    departing?: boolean;
    cameraView?: CameraView;
    stageIndex?: number;
    tripKey?: string | number;
}) {
    const reduced = useReducedMotion();

    return (
        <SceneCanvas
            camera={{ position: [-29.5, 3.7, 20.4], fov: 34, near: 0.2, far: 450 }}
            aria-label="Ilustrasi tiga dimensi stasiun dan rangkaian kereta The Nusantara Explorer RailSync"
        >
            <JourneyGLB
                moving={!reduced && !paused}
                departing={departing}
                reduced={reduced}
                cameraView={cameraView}
                stageIndex={stageIndex}
                tripKey={tripKey}
            />
        </SceneCanvas>
    );
}
