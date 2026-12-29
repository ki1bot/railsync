import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';

import RailwayEnvironment from './RailwayEnvironment';
import { RailwayWorldGLB } from './RailwayModelsGLB';
import SceneCanvas from './SceneCanvas';
import { useReducedMotion } from './SceneFrame';
import { sampleStoryPose } from './scrollytelling';

function HeroChoreography({ progress, paused, reduced }: { progress: number; paused: boolean; reduced: boolean }) {
    const { camera, invalidate, size } = useThree();
    const smoothProgressRef = useRef(progress);
    const targetProgressRef = useRef(progress);
    const lookTargetRef = useRef(new Vector3(-5.8, 2.55, 6.4));
    const trainOffsetRef = useRef(13.5);

    useEffect(() => {
        targetProgressRef.current = progress;
        invalidate();
    }, [invalidate, progress]);

    useEffect(() => {
        const pose = sampleStoryPose(targetProgressRef.current, size.width);
        if (reduced || paused) {
            smoothProgressRef.current = targetProgressRef.current;
            camera.position.set(...pose.position);
            lookTargetRef.current.set(...pose.lookAt);
            camera.lookAt(lookTargetRef.current);
            trainOffsetRef.current = pose.trainOffsetX;
        }
        invalidate();
    }, [camera, invalidate, paused, reduced, size.width]);

    useFrame((_, delta) => {
        const dt = Math.min(delta, 0.05);
        const targetP = targetProgressRef.current;

        if (reduced) {
            smoothProgressRef.current = targetP;
        } else {
            const diff = targetP - smoothProgressRef.current;
            smoothProgressRef.current += diff * Math.min(dt * 4.8, 1);
            if (Math.abs(diff) < 0.0005) {
                smoothProgressRef.current = targetP;
            }
        }

        const pose = sampleStoryPose(smoothProgressRef.current, size.width);
        const trainX = pose.trainOffsetX;
        let keepRunning = Math.abs(targetP - smoothProgressRef.current) > 0.0005;

        trainOffsetRef.current += (trainX - trainOffsetRef.current) * (reduced ? 1 : Math.min(dt * 4.5, 1));
        if (!reduced && Math.abs(trainX - trainOffsetRef.current) > 0.02) {
            keepRunning = true;
        }

        const lerpFactor = reduced ? 1 : Math.min(dt * 5.0, 1);
        const camX = pose.position[0];
        const camY = pose.position[1];
        const camZ = pose.position[2];

        camera.position.x += (camX - camera.position.x) * lerpFactor;
        camera.position.y += (camY - camera.position.y) * lerpFactor;
        camera.position.z += (camZ - camera.position.z) * lerpFactor;

        lookTargetRef.current.x += (pose.lookAt[0] - lookTargetRef.current.x) * lerpFactor;
        lookTargetRef.current.y += (pose.lookAt[1] - lookTargetRef.current.y) * lerpFactor;
        lookTargetRef.current.z += (pose.lookAt[2] - lookTargetRef.current.z) * lerpFactor;
        camera.lookAt(lookTargetRef.current);

        if (
            !reduced &&
            (Math.abs(camX - camera.position.x) > 0.02 ||
                Math.abs(camY - camera.position.y) > 0.02 ||
                Math.abs(camZ - camera.position.z) > 0.02)
        ) {
            keepRunning = true;
        }

        if (keepRunning) {
            invalidate();
        }
    });

    const currentPose = sampleStoryPose(progress, size.width);

    return (
        <>
            <RailwayEnvironment />
            <RailwayWorldGLB
                offsetXRef={trainOffsetRef}
                signalAspect={currentPose.signal}
                headlightsBright={currentPose.headlightsBright}
                reduced={reduced || paused}
            />
        </>
    );
}

export default function HeroRailwayScene({ progress, paused = false }: { progress: number; paused?: boolean }) {
    const reduced = useReducedMotion();

    return (
        <SceneCanvas
            camera={{ position: [-32.5, 4.0, 23.8], fov: 34, near: 0.2, far: 450 }}
            aria-label="Lingkungan tiga dimensi stasiun heritage dan rangkaian The Nusantara Explorer RailSync"
        >
            <HeroChoreography progress={progress} paused={paused} reduced={reduced} />
        </SceneCanvas>
    );
}
