import * as THREE from "three";
import {
  clamp,
  PARTICLE_COUNT,
  SIGNAL_SPECS,
  type MeshSignalId,
  type ParticleTarget3D,
  type SignalSampleContext,
} from "./meshSignals";

export interface MeshPalette {
  crestColor: readonly [number, number, number];
  troughColor: readonly [number, number, number];
  warmColor: readonly [number, number, number];
}

export const DARK_MESH_PALETTE: MeshPalette = {
  // Reference 3-stop palette: cream #f1eee8, sand #bda58d, warm amber #d4743c
  crestColor: [241, 238, 232],
  troughColor: [189, 165, 141],
  warmColor: [212, 116, 60],
};

export const LIGHT_MESH_PALETTE: MeshPalette = {
  crestColor: [22, 20, 18],
  troughColor: [110, 92, 73],
  warmColor: [186, 78, 24],
};

interface MeshEngineOptions {
  canvas: HTMLCanvasElement;
  initialSignal: MeshSignalId;
  getPalette: () => MeshPalette;
  reducedMotion: boolean;
}

const STATIC_PREVIEW_TIME = 0.85;
const MORPH_RATE = 4.2;
const CAMERA_Z = 5.1;
const CAMERA_FOV = 40;

const VERTEX_SHADER = /* glsl */ `
  attribute float aIntensity;
  attribute float aWarmth;
  attribute float aAlpha;
  attribute float aScale;

  uniform float uPixelRatio;
  uniform float uBaseSize;
  uniform float uCameraZ;

  varying float vIntensity;
  varying float vWarmth;
  varying float vAlpha;

  void main() {
    vIntensity = aIntensity;
    vWarmth = aWarmth;
    vAlpha = aAlpha;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = uBaseSize * aScale * uPixelRatio * (uCameraZ / max(-mvPosition.z, 0.5));
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uCrestColor;
  uniform vec3 uTroughColor;
  uniform vec3 uWarmColor;

  varying float vIntensity;
  varying float vWarmth;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;
    float softEdge = 1.0 - smoothstep(0.26, 0.5, dist);
    vec3 baseColor = mix(uTroughColor, uCrestColor, clamp(vIntensity, 0.0, 1.0));
    vec3 finalColor = mix(baseColor, uWarmColor, clamp(vWarmth, 0.0, 0.78));
    gl_FragColor = vec4(finalColor, softEdge * vAlpha);
  }
`;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function toThreeColor(rgb: readonly [number, number, number]): THREE.Color {
  return new THREE.Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
}

// Deterministic per-particle speed & burst offset so signal transitions
// scatter and coalesce organically like the reference video.
const PARTICLE_SPEED_FACTORS = Float32Array.from(
  { length: PARTICLE_COUNT },
  (_, i) => {
    const hash = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    const frac = hash - Math.floor(hash);
    return 0.72 + frac * 0.56;
  }
);

const PARTICLE_SCATTER_DIR = Float32Array.from(
  { length: PARTICLE_COUNT * 3 },
  (_, idx) => {
    const hash = Math.sin(idx * 45.164 + 19.13) * 19341.23;
    return (hash - Math.floor(hash)) * 2 - 1;
  }
);

/**
 * Three.js WebGL 3D particle simulation with localized radial cursor repulsion,
 * warm amber highlight, and organic scattered morphing across all 3 formations.
 */
export function createMeshEngine({
  canvas,
  initialSignal,
  getPalette,
  reducedMotion,
}: MeshEngineOptions) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch {
    return {
      setSignal: () => {},
      setReducedMotion: () => {},
      redrawStatic: () => {},
      destroy: () => {},
    };
  }

  const scene = new THREE.Scene();
  renderer.setClearColor(0x000000, 0);
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1.5, 0.1, 100);
  camera.position.set(0, 0, CAMERA_Z);

  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const intensities = new Float32Array(PARTICLE_COUNT);
  const warmths = new Float32Array(PARTICLE_COUNT);
  const alphas = new Float32Array(PARTICLE_COUNT);
  const scales = new Float32Array(PARTICLE_COUNT);

  const geometry = new THREE.BufferGeometry();
  const dynamicAttrs = [
    new THREE.BufferAttribute(positions, 3),
    new THREE.BufferAttribute(intensities, 1),
    new THREE.BufferAttribute(warmths, 1),
    new THREE.BufferAttribute(alphas, 1),
    new THREE.BufferAttribute(scales, 1),
  ] as const;
  const attrNames = [
    "position",
    "aIntensity",
    "aWarmth",
    "aAlpha",
    "aScale",
  ] as const;

  dynamicAttrs.forEach((attr, idx) => {
    attr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(attrNames[idx], attr);
  });

  const initialPalette = getPalette();
  const targetCrestColor = toThreeColor(initialPalette.crestColor);
  const targetTroughColor = toThreeColor(initialPalette.troughColor);
  const targetWarmColor = toThreeColor(initialPalette.warmColor);
  const uniforms = {
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uBaseSize: { value: 2.6 },
    uCameraZ: { value: CAMERA_Z },
    uCrestColor: { value: targetCrestColor.clone() },
    uTroughColor: { value: targetTroughColor.clone() },
    uWarmColor: { value: targetWarmColor.clone() },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);

  let width = 0;
  let height = 0;
  let rafId = 0;
  let isDestroyed = false;
  let isVisible = false;
  let isReducedMotion = reducedMotion;
  let activeSignal: MeshSignalId = initialSignal;
  const startTime = performance.now();
  let lastFrameTime = startTime;
  let needsSnap = true;
  let transitionPulse = 0;

  let targetNdcX = 0;
  let targetNdcY = 0;
  let ndcX = 0;
  let ndcY = 0;
  let pointerActive = 0;
  let targetPointerActive = 0;
  let pointerSpeed = 0;

  const scratchTarget: ParticleTarget3D = {
    x: 0,
    y: 0,
    z: 0,
    intensity: 0.5,
    warmth: 0.2,
    alpha: 0.5,
    scale: 1,
  };

  function syncPaletteTargets(snap: boolean) {
    const palette = getPalette();
    targetCrestColor.copy(toThreeColor(palette.crestColor));
    targetTroughColor.copy(toThreeColor(palette.troughColor));
    targetWarmColor.copy(toThreeColor(palette.warmColor));
    if (snap) {
      uniforms.uCrestColor.value.copy(targetCrestColor);
      uniforms.uTroughColor.value.copy(targetTroughColor);
      uniforms.uWarmColor.value.copy(targetWarmColor);
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    width = rect.width;
    height = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    uniforms.uPixelRatio.value = dpr;
    uniforms.uBaseSize.value = clamp(
      Math.min(width, height) * 0.0052,
      2.1,
      3.0
    );

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function drawFrame(timeSeconds: number, dtSeconds: number, snap: boolean) {
    if (width <= 0 || height <= 0) return;

    const pointerBlend = snap ? 1 : clamp(1 - Math.exp(-10 * dtSeconds), 0, 1);
    const prevX = ndcX;
    const prevY = ndcY;
    ndcX = lerp(ndcX, targetNdcX, pointerBlend);
    ndcY = lerp(ndcY, targetNdcY, pointerBlend);
    pointerActive = lerp(pointerActive, targetPointerActive, pointerBlend);

    const instantSpeed =
      Math.hypot(ndcX - prevX, ndcY - prevY) / Math.max(dtSeconds, 0.008);
    pointerSpeed = snap
      ? 0
      : lerp(pointerSpeed, clamp(instantSpeed * 0.3, 0, 1.5), pointerBlend);

    const halfHeightWorld =
      Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV * 0.5)) * CAMERA_Z;
    const halfWidthWorld = halfHeightWorld * (width / height);
    const sampleCtx: SignalSampleContext = {
      timeSeconds,
      pointerX: ndcX * halfWidthWorld,
      pointerY: ndcY * halfHeightWorld,
      pointerActive,
      pointerSpeed,
    };

    if (!snap && transitionPulse > 0.001) {
      transitionPulse = Math.max(0, transitionPulse - dtSeconds * 2.2);
    } else if (snap) {
      transitionPulse = 0;
    }

    const scatterAmp = Math.sin(transitionPulse * Math.PI) * 0.42;
    const spec = SIGNAL_SPECS[activeSignal];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      spec.compute(i, sampleCtx, scratchTarget);
      const i3 = i * 3;
      const targetX = scratchTarget.x + PARTICLE_SCATTER_DIR[i3] * scatterAmp;
      const targetY =
        scratchTarget.y + PARTICLE_SCATTER_DIR[i3 + 1] * scatterAmp;
      const targetZ =
        scratchTarget.z + PARTICLE_SCATTER_DIR[i3 + 2] * scatterAmp;

      if (snap) {
        positions[i3] = targetX;
        positions[i3 + 1] = targetY;
        positions[i3 + 2] = targetZ;
        intensities[i] = scratchTarget.intensity;
        warmths[i] = scratchTarget.warmth;
        alphas[i] = scratchTarget.alpha;
        scales[i] = scratchTarget.scale;
      } else {
        const blend = clamp(
          1 - Math.exp(-MORPH_RATE * PARTICLE_SPEED_FACTORS[i] * dtSeconds),
          0,
          1
        );
        positions[i3] = lerp(positions[i3], targetX, blend);
        positions[i3 + 1] = lerp(positions[i3 + 1], targetY, blend);
        positions[i3 + 2] = lerp(positions[i3 + 2], targetZ, blend);
        intensities[i] = lerp(intensities[i], scratchTarget.intensity, blend);
        warmths[i] = lerp(warmths[i], scratchTarget.warmth, blend);
        alphas[i] = lerp(alphas[i], scratchTarget.alpha, blend);
        scales[i] = lerp(scales[i], scratchTarget.scale, blend);
      }
    }

    dynamicAttrs.forEach((attr) => {
      attr.needsUpdate = true;
    });

    const colorBlend = snap ? 1 : clamp(1 - Math.exp(-5.5 * dtSeconds), 0, 1);
    uniforms.uCrestColor.value.lerp(targetCrestColor, colorBlend);
    uniforms.uTroughColor.value.lerp(targetTroughColor, colorBlend);
    uniforms.uWarmColor.value.lerp(targetWarmColor, colorBlend);

    const rotBlend = snap ? 1 : clamp(1 - Math.exp(-4.5 * dtSeconds), 0, 1);
    points.rotation.x = lerp(
      points.rotation.x,
      spec.baseRotX - ndcY * spec.parallaxY,
      rotBlend
    );
    points.rotation.y = lerp(
      points.rotation.y,
      spec.baseRotY + ndcX * spec.parallaxX,
      rotBlend
    );

    renderer.render(scene, camera);
  }

  function tick(now: number) {
    if (isDestroyed || isReducedMotion || !isVisible) {
      rafId = 0;
      return;
    }

    const elapsed = (now - startTime) * 0.001;
    const dt = clamp((now - lastFrameTime) * 0.001, 0.001, 0.05);
    lastFrameTime = now;

    drawFrame(elapsed, dt, needsSnap);
    needsSnap = false;
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (isDestroyed) return;
    if (isReducedMotion) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      drawFrame(STATIC_PREVIEW_TIME, 0.016, true);
      return;
    }
    if (!rafId && isVisible) {
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function onPointerMove(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    targetNdcX = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    targetNdcY = clamp(
      -(((e.clientY - rect.top) / rect.height) * 2 - 1),
      -1,
      1
    );
    targetPointerActive = 1;
  }

  function onPointerLeave() {
    targetNdcX = 0;
    targetNdcY = 0;
    targetPointerActive = 0;
  }

  const resizeObserver = new ResizeObserver(() => {
    const hadSize = width > 0 && height > 0;
    resize();
    if (!hadSize) {
      needsSnap = true;
    }
    if (isReducedMotion) {
      drawFrame(STATIC_PREVIEW_TIME, 0.016, true);
    }
  });
  resizeObserver.observe(canvas);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      isVisible = entry ? entry.isIntersecting : true;
      if (isVisible) {
        startLoop();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    { threshold: 0.05 }
  );
  intersectionObserver.observe(canvas);

  canvas.addEventListener("pointermove", onPointerMove, { passive: true });
  canvas.addEventListener("pointerleave", onPointerLeave, { passive: true });

  resize();
  syncPaletteTargets(true);
  if (isReducedMotion) {
    startLoop();
  }

  return {
    setSignal(next: MeshSignalId) {
      if (activeSignal === next) return;
      activeSignal = next;
      transitionPulse = 1;
      if (isReducedMotion) {
        drawFrame(STATIC_PREVIEW_TIME, 0.016, true);
      }
    },
    setReducedMotion(next: boolean) {
      isReducedMotion = next;
      startLoop();
    },
    redrawStatic() {
      syncPaletteTargets(isReducedMotion);
      if (isReducedMotion) {
        drawFrame(STATIC_PREVIEW_TIME, 0.016, true);
      }
    },
    destroy() {
      isDestroyed = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
