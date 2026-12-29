import { Instance, Instances, OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentRef, RefObject } from 'react';
import { Vector3 } from 'three';

import { secondary } from '@/components/RailShell';
import { Block } from './Models';
import { useReducedMotion } from './SceneFrame';
import SceneCanvas from './SceneCanvas';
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
            point.set(seat.position[0], seat.position[1] + 0.96, seat.position[2]).project(camera);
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
    const emissiveIntensity = active ? 0.25 : hovered && allowed ? 0.28 : 0;

    return (
        <group
            position={seat.position}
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
    const windowCount = Math.max(2, Math.floor(layout.length / 2.2));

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
                    <directionalLight position={[6, 14, 8]} intensity={1.9} color="#fff7eb" />
                    <directionalLight position={[-6, 10, -8]} intensity={0.7} color="#dbeafe" />

                    <Block position={[0, 0.1, 0]} scale={[5.4, 0.2, layout.length]} color="#d5dde4" roughness={0.85} />
                    <Block
                        position={[0, 0.21, 0]}
                        scale={[0.72, 0.02, layout.length - 0.3]}
                        color="#64748b"
                        roughness={0.9}
                    />
                    <Block
                        position={[0, 0.215, 0]}
                        scale={[0.56, 0.02, layout.length - 0.4]}
                        color="#8fa3b3"
                        roughness={0.88}
                    />

                    <Block
                        position={[0, 0.95, -layout.length / 2 + 0.08]}
                        scale={[5.2, 1.5, 0.16]}
                        color="#cbd5e1"
                        roughness={0.75}
                    />
                    <Block
                        position={[0, 1.52, -layout.length / 2 + 0.18]}
                        scale={[2.1, 0.22, 0.06]}
                        color="#002852"
                        roughness={0.5}
                    />

                    {[-2.62, 2.62].map((wallX) => (
                        <group key={wallX} position={[wallX, 0, 0]}>
                            <Block
                                position={[0, 0.72, 0]}
                                scale={[0.14, 1.24, layout.length]}
                                color="#c4d0da"
                                roughness={0.72}
                            />
                            <Block
                                position={[wallX > 0 ? -0.22 : 0.22, 1.38, 0]}
                                scale={[0.42, 0.05, layout.length - 0.6]}
                                color="#94a3b8"
                                roughness={0.45}
                                metalness={0.35}
                            />
                            <mesh position={[wallX > 0 ? -0.1 : 0.1, 1.32, 0]}>
                                <boxGeometry args={[0.04, 0.03, layout.length - 0.8]} />
                                <meshStandardMaterial color="#fffbeb" emissive="#fef3c7" emissiveIntensity={0.8} />
                            </mesh>
                        </group>
                    ))}

                    <Instances limit={windowCount * 2}>
                        <boxGeometry args={[0.04, 0.56, 1.45]} />
                        <meshStandardMaterial color="#c4dceb" roughness={0.18} metalness={0.45} />
                        {Array.from({ length: windowCount }, (_, i) => {
                            const z = (i - (windowCount - 1) / 2) * 2.1;
                            return [-2.53, 2.53].map((x) => <Instance key={`${i}:${x}`} position={[x, 0.95, z]} />);
                        })}
                    </Instances>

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
                        : 'Arah perjalanan ke bagian depan gerbong'}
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
