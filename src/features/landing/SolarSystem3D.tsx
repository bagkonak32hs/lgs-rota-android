import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { CELESTIAL_BODIES, CelestialBody, createPlanetTextureSet } from './planetData';

function createRadialRingGeometry(innerR: number, outerR: number, segments = 96): THREE.RingGeometry {
  const geom = new THREE.RingGeometry(innerR, outerR, segments);
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const radius = v3.length();
    const u = (radius - innerR) / (outerR - innerR);
    uv.setXY(i, u, 0.5);
  }
  return geom;
}

interface PlanetMeshProps {
  body: CelestialBody;
  index: number;
  activeIndex: number;
}

function PlanetMesh({ body, index, activeIndex }: PlanetMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const moonRef = useRef<THREE.Mesh>(null);
  const { size, viewport } = useThree();

  const textures = useMemo(() => createPlanetTextureSet(body.id), [body.id]);
  const ringGeom = useMemo(
    () => (body.hasRings ? createRadialRingGeometry(body.radius * 1.32, body.radius * 2.28) : null),
    [body.hasRings, body.radius]
  );

  useEffect(() => {
    return () => {
      textures.map.dispose();
      textures.bumpMap.dispose();
      textures.cloudsMap?.dispose();
      textures.ringMap?.dispose();
      ringGeom?.dispose();
    };
  }, [textures, ringGeom]);

  const isMobile = size.width < 640;
  const isTablet = size.width >= 640 && size.width < 1024;

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (meshRef.current) {
      meshRef.current.rotation.y += body.rotationSpeed * delta;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += body.rotationSpeed * 1.28 * delta;
    }
    if (moonRef.current && body.hasMoon) {
      const mAngle = t * 1.05;
      moonRef.current.position.set(
        Math.cos(mAngle) * 1.24,
        Math.sin(mAngle) * 0.18,
        Math.sin(mAngle) * 1.24
      );
    }

    if (!groupRef.current) return;
    const isActive = index === activeIndex;

    // Background orbital path
    const angle = index * 0.95 + t * body.orbitSpeed;
    const orbitSpread = isMobile ? 0.48 : 0.78;
    const orbitX = body.orbitRadius === 0 ? -3.4 : Math.cos(angle) * body.orbitRadius * orbitSpread - 1.2;
    const orbitY = body.orbitRadius === 0 ? 1.4 : Math.sin(angle * 0.7) * 1.3 + 0.4;
    const orbitZ = body.orbitRadius === 0 ? -7.2 : -8.2 - index * 0.65;

    // Responsive showcase placement (unobstructed on mobile, tablet, desktop)
    const showcaseX = isMobile ? 0.55 : isTablet ? viewport.width * 0.24 : Math.min(3.35, viewport.width * 0.27);
    const showcaseY = isMobile ? 1.35 : -0.22;
    const showcaseZ = isMobile ? 2.1 : 3.4;

    const targetPos = isActive
      ? new THREE.Vector3(showcaseX, showcaseY, showcaseZ)
      : new THREE.Vector3(orbitX, orbitY, orbitZ);

    const activeScale = isMobile
      ? Math.min(1.18, 0.92 / Math.max(0.65, body.radius))
      : isTablet
        ? Math.min(1.42, 1.15 / Math.max(0.65, body.radius))
        : Math.min(1.68, 1.35 / Math.max(0.65, body.radius));
    const targetScale = isActive ? activeScale : 0.58;

    const lerpSpeed = Math.min(1, delta * 3.8);
    groupRef.current.position.lerp(targetPos, lerpSpeed);
    const nextScale = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, lerpSpeed);
    groupRef.current.scale.setScalar(nextScale);
  });

  return (
    <group ref={groupRef} scale={0.58}>
      <group rotation={[body.tilt * 0.35, 0, body.tilt]}>
        {/* Main planet sphere */}
        <mesh ref={meshRef}>
          <sphereGeometry args={[body.radius, 64, 64]} />
          {body.isSun ? (
            <meshBasicMaterial map={textures.map} />
          ) : (
            <meshStandardMaterial
              map={textures.map}
              bumpMap={textures.bumpMap}
              bumpScale={0.045}
              roughness={body.id === 'earth' ? 0.58 : 0.82}
              metalness={0.08}
            />
          )}
        </mesh>

        {/* Earth rotating cloud layer */}
        {textures.cloudsMap && (
          <mesh ref={cloudsRef} scale={1.016}>
            <sphereGeometry args={[body.radius, 48, 48]} />
            <meshStandardMaterial
              map={textures.cloudsMap}
              transparent
              opacity={0.85}
              depthWrite={false}
              roughness={0.9}
            />
          </mesh>
        )}

        {/* Textured Saturn / Uranus 3D Rings */}
        {ringGeom && textures.ringMap && (
          <mesh geometry={ringGeom} rotation={[Math.PI / 2.25, 0, 0]}>
            <meshStandardMaterial
              map={textures.ringMap}
              side={THREE.DoubleSide}
              transparent
              depthWrite={false}
              roughness={0.65}
            />
          </mesh>
        )}

        {/* Earth's Moon */}
        {body.hasMoon && (
          <mesh ref={moonRef}>
            <sphereGeometry args={[0.17, 32, 32]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.92} />
          </mesh>
        )}
      </group>
    </group>
  );
}

interface SolarSystem3DProps {
  activeIndex: number;
}

export function SolarSystem3D({ activeIndex }: SolarSystem3DProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 opacity-90">
      <Canvas
        camera={{ position: [0, 0.35, 8.6], fov: 44 }}
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={0.28} />
        <directionalLight position={[-7, 4.5, 6.5]} intensity={2.7} color="#fff7ed" />
        <directionalLight position={[6, -3, -5]} intensity={0.55} color="#38bdf8" />
        <pointLight position={[-3.4, 1.4, -4.5]} intensity={3.2} color="#fbbf24" distance={38} />
        <Stars radius={70} depth={50} count={1600} factor={3.4} saturation={0.45} fade speed={0.75} />

        {CELESTIAL_BODIES.map((body, idx) => (
          <PlanetMesh
            key={body.id}
            body={body}
            index={idx}
            activeIndex={activeIndex}
          />
        ))}
      </Canvas>
    </div>
  );
}
