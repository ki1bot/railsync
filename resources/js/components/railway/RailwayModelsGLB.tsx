import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { Group, Material, Mesh, MeshStandardMaterial, Object3D } from 'three';

import type { SignalAspect } from './scrollytelling';

export const RAILWAY_GLB = {
    heritageScene: '/models/railway/railsync-scene.glb',
    station: '/models/railway/station.glb',
    stationProps: '/models/railway/station-props.glb',
    track: '/models/railway/track.glb',
    locomotive: '/models/railway/locomotive.glb',
    carriage: '/models/railway/carriage.glb',
    signal: '/models/railway/signal.glb',
    carriageInterior: '/models/railway/carriage-interior.glb',
} as const;

const EXTRA_TRACK_X = [-80, -70, -60, 60, 70, 80, 90] as const;
const LOCO_WHEEL_RADIUS = 0.48;
const CARRIAGE_WHEEL_RADIUS = 0.44;
const WHEEL_NODE_PATTERN = /^Wheel_\d+_\d+_[LR]/;
const TRAIN_NODES = new Set(['Locomotive', 'Carriage_1', 'Carriage_2', 'Carriage_3']);

function isMesh(object: Object3D): object is Mesh {
    return 'isMesh' in object && Boolean((object as Mesh).isMesh);
}

function isStandardMaterial(material: Material): material is MeshStandardMaterial {
    return 'emissive' in material && 'emissiveIntensity' in material;
}

function tunePBRMaterial(mat: MeshStandardMaterial) {
    const name = mat.name || '';
    if (name.startsWith('Evergreen enamel')) {
        mat.roughness = 0.28;
        mat.metalness = 0.2;
        mat.envMapIntensity = 1.45;
    } else if (name.startsWith('Gold lettering') || name.startsWith('Warm brass')) {
        mat.roughness = 0.24;
        mat.metalness = 0.85;
        mat.envMapIntensity = 1.65;
    } else if (
        name.startsWith('Dark glazing') ||
        name.startsWith('Glazing reflection') ||
        name.startsWith('Amber glass')
    ) {
        mat.roughness = 0.1;
        mat.metalness = 0.35;
        mat.envMapIntensity = 1.75;
    } else if (name.startsWith('Rail top') || name.startsWith('Polished steel') || name.startsWith('Wheel steel')) {
        mat.roughness = 0.24;
        mat.metalness = 0.86;
        mat.envMapIntensity = 1.5;
    } else if (name.startsWith('Brushed roof metal')) {
        mat.roughness = 0.36;
        mat.metalness = 0.68;
        mat.envMapIntensity = 1.35;
    } else if (name.startsWith('Pilot crimson')) {
        mat.roughness = 0.38;
        mat.metalness = 0.15;
        mat.envMapIntensity = 1.25;
    } else if (name.startsWith('Lamp glass')) {
        mat.emissive.set('#ffe2ad');
        mat.emissiveIntensity = 1.15;
    } else if (name.startsWith('Terracotta')) {
        mat.roughness = 0.68;
        mat.envMapIntensity = 1.1;
    }
}

function prepareObjectMaterialsAndShadows(root: Object3D, castShadow = true, receiveShadow = true) {
    const tuned = new Set<Material>();
    root.traverse((child) => {
        if (!isMesh(child)) return;
        child.castShadow = castShadow;
        child.receiveShadow = receiveShadow;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) {
            if (m && !tuned.has(m) && isStandardMaterial(m)) {
                tuned.add(m);
                tunePBRMaterial(m);
            }
        }
    });
}

function collectWheels(root: Object3D) {
    const wheels: Object3D[] = [];
    root.traverse((child) => {
        if (WHEEL_NODE_PATTERN.test(child.name)) {
            wheels.push(child);
        }
    });
    return wheels;
}

function cloneSubtreeMaterials(root: Object3D) {
    root.traverse((child) => {
        if (!isMesh(child)) return;
        if (Array.isArray(child.material)) {
            child.material = child.material.map((m) => m.clone());
        } else if (child.material) {
            child.material = child.material.clone();
        }
    });
}

function applySignalAspect(signalRoot: Object3D | undefined, aspect: SignalAspect) {
    if (!signalRoot) return;
    const states: { prefix: string; active: boolean; color: string }[] = [
        { prefix: 'Lamp_Red', active: aspect === 'red', color: '#ef4444' },
        { prefix: 'Lamp_Amber', active: aspect === 'amber', color: '#f59e0b' },
        { prefix: 'Lamp_Green', active: aspect === 'green', color: '#22c55e' },
    ];

    for (const child of signalRoot.children) {
        const match = states.find((s) => child.name.startsWith(s.prefix));
        if (!match) continue;
        child.traverse((node) => {
            if (!isMesh(node)) return;
            const materials = Array.isArray(node.material) ? node.material : [node.material];
            for (const mat of materials) {
                if (!isStandardMaterial(mat)) continue;
                if (match.active) {
                    mat.color.set(match.color);
                    mat.emissive.set(match.color);
                    mat.emissiveIntensity = 3.4;
                } else {
                    mat.color.set('#1f2937');
                    mat.emissive.set('#000000');
                    mat.emissiveIntensity = 0;
                }
            }
        });
    }
}

export function RailwayWorldGLB({
    offsetXRef,
    signalAspect,
    headlightsBright = false,
    reduced = false,
}: {
    offsetXRef: { current: number };
    signalAspect: SignalAspect;
    headlightsBright?: boolean;
    reduced?: boolean;
}) {
    const gltf = useGLTF(RAILWAY_GLB.heritageScene);
    const trainGroupRef = useRef<Group>(null);
    const prevXRef = useRef<number | null>(null);
    const swayPhaseRef = useRef(0);

    const world = useMemo(() => {
        const clonedRoot = gltf.scene.clone(true);
        const demoRoot = clonedRoot.children[0] ?? clonedRoot;

        const staticNodes: Object3D[] = [];
        const trainCarriages: { object: Object3D; wheels: Object3D[]; isLoco: boolean }[] = [];
        const headlightMaterials: MeshStandardMaterial[] = [];
        let exitSignal: Object3D | undefined;
        let entrySignal: Object3D | undefined;
        let sampleTrack97: Object3D | undefined;
        let sampleTrack135: Object3D | undefined;

        const directChildren = demoRoot.children.slice();
        for (const child of directChildren) {
            if (TRAIN_NODES.has(child.name)) {
                demoRoot.remove(child);
                prepareObjectMaterialsAndShadows(child, true, true);
                const isLoco = child.name === 'Locomotive';
                if (isLoco) {
                    child.traverse((node) => {
                        if (node.name.startsWith('Headlights')) {
                            cloneSubtreeMaterials(node);
                            node.traverse((meshNode) => {
                                if (!isMesh(meshNode)) return;
                                const mats = Array.isArray(meshNode.material) ? meshNode.material : [meshNode.material];
                                for (const m of mats) {
                                    if (isStandardMaterial(m)) headlightMaterials.push(m);
                                }
                            });
                        }
                    });
                }
                trainCarriages.push({
                    object: child,
                    wheels: collectWheels(child),
                    isLoco,
                });
            } else {
                const isTrackOrGround = child.name.startsWith('Track_') || child.name === 'Landscape_Base';
                prepareObjectMaterialsAndShadows(child, !isTrackOrGround, true);

                if (child.name === 'Landscape_Base') {
                    child.traverse((node) => {
                        if (!isMesh(node)) return;
                        const matName = Array.isArray(node.material)
                            ? (node.material[0]?.name ?? '')
                            : (node.material?.name ?? '');
                        node.castShadow = matName.startsWith('Bark') || matName.startsWith('Leaf');
                        node.receiveShadow = true;
                        if (matName.startsWith('Grass ground')) {
                            node.scale.set(2.3, 1, 2.8);
                        } else if (matName.startsWith('Ground gravel')) {
                            node.scale.set(1.75, 1, 1);
                        }
                    });
                }

                if (child.name === 'Signal') {
                    cloneSubtreeMaterials(child);
                    child.position.set(-25.5, 0, 11.55);
                    exitSignal = child;
                } else if (child.name === 'Signal_2') {
                    cloneSubtreeMaterials(child);
                    entrySignal = child;
                } else if (child.name === 'Track_0_-9.7') {
                    sampleTrack97 = child;
                } else if (child.name === 'Track_0_-13.5') {
                    sampleTrack135 = child;
                }

                staticNodes.push(child);
            }
        }

        const extraTracks: { key: string; object: Object3D; pos: [number, number, number] }[] = [];
        for (const x of EXTRA_TRACK_X) {
            if (sampleTrack97) {
                const t1 = sampleTrack97.clone(true);
                extraTracks.push({ key: `t97:${x}`, object: t1, pos: [x, 0, 9.7] });
            }
            if (sampleTrack135) {
                const t2 = sampleTrack135.clone(true);
                extraTracks.push({ key: `t135:${x}`, object: t2, pos: [x, 0, 13.5] });
            }
        }

        return {
            demoRoot,
            staticNodes,
            extraTracks,
            trainCarriages,
            headlightMaterials,
            exitSignal,
            entrySignal,
        };
    }, [gltf.scene]);

    useEffect(() => {
        applySignalAspect(world.exitSignal, signalAspect);
        applySignalAspect(world.entrySignal, signalAspect === 'green' ? 'amber' : 'red');
    }, [signalAspect, world.entrySignal, world.exitSignal]);

    useEffect(() => {
        for (const mat of world.headlightMaterials) {
            mat.color.set('#fff9e6');
            mat.emissive.set('#fde68a');
            mat.emissiveIntensity = headlightsBright ? 3.4 : 1.5;
        }
    }, [headlightsBright, world.headlightMaterials]);

    useFrame((_, delta) => {
        const group = trainGroupRef.current;
        if (!group) return;

        const targetX = offsetXRef.current;
        const previousX = prevXRef.current ?? targetX;
        const dx = targetX - previousX;
        prevXRef.current = targetX;

        group.position.x = targetX;

        if (!reduced && Math.abs(dx) > 0.0001) {
            for (const unit of world.trainCarriages) {
                const radius = unit.isLoco ? LOCO_WHEEL_RADIUS : CARRIAGE_WHEEL_RADIUS;
                const spin = -dx / radius;
                for (const wheel of unit.wheels) {
                    wheel.rotation.z += spin;
                }
            }

            swayPhaseRef.current += Math.min(delta, 0.05) * 14;
            const speedFactor = Math.min(Math.abs(dx) * 8, 1);
            group.position.y = Math.sin(swayPhaseRef.current) * 0.005 * speedFactor;
        } else {
            group.position.y = 0;
        }
    });

    return (
        <group>
            <primitive object={world.demoRoot} />
            {world.extraTracks.map(({ key, object, pos }) => (
                <primitive key={key} object={object} position={pos} />
            ))}
            <group ref={trainGroupRef}>
                {world.trainCarriages.map((unit) => (
                    <primitive key={unit.object.name} object={unit.object} />
                ))}
            </group>
        </group>
    );
}
