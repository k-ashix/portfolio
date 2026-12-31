export {
  SketchScene,
  computeMergedStudioCameraPose,
  getTunedSpeedMultiplier,
  getSteppedUpPlaybackSpeed,
  calculateDynamicAudioPlaybackSpeed,
  createSketchAnimationLoopWrapper,
  TARGET_CINEMATIC_FPS,
  BASE_LOOP_DURATION_SECONDS,
  LOOP_EXTENSION_FRAMES,
  VIEWPORT_WORLD_HEIGHT,
  default,
} from "./SketchScene";
export type {
  SketchSceneProps,
  CameraPresetId,
  SketchThemeMode,
  DynamicAudioSpeedParams,
  DynamicAudioPlaybackState,
  SketchAnimationLoopStepInput,
  SketchAnimationLoopSnapshot,
} from "./SketchScene";
export {
  SketchCharacters,
  evaluateSynchronizedScene,
} from "./SketchCharacters";
export type {
  SketchCharactersProps,
  SketchSynchronizationStats,
  EvaluatedCharacterStates,
} from "./SketchCharacters";
export {
  Pencil,
  sampleGraphiteGrainField,
  sampleCedarWoodGrainField,
  evaluateGraphiteTipProfileRadius,
  createGraphiteTipTextures,
  createPencilWoodNoiseTextures,
  createTexturedGraphiteTipMesh,
} from "./pencil/Pencil";
export type {
  GraphiteGrainSample,
  CedarWoodGrainSample,
} from "./pencil/Pencil";
export {
  GraphiteDustParticles,
  createGraphiteDustPool,
  stepGraphiteDustPool,
  MAX_GRAPHITE_DUST_PARTICLES,
} from "./pencil/GraphiteDustParticles";
export type {
  GraphiteDustParticle,
  GraphiteDustPoolState,
  StepGraphiteDustParams,
  GraphiteDustParticlesProps,
} from "./pencil/GraphiteDustParticles";
export { PencilAnimationController } from "./pencil/PencilAnimationController";
export {
  evaluatePencilPoseAtSample,
  STATIC_PENCIL_ROTATION,
  DEFAULT_PENCIL_PATH_CONFIG,
  DEFAULT_PENCIL_COLOR_ID,
  PENCIL_COLOR_HEX,
} from "./pencil/pencilPath";
export type {
  PencilPathConfig,
  PencilPoseSample,
  PencilColorId,
} from "./pencil/pencilPath";
export {
  Girl,
  renderGirlVectorArtwork,
  SOFT_STATIC_GIRL_FILL_COLOR,
} from "./girl/Girl";
export {
  GirlLegs,
  renderGirlLegs,
  evaluateOrganicLegStep,
} from "./girl/GirlLegs";
export type {
  GirlLegsProps,
  GirlLegsConfig,
  GirlLegStepKinematics,
} from "./girl/GirlLegs";
export {
  GirlHair,
  renderGirlHairOutline,
  evaluateGirlHairPhysics,
} from "./girl/GirlHair";
export type {
  GirlHairProps,
  GirlHairState,
  GirlHairConfig,
} from "./girl/GirlHair";
export { GirlAnimationController } from "./girl/GirlAnimationController";
export { evaluateGirlRoute, DEFAULT_GIRL_PATH_CONFIG } from "./girl/girlPath";
export type { GirlPathConfig, GirlRouteSample } from "./girl/girlPath";

export {
  Trail,
  CHARCOAL_BLACK_TRAIL_COLOR,
  DARK_MODE_TRAIL_COLOR,
  MAX_VISIBLE_TRAIL_SAMPLES,
} from "./trail/Trail";
export { TrailAnimationController } from "./trail/TrailAnimationController";
export {
  buildTrailPath,
  getUnifiedFlowWaypoints,
  getActiveRevealRatio,
  getDeterministicGraphiteVariation,
  evaluateTrailPhysics,
  computePressureSensitiveLineOpacity,
  DEFAULT_TRAIL_GRAIN_INTENSITY,
  VISIBLE_TRAIL_WINDOW_UNITS,
  sampleTrailAtArcLength,
  sampleTrailAtNormalized,
} from "./trail/trailPath";
export type {
  TrailWaypoint,
  TrailPathSettings,
  TrailPathSample,
  TrailPhysicsSample,
  SpeedOpacityParams,
  ComputedTrailPath,
  GraphiteVariation,
} from "./trail/trailPath";
