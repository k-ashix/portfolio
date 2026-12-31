import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  Girl,
  GirlArtworkConfig,
  SOFT_STATIC_GIRL_FILL_COLOR,
} from "./girl/Girl";
import {
  GirlAnimationController,
  GirlAnimationState,
} from "./girl/GirlAnimationController";
import { GirlPathConfig } from "./girl/girlPath";
import { GraphiteDustParticles } from "./pencil/GraphiteDustParticles";
import { Pencil } from "./pencil/Pencil";
import {
  PencilAnimationController,
  PencilAnimationState,
} from "./pencil/PencilAnimationController";
import { PencilColorId, PencilPathConfig } from "./pencil/pencilPath";
import {
  CHARCOAL_BLACK_TRAIL_COLOR,
  DARK_MODE_TRAIL_COLOR,
  Trail,
} from "./trail/Trail";
import {
  TrailAnimationController,
  TrailAnimationState,
} from "./trail/TrailAnimationController";
import {
  TrailPathSettings,
  buildTrailPath,
  computePressureSensitiveLineOpacity,
} from "./trail/trailPath";

export interface SketchSynchronizationStats {
  progress: number;
  revealRatio: number;
  activeArcLength: number;
  totalLength: number;
  pencilTipPosition: { x: number; y: number; z: number };
  trailTipPosition: { x: number; y: number; z: number };
  tipAlignmentError: number;
  girlPosition: { x: number; y: number; z: number };
  girlDistanceToTip: number;
  tactileVibration: number;
  strokeOpacity?: number;
  modelSource: "glb" | "procedural";
}

export interface SketchCharactersProps {
  sceneRoot: THREE.Group | null;
  camera: THREE.Camera | null;
  progress: number;
  playing: boolean;
  speed: number;
  elapsedTime: number;
  isLandscape?: boolean;
  theme?: "light" | "dark";
  /**
   * When true, the girl's interior fill matches the underlying paper (transparent look).
   * When false (default), the girl's body uses a soft, eye-friendly warm white (#f2ede4)
   * that stays static across both Light and Dark mode.
   */
  girlTransparentFill?: boolean;
  pathSettings?: TrailPathSettings;
  pencilConfig?: PencilPathConfig & {
    colorId?: PencilColorId;
    bodyColor?: string;
    brandText?: string;
    modelUrl?: string;
  };
  girlConfig?: GirlPathConfig & {
    artworkConfig?: GirlArtworkConfig;
  };
  onSynchronizedUpdate?: (stats: SketchSynchronizationStats) => void;
  onSceneMutated?: (activeTipPosition?: THREE.Vector3) => void;
}

export interface EvaluatedCharacterStates {
  trailState: TrailAnimationState;
  pencilState: PencilAnimationState;
  girlState: GirlAnimationState;
  tipAlignmentError: number;
  strokeOpacity: number;
}

/**
 * Pure, deterministic orchestrator helper that evaluates all three controllers
 * from a single shared progress value and verifies tip-to-trail alignment.
 */
export function evaluateSynchronizedScene(
  trailController: TrailAnimationController,
  pencilController: PencilAnimationController,
  girlController: GirlAnimationController,
  progress: number,
  playing: boolean,
  speed: number,
  elapsedTime: number
): EvaluatedCharacterStates {
  const trailState = trailController.evaluate(progress);
  const pencilState = pencilController.evaluate(trailState, playing, speed);
  const girlState = girlController.evaluate(trailState, playing, elapsedTime);

  const tipAlignmentError = pencilState.tipPosition.distanceTo(
    trailState.tipSample.position
  );

  const strokeOpacity = computePressureSensitiveLineOpacity({
    movementSpeed: playing ? speed : 0,
    contactPressure: trailState.tipSample.physics.contactPressure,
    curvature: trailState.tipSample.physics.curvature,
    variationOpacity: trailState.tipSample.variation.opacityMultiplier,
    distFromTip: 0.15,
  });

  return {
    trailState,
    pencilState,
    girlState,
    tipAlignmentError,
    strokeOpacity,
  };
}

export const SketchCharacters: React.FC<SketchCharactersProps> = ({
  sceneRoot,
  camera,
  progress,
  playing,
  speed,
  elapsedTime,
  isLandscape = false,
  theme = "light",
  girlTransparentFill = false,
  pathSettings,
  pencilConfig,
  girlConfig,
  onSynchronizedUpdate,
  onSceneMutated,
}) => {
  const modelSourceRef = useRef<"glb" | "procedural">("glb");
  const onSyncRef = useRef(onSynchronizedUpdate);
  onSyncRef.current = onSynchronizedUpdate;
  const onMutatedRef = useRef(onSceneMutated);
  onMutatedRef.current = onSceneMutated;

  const computedPath = useMemo(
    () => buildTrailPath(pathSettings),
    [
      pathSettings?.baseRevealRatio,
      pathSettings?.baseStrokeWidth,
      pathSettings?.grainIntensity,
      pathSettings?.waypoints,
    ]
  );

  const trailController = useMemo(
    () => new TrailAnimationController(computedPath),
    [computedPath]
  );

  const pencilController = useMemo(
    () => new PencilAnimationController(pencilConfig),
    [
      pencilConfig?.baseTiltZ,
      pencilConfig?.basePitchX,
      pencilConfig?.baseRollY,
      pencilConfig?.scale,
      pencilConfig?.radiusScale,
      pencilConfig?.tactileAmplitude,
    ]
  );

  const girlController = useMemo(
    () => new GirlAnimationController(girlConfig),
    [
      girlConfig?.startArcOffset,
      girlConfig?.minFollowDistanceFromTip,
      girlConfig?.maxFollowDistanceFromTip,
      girlConfig?.strideFrequency,
      girlConfig?.scale,
    ]
  );

  const {
    trailState,
    pencilState,
    girlState,
    tipAlignmentError,
    strokeOpacity,
  } = useMemo(
    () =>
      evaluateSynchronizedScene(
        trailController,
        pencilController,
        girlController,
        progress,
        playing,
        speed,
        elapsedTime
      ),
    [
      trailController,
      pencilController,
      girlController,
      progress,
      playing,
      speed,
      elapsedTime,
    ]
  );

  // Runs synchronously after <Trail>, <Girl>, and <Pencil> useLayoutEffect hooks have updated
  // the Three.js scene graph so camera and Pencil are rendered at the exact same sub-frame position
  useLayoutEffect(() => {
    onMutatedRef.current?.(pencilState.tipPosition);
    onSyncRef.current?.({
      progress: trailState.progress,
      revealRatio: trailState.revealRatio,
      activeArcLength: trailState.activeArcLength,
      totalLength: trailState.totalLength,
      pencilTipPosition: {
        x: pencilState.tipPosition.x,
        y: pencilState.tipPosition.y,
        z: pencilState.tipPosition.z,
      },
      trailTipPosition: {
        x: trailState.tipSample.position.x,
        y: trailState.tipSample.position.y,
        z: trailState.tipSample.position.z,
      },
      tipAlignmentError,
      girlPosition: {
        x: girlState.position.x,
        y: girlState.position.y,
        z: girlState.position.z,
      },
      girlDistanceToTip: girlState.distanceToPencilTip,
      tactileVibration: pencilState.tactileVibration,
      strokeOpacity,
      modelSource: modelSourceRef.current,
    });
  }, [trailState, pencilState, girlState, tipAlignmentError, strokeOpacity]);

  // In landscape mode, increase trail stroke width while keeping Girl and Pencil visual weights constant
  const trailStrokeWidthScale = isLandscape ? 1.38 : 1.0;

  // Deep charcoal black in Light mode, continuous unified charcoal stone in Dark mode
  const trailColor =
    theme === "dark" ? DARK_MODE_TRAIL_COLOR : CHARCOAL_BLACK_TRAIL_COLOR;

  const themedGirlArtwork = useMemo<GirlArtworkConfig>(() => {
    const isDark = theme === "dark";
    if (girlTransparentFill) {
      // Transparent mode: interior matches light/dark paper while outlines stay high-contrast
      return {
        inkColor: isDark ? "#e6e0d6" : "#221f1d",
        accentRedColor: "#c44230",
        blushColor: isDark
          ? "rgba(235, 158, 156, 0.46)"
          : "rgba(241, 182, 180, 0.58)",
        dressFillColor: isDark ? "#171615" : "#fbfbfa",
        shoeFillColor: isDark ? "#e6e0d6" : "#221f1d",
        shoeRimColor: isDark ? "#e6e0d6" : "#221f1d",
        ...girlConfig?.artworkConfig,
      };
    }

    // Static soft warm white mode (#f2ede4) across both Light and Dark mode:
    // gentle on the eyes with dark charcoal interior ink lines and a warm-stone shoe rim in dark mode
    return {
      inkColor: "#221f1d",
      accentRedColor: "#c44230",
      blushColor: "rgba(241, 182, 180, 0.58)",
      dressFillColor: SOFT_STATIC_GIRL_FILL_COLOR,
      shoeFillColor: "#221f1d",
      shoeRimColor: isDark ? "#d8d2c9" : "#221f1d",
      ...girlConfig?.artworkConfig,
    };
  }, [theme, girlTransparentFill, girlConfig?.artworkConfig]);

  return (
    <>
      <Trail
        parentGroup={sceneRoot}
        state={trailState}
        color={trailColor}
        theme={theme}
        strokeWidthScale={trailStrokeWidthScale}
        movementSpeed={speed}
      />
      <GraphiteDustParticles
        parentGroup={sceneRoot}
        tipPosition={pencilState.tipPosition}
        tipTangent={trailState.tipSample.tangent}
        contactPressure={pencilState.contactPressure}
        playing={playing}
        movementSpeed={speed}
        theme={theme}
      />
      <Girl
        parentGroup={sceneRoot}
        state={girlState}
        camera={camera}
        artworkConfig={themedGirlArtwork}
      />
      <Pencil
        parentGroup={sceneRoot}
        state={pencilState}
        modelUrl={pencilConfig?.modelUrl}
        colorId={pencilConfig?.colorId}
        bodyColor={pencilConfig?.bodyColor}
        brandText={pencilConfig?.brandText}
        onModelLoaded={(source) => {
          modelSourceRef.current = source;
          onMutatedRef.current?.(pencilState.tipPosition);
        }}
      />
    </>
  );
};
