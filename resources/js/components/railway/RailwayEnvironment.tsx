import { Environment, Lightformer, useTexture } from '@react-three/drei';
import { useEffect } from 'react';
import { BackSide, ClampToEdgeWrapping, MirroredRepeatWrapping, SRGBColorSpace } from 'three';

export const SKY_TEXTURE_URL = '/images/railway/sky.webp';
export const LANDSCAPE_TEXTURE_URL = '/images/railway/landscape.webp';

export default function RailwayEnvironment() {
    const [skyTexture, landscapeTexture] = useTexture([SKY_TEXTURE_URL, LANDSCAPE_TEXTURE_URL]);

    useEffect(() => {
        skyTexture.colorSpace = SRGBColorSpace;
        skyTexture.wrapS = MirroredRepeatWrapping;
        skyTexture.wrapT = ClampToEdgeWrapping;
        skyTexture.repeat.set(2, 1);
        skyTexture.needsUpdate = true;

        landscapeTexture.colorSpace = SRGBColorSpace;
        landscapeTexture.wrapS = MirroredRepeatWrapping;
        landscapeTexture.wrapT = ClampToEdgeWrapping;
        landscapeTexture.repeat.set(3, 1);
        landscapeTexture.needsUpdate = true;
    }, [skyTexture, landscapeTexture]);

    return (
        <group>
            <color attach="background" args={['#c8dce9']} />
            <fog attach="fog" args={['#dde6ec', 84, 215]} />

            {/* Local procedural IBL for realistic metallic rails, brass trim, enamel & glass reflections */}
            <Environment resolution={256} frames={1}>
                <Lightformer
                    form="ring"
                    intensity={1.85}
                    color="#fff2d6"
                    scale={20}
                    position={[-34, 24, 26]}
                    target={[0, 2, 6]}
                />
                <Lightformer
                    form="rect"
                    intensity={1.2}
                    color="#cce2f8"
                    scale={[56, 22, 1]}
                    position={[0, 26, -16]}
                    rotation={[Math.PI / 2, 0, 0]}
                />
                <Lightformer
                    form="rect"
                    intensity={0.7}
                    color="#ffe8c2"
                    scale={[40, 12, 1]}
                    position={[-18, 6, 24]}
                    target={[0, 2, 8]}
                />
                <Lightformer
                    form="rect"
                    intensity={0.5}
                    color="#5f7448"
                    scale={[70, 70, 1]}
                    position={[0, -8, 0]}
                    rotation={[-Math.PI / 2, 0, 0]}
                />
            </Environment>

            {/* Golden-hour tropical sunlight casting crisp diagonal canopy & bogie shadows */}
            <hemisphereLight args={['#f3f8ff', '#586946', 0.85]} />
            <directionalLight
                position={[-34, 23, 28]}
                intensity={3.15}
                color="#ffebc6"
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
                shadow-camera-near={4}
                shadow-camera-far={145}
                shadow-camera-left={-52}
                shadow-camera-right={56}
                shadow-camera-top={28}
                shadow-camera-bottom={-18}
                shadow-bias={-0.0003}
                shadow-normalBias={0.03}
            />
            {/* Cool sky rim light + warm platform canopy bounce */}
            <directionalLight position={[32, 15, -24]} intensity={0.75} color="#b8d6f4" />
            <pointLight position={[-16, 3.3, 5.6]} intensity={4.5} distance={18} decay={2} color="#ffe4b5" />
            <pointLight position={[4, 3.3, 5.6]} intensity={4.5} distance={18} decay={2} color="#ffe4b5" />

            {/* Seamless tropical Java sky dome */}
            <mesh position={[0, 10, 0]} rotation={[0, -0.5, 0]} scale={[-1, 1, 1]}>
                <sphereGeometry args={[185, 36, 20]} />
                <meshBasicMaterial map={skyTexture} side={BackSide} fog={false} depthWrite={false} />
            </mesh>

            {/* Panoramic West Java rice terraces & misty mountains */}
            <mesh position={[0, 12.6, 0]} rotation={[0, Math.PI * 0.16, 0]}>
                <cylinderGeometry args={[108, 108, 34, 56, 1, true]} />
                <meshBasicMaterial
                    map={landscapeTexture}
                    side={BackSide}
                    transparent
                    alphaTest={0.04}
                    fog
                    depthWrite={false}
                />
            </mesh>
        </group>
    );
}
