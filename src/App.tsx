import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  createDriveState,
  formatGear,
  STANDARD_COUPE,
  stepDrive,
  type DriveInput,
  type DriveState
} from "./game/drive";
import { isWorldPositionWalkable, resolveWorldCollision } from "./game/world";
import { canEnterVehicle, createPlayerState, getSafeVehicleExitPosition, isNearVehicle, stepPlayer, type PlayerState } from "./game/player";
import { completeMission, loadGameSave, saveActiveLocation, saveWorldSnapshot, writeGameSave, type SavedLocation, type SaveMode } from "./game/save";
import { createTrafficFleet, getTrafficSignalPhase, resolveTrafficVehicleContact, stepTraffic, type TrafficActor, type TrafficVehicle } from "./game/traffic";
import { createGraphicsPreset, loadGraphicsSettings, saveGraphicsSettings, type GraphicsSettings } from "./game/graphics";
import { getActiveMission, getMissionById, getMissionIndex, getMissionProgress, isMissionReached, MISSIONS, type MissionDefinition } from "./game/missions";
import { headingToMapDegrees, projectWorldPoint } from "./game/minimap";

type InputKey = "throttle" | "brake" | "reverse" | "steerLeft" | "steerRight" | "handbrake" | "sprint";
type GameMode = "driving" | "onFoot";
type InputMap = Record<InputKey, boolean>;

const emptyInput = (): InputMap => ({
  throttle: false,
  brake: false,
  reverse: false,
  steerLeft: false,
  steerRight: false,
  handbrake: false,
  sprint: false
});

function Building({ x, z, width, depth, height, color, seed }: {
  x: number; z: number; width: number; depth: number; height: number; color: string; seed: number;
}) {
  const windows = useMemo(() => {
    const result: { x: number; y: number; z: number; w: number; h: number; rotationY: number }[] = [];
    const columns = Math.max(2, Math.floor(width / 1.8));
    const sideColumns = Math.max(2, Math.floor(depth / 1.8));
    const rows = Math.max(2, Math.floor((height - 2.2) / 2.35));
    for (let row = 0; row < rows; row++) {
      const y = 1.55 + row * 2.15;
      for (let col = 0; col < columns; col++) {
        const offset = -width / 2 + (col + 0.5) * width / columns;
        const size = Math.min(0.94, width / columns * 0.54);
        result.push(
          { x: offset, y, z: depth / 2 + 0.026, w: size, h: 1.12, rotationY: 0 },
          { x: offset, y, z: -depth / 2 - 0.026, w: size, h: 1.12, rotationY: Math.PI }
        );
      }
      for (let col = 0; col < sideColumns; col++) {
        const offset = -depth / 2 + (col + 0.5) * depth / sideColumns;
        const size = Math.min(0.92, depth / sideColumns * 0.52);
        result.push(
          { x: width / 2 + 0.026, y, z: offset, w: size, h: 1.12, rotationY: Math.PI / 2 },
          { x: -width / 2 - 0.026, y, z: offset, w: size, h: 1.12, rotationY: -Math.PI / 2 }
        );
      }
    }
    return result;
  }, [width, depth, height]);
  const windowMesh = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const mesh = windowMesh.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    windows.forEach((window, index) => {
      transform.position.set(window.x, window.y, window.z);
      transform.rotation.set(0, window.rotationY, 0);
      transform.scale.set(window.w, window.h, 1);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [windows]);

  const trimColor = seed % 2 === 0 ? "#e0d0b8" : "#687981";
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} roughness={0.86} />
      </mesh>
      <mesh position={[0, height + 0.12, 0]} castShadow>
        <boxGeometry args={[width + 0.42, 0.24, depth + 0.42]} />
        <meshStandardMaterial color="#353b42" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.42, depth / 2 + 0.035]}>
        <boxGeometry args={[width + 0.12, 0.22, 0.08]} />
        <meshStandardMaterial color={trimColor} roughness={0.92} />
      </mesh>
      <instancedMesh ref={windowMesh} args={[undefined, undefined, windows.length]}>
        <boxGeometry args={[1, 1, 0.035]} />
        <meshStandardMaterial
          color={seed % 3 === 0 ? "#a8c6d3" : "#7899a8"}
          metalness={0.22}
          roughness={0.28}
          emissive="#253d49"
          emissiveIntensity={0.12}
        />
      </instancedMesh>
      <mesh position={[0, 1.1, depth / 2 + 0.07]} castShadow>
        <boxGeometry args={[Math.min(1.5, width * 0.22), 2.05, 0.075]} />
        <meshStandardMaterial color="#303a40" roughness={0.45} />
      </mesh>
      <mesh position={[0, height * 0.42, -depth / 2 - 0.035]}>
        <boxGeometry args={[width * 0.72, Math.max(1, height * 0.55), 0.04]} />
        <meshStandardMaterial color="#82949a" roughness={0.7} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (width / 2 - 0.14), height / 2, depth / 2 + 0.045]}>
          <boxGeometry args={[0.18, height - 0.6, 0.075]} />
          <meshStandardMaterial color={trimColor} roughness={0.9} />
        </mesh>
      ))}
      <group position={[0, height + 0.32, 0]}>
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[width * 0.34, 0.44, depth * 0.28]} />
          <meshStandardMaterial color="#68757a" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.48, 0]}>
          <boxGeometry args={[width * 0.22, 0.08, depth * 0.2]} />
          <meshStandardMaterial color="#8d999b" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

function Tree({ x, z, scale = 1 }: { x: number; z: number; scale?: number }) {
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh position={[0, 1.24, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.34, 2.48, 8]} />
        <meshStandardMaterial color="#65503b" roughness={1} />
      </mesh>
      <mesh position={[0.03, 2.05, 0.04]} rotation={[0, 0, -0.48]} castShadow>
        <cylinderGeometry args={[0.09, 0.15, 1.48, 7]} />
        <meshStandardMaterial color="#70553b" roughness={1} />
      </mesh>
      <mesh position={[-0.06, 2.16, -0.08]} rotation={[0.32, 0, 0.5]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 1.35, 7]} />
        <meshStandardMaterial color="#70553b" roughness={1} />
      </mesh>
      <mesh position={[0, 3.05, 0]} castShadow>
        <icosahedronGeometry args={[1.35, 1]} />
        <meshStandardMaterial color="#356c4b" roughness={0.94} />
      </mesh>
      <mesh position={[0.62, 2.85, 0.16]} castShadow>
        <icosahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial color="#477f54" roughness={0.94} />
      </mesh>
      <mesh position={[-0.62, 2.91, -0.18]} castShadow>
        <icosahedronGeometry args={[0.96, 1]} />
        <meshStandardMaterial color="#2e6244" roughness={0.94} />
      </mesh>
      <mesh position={[0.12, 3.72, -0.22]} castShadow>
        <icosahedronGeometry args={[0.78, 1]} />
        <meshStandardMaterial color="#4b8659" roughness={0.94} />
      </mesh>
      <mesh position={[-0.18, 2.66, 0.72]} castShadow>
        <icosahedronGeometry args={[0.72, 1]} />
        <meshStandardMaterial color="#3a754d" roughness={0.94} />
      </mesh>
    </group>
  );
}

function MissionMarker({ target }: { target: { x: number; z: number } }) {
  const marker = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!marker.current) return;
    marker.current.position.y = 0.15 + Math.sin(clock.elapsedTime * 2.2) * 0.16;
    marker.current.rotation.y = clock.elapsedTime * 0.55;
  });
  return (
    <group ref={marker} position={[target.x, 0.15, target.z]}>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.5, 3.1, 32]} />
        <meshBasicMaterial color="#f2c87b" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.35, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 2.5, 8]} />
        <meshStandardMaterial color="#e8c77a" emissive="#e8a93b" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0, 2.75, 0]}>
        <octahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial color="#ffe0a0" emissive="#e8b65b" emissiveIntensity={0.9} />
      </mesh>
      <pointLight position={[0, 2.8, 0]} color="#f4cc82" intensity={0.85} distance={8} />
    </group>
  );
}

function CityWorld({ missionTarget }: { missionTarget: MissionDefinition | null }) {
  const buildings = useMemo(() => {
    const rows = [-42, -27, -12, 10, 26, 42];
    const palette = ["#c8b7a0", "#aeb9bd", "#d5c5ad", "#8f9da2", "#c0a58d", "#9eabb1"];
    return rows.flatMap((z, row) => [-24, -13, 13, 24].map((x, col) => ({
      x, z: z + (col % 2 ? 3 : 0),
      width: 8 + ((row + col) % 3) * 1.8,
      depth: 8 + ((row * 2 + col) % 3) * 1.2,
      height: 9 + ((row * 7 + col * 11) % 5) * 3.4,
      color: palette[(row + col) % palette.length],
      seed: row * 7 + col
    })));
  }, []);

  const trees = useMemo(() => {
    const result: { x: number; z: number; scale: number }[] = [];
    for (let i = 0; i < 18; i++) {
      result.push({ x: -44 + (i % 6) * 3.5, z: -48 + Math.floor(i / 6) * 7, scale: 0.85 + (i % 4) * 0.12 });
    }
    for (let i = 0; i < 15; i++) {
      result.push({ x: 18 + (i % 5) * 4, z: 55 + Math.floor(i / 5) * 5, scale: 0.9 + (i % 3) * 0.16 });
    }
    return result;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]} receiveShadow>
        <planeGeometry args={[240, 260]} />
        <meshStandardMaterial color="#68786c" roughness={1} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[14, 230]} />
        <meshStandardMaterial color="#343b40" roughness={0.96} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-18, 0.006, 0]} receiveShadow>
        <planeGeometry args={[2.2, 230]} />
        <meshStandardMaterial color="#a9a79a" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[18, 0.006, 0]} receiveShadow>
        <planeGeometry args={[2.2, 230]} />
        <meshStandardMaterial color="#a9a79a" roughness={1} />
      </mesh>

      {[-52, 0, 52].map((z) => (
        <group key={z} position={[0, 0.012, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[240, 12]} />
            <meshStandardMaterial color="#343b40" roughness={0.96} />
          </mesh>
          {Array.from({ length: 13 }, (_, i) => (
            <mesh key={i} position={[-90 + i * 15, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[7, 0.18]} />
              <meshBasicMaterial color="#d6d1b9" />
            </mesh>
          ))}
        </group>
      ))}

      {Array.from({ length: 29 }, (_, i) => (
        <mesh key={i} position={[0, 0.02, -105 + i * 7.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.16, 2.6]} />
          <meshBasicMaterial color="#e4d9b8" />
        </mesh>
      ))}

      {[-7.35, 7.35].map((x) => (
        <mesh key={x} position={[x, 0.08, 0]}>
          <boxGeometry args={[0.34, 0.16, 230]} />
          <meshStandardMaterial color="#b1aa98" roughness={0.98} />
        </mesh>
      ))}
      {[-52, 0, 52].map((z) => (
        <group key={`crossing-${z}`} position={[0, 0.035, z - 2.1]}>
          {Array.from({ length: 6 }, (_, index) => (
            <mesh key={index} position={[0, 0, index * 0.78]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[12.2, 0.48]} />
              <meshBasicMaterial color="#e8e4d6" />
            </mesh>
          ))}
        </group>
      ))}
      {[-52, 0, 52].map((z) => (
        <group key={`stop-bars-${z}`}>
          <mesh position={[-3.1, 0.038, z - 4.25]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.65, 0.24]} />
            <meshBasicMaterial color="#f1eee4" />
          </mesh>
          <mesh position={[3.1, 0.038, z + 4.25]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.65, 0.24]} />
            <meshBasicMaterial color="#f1eee4" />
          </mesh>
        </group>
      ))}
      {Array.from({ length: 8 }, (_, index) => (
        <group key={`lamp-${index}`} position={[index % 2 === 0 ? -8.4 : 8.4, 0, -84 + Math.floor(index / 2) * 42]}>
          <mesh position={[0, 2.5, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.11, 5, 8]} />
            <meshStandardMaterial color="#454d50" metalness={0.55} roughness={0.5} />
          </mesh>
          <mesh position={[0.42, 4.85, 0]} rotation={[0, 0, -0.2]}>
            <boxGeometry args={[0.95, 0.075, 0.075]} />
            <meshStandardMaterial color="#454d50" metalness={0.5} roughness={0.5} />
          </mesh>
          <mesh position={[0.84, 4.77, 0]}>
            <boxGeometry args={[0.35, 0.14, 0.28]} />
            <meshStandardMaterial color="#d6c39b" emissive="#f4d9a7" emissiveIntensity={0.24} roughness={0.5} />
          </mesh>
        </group>
      ))}

      {buildings.map((building) => <Building key={building.seed} {...building} />)}
      {trees.map((tree, index) => <Tree key={index} {...tree} />)}

      <mesh position={[62, -0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[54, 260]} />
        <meshStandardMaterial color="#246a83" roughness={0.28} metalness={0.18} />
      </mesh>
      <mesh position={[38, 0.02, 0]}>
        <boxGeometry args={[10, 0.22, 230]} />
        <meshStandardMaterial color="#c3b49b" roughness={0.9} />
      </mesh>
      <group position={[50, 0.12, 76]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[24, 0.3, 3]} />
          <meshStandardMaterial color="#8c7961" roughness={0.9} />
        </mesh>
        {[-9, -3, 3, 9].map((x) => (
          <mesh key={x} position={[x, 1.5, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 3, 8]} />
            <meshStandardMaterial color="#78634e" />
          </mesh>
        ))}
      </group>

      <mesh position={[30, 0.012, 80]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 10]} />
        <meshStandardMaterial color="#343b40" roughness={0.96} />
      </mesh>
      <mesh position={[50, 0.05, 76]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.5, 7.2, 48]} />
        <meshBasicMaterial color="#e8c77a" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[50, 0.2, 76]}>
        <cylinderGeometry args={[0.25, 0.25, 2.8, 10]} />
        <meshStandardMaterial color="#d8b46d" emissive="#c58b35" emissiveIntensity={0.3} />
      </mesh>
      {missionTarget && <MissionMarker target={missionTarget.target} />}
      <pointLight position={[50, 3, 76]} color="#f2c87b" intensity={3} distance={18} />

    </group>
  );
}

function VehicleModel({ speedRef }: { speedRef: MutableRefObject<number> }) {
  const wheelRefs = useRef<THREE.Group[]>([]);
  const bodyGeometry = useMemo(() => new RoundedBoxGeometry(2.05, 0.66, 4.35, 4, 0.16), []);
  const cabinGeometry = useMemo(() => new RoundedBoxGeometry(1.72, 0.66, 2.15, 4, 0.2), []);
  useFrame((_, delta) => {
    const rotation = speedRef.current * delta * 0.9;
    wheelRefs.current.forEach((wheel) => { wheel.rotation.x += rotation; });
  });

  return (
    <group>
      <mesh geometry={bodyGeometry} position={[0, 0.72, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#b84d3c" metalness={0.55} roughness={0.3} />
      </mesh>
      <mesh geometry={cabinGeometry} position={[0, 1.28, -0.2]} castShadow>
        <meshPhysicalMaterial color="#253d4b" metalness={0.45} roughness={0.22} clearcoat={0.9} />
      </mesh>
      <mesh position={[0, 1.29, 0.9]} rotation={[0.15, 0, 0]}>
        <boxGeometry args={[1.56, 0.5, 0.045]} />
        <meshPhysicalMaterial color="#a9c5d1" metalness={0.25} roughness={0.16} transparent opacity={0.62} />
      </mesh>
      <mesh position={[0, 1.28, -1.28]} rotation={[-0.15, 0, 0]}>
        <boxGeometry args={[1.55, 0.48, 0.045]} />
        <meshPhysicalMaterial color="#a9c5d1" metalness={0.25} roughness={0.16} transparent opacity={0.62} />
      </mesh>
      {[-0.76, 0.76].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.87, 2.18]}>
            <boxGeometry args={[0.42, 0.18, 0.06]} />
            <meshStandardMaterial color="#fff1c5" emissive="#ffe7a0" emissiveIntensity={0.7} />
          </mesh>
          <mesh position={[x, 0.85, -2.18]}>
            <boxGeometry args={[0.38, 0.18, 0.06]} />
            <meshStandardMaterial color="#7f201d" emissive="#e13227" emissiveIntensity={0.35} />
          </mesh>
        </group>
      ))}
      {[-1, 1].flatMap((side) => [1.35, -1.35].map((z) => ({ side, z }))).map(({ side, z }, index) => (
        <group
          key={side + ":" + z}
          ref={(element) => { if (element) wheelRefs.current[index] = element; }}
          position={[side * 1.02, 0.42, z]}
        >
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.43, 0.43, 0.24, 18]} />
            <meshStandardMaterial color="#161b20" roughness={0.92} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.22, 0.255, 14]} />
            <meshStandardMaterial color="#aeb6ba" metalness={0.78} roughness={0.28} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[1.55, 0.1, 3.7]} />
        <meshStandardMaterial color="#22282c" roughness={0.9} />
      </mesh>
    </group>
  );
}

function PlayerModel({ movingRef }: { movingRef: MutableRefObject<boolean> }) {
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const leftFoot = useRef<THREE.Group>(null);
  const rightFoot = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const swing = movingRef.current ? Math.sin(clock.elapsedTime * 10) * 0.42 : 0;
    if (leftArm.current) leftArm.current.rotation.x = -swing;
    if (rightArm.current) rightArm.current.rotation.x = swing;
    if (leftLeg.current) leftLeg.current.rotation.x = swing;
    if (rightLeg.current) rightLeg.current.rotation.x = -swing;
    if (leftFoot.current) leftFoot.current.rotation.x = Math.max(0, swing) * 0.35;
    if (rightFoot.current) rightFoot.current.rotation.x = Math.max(0, -swing) * 0.35;
  });
  return (
    <group>
      {/* Tailored jacket and layered shirt */}
      <mesh position={[0, 1.08, 0]} castShadow>
        <capsuleGeometry args={[0.29, 0.43, 5, 10]} />
        <meshStandardMaterial color="#263f50" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.19, 0.245]} castShadow>
        <boxGeometry args={[0.2, 0.43, 0.035]} />
        <meshStandardMaterial color="#d7c8aa" roughness={0.92} />
      </mesh>
      <mesh position={[0, 1.39, 0.245]} rotation={[0.12, 0, 0]}>
        <coneGeometry args={[0.105, 0.2, 4]} />
        <meshStandardMaterial color="#d7c8aa" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.83, 0]}>
        <cylinderGeometry args={[0.285, 0.27, 0.12, 10]} />
        <meshStandardMaterial color="#252b31" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.83, 0.015]}>
        <boxGeometry args={[0.09, 0.1, 0.035]} />
        <meshStandardMaterial color="#b58a4f" metalness={0.55} roughness={0.42} />
      </mesh>

      {/* Head, hair and simple readable facial features */}
      <mesh position={[0, 1.64, 0.015]} castShadow>
        <sphereGeometry args={[0.225, 18, 14]} />
        <meshStandardMaterial color="#c99573" roughness={0.86} />
      </mesh>
      <mesh position={[0, 1.78, -0.035]} castShadow>
        <sphereGeometry args={[0.225, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
        <meshStandardMaterial color="#302a27" roughness={0.96} />
      </mesh>
      <mesh position={[0, 1.62, 0.222]} castShadow>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color="#b98565" roughness={0.9} />
      </mesh>
      {[-0.082, 0.082].map((x) => (
        <mesh key={x} position={[x, 1.67, 0.207]}>
          <sphereGeometry args={[0.018, 8, 6]} />
          <meshBasicMaterial color="#24211f" />
        </mesh>
      ))}
      <mesh position={[0, 1.55, 0.205]}>
        <boxGeometry args={[0.075, 0.012, 0.018]} />
        <meshStandardMaterial color="#754c40" roughness={1} />
      </mesh>

      {/* Sleeves, cuffs and hands */}
      <group ref={leftArm} position={[-0.34, 1.3, 0]}>
        <mesh position={[0, -0.22, 0]} rotation={[0, 0, -0.12]} castShadow>
          <capsuleGeometry args={[0.105, 0.36, 4, 8]} />
          <meshStandardMaterial color="#263f50" roughness={0.86} />
        </mesh>
        <mesh position={[0, -0.43, 0.005]}>
          <cylinderGeometry args={[0.085, 0.085, 0.075, 8]} />
          <meshStandardMaterial color="#d7c8aa" roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.53, 0.012]} castShadow>
          <sphereGeometry args={[0.085, 10, 8]} />
          <meshStandardMaterial color="#c99573" roughness={0.9} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.34, 1.3, 0]}>
        <mesh position={[0, -0.22, 0]} rotation={[0, 0, 0.12]} castShadow>
          <capsuleGeometry args={[0.105, 0.36, 4, 8]} />
          <meshStandardMaterial color="#263f50" roughness={0.86} />
        </mesh>
        <mesh position={[0, -0.43, 0.005]}>
          <cylinderGeometry args={[0.085, 0.085, 0.075, 8]} />
          <meshStandardMaterial color="#d7c8aa" roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.53, 0.012]} castShadow>
          <sphereGeometry args={[0.085, 10, 8]} />
          <meshStandardMaterial color="#c99573" roughness={0.9} />
        </mesh>
      </group>

      {/* Trousers and shoes */}
      <group ref={leftLeg} position={[-0.155, 0.72, 0]}>
        <mesh position={[0, -0.29, 0]} castShadow>
          <capsuleGeometry args={[0.125, 0.42, 4, 8]} />
          <meshStandardMaterial color="#303a45" roughness={0.94} />
        </mesh>
        <group ref={leftFoot} position={[0, -0.55, 0.04]}>
          <mesh position={[0, -0.045, 0.055]} castShadow>
            <boxGeometry args={[0.23, 0.13, 0.36]} />
            <meshStandardMaterial color="#20272c" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.105, 0.07]}>
            <boxGeometry args={[0.23, 0.025, 0.29]} />
            <meshStandardMaterial color="#a88a62" roughness={0.95} />
          </mesh>
        </group>
      </group>
      <group ref={rightLeg} position={[0.155, 0.72, 0]}>
        <mesh position={[0, -0.29, 0]} castShadow>
          <capsuleGeometry args={[0.125, 0.42, 4, 8]} />
          <meshStandardMaterial color="#303a45" roughness={0.94} />
        </mesh>
        <group ref={rightFoot} position={[0, -0.55, 0.04]}>
          <mesh position={[0, -0.045, 0.055]} castShadow>
            <boxGeometry args={[0.23, 0.13, 0.36]} />
            <meshStandardMaterial color="#20272c" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.105, 0.07]}>
            <boxGeometry args={[0.23, 0.025, 0.29]} />
            <meshStandardMaterial color="#a88a62" roughness={0.95} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
function TrafficSignal({ intersectionZ, direction }: { intersectionZ: number; direction: -1 | 1 }) {
  const lamps = useRef<THREE.Mesh[]>([]);
  useFrame(({ clock }) => {
    const phase = getTrafficSignalPhase(clock.elapsedTime, direction);
    const activeColor = phase === "green" ? "#42d77b" : phase === "amber" ? "#f0bd4e" : "#f05b50";
    const colors = ["#f05b50", "#f0bd4e", "#42d77b"];
    lamps.current.forEach((lamp, index) => {
      const material = lamp.material as THREE.MeshStandardMaterial;
      const active = colors[index] === activeColor;
      material.color.set(active ? activeColor : "#242a2e");
      material.emissive.set(active ? activeColor : "#080a0b");
      material.emissiveIntensity = active ? 1.35 : 0.02;
    });
  });
  return (
    <group position={[direction > 0 ? -8.7 : 8.7, 0, intersectionZ]} rotation={[0, direction > 0 ? 0 : Math.PI, 0]}>
      <mesh position={[0, 2.1, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 4.2, 8]} />
        <meshStandardMaterial color="#465057" metalness={0.55} roughness={0.55} />
      </mesh>
      <mesh position={[0, 4.15, 0]}>
        <boxGeometry args={[0.48, 1.02, 0.34]} />
        <meshStandardMaterial color="#20272b" metalness={0.28} roughness={0.62} />
      </mesh>
      {[0, 1, 2].map((index) => (
        <mesh key={index} ref={(node) => { if (node) lamps.current[index] = node; }}
          position={[0, 4.48 - index * 0.32, 0.19]}>
          <sphereGeometry args={[0.105, 10, 8]} />
          <meshStandardMaterial color="#242a2e" emissive="#080a0b" emissiveIntensity={0.02} roughness={0.38} />
        </mesh>
      ))}
      <mesh position={[0, 3.98, 0]}>
        <boxGeometry args={[0.82, 0.12, 0.1]} />
        <meshStandardMaterial color="#465057" metalness={0.45} roughness={0.55} />
      </mesh>
    </group>
  );
}

function TrafficSystem({ actorPositionRef, trafficRef }: { actorPositionRef: MutableRefObject<TrafficActor>; trafficRef: MutableRefObject<TrafficVehicle[]> }) {
  const initialFleet = useMemo(() => trafficRef.current, []);
  const cars = useRef<THREE.Group[]>([]);
  useFrame(({ clock }, delta) => {
    trafficRef.current = stepTraffic(trafficRef.current, delta, actorPositionRef.current, clock.elapsedTime);
    trafficRef.current.forEach((vehicle, index) => {
      const group = cars.current[index];
      if (!group) return;
      group.position.set(vehicle.x, 0, vehicle.z);
      group.rotation.y = vehicle.direction > 0 ? 0 : Math.PI;
    });
  });
  return (
    <group>
      {[-52, 0, 52].flatMap((intersectionZ) => ([
        <TrafficSignal key={`signal-${intersectionZ}-north`} intersectionZ={intersectionZ} direction={1} />,
        <TrafficSignal key={`signal-${intersectionZ}-south`} intersectionZ={intersectionZ} direction={-1} />
      ]))}
      {initialFleet.map((vehicle, index) => (
        <group key={vehicle.id} ref={(node) => { if (node) cars.current[index] = node; }}
          position={[vehicle.x, 0, vehicle.z]}>
          <mesh position={[0, 0.64, 0]} castShadow>
            <boxGeometry args={[1.82, 0.52, 3.7]} />
            <meshStandardMaterial color={vehicle.color} metalness={0.28} roughness={0.48} />
          </mesh>
          <mesh position={[0, 1.08, -0.18]}>
            <boxGeometry args={[1.48, 0.48, 1.82]} />
            <meshPhysicalMaterial color="#273e4b" metalness={0.3} roughness={0.24} transparent opacity={0.88} />
          </mesh>
          {[-0.64, 0.64].map((x) => (
            <group key={x}>
              <mesh position={[x, 0.82, 1.82]}>
                <boxGeometry args={[0.28, 0.13, 0.05]} />
                <meshStandardMaterial color="#fff0c4" emissive="#ffe6a0" emissiveIntensity={0.45} />
              </mesh>
              <mesh position={[x, 0.82, -1.82]}>
                <boxGeometry args={[0.28, 0.13, 0.05]} />
                <meshStandardMaterial color="#a92d28" emissive="#d82d24" emissiveIntensity={0.28} />
              </mesh>
            </group>
          ))}
          {[-1, 1].flatMap((side) => [1.12, -1.12].map((z) => ({ side, z }))).map(({ side, z }) => (
            <mesh key={side + ":" + z} position={[side * 0.93, 0.38, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.32, 0.32, 0.16, 12]} />
              <meshStandardMaterial color="#15191d" roughness={0.96} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function MiniMap({
  position, heading, target
}: {
  position: { x: number; z: number };
  heading: number;
  target: MissionDefinition | null;
}) {
  const playerPoint = projectWorldPoint(position);
  const missionPoint = target ? projectWorldPoint(target.target) : null;
  const headingDegrees = headingToMapDegrees(heading);
  return (
    <section className="mini-map-panel" aria-label="Aurelia Bay minimap">
      <div className="mini-map-heading"><strong>MAP</strong><span>N ↑</span></div>
      <svg className="mini-map-svg" viewBox="0 0 160 160" role="img" aria-label="Map showing your position and the next mission">
        <defs>
          <clipPath id="gtv6-minimap-clip"><circle cx="80" cy="80" r="77" /></clipPath>
          <linearGradient id="gtv6-water" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2d778d" />
            <stop offset="1" stopColor="#17475b" />
          </linearGradient>
        </defs>
        <circle cx="80" cy="80" r="79" fill="#10242f" stroke="rgba(255,255,255,.22)" strokeWidth="2" />
        <g clipPath="url(#gtv6-minimap-clip)">
          <rect width="160" height="160" fill="#28443e" />
          <path d="M116 0 H160 V160 H116 Z" fill="url(#gtv6-water)" />
          <path d="M112 0 L112 160" fill="none" stroke="#d2c3a0" strokeWidth="3" />
          <path d="M87 0 V160" fill="none" stroke="#263038" strokeWidth="10" />
          <path d="M87 0 V160" fill="none" stroke="#d8d0bb" strokeWidth=".8" strokeDasharray="5 7" />
          {[48, 80, 112].map((y) => (
            <g key={y}>
              <path d={`M0 ${y} H116`} stroke="#263038" strokeWidth="8" fill="none" />
              <path d={`M0 ${y} H116`} stroke="#d8d0bb" strokeWidth=".7" strokeDasharray="5 7" fill="none" />
            </g>
          ))}
          <path d="M108 31 L126 31 L131 36" stroke="#d6c6a3" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M108 31 L126 31" stroke="#29363d" strokeWidth="2" fill="none" />
          {[
            [35, 19, 19, 13], [56, 18, 19, 14], [23, 59, 22, 13], [51, 61, 22, 13],
            [18, 91, 26, 13], [52, 91, 22, 13], [32, 125, 20, 12], [57, 124, 18, 13]
          ].map(([x, y, w, h], index) => (
            <rect key={index} x={x} y={y} width={w} height={h} rx="2" fill="#789086" opacity=".72" />
          ))}
          {missionPoint && (
            <g transform={`translate(${missionPoint.x} ${missionPoint.y})`}>
              <circle r="8" fill="#f0bd68" opacity=".2" />
              <circle r="4.6" fill="#f0bd68" stroke="#fff1d2" strokeWidth="1.4" />
              <path d="M0 -13 V-7" stroke="#ffe4ad" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}
          <g transform={`translate(${playerPoint.x} ${playerPoint.y}) rotate(${headingDegrees})`}>
            <circle r="7" fill="#10242f" opacity=".8" />
            <path d="M0 -8 L-5 6 L0 3 L5 6 Z" fill="#8ee2f2" stroke="#e4fbff" strokeWidth="1.1" />
          </g>
        </g>
      </svg>
      <div className="mini-map-legend">
        <span><i className="map-dot player-dot" /> YOU</span>
        {target && <span><i className="map-dot mission-dot" /> GOAL</span>}
      </div>
    </section>
  );
}

function DrivingScene({
  inputRef, interactionRef, cameraYawRef, cameraPitchRef, onTelemetry, onMissionComplete, onGameStatus, onSaveSnapshot, initialVehicle, initialPlayer, initialMode, missionTarget, paused
}: {
  inputRef: MutableRefObject<InputMap>;
  interactionRef: MutableRefObject<boolean>;
  cameraYawRef: MutableRefObject<number>;
  cameraPitchRef: MutableRefObject<number>;
  onTelemetry: (state: DriveState) => void;
  onMissionComplete: (missionId: string) => void;
  onGameStatus: (mode: GameMode, nearVehicle: boolean) => void;
  onSaveSnapshot: (vehicle: DriveState, player: PlayerState, mode: SaveMode) => void;
  initialVehicle: SavedLocation;
  initialPlayer: SavedLocation;
  initialMode: GameMode;
  missionTarget: MissionDefinition | null;
  paused: boolean;
}) {
  const vehicle = useRef<THREE.Group>(null);
  const playerMesh = useRef<THREE.Group>(null);
  const vehicleStart = isWorldPositionWalkable(initialVehicle.x, initialVehicle.z, 1.35) ? initialVehicle : { x: 0, z: 0, heading: 0 };
  const playerStart = isWorldPositionWalkable(initialPlayer.x, initialPlayer.z) ? initialPlayer : { x: 0, z: 0, heading: 0 };
  const state = useRef<DriveState>({ ...createDriveState(), ...vehicleStart });
  const player = useRef<PlayerState>(createPlayerState(playerStart.x, playerStart.z, playerStart.heading));
  const speedRef = useRef(0);
  const movingRef = useRef(false);
  const actorPositionRef = useRef<TrafficActor>({ x: 0, z: 0, onFoot: false });
  const trafficRef = useRef<TrafficVehicle[]>(createTrafficFleet());
  const jumpWasDown = useRef(false);
  const mode = useRef<GameMode>(initialMode);
  const cameraInitialized = useRef(false);
  if (!cameraInitialized.current) {
    cameraYawRef.current = initialMode === "onFoot" ? playerStart.heading : vehicleStart.heading;
    cameraInitialized.current = true;
  }
  const frameCounter = useRef(0);
  const lastCompletedMission = useRef<string | null>(null);
  let nearVehicle = false;

  useFrame(({ camera }, delta) => {
    if (paused) return;
    const keys = inputRef.current;

    if (interactionRef.current) {
      interactionRef.current = false;
      if (mode.current === "driving") {
        if (Math.abs(state.current.speed) < 0.8) {
          const exit = getSafeVehicleExitPosition(state.current);
          if (exit) {
            player.current = createPlayerState(exit.x, exit.z, state.current.heading);
            cameraYawRef.current = state.current.heading;
            cameraPitchRef.current = 0;
            state.current = { ...state.current, speed: 0, gear: 0, rpm: 850 };
            speedRef.current = 0;
            mode.current = "onFoot";
            onGameStatus("onFoot", isNearVehicle(player.current, state.current));
          }
        }
      } else if (canEnterVehicle(player.current, state.current)) {
        state.current = { ...state.current, speed: 0, gear: 0, rpm: 850 };
        mode.current = "driving";
        onGameStatus("driving", false);
      }
      onSaveSnapshot({ ...state.current }, { ...player.current }, mode.current);
    }

    if (mode.current === "driving") {
      const input: DriveInput = {
        throttle: keys.throttle ? 1 : 0,
        brake: keys.brake ? 1 : 0,
        reverse: keys.reverse,
        steer: (keys.steerRight ? 1 : 0) - (keys.steerLeft ? 1 : 0),
        handbrake: keys.handbrake
      };
      const previousState = state.current;
      state.current = resolveWorldCollision(
        previousState,
        stepDrive(previousState, input, delta, STANDARD_COUPE)
      );
      const trafficContact = resolveTrafficVehicleContact(state.current, trafficRef.current);
      state.current = trafficContact.state;
      speedRef.current = state.current.speed;
      if (vehicle.current) {
        vehicle.current.visible = true;
        vehicle.current.position.set(state.current.x, 0, state.current.z);
        vehicle.current.rotation.y = state.current.heading;
      }
      if (playerMesh.current) playerMesh.current.visible = false;

      const forward = new THREE.Vector3(Math.sin(state.current.heading), 0, Math.cos(state.current.heading));
      const target = new THREE.Vector3(state.current.x, 2.2, state.current.z);
      const desiredCamera = target.clone().addScaledVector(forward, -9.5).add(new THREE.Vector3(0, 5.2, 0));
      camera.position.lerp(desiredCamera, 1 - Math.exp(-4.4 * Math.min(delta, 0.05)));
      camera.lookAt(target.clone().addScaledVector(forward, 3.2));
      nearVehicle = false;
      movingRef.current = false;
    } else {
      const moveX = (keys.steerRight ? 1 : 0) - (keys.steerLeft ? 1 : 0);
      const moveY = (keys.throttle ? 1 : 0) - (keys.brake ? 1 : 0);
      const jumpPressed = keys.handbrake && !jumpWasDown.current;
      jumpWasDown.current = keys.handbrake;
      movingRef.current = Math.abs(moveX) + Math.abs(moveY) > 0.08;
      player.current = stepPlayer(player.current, {
        moveX, moveY, sprint: keys.sprint, jump: jumpPressed, cameraHeading: cameraYawRef.current
      }, delta);

      if (playerMesh.current) {
        playerMesh.current.visible = true;
        playerMesh.current.position.set(player.current.x, player.current.height, player.current.z);
        playerMesh.current.rotation.y = player.current.heading;
      }
      if (vehicle.current) vehicle.current.visible = true;

      const forward = new THREE.Vector3(Math.sin(cameraYawRef.current), 0, Math.cos(cameraYawRef.current));
      const target = new THREE.Vector3(player.current.x, player.current.height + 1.35, player.current.z);
      const desiredCamera = target.clone().addScaledVector(forward, -6.2).add(new THREE.Vector3(0, 3.15, 0));
      camera.position.lerp(desiredCamera, 1 - Math.exp(-5.2 * Math.min(delta, 0.05)));
      camera.lookAt(target.clone().addScaledVector(forward, 1.2).add(new THREE.Vector3(0, cameraPitchRef.current * 5, 0)));
      speedRef.current = 0;
      nearVehicle = canEnterVehicle(player.current, state.current);
    }

    const activeX = mode.current === "driving" ? state.current.x : player.current.x;
    const activeZ = mode.current === "driving" ? state.current.z : player.current.z;
    actorPositionRef.current = { x: activeX, z: activeZ, onFoot: mode.current === "onFoot" };
    if (missionTarget && lastCompletedMission.current !== missionTarget.id &&
      isMissionReached({ x: activeX, z: activeZ }, missionTarget)) {
      lastCompletedMission.current = missionTarget.id;
      onMissionComplete(missionTarget.id);
      onSaveSnapshot({ ...state.current }, { ...player.current }, mode.current);
    }
    frameCounter.current += 1;
    if (frameCounter.current % 300 === 0) {
      onSaveSnapshot({ ...state.current }, { ...player.current }, mode.current);
    }
    if (frameCounter.current % 8 === 0) {
      onTelemetry({ ...state.current, x: activeX, z: activeZ, heading: mode.current === "driving" ? state.current.heading : player.current.heading });
      onGameStatus(mode.current, nearVehicle);
    }
  });

  return (
    <>
      <TrafficSystem actorPositionRef={actorPositionRef} trafficRef={trafficRef} />
      <group ref={vehicle}><VehicleModel speedRef={speedRef} /></group>
      <group ref={playerMesh} visible={false}><PlayerModel movingRef={movingRef} /></group>
    </>
  );
}

function HoldButton({
  label, icon, active, onDown, onUp, className = ""
}: {
  label: string; icon: string; active?: boolean; onDown: () => void; onUp: () => void; className?: string;
}) {
  return (
    <button
      className={`control-button ${className} ${active ? "is-active" : ""}`}
      aria-label={label}
      onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); onDown(); }}
      onPointerUp={(event) => { event.preventDefault(); onUp(); }}
      onPointerCancel={onUp}
      onLostPointerCapture={onUp}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span>{icon}</span>
      <small>{label}</small>
    </button>
  );
}

function MoveStick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const update = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const radius = rect.width * 0.31;
    let x = event.clientX - (rect.left + rect.width / 2);
    let y = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(x, y);
    if (length > radius) { x = (x / length) * radius; y = (y / length) * radius; }
    setOffset({ x, y });
    onMove(x / radius, -y / radius);
  };
  const release = () => { setOffset({ x: 0, y: 0 }); onMove(0, 0); };
  return (
    <div className="move-stick" role="group" aria-label="On-foot movement"
      onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); update(event); }}
      onPointerMove={(event) => { if (event.buttons > 0) update(event); }}
      onPointerUp={(event) => { event.preventDefault(); release(); }}
      onPointerCancel={release} onLostPointerCapture={release}>
      <span className="move-stick-knob" style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }} />
      <small>MOVE</small>
    </div>
  );
}

function LookPad({ onLook }: { onLook: (deltaX: number, deltaY: number) => void }) {
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  return (
    <div className="look-pad" aria-label="Drag horizontally and vertically to look around"
      onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); lastPoint.current = { x: event.clientX, y: event.clientY }; }}
      onPointerMove={(event) => {
        if (lastPoint.current === null) return;
        const deltaX = event.clientX - lastPoint.current.x;
        const deltaY = event.clientY - lastPoint.current.y;
        lastPoint.current = { x: event.clientX, y: event.clientY };
        onLook(deltaX, deltaY);
      }}
      onPointerUp={() => { lastPoint.current = null; }}
      onPointerCancel={() => { lastPoint.current = null; }}
      onLostPointerCapture={() => { lastPoint.current = null; }}>
      <span>DRAG TO LOOK</span>
    </div>
  );
}

export default function App() {
  const inputRef = useRef<InputMap>(emptyInput());
  const [telemetry, setTelemetry] = useState<DriveState>(createDriveState());
  const [saveData, setSaveData] = useState(() => loadGameSave());
  const activeMission = getActiveMission(saveData.completedMissions);
  const missionIndex = activeMission ? getMissionIndex(activeMission.id) + 1 : MISSIONS.length;
  const [paused, setPaused] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showGraphics, setShowGraphics] = useState(false);
  const [graphics, setGraphics] = useState<GraphicsSettings>(() => loadGraphicsSettings());
  const [gameMode, setGameMode] = useState<GameMode>(() => saveData.mode);
  const [nearVehicle, setNearVehicle] = useState(false);
  const sessionSnapshotRef = useRef({ saveData, telemetry, mode: gameMode });
  sessionSnapshotRef.current = { saveData, telemetry, mode: gameMode };
  const interactionRef = useRef(false);
  const cameraYawRef = useRef(0);
  const cameraPitchRef = useRef(0);

  const setKey = useCallback((key: InputKey, value: boolean) => {
    inputRef.current[key] = value;
  }, []);

  useEffect(() => { writeGameSave(saveData); }, [saveData]);
  useEffect(() => { saveGraphicsSettings(graphics); }, [graphics]);

  useEffect(() => {
    const persistLatestLocation = () => {
      const current = sessionSnapshotRef.current;
      writeGameSave(saveActiveLocation(current.saveData, current.telemetry, current.mode));
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") persistLatestLocation();
    };
    window.addEventListener("pagehide", persistLatestLocation);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", persistLatestLocation);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const keyMap: Record<string, InputKey | undefined> = {
      KeyW: "throttle", ArrowUp: "throttle",
      KeyS: "brake", ArrowDown: "brake",
      KeyA: "steerLeft", ArrowLeft: "steerLeft",
      KeyD: "steerRight", ArrowRight: "steerRight",
      Space: "handbrake",
      ShiftLeft: "sprint", ShiftRight: "sprint"
    };
    const down = (event: KeyboardEvent) => {
      const key = keyMap[event.code];
      if (key) {
        event.preventDefault();
        inputRef.current[key] = true;
      }
      if (event.code === "KeyR") inputRef.current.reverse = true;
      if (event.code === "KeyE") { event.preventDefault(); interactionRef.current = true; }
      if (event.code === "Escape") setPaused((value) => !value);
    };
    const up = (event: KeyboardEvent) => {
      const key = keyMap[event.code];
      if (key) {
        event.preventDefault();
        inputRef.current[key] = false;
      }
      if (event.code === "KeyR") inputRef.current.reverse = false;
    };
    const clear = () => { inputRef.current = emptyInput(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
    };
  }, []);

  useEffect(() => {
    if (paused) inputRef.current = emptyInput();
  }, [paused]);

  const telemetryUpdate = useCallback((next: DriveState) => setTelemetry(next), []);
  const saveSnapshotUpdate = useCallback((vehicle: DriveState, player: PlayerState, mode: SaveMode) => {
    setSaveData((current) => saveWorldSnapshot(current, vehicle, player, mode));
  }, []);
  const missionUpdate = useCallback((missionId: string) => {
    const mission = getMissionById(missionId);
    if (!mission) return;
    setSaveData((current) => completeMission(current, mission.id, mission.reward));
  }, []);
  const gameStatusUpdate = useCallback((mode: GameMode, closeToVehicle: boolean) => {
    setGameMode(mode);
    setNearVehicle(closeToVehicle);
  }, []);
  const updateFootStick = useCallback((x: number, y: number) => {
    setKey("steerLeft", x < -0.12);
    setKey("steerRight", x > 0.12);
    setKey("throttle", y > 0.12);
    setKey("brake", y < -0.12);
  }, [setKey]);

  const speedKmh = Math.round(Math.abs(telemetry.speed) * 3.6);
  const gearLabel = formatGear(telemetry.gear);

  return (
    <main className="game-shell">
      <Canvas
        shadows={graphics.shadows}
        dpr={graphics.pixelRatio}
        camera={{ position: [0, 7, -10], fov: 58, near: 0.1, far: 420 }}
        gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <color attach="background" args={["#9ebdca"]} />
        <fog attach="fog" args={["#9ebdca", 105, 245]} />
        <ambientLight intensity={0.75} />
        <directionalLight
          position={[-35, 65, -25]}
          intensity={2.15}
          castShadow={graphics.shadows}
          shadow-mapSize-width={graphics.shadowResolution}
          shadow-mapSize-height={graphics.shadowResolution}
          shadow-camera-left={-100}
          shadow-camera-right={100}
          shadow-camera-top={100}
          shadow-camera-bottom={-100}
        />
        <Suspense fallback={null}>
          <CityWorld missionTarget={activeMission} />
          <DrivingScene inputRef={inputRef} interactionRef={interactionRef} cameraYawRef={cameraYawRef} cameraPitchRef={cameraPitchRef} onTelemetry={telemetryUpdate} onMissionComplete={missionUpdate} onGameStatus={gameStatusUpdate} onSaveSnapshot={saveSnapshotUpdate} initialVehicle={saveData.vehicle} initialPlayer={saveData.player} initialMode={saveData.mode} missionTarget={activeMission} paused={paused} />
        </Suspense>
      </Canvas>

      <header className="top-hud">
        <div className="brand-lockup">
          <span className="brand-mark">G</span>
          <div><strong>GTV6</strong><small>AURELIA BAY</small></div>
        </div>
        <div className="district-pill"><span className="live-dot" /> {gameMode === "driving" ? "MERIDIAN CORE" : "ON FOOT · MERIDIAN CORE"}</div>
        <div className="wallet-pill"><span>¢</span> {saveData.credits.toLocaleString("en-US")}</div>
        <button className="icon-button settings-icon" onClick={() => setShowGraphics(true)} aria-label="Graphics settings">⚙</button>
        <button className="icon-button" onClick={() => setPaused((value) => !value)} aria-label="Pause game">Ⅱ</button>
      </header>

      <MiniMap position={{ x: telemetry.x, z: telemetry.z }} heading={telemetry.heading} target={activeMission} />

      <section className="mission-card">
        <div className="mission-kicker">{activeMission ? "CITY ACTIVITY" : "CITY EXPLORER"} <span>{String(missionIndex).padStart(2, "0")} / {String(MISSIONS.length).padStart(2, "0")}</span></div>
        <strong>{activeMission ? activeMission.title : "Aurelia Bay discovered"}</strong>
        <p>{activeMission ? activeMission.description : "You completed every available city activity in this slice."}</p>
        <div className="mission-progress"><i style={{ width: `${activeMission ? getMissionProgress({ x: telemetry.x, z: telemetry.z }, activeMission) : 100}%` }} /></div>
        {activeMission && <small className="mission-distance">{Math.round(Math.hypot(activeMission.target.x - telemetry.x, activeMission.target.z - telemetry.z))} m TO DESTINATION · REWARD ¢{activeMission.reward}</small>}
      </section>

      <section className={gameMode === "driving" ? "vehicle-hud" : "vehicle-hud is-hidden"}>
        <div className="speed-readout"><strong>{speedKmh}</strong><span>KM/H</span></div>
        <div className="gear-readout"><small>GEAR</small><strong>{gearLabel}</strong></div>
        <div className="rpm-meter"><div className="rpm-track"><i style={{ width: `${Math.min(100, (telemetry.rpm / 6200) * 100)}%` }} /></div><small>RPM</small></div>
      </section>

      {gameMode === "driving" ? (
        <div className="controls-layer" aria-label="Driving controls">
          <div className="steering-controls">
            <HoldButton label="Left" icon="◀" onDown={() => setKey("steerLeft", true)} onUp={() => setKey("steerLeft", false)} />
            <HoldButton label="Right" icon="▶" onDown={() => setKey("steerRight", true)} onUp={() => setKey("steerRight", false)} />
          </div>
          <div className="pedal-controls">
            <HoldButton label="Brake" icon="Ⅱ" className="brake-pedal" onDown={() => setKey("brake", true)} onUp={() => setKey("brake", false)} />
            <HoldButton label="Reverse" icon="R" className="reverse-pedal" onDown={() => setKey("reverse", true)} onUp={() => setKey("reverse", false)} />
            <HoldButton label="Accelerate" icon="▲" className="accelerator-pedal" onDown={() => setKey("throttle", true)} onUp={() => setKey("throttle", false)} />
          </div>
        </div>
      ) : (
        <div className="foot-controls-layer" aria-label="On-foot controls">
          <MoveStick onMove={updateFootStick} />
          <LookPad onLook={(deltaX, deltaY) => {
            cameraYawRef.current += deltaX * 0.006;
            cameraPitchRef.current = Math.max(-0.45, Math.min(0.5, cameraPitchRef.current - deltaY * 0.0045));
          }} />
          <div className="foot-actions">
            <HoldButton label="Jump" icon="↟" className="foot-action-button" onDown={() => setKey("handbrake", true)} onUp={() => setKey("handbrake", false)} />
            <HoldButton label="Run" icon="»" className="foot-action-button run-button" onDown={() => setKey("sprint", true)} onUp={() => setKey("sprint", false)} />
          </div>
        </div>
      )}

      {(gameMode === "driving" || nearVehicle) && (
        <button className="interaction-button"
          disabled={gameMode === "driving" && speedKmh > 2}
          onClick={() => { interactionRef.current = true; }}>
          {gameMode === "driving" ? (speedKmh > 2 ? "STOP TO EXIT" : "EXIT VEHICLE") : "ENTER VEHICLE"}
          <span>E</span>
        </button>
      )}

      <footer className="bottom-hud">
        {gameMode === "driving" ? <span><i className="keycap">WASD</i> DRIVE <i className="keycap">SPACE</i> HANDBRAKE</span> : <span><i className="keycap">WASD</i> MOVE <i className="keycap">SHIFT</i> RUN <i className="keycap">SPACE</i> JUMP <i className="keycap">E</i> CAR</span>}
        <button onClick={() => setShowHelp((value) => !value)}>CONTROLS ?</button>
      </footer>

      {showHelp && (
        <div className="help-panel">
          <button className="panel-close" onClick={() => setShowHelp(false)}>×</button>
          {gameMode === "driving" ? <><strong>Driving controls</strong><p>W / ↑ accelerate · S / ↓ brake · R reverse · A/D or ←/→ steer · Space handbrake.</p><p>Stop the car, then press E or EXIT VEHICLE to explore on foot.</p></> : <><strong>On-foot controls</strong><p>WASD move · Shift run · Space jump · drag the right side to look around.</p><p>Walk close to your parked car and press E to get back in.</p></>}
        </div>
      )}

      {showGraphics && (
        <div className="settings-overlay" role="dialog" aria-modal="true" aria-labelledby="graphics-title">
          <div className="settings-card">
            <button className="panel-close" onClick={() => setShowGraphics(false)} aria-label="Close graphics settings">×</button>
            <span className="eyebrow">AURELIA BAY</span>
            <h2 id="graphics-title">GRAPHICS SETTINGS</h2>
            <p className="settings-description">Choose a preset or tune rendering for your device.</p>
            <div className="graphics-presets">
              <button className={graphics.preset === "phone" ? "preset-button selected" : "preset-button"}
                onClick={() => setGraphics(createGraphicsPreset("phone"))}>
                <strong>PHONE</strong><small>Performance first</small>
              </button>
              <button className={graphics.preset === "pc" ? "preset-button selected" : "preset-button"}
                onClick={() => setGraphics(createGraphicsPreset("pc"))}>
                <strong>PC</strong><small>Higher visual quality</small>
              </button>
            </div>
            <div className="settings-manual-label">
              <strong>MANUAL</strong><span>{graphics.preset === "custom" ? "Custom profile" : "Adjusting creates a custom profile"}</span>
            </div>
            <label className="setting-row">
              <span><strong>Render resolution</strong><small>{Math.round(graphics.pixelRatio * 100)}% scale</small></span>
              <input type="range" min="0.65" max="1.5" step="0.05" value={graphics.pixelRatio}
                onChange={(event) => setGraphics((current) => ({ ...current, preset: "custom", pixelRatio: Number(event.target.value) }))} />
            </label>
            <label className="setting-toggle">
              <span><strong>Dynamic shadows</strong><small>Higher GPU cost</small></span>
              <input type="checkbox" checked={graphics.shadows}
                onChange={(event) => setGraphics((current) => ({ ...current, preset: "custom", shadows: event.target.checked }))} />
            </label>
            <label className="setting-row">
              <span><strong>Shadow resolution</strong><small>Higher detail costs more GPU</small></span>
              <select value={graphics.shadowResolution}
                onChange={(event) => setGraphics((current) => ({
                  ...current, preset: "custom", shadowResolution: Number(event.target.value) === 1024 ? 1024 : 512
                }))}>
                <option value="512">512 · Low</option>
                <option value="1024">1024 · High</option>
              </select>
            </label>
            <button className="resume-button settings-done" onClick={() => setShowGraphics(false)}>APPLY & CLOSE</button>
          </div>
        </div>
      )}

      {paused && (
        <div className="pause-overlay">
          <div className="pause-card">
            <span className="eyebrow">AURELIA BAY</span>
            <h1>Paused</h1>
            <p>Your drive is waiting.</p>
            <button className="resume-button" onClick={() => setPaused(false)}>RESUME DRIVE</button>
          </div>
        </div>
      )}
    </main>
  );
}