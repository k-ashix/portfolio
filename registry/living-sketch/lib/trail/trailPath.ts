import * as THREE from "three";

export interface TrailWaypoint {
  x: number;
  y: number;
  z?: number;
  pressure?: number;
}

export interface TrailPathSettings {
  waypoints?: TrailWaypoint[];
  /**
   * Initial lead-in portion of the path already visible at frame 0 so the girl
   * stands on a drawn trail across the left 70% of the screen from the first frame.
   */
  baseRevealRatio?: number;
  baseStrokeWidth?: number;
  /** Graphite texture intensity (~0.45 = 45% texture by default) */
  grainIntensity?: number;
}

export interface GraphiteVariation {
  widthMultiplier: number;
  opacityMultiplier: number;
  grainDensity: number;
}

/**
 * Physical graphite nib-to-paper mechanics evaluated along the curve:
 * - `curvature`: signed curvature kappa (rad / world unit)
 * - `nibCrossSection`: directional width factor from the fixed -0.33 rad conical nib bevel
 * - `contactPressure`: combined waypoint + curvature-driven downward nib pressure
 * - `graphiteTransferDensity`: pigment deposition density on paper tooth
 */
export interface TrailPhysicsSample {
  curvature: number;
  nibCrossSection: number;
  contactPressure: number;
  graphiteTransferDensity: number;
}

export interface TrailPathSample {
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  normal: THREE.Vector3;
  arcLength: number;
  normalizedU: number;
  pressure: number;
  variation: GraphiteVariation;
  physics: TrailPhysicsSample;
}

export interface ComputedTrailPath {
  samples: TrailPathSample[];
  totalLength: number;
  baseRevealRatio: number;
  baseStrokeWidth: number;
  grainIntensity: number;
}

export const DEFAULT_TRAIL_GRAIN_INTENSITY = 0.45;

/**
 * Maximum world-unit arc length kept active in the GPU/CPU sliding window at any moment.
 * Over the 90-second loop (~131 world units total), only the visible 7.5-unit window
 * behind the pencil tip (~420 samples max) is loaded and rendered on demand.
 */
export const VISIBLE_TRAIL_WINDOW_UNITS = 7.5;

/**
 * Deterministic spatial hash in [0, 1] from a 1D coordinate.
 */
export function spatialHash1D(x: number): number {
  const s = Math.sin(x * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Smooth 1D value noise evaluated at spatial coordinate x.
 */
export function spatialValueNoise1D(x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3.0 - 2.0 * f);
  return THREE.MathUtils.lerp(spatialHash1D(i), spatialHash1D(i + 1), u);
}

/**
 * Deterministic multi-octave graphite variation indexed strictly by arc-length `s`.
 * Calibrated around 45% texture (`grainIntensity = 0.45`).
 */
export function getDeterministicGraphiteVariation(
  arcLength: number,
  grainIntensity = DEFAULT_TRAIL_GRAIN_INTENSITY
): GraphiteVariation {
  const n1 = spatialValueNoise1D(arcLength * 2.2) * 2 - 1;
  const n2 = spatialValueNoise1D(arcLength * 6.4 + 17.3) * 2 - 1;
  const n3 = spatialValueNoise1D(arcLength * 14.0 + 91.7) * 2 - 1;

  const intensity = THREE.MathUtils.clamp(grainIntensity, 0.05, 1.5);

  const widthMultiplier = THREE.MathUtils.clamp(
    1.0 + 0.032 * n1 * intensity,
    0.94,
    1.06
  );

  const opacityMultiplier = THREE.MathUtils.clamp(
    0.95 + (0.04 * n1 + 0.04 * n2) * intensity,
    0.88,
    1.0
  );

  const grainDensity = THREE.MathUtils.clamp(
    0.82 + (0.11 * n2 + 0.08 * n3) * intensity,
    0.65,
    1.0
  );

  return {
    widthMultiplier,
    opacityMultiplier,
    grainDensity,
  };
}

/**
 * Evaluates physical graphite nib-to-paper mechanics at a point along the curve:
 * 1. Conical Nib Bevel Cross-Section: Because the pencil is held at a static diagonal tilt
 *    (`baseTiltZ = -0.33` rad), rising strokes sweep more perpendicular to the nib bevel
 *    (slightly wider contact footprint), while descending strokes glide more parallel.
 * 2. Curvature Inflection Pressure: Valleys (`curvature > 0`) naturally receive slightly
 *    higher downward hand weight, while crests (`curvature < 0`) release pressure slightly.
 */
export function evaluateTrailPhysics(
  tangent: THREE.Vector3,
  curvature: number,
  basePressure: number,
  grainDensity: number
): TrailPhysicsSample {
  const slopeAngle = Math.atan2(tangent.y, tangent.x);
  // Static nib bevel angle (-0.33 rad) creates natural calligraphic cross-section variation
  const nibCrossSection = THREE.MathUtils.clamp(
    1.0 + 0.075 * Math.sin(slopeAngle + 0.33),
    0.91,
    1.09
  );

  // Downward hand weight increases in concave valleys (curvature > 0) and lightens over convex crests
  const curvatureWeight = THREE.MathUtils.clamp(curvature * 0.14, -0.07, 0.09);
  const contactPressure = THREE.MathUtils.clamp(
    basePressure * (1.0 + curvatureWeight),
    0.86,
    1.14
  );

  const graphiteTransferDensity = THREE.MathUtils.clamp(
    0.82 + 0.12 * contactPressure + 0.06 * grainDensity,
    0.72,
    1.0
  );

  return {
    curvature,
    nibCrossSection,
    contactPressure,
    graphiteTransferDensity,
  };
}

export interface SpeedOpacityParams {
  /** Instantaneous or effective pencil movement speed multiplier (0 when paused, ~1.5-4.5 during motion) */
  movementSpeed: number;
  /** Local nib-to-paper contact pressure along the curve [0.86, 1.14] */
  contactPressure?: number;
  /** Signed curve curvature (rad / world unit) */
  curvature?: number;
  /** Deterministic paper-tooth opacity multiplier [0.88, 1.0] */
  variationOpacity?: number;
  /** Arc-length distance behind the active pencil tip (>= 0) */
  distFromTip?: number;
}

/**
 * Computes pressure-sensitive, velocity-dependent line opacity in [0.42, 1.0]
 * that mimics real physical graphite pencil drawing:
 * - Slower, deliberate movement deposits denser graphite into the paper tooth -> higher opacity (~0.92 - 1.00).
 * - Faster movement skims across paper tooth peaks -> lighter, more translucent opacity (~0.62 - 0.85).
 * - Higher downward hand contact pressure in curve valleys increases opacity, while rapid inflection crests lighten it.
 */
export function computePressureSensitiveLineOpacity(
  params: SpeedOpacityParams
): number {
  const {
    movementSpeed,
    contactPressure = 1.0,
    curvature = 0.0,
    variationOpacity = 0.96,
    distFromTip = 0.2,
  } = params;

  const absSpeed = Math.max(0, movementSpeed);
  // Normalize movement speed around typical world velocity range [0.5 .. 4.5]
  // Slower strokes -> speedFactor near 1.0; faster strokes -> speedFactor near 0.68
  const normalizedSpeed = THREE.MathUtils.clamp((absSpeed - 0.6) / 3.8, 0, 1);
  const velocityAttenuation = 1.0 - 0.32 * Math.pow(normalizedSpeed, 0.85);

  // Local tangential speed modulation: sharper curves naturally slow down a real hand stroke
  // and increase dwell time / pigment transfer, whereas straight fast runs skim faster
  const curveDwellBoost = THREE.MathUtils.clamp(
    Math.abs(curvature) * 0.18,
    0,
    0.08
  );

  // Combine contact pressure [0.86..1.14] with velocity attenuation and paper tooth variation
  const pressureFactor = THREE.MathUtils.clamp(
    0.72 + (contactPressure - 0.86) * 1.15,
    0.68,
    1.08
  );

  // Fresh graphite tip contact feathering right at the active nib (distFromTip < 0.035)
  const nibEntryTaper =
    distFromTip < 0.035
      ? THREE.MathUtils.clamp(0.74 + (distFromTip / 0.035) * 0.26, 0.74, 1.0)
      : 1.0;

  const rawOpacity =
    (velocityAttenuation + curveDwellBoost) *
    pressureFactor *
    variationOpacity *
    nibEntryTaper;

  return Number(THREE.MathUtils.clamp(rawOpacity, 0.42, 1.0).toFixed(4));
}

/**
 * Generates the 90-second unified path waypoints (`x` from `-4.5` to `+126.0`, ~131 world units).
 * Waypoints are spaced every ~1.25 world units horizontally with expressive vertical curves
 * (`y` undulating smoothly between `-1.08` and `-0.68`) so that inside the viewport (`~1.5` to `3.5`
 * world units wide), the trail is visibly, gracefully curved at every moment of the 90-second loop
 * instead of stretching out into a flat line—while remaining strictly monotonic in X
 * (zero circles, zero self-intersections, and zero sharp corners).
 */
export function getUnifiedFlowWaypoints(): TrailWaypoint[] {
  const waypoints: TrailWaypoint[] = [
    // Lead-in segment across the left 70% of the screen at progress = 0
    { x: -4.5, y: -0.92, z: 0, pressure: 0.98 },
    { x: -3.2, y: -0.86, z: 0, pressure: 0.99 },
    { x: -1.8, y: -0.94, z: 0, pressure: 1.0 },
    { x: -0.4, y: -0.88, z: 0, pressure: 1.0 },
  ];

  // 100 sculpted curve waypoints across 90 seconds (x = 0.85 -> 126.0)
  // Combines two smooth harmonic waves + gentle horizon drift so every 2.5-unit window
  // inside the screen displays a clear, organic S-curve or rolling hill/valley.
  const count = 100;
  const stepX = 1.26;
  for (let i = 1; i <= count; i++) {
    const x = Number((-0.4 + i * stepX).toFixed(2));
    // Smooth envelope so the curve starts gently from x = -0.4 without any sudden steering jump
    const env = Math.min(1.0, i / 3.0);
    const primaryWave = Math.sin(i * 0.82) * 0.145;
    const secondaryWave = Math.cos(i * 0.43 + 0.6) * 0.065;
    const y = Number((-0.88 + env * (primaryWave + secondaryWave)).toFixed(4));
    const pressure = Number(
      (0.98 - 0.04 * Math.sin(i * 0.82) + 0.02 * Math.cos(i * 0.5)).toFixed(3)
    );
    waypoints.push({ x, y, z: 0, pressure });
  }

  return waypoints;
}

/**
 * Builds the arc-length parameterized single trail path using a high-resolution
 * Catmull-Rom spline with physical curvature and nib-contact attributes.
 */
export function buildTrailPath(
  settings: TrailPathSettings = {}
): ComputedTrailPath {
  const waypoints =
    settings.waypoints && settings.waypoints.length >= 2
      ? settings.waypoints
      : getUnifiedFlowWaypoints();

  // ~0.035 lead-in (~4.6 world units) so at progress=0 the trail spans across the left 70% in both portrait & landscape
  const baseRevealRatio = THREE.MathUtils.clamp(
    settings.baseRevealRatio ?? 0.035,
    0.0,
    0.95
  );
  const baseStrokeWidth = settings.baseStrokeWidth ?? 0.0155;
  const grainIntensity =
    settings.grainIntensity ?? DEFAULT_TRAIL_GRAIN_INTENSITY;

  const curvePoints = waypoints.map(
    (wp) => new THREE.Vector3(wp.x, wp.y, wp.z ?? 0)
  );
  const spline = new THREE.CatmullRomCurve3(
    curvePoints,
    false,
    "centripetal",
    0.5
  );

  const totalApproxLen = spline.getLength();
  const sampleStep = 0.018;
  const sampleCount = Math.min(
    8000,
    Math.max(800, Math.ceil(totalApproxLen / sampleStep))
  );
  const samples: TrailPathSample[] = [];

  const spacedPoints = spline.getSpacedPoints(sampleCount);

  let accumulatedArc = 0;
  for (let i = 0; i <= sampleCount; i++) {
    const u = i / sampleCount;
    const finalPos = spacedPoints[i];
    if (i > 0) {
      accumulatedArc += finalPos.distanceTo(spacedPoints[i - 1]);
    }

    const wpFloat = u * (waypoints.length - 1);
    const wpIdx = Math.min(waypoints.length - 2, Math.floor(wpFloat));
    const wpFrac = wpFloat - wpIdx;
    const pressure = THREE.MathUtils.lerp(
      waypoints[wpIdx].pressure ?? 1.0,
      waypoints[wpIdx + 1].pressure ?? 1.0,
      wpFrac
    );

    const variation = getDeterministicGraphiteVariation(
      accumulatedArc,
      grainIntensity
    );

    samples.push({
      position: finalPos,
      tangent: new THREE.Vector3(1, 0, 0),
      normal: new THREE.Vector3(0, 1, 0),
      arcLength: accumulatedArc,
      normalizedU: u,
      pressure,
      variation,
      physics: {
        curvature: 0,
        nibCrossSection: 1,
        contactPressure: pressure,
        graphiteTransferDensity: 0.9,
      },
    });
  }

  const totalLength = Math.max(1e-5, accumulatedArc);

  // First pass: compute smooth unit tangents and normals
  for (let i = 0; i < samples.length; i++) {
    const prev = samples[Math.max(0, i - 1)].position;
    const next = samples[Math.min(samples.length - 1, i + 1)].position;
    const tangent = new THREE.Vector3().subVectors(next, prev);
    if (tangent.lengthSq() > 1e-10) {
      tangent.normalize();
    } else {
      tangent.set(1, 0, 0);
    }
    samples[i].tangent.copy(tangent);
    samples[i].normal.set(-tangent.y, tangent.x, 0).normalize();
    samples[i].normalizedU = samples[i].arcLength / totalLength;
  }

  // Second pass: compute signed curvature and physical graphite deposition parameters
  for (let i = 0; i < samples.length; i++) {
    const prevIdx = Math.max(0, i - 2);
    const nextIdx = Math.min(samples.length - 1, i + 2);
    const ds = Math.max(
      1e-4,
      samples[nextIdx].arcLength - samples[prevIdx].arcLength
    );
    const anglePrev = Math.atan2(
      samples[prevIdx].tangent.y,
      samples[prevIdx].tangent.x
    );
    const angleNext = Math.atan2(
      samples[nextIdx].tangent.y,
      samples[nextIdx].tangent.x
    );
    const curvature = (angleNext - anglePrev) / ds;

    samples[i].physics = evaluateTrailPhysics(
      samples[i].tangent,
      curvature,
      samples[i].pressure,
      samples[i].variation.grainDensity
    );
  }

  return {
    samples,
    totalLength,
    baseRevealRatio,
    baseStrokeWidth,
    grainIntensity,
  };
}

/**
 * Maps overall scene animation progress [0, 1] to the active revealed ratio along the trail path.
 */
export function getActiveRevealRatio(
  progress: number,
  baseRevealRatio = 0.035
): number {
  const clampedProgress = THREE.MathUtils.clamp(progress, 0, 1);
  return THREE.MathUtils.lerp(baseRevealRatio, 1.0, clampedProgress);
}

/**
 * Samples the computed trail path at a normalized ratio u in [0, 1].
 */
export function sampleTrailAtNormalized(
  path: ComputedTrailPath,
  u: number
): TrailPathSample {
  const clampedU = THREE.MathUtils.clamp(u, 0, 1);
  const targetArc = clampedU * path.totalLength;
  return sampleTrailAtArcLength(path, targetArc);
}

/**
 * Samples the computed trail path at an exact arc-length distance in [0, totalLength].
 */
export function sampleTrailAtArcLength(
  path: ComputedTrailPath,
  arcLength: number
): TrailPathSample {
  const samples = path.samples;
  if (samples.length === 0) {
    const defaultVar = getDeterministicGraphiteVariation(0);
    const defaultTan = new THREE.Vector3(1, 0, 0);
    return {
      position: new THREE.Vector3(0, 0, 0),
      tangent: defaultTan,
      normal: new THREE.Vector3(0, 1, 0),
      arcLength: 0,
      normalizedU: 0,
      pressure: 1,
      variation: defaultVar,
      physics: evaluateTrailPhysics(defaultTan, 0, 1, defaultVar.grainDensity),
    };
  }

  const clampedArc = THREE.MathUtils.clamp(arcLength, 0, path.totalLength);
  if (clampedArc <= samples[0].arcLength) return samples[0];
  if (clampedArc >= samples[samples.length - 1].arcLength) {
    return samples[samples.length - 1];
  }

  let low = 0;
  let high = samples.length - 1;
  while (low < high - 1) {
    const mid = (low + high) >> 1;
    if (samples[mid].arcLength <= clampedArc) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const a = samples[low];
  const b = samples[high];
  const span = Math.max(1e-6, b.arcLength - a.arcLength);
  const t = THREE.MathUtils.clamp((clampedArc - a.arcLength) / span, 0, 1);

  const position = new THREE.Vector3().lerpVectors(a.position, b.position, t);
  const tangent = new THREE.Vector3()
    .lerpVectors(a.tangent, b.tangent, t)
    .normalize();
  const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
  const pressure = THREE.MathUtils.lerp(a.pressure, b.pressure, t);
  const curvature = THREE.MathUtils.lerp(
    a.physics.curvature,
    b.physics.curvature,
    t
  );
  const variation = getDeterministicGraphiteVariation(
    clampedArc,
    path.grainIntensity
  );
  const physics = evaluateTrailPhysics(
    tangent,
    curvature,
    pressure,
    variation.grainDensity
  );

  return {
    position,
    tangent,
    normal,
    arcLength: clampedArc,
    normalizedU: clampedArc / Math.max(1e-5, path.totalLength),
    pressure,
    variation,
    physics,
  };
}
