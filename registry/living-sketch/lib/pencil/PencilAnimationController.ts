import * as THREE from "three";
import { TrailAnimationState } from "../trail/TrailAnimationController";
import {
  PencilPathConfig,
  PencilPoseSample,
  evaluatePencilPoseAtSample,
} from "./pencilPath";

export interface PencilAnimationState extends PencilPoseSample {
  progress: number;
  isDrawing: boolean;
  drawingSpeed: number;
}

export class PencilAnimationController {
  private config: PencilPathConfig;

  constructor(config: PencilPathConfig = {}) {
    this.config = config;
  }

  public setConfig(config: PencilPathConfig): void {
    this.config = { ...this.config, ...config };
  }

  public getConfig(): PencilPathConfig {
    return this.config;
  }

  /**
   * Evaluates the synchronized pencil state from the shared trail state,
   * guaranteeing the graphite tip stays aligned with the trail's advancing endpoint.
   */
  public evaluate(
    trailState: TrailAnimationState,
    isPlaying: boolean,
    speedMultiplier = 1.0
  ): PencilAnimationState {
    const isDrawing = isPlaying && trailState.progress < 0.999;
    const pose = evaluatePencilPoseAtSample(
      trailState.tipSample,
      isDrawing,
      speedMultiplier,
      this.config
    );

    return {
      ...pose,
      progress: trailState.progress,
      isDrawing,
      drawingSpeed: isDrawing ? speedMultiplier : 0,
    };
  }
}
