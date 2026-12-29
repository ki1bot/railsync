import { Instance, Instances } from '@react-three/drei';

export function Block({
    position,
    scale,
    color,
    roughness = 0.7,
    metalness = 0.15,
    rotation,
}: {
    position: [number, number, number];
    scale: [number, number, number];
    color: string;
    roughness?: number;
    metalness?: number;
    rotation?: [number, number, number];
}) {
    return (
        <mesh position={position} scale={scale} rotation={rotation}>
            <boxGeometry />
            <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
        </mesh>
    );
}

function TrainCarriage({
    x,
    cab = 'none',
    headlightsBright = false,
}: {
    x: number;
    cab?: 'front' | 'rear' | 'none';
    headlightsBright?: boolean;
}) {
    const isFront = cab === 'front';
    const isRear = cab === 'rear';
    const dir = isFront ? 1 : -1;

    return (
        <group position={[x, 0, 0]}>
            <Block
                position={[0, 1.32, 0]}
                scale={[6.1, 1.56, 1.72]}
                color="#edf1f5"
                roughness={0.42}
                metalness={0.22}
            />
            <Block position={[0, 2.16, 0]} scale={[6.06, 0.2, 1.62]} color="#17344f" roughness={0.5} metalness={0.25} />
            <Block position={[0, 2.29, 0]} scale={[4.4, 0.14, 1.12]} color="#cbd5e1" roughness={0.6} metalness={0.2} />
            <Block position={[0, 0.94, 0]} scale={[6.13, 0.22, 1.75]} color="#174b79" roughness={0.4} metalness={0.2} />
            <Block
                position={[0, 0.79, 0]}
                scale={[6.14, 0.06, 1.76]}
                color="#e28c31"
                roughness={0.45}
                metalness={0.15}
            />
            <Block
                position={[0, 0.52, 0]}
                scale={[5.76, 0.34, 1.46]}
                color="#253447"
                roughness={0.8}
                metalness={0.25}
            />

            {[-1.95, 1.95].map((bogieX) => (
                <group key={bogieX} position={[bogieX, 0.38, 0]}>
                    <Block
                        position={[0, 0.04, 0]}
                        scale={[1.45, 0.22, 1.56]}
                        color="#1e293b"
                        roughness={0.85}
                        metalness={0.35}
                    />
                    {[-0.45, 0.45].flatMap((axle) =>
                        [-0.72, 0.72].map((z) => (
                            <mesh key={`${axle}:${z}`} position={[axle, -0.05, z]} rotation={[Math.PI / 2, 0, 0]}>
                                <cylinderGeometry args={[0.28, 0.28, 0.14, 14]} />
                                <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.65} />
                            </mesh>
                        )),
                    )}
                </group>
            ))}

            {[-2.35, 2.35].flatMap((doorX) =>
                [-0.865, 0.865].map((z) => (
                    <group key={`door:${doorX}:${z}`} position={[doorX, 1.24, z]}>
                        <Block
                            position={[0, 0, 0]}
                            scale={[0.68, 1.28, 0.025]}
                            color="#d8e1ea"
                            roughness={0.45}
                            metalness={0.25}
                        />
                        <Block
                            position={[0, 0.24, z > 0 ? 0.015 : -0.015]}
                            scale={[0.42, 0.56, 0.015]}
                            color="#1d384a"
                            roughness={0.18}
                            metalness={0.55}
                        />
                    </group>
                )),
            )}

            <Instances limit={10}>
                <boxGeometry args={[0.78, 0.6, 0.025]} />
                <meshStandardMaterial color="#1d384a" metalness={0.55} roughness={0.16} />
                {[-1.4, -0.7, 0, 0.7, 1.4].flatMap((winX) =>
                    [-0.87, 0.87].map((z) => <Instance key={`${winX}:${z}`} position={[winX, 1.58, z]} />),
                )}
            </Instances>

            {cab === 'none' && (
                <group position={[0, 2.38, 0]}>
                    <Block
                        position={[0, 0.06, 0]}
                        scale={[0.9, 0.1, 0.8]}
                        color="#334155"
                        roughness={0.6}
                        metalness={0.4}
                    />
                    <Block
                        position={[-0.25, 0.38, 0]}
                        scale={[0.06, 0.72, 0.06]}
                        rotation={[0, 0, -0.55]}
                        color="#475569"
                        roughness={0.4}
                        metalness={0.7}
                    />
                    <Block
                        position={[0.18, 0.68, 0]}
                        scale={[0.05, 0.62, 0.05]}
                        rotation={[0, 0, 0.65]}
                        color="#475569"
                        roughness={0.4}
                        metalness={0.7}
                    />
                    <Block
                        position={[0.42, 0.94, 0]}
                        scale={[0.12, 0.04, 1.15]}
                        color="#94a3b8"
                        roughness={0.35}
                        metalness={0.8}
                    />
                </group>
            )}

            {(isFront || isRear) && (
                <group position={[dir * 3.05, 0, 0]}>
                    <Block
                        position={[dir * 0.42, 1.12, 0]}
                        scale={[0.95, 1.18, 1.66]}
                        color="#edf1f5"
                        roughness={0.4}
                        metalness={0.22}
                    />
                    <Block
                        position={[dir * 0.44, 0.94, 0]}
                        scale={[0.98, 0.22, 1.69]}
                        color="#174b79"
                        roughness={0.4}
                        metalness={0.2}
                    />
                    <Block
                        position={[dir * 0.45, 0.79, 0]}
                        scale={[1.0, 0.06, 1.7]}
                        color="#e28c31"
                        roughness={0.45}
                        metalness={0.15}
                    />
                    <Block
                        position={[dir * 0.82, 0.56, 0]}
                        scale={[0.55, 0.36, 1.54]}
                        color="#1e293b"
                        roughness={0.75}
                        metalness={0.3}
                    />
                    <Block
                        position={[dir * 0.48, 1.78, 0]}
                        scale={[0.92, 0.62, 1.48]}
                        rotation={[0, 0, dir * -0.42]}
                        color="#162d3d"
                        roughness={0.14}
                        metalness={0.65}
                    />
                    <mesh position={[dir * 0.92, 0.92, 0]}>
                        <boxGeometry args={[0.08, 0.14, 1.24]} />
                        <meshStandardMaterial
                            color={isFront ? '#fff6dc' : '#dc2626'}
                            emissive={isFront ? '#fde68a' : '#b91c1c'}
                            emissiveIntensity={isFront ? (headlightsBright ? 2.4 : 1.15) : 0.8}
                            roughness={0.2}
                        />
                    </mesh>
                </group>
            )}
        </group>
    );
}

export function Train({ headlightsBright = false }: { headlightsBright?: boolean }) {
    return (
        <group>
            <TrainCarriage x={-6.45} cab="rear" />
            <TrainCarriage x={0} cab="none" />
            <TrainCarriage x={6.45} cab="front" headlightsBright={headlightsBright} />
            {[-3.22, 3.22].map((gapX) => (
                <Block
                    key={gapX}
                    position={[gapX, 1.28, 0]}
                    scale={[0.42, 1.48, 1.44]}
                    color="#1e293b"
                    roughness={0.88}
                    metalness={0.1}
                />
            ))}
        </group>
    );
}

export function Station() {
    return (
        <group>
            <Block position={[0, -0.22, 0]} scale={[86, 0.28, 36]} color="#d4dcd9" roughness={0.95} metalness={0.02} />
            <Block position={[0, -0.04, 0]} scale={[80, 0.14, 3.2]} color="#7a8488" roughness={0.95} metalness={0.05} />
            <Block position={[0, -0.02, 0]} scale={[80, 0.08, 2.5]} color="#687277" roughness={0.95} metalness={0.05} />

            <Instances limit={82}>
                <boxGeometry args={[0.22, 0.1, 2.35]} />
                <meshStandardMaterial color="#525f68" roughness={0.9} metalness={0.05} />
                {Array.from({ length: 82 }, (_, i) => (
                    <Instance key={i} position={[i * 0.9 - 36.5, 0.04, 0]} />
                ))}
            </Instances>

            {[-0.68, 0.68].map((z) => (
                <Block
                    key={z}
                    position={[0, 0.12, z]}
                    scale={[80, 0.11, 0.08]}
                    color="#b4c0cb"
                    roughness={0.28}
                    metalness={0.72}
                />
            ))}

            <Block
                position={[0, 0.16, -4.3]}
                scale={[34, 0.72, 4.8]}
                color="#b8c4cd"
                roughness={0.85}
                metalness={0.05}
            />
            <Block
                position={[0, 0.53, -2.06]}
                scale={[34, 0.035, 0.2]}
                color="#e2ac53"
                roughness={0.65}
                metalness={0.05}
            />
            <Block
                position={[0, 0.53, -2.35]}
                scale={[34, 0.02, 0.06]}
                color="#94a3b8"
                roughness={0.8}
                metalness={0.05}
            />

            <Block
                position={[-2.5, 2.1, -7.2]}
                scale={[19, 3.3, 2.4]}
                color="#eceae2"
                roughness={0.8}
                metalness={0.05}
            />
            <Block
                position={[-2.5, 3.85, -7.2]}
                scale={[20.2, 0.28, 3.1]}
                color="#17344f"
                roughness={0.55}
                metalness={0.2}
            />
            <Block
                position={[-2.5, 3.55, -5.96]}
                scale={[8.6, 0.36, 0.08]}
                color="#174b79"
                roughness={0.5}
                metalness={0.2}
            />

            <Instances limit={8}>
                <boxGeometry args={[1.5, 1.85, 0.06]} />
                <meshStandardMaterial color="#2b485b" roughness={0.22} metalness={0.48} />
                {Array.from({ length: 8 }, (_, i) => (
                    <Instance key={i} position={[i * 2.15 - 10.0, 1.85, -5.98]} />
                ))}
            </Instances>

            <Block
                position={[0, 4.18, -3.55]}
                scale={[32, 0.16, 4.6]}
                color="#3a5160"
                roughness={0.5}
                metalness={0.35}
            />
            <Block
                position={[0, 4.06, -1.32]}
                scale={[32, 0.22, 0.12]}
                color="#17344f"
                roughness={0.5}
                metalness={0.25}
            />
            <mesh position={[0, 4.05, -2.6]}>
                <boxGeometry args={[28, 0.05, 0.18]} />
                <meshStandardMaterial color="#fff9eb" emissive="#fef3c7" emissiveIntensity={1.1} roughness={0.3} />
            </mesh>

            {[-13, -6.5, 0, 6.5, 13].map((x) => (
                <group key={x} position={[x, 0, -4.3]}>
                    <Block
                        position={[0, 2.3, 0]}
                        scale={[0.18, 3.6, 0.18]}
                        color="#17344f"
                        roughness={0.45}
                        metalness={0.45}
                    />
                    <Block
                        position={[0, 3.95, 0.8]}
                        scale={[0.14, 0.16, 4.2]}
                        color="#263c4d"
                        roughness={0.5}
                        metalness={0.45}
                    />
                </group>
            ))}

            {[-8.5, -1.5, 5.5, 10.5].map((benchX) => (
                <group key={benchX} position={[benchX, 0.52, -4.9]}>
                    <Block
                        position={[0, 0.28, 0]}
                        scale={[1.6, 0.08, 0.45]}
                        color="#8d6e53"
                        roughness={0.75}
                        metalness={0.05}
                    />
                    <Block
                        position={[0, 0.54, -0.18]}
                        scale={[1.6, 0.32, 0.07]}
                        color="#8d6e53"
                        roughness={0.75}
                        metalness={0.05}
                    />
                    <Block
                        position={[-0.62, 0.14, 0]}
                        scale={[0.08, 0.28, 0.36]}
                        color="#334155"
                        roughness={0.5}
                        metalness={0.5}
                    />
                    <Block
                        position={[0.62, 0.14, 0]}
                        scale={[0.08, 0.28, 0.36]}
                        color="#334155"
                        roughness={0.5}
                        metalness={0.5}
                    />
                </group>
            ))}

            {[-24, -12, 0, 12, 24].map((mastX) => (
                <group key={mastX} position={[mastX, 0, 2.3]}>
                    <Block
                        position={[0, 2.5, 0]}
                        scale={[0.16, 5.2, 0.16]}
                        color="#475569"
                        roughness={0.5}
                        metalness={0.55}
                    />
                    <Block
                        position={[0, 4.65, -1.15]}
                        scale={[0.08, 0.08, 2.35]}
                        color="#64748b"
                        roughness={0.45}
                        metalness={0.6}
                    />
                </group>
            ))}
            <Block position={[0, 4.58, 0]} scale={[76, 0.03, 0.03]} color="#334155" roughness={0.4} metalness={0.7} />

            {[-21, -17, 19, 24, 29].map((x, idx) => (
                <group key={x} position={[x, 0, -7.8 - (idx % 2) * 1.4]}>
                    <Block
                        position={[0, 1.15, 0]}
                        scale={[0.24, 2.3, 0.24]}
                        color="#6b5e4e"
                        roughness={0.9}
                        metalness={0.02}
                    />
                    <mesh position={[0, 3.05, 0]}>
                        <icosahedronGeometry args={[1.45, 1]} />
                        <meshStandardMaterial color={idx % 2 === 0 ? '#5c7c69' : '#6c8b77'} roughness={0.88} />
                    </mesh>
                    <mesh position={[0.45, 2.5, 0.35]}>
                        <icosahedronGeometry args={[0.9, 1]} />
                        <meshStandardMaterial color="#52705e" roughness={0.9} />
                    </mesh>
                </group>
            ))}
        </group>
    );
}
