import React, { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";

export const MAX_GRAPHITE_DUST_PARTICLES = 48;

export interface GraphiteDustParticle {
  active: boolean;
  age: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  opacity: number;
  peakOpacity: number;
  seed: number;
}

export interface GraphiteDustPoolState {
  particles: GraphiteDustParticle[];
  emitAccumulator: number;
  spawnCounter: number;
  activeCount: number;
}

export interface StepGraphiteDustParams {
  dtSeconds: number;
  playing: boolean;
  movementSpeed: number;
  tipPosition: { x: number; y: number; z: number };
  tipTangent?: { x: number; y: number; z?: number };
  contactPressure?: number;
}

function deterministicDustHash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Creates a pre-allocated, zero-GC particle pool for the ambient graphite dust system.
 */
export function createGraphiteDustPool(
  capacity = MAX_GRAPHITE_DUST_PARTICLES
): GraphiteDustPoolState {
  const count = Math.max(8, capacity);
  const particles: GraphiteDustParticle[] = [];
  for (let i = 0; i < count; i++) {
    particles.push({
      active: false,
      age: 0,
      maxLife: 1.2,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      opacity: 0,
      peakOpacity: 0.3,
      seed: i * 1.6180339,
    });
  }
  return {
    particles,
    emitAccumulator: 0,
    spawnCounter: 0,
    activeCount: 0,
  };
}

/**
 * Steps the ambient graphite dust particle system:
 * - Emits subtle, slow-moving graphite dust particles from the active pencil tip when drawing.
 * - Emission rate and initial dispersion scale gently with `movementSpeed` and `contactPressure`.
 * - Each particle drifts slowly behind/above the nib with subtle air-current curl and fades smoothly.
 */
export function stepGraphiteDustPool(
  pool: GraphiteDustPoolState,
  params: StepGraphiteDustParams
): GraphiteDustPoolState {
  const {
    dtSeconds,
    playing,
    movementSpeed,
    tipPosition,
    tipTangent = { x: 1, y: 0, z: 0 },
    contactPressure = 1.0,
  } = params;

  const dt = Math.max(0.001, Math.min(0.15, dtSeconds));
  const isDrawing = playing && movementSpeed > 0.02;

  // Emission rate: ~12-26 subtle dust motes per second depending on movement speed and nib pressure
  if (isDrawing) {
    const clampedSpeed = Math.min(4.5, Math.max(0.25, movementSpeed));
    const emitRate =
      (10.0 + clampedSpeed * 3.8) * Math.max(0.8, contactPressure);
    pool.emitAccumulator += dt * emitRate;
  }

  const maxSpawnThisStep = 4;
  let spawnedThisStep = 0;

  while (pool.emitAccumulator >= 1.0 && spawnedThisStep < maxSpawnThisStep) {
    pool.emitAccumulator -= 1.0;
    spawnedThisStep += 1;

    // Find an inactive slot or recycle the oldest particle
    let targetSlot: GraphiteDustParticle | null = null;
    let oldestSlot = pool.particles[0];
    let maxRatio = -1;

    for (let i = 0; i < pool.particles.length; i++) {
      const p = pool.particles[i];
      if (!p.active) {
        targetSlot = p;
        break;
      }
      const ratio = p.age / Math.max(0.1, p.maxLife);
      if (ratio > maxRatio) {
        maxRatio = ratio;
        oldestSlot = p;
      }
    }

    const slot = targetSlot ?? oldestSlot;
    pool.spawnCounter += 1;
    const sc = pool.spawnCounter;

    const r1 = deterministicDustHash(sc * 1.13);
    const r2 = deterministicDustHash(sc * 2.47 + 7.1);
    const r3 = deterministicDustHash(sc * 3.89 + 19.3);
    const r4 = deterministicDustHash(sc * 5.17 + 41.9);

    // Spawn tightly around the active pencil tip nib contact zone
    const offsetAlong = -(r1 * 0.028);
    const offsetNormal = (r2 - 0.5) * 0.024;
    const tx = tipTangent.x || 1;
    const ty = tipTangent.y || 0;
    const nx = -ty;
    const ny = tx;

    slot.active = true;
    slot.age = 0;
    slot.maxLife = 0.85 + r3 * 0.75; // 0.85s .. 1.60s slow ambient lifetime
    slot.x = tipPosition.x + tx * offsetAlong + nx * offsetNormal;
    slot.y = tipPosition.y + ty * offsetAlong + ny * offsetNormal + 0.004;
    slot.z = tipPosition.z + 0.008 + r4 * 0.012;

    // Subtle, slow-moving drift away from the moving pencil nib + gentle upward thermal/air loft
    const speedScale = 0.65 + Math.min(1.6, movementSpeed * 0.22);
    slot.vx = (-tx * (0.045 + r1 * 0.055) + (r2 - 0.5) * 0.035) * speedScale;
    slot.vy = (0.018 + r3 * 0.042 - ty * 0.02) * speedScale;
    slot.vz = (0.006 + r4 * 0.014) * speedScale;

    slot.peakOpacity = Math.min(
      0.48,
      Math.max(0.18, (0.22 + r1 * 0.18) * Math.max(0.85, contactPressure))
    );
    slot.opacity = 0.02;
    slot.seed = sc * 0.73;
  }

  let activeCount = 0;
  for (let i = 0; i < pool.particles.length; i++) {
    const p = pool.particles[i];
    if (!p.active) continue;

    p.age += dt;
    if (p.age >= p.maxLife) {
      p.active = false;
      p.opacity = 0;
      continue;
    }

    activeCount += 1;
    const lifeNorm = p.age / p.maxLife;

    // Slow viscous air damping + micro-turbulence curl + gentle gravitational settling
    const curlX = Math.sin(p.age * 4.2 + p.seed) * 0.012;
    const curlY =
      Math.cos(p.age * 3.6 + p.seed * 1.3) * 0.009 - 0.014 * lifeNorm;

    p.vx *= Math.pow(0.45, dt);
    p.vy *= Math.pow(0.52, dt);
    p.vz *= Math.pow(0.5, dt);

    p.x += (p.vx + curlX) * dt;
    p.y += (p.vy + curlY) * dt;
    p.z += p.vz * dt;

    // Smooth bell-shaped envelope: quick 18% fade-in, soft lingering fade-out
    const fadeIn = lifeNorm < 0.18 ? lifeNorm / 0.18 : 1.0;
    const fadeOut =
      lifeNorm > 0.18 ? Math.pow(1.0 - (lifeNorm - 0.18) / 0.82, 1.35) : 1.0;
    p.opacity = Number((p.peakOpacity * fadeIn * fadeOut).toFixed(4));
  }

  pool.activeCount = activeCount;
  return pool;
}

/**
 * Generates a soft radial graphite dust speck sprite texture for `THREE.PointsMaterial`.
 */
function createGraphiteDustSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const cx = size * 0.5;
  const cy = size * 0.5;
  const grad = ctx.createRadialGradient(cx, cy, 1.5, cx, cy, size * 0.46);
  grad.addColorStop(0.0, "rgba(255, 255, 255, 1.0)");
  grad.addColorStop(0.42, "rgba(240, 238, 234, 0.72)");
  grad.addColorStop(0.78, "rgba(215, 212, 206, 0.22)");
  grad.addColorStop(1.0, "rgba(200, 196, 190, 0.0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface GraphiteDustParticlesProps {
  parentGroup: THREE.Group | null;
  tipPosition: THREE.Vector3;
  tipTangent: THREE.Vector3;
  contactPressure: number;
  playing: boolean;
  movementSpeed: number;
  theme?: "light" | "dark";
}

/**
 * Ambient Graphite Dust Particle System mounted inside `SketchScene`:
 * Emits subtle, slow-moving graphite dust particles from the active pencil tip
 * to emphasize the physical drawing process without GC allocations.
 */
export const GraphiteDustParticles: React.FC<GraphiteDustParticlesProps> = ({
  parentGroup,
  tipPosition,
  tipTangent,
  contactPressure,
  playing,
  movementSpeed,
  theme = "light",
}) => {
  const poolRef = useRef<GraphiteDustPoolState>(
    createGraphiteDustPool(MAX_GRAPHITE_DUST_PARTICLES)
  );
  const pointsGeoRef = useRef<THREE.BufferGeometry | null>(null);
  const pointsMatRef = useRef<THREE.PointsMaterial | null>(null);
  const lastStepTimeRef = useRef<number>(performance.now());

  useEffect(() => {
    if (!parentGroup) return;

    const capacity = MAX_GRAPHITE_DUST_PARTICLES;
    const positions = new Float32Array(capacity * 3);
    const colors = new Float32Array(capacity * 4);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 4));
    pointsGeoRef.current = geo;

    const spriteTex = createGraphiteDustSpriteTexture();
    const mat = new THREE.PointsMaterial({
      name: "GraphiteDustPointsMaterial",
      size: 0.034,
      sizeAttenuation: true,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    pointsMatRef.current = mat;

    const points = new THREE.Points(geo, mat);
    points.name = "GraphiteDustParticleSystem";
    points.renderOrder = 6;
    points.frustumCulled = false;
    parentGroup.add(points);

    return () => {
      parentGroup.remove(points);
      geo.dispose();
      mat.dispose();
      spriteTex.dispose();
    };
  }, [parentGroup]);

  useLayoutEffect(() => {
    const geo = pointsGeoRef.current;
    if (!geo) return;

    const now = performance.now();
    const rawDt = (now - lastStepTimeRef.current) / 1000;
    lastStepTimeRef.current = now;
    const dt = Math.min(0.08, Math.max(1 / 60, rawDt || 1 / 24));

    const pool = stepGraphiteDustPool(poolRef.current, {
      dtSeconds: dt,
      playing,
      movementSpeed,
      tipPosition,
      tipTangent,
      contactPressure,
    });

    const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
    const colAttr = geo.getAttribute("color") as THREE.BufferAttribute;

    // Charcoal speck tint in light mode (#282422), silvery graphite mote tint in dark mode (#d6d0c6)
    const baseR = theme === "dark" ? 0.84 : 0.16;
    const baseG = theme === "dark" ? 0.81 : 0.14;
    const baseB = theme === "dark" ? 0.78 : 0.13;

    for (let i = 0; i < pool.particles.length; i++) {
      const p = pool.particles[i];
      if (p.active && p.opacity > 0.005) {
        posAttr.setXYZ(i, p.x, p.y, p.z);
        colAttr.setXYZW(i, baseR, baseG, baseB, p.opacity);
      } else {
        posAttr.setXYZ(i, 0, -999, 0);
        colAttr.setXYZW(i, baseR, baseG, baseB, 0);
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }, [tipPosition, tipTangent, contactPressure, playing, movementSpeed, theme]);

  return null;
};

export default GraphiteDustParticles;
