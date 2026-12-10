import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * Procedural hero scene: one extruded shield, two orbit rings, a light node
 * field. No textures and no external models, so the payload stays tiny.
 */

/**
 * Keeps the WebGL buffer aligned with the real container size. R3F normally
 * handles this, but a hidden or late-mounted tab can miss the first measure.
 */
function AdaptiveSize() {
  const { gl, camera } = useThree();

  useEffect(() => {
    const parent = gl.domElement.parentElement;
    if (!parent) return;
    const apply = () => {
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      if (!width || !height) return;
      gl.setSize(width, height, true);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      }
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(parent);
    window.addEventListener("resize", apply);
    const timer = window.setTimeout(apply, 350);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", apply);
      window.clearTimeout(timer);
    };
  }, [gl, camera]);

  return null;
}

function shieldGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.46);
  shape.bezierCurveTo(0.64, 1.46, 1.2, 1.12, 1.2, 0.72);
  shape.bezierCurveTo(1.2, -0.06, 0.68, -0.94, 0, -1.5);
  shape.bezierCurveTo(-0.68, -0.94, -1.2, -0.06, -1.2, 0.72);
  shape.bezierCurveTo(-1.2, 1.12, -0.64, 1.46, 0, 1.46);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    curveSegments: 26,
  });
  geometry.center();
  return geometry;
}

function ParticleField() {
  const ref = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const radius = 1.9 + Math.random() * 2.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[index * 3 + 1] = radius * Math.cos(phi) * 0.75;
      positions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) * 0.6;
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, []);

  useFrame((_state, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.035;
  });

  return (
    <points ref={ref} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        color="#67e8f9"
        size={0.028}
        transparent
        opacity={0.75}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

const NODES: [number, number, number][] = [
  [1.95, 0.85, 0.2],
  [-1.85, 0.95, -0.3],
  [2.1, -0.55, -0.15],
  [-2.0, -0.7, 0.25],
  [0.9, 1.85, -0.4],
  [-0.8, -1.9, 0.1],
];

function OrbitingNodes() {
  const group = useRef<THREE.Group>(null);
  useFrame((_state, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.09;
  });
  return (
    <group ref={group}>
      {NODES.map((position, index) => (
        <mesh key={index} position={position}>
          <octahedronGeometry args={[index % 2 === 0 ? 0.055 : 0.04, 0]} />
          <meshBasicMaterial color={index % 3 === 0 ? "#a78bfa" : "#22d3ee"} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function ShieldCore({ still }: { still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const geometry = useMemo(shieldGeometry, []);
  const edgeGeometry = useMemo(() => new THREE.EdgesGeometry(geometry, 24), [geometry]);
  const innerGeometry = useMemo(() => shieldGeometry(), []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const pointer = state.pointer;
    if (!group.current) return;

    const targetY = still ? 0 : Math.sin(time * 0.32) * 0.26 + pointer.x * 0.4;
    const targetX = still ? 0 : -pointer.y * 0.2;
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, targetY, 3, delta);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, targetX, 3, delta);
    group.current.position.y = still ? 0 : Math.sin(time * 0.75) * 0.07;

    if (ringA.current && !still) ringA.current.rotation.z += delta * 0.22;
    if (ringB.current && !still) ringB.current.rotation.z -= delta * 0.16;
    if (pulse.current) {
      const scale = still ? 1 : 1 + Math.sin(time * 1.6) * 0.035;
      pulse.current.scale.setScalar(scale);
    }
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry} castShadow={false}>
        <meshStandardMaterial
          color="#06202f"
          metalness={0.95}
          roughness={0.32}
          emissive="#0b4a5e"
          emissiveIntensity={0.35}
        />
      </mesh>

      <lineSegments geometry={edgeGeometry}>
        <lineBasicMaterial color="#67e8f9" transparent opacity={0.55} />
      </lineSegments>

      <mesh geometry={innerGeometry} scale={0.62} position={[0, 0.02, 0.185]}>
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.07} />
      </mesh>

      <mesh ref={pulse} position={[0, 0.02, 0.36]}>
        <ringGeometry args={[0.34, 0.5, 64]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.42} side={THREE.DoubleSide} />
      </mesh>

      <mesh ref={ringA} rotation={[1.28, 0.32, 0]}>
        <torusGeometry args={[1.85, 0.008, 6, 128]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.5} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={ringB} rotation={[1.5, -0.4, 0.4]}>
        <torusGeometry args={[2.12, 0.006, 6, 128]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.4} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

export default function ShieldScene({ still = false }: { still?: boolean }) {
  return (
    <Canvas
      aria-hidden
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.08, 5.9], fov: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ background: "transparent" }}
      frameloop="always"
    >
      <AdaptiveSize />
      <ambientLight intensity={0.55} />
      <pointLight position={[2.6, 2.4, 3.2]} intensity={38} color="#22d3ee" distance={12} />
      <pointLight position={[-3, -1.6, 2]} intensity={26} color="#8b5cf6" distance={12} />
      <directionalLight position={[0, 1, 4]} intensity={0.7} color="#e0f2fe" />
      <ShieldCore still={still} />
      {!still && <ParticleField />}
      <OrbitingNodes />
    </Canvas>
  );
}
