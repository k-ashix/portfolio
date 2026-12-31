import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  SketchCharacters,
  SketchSynchronizationStats,
} from "./SketchCharacters";
import { GirlArtworkConfig } from "./girl/Girl";
import { GirlPathConfig } from "./girl/girlPath";
import { PencilColorId, PencilPathConfig } from "./pencil/pencilPath";
import {
  TrailPathSettings,
  buildTrailPath,
  computePressureSensitiveLineOpacity,
  getActiveRevealRatio,
  sampleTrailAtArcLength,
} from "./trail/trailPath";
import {
  advanceContinuousLoopProgress,
  computeVoiceTargetSpeed,
  getThemeTokens,
  stepSmoothedVoiceSpeed,
  type SketchThemeMode,
  type ThemeMode,
  type VoiceSpeedMappingConfig,
} from "@/registry/ui-controls";

export type CameraPresetId = "merged-studio";
export type { SketchThemeMode, ThemeMode };

/**
 * Target cinematic frame rate (24 frames per second) for authentic hand-drawn animation feel.
 */
export const TARGET_CINEMATIC_FPS = 24;

/**
 * Number of extra cinematic frames to hold at 100% completion before wrapping the loop
 * (24 frames at 24 FPS = 1.0 second hold).
 */
export const LOOP_EXTENSION_FRAMES = 24;

/**
 * Full duration of the animation loop in seconds (90 seconds = 2,160 frames at 24 FPS)
 * at default 1.0x playback speed.
 */
export const BASE_LOOP_DURATION_SECONDS = 90.0;

/**
 * Maps the user-selected speed preset to the stepped-up playback speed (+0.25x step-up across
 * lower/mid presets and 2.0x -> 2.5x at top preset):
 * - 0.5x -> 0.75x
 * - 1.0x -> 1.25x
 * - 1.5x -> 1.75x
 * - 2.0x -> 2.50x
 */
export function getSteppedUpPlaybackSpeed(speed: number): number {
  const clamped = Math.max(0.1, speed);
  if (Math.abs(clamped - 2.0) < 1e-4) {
    return 2.5;
  }
  if (clamped > 2.0) {
    return Number((clamped + 0.5).toFixed(2));
  }
  return Number((clamped + 0.25).toFixed(2));
}

/**
 * Maps the user-selected speed preset to the stepped-up (+0.25x) world velocity multiplier:
 * - 0.5x -> 1.50x
 * - 1.0x (default) -> 2.50x
 * - 1.5x -> 3.25x
 * - 2.0x -> 4.00x
 */
export function getTunedSpeedMultiplier(speed: number): number {
  const clamped = Math.max(0.1, speed);
  if (clamped <= 0.5) {
    return Number((clamped * 2.5 + 0.25).toFixed(2));
  }
  return Number((1.0 + clamped * 1.5).toFixed(2));
}

export interface DynamicAudioSpeedParams {
  /** Base user-selected speed preset (0.5x, 1.0x, 1.5x, 2.0x) */
  baseSpeed: number;
  /** Whether voice/audio-stream speed scaling is active */
  voiceModeActive: boolean;
  /** Pre-computed speech speed multiplier from SpeechSpeedControl (if no raw audio energy is supplied) */
  speechSpeedMultiplier?: number;
  /** Real-time normalized audio energy [0..1] sampled from an active audio input stream */
  audioEnergy?: number | null;
  /** Real-time syllable cadence modulation factor [0..1] derived from audio stream envelope */
  speechCadence?: number;
  /** Previous smoothed voice speed multiplier for continuous frame-to-frame smoothing */
  previousSmoothedVoiceSpeed?: number;
  /** Frame step duration in seconds (default: 1 / 24) */
  dtSeconds?: number;
  /** Current normalized loop progress [0..1] */
  currentProgress?: number;
  /** Base loop duration in seconds (default: 90.0s) */
  baseLoopDurationSeconds?: number;
  /** Optional custom voice mapping thresholds */
  mappingConfig?: VoiceSpeedMappingConfig;
}

export interface DynamicAudioPlaybackState {
  /** Smoothed voice speed multiplier (0.0 on silence, 0.35x..2.2x during speech) */
  voiceMultiplier: number;
  /** True when voiceModeActive is enabled and the user is silent/paused */
  isVoicePaused: boolean;
  /** Effective loop speed scaling the 90-second loop relative to speech cadence */
  normalizedLoopSpeed: number;
  /** Effective world-space character & trail velocity multiplier */
  effectiveMovementSpeed: number;
  /** Updated loop progress in [0..1) scaled by the real-time audio cadence */
  nextProgress: number;
  /** Virtual playback time in [0, baseLoopDurationSeconds] preserving the 90-second timeline */
  virtualPlaybackTimeSeconds: number;
  /** Pressure-sensitive line opacity [0.42..1.0] derived from active movement speed */
  strokeOpacity: number;
}

/**
 * Dynamically calculates animation playback speed, virtual playback time, and 90-second loop
 * progress from real-time audio stream energy & speech cadence (or the pre-smoothed speech multiplier).
 */
export function calculateDynamicAudioPlaybackSpeed(
  params: DynamicAudioSpeedParams
): DynamicAudioPlaybackState {
  const {
    baseSpeed,
    voiceModeActive,
    speechSpeedMultiplier = 1.0,
    audioEnergy = null,
    speechCadence = 0.5,
    previousSmoothedVoiceSpeed,
    dtSeconds = 1 / TARGET_CINEMATIC_FPS,
    currentProgress = 0.0,
    baseLoopDurationSeconds = BASE_LOOP_DURATION_SECONDS,
    mappingConfig,
  } = params;

  let voiceMultiplier = speechSpeedMultiplier;
  if (voiceModeActive && typeof audioEnergy === "number") {
    const targetVoiceSpeed = computeVoiceTargetSpeed(
      audioEnergy,
      speechCadence,
      mappingConfig
    );
    voiceMultiplier =
      typeof previousSmoothedVoiceSpeed === "number"
        ? stepSmoothedVoiceSpeed(
            previousSmoothedVoiceSpeed,
            targetVoiceSpeed,
            dtSeconds
          )
        : targetVoiceSpeed;
  }

  const isVoicePaused = voiceModeActive && voiceMultiplier <= 0.02;
  const steppedBaseLoopSpeed = getSteppedUpPlaybackSpeed(baseSpeed);
  const tunedWorldSpeed = getTunedSpeedMultiplier(baseSpeed);

  const normalizedLoopSpeed = isVoicePaused
    ? 0.0
    : voiceModeActive
      ? Number(Math.max(0.1, steppedBaseLoopSpeed * voiceMultiplier).toFixed(3))
      : steppedBaseLoopSpeed;

  const effectiveMovementSpeed = isVoicePaused
    ? 0.0
    : voiceModeActive
      ? Number(Math.max(0.1, tunedWorldSpeed * voiceMultiplier).toFixed(3))
      : tunedWorldSpeed;

  const nextProgress = voiceModeActive
    ? advanceContinuousLoopProgress(
        currentProgress,
        dtSeconds,
        normalizedLoopSpeed,
        baseLoopDurationSeconds
      )
    : Math.min(
        1.0,
        Math.max(
          0,
          currentProgress +
            (dtSeconds * normalizedLoopSpeed) /
              Math.max(1e-4, baseLoopDurationSeconds)
        )
      );

  const virtualPlaybackTimeSeconds = Number(
    (nextProgress * baseLoopDurationSeconds).toFixed(4)
  );
  const strokeOpacity = computePressureSensitiveLineOpacity({
    movementSpeed: effectiveMovementSpeed,
    contactPressure: 1.0,
    curvature: 0.0,
    variationOpacity: 0.96,
    distFromTip: 0.15,
  });

  return {
    voiceMultiplier,
    isVoicePaused,
    normalizedLoopSpeed,
    effectiveMovementSpeed,
    nextProgress,
    virtualPlaybackTimeSeconds,
    strokeOpacity,
  };
}

export interface SketchAnimationLoopStepInput {
  /** Elapsed real time delta in seconds */
  dtSeconds: number;
  /** Whether playback is enabled */
  playing: boolean;
  /** User-selected base speed preset (0.5x, 1.0x, 1.5x, 2.0x) */
  baseSpeed: number;
  /** Whether audio/voice-driven speed scaling is active */
  voiceModeActive: boolean;
  /** Pre-smoothed speech speed multiplier from UI controller */
  speechSpeedMultiplier?: number;
  /** Optional real-time normalized audio energy [0..1] from active MediaStream */
  audioEnergy?: number | null;
  /** Optional real-time syllable cadence factor [0..1] from active MediaStream */
  speechCadence?: number;
  /** Optional controlled progress override [0..1] */
  controlledProgress?: number;
  /** Whether to loop at 100% completion */
  loop?: boolean;
  /** Callback fired when non-looping playback reaches 100% */
  onComplete?: () => void;
}

export interface SketchAnimationLoopSnapshot {
  /** Normalized progress in [0..1] across the 90-second structure */
  progress: number;
  /** Virtual playback time in [0..90] seconds within the 90-second loop structure */
  virtualTimeSeconds: number;
  /** Cumulative world-space animation time for character gait & hair physics */
  elapsedWorldTimeSeconds: number;
  /** Current smoothed voice speed multiplier */
  voiceMultiplier: number;
  /** True when paused due to silence in voice mode */
  isVoicePaused: boolean;
  /** Effective 90s loop playback rate multiplier */
  normalizedLoopSpeed: number;
  /** Effective world-space movement speed multiplier */
  effectiveMovementSpeed: number;
  /** Dynamic pressure-sensitive line opacity based on current movement speed */
  strokeOpacity: number;
  /** Number of 90-second loop wraps completed */
  loopWrapCount: number;
}

/**
 * Custom animation loop wrapper for `SketchScene` that dynamically calculates virtual
 * playback time (`0..90s`) and normalized progress (`0..1`) from the active audio stream,
 * allowing the animation to pause or scale speed smoothly without breaking the 90-second structure.
 */
export function createSketchAnimationLoopWrapper(
  initialProgress = 0.0,
  baseLoopDurationSeconds = BASE_LOOP_DURATION_SECONDS
) {
  let progress = Math.max(0, Math.min(1, initialProgress));
  let virtualTimeSeconds = progress * baseLoopDurationSeconds;
  let elapsedWorldTimeSeconds = 0;
  let smoothedVoiceSpeed = 0.0;
  let wasVoiceModeActive = false;
  let endHoldFrames = 0;
  let loopWrapCount = 0;

  const getSnapshot = (
    dynamicState?: DynamicAudioPlaybackState
  ): SketchAnimationLoopSnapshot => {
    const moveSpeed = dynamicState?.effectiveMovementSpeed ?? 2.5;
    return {
      progress,
      virtualTimeSeconds: Number(
        (progress * baseLoopDurationSeconds).toFixed(4)
      ),
      elapsedWorldTimeSeconds: Number(elapsedWorldTimeSeconds.toFixed(4)),
      voiceMultiplier: dynamicState?.voiceMultiplier ?? smoothedVoiceSpeed,
      isVoicePaused: dynamicState?.isVoicePaused ?? false,
      normalizedLoopSpeed: dynamicState?.normalizedLoopSpeed ?? 1.25,
      effectiveMovementSpeed: moveSpeed,
      strokeOpacity:
        dynamicState?.strokeOpacity ??
        computePressureSensitiveLineOpacity({ movementSpeed: moveSpeed }),
      loopWrapCount,
    };
  };

  const syncProgress = (nextProgress: number) => {
    progress = Math.max(0, Math.min(1, nextProgress));
    virtualTimeSeconds = progress * baseLoopDurationSeconds;
  };

  const step = (
    input: SketchAnimationLoopStepInput
  ): SketchAnimationLoopSnapshot => {
    const {
      dtSeconds,
      playing,
      baseSpeed,
      voiceModeActive,
      speechSpeedMultiplier = 1.0,
      audioEnergy = null,
      speechCadence = 0.5,
      controlledProgress,
      loop = true,
      onComplete,
    } = input;

    if (controlledProgress !== undefined) {
      syncProgress(controlledProgress);
    }

    const prevSmoothed =
      voiceModeActive && wasVoiceModeActive ? smoothedVoiceSpeed : undefined;
    wasVoiceModeActive = voiceModeActive;

    const dynamicState = calculateDynamicAudioPlaybackSpeed({
      baseSpeed,
      voiceModeActive,
      speechSpeedMultiplier,
      audioEnergy,
      speechCadence,
      previousSmoothedVoiceSpeed: prevSmoothed,
      dtSeconds,
      currentProgress: progress,
      baseLoopDurationSeconds,
    });

    smoothedVoiceSpeed = dynamicState.voiceMultiplier;

    if (playing && controlledProgress === undefined) {
      if (voiceModeActive) {
        endHoldFrames = 0;
        const prevProg = progress;
        progress = dynamicState.nextProgress;
        if (progress < prevProg) {
          loopWrapCount += 1;
        }
      } else {
        const rate =
          dynamicState.normalizedLoopSpeed /
          Math.max(1e-4, baseLoopDurationSeconds);
        if (progress >= 1.0) {
          endHoldFrames += 1;
          if (endHoldFrames > LOOP_EXTENSION_FRAMES) {
            endHoldFrames = 0;
            if (loop) {
              progress = 0.0;
              loopWrapCount += 1;
            } else {
              progress = 1.0;
              onComplete?.();
            }
          } else {
            progress = 1.0;
          }
        } else {
          progress = Math.min(1.0, progress + dtSeconds * rate);
          if (progress < 1.0) {
            endHoldFrames = 0;
          }
        }
      }

      virtualTimeSeconds = progress * baseLoopDurationSeconds;
      elapsedWorldTimeSeconds +=
        dtSeconds * dynamicState.effectiveMovementSpeed;
    } else if (playing) {
      elapsedWorldTimeSeconds +=
        dtSeconds * dynamicState.effectiveMovementSpeed;
    }

    return getSnapshot(dynamicState);
  };

  return {
    step,
    syncProgress,
    getSnapshot,
  };
}

/**
 * Vertical frustum height in world units at the z = 0 paper plane.
 * Kept constant across portrait and landscape so the Girl and Pencil visual weights
 * never change when rotating to landscape mode (only the visible trail length & width increase).
 */
export const VIEWPORT_WORLD_HEIGHT = 3.2;
const STUDIO_CAMERA_FOV = 34;
const STUDIO_CAMERA_DISTANCE =
  VIEWPORT_WORLD_HEIGHT /
  (2 * Math.tan(THREE.MathUtils.degToRad(STUDIO_CAMERA_FOV * 0.5)));

export interface SketchSceneProps {
  /** Whether the drawing animation is actively playing */
  playing?: boolean;
  /** Playback speed multiplier (default 1.0x; supports 0.5x, 1.0x, 1.5x, 2.0x) */
  speed?: number;
  /**
   * Automatic speed multiplier driven by real-time microphone speech detection.
   * When `voiceModeActive` is true, `0.0` pauses the animation when silent and scales
   * speed up/down with speech cadence.
   */
  speechSpeedMultiplier?: number;
  /**
   * Whether voice-driven continuous speed mode is active.
   * When active, the 90s animation pauses when the user pauses speaking (`speechSpeedMultiplier <= 0.02`)
   * and loops continuously across 5-minute / 10-minute+ voice sessions without stopping at 90s.
   */
  voiceModeActive?: boolean;
  /**
   * Optional real-time MediaStream audio input stream for direct in-scene speech cadence analysis.
   */
  audioStream?: MediaStream | null;
  /** Optional controlled progress override in [0, 1] */
  progress?: number;
  /** Whether to automatically loop when reaching 100% progress (+24 frames hold) */
  loop?: boolean;
  /** Light or Dark paper texture tone (supports dark mode) */
  theme?: SketchThemeMode;
  /**
   * Whether the girl's interior fill is transparent/paper-matched (true) or
   * uses the static soft warm white (#f2ede4) across both Light and Dark mode (false).
   */
  girlTransparentFill?: boolean;
  /** Fired when progress reaches 1.0 */
  onComplete?: () => void;
  /** Throttled telemetry callback for external inspection */
  onStatsUpdate?: (stats: SketchSynchronizationStats) => void;
  /** Unified trail path configuration */
  pathSettings?: TrailPathSettings;
  /** 3D Pencil pose and Crimson/Cadmium tint configuration */
  pencilConfig?: PencilPathConfig & {
    colorId?: PencilColorId;
    bodyColor?: string;
    brandText?: string;
    modelUrl?: string;
  };
  /** Girl character route, stride, and vector artwork configuration */
  girlConfig?: GirlPathConfig & {
    artworkConfig?: GirlArtworkConfig;
  };
  /** Camera framing mode (defaults to 'merged-studio') */
  cameraPreset?: CameraPresetId;
  className?: string;
}

interface CameraTargetPose {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
}

/**
 * Computes the camera pose implementing the 70% / 30% screen division:
 * - Left 70% of the screen width (`[0%, 70%]`): Girl character and her curved charcoal trail.
 * - Right 30% of the screen width (`[70%, 100%]`): Static partial diagonal view of the 3D pencil
 *   from its graphite tip at ~70% screen width up to where the barrel holds the top-right corner.
 */
export function computeMergedStudioCameraPose(
  _progress: number,
  aspect: number,
  tipPosition: THREE.Vector3,
  _cameraPreset: CameraPresetId = "merged-studio"
): CameraTargetPose {
  const safeAspect = Math.max(0.35, aspect || 1.0);
  const visibleWorldWidth = VIEWPORT_WORLD_HEIGHT * safeAspect;

  const horizontalSpan =
    safeAspect <= 1.0 ? visibleWorldWidth : Math.min(visibleWorldWidth, 3.6);
  const lookAtX = tipPosition.x - 0.19 * horizontalSpan;
  const lookAtY = tipPosition.y + 0.18 * VIEWPORT_WORLD_HEIGHT;
  const lookAt = new THREE.Vector3(lookAtX, lookAtY, 0);

  const angleAzimuth = -0.025;
  const angleElevation = 0.022;

  const offsetX = STUDIO_CAMERA_DISTANCE * Math.sin(angleAzimuth);
  const offsetY = STUDIO_CAMERA_DISTANCE * Math.sin(angleElevation);
  const offsetZ =
    STUDIO_CAMERA_DISTANCE * Math.cos(angleAzimuth) * Math.cos(angleElevation);

  const position = new THREE.Vector3(
    lookAt.x + offsetX,
    lookAt.y + offsetY,
    lookAt.z + offsetZ
  );

  return {
    position,
    lookAt,
    fov: STUDIO_CAMERA_FOV,
  };
}

/**
 * Generates an archival drawing paper texture in either Light ('light') or Dark ('dark') tone.
 */
function createArchivalPaperTexture(
  theme: SketchThemeMode = "light"
): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(
    width * 0.46,
    height * 0.48,
    width * 0.08,
    width * 0.5,
    height * 0.5,
    width * 0.72
  );

  const tokens = getThemeTokens(theme);
  grad.addColorStop(0.0, tokens.paperGradientStops[0]);
  grad.addColorStop(0.7, tokens.paperGradientStops[1]);
  grad.addColorStop(1.0, tokens.paperGradientStops[2]);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const SketchScene: React.FC<SketchSceneProps> = ({
  playing = true,
  speed = 1.0,
  speechSpeedMultiplier = 1.0,
  voiceModeActive = false,
  audioStream = null,
  progress: controlledProgress,
  loop = true,
  theme = "light",
  girlTransparentFill = false,
  onComplete,
  onStatsUpdate,
  pathSettings,
  pencilConfig,
  girlConfig,
  cameraPreset = "merged-studio",
  className = "",
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const charactersRootRef = useRef<THREE.Group | null>(null);
  const paperMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const lightPaperTexRef = useRef<THREE.CanvasTexture | null>(null);
  const darkPaperTexRef = useRef<THREE.CanvasTexture | null>(null);
  const requestRenderRef = useRef<
    ((tipOverride?: THREE.Vector3) => void) | null
  >(null);
  const streamAnalyserRef = useRef<AnalyserNode | null>(null);
  const streamFreqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const prevAudioEnergyRef = useRef<number>(0);
  const cadenceEnvelopeRef = useRef<number>(0.45);
  const smoothedStreamVoiceSpeedRef = useRef<number>(speechSpeedMultiplier);

  const [sceneReady, setSceneReady] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const [internalProgress, setInternalProgress] = useState<number>(
    controlledProgress ?? 0.0
  );
  const elapsedTimeRef = useRef<number>(0);

  const effectiveProgress =
    controlledProgress !== undefined ? controlledProgress : internalProgress;

  const trackingPath = useMemo(
    () => buildTrailPath(pathSettings),
    [
      pathSettings?.baseRevealRatio,
      pathSettings?.baseStrokeWidth,
      pathSettings?.grainIntensity,
      pathSettings?.waypoints,
    ]
  );
  const trackingPathRef = useRef(trackingPath);
  trackingPathRef.current = trackingPath;

  const playingRef = useRef(playing);
  playingRef.current = playing;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const speechMultiplierRef = useRef(speechSpeedMultiplier);
  speechMultiplierRef.current = speechSpeedMultiplier;
  const voiceModeActiveRef = useRef(voiceModeActive);
  voiceModeActiveRef.current = voiceModeActive;
  const loopRef = useRef(loop);
  loopRef.current = loop;
  const controlledProgressRef = useRef(controlledProgress);
  controlledProgressRef.current = controlledProgress;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const cameraPresetRef = useRef(cameraPreset);
  cameraPresetRef.current = cameraPreset;

  const progressRef = useRef(effectiveProgress);
  if (controlledProgress !== undefined) {
    progressRef.current = controlledProgress;
  }

  // Connect optional direct real-time MediaStream audio input for in-scene cadence analysis
  useEffect(() => {
    if (!audioStream) {
      streamAnalyserRef.current = null;
      streamFreqDataRef.current = null;
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const audioCtx = new AudioCtx();
    const source = audioCtx.createMediaStreamSource(audioStream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(analyser);

    streamAnalyserRef.current = analyser;
    streamFreqDataRef.current = new Uint8Array(
      new ArrayBuffer(analyser.frequencyBinCount)
    );

    return () => {
      streamAnalyserRef.current = null;
      streamFreqDataRef.current = null;
      audioCtx.close().catch(() => {});
    };
  }, [audioStream]);

  const lastStatsEmitRef = useRef(0);
  const onStatsUpdateRef = useRef(onStatsUpdate);
  onStatsUpdateRef.current = onStatsUpdate;

  const handleSynchronizedUpdate = useCallback(
    (stats: SketchSynchronizationStats) => {
      const now = performance.now();
      if (
        now - lastStatsEmitRef.current > 120 ||
        stats.progress <= 0.001 ||
        stats.progress >= 0.999
      ) {
        lastStatsEmitRef.current = now;
        onStatsUpdateRef.current?.(stats);
      }
    },
    []
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth || 390;
    const height = container.clientHeight || window.innerHeight || 844;
    setIsLandscape(width > height);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;

    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = null;
    sceneRef.current = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    pmremGenerator.dispose();

    const aspect = width / Math.max(1, height);
    const initialPath = trackingPathRef.current;
    const initialReveal = getActiveRevealRatio(
      progressRef.current,
      initialPath.baseRevealRatio
    );
    const initialTip = sampleTrailAtArcLength(
      initialPath,
      initialReveal * initialPath.totalLength
    ).position;

    const initialCamPose = computeMergedStudioCameraPose(
      progressRef.current,
      aspect,
      initialTip,
      cameraPresetRef.current
    );
    const camera = new THREE.PerspectiveCamera(
      initialCamPose.fov,
      aspect,
      0.1,
      50
    );
    camera.position.copy(initialCamPose.position);
    camera.lookAt(initialCamPose.lookAt);
    cameraRef.current = camera;

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight("#ffffff", "#f5ede4", 0.78);
    hemiLight.position.set(0, 6, 4);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight("#fffaf2", 1.08);
    keyLight.position.set(-3.4, 4.0, 5.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#f4f7ff", 0.32);
    fillLight.position.set(4.5, -1.5, 3.2);
    scene.add(fillLight);

    // Static archival paper textures
    const lightPaperTexture = createArchivalPaperTexture("light");
    const darkPaperTexture = createArchivalPaperTexture("dark");
    lightPaperTexRef.current = lightPaperTexture;
    darkPaperTexRef.current = darkPaperTexture;

    const paperGeo = new THREE.PlaneGeometry(160, 28);
    const paperMat = new THREE.MeshBasicMaterial({
      map: theme === "dark" ? darkPaperTexture : lightPaperTexture,
      depthWrite: false,
      toneMapped: false,
    });
    paperMatRef.current = paperMat;

    const paperMesh = new THREE.Mesh(paperGeo, paperMat);
    paperMesh.name = "ArchivalPaperBackdrop";
    paperMesh.position.set(0, 0, -0.03);
    paperMesh.renderOrder = 0;
    paperMesh.visible = false;
    scene.add(paperMesh);

    const charactersRoot = new THREE.Group();
    charactersRoot.name = "SketchCharactersRoot";
    scene.add(charactersRoot);
    charactersRootRef.current = charactersRoot;

    setSceneReady(true);

    const currentCamLookAt = initialCamPose.lookAt.clone();
    let frameId = 0;
    let lastTimestamp = performance.now();
    let cinematicAccumulator = 0;
    const CINEMATIC_FRAME_STEP = 1.0 / TARGET_CINEMATIC_FPS;
    const loopWrapper = createSketchAnimationLoopWrapper(
      progressRef.current,
      BASE_LOOP_DURATION_SECONDS
    );

    const renderSynchronizedFrame = (tipOverride?: THREE.Vector3) => {
      if (!rendererRef.current || !sceneRef.current || !cameraRef.current) {
        return;
      }
      let curTip = tipOverride;
      if (!curTip) {
        const activePath = trackingPathRef.current;
        const curReveal = getActiveRevealRatio(
          progressRef.current,
          activePath.baseRevealRatio
        );
        curTip = sampleTrailAtArcLength(
          activePath,
          curReveal * activePath.totalLength
        ).position;
      }
      const pose = computeMergedStudioCameraPose(
        progressRef.current,
        cameraRef.current.aspect || 1.0,
        curTip,
        cameraPresetRef.current
      );
      cameraRef.current.position.copy(pose.position);
      currentCamLookAt.copy(pose.lookAt);
      cameraRef.current.lookAt(currentCamLookAt);
      paperMesh.position.x = currentCamLookAt.x;
      paperMesh.position.y = currentCamLookAt.y;
      rendererRef.current.render(sceneRef.current, cameraRef.current);
    };

    requestRenderRef.current = renderSynchronizedFrame;

    function tick() {
      const now = performance.now();
      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const dt = Math.min(rawDt, 0.1);

      cinematicAccumulator += dt;

      // Step the animation at 24 FPS (~41.67ms per frame) for a true cinematic hand-drawn look
      if (cinematicAccumulator >= CINEMATIC_FRAME_STEP) {
        const frameDt =
          Math.floor(cinematicAccumulator / CINEMATIC_FRAME_STEP) *
          CINEMATIC_FRAME_STEP;
        cinematicAccumulator -= frameDt;

        // Sample real-time audio stream energy & syllable cadence if an audio stream analyser is active
        let sampledAudioEnergy: number | null = null;
        if (streamAnalyserRef.current && streamFreqDataRef.current) {
          const dataArray = streamFreqDataRef.current;
          streamAnalyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          const voiceBins = Math.min(44, dataArray.length);
          for (let i = 2; i < voiceBins; i++) {
            sum += dataArray[i];
          }
          sampledAudioEnergy = sum / Math.max(1, voiceBins - 2) / 255;
          const energyDelta =
            Math.abs(sampledAudioEnergy - prevAudioEnergyRef.current) /
            Math.max(0.008, frameDt);
          prevAudioEnergyRef.current = sampledAudioEnergy;
          cadenceEnvelopeRef.current =
            cadenceEnvelopeRef.current * 0.85 +
            Math.min(1, energyDelta * 0.45) * 0.15;
        }

        // Synchronize loop wrapper if external scrubbing mutated progressRef
        if (controlledProgressRef.current === undefined) {
          loopWrapper.syncProgress(progressRef.current);
        }

        const loopSnapshot = loopWrapper.step({
          dtSeconds: frameDt,
          playing: playingRef.current,
          baseSpeed: speedRef.current,
          voiceModeActive: voiceModeActiveRef.current,
          speechSpeedMultiplier: speechMultiplierRef.current,
          audioEnergy: sampledAudioEnergy,
          speechCadence: cadenceEnvelopeRef.current,
          controlledProgress: controlledProgressRef.current,
          loop: loopRef.current,
          onComplete: onCompleteRef.current,
        });

        smoothedStreamVoiceSpeedRef.current = loopSnapshot.voiceMultiplier;
        progressRef.current = loopSnapshot.progress;
        elapsedTimeRef.current = loopSnapshot.elapsedWorldTimeSeconds;

        if (playingRef.current && controlledProgressRef.current === undefined) {
          if (!loopSnapshot.isVoicePaused) {
            setInternalProgress(loopSnapshot.progress);
          } else {
            renderSynchronizedFrame();
          }
        } else if (playingRef.current) {
          renderSynchronizedFrame();
        }
      }

      frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);

    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      setIsLandscape(w > h);
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
      requestRenderRef.current?.();
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(frameId);
      paperGeo.dispose();
      paperMat.dispose();
      lightPaperTexture.dispose();
      darkPaperTexture.dispose();
      renderer.dispose();
    };
  }, []);

  // Switch between Light and Dark theme tokens while keeping canvas transparent
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = null;
    }
    if (paperMatRef.current) {
      paperMatRef.current.map =
        theme === "dark" ? darkPaperTexRef.current : lightPaperTexRef.current;
      paperMatRef.current.needsUpdate = true;
    }
    requestRenderRef.current?.();
  }, [theme]);

  const handleSceneMutated = useCallback(
    (activeTipPosition?: THREE.Vector3) => {
      requestRenderRef.current?.(activeTipPosition);
    },
    []
  );

  const isVoicePaused = voiceModeActive && speechSpeedMultiplier <= 0.02;
  const effectivePlaying = playing && !isVoicePaused;
  const tunedCharacteristicSpeed = isVoicePaused
    ? 0
    : getTunedSpeedMultiplier(speed) * speechSpeedMultiplier;
  const currentVirtualTime = effectiveProgress * BASE_LOOP_DURATION_SECONDS;
  const currentStrokeOpacity = computePressureSensitiveLineOpacity({
    movementSpeed: effectivePlaying ? tunedCharacteristicSpeed : 0,
  });

  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none bg-transparent ${className}`}
      data-testid="sketch-scene-viewport"
      data-playing={effectivePlaying ? "true" : "false"}
      data-voice-mode={voiceModeActive ? "true" : "false"}
      data-voice-speed={speechSpeedMultiplier.toFixed(2)}
      data-theme={theme}
      data-girl-transparent={girlTransparentFill ? "true" : "false"}
      data-fps={TARGET_CINEMATIC_FPS}
      data-progress={effectiveProgress.toFixed(2)}
      data-virtual-time={currentVirtualTime.toFixed(2)}
      data-stroke-opacity={currentStrokeOpacity.toFixed(2)}
    >
      <div
        ref={mountRef}
        className="w-full h-full"
        data-testid="sketch-webgl-canvas-mount"
      />

      {sceneReady && (
        <SketchCharacters
          sceneRoot={charactersRootRef.current}
          camera={cameraRef.current}
          progress={effectiveProgress}
          playing={effectivePlaying}
          speed={tunedCharacteristicSpeed}
          elapsedTime={elapsedTimeRef.current}
          isLandscape={isLandscape}
          theme={theme}
          girlTransparentFill={girlTransparentFill}
          pathSettings={pathSettings}
          pencilConfig={pencilConfig}
          girlConfig={girlConfig}
          onSynchronizedUpdate={handleSynchronizedUpdate}
          onSceneMutated={handleSceneMutated}
        />
      )}
    </div>
  );
};

export default SketchScene;
