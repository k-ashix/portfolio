import React, { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { TrailAnimationState } from "./TrailAnimationController";
import {
  computePressureSensitiveLineOpacity,
  spatialHash1D,
} from "./trailPath";

/**
 * Deeper Charcoal Black tone for Light Mode (#221f1d),
 * and continuous, unified Charcoal Stone (#c8c2ba) for Dark Mode.
 */
export const CHARCOAL_BLACK_TRAIL_COLOR = "#221f1d";
export const DARK_MODE_TRAIL_COLOR = "#c8c2ba";

export interface TrailProps {
  parentGroup: THREE.Group | null;
  state: TrailAnimationState;
  color?: string;
  theme?: "light" | "dark";
  /** Responsive stroke width multiplier (increases in landscape mode) */
  strokeWidthScale?: number;
  /** Current world-space pencil movement speed for pressure/velocity-sensitive line opacity */
  movementSpeed?: number;
}

/**
 * Smooth 2D bilinear value noise so the charcoal texture is organic and anti-aliased
 * rather than pixelated salt-and-pepper noise.
 */
function smoothNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uy = fy * fy * (3.0 - 2.0 * fy);

  const n00 = spatialHash1D(ix * 17.3 + iy * 131.7);
  const n10 = spatialHash1D((ix + 1) * 17.3 + iy * 131.7);
  const n01 = spatialHash1D(ix * 17.3 + (iy + 1) * 131.7);
  const n11 = spatialHash1D((ix + 1) * 17.3 + (iy + 1) * 131.7);

  const nx0 = THREE.MathUtils.lerp(n00, n10, ux);
  const nx1 = THREE.MathUtils.lerp(n01, n11, ux);
  return THREE.MathUtils.lerp(nx0, nx1, uy);
}

/**
 * Generates a high-clarity, anti-aliased ~45% textured charcoal-graphite stroke texture.
 * Uses smooth multi-octave 2D value noise and mipmapped trilinear filtering so the trail
 * never pixelates during creation or movement, and stays 100% continuous in both Light and Dark mode.
 */
function createCrispCharcoalTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 128;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  for (let y = 0; y < height; y++) {
    const vNorm = (y / (height - 1)) * 2 - 1;
    const absV = Math.abs(vNorm);

    // Smooth anti-aliased edge profile so the stroke never looks jagged or pixelated
    const crispEdge = 1.0 - THREE.MathUtils.smoothstep(absV, 0.76, 0.98);

    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const n1 = smoothNoise2D(x * 0.18, y * 0.28);
      const n2 = smoothNoise2D(x * 0.45 + 31.4, y * 0.55 + 19.2);
      const grainCell = n1 * 0.6 + n2 * 0.4;

      const edgeTooth =
        absV > 0.62 ? 0.84 + 0.16 * grainCell : 0.96 + 0.04 * grainCell;
      const alpha = THREE.MathUtils.clamp(crispEdge * edgeTooth, 0, 1);

      const lum = Math.round(205 + 50 * grainCell);

      data[idx] = lum;
      data[idx + 1] = lum;
      data[idx + 2] = lum;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * With Load-on-Demand sliding-window streaming (`VISIBLE_TRAIL_WINDOW_UNITS = 7.5`),
 * at most ~425 samples are visible in the viewport at once. Allocating 600 samples
 * instead of 8,005 reduces GPU buffer memory and per-frame vertex updates by >92%.
 */
export const MAX_VISIBLE_TRAIL_SAMPLES = 600;
const MAX_TRAIL_SAMPLES = MAX_VISIBLE_TRAIL_SAMPLES;

export const Trail: React.FC<TrailProps> = ({
  parentGroup,
  state,
  color,
  theme = "light",
  strokeWidthScale = 1.0,
  movementSpeed = 2.5,
}) => {
  const groupRef = useRef<THREE.Group | null>(null);
  const coreGeoRef = useRef<THREE.BufferGeometry | null>(null);
  const coreMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const textureRef = useRef<THREE.CanvasTexture | null>(null);

  const effectiveColor =
    color ??
    (theme === "dark" ? DARK_MODE_TRAIL_COLOR : CHARCOAL_BLACK_TRAIL_COLOR);

  useEffect(() => {
    if (!parentGroup) return;

    const trailGroup = new THREE.Group();
    trailGroup.name = "ProceduralGraphiteTrail";
    parentGroup.add(trailGroup);
    groupRef.current = trailGroup;

    const toothTexture = createCrispCharcoalTexture();
    textureRef.current = toothTexture;

    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_TRAIL_SAMPLES * 2 * 3);
    const uvs = new Float32Array(MAX_TRAIL_SAMPLES * 2 * 2);
    // 4-component RGBA vertex colors enable per-vertex pressure & movement-speed opacity
    const colors = new Float32Array(MAX_TRAIL_SAMPLES * 2 * 4);
    const indices = new Uint32Array((MAX_TRAIL_SAMPLES - 1) * 6);

    let ptr = 0;
    for (let i = 0; i < MAX_TRAIL_SAMPLES - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = (i + 1) * 2;
      const d = c + 1;
      indices[ptr++] = a;
      indices[ptr++] = b;
      indices[ptr++] = c;
      indices[ptr++] = b;
      indices[ptr++] = d;
      indices[ptr++] = c;
    }

    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 4));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    geo.setDrawRange(0, 0);
    coreGeoRef.current = geo;

    const coreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ffffff"),
      vertexColors: true,
      map: toothTexture,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    coreMatRef.current = coreMat;

    const coreMesh = new THREE.Mesh(geo, coreMat);
    coreMesh.name = "GraphiteCoreStroke";
    coreMesh.renderOrder = 3;
    coreMesh.frustumCulled = false;

    trailGroup.add(coreMesh);

    return () => {
      parentGroup.remove(trailGroup);
      geo.dispose();
      coreMat.dispose();
      toothTexture.dispose();
    };
  }, [parentGroup]);

  useLayoutEffect(() => {
    const coreGeo = coreGeoRef.current;
    if (!coreGeo) return;

    const samples = state.revealedSamples;
    const count = Math.min(samples.length, MAX_TRAIL_SAMPLES);
    if (count < 2) {
      coreGeo.setDrawRange(0, 0);
      return;
    }

    const baseColor = new THREE.Color(effectiveColor);
    const corePos = coreGeo.getAttribute("position") as THREE.BufferAttribute;
    const coreUv = coreGeo.getAttribute("uv") as THREE.BufferAttribute;
    const coreCol = coreGeo.getAttribute("color") as THREE.BufferAttribute;

    const halfBase = state.baseStrokeWidth * strokeWidthScale * 0.5;
    const activeSpeed = movementSpeed > 0.02 ? movementSpeed : 2.25;

    for (let i = 0; i < count; i++) {
      const s = samples[i];
      const { position, normal, arcLength, variation, physics } = s;

      const startTaper = Math.min(1, arcLength / 0.03 + 0.78);
      // Physical nib compression zone right at the active graphite tip
      const distFromTip = Math.max(0, state.activeArcLength - arcLength);
      const tipTaper = Math.min(1, distFromTip / 0.032 + 0.7);

      // Combine physical nib cross-section, curvature contact pressure, and paper-tooth variation
      const effectiveHalfWidth =
        halfBase *
        physics.contactPressure *
        physics.nibCrossSection *
        variation.widthMultiplier *
        startTaper *
        tipTaper;

      const vTopIdx = i * 2;
      const vBotIdx = i * 2 + 1;

      corePos.setXYZ(
        vTopIdx,
        position.x + normal.x * effectiveHalfWidth,
        position.y + normal.y * effectiveHalfWidth,
        position.z + 0.002
      );
      corePos.setXYZ(
        vBotIdx,
        position.x - normal.x * effectiveHalfWidth,
        position.y - normal.y * effectiveHalfWidth,
        position.z + 0.002
      );

      const uCoord = arcLength * 2.4;
      coreUv.setXY(vTopIdx, uCoord, 1);
      coreUv.setXY(vBotIdx, uCoord, 0);

      // Simulate local hand speed micro-modulation along the curve combined with active movement speed
      const localVelocityFactor =
        activeSpeed *
        (1.0 - THREE.MathUtils.clamp(physics.curvature * 0.16, -0.22, 0.22));
      const strokeAlpha = computePressureSensitiveLineOpacity({
        movementSpeed: localVelocityFactor,
        contactPressure: physics.contactPressure,
        curvature: physics.curvature,
        variationOpacity: variation.opacityMultiplier,
        distFromTip,
      });

      if (theme === "dark") {
        // Complete, continuous, unified dark-mode trail modulated by physical graphite transfer density
        const shade =
          0.84 +
          0.1 * variation.grainDensity +
          0.06 * physics.graphiteTransferDensity;
        coreCol.setXYZW(
          vTopIdx,
          baseColor.r * shade,
          baseColor.g * shade,
          baseColor.b * shade,
          strokeAlpha
        );
        coreCol.setXYZW(
          vBotIdx,
          baseColor.r * shade,
          baseColor.g * shade,
          baseColor.b * shade,
          strokeAlpha
        );
      } else {
        // Light mode: deep charcoal black (#221f1d) darkened slightly in higher-pressure curve valleys
        const pressureDarken = THREE.MathUtils.clamp(
          1.12 - 0.22 * physics.graphiteTransferDensity,
          0.82,
          1.08
        );
        const shade =
          (0.88 + 0.22 * (1 - variation.grainDensity)) * pressureDarken;
        coreCol.setXYZW(
          vTopIdx,
          baseColor.r * shade,
          baseColor.g * shade,
          baseColor.b * shade,
          strokeAlpha
        );
        coreCol.setXYZW(
          vBotIdx,
          baseColor.r * shade,
          baseColor.g * shade,
          baseColor.b * shade,
          strokeAlpha
        );
      }
    }

    corePos.needsUpdate = true;
    coreUv.needsUpdate = true;
    coreCol.needsUpdate = true;
    coreGeo.setDrawRange(0, (count - 1) * 6);
  }, [state, effectiveColor, theme, strokeWidthScale, movementSpeed]);

  return null;
};
