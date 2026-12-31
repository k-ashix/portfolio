import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Mic, MicOff } from "lucide-react";
import { ThemeMode } from "./Theme";

export interface VoiceSpeedMappingConfig {
  /** Normalized energy threshold below which the user is considered silent/paused (default: 0.035) */
  silenceThreshold?: number;
  /** Minimum speed multiplier when speaking very softly/slowly (default: 0.35) */
  minActiveSpeed?: number;
  /** Maximum speed multiplier when speaking rapidly/energetically (default: 2.2) */
  maxActiveSpeed?: number;
}

export type MicrophoneDetectionStatus =
  "checking" | "detected" | "unavailable" | "denied";

export interface MicrophoneAvailabilityInput {
  /** Whether navigator.mediaDevices is supported */
  hasMediaDevicesApi: boolean;
  /** Enumerated media devices from navigator.mediaDevices.enumerateDevices() */
  audioInputDevices: Array<{
    kind: string;
    deviceId?: string;
    label?: string;
  }>;
  /** Whether an active MediaStream with at least one live enabled audio track is open */
  hasLiveAudioTrack?: boolean;
  /** Browser microphone permission state if known */
  permissionState?: "granted" | "denied" | "prompt" | "unknown";
  /** Error code/message from getUserMedia if a probe failed */
  getUserMediaError?: string | null;
  /** Optional deterministic test override for microphone hardware presence */
  mockMicDetected?: boolean | null;
  /** Optional deterministic voice energy override for automated testing */
  mockVoiceEnergy?: number | null;
}

export interface MicrophoneAvailabilityResolution {
  /** Current microphone detection state */
  status: MicrophoneDetectionStatus;
  /** True ONLY when an actual working & permitted microphone is detected */
  micDetected: boolean;
  /** True ONLY when micDetected is true; voice speed must never enable without a real mic */
  canEnableVoiceSpeed: boolean;
  /** True ONLY when micDetected is true; only render the interactive Voice Speed switch when mic is detected */
  shouldRenderVoiceSpeedSwitch: boolean;
  /** User-facing notification message when mic is not detected or not enabled */
  notificationMessage: string | null;
}

declare global {
  interface Window {
    /** Optional deterministic voice energy override [0..1] for automated testing */
    __MOCK_VOICE_ENERGY__?: number | null;
    /** Optional deterministic microphone hardware detection override for automated testing */
    __MOCK_MIC_DETECTED__?: boolean | null;
  }
}

export const MIC_NOT_DETECTED_MESSAGE =
  "Microphone not detected or not enabled";

/**
 * Pure, deterministic resolver that determines whether Voice Speed is allowed to be
 * enabled or rendered based on actual microphone hardware and permission detection.
 * - Voice-based speech detection depends completely on the microphone first.
 * - If no microphone is detected or enabled, `canEnableVoiceSpeed` and
 *   `shouldRenderVoiceSpeedSwitch` are both `false`, keeping Voice Speed disabled
 *   and surfacing `"Microphone not detected or not enabled"`.
 */
export function resolveMicrophoneAvailability(
  input: MicrophoneAvailabilityInput
): MicrophoneAvailabilityResolution {
  const {
    hasMediaDevicesApi,
    audioInputDevices,
    hasLiveAudioTrack = false,
    permissionState = "unknown",
    getUserMediaError = null,
    mockMicDetected = null,
    mockVoiceEnergy = null,
  } = input;

  // 1. Explicit test overrides
  if (mockMicDetected === false) {
    return {
      status: "unavailable",
      micDetected: false,
      canEnableVoiceSpeed: false,
      shouldRenderVoiceSpeedSwitch: false,
      notificationMessage: MIC_NOT_DETECTED_MESSAGE,
    };
  }

  if (mockMicDetected === true || typeof mockVoiceEnergy === "number") {
    return {
      status: "detected",
      micDetected: true,
      canEnableVoiceSpeed: true,
      shouldRenderVoiceSpeedSwitch: true,
      notificationMessage: null,
    };
  }

  // 2. If getUserMedia failed or permission was explicitly denied
  if (permissionState === "denied" || getUserMediaError) {
    const isDenied =
      permissionState === "denied" ||
      getUserMediaError === "NotAllowedError" ||
      getUserMediaError === "PermissionDeniedError";
    return {
      status: isDenied ? "denied" : "unavailable",
      micDetected: false,
      canEnableVoiceSpeed: false,
      shouldRenderVoiceSpeedSwitch: false,
      notificationMessage: MIC_NOT_DETECTED_MESSAGE,
    };
  }

  // 3. If MediaDevices API is missing or no audioinput devices exist
  const validInputs = (audioInputDevices || []).filter(
    (d) => d && d.kind === "audioinput"
  );
  if (!hasMediaDevicesApi || validInputs.length === 0) {
    return {
      status: "unavailable",
      micDetected: false,
      canEnableVoiceSpeed: false,
      shouldRenderVoiceSpeedSwitch: false,
      notificationMessage: MIC_NOT_DETECTED_MESSAGE,
    };
  }

  // 4. Confirmed live audio track OR granted permission with labelled hardware device
  const hasLabelledHardware = validInputs.some(
    (d) => typeof d.label === "string" && d.label.trim().length > 0
  );
  if (
    hasLiveAudioTrack ||
    (permissionState === "granted" && hasLabelledHardware) ||
    hasLabelledHardware
  ) {
    return {
      status: "detected",
      micDetected: true,
      canEnableVoiceSpeed: true,
      shouldRenderVoiceSpeedSwitch: true,
      notificationMessage: null,
    };
  }

  // Unverified audioinput placeholder (not yet enabled or no physical mic verified)
  return {
    status: "unavailable",
    micDetected: false,
    canEnableVoiceSpeed: false,
    shouldRenderVoiceSpeedSwitch: false,
    notificationMessage: MIC_NOT_DETECTED_MESSAGE,
  };
}

/**
 * Pure, reusable mapping from normalized microphone voice energy `[0..1]` and optional
 * syllable cadence factor `[0..1]` to target animation playback speed multiplier:
 * - Silence / user pauses speaking (`energy < silenceThreshold`) -> `0.0x` (animation pauses in place)
 * - Slow / soft speech (`0.035 .. 0.18`) -> `0.35x .. 0.85x`
 * - Normal conversational speech (`0.18 .. 0.45`) -> `0.85x .. 1.40x`
 * - Fast / energetic speech (`0.45 .. 1.0`) -> `1.40x .. 2.20x`
 */
export function computeVoiceTargetSpeed(
  normalizedEnergy: number,
  cadenceFactor = 0.5,
  config: VoiceSpeedMappingConfig = {}
): number {
  const silenceThreshold = config.silenceThreshold ?? 0.035;
  const minActiveSpeed = config.minActiveSpeed ?? 0.35;
  const maxActiveSpeed = config.maxActiveSpeed ?? 2.2;

  const clampedEnergy = Math.max(0, Math.min(1, normalizedEnergy));
  const clampedCadence = Math.max(0, Math.min(1, cadenceFactor));

  if (clampedEnergy < silenceThreshold) {
    return 0.0;
  }

  const activeRange = Math.max(1e-4, 1 - silenceThreshold);
  const normalizedActive = (clampedEnergy - silenceThreshold) / activeRange;

  // Combine vocal energy (75%) and syllable cadence rate (25%)
  const blendedDrive = Math.min(
    1,
    Math.pow(normalizedActive, 0.78) * 0.78 + clampedCadence * 0.22
  );

  const rawSpeed =
    minActiveSpeed + blendedDrive * (maxActiveSpeed - minActiveSpeed);
  return Number(
    Math.max(minActiveSpeed, Math.min(maxActiveSpeed, rawSpeed)).toFixed(2)
  );
}

/**
 * Smoothly steps the current voice speed toward `targetSpeed` over `dtSeconds`.
 */
export function stepSmoothedVoiceSpeed(
  currentSpeed: number,
  targetSpeed: number,
  dtSeconds: number
): number {
  const safeDt = Math.max(0.001, Math.min(0.25, dtSeconds));
  const isRising = targetSpeed > currentSpeed;
  const rate = isRising ? 10.5 : 6.5;
  const alpha = 1 - Math.exp(-rate * safeDt);
  const next = currentSpeed + (targetSpeed - currentSpeed) * alpha;

  if (targetSpeed === 0 && next < 0.02) {
    return 0.0;
  }
  return Number(next.toFixed(2));
}

/**
 * Advances normalized loop progress `[0..1)` for a base animation loop (e.g., 90 seconds)
 * across arbitrary-length sessions (5 minutes, 10 minutes, or longer).
 */
export function advanceContinuousLoopProgress(
  currentProgress: number,
  deltaSeconds: number,
  effectiveSpeed: number,
  baseLoopDurationSeconds = 90.0
): number {
  const safeCurrent = Math.max(0, Math.min(1, currentProgress));
  if (
    effectiveSpeed <= 0 ||
    deltaSeconds <= 0 ||
    baseLoopDurationSeconds <= 0
  ) {
    return safeCurrent;
  }
  const deltaProgress =
    (deltaSeconds * effectiveSpeed) / baseLoopDurationSeconds;
  const rawNext = safeCurrent + deltaProgress;
  if (rawNext >= 1.0) {
    return rawNext % 1.0;
  }
  return rawNext;
}

export interface UseVoiceAnimationDriverOptions {
  /** Controlled active state (optional) */
  active?: boolean;
  /** Callback when active state toggles */
  onActiveChange?: (active: boolean) => void;
  /** Callback when the smoothed voice speed multiplier updates */
  onSpeedMultiplierChange?: (multiplier: number) => void;
  /** Callback when microphone status notification is triggered */
  onMicNotification?: (message: string | null) => void;
  /** Optional custom mapping thresholds */
  mappingConfig?: VoiceSpeedMappingConfig;
}

export interface VoiceAnimationDriverState {
  active: boolean;
  setActive: (next: boolean | ((prev: boolean) => boolean)) => void;
  requestToggleVoiceSpeed: () => Promise<boolean>;
  voiceSpeedMultiplier: number;
  isSpeaking: boolean;
  micDetected: boolean;
  micStatus: MicrophoneDetectionStatus;
  notificationMessage: string | null;
  dismissNotification: () => void;
}

/**
 * Reusable React hook that drives any animation timeline from real-time user speech,
 * strictly gated on actual microphone hardware and permission detection.
 */
export function useVoiceAnimationDriver(
  options: UseVoiceAnimationDriverOptions = {}
): VoiceAnimationDriverState {
  const {
    active: controlledActive,
    onActiveChange,
    onSpeedMultiplierChange,
    onMicNotification,
    mappingConfig,
  } = options;

  const [internalActive, setInternalActive] = useState(false);
  const [micResolution, setMicResolution] =
    useState<MicrophoneAvailabilityResolution>(() => {
      const mockMic =
        typeof window !== "undefined" ? window.__MOCK_MIC_DETECTED__ : null;
      const mockEnergy =
        typeof window !== "undefined" ? window.__MOCK_VOICE_ENERGY__ : null;
      return resolveMicrophoneAvailability({
        hasMediaDevicesApi:
          typeof navigator !== "undefined" && !!navigator.mediaDevices,
        audioInputDevices: [],
        mockMicDetected: mockMic,
        mockVoiceEnergy: mockEnergy,
      });
    });
  const [notificationMessage, setNotificationMessage] = useState<string | null>(
    null
  );

  const rawActive =
    controlledActive !== undefined ? controlledActive : internalActive;
  // Voice speed can ONLY be active when an actual microphone is detected
  const active = rawActive && micResolution.canEnableVoiceSpeed;

  const [voiceSpeedMultiplier, setVoiceSpeedMultiplier] = useState(1.0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const notifTimerRef = useRef<number | null>(null);

  const onSpeedChangeRef = useRef(onSpeedMultiplierChange);
  onSpeedChangeRef.current = onSpeedMultiplierChange;
  const onActiveChangeRef = useRef(onActiveChange);
  onActiveChangeRef.current = onActiveChange;
  const onMicNotifRef = useRef(onMicNotification);
  onMicNotifRef.current = onMicNotification;

  const triggerNotification = useCallback((msg: string | null) => {
    if (notifTimerRef.current !== null) {
      window.clearTimeout(notifTimerRef.current);
      notifTimerRef.current = null;
    }
    setNotificationMessage(msg);
    onMicNotifRef.current?.(msg);
    if (msg) {
      notifTimerRef.current = window.setTimeout(() => {
        setNotificationMessage(null);
        onMicNotifRef.current?.(null);
      }, 3600);
    }
  }, []);

  const dismissNotification = useCallback(() => {
    triggerNotification(null);
  }, [triggerNotification]);

  const probeDevices = useCallback(async () => {
    const mockMic =
      typeof window !== "undefined" ? window.__MOCK_MIC_DETECTED__ : null;
    const mockEnergy =
      typeof window !== "undefined" ? window.__MOCK_VOICE_ENERGY__ : null;

    if (mockMic !== undefined && mockMic !== null) {
      const res = resolveMicrophoneAvailability({
        hasMediaDevicesApi: true,
        audioInputDevices: [],
        mockMicDetected: mockMic,
        mockVoiceEnergy: mockEnergy,
      });
      setMicResolution(res);
      return res;
    }

    if (typeof mockEnergy === "number") {
      const res = resolveMicrophoneAvailability({
        hasMediaDevicesApi: true,
        audioInputDevices: [],
        mockMicDetected: true,
        mockVoiceEnergy: mockEnergy,
      });
      setMicResolution(res);
      return res;
    }

    const hasMediaDevices =
      typeof navigator !== "undefined" &&
      !!navigator.mediaDevices &&
      typeof navigator.mediaDevices.enumerateDevices === "function";

    if (!hasMediaDevices) {
      const res = resolveMicrophoneAvailability({
        hasMediaDevicesApi: false,
        audioInputDevices: [],
      });
      setMicResolution(res);
      return res;
    }

    let permState: "granted" | "denied" | "prompt" | "unknown" = "unknown";
    try {
      if (navigator.permissions?.query) {
        const status = await navigator.permissions.query({
          name: "microphone" as PermissionName,
        });
        permState = status.state;
      }
    } catch {
      permState = "unknown";
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const hasLive =
        mediaStreamRef.current
          ?.getAudioTracks()
          .some((t) => t.readyState === "live" && t.enabled) ?? false;

      const res = resolveMicrophoneAvailability({
        hasMediaDevicesApi: true,
        audioInputDevices: devices.map((d) => ({
          kind: d.kind,
          deviceId: d.deviceId,
          label: d.label,
        })),
        hasLiveAudioTrack: hasLive,
        permissionState: permState,
      });
      setMicResolution(res);
      return res;
    } catch {
      const res = resolveMicrophoneAvailability({
        hasMediaDevicesApi: false,
        audioInputDevices: [],
      });
      setMicResolution(res);
      return res;
    }
  }, []);

  useEffect(() => {
    probeDevices();
    const mediaDevices =
      typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
    if (mediaDevices?.addEventListener) {
      mediaDevices.addEventListener("devicechange", probeDevices);
      return () => {
        mediaDevices.removeEventListener("devicechange", probeDevices);
      };
    }
  }, [probeDevices]);

  // Ensure parent controlled state is reset to false if microphone becomes unavailable
  useEffect(() => {
    if (rawActive && !micResolution.canEnableVoiceSpeed) {
      if (controlledActive === undefined) {
        setInternalActive(false);
      }
      onActiveChangeRef.current?.(false);
      setVoiceSpeedMultiplier(1.0);
      onSpeedChangeRef.current?.(1.0);
    }
  }, [rawActive, micResolution.canEnableVoiceSpeed, controlledActive]);

  const setActive = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved = typeof next === "function" ? next(active) : next;
      if (resolved && !micResolution.canEnableVoiceSpeed) {
        triggerNotification(MIC_NOT_DETECTED_MESSAGE);
        if (controlledActive === undefined) {
          setInternalActive(false);
        }
        onActiveChangeRef.current?.(false);
        return;
      }
      if (controlledActive === undefined) {
        setInternalActive(resolved);
      }
      onActiveChangeRef.current?.(resolved);
    },
    [
      active,
      micResolution.canEnableVoiceSpeed,
      controlledActive,
      triggerNotification,
    ]
  );

  const requestToggleVoiceSpeed = useCallback(async (): Promise<boolean> => {
    if (active) {
      if (controlledActive === undefined) {
        setInternalActive(false);
      }
      onActiveChangeRef.current?.(false);
      return false;
    }

    const mockMic =
      typeof window !== "undefined" ? window.__MOCK_MIC_DETECTED__ : null;
    const mockEnergy =
      typeof window !== "undefined" ? window.__MOCK_VOICE_ENERGY__ : null;

    if (mockMic === false) {
      const res = resolveMicrophoneAvailability({
        hasMediaDevicesApi: true,
        audioInputDevices: [],
        mockMicDetected: false,
      });
      setMicResolution(res);
      triggerNotification(MIC_NOT_DETECTED_MESSAGE);
      return false;
    }

    if (mockMic === true || typeof mockEnergy === "number") {
      const res = resolveMicrophoneAvailability({
        hasMediaDevicesApi: true,
        audioInputDevices: [],
        mockMicDetected: true,
        mockVoiceEnergy: mockEnergy,
      });
      setMicResolution(res);
      dismissNotification();
      if (controlledActive === undefined) {
        setInternalActive(true);
      }
      onActiveChangeRef.current?.(true);
      return true;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      const res = resolveMicrophoneAvailability({
        hasMediaDevicesApi: false,
        audioInputDevices: [],
      });
      setMicResolution(res);
      triggerNotification(MIC_NOT_DETECTED_MESSAGE);
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const liveTracks = stream
        .getAudioTracks()
        .filter((t) => t.readyState === "live" && t.enabled);

      if (liveTracks.length === 0) {
        stream.getTracks().forEach((t) => t.stop());
        const res = resolveMicrophoneAvailability({
          hasMediaDevicesApi: true,
          audioInputDevices: [],
          hasLiveAudioTrack: false,
          getUserMediaError: "NotFoundError",
        });
        setMicResolution(res);
        triggerNotification(MIC_NOT_DETECTED_MESSAGE);
        return false;
      }

      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      mediaStreamRef.current = stream;

      const devices = await navigator.mediaDevices
        .enumerateDevices()
        .catch(() => []);
      const res = resolveMicrophoneAvailability({
        hasMediaDevicesApi: true,
        audioInputDevices: devices.map((d) => ({
          kind: d.kind,
          deviceId: d.deviceId,
          label: d.label || "Microphone",
        })),
        hasLiveAudioTrack: true,
        permissionState: "granted",
      });
      setMicResolution(res);
      dismissNotification();

      if (controlledActive === undefined) {
        setInternalActive(true);
      }
      onActiveChangeRef.current?.(true);
      return true;
    } catch (err) {
      const errName =
        err instanceof Error ? err.name || err.message : "NotFoundError";
      const res = resolveMicrophoneAvailability({
        hasMediaDevicesApi: true,
        audioInputDevices: [],
        hasLiveAudioTrack: false,
        getUserMediaError: errName,
      });
      setMicResolution(res);
      triggerNotification(MIC_NOT_DETECTED_MESSAGE);
      if (controlledActive === undefined) {
        setInternalActive(false);
      }
      onActiveChangeRef.current?.(false);
      return false;
    }
  }, [active, controlledActive, dismissNotification, triggerNotification]);

  useEffect(() => {
    if (!active) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
      setVoiceSpeedMultiplier(1.0);
      onSpeedChangeRef.current?.(1.0);
      return;
    }

    let cancelled = false;
    let smoothedMultiplier = 0.0;
    let lastTickTime = performance.now();
    let prevEnergy = 0;
    let syllableEnvelope = 0.4;

    const initialMock =
      typeof window !== "undefined" ? window.__MOCK_VOICE_ENERGY__ : undefined;
    const initialTarget =
      typeof initialMock === "number"
        ? computeVoiceTargetSpeed(initialMock, 0.5, mappingConfig)
        : 0.0;
    smoothedMultiplier = initialTarget;
    setVoiceSpeedMultiplier(initialTarget);
    onSpeedChangeRef.current?.(initialTarget);

    const startLoopWithAnalyser = (analyser: AnalyserNode | null) => {
      const dataArray = analyser
        ? new Uint8Array(analyser.frequencyBinCount)
        : null;

      const updateVoiceDrive = (now: number) => {
        if (cancelled) return;
        const dt = Math.min(0.1, Math.max(0.008, (now - lastTickTime) / 1000));
        lastTickTime = now;

        let avgEnergy = 0;
        const mockEnergy =
          typeof window !== "undefined"
            ? window.__MOCK_VOICE_ENERGY__
            : undefined;

        if (typeof mockEnergy === "number") {
          avgEnergy = Math.max(0, Math.min(1, mockEnergy));
        } else if (analyser && dataArray) {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          const voiceBins = Math.min(44, dataArray.length);
          for (let i = 2; i < voiceBins; i++) {
            sum += dataArray[i];
          }
          avgEnergy = sum / Math.max(1, voiceBins - 2) / 255;
        }

        const energyDelta = Math.abs(avgEnergy - prevEnergy) / dt;
        prevEnergy = avgEnergy;
        syllableEnvelope =
          syllableEnvelope * 0.85 + Math.min(1, energyDelta * 0.45) * 0.15;

        const targetSpeed = computeVoiceTargetSpeed(
          avgEnergy,
          syllableEnvelope,
          mappingConfig
        );
        smoothedMultiplier = stepSmoothedVoiceSpeed(
          smoothedMultiplier,
          targetSpeed,
          dt
        );

        setVoiceSpeedMultiplier(smoothedMultiplier);
        onSpeedChangeRef.current?.(smoothedMultiplier);

        rafRef.current = window.requestAnimationFrame(updateVoiceDrive);
      };

      rafRef.current = window.requestAnimationFrame(updateVoiceDrive);
    };

    async function startSpeechDetection() {
      try {
        const mockEnergy =
          typeof window !== "undefined"
            ? window.__MOCK_VOICE_ENERGY__
            : undefined;
        const mockMic =
          typeof window !== "undefined"
            ? window.__MOCK_MIC_DETECTED__
            : undefined;

        if (typeof mockEnergy === "number" || mockMic === true) {
          startLoopWithAnalyser(null);
          return;
        }

        let stream = mediaStreamRef.current;
        if (
          !stream ||
          stream.getAudioTracks().every((t) => t.readyState !== "live")
        ) {
          if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error("NotFoundError");
          }
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const liveTracks = stream
          .getAudioTracks()
          .filter((t) => t.readyState === "live" && t.enabled);
        if (liveTracks.length === 0) {
          stream.getTracks().forEach((t) => t.stop());
          throw new Error("NotFoundError");
        }

        mediaStreamRef.current = stream;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;

        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.78;
        source.connect(analyser);

        startLoopWithAnalyser(analyser);
      } catch {
        if (!cancelled) {
          setMicResolution(
            resolveMicrophoneAvailability({
              hasMediaDevicesApi: true,
              audioInputDevices: [],
              hasLiveAudioTrack: false,
              getUserMediaError: "NotFoundError",
            })
          );
          triggerNotification(MIC_NOT_DETECTED_MESSAGE);
          if (controlledActive === undefined) {
            setInternalActive(false);
          }
          onActiveChangeRef.current?.(false);
          setVoiceSpeedMultiplier(1.0);
          onSpeedChangeRef.current?.(1.0);
        }
      }
    }

    startSpeechDetection();

    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    };
  }, [
    active,
    controlledActive,
    triggerNotification,
    mappingConfig?.silenceThreshold,
    mappingConfig?.minActiveSpeed,
    mappingConfig?.maxActiveSpeed,
  ]);

  useEffect(() => {
    return () => {
      if (notifTimerRef.current !== null) {
        window.clearTimeout(notifTimerRef.current);
      }
    };
  }, []);

  return {
    active,
    setActive,
    requestToggleVoiceSpeed,
    voiceSpeedMultiplier,
    isSpeaking: active && voiceSpeedMultiplier > 0.02,
    micDetected: micResolution.micDetected,
    micStatus: micResolution.status,
    notificationMessage,
    dismissNotification,
  };
}

export interface VoiceSpeedControlProps {
  /** Current speech speed multiplier (1.0 when inactive, 0.0x when silent, 0.35x-2.2x when speaking) */
  speechSpeedMultiplier?: number;
  /** Callback invoked when speech energy updates the speed multiplier */
  onSpeechSpeedMultiplierChange?: (multiplier: number) => void;
  /** Whether voice-driven mode is currently active */
  voiceModeActive?: boolean;
  /** Callback invoked when voice-driven mode is toggled on or off */
  onVoiceModeActiveChange?: (active: boolean) => void;
  /** Optional callback when microphone notification pop-up message changes */
  onMicNotificationChange?: (message: string | null) => void;
  /** Current theme mode for adaptive surface styling */
  theme?: ThemeMode;
  /** Visual variant: 'menu-row' for the 3-dot dropdown or 'compact' for standalone use */
  variant?: "menu-row" | "compact";
  /** Optional data-testid */
  testId?: string;
}

export type SpeechSpeedControlProps = VoiceSpeedControlProps;

/**
 * Reusable Web Audio API speech-detection speed controller (`VoiceSpeedControl` / `SpeechSpeedControl`).
 * - Strictly depends on actual microphone detection first:
 *   - Only renders the interactive Voice Speed switch (`data-testid="menu-speech-speed-control"`)
 *     when an actual microphone is detected (`micDetected === true`).
 *   - When no microphone is detected or enabled, keeps Voice Speed disabled (`false`)
 *     and triggers the `"Microphone not detected or not enabled"` notification pop-up.
 */
export const VoiceSpeedControl: React.FC<VoiceSpeedControlProps> = ({
  speechSpeedMultiplier = 1.0,
  onSpeechSpeedMultiplierChange,
  voiceModeActive,
  onVoiceModeActiveChange,
  onMicNotificationChange,
  theme = "light",
  variant = "menu-row",
  testId = "speech-speed-control",
}) => {
  const {
    active,
    requestToggleVoiceSpeed,
    voiceSpeedMultiplier,
    micDetected,
    notificationMessage,
  } = useVoiceAnimationDriver({
    active: voiceModeActive,
    onActiveChange: onVoiceModeActiveChange,
    onSpeedMultiplierChange: onSpeechSpeedMultiplierChange,
    onMicNotification: onMicNotificationChange,
  });

  const isDark = theme === "dark";
  const displayedMultiplier =
    voiceModeActive !== undefined
      ? speechSpeedMultiplier
      : voiceSpeedMultiplier;

  if (!micDetected) {
    return (
      <div className="relative inline-flex flex-col items-end">
        <button
          type="button"
          data-testid={`${testId}-disabled`}
          data-mic-detected="false"
          aria-disabled="true"
          onClick={() => {
            void requestToggleVoiceSpeed();
          }}
          className={`inline-flex items-center justify-center gap-1 h-8 w-[78px] px-2 rounded-full text-[11px] font-medium tracking-tight whitespace-nowrap transition-colors duration-200 select-none cursor-not-allowed border-none outline-none opacity-65 ${
            isDark
              ? "bg-white/[0.08] text-stone-400 hover:bg-white/[0.12]"
              : "bg-black/[0.055] text-stone-500 hover:bg-black/[0.085]"
          }`}
          title={MIC_NOT_DETECTED_MESSAGE}
        >
          <MicOff className="w-3 h-3 shrink-0 opacity-75" />
          <span>No Mic</span>
        </button>

        {variant === "compact" && notificationMessage && (
          <div
            role="status"
            data-testid="mic-status-notification"
            className="absolute top-[calc(100%+6px)] right-0 z-50 flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-[11px] font-medium bg-[#242321] text-stone-100 border border-white/10 shadow-none"
          >
            <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{notificationMessage}</span>
          </div>
        )}
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <button
        type="button"
        role="switch"
        data-testid={testId}
        data-mic-detected="true"
        aria-checked={active}
        onClick={() => {
          void requestToggleVoiceSpeed();
        }}
        className={`flex items-center gap-1 px-2.5 h-7 rounded-md text-[10px] font-mono transition-colors cursor-pointer border-none outline-none shadow-none ${
          active
            ? "bg-emerald-600 text-white font-semibold"
            : "text-stone-600 hover:text-stone-900 hover:bg-stone-200/50"
        }`}
        title="Voice speed control: drives animation speed from your voice"
      >
        {active ? (
          <>
            <Mic className="w-3 h-3 animate-pulse" />
            <span>
              {displayedMultiplier <= 0.02
                ? "Hold"
                : `${displayedMultiplier.toFixed(1)}x`}
            </span>
          </>
        ) : (
          <MicOff className="w-3 h-3" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      data-testid={testId}
      data-mic-detected="true"
      aria-checked={active}
      onClick={() => {
        void requestToggleVoiceSpeed();
      }}
      className={`inline-flex items-center justify-center gap-1.5 h-8 w-[78px] px-3 rounded-full text-[12px] font-medium tracking-tight transition-colors duration-200 select-none cursor-pointer border-none outline-none shadow-none ${
        active
          ? "bg-emerald-600 text-white"
          : isDark
            ? "bg-white/10 text-stone-200 hover:bg-white/16"
            : "bg-black/[0.065] text-stone-700 hover:bg-black/[0.11]"
      }`}
      title="Toggle voice-driven animation speed (speaks = moves, pauses = pauses)"
    >
      {active ? (
        <>
          <Mic className="w-3.5 h-3.5 shrink-0 animate-pulse" />
          <span className="font-mono text-[11px] font-semibold">
            {displayedMultiplier <= 0.02
              ? "0.0x"
              : `${displayedMultiplier.toFixed(1)}x`}
          </span>
        </>
      ) : (
        <>
          <MicOff className="w-3.5 h-3.5 shrink-0 opacity-75" />
          <span>Off</span>
        </>
      )}
    </button>
  );
};

export const SpeechSpeedControl = VoiceSpeedControl;
export default VoiceSpeedControl;
