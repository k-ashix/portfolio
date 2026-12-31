import React, { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { PencilAnimationState } from "./PencilAnimationController";
import {
  DEFAULT_PENCIL_COLOR_ID,
  DEFAULT_PENCIL_PATH_CONFIG,
  PENCIL_COLOR_HEX,
  PencilColorId,
  STATIC_PENCIL_ROTATION,
} from "./pencilPath";

export interface PencilProps {
  parentGroup: THREE.Group | null;
  state: PencilAnimationState;
  modelUrl?: string;
  /** Preset color ID ('crimson' default or 'cadmium') */
  colorId?: PencilColorId;
  /** Painted barrel color: defaults to Crimson ('#c42318'), also supports Cadmium ('#f26419') */
  bodyColor?: string;
  /** Brand imprint text on the lower pencil barrel (defaults to 'ASHISH') */
  brandText?: string;
  onModelLoaded?: (source: "glb") => void;
}

function parseHexToRgb255(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [196, 35, 24];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export interface GraphiteGrainSample {
  /** Combined normalized grain height in [0, 1] for bump/displacement */
  height: number;
  /** Diffuse graphite luminance in [0..255] (charcoal pits ~20 to silvery graphite flecks ~86) */
  luminance255: number;
  /** Surface roughness in [0.36, 0.88] (crystalline graphite platelets vs matte carbon-clay pores) */
  roughness: number;
}

function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/**
 * Deterministic multi-scale physical graphite grain field (`[0..1] × [0..1]`).
 * Combines:
 * - Pressed carbon-clay micro-granules (high-frequency cellular grain)
 * - Longitudinal sharpening blade striations along the cone axis (`u`)
 * - Paper-contact abrasion streaks near the worn writing nib (`u < 0.28`)
 * - Crystalline graphite mineral flecks for authentic pencil-lead texture
 */
export function sampleGraphiteGrainField(
  uAxial: number,
  vCircumferential: number
): GraphiteGrainSample {
  const u = Math.max(0, Math.min(1, uAxial));
  const v = vCircumferential - Math.floor(vCircumferential);

  // 1. Multi-octave pressed carbon-clay granules
  const coarseGrain = valueNoise2D(u * 38.0, v * 52.0);
  const mediumGrain = valueNoise2D(u * 96.0 + 13.7, v * 128.0 + 7.3);
  const fineMicroGrain = valueNoise2D(u * 220.0 + 41.2, v * 260.0 + 19.8);

  // 2. Longitudinal sharpening striations running from wood collar toward tip
  const striationNoise =
    valueNoise2D(u * 14.0, v * 145.0) * 0.65 +
    valueNoise2D(u * 28.0 + 5.1, v * 290.0 + 11.4) * 0.35;

  // 3. Oblique paper-contact abrasion near the writing nib (u < 0.28)
  const nibWearMask = Math.max(0, 1 - u / 0.28);
  const paperAbrasion =
    valueNoise2D((u + v * 0.45) * 180.0, (v - u * 0.35) * 160.0) * nibWearMask;

  // 4. Sparse crystalline graphite platelet flecks
  const rawFleck = valueNoise2D(u * 165.0 + 83.1, v * 195.0 + 29.4);
  const crystallineFleck = rawFleck > 0.74 ? (rawFleck - 0.74) / 0.26 : 0;

  const rawHeight =
    coarseGrain * 0.26 +
    mediumGrain * 0.32 +
    fineMicroGrain * 0.22 +
    striationNoise * 0.14 +
    paperAbrasion * 0.06;

  const height = Math.max(
    0,
    Math.min(1, (rawHeight - 0.18) / 0.66 + crystallineFleck * 0.18)
  );

  // Real 2B graphite core has deep charcoal-black clay pores (~20), rich dark-gray body (~44),
  // and subtle silvery-graphite mineral flecks (~78-92) where light catches the grain
  const nibDarkening = 1.0 - nibWearMask * 0.14;
  const baseLum = (20 + height * 46 + crystallineFleck * 26) * nibDarkening;
  const luminance255 = Math.max(16, Math.min(96, Math.round(baseLum)));

  // Crystalline peaks are slightly more reflective (lower roughness), pores are matte
  const roughness = Number(
    Math.max(
      0.36,
      Math.min(0.88, 0.84 - height * 0.34 - crystallineFleck * 0.14)
    ).toFixed(3)
  );

  return {
    height: Number(height.toFixed(4)),
    luminance255,
    roughness,
  };
}

export interface CedarWoodGrainSample {
  /** Normalized grainy wood surface relief height in [0, 1] for bump/normal maps */
  height: number;
  /** Warm incense-cedar RGB channels in [0..255] */
  r255: number;
  g255: number;
  b255: number;
  /** Spatially varying wood fiber roughness in [0.48, 0.86] */
  roughness: number;
}

/**
 * Deterministic procedural wood-grain and sharpener-shaving noise field (`[0..1] × [0..1]`)
 * for the sharpened wooden cone (between the graphite tip and the painted wood body)
 * and subtle wood-fiber undertone along the barrel:
 * - Longitudinal incense-cedar wood fibers and dark vascular pore channels
 * - Elliptical cathedral growth-ring bands wrapping around the sharpened cone frustum
 * - Fine rotary sharpener blade micro-chatter ridges perpendicular to the shaving direction
 */
export function sampleCedarWoodGrainField(
  uAxial: number,
  vCircumferential: number
): CedarWoodGrainSample {
  const u = Math.max(0, Math.min(1, uAxial));
  const v = vCircumferential - Math.floor(vCircumferential);

  // 1. Anisotropic longitudinal wood fibers stretched along the pencil axis (u)
  const coarseFiber = valueNoise2D(u * 18.0, v * 135.0);
  const fineFiber = valueNoise2D(u * 42.0 + 11.3, v * 280.0 + 23.7);
  const microGrain = valueNoise2D(u * 150.0 + 37.9, v * 190.0 + 51.2);

  // 2. Cathedral growth-ring arches exposed when a hexagonal cylinder is shaved into a cone
  const ringCoord =
    u * 9.5 + Math.cos(v * Math.PI * 2) * 1.85 + coarseFiber * 0.45;
  const ringWave = 0.5 + 0.5 * Math.sin(ringCoord * Math.PI * 2);
  const latewoodBand = Math.pow(ringWave, 2.4);

  // 3. Microscopic vascular wood pores (fine elongated dark wood vessels)
  const rawVessel = valueNoise2D(u * 32.0 + 71.4, v * 340.0 + 14.8);
  const vascularPore = rawVessel > 0.78 ? (rawVessel - 0.78) / 0.22 : 0;

  // 4. Subtle rotary sharpener blade chatter ridges across the shaved wooden cone
  const bladeChatter =
    valueNoise2D(u * 115.0 + v * 12.0, v * 48.0) * 0.6 +
    valueNoise2D(u * 210.0, v * 85.0 + 9.2) * 0.4;

  const rawHeight =
    0.42 * fineFiber +
    0.24 * coarseFiber +
    0.18 * bladeChatter +
    0.16 * microGrain -
    0.26 * vascularPore -
    0.12 * latewoodBand;

  const height = Number(
    Math.max(0, Math.min(1, (rawHeight - 0.08) / 0.74)).toFixed(4)
  );

  // Natural warm incense-cedar palette: warm honey heartwood (#e5be94) to deeper latewood fibers (#bc8658)
  const fiberTone =
    1.0 - latewoodBand * 0.19 - vascularPore * 0.24 + (height - 0.5) * 0.14;
  const r255 = Math.max(135, Math.min(242, Math.round(226 * fiberTone)));
  const g255 = Math.max(98, Math.min(208, Math.round(184 * fiberTone)));
  const b255 = Math.max(66, Math.min(168, Math.round(138 * fiberTone)));

  // Raw shaved cedar wood is tactile and matte-satin (0.54..0.84), deeper in vascular pores
  const roughness = Number(
    Math.max(
      0.48,
      Math.min(
        0.86,
        0.64 + vascularPore * 0.16 + latewoodBand * 0.06 - (height - 0.5) * 0.18
      )
    ).toFixed(3)
  );

  return {
    height,
    r255,
    g255,
    b255,
    roughness,
  };
}

/**
 * Generates procedural grainy wood noise textures (`woodColorMap`, `woodBumpMap`, `woodRoughnessMap`)
 * for the 3D pencil material so both the sharpened wooden cone and wooden barrel have realistic
 * grainy wood relief rather than a smooth default surface.
 */
export function createPencilWoodNoiseTextures(resolution = 256): {
  woodColorMap: THREE.DataTexture;
  woodBumpMap: THREE.DataTexture;
  woodRoughnessMap: THREE.DataTexture;
} {
  const size = Math.max(64, resolution);
  const pixelCount = size * size;
  const colorData = new Uint8Array(pixelCount * 4);
  const bumpData = new Uint8Array(pixelCount * 4);
  const roughnessData = new Uint8Array(pixelCount * 4);

  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const sample = sampleCedarWoodGrainField(u, v);
      const idx = (y * size + x) * 4;

      colorData[idx] = sample.r255;
      colorData[idx + 1] = sample.g255;
      colorData[idx + 2] = sample.b255;
      colorData[idx + 3] = 255;

      const bumpByte = Math.max(
        0,
        Math.min(255, Math.round(sample.height * 255))
      );
      bumpData[idx] = bumpByte;
      bumpData[idx + 1] = bumpByte;
      bumpData[idx + 2] = bumpByte;
      bumpData[idx + 3] = 255;

      const roughByte = Math.max(
        0,
        Math.min(255, Math.round(sample.roughness * 255))
      );
      roughnessData[idx] = roughByte;
      roughnessData[idx + 1] = roughByte;
      roughnessData[idx + 2] = roughByte;
      roughnessData[idx + 3] = 255;
    }
  }

  const woodColorMap = new THREE.DataTexture(
    colorData,
    size,
    size,
    THREE.RGBAFormat
  );
  woodColorMap.colorSpace = THREE.SRGBColorSpace;
  woodColorMap.wrapS = THREE.RepeatWrapping;
  woodColorMap.wrapT = THREE.RepeatWrapping;
  woodColorMap.needsUpdate = true;

  const woodBumpMap = new THREE.DataTexture(
    bumpData,
    size,
    size,
    THREE.RGBAFormat
  );
  woodBumpMap.colorSpace = THREE.NoColorSpace;
  woodBumpMap.wrapS = THREE.RepeatWrapping;
  woodBumpMap.wrapT = THREE.RepeatWrapping;
  woodBumpMap.needsUpdate = true;

  const woodRoughnessMap = new THREE.DataTexture(
    roughnessData,
    size,
    size,
    THREE.RGBAFormat
  );
  woodRoughnessMap.colorSpace = THREE.NoColorSpace;
  woodRoughnessMap.wrapS = THREE.RepeatWrapping;
  woodRoughnessMap.wrapT = THREE.RepeatWrapping;
  woodRoughnessMap.needsUpdate = true;

  return { woodColorMap, woodBumpMap, woodRoughnessMap };
}

/**
 * Evaluates the 3D cross-sectional radius of the graphite core at normalized axial position
 * `t ∈ [0, 1]` (`t = 0` at the paper-contact writing nib, `t = 1` at the cedar wood collar)
 * and circumferential angle `theta` (radians).
 *
 * Designed so the pencil tip feels like a real, hand-used physical graphite pencil:
 * - Neither a needle-sharp pointed cone (`r = 0`) nor the bulky `r = 0.0614` rounded dome stub.
 * - Starts with a gently worn, tactile writing nib (`r ≈ 0.0115`), rounds organically over a
 *   paper-worn contact bevel (`t ∈ [0, 0.16]`), and tapers up to the wood collar (`r = 0.1286`)
 *   with subtle hand-sharpened micro-facets and granular 3D graphite surface relief.
 */
export function evaluateGraphiteTipProfileRadius(
  tAxial: number,
  thetaRadians = 0
): number {
  const t = Math.max(0, Math.min(1, tAxial));
  const collarRadius = 0.1286;
  const nibContactRadius = 0.0115;

  // Smooth hand-worn writing nib bevel near t = 0 transitioning into natural graphite cone taper
  const bevelCurve =
    t < 0.08
      ? Math.pow(t / 0.08, 0.58) * 0.11
      : 0.11 + Math.pow((t - 0.08) / 0.92, 0.88) * 0.89;

  const baseRadius =
    nibContactRadius + (collarRadius - nibContactRadius) * bevelCurve;

  // Taper relief to zero right at the t = 0 apex and t = 1 wood collar seam
  const seamEnvelope = Math.sin(Math.pow(t, 0.7) * Math.PI);

  // Subtle 6-sided hand-sharpened facet modulation + asymmetric paper-wear flat
  const facetModulation =
    (Math.cos(thetaRadians * 6) * 0.0014 +
      Math.sin(thetaRadians * 3 + 0.7) * 0.0009) *
    seamEnvelope;

  // Physical 3D micro-granule & sharpening groove displacement
  const normAngle =
    ((thetaRadians % (Math.PI * 2)) + Math.PI * 2) / (Math.PI * 2);
  const grain = sampleGraphiteGrainField(t, normAngle);
  const grainRelief = (grain.height - 0.5) * 0.0042 * seamEnvelope;

  return Math.max(0.004, baseRadius + facetModulation + grainRelief);
}

/**
 * Generates high-resolution procedural textures (`colorMap`, `bumpMap`, `roughnessMap`)
 * for the 3D graphite core tip so it exhibits authentic pressed-graphite grain texture.
 */
export function createGraphiteTipTextures(resolution = 256): {
  colorMap: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  const size = Math.max(64, resolution);
  const pixelCount = size * size;
  const colorData = new Uint8Array(pixelCount * 4);
  const bumpData = new Uint8Array(pixelCount * 4);
  const roughnessData = new Uint8Array(pixelCount * 4);

  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const sample = sampleGraphiteGrainField(u, v);
      const idx = (y * size + x) * 4;

      // Warm charcoal-graphite undertone (slight warm carbon-umber balance)
      const lum = sample.luminance255;
      colorData[idx] = Math.min(255, lum + 2);
      colorData[idx + 1] = lum;
      colorData[idx + 2] = Math.max(0, lum - 2);
      colorData[idx + 3] = 255;

      const bumpByte = Math.max(
        0,
        Math.min(255, Math.round(sample.height * 255))
      );
      bumpData[idx] = bumpByte;
      bumpData[idx + 1] = bumpByte;
      bumpData[idx + 2] = bumpByte;
      bumpData[idx + 3] = 255;

      const roughByte = Math.max(
        0,
        Math.min(255, Math.round(sample.roughness * 255))
      );
      roughnessData[idx] = roughByte;
      roughnessData[idx + 1] = roughByte;
      roughnessData[idx + 2] = roughByte;
      roughnessData[idx + 3] = 255;
    }
  }

  const colorMap = new THREE.DataTexture(
    colorData,
    size,
    size,
    THREE.RGBAFormat
  );
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.DataTexture(bumpData, size, size, THREE.RGBAFormat);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(
    roughnessData,
    size,
    size,
    THREE.RGBAFormat
  );
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.needsUpdate = true;

  return { colorMap, bumpMap, roughnessMap };
}

/**
 * Builds the high-resolution sculpted 3D Graphite Tip Mesh (`TexturedGraphiteTipMesh`)
 * aligned in `tipPivotGroup` space (`x ∈ [0, tipLengthX]`, centered on `y = 0, z = 0`).
 */
export function createTexturedGraphiteTipMesh(tipLengthX = 0.344): THREE.Mesh {
  const axialSegments = 36;
  const radialSegments = 56;
  const ringStride = radialSegments + 1;
  const vertexCount = (axialSegments + 1) * ringStride;

  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  for (let ia = 0; ia <= axialSegments; ia++) {
    const t = ia / axialSegments;
    const x = t * tipLengthX;

    for (let ir = 0; ir <= radialSegments; ir++) {
      const v = ir / radialSegments;
      const theta = v * Math.PI * 2;
      const radius =
        ia === 0 ? 0.0 : evaluateGraphiteTipProfileRadius(t, theta);

      const y = radius * Math.cos(theta);
      const z = radius * Math.sin(theta);

      const vIdx = ia * ringStride + ir;
      positions[vIdx * 3] = x;
      positions[vIdx * 3 + 1] = y;
      positions[vIdx * 3 + 2] = z;

      uvs[vIdx * 2] = t;
      uvs[vIdx * 2 + 1] = v;
    }
  }

  for (let ia = 0; ia < axialSegments; ia++) {
    for (let ir = 0; ir < radialSegments; ir++) {
      const a = ia * ringStride + ir;
      const b = (ia + 1) * ringStride + ir;
      const c = (ia + 1) * ringStride + (ir + 1);
      const d = ia * ringStride + (ir + 1);

      indices.push(a, b, c);
      indices.push(a, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const { colorMap, bumpMap, roughnessMap } = createGraphiteTipTextures(256);

  const material = new THREE.MeshStandardMaterial({
    name: "PhysicalGraphiteTipMaterial",
    color: new THREE.Color("#ffffff"),
    map: colorMap,
    bumpMap,
    bumpScale: 0.036,
    roughnessMap,
    roughness: 0.72,
    metalness: 0.16,
    envMapIntensity: 0.34,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "TexturedGraphiteTipMesh";
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Detects whether an RGB pixel from pencil.glb's original baseColor texture belongs to the
 * exposed dark-gray graphite core (including the scalloped transition collar next to the wood cone).
 */
function isGraphiteCorePixel(r: number, g: number, b: number): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  // Graphite pixels in pencil.glb are neutral dark-to-mid charcoal gray (maxC < 118, low saturation)
  return maxC < 118 && maxC - minC < 26;
}

/**
 * Computes a smooth, anti-aliased lacquer weight in [0, 1] for pixels in the barrel and
 * scalloped paint-to-wood collar regions:
 * - 1.0 = pure painted lacquer barrel (originally yellow `(212, 155, 16)` in pencil.glb)
 * - 0.0 = exposed incense-cedar wood cone (warm tan `(225, 176, 116)` in pencil.glb)
 * Smoothly blends across anti-aliased transition pixels so the scalloped collar outline
 * has zero jagged stair-stepping or untinted yellow halo.
 */
function computeSmoothLacquerWeight(r: number, g: number, b: number): number {
  if (isGraphiteCorePixel(r, g, b)) {
    return 0.0;
  }
  // In pencil.glb, yellow lacquer has b ~ 14..30 and (r - b) ~ 196,
  // whereas exposed cedar wood has b ~ 95..140 and (r - b) ~ 95..110.
  const yellowness = r * 0.55 + g * 0.45 - b * 1.42;
  const raw = (yellowness - 28.0) / 96.0;
  const t = Math.max(0, Math.min(1, raw));
  return t * t * (3 - 2 * t);
}

/**
 * Applies the default Crimson lacquer color seamlessly across the painted barrel and
 * scalloped collar UV regions of pencil.glb while refining the sharpened wooden cone area
 * with grainy cedar wood fibers, stamping "ASHISH" cleanly inside the upper-lower barrel
 * along the diagonal shaft axis (with seamless UV wrap), and baking multi-scale graphite grain
 * across 100% of the graphite tip pixels.
 */
function tintBarrelRegionInTexture(
  sourceImage: HTMLImageElement | HTMLCanvasElement | ImageBitmap,
  targetHexColor: string,
  brandText = "ASHISH"
): THREE.CanvasTexture {
  const width = sourceImage.width || 1024;
  const height = sourceImage.height || 1024;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  ctx.drawImage(sourceImage as CanvasImageSource, 0, 0, width, height);

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  const [tr, tg, tb] = parseHexToRgb255(targetHexColor);

  // Exact barrel UV circumference span in pencil.glb: u = 0.012891 .. 0.363902
  const seamStartU = 0.012891;
  const seamSpanU = 0.363902 - seamStartU;
  const maxMainBarrelX = Math.floor(width * 0.382);
  const maxConeCollarX = Math.floor(width * 0.61);
  const maxConeCollarY = Math.floor(height * 0.535);
  const coneMinX = Math.floor(width * 0.35);

  for (let y = 0; y < height; y++) {
    // Non-wrapping axial coordinate along the barrel so there is zero horizontal seam jump above the branding
    const vContinuous = y / height;
    const vConeNorm = ((y / height) * 5.5) % 1.0;
    const vWoodNorm = ((y / height) * 3.5) % 1.0;

    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const isTipCapGraphite =
        (x >= Math.floor(width * 0.39) &&
          x <= Math.floor(width * 0.436) &&
          y <= Math.floor(height * 0.045)) ||
        isGraphiteCorePixel(r, g, b);

      if (isTipCapGraphite && x >= coneMinX) {
        const uNorm = (((x - coneMinX) / (width - coneMinX)) * 5.5) % 1.0;
        const grain = sampleGraphiteGrainField(uNorm, vConeNorm);
        const origLum = (r + g + b) / 3;
        const blendedLum = Math.round(
          origLum * 0.28 + grain.luminance255 * 0.72
        );
        data[idx] = Math.min(255, blendedLum + 2);
        data[idx + 1] = blendedLum;
        data[idx + 2] = Math.max(0, blendedLum - 2);
        continue;
      }

      const inMainBarrelIsland =
        x < maxMainBarrelX &&
        y >= Math.floor(height * 0.008) &&
        y < Math.floor(height * 0.992);
      const inConeCollarIsland = x < maxConeCollarX && y < maxConeCollarY;

      if (inMainBarrelIsland || inConeCollarIsland) {
        const lacquerWeight = computeSmoothLacquerWeight(r, g, b);

        // Compute crimson lacquer color with C1-periodic circumferential wood undertone (zero seam at u=0.0129/0.3639)
        const uNorm = x / width;
        const theta = ((uNorm - seamStartU) / seamSpanU) * Math.PI * 2;
        const uPeriodic = 0.5 + 0.35 * Math.cos(theta);
        const vPeriodic =
          0.5 * vContinuous + 0.25 * (0.5 + 0.5 * Math.sin(theta));
        const barrelGrain = sampleCedarWoodGrainField(uPeriodic, vPeriodic);
        const woodMicroMod = 0.97 + (barrelGrain.height - 0.5) * 0.05;

        const origLum = r > 150 && g > 95 ? (r * 0.55 + g * 0.45) / 186 : 1.0;
        const shade = THREE.MathUtils.clamp(
          origLum * 0.84 * woodMicroMod,
          0.75,
          0.9
        );
        const crimsonR = Math.min(255, Math.round(tr * shade));
        const crimsonG = Math.min(255, Math.round(tg * shade));
        const crimsonB = Math.min(255, Math.round(tb * shade));

        if (lacquerWeight >= 0.995) {
          data[idx] = crimsonR;
          data[idx + 1] = crimsonG;
          data[idx + 2] = crimsonB;
        } else {
          // Exposed cedar wood cone or smooth anti-aliased collar transition pixel
          const uWoodNorm =
            x >= coneMinX
              ? (((x - coneMinX) / (width - coneMinX)) * 3.5) % 1.0
              : uPeriodic;
          const wood = sampleCedarWoodGrainField(uWoodNorm, vWoodNorm);
          const woodR = Math.min(
            255,
            Math.max(0, Math.round(r * 0.62 + wood.r255 * 0.38))
          );
          const woodG = Math.min(
            255,
            Math.max(0, Math.round(g * 0.62 + wood.g255 * 0.38))
          );
          const woodB = Math.min(
            255,
            Math.max(0, Math.round(b * 0.62 + wood.b255 * 0.38))
          );

          data[idx] = Math.round(
            woodR * (1 - lacquerWeight) + crimsonR * lacquerWeight
          );
          data[idx + 1] = Math.round(
            woodG * (1 - lacquerWeight) + crimsonG * lacquerWeight
          );
          data[idx + 2] = Math.round(
            woodB * (1 - lacquerWeight) + crimsonB * lacquerWeight
          );
        }
      } else if (
        x >= coneMinX &&
        !isGraphiteCorePixel(r, g, b) &&
        b >= 95 &&
        r >= 155
      ) {
        const uWoodNorm = (((x - coneMinX) / (width - coneMinX)) * 3.5) % 1.0;
        const wood = sampleCedarWoodGrainField(uWoodNorm, vWoodNorm);
        data[idx] = Math.min(
          255,
          Math.max(0, Math.round(r * 0.62 + wood.r255 * 0.38))
        );
        data[idx + 1] = Math.min(
          255,
          Math.max(0, Math.round(g * 0.62 + wood.g255 * 0.38))
        );
        data[idx + 2] = Math.min(
          255,
          Math.max(0, Math.round(b * 0.62 + wood.b255 * 0.38))
        );
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (brandText) {
    // Positioned slightly higher along the diagonal barrel shaft (v = 0.818 vs 0.855)
    // and centered cleanly inside the visible front barrel facet (u = 0.354 vs 0.342),
    // stamped seamlessly across both sides of the barrel UV seam so it never touches an edge or seam.
    const brandX = width * 0.354;
    const brandY = height * 0.818;
    const seamWrapOffsetPx = seamSpanU * width;

    const stampBrandAt = (anchorX: number, anchorY: number) => {
      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.rotate(-Math.PI / 2);
      ctx.scale(1, -1);
      ctx.font = `600 ${Math.round(width * 0.035)}px "Cormorant Garamond", Georgia, serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";

      ctx.fillStyle = "rgba(255, 232, 205, 0.24)";
      ctx.fillText(brandText, 1, -1);

      ctx.fillStyle = "rgba(38, 10, 8, 0.68)";
      ctx.fillText(brandText, 0, 0);
      ctx.restore();
    };

    stampBrandAt(brandX, brandY);
    stampBrandAt(brandX - seamWrapOffsetPx, brandY);
  }

  const tintedTex = new THREE.CanvasTexture(canvas);
  tintedTex.colorSpace = THREE.SRGBColorSpace;
  tintedTex.flipY = false;
  tintedTex.wrapS = THREE.RepeatWrapping;
  tintedTex.wrapT = THREE.RepeatWrapping;
  tintedTex.needsUpdate = true;
  return tintedTex;
}

/**
 * Cleans the old embossed text from the back-side barrel normal and roughness maps
 * while keeping the front-facing barrel facets and scalloped collar 100% untouched,
 * and injects 3D tangent-space normal & roughness micro-grain across the sharpened
 * wooden cone and graphite tip.
 */
function cleanStampedTextFromMap(
  tex: THREE.Texture,
  baseImage: HTMLImageElement | HTMLCanvasElement | ImageBitmap | null,
  mapKind: "normal" | "roughness" | "metalness" = "roughness"
): THREE.CanvasTexture | THREE.Texture {
  const sourceImage = tex.image as
    HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined;
  if (!sourceImage || !sourceImage.width || !sourceImage.height) {
    return tex;
  }

  const width = sourceImage.width;
  const height = sourceImage.height;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(sourceImage as CanvasImageSource, 0, 0, width, height);

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  let baseData: Uint8ClampedArray | null = null;
  if (baseImage) {
    const baseCanvas = document.createElement("canvas");
    baseCanvas.width = width;
    baseCanvas.height = height;
    const baseCtx = baseCanvas.getContext("2d")!;
    baseCtx.drawImage(baseImage as CanvasImageSource, 0, 0, width, height);
    baseData = baseCtx.getImageData(0, 0, width, height).data;
  }

  // Only clean the back-side embossed text strip (u in [0.102, 0.156], v in [0.62, 0.915])
  // so the front-facing barrel faces, UV seam, and lower collar bevels remain 100% pristine.
  const minX = Math.floor(width * 0.102);
  const maxX = Math.floor(width * 0.156);
  const minY = Math.floor(height * 0.62);
  const maxY = Math.floor(height * 0.915);
  const refY = Math.floor(height * 0.08);

  for (let x = minX; x < maxX; x++) {
    const refIdx = (refY * width + x) * 4;
    const refR = data[refIdx];
    const refG = data[refIdx + 1];
    const refB = data[refIdx + 2];
    for (let y = minY; y < maxY; y++) {
      const idx = (y * width + x) * 4;
      data[idx] = refR;
      data[idx + 1] = refG;
      data[idx + 2] = refB;
    }
  }

  // Inject tactile 3D grain normals and roughness into both the sharpened cedar wood cone and graphite tip
  if (baseData && (mapKind === "normal" || mapKind === "roughness")) {
    const coneMinX = Math.floor(width * 0.35);
    const eps = 1.0 / 256.0;
    for (let y = 0; y < height; y++) {
      const vNorm = ((y / height) * 5.5) % 1.0;
      const vWoodNorm = ((y / height) * 3.5) % 1.0;
      for (let x = coneMinX; x < width; x++) {
        const idx = (y * width + x) * 4;
        const br = baseData[idx];
        const bg = baseData[idx + 1];
        const bb = baseData[idx + 2];

        if (isGraphiteCorePixel(br, bg, bb)) {
          const uNorm = (((x - coneMinX) / (width - coneMinX)) * 5.5) % 1.0;
          const gCenter = sampleGraphiteGrainField(uNorm, vNorm);

          if (mapKind === "normal") {
            const gRight = sampleGraphiteGrainField(
              (uNorm + eps) % 1.0,
              vNorm
            ).height;
            const gUp = sampleGraphiteGrainField(
              uNorm,
              (vNorm + eps) % 1.0
            ).height;
            const dU = (gRight - gCenter.height) * 2.4;
            const dV = (gUp - gCenter.height) * 2.4;

            const origNx = (data[idx] / 255) * 2 - 1;
            const origNy = (data[idx + 1] / 255) * 2 - 1;
            const origNz = Math.max(0.2, (data[idx + 2] / 255) * 2 - 1);

            let nx = origNx + dU;
            let ny = origNy + dV;
            let nz = origNz;
            const len = Math.hypot(nx, ny, nz) || 1;
            nx /= len;
            ny /= len;
            nz /= len;

            data[idx] = Math.max(
              0,
              Math.min(255, Math.round((nx * 0.5 + 0.5) * 255))
            );
            data[idx + 1] = Math.max(
              0,
              Math.min(255, Math.round((ny * 0.5 + 0.5) * 255))
            );
            data[idx + 2] = Math.max(
              128,
              Math.min(255, Math.round((nz * 0.5 + 0.5) * 255))
            );
          } else {
            const roughByte = Math.max(
              70,
              Math.min(235, Math.round(gCenter.roughness * 255))
            );
            data[idx + 1] = roughByte;
          }
        } else if (
          computeSmoothLacquerWeight(br, bg, bb) < 0.5 &&
          bb >= 95 &&
          br >= 155
        ) {
          const uWoodNorm = (((x - coneMinX) / (width - coneMinX)) * 3.5) % 1.0;
          const wCenter = sampleCedarWoodGrainField(uWoodNorm, vWoodNorm);

          if (mapKind === "normal") {
            const wRight = sampleCedarWoodGrainField(
              (uWoodNorm + eps) % 1.0,
              vWoodNorm
            ).height;
            const wUp = sampleCedarWoodGrainField(
              uWoodNorm,
              (vWoodNorm + eps) % 1.0
            ).height;
            const dU = (wRight - wCenter.height) * 2.1;
            const dV = (wUp - wCenter.height) * 2.1;

            const origNx = (data[idx] / 255) * 2 - 1;
            const origNy = (data[idx + 1] / 255) * 2 - 1;
            const origNz = Math.max(0.2, (data[idx + 2] / 255) * 2 - 1);

            let nx = origNx + dU;
            let ny = origNy + dV;
            let nz = origNz;
            const len = Math.hypot(nx, ny, nz) || 1;
            nx /= len;
            ny /= len;
            nz /= len;

            data[idx] = Math.max(
              0,
              Math.min(255, Math.round((nx * 0.5 + 0.5) * 255))
            );
            data[idx + 1] = Math.max(
              0,
              Math.min(255, Math.round((ny * 0.5 + 0.5) * 255))
            );
            data[idx + 2] = Math.max(
              128,
              Math.min(255, Math.round((nz * 0.5 + 0.5) * 255))
            );
          } else {
            const roughByte = Math.max(
              110,
              Math.min(235, Math.round(wCenter.roughness * 255))
            );
            data[idx + 1] = roughByte;
          }
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const cleaned = new THREE.CanvasTexture(canvas);
  cleaned.colorSpace = tex.colorSpace;
  cleaned.flipY = false;
  cleaned.wrapS = tex.wrapS;
  cleaned.wrapT = tex.wrapT;
  cleaned.needsUpdate = true;
  return cleaned;
}

/**
 * Aligns the loaded pencil.glb hierarchy so its exact sharpened graphite tip vertex
 * sits at (0, 0, 0) and its barrel extends upward along +Y with normalized unit length 1.0.
 * Preserves pencil.glb's authored vertex normals across the barrel UV seam so no artificial
 * crease line appears on the barrel, and bakes the sole Crimson barrel texture once at load.
 */
function normalizeAndAlignPencilGLB(
  gltfScene: THREE.Group,
  bodyColor: string,
  brandText: string
): THREE.Group {
  gltfScene.updateMatrixWorld(true);

  const box = new THREE.Box3();
  const vertex = new THREE.Vector3();
  const minXPoint = new THREE.Vector3(Infinity, 0, 0);
  const meshes: THREE.Mesh[] = [];

  gltfScene.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) {
      const mesh = node as THREE.Mesh;
      meshes.push(mesh);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;

      const posAttr = mesh.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      if (posAttr) {
        let localMinX = Infinity;
        let localMaxX = -Infinity;
        for (let i = 0; i < posAttr.count; i++) {
          const lx = posAttr.getX(i);
          if (lx < localMinX) localMinX = lx;
          if (lx > localMaxX) localMaxX = lx;
        }
        const localLen = Math.max(1e-4, localMaxX - localMinX);

        // Gently refine only the innermost writing nib ring (normX in (0.001, 0.008))
        // while keeping the barrel and collar geometry & authored vertex normals 100% intact.
        for (let i = 0; i < posAttr.count; i++) {
          const lx = posAttr.getX(i);
          const normX = (lx - localMinX) / localLen;
          if (normX > 0.001 && normX < 0.008) {
            const ly = posAttr.getY(i);
            const lz = posAttr.getZ(i);
            posAttr.setXYZ(i, lx, ly * 0.74, lz * 0.74);
          }
        }
        posAttr.needsUpdate = true;

        for (let i = 0; i < posAttr.count; i++) {
          vertex.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
          box.expandByPoint(vertex);
          if (vertex.x < minXPoint.x) {
            minXPoint.copy(vertex);
          }
        }
      }
    }
  });

  const totalLengthX = Math.max(1e-4, box.max.x - box.min.x);
  gltfScene.position.sub(minXPoint);

  const tipPivotGroup = new THREE.Group();
  tipPivotGroup.name = "AlignedPencilGLBPivot";
  const unitScale = 1.0 / totalLengthX;
  tipPivotGroup.scale.setScalar(unitScale);
  tipPivotGroup.rotation.z = Math.PI / 2;
  tipPivotGroup.add(gltfScene);

  let originalBaseImage:
    HTMLImageElement | HTMLCanvasElement | ImageBitmap | null = null;
  for (const mesh of meshes) {
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (mat && mat.map && mat.map.image && !originalBaseImage) {
      originalBaseImage = mat.map.image as HTMLImageElement;
    }
  }

  const crimsonTexture = originalBaseImage
    ? tintBarrelRegionInTexture(originalBaseImage, bodyColor, brandText)
    : null;

  for (const mesh of meshes) {
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (mat) {
      if (mat.normalMap) {
        mat.normalMap = cleanStampedTextFromMap(
          mat.normalMap,
          originalBaseImage,
          "normal"
        );
      }
      if (mat.roughnessMap) {
        mat.roughnessMap = cleanStampedTextFromMap(
          mat.roughnessMap,
          originalBaseImage,
          "roughness"
        );
      }
      if (mat.metalnessMap && mat.metalnessMap !== mat.roughnessMap) {
        mat.metalnessMap = cleanStampedTextFromMap(
          mat.metalnessMap,
          originalBaseImage,
          "metalness"
        );
      }
      if (crimsonTexture) {
        mat.color.set("#ffffff");
        mat.map = crimsonTexture;
      }
      mat.envMapIntensity = 0.28;
      mat.roughness = Math.max(mat.roughness ?? 0.5, 0.56);
      mat.needsUpdate = true;
    }
  }

  return tipPivotGroup;
}

/**
 * Decoupled Static Pencil Component:
 * - Uses Crimson (`#c42318`) as the sole default barrel color without runtime color-switching overhead.
 * - Local orientation (`rotation`) and geometry scale (`scale`, `radiusScale`) are configured
 *   statically once on `modelContainer` so the pencil NEVER rotates, tilts, or vibrates.
 * - Only `anchorGroup.position` translates in lockstep with the camera and active tip.
 */
export const Pencil: React.FC<PencilProps> = ({
  parentGroup,
  state,
  modelUrl = "/registry/living-sketch/pencil.glb",
  colorId,
  bodyColor,
  brandText = "ASHISH",
  onModelLoaded,
}) => {
  const effectiveHexColor = colorId
    ? PENCIL_COLOR_HEX[colorId]
    : (bodyColor ?? PENCIL_COLOR_HEX[DEFAULT_PENCIL_COLOR_ID]);
  const anchorGroupRef = useRef<THREE.Group | null>(null);
  const modelContainerRef = useRef<THREE.Group | null>(null);
  const onModelLoadedRef = useRef(onModelLoaded);
  onModelLoadedRef.current = onModelLoaded;
  const bodyColorRef = useRef(effectiveHexColor);
  bodyColorRef.current = effectiveHexColor;
  const brandTextRef = useRef(brandText);
  brandTextRef.current = brandText;

  useEffect(() => {
    if (!parentGroup) return;

    let cancelled = false;

    const anchorGroup = new THREE.Group();
    anchorGroup.name = "PencilAnchorGroup";
    parentGroup.add(anchorGroup);
    anchorGroupRef.current = anchorGroup;

    // Static model container: rotation and scale are set once and locked
    const modelContainer = new THREE.Group();
    modelContainer.name = "PencilStaticModelContainer";
    modelContainer.rotation.copy(STATIC_PENCIL_ROTATION);
    const defaultRadial =
      DEFAULT_PENCIL_PATH_CONFIG.scale * DEFAULT_PENCIL_PATH_CONFIG.radiusScale;
    modelContainer.scale.set(
      defaultRadial,
      DEFAULT_PENCIL_PATH_CONFIG.scale,
      defaultRadial
    );
    anchorGroup.add(modelContainer);
    modelContainerRef.current = modelContainer;

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (cancelled) return;
        const wrapper = normalizeAndAlignPencilGLB(
          gltf.scene,
          bodyColorRef.current,
          brandTextRef.current
        );
        modelContainer.clear();
        modelContainer.add(wrapper);
        onModelLoadedRef.current?.("glb");
      },
      undefined,
      (err) => {
        console.error("Failed to load pencil.glb:", err);
      }
    );

    return () => {
      cancelled = true;
      parentGroup.remove(anchorGroup);
    };
  }, [parentGroup, modelUrl]);

  // Apply custom static rotation/scale only if overridden via config props
  useLayoutEffect(() => {
    const modelContainer = modelContainerRef.current;
    if (!modelContainer) return;
    modelContainer.rotation.copy(state.rotation);
    const radial = state.scale * (state.radiusScale ?? 1.38);
    modelContainer.scale.set(radial, state.scale, radial);
  }, [state.rotation, state.scale, state.radiusScale]);

  // Per-frame update: only translates the world anchor to the active graphite tip
  useLayoutEffect(() => {
    const anchor = anchorGroupRef.current;
    if (!anchor) return;
    anchor.position.copy(state.tipPosition);
  }, [state.tipPosition]);

  return null;
};
