"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { setArmStatus } from "@/lib/armStatus";

const FLOOR_Y = -0.4; // floor mesh height
const CAT_BASE_Y = -0.14; // cat origin height so feet touch FLOOR_Y
const BOUND_X = 2.5;
const BOUND_Z = 2.5;
const ARM_AVOID_RADIUS = 0.55;
const PICKUP_RADIUS = 1.05;
const CAT_MIN_DIST = 0.42; // minimum distance between two cat centers

type CatStyle = {
  name: string;
  fur: string;
  earInner: string;
  eye: string;
  tailTip: string | null;
  stripes: boolean; // tabby stripes on body
  stripeColor: string;
  backPatch: string | null; // saddle/patch color across the back
  backStripes: boolean; // stripes on the back patch
  backStripeColor: string;
  wideEyed?: boolean; // bigger eyes with white sclera + tiny pupil
};

const CAT_STYLES: CatStyle[] = [
  // Cat 1 — all white with blue eyes and a black tail tip → Miyuki
  {
    name: "Mr. Miyuki",
    fur: "#fafafa",
    earInner: "#ffd4d4",
    eye: "#3b8fd6",
    tailTip: "#181818",
    stripes: false,
    stripeColor: "#000",
    backPatch: null,
    backStripes: false,
    backStripeColor: "#000",
  },
  // Cat 2 — silver/grey tabby → Sergeant Seasame (wide-eyed & curious)
  {
    name: "Sergeant Seasame",
    fur: "#a8a8a8",
    earInner: "#7a6a6a",
    eye: "#7a4a28",
    tailTip: "#2a2a2a",
    stripes: true,
    stripeColor: "#2c2c2c",
    backPatch: null,
    backStripes: false,
    backStripeColor: "#000",
    wideEyed: true,
  },
  // Cat 3 — all brown → Dumpling
  {
    name: "Dumpling",
    fur: "#7a4a2a",
    earInner: "#d49b80",
    eye: "#c2a85a",
    tailTip: null,
    stripes: false,
    stripeColor: "#000",
    backPatch: null,
    backStripes: false,
    backStripeColor: "#000",
  },
  // Cat 4 — white body with a striped brown patch on the back → Cloud
  {
    name: "Cloud",
    fur: "#fafafa",
    earInner: "#ffd4d4",
    eye: "#5a8a4a",
    tailTip: null,
    stripes: false,
    stripeColor: "#000",
    backPatch: "#c89a6a",
    backStripes: true,
    backStripeColor: "#6b3f1f",
  },
];

type CatState = "walking" | "carried" | "falling";
type CatBehavior = "saunter" | "sit" | "zoomies";

type Cat = {
  id: number;
  styleIndex: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  spin: THREE.Vector3;
  state: CatState;
  behavior: CatBehavior;
  behaviorUntil: number; // performance.now() when current behavior ends
  walkAngle: number;
  walkSpeed: number;
  bobPhase: number;
  lookPhase: number; // for head turns while sitting
};

// Sunday-style materials — clean white with subtle gray joints
const ARM_WHITE = "#f5f5f6";
const ARM_JOINT = "#cfd2d6";
const ARM_DARK = "#2c2f33";

function ArmSegment({
  position,
  length,
  thickness = 0.16,
}: {
  position: [number, number, number];
  length: number;
  thickness?: number;
}) {
  return (
    <group position={position}>
      {/* limb — rounded white tube approximated with a cylinder */}
      <mesh position={[0, length / 2, 0]}>
        <cylinderGeometry args={[thickness, thickness, length, 24]} />
        <meshStandardMaterial color={ARM_WHITE} roughness={0.35} metalness={0.05} />
      </mesh>
      {/* thin accent ring near the bottom of the segment */}
      <mesh position={[0, length / 2 - length / 2 + 0.05, 0]}>
        <cylinderGeometry args={[thickness * 1.02, thickness * 1.02, 0.02, 24]} />
        <meshStandardMaterial color={ARM_DARK} roughness={0.5} metalness={0.2} />
      </mesh>
      {/* joint sphere at the base of this segment */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[thickness * 1.35, 24, 24]} />
        <meshStandardMaterial color={ARM_JOINT} roughness={0.4} metalness={0.15} />
      </mesh>
    </group>
  );
}

type SceneState = {
  catsRef: React.MutableRefObject<Cat[]>;
  clawWorldRef: React.MutableRefObject<THREE.Vector3>;
  catchHeldRef: React.MutableRefObject<boolean>;
  carriedIdRef: React.MutableRefObject<number | null>;
  targetCatIdRef: React.MutableRefObject<number | null>;
  lastCarriedIdRef: React.MutableRefObject<number | null>;
  setIsCarrying: (v: boolean) => void;
  setCarriedName: (n: string | null) => void;
  bumpRender: () => void;
};

function CatMesh({ cat }: { cat: Cat }) {
  const groupRef = useRef<THREE.Group>(null);
  const style = CAT_STYLES[cat.styleIndex % CAT_STYLES.length];
  useFrame(() => {
    if (!groupRef.current) return;
    groupRef.current.position.copy(cat.pos);
    groupRef.current.rotation.copy(cat.rot);
  });
  return (
    <group ref={groupRef}>
      {/* body */}
      <mesh>
        <boxGeometry args={[0.35, 0.22, 0.5]} />
        <meshStandardMaterial color={style.fur} roughness={0.85} />
      </mesh>
      {/* back patch — saddle of a different color */}
      {style.backPatch && (
        <>
          <mesh position={[0, 0.115, 0]}>
            <boxGeometry args={[0.36, 0.01, 0.46]} />
            <meshStandardMaterial color={style.backPatch} roughness={0.85} />
          </mesh>
          {/* sides — wrap down the upper sides */}
          <mesh position={[0.176, 0.06, 0]}>
            <boxGeometry args={[0.005, 0.1, 0.46]} />
            <meshStandardMaterial color={style.backPatch} roughness={0.85} />
          </mesh>
          <mesh position={[-0.176, 0.06, 0]}>
            <boxGeometry args={[0.005, 0.1, 0.46]} />
            <meshStandardMaterial color={style.backPatch} roughness={0.85} />
          </mesh>
          {/* stripes on the back patch */}
          {style.backStripes && (
            <>
              {/* dark bands across the top */}
              {[0.16, 0.04, -0.08, -0.2].map((z, i) => (
                <mesh key={i} position={[0, 0.121, z]}>
                  <boxGeometry args={[0.36, 0.005, 0.04]} />
                  <meshStandardMaterial color={style.backStripeColor} roughness={0.9} />
                </mesh>
              ))}
              {/* matching bands on the sides */}
              {[0.16, 0.04, -0.08, -0.2].map((z, i) => (
                <mesh key={"sr" + i} position={[0.178, 0.06, z]}>
                  <boxGeometry args={[0.005, 0.1, 0.04]} />
                  <meshStandardMaterial color={style.backStripeColor} roughness={0.9} />
                </mesh>
              ))}
              {[0.16, 0.04, -0.08, -0.2].map((z, i) => (
                <mesh key={"sl" + i} position={[-0.178, 0.06, z]}>
                  <boxGeometry args={[0.005, 0.1, 0.04]} />
                  <meshStandardMaterial color={style.backStripeColor} roughness={0.9} />
                </mesh>
              ))}
            </>
          )}
        </>
      )}
      {/* tabby stripes on body — small dark bands along the back */}
      {style.stripes && (
        <>
          <mesh position={[0, 0.115, 0.1]}>
            <boxGeometry args={[0.36, 0.005, 0.04]} />
            <meshStandardMaterial color={style.stripeColor} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.115, -0.02]}>
            <boxGeometry args={[0.36, 0.005, 0.04]} />
            <meshStandardMaterial color={style.stripeColor} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.115, -0.14]}>
            <boxGeometry args={[0.36, 0.005, 0.04]} />
            <meshStandardMaterial color={style.stripeColor} roughness={0.9} />
          </mesh>
          {/* side stripes */}
          <mesh position={[0.176, 0.0, 0.04]}>
            <boxGeometry args={[0.005, 0.18, 0.04]} />
            <meshStandardMaterial color={style.stripeColor} roughness={0.9} />
          </mesh>
          <mesh position={[-0.176, 0.0, 0.04]}>
            <boxGeometry args={[0.005, 0.18, 0.04]} />
            <meshStandardMaterial color={style.stripeColor} roughness={0.9} />
          </mesh>
          <mesh position={[0.176, 0.0, -0.12]}>
            <boxGeometry args={[0.005, 0.18, 0.04]} />
            <meshStandardMaterial color={style.stripeColor} roughness={0.9} />
          </mesh>
          <mesh position={[-0.176, 0.0, -0.12]}>
            <boxGeometry args={[0.005, 0.18, 0.04]} />
            <meshStandardMaterial color={style.stripeColor} roughness={0.9} />
          </mesh>
        </>
      )}
      {/* head */}
      <mesh position={[0, 0.18, 0.28]}>
        <boxGeometry args={[0.28, 0.24, 0.24]} />
        <meshStandardMaterial color={style.fur} roughness={0.85} />
      </mesh>
      {/* head stripes for tabby */}
      {style.stripes && (
        <>
          <mesh position={[0, 0.305, 0.18]}>
            <boxGeometry args={[0.28, 0.005, 0.03]} />
            <meshStandardMaterial color={style.stripeColor} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.305, 0.28]}>
            <boxGeometry args={[0.28, 0.005, 0.03]} />
            <meshStandardMaterial color={style.stripeColor} roughness={0.9} />
          </mesh>
          {/* forehead M */}
          <mesh position={[-0.04, 0.22, 0.402]}>
            <boxGeometry args={[0.015, 0.06, 0.005]} />
            <meshStandardMaterial color={style.stripeColor} roughness={0.9} />
          </mesh>
          <mesh position={[0.04, 0.22, 0.402]}>
            <boxGeometry args={[0.015, 0.06, 0.005]} />
            <meshStandardMaterial color={style.stripeColor} roughness={0.9} />
          </mesh>
        </>
      )}
      {/* ears — outer */}
      <mesh position={[-0.09, 0.34, 0.28]}>
        <coneGeometry args={[0.05, 0.12, 4]} />
        <meshStandardMaterial color={style.fur} roughness={0.85} />
      </mesh>
      <mesh position={[0.09, 0.34, 0.28]}>
        <coneGeometry args={[0.05, 0.12, 4]} />
        <meshStandardMaterial color={style.fur} roughness={0.85} />
      </mesh>
      {/* ear inner */}
      <mesh position={[-0.09, 0.32, 0.295]} scale={[0.7, 0.7, 0.7]}>
        <coneGeometry args={[0.05, 0.12, 4]} />
        <meshStandardMaterial color={style.earInner} roughness={0.9} />
      </mesh>
      <mesh position={[0.09, 0.32, 0.295]} scale={[0.7, 0.7, 0.7]}>
        <coneGeometry args={[0.05, 0.12, 4]} />
        <meshStandardMaterial color={style.earInner} roughness={0.9} />
      </mesh>
      {/* tail — base + optional contrast tip */}
      <mesh position={[0, 0.05, -0.3]} rotation={[0.5, 0, 0]}>
        <boxGeometry args={[0.06, 0.06, 0.2]} />
        <meshStandardMaterial color={style.fur} roughness={0.85} />
      </mesh>
      {style.tailTip && (
        <mesh
          position={[0, 0.005, -0.39]}
          rotation={[0.5, 0, 0]}
        >
          <boxGeometry args={[0.06, 0.06, 0.12]} />
          <meshStandardMaterial color={style.tailTip} roughness={0.9} />
        </mesh>
      )}
      {/* eyes */}
      {style.wideEyed ? (
        <>
          {/* Wide-eyed, surprised, curious — bigger eyes with white sclera,
              small pupil, and a tiny catch-light dot. Pushed up slightly. */}
          {[-0.085, 0.085].map((x, i) => (
            <group key={i}>
              {/* white sclera */}
              <mesh position={[x, 0.215, 0.4]}>
                <sphereGeometry args={[0.045, 16, 16]} />
                <meshStandardMaterial
                  color="#fafaf2"
                  roughness={0.3}
                  emissive="#fafaf2"
                  emissiveIntensity={0.08}
                />
              </mesh>
              {/* iris */}
              <mesh position={[x, 0.215, 0.428]}>
                <sphereGeometry args={[0.028, 16, 16]} />
                <meshStandardMaterial
                  color={style.eye}
                  roughness={0.25}
                  emissive={style.eye}
                  emissiveIntensity={0.25}
                />
              </mesh>
              {/* small pupil */}
              <mesh position={[x, 0.215, 0.448]}>
                <sphereGeometry args={[0.008, 8, 8]} />
                <meshStandardMaterial color="#050505" roughness={0.2} />
              </mesh>
              {/* catch-light highlight */}
              <mesh position={[x + 0.008, 0.224, 0.453]}>
                <sphereGeometry args={[0.005, 6, 6]} />
                <meshStandardMaterial
                  color="#ffffff"
                  emissive="#ffffff"
                  emissiveIntensity={1}
                />
              </mesh>
            </group>
          ))}
        </>
      ) : (
        <>
          <mesh position={[-0.07, 0.2, 0.402]}>
            <sphereGeometry args={[0.028, 12, 12]} />
            <meshStandardMaterial
              color={style.eye}
              roughness={0.3}
              emissive={style.eye}
              emissiveIntensity={0.15}
            />
          </mesh>
          <mesh position={[0.07, 0.2, 0.402]}>
            <sphereGeometry args={[0.028, 12, 12]} />
            <meshStandardMaterial
              color={style.eye}
              roughness={0.3}
              emissive={style.eye}
              emissiveIntensity={0.15}
            />
          </mesh>
          {/* pupils */}
          <mesh position={[-0.07, 0.2, 0.418]}>
            <sphereGeometry args={[0.012, 8, 8]} />
            <meshStandardMaterial color="#0a0a0a" roughness={0.2} />
          </mesh>
          <mesh position={[0.07, 0.2, 0.418]}>
            <sphereGeometry args={[0.012, 8, 8]} />
            <meshStandardMaterial color="#0a0a0a" roughness={0.2} />
          </mesh>
        </>
      )}
      {/* tiny pink nose */}
      <mesh position={[0, 0.14, 0.408]}>
        <boxGeometry args={[0.03, 0.02, 0.012]} />
        <meshStandardMaterial color="#e68d8d" roughness={0.7} />
      </mesh>
      {/* legs */}
      {[
        [-0.12, -0.18, 0.15],
        [0.12, -0.18, 0.15],
        [-0.12, -0.18, -0.15],
        [0.12, -0.18, -0.15],
      ].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]}>
          <boxGeometry args={[0.07, 0.16, 0.07]} />
          <meshStandardMaterial color={style.fur} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function RobotArm({
  state,
  targetRef,
}: {
  state: SceneState;
  targetRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const baseRef = useRef<THREE.Group>(null);
  const shoulderRef = useRef<THREE.Group>(null);
  const elbowRef = useRef<THREE.Group>(null);
  const wristRef = useRef<THREE.Group>(null);
  const clawRef = useRef<THREE.Group>(null);

  const upperArm = 2.0;
  const forearm = 1.8;
  const hand = 0.55;

  useFrame(() => {
    if (
      !shoulderRef.current ||
      !elbowRef.current ||
      !wristRef.current ||
      !baseRef.current ||
      !clawRef.current
    )
      return;

    const armBase = new THREE.Vector3(0, 0.6, 0);

    // Update claw world position FIRST so we can use it for pickup/carry logic
    clawRef.current.getWorldPosition(state.clawWorldRef.current);

    const held = state.catchHeldRef.current;

    // Decide arm target with a locked-on target cat (set on press, kept until release/catch)
    let chosenTarget: THREE.Vector3;
    let reaching = false; // true when actively descending toward a cat

    if (held) {
      const carriedId = state.carriedIdRef.current;
      if (carriedId !== null) {
        // Carrying a cat — lift it up to a "hold" pose
        chosenTarget = new THREE.Vector3(0, 2.3, 0.9);
      } else {
        // Lock onto a target cat if we don't have one.
        // Prefer the closest walking cat that ISN'T the one we just dropped.
        if (state.targetCatIdRef.current === null) {
          const lastId = state.lastCarriedIdRef.current;
          let best: Cat | null = null;
          let bestDist = Infinity;
          let fallbackBest: Cat | null = null;
          let fallbackDist = Infinity;
          state.catsRef.current.forEach((c) => {
            if (c.state !== "walking") return;
            const d = c.pos.distanceTo(armBase);
            if (c.id === lastId) {
              if (d < fallbackDist) {
                fallbackBest = c;
                fallbackDist = d;
              }
              return;
            }
            if (d < bestDist) {
              best = c;
              bestDist = d;
            }
          });
          const chosen = best ?? fallbackBest;
          if (chosen) state.targetCatIdRef.current = (chosen as Cat).id;
        }

        // Follow the locked cat
        const targetCat =
          state.targetCatIdRef.current !== null
            ? state.catsRef.current.find(
                (c) => c.id === state.targetCatIdRef.current
              )
            : undefined;

        if (targetCat && targetCat.state === "walking") {
          // Aim the wrist above the cat — the claw hangs below the wrist, so
          // offsetting upward makes the claw land ON the cat.
          chosenTarget = targetCat.pos
            .clone()
            .add(new THREE.Vector3(0, 0.45, 0));
          reaching = true;
        } else {
          // No reachable cat — hover in an idle "ready" pose
          chosenTarget = new THREE.Vector3(0, 2.3, 0.9);
          state.targetCatIdRef.current = null;
        }
      }
    } else {
      // Idle pose, slightly raised
      chosenTarget = new THREE.Vector3(0, 2.6, 1.0);
    }

    // Lerp toward target — slower while reaching so the pickup feels deliberate.
    const lerpRate = reaching ? 0.16 : 0.1;
    targetRef.current.lerp(chosenTarget, lerpRate);

    const target = targetRef.current;
    const dx = target.x - armBase.x;
    const dy = target.y - armBase.y;
    const dz = target.z - armBase.z;

    const yaw = Math.atan2(dx, dz);
    // Shortest-path yaw: normalize delta into [-π, π]
    let yawDelta = yaw - baseRef.current.rotation.y;
    while (yawDelta > Math.PI) yawDelta -= 2 * Math.PI;
    while (yawDelta < -Math.PI) yawDelta += 2 * Math.PI;
    baseRef.current.rotation.y += yawDelta * (held ? 0.12 : 0.08);

    const planar = Math.sqrt(dx * dx + dz * dz);
    const dist = Math.min(Math.sqrt(planar * planar + dy * dy), upperArm + forearm - 0.01);
    const a1 = upperArm;
    const a2 = forearm;
    const cosElbow = (a1 * a1 + a2 * a2 - dist * dist) / (2 * a1 * a2);
    const elbowAngle = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosElbow)));
    const cosShoulder = (a1 * a1 + dist * dist - a2 * a2) / (2 * a1 * dist);
    const shoulderRaise =
      Math.atan2(dy, planar) + Math.acos(Math.max(-1, Math.min(1, cosShoulder)));

    // Upper arm starts pointing in local +Y. To make it tilt to angle
    // shoulderRaise (above horizontal) we rotate by π/2 - shoulderRaise around X.
    const shoulderTarget = Math.PI / 2 - shoulderRaise;
    const rotRate = held ? 0.14 : 0.1;
    shoulderRef.current.rotation.x +=
      (shoulderTarget - shoulderRef.current.rotation.x) * rotRate;
    elbowRef.current.rotation.x +=
      (elbowAngle - elbowRef.current.rotation.x) * rotRate;
    wristRef.current.rotation.x += (-0.2 - wristRef.current.rotation.x) * 0.1;
    baseRef.current.rotation.y += 0; // (yaw already nudged above)

    // Claw closes when carrying or attempting to grab
    const wantClawClosed =
      held && (state.carriedIdRef.current !== null || true);
    const wanted = wantClawClosed ? 0.55 : 0;
    clawRef.current.rotation.z += (wanted - clawRef.current.rotation.z) * 0.12;

    // Pickup logic: when holding and no cat carried yet, grab the target cat
    // (or any cat in range, in case another one wanders into the claw)
    if (held && state.carriedIdRef.current === null) {
      const clawPos = state.clawWorldRef.current;
      const targetId = state.targetCatIdRef.current;
      const ordered = targetId !== null
        ? [...state.catsRef.current].sort((a, b) =>
            a.id === targetId ? -1 : b.id === targetId ? 1 : 0
          )
        : state.catsRef.current;
      for (const c of ordered) {
        if (c.state !== "walking") continue;
        if (c.pos.distanceTo(clawPos) < PICKUP_RADIUS) {
          c.state = "carried";
          state.carriedIdRef.current = c.id;
          state.targetCatIdRef.current = null;
          state.setIsCarrying(true);
          state.setCarriedName(CAT_STYLES[c.styleIndex]?.name ?? null);
          break;
        }
      }
    }
  });

  return (
    <group ref={baseRef} position={[0, 0, 0]}>
      {/* base plate */}
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.55, 0.65, 0.16, 32]} />
        <meshStandardMaterial color={ARM_WHITE} roughness={0.4} metalness={0.1} />
      </mesh>
      {/* base accent ring */}
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.56, 0.56, 0.02, 32]} />
        <meshStandardMaterial color={ARM_DARK} roughness={0.5} metalness={0.2} />
      </mesh>
      {/* column / rotating base */}
      <mesh position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.28, 0.32, 0.36, 24]} />
        <meshStandardMaterial color={ARM_WHITE} roughness={0.35} metalness={0.05} />
      </mesh>
      {/* shoulder joint dome */}
      <mesh position={[0, 0.6, 0]}>
        <sphereGeometry args={[0.24, 24, 24]} />
        <meshStandardMaterial color={ARM_JOINT} roughness={0.4} metalness={0.15} />
      </mesh>
      <group ref={shoulderRef} position={[0, 0.6, 0]}>
        <ArmSegment position={[0, 0, 0]} length={upperArm} thickness={0.17} />
        <group ref={elbowRef} position={[0, upperArm, 0]}>
          <ArmSegment position={[0, 0, 0]} length={forearm} thickness={0.14} />
          <group ref={wristRef} position={[0, forearm, 0]}>
            <ArmSegment position={[0, 0, 0]} length={hand} thickness={0.11} />
            <group ref={clawRef} position={[0, hand, 0]}>
              {/* claw mount */}
              <mesh position={[0, 0.02, 0]}>
                <cylinderGeometry args={[0.09, 0.09, 0.06, 16]} />
                <meshStandardMaterial color={ARM_JOINT} roughness={0.4} metalness={0.15} />
              </mesh>
              {/* gripper fingers — white with dark tips */}
              <mesh position={[0.07, 0.14, 0]} rotation={[0, 0, -0.3]}>
                <boxGeometry args={[0.035, 0.22, 0.06]} />
                <meshStandardMaterial color={ARM_WHITE} roughness={0.3} metalness={0.1} />
              </mesh>
              <mesh position={[-0.07, 0.14, 0]} rotation={[0, 0, 0.3]}>
                <boxGeometry args={[0.035, 0.22, 0.06]} />
                <meshStandardMaterial color={ARM_WHITE} roughness={0.3} metalness={0.1} />
              </mesh>
              {/* dark grip pads at the finger tips */}
              <mesh position={[0.105, 0.235, 0]} rotation={[0, 0, -0.3]}>
                <boxGeometry args={[0.045, 0.04, 0.07]} />
                <meshStandardMaterial color={ARM_DARK} roughness={0.6} metalness={0.05} />
              </mesh>
              <mesh position={[-0.105, 0.235, 0]} rotation={[0, 0, 0.3]}>
                <boxGeometry args={[0.045, 0.04, 0.07]} />
                <meshStandardMaterial color={ARM_DARK} roughness={0.6} metalness={0.05} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

function makePlaidTexture(): THREE.Texture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  // Cream base — warm and easy on the eyes
  ctx.fillStyle = "#ede0c4";
  ctx.fillRect(0, 0, size, size);

  // Wide dusty-rose bands (warm muted red, semi-transparent for layering)
  ctx.fillStyle = "rgba(178, 88, 76, 0.45)";
  const wide = 48;
  for (let i = 0; i < size; i += wide * 2) {
    ctx.fillRect(i, 0, wide, size);
  }
  for (let j = 0; j < size; j += wide * 2) {
    ctx.fillRect(0, j, size, wide);
  }

  // Thin dark-brown grid lines
  ctx.strokeStyle = "rgba(70, 42, 26, 0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i < size; i += wide) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Thin cream-white accent lines for the classic woven look
  ctx.strokeStyle = "rgba(252, 246, 226, 0.55)";
  ctx.lineWidth = 1;
  for (let i = wide / 2; i < size; i += wide) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.anisotropy = 4;
  return tex;
}

function Floor() {
  const tex = useMemo(() => makePlaidTexture(), []);
  return (
    <group position={[0, FLOOR_Y, 0]}>
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
    </group>
  );
}

function Simulation({ state }: { state: SceneState }) {
  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const gravity = -9.8;
    const now = performance.now();
    const carriedId = state.carriedIdRef.current;
    const held = state.catchHeldRef.current;

    // If user just released the button, drop carried cat and clear any lock-on
    if (!held) {
      state.targetCatIdRef.current = null;
      if (carriedId !== null) {
        const c = state.catsRef.current.find((cat) => cat.id === carriedId);
        if (c) {
          c.state = "falling";
          c.vel.set(0, 0.2, 0); // gentle drop, mostly gravity
          c.spin.set(
            (Math.random() - 0.5) * 0.6,
            0,
            (Math.random() - 0.5) * 0.6
          );
        }
        // Remember which cat we just had — the arm will skip them next time
        state.lastCarriedIdRef.current = carriedId;
        state.carriedIdRef.current = null;
        state.setIsCarrying(false);
        state.setCarriedName(null);
      }
    }

    state.catsRef.current.forEach((c) => {
      if (c.state === "carried") {
        // Glue to claw, with slight dangle below it
        const target = state.clawWorldRef.current
          .clone()
          .add(new THREE.Vector3(0, -0.25, 0));
        c.pos.lerp(target, 0.25);
        c.vel.set(0, 0, 0);
        // Subtle pendulum sway (no full spin) — settles to mostly upright
        const swayZ = Math.sin(now * 0.003) * 0.08;
        const swayX = Math.cos(now * 0.0025) * 0.05;
        c.rot.z += (swayZ - c.rot.z) * 0.12;
        c.rot.x += (swayX - c.rot.x) * 0.12;
        // Keep its facing direction stable (don't spin)
      } else if (c.state === "falling") {
        c.vel.y += gravity * dt;
        c.pos.x += c.vel.x * dt;
        c.pos.y += c.vel.y * dt;
        c.pos.z += c.vel.z * dt;
        // tumble while falling, but more gently
        c.rot.x += c.spin.x * dt;
        c.rot.y += c.spin.y * dt;
        c.rot.z += c.spin.z * dt;
        // damp spin so they don't tumble forever
        c.spin.multiplyScalar(1 - 1.5 * dt);
        if (c.pos.y <= CAT_BASE_Y) {
          // Land: snap to floor, reset rotation cleanly, resume walking
          c.pos.y = CAT_BASE_Y;
          c.vel.set(0, 0, 0);
          c.spin.set(0, 0, 0);
          c.state = "walking";
          c.walkAngle = Math.random() * Math.PI * 2;
          c.walkSpeed = 0.25 + Math.random() * 0.2;
          // Push out of arm base if landed inside it
          const dB = Math.sqrt(c.pos.x * c.pos.x + c.pos.z * c.pos.z);
          if (dB < ARM_AVOID_RADIUS + 0.05) {
            const ang = dB < 0.001 ? 0 : Math.atan2(c.pos.x, c.pos.z);
            const r = ARM_AVOID_RADIUS + 0.1;
            c.pos.x = Math.sin(ang) * r;
            c.pos.z = Math.cos(ang) * r;
            c.walkAngle = ang; // face outward
          }
          c.rot.set(0, c.walkAngle, 0);
          c.bobPhase = 0;
          // Briefly sit after landing, looking around
          c.behavior = "sit";
          c.behaviorUntil = now + 800 + Math.random() * 800;
          c.lookPhase = Math.random() * Math.PI * 2;
        }
      } else {
        // -- WALKING STATE — cat-like behavior --
        const isTargeted = state.targetCatIdRef.current === c.id;

        // Decide the next behavior chunk when the current one expires
        if (!isTargeted && now > c.behaviorUntil) {
          const roll = Math.random();
          if (roll < 0.5) {
            // saunter — easy walk in a new-ish direction
            c.behavior = "saunter";
            c.walkAngle += (Math.random() - 0.5) * 1.4;
            c.walkSpeed = 0.45 + Math.random() * 0.35;
            c.behaviorUntil = now + 900 + Math.random() * 1400;
          } else if (roll < 0.85) {
            // zoomies — short fast trot (much more frequent now)
            c.behavior = "zoomies";
            c.walkAngle += (Math.random() - 0.5) * 1.2;
            c.walkSpeed = 1.4 + Math.random() * 0.9;
            c.behaviorUntil = now + 500 + Math.random() * 700;
          } else {
            // sit — short pause and look around (rare and brief)
            c.behavior = "sit";
            c.behaviorUntil = now + 600 + Math.random() * 700;
            c.lookPhase = Math.random() * Math.PI * 2;
          }
        }

        // Compute movement speed for this frame
        let speed = c.walkSpeed;
        if (isTargeted) speed = 0; // frozen when the arm has locked on
        else if (c.behavior === "sit") speed = 0;

        if (speed > 0) {
          const stepX = Math.sin(c.walkAngle) * speed * dt;
          const stepZ = Math.cos(c.walkAngle) * speed * dt;
          const nextX = c.pos.x + stepX;
          const nextZ = c.pos.z + stepZ;
          // Predict wall bounce / arm avoidance before moving
          const nextDistToBase = Math.sqrt(nextX * nextX + nextZ * nextZ);
          if (nextDistToBase < ARM_AVOID_RADIUS) {
            // Veer away from the arm base
            c.walkAngle = Math.atan2(c.pos.x, c.pos.z) + (Math.random() - 0.5) * 0.6;
          } else if (Math.abs(nextX) > BOUND_X) {
            c.walkAngle = -c.walkAngle + Math.PI + (Math.random() - 0.5) * 0.3;
          } else if (Math.abs(nextZ) > BOUND_Z) {
            c.walkAngle = -c.walkAngle + (Math.random() - 0.5) * 0.3;
          } else {
            c.pos.x = nextX;
            c.pos.z = nextZ;
          }
        }

        // SOLID COLLISION with arm base — push out if somehow inside
        const distToBase = Math.sqrt(c.pos.x * c.pos.x + c.pos.z * c.pos.z);
        if (distToBase < ARM_AVOID_RADIUS) {
          const safeR = ARM_AVOID_RADIUS + 0.01;
          if (distToBase < 0.001) {
            // exactly at origin somehow — push to a random side
            c.pos.x = safeR;
            c.pos.z = 0;
          } else {
            const scale = safeR / distToBase;
            c.pos.x *= scale;
            c.pos.z *= scale;
          }
          // also reflect walking direction outward
          c.walkAngle = Math.atan2(c.pos.x, c.pos.z);
        }

        // Facing direction
        if (c.behavior === "sit" && !isTargeted) {
          // Slowly turn the head while sitting (cat looking around)
          c.lookPhase += dt * 0.8;
          const lookOffset = Math.sin(c.lookPhase) * 0.6; // ~±35°
          let rotDelta = c.walkAngle + lookOffset - c.rot.y;
          while (rotDelta > Math.PI) rotDelta -= 2 * Math.PI;
          while (rotDelta < -Math.PI) rotDelta += 2 * Math.PI;
          c.rot.y += rotDelta * 0.05;
        } else {
          // Walking — face the walking direction (shortest path)
          let rotDelta = c.walkAngle - c.rot.y;
          while (rotDelta > Math.PI) rotDelta -= 2 * Math.PI;
          while (rotDelta < -Math.PI) rotDelta += 2 * Math.PI;
          c.rot.y += rotDelta * 0.15;
        }

        // smoothly relax pitch/roll back to 0 (helps after landing)
        c.rot.x *= 1 - 4 * dt;
        c.rot.z *= 1 - 4 * dt;

        // Bobbing: tied to actual movement speed (no bob when sitting)
        if (speed > 0.05) {
          c.bobPhase += dt * (6 + speed * 2);
          c.pos.y = CAT_BASE_Y + Math.abs(Math.sin(c.bobPhase)) * 0.04;
        } else {
          // Settle to ground when sitting
          c.pos.y += (CAT_BASE_Y - c.pos.y) * 0.2;
        }
      }
    });

    // -- Cat-vs-cat collision pass --
    // After all per-cat updates, push overlapping pairs apart and nudge them
    // to walk around each other.
    const cats = state.catsRef.current;
    for (let i = 0; i < cats.length; i++) {
      const a = cats[i];
      if (a.state !== "walking") continue;
      for (let j = i + 1; j < cats.length; j++) {
        const b = cats[j];
        if (b.state !== "walking") continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const d = Math.sqrt(dx * dx + dz * dz);
        if (d < CAT_MIN_DIST && d > 0.0001) {
          const overlap = (CAT_MIN_DIST - d) / 2;
          const nx = dx / d;
          const nz = dz / d;
          // Push apart along the contact normal
          a.pos.x -= nx * overlap;
          a.pos.z -= nz * overlap;
          b.pos.x += nx * overlap;
          b.pos.z += nz * overlap;
          // Make each one steer outward so they don't keep bumping
          // (only nudge if they're actively walking toward each other)
          const aHead = new THREE.Vector2(Math.sin(a.walkAngle), Math.cos(a.walkAngle));
          const bHead = new THREE.Vector2(Math.sin(b.walkAngle), Math.cos(b.walkAngle));
          const towardB = aHead.x * nx + aHead.y * nz;
          const towardA = bHead.x * -nx + bHead.y * -nz;
          if (towardB > 0) {
            a.walkAngle = Math.atan2(-nx, -nz) + (Math.random() - 0.5) * 0.4;
          }
          if (towardA > 0) {
            b.walkAngle = Math.atan2(nx, nz) + (Math.random() - 0.5) * 0.4;
          }
        }
      }
      // Re-check arm-base after the collision push (cat may have been shoved inward)
      if (a.state === "walking") {
        const dB = Math.sqrt(a.pos.x * a.pos.x + a.pos.z * a.pos.z);
        if (dB < ARM_AVOID_RADIUS && dB > 0.0001) {
          const scale = (ARM_AVOID_RADIUS + 0.01) / dB;
          a.pos.x *= scale;
          a.pos.z *= scale;
        }
      }
    }
  });
  return null;
}

function CatList({
  catsRef,
  tick,
}: {
  catsRef: React.MutableRefObject<Cat[]>;
  tick: number;
}) {
  void tick;
  return (
    <>
      {catsRef.current.map((cat) => (
        <CatMesh key={cat.id} cat={cat} />
      ))}
    </>
  );
}

function makeCat(id: number, styleIndex: number): Cat {
  // spread cats around the playable area
  const angle = (id / 4) * Math.PI * 2 + Math.random() * 0.5;
  const r = 1.3 + Math.random() * 0.9;
  const x = Math.sin(angle) * r;
  const z = Math.cos(angle) * r;
  const walkAngle = angle + Math.PI + (Math.random() - 0.5) * 0.8;
  return {
    id,
    styleIndex,
    pos: new THREE.Vector3(x, CAT_BASE_Y, z),
    vel: new THREE.Vector3(),
    rot: new THREE.Euler(0, walkAngle, 0),
    spin: new THREE.Vector3(),
    state: "walking",
    behavior: "saunter",
    behaviorUntil: performance.now() + 1500 + Math.random() * 2000,
    walkAngle,
    walkSpeed: 0.25 + Math.random() * 0.2,
    bobPhase: Math.random() * Math.PI * 2,
    lookPhase: Math.random() * Math.PI * 2,
  };
}

export default function RobotArmScene() {
  const catsRef = useRef<Cat[]>([]);
  const [tick, setTick] = useState(0);
  const [catchHeld, setCatchHeld] = useState(false);
  const [isCarrying, setIsCarrying] = useState(false);
  const [carriedName, setCarriedName] = useState<string | null>(null);
  const catchHeldRef = useRef(false);
  catchHeldRef.current = catchHeld;
  const carriedIdRef = useRef<number | null>(null);
  const targetCatIdRef = useRef<number | null>(null);
  const lastCarriedIdRef = useRef<number | null>(null);
  const clawWorldRef = useRef(new THREE.Vector3(0, 3.6, 0));
  const targetRef = useRef(new THREE.Vector3(0, 2.6, 1.0));

  // Spawn the resident cats once on mount — one of each style
  useEffect(() => {
    if (catsRef.current.length === 0) {
      catsRef.current = CAT_STYLES.map((_, i) => makeCat(i, i));
      setTick((t) => t + 1);
    }
  }, []);

  // Publish status to the shared store so other components can show it
  useEffect(() => {
    if (isCarrying) {
      setArmStatus({ kind: "HOLDING", catName: carriedName });
    } else if (catchHeld) {
      setArmStatus({ kind: "GRASP", catName: null });
    } else {
      setArmStatus({ kind: "IDLE", catName: null });
    }
  }, [catchHeld, isCarrying, carriedName]);

  const sceneState: SceneState = useMemo(
    () => ({
      catsRef,
      clawWorldRef,
      catchHeldRef,
      carriedIdRef,
      targetCatIdRef,
      lastCarriedIdRef,
      setIsCarrying,
      setCarriedName,
      bumpRender: () => setTick((t) => t + 1),
    }),
    []
  );

  return (
    <div className="relative w-full h-[400px] sm:h-[480px] overflow-hidden bg-[#d8d4cf] border-3d">

      <Canvas
        camera={{ position: [5.6, 4.2, 9.2], fov: 40 }}
        dpr={1}
        gl={{ antialias: true, alpha: false, powerPreference: "default" }}
      >
        <color attach="background" args={["#f5efe3"]} />
        <fog attach="fog" args={["#f5efe3", 18, 36]} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[5, 8, 5]} intensity={1.25} />
        <pointLight position={[-4, 3, -3]} intensity={0.35} color="#fff4d6" />

        <Floor />
        <RobotArm state={sceneState} targetRef={targetRef} />
        <Simulation state={sceneState} />
        <CatList catsRef={catsRef} tick={tick} />
      </Canvas>

      {/* Control panel — single red Catch button on the left */}
      <div className="absolute bottom-0 left-0 right-0 z-10 bg-muted inner-card-grey-muted px-4 py-3 flex justify-start items-center border-t border-[#a09890]">
        <button
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setCatchHeld(true);
          }}
          onPointerUp={(e) => {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
            setCatchHeld(false);
          }}
          onPointerCancel={() => setCatchHeld(false)}
          onMouseDown={() => setCatchHeld(true)}
          onMouseUp={() => setCatchHeld(false)}
          className="group flex items-center gap-3 select-none"
          aria-label="Catch a cat (hold)"
        >
          <div
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-b from-[#ef2c3d] to-[#a8121f] border-2 border-[#5a0a14] shadow-[inset_0_-3px_0_rgba(0,0,0,0.35),0_4px_0_rgba(0,0,0,0.5)] transition-all ${
              catchHeld
                ? "shadow-[inset_0_-1px_0_rgba(0,0,0,0.35),0_1px_0_rgba(0,0,0,0.5)] translate-y-[3px]"
                : ""
            }`}
          />
          <div className="flex flex-col items-start text-left">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#3a3632] text-left">
              Catch
            </span>
            <span className="text-[11px] sm:text-xs uppercase tracking-wider text-[#3a3632] font-medium text-left">
              hold to grasp · release to drop
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}
