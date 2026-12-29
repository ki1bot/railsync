import { OrbitControls, useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentRef, RefObject } from 'react';
import { Vector3 } from 'three';

import { secondary } from '@/components/RailShell';
import { Block } from './Models';
import { RAILWAY_GLB } from './RailwayModelsGLB';
import SceneCanvas from './SceneCanvas';
import { useReducedMotion } from './SceneFrame';
import { canSelectSeat, seatLayout } from './seat-layout';
import type { Seat } from './seat-layout';

type Props = {
    seats: Seat[];
    selected: string[];
    count: number;
    disabled: boolean;
    onSelect: (seat: Seat) => void;
};

const colors: Record<Seat['status'], string> = {
    AVAILABLE: '#9ab7cc',
    HELD: '#c99746',
    BOOKED: '#586577',
    UNAVAILABLE: '#bcc4cb',
};

const labels: Record<Seat['status'], string> = {
    AVAILABLE: 'Tersedia',
    HELD: 'Ditahan',
    BOOKED: 'Terisi',
    UNAVAILABLE: 'Tidak tersedia',
};

function CarriageInteriorShellGLB({ length }: { length: number }) {
    const gltf = useGLTF(RAILWAY_GLB.carriageInterior);

    const shell = useMemo(() => {
        const clone = gltf.scene.clone(true);
        clone.traverse((child) => {
            if (/^Seat_\d+_[A-D]/.test(child.name)) {
                child.visible = false;
            }
        });
        return clone;
    }, [gltf.scene]);

    const scaleZ = Math.max(0.35, (length + 1.2) / 19.6);
    const scaleX = 5.3 / 2.94;

    return (
        <primitive
            object={shell}
            position={[0, -0.78, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[scaleZ, 0.92, scaleX]}
        />
    );
}

function SeatLabels({
    layout,
    buttons,
}: {
    layout: ReturnType<typeof seatLayout>;
    buttons: RefObject<Map<string, HTMLButtonElement>>;
}) {
    const { camera, size } = useThree();
    const point = useMemo(() => new Vector3(), []);
    useFrame(() => {
        for (const seat of layout.seats) {
            const button = buttons.current.get(seat.label);
            if (!button) continue;
            point.set(seat.position[0], seat.position[1] + 0.98, seat.position[2]).project(camera);
            button.style.transform = `translate(-50%, -50%) translate(${((point.x + 1) * size.width) / 2}px, ${((1 - point.y) * size.height) / 2}px)`;
            button.style.visibility = Math.abs(point.z) <= 1 ? 'visible' : 'hidden';
        }
    });
    return null;
}

function SeatMesh({
    seat,
    active,
    hovered,
    allowed,
    onSelect,
    onHover,
}: {
    seat: ReturnType<typeof seatLayout>['seats'][number];
    active: boolean;
    hovered: boolean;
    allowed: boolean;
    onSelect: () => void;
    onHover: (label: string | null) => void;
}) {
    const baseColor = active ? '#002852' : hovered && allowed ? '#123e72' : colors[seat.status];
    const headrestColor = active ? '#001a38' : hovered && allowed ? '#123e72' : '#dde4eb';
    const emissive = active ? '#002852' : hovered && allowed ? '#86aae5' : '#000000';
    const emissiveIntensity = active ? 0.3 : hovered && allowed ? 0.28 : 0;
    const liftY = active ? 0.08 : hovered && allowed ? 0.03 : 0;

    return (
        <group
            position={[seat.position[0], seat.position[1] + liftY, seat.position[2]]}
            onClick={(event) => {
                event.stopPropagation();
                if (allowed) onSelect();
            }}
            onPointerOver={(event) => {
                event.stopPropagation();
                onHover(seat.label);
            }}
            onPointerOut={(event) => {
                event.stopPropagation();
                onHover(null);
            }}
        >
            <mesh position={[0, 0, 0.04]} scale={[0.74, 0.2, 0.72]}>
                <boxGeometry />
                <meshStandardMaterial
                    color={baseColor}
                    emissive={emissive}
                    emissiveIntensity={emissiveIntensity}
                    roughness={0.62}
                    metalness={0.08}
                />
            </mesh>
            <mesh position={[0, 0.42, -0.28]} rotation={[-0.12, 0, 0]} scale={[0.72, 0.78, 0.16]}>
                <boxGeometry />
                <meshStandardMaterial
                    color={baseColor}
                    emissive={emissive}
                    emissiveIntensity={emissiveIntensity}
                    roughness={0.62}
                    metalness={0.08}
                />
            </mesh>
            <Block position={[0, 0.76, -0.31]} scale={[0.54, 0.18, 0.12]} color={headrestColor} roughness={0.55} />
            {[-0.37, 0.37].map((armX) => (
                <Block
                    key={armX}
                    position={[armX, 0.18, -0.02]}
                    scale={[0.07, 0.08, 0.56]}
                    color="#475569"
                    roughness={0.5}
                    metalness={0.35}
                />
            ))}
            <Block
                position={[0, -0.24, 0]}
                scale={[0.16, 0.34, 0.32]}
                color="#475569"
                roughness={0.6}
                metalness={0.4}
            />
        </group>
    );
}

export default function SeatScene({ seats, selected, count, disabled, onSelect }: Props) {
    const layout = useMemo(() => seatLayout(seats), [seats]);
    const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
    const buttons = useRef(new Map<string, HTMLButtonElement>());
    const reduced = useReducedMotion();
    const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
    const distance = Math.max(12, layout.length * 1.05);

    const hoveredSeat = hoveredLabel ? layout.seats.find((s) => s.label === hoveredLabel) : undefined;

    useEffect(() => {
        if (!hoveredSeat) {
            document.body.style.cursor = '';
            return;
        }
        const allowed = canSelectSeat(hoveredSeat, selected, count, disabled);
        document.body.style.cursor = allowed ? 'pointer' : 'default';
        return () => {
            document.body.style.cursor = '';
        };
    }, [count, disabled, hoveredSeat, selected]);

    return (
        <div className="flex h-full flex-col">
            <div className="relative min-h-0 flex-1">
                <SceneCanvas camera={{ position: [2.2, distance * 1.35, distance * 0.44], fov: 44 }}>
                    <color attach="background" args={['#edf2f6']} />
                    <hemisphereLight args={['#f8fafc', '#94a3b8', 2.2]} />
                    <directionalLight position={[6, 14, 8]} intensity={1.95} color="#fff7eb" />
                    <directionalLight position={[-6, 10, -8]} intensity={0.75} color="#dbeafe" />

                    <CarriageInteriorShellGLB length={layout.length} />

                    {layout.seats.map((seat) => {
                        const active = selected.includes(seat.label);
                        const allowed = canSelectSeat(seat, selected, count, disabled);
                        return (
                            <SeatMesh
                                key={seat.label}
                                seat={seat}
                                active={active}
                                hovered={hoveredLabel === seat.label}
                                allowed={allowed}
                                onSelect={() => onSelect(seat)}
                                onHover={setHoveredLabel}
                            />
                        );
                    })}

                    <SeatLabels layout={layout} buttons={buttons} />
                    <OrbitControls
                        ref={controls}
                        makeDefault
                        enableDamping={!reduced}
                        enablePan
                        minDistance={4}
                        maxDistance={distance * 2.5}
                        maxPolarAngle={Math.PI / 2.2}
                    />
                </SceneCanvas>

                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-label="Nomor kursi 3D">
                    {layout.seats.map((seat) => {
                        const active = selected.includes(seat.label);
                        const isHovered = hoveredLabel === seat.label;
                        return (
                            <button
                                key={seat.label}
                                ref={(button) => {
                                    if (button) buttons.current.set(seat.label, button);
                                    else buttons.current.delete(seat.label);
                                }}
                                type="button"
                                aria-label={`Kursi 3D ${seat.label}: ${active ? 'dipilih' : labels[seat.status]}`}
                                aria-pressed={active}
                                disabled={!canSelectSeat(seat, selected, count, disabled)}
                                onClick={() => onSelect(seat)}
                                onMouseEnter={() => setHoveredLabel(seat.label)}
                                onMouseLeave={() => setHoveredLabel((prev) => (prev === seat.label ? null : prev))}
                                onFocus={() => setHoveredLabel(seat.label)}
                                onBlur={() => setHoveredLabel((prev) => (prev === seat.label ? null : prev))}
                                className={`pointer-events-auto absolute left-0 top-0 min-h-6 min-w-7 rounded border px-1 text-[10px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                                    active
                                        ? 'border-white bg-primary text-primary-foreground'
                                        : isHovered
                                          ? 'border-primary bg-accent text-primary'
                                          : 'border-border bg-card text-foreground'
                                }`}
                            >
                                {seat.label}
                                {active ? ' ✓' : seat.status !== 'AVAILABLE' ? ' ×' : ''}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-3 py-2">
                <p className="text-xs text-muted-foreground" role="status">
                    {hoveredSeat
                        ? `Kursi ${hoveredSeat.label} · ${selected.includes(hoveredSeat.label) ? 'Dipilih' : labels[hoveredSeat.status]}`
                        : 'Arah perjalanan ke bagian depan gerbong · Interior Nusantara Explorer'}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                    <button
                        type="button"
                        className={secondary}
                        onClick={() => {
                            controls.current?.dollyIn(1.25);
                            controls.current?.update();
                        }}
                    >
                        Perbesar
                    </button>
                    <button
                        type="button"
                        className={secondary}
                        onClick={() => {
                            controls.current?.dollyOut(1.25);
                            controls.current?.update();
                        }}
                    >
                        Perkecil
                    </button>
                    <button type="button" className={secondary} onClick={() => controls.current?.reset()}>
                        Reset kamera
                    </button>
                </div>
            </div>
        </div>
    );
}
