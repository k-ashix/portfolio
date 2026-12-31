import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  AxolotlAnimation,
  detectSoftwareGl,
  evaluateAxolotlIdlePose,
  evaluateSwimRevealPose,
  getSharedAxolotlGeometries,
  getSharedAxolotlMaterials,
  resolveMascotLifecycleState,
} from "./AxolotlAnimation";
import { axolotlStyles } from "./Axolotl.styles";
import {
  AxolotlCursorTracking,
  createInitialCursorTrackingState,
  stepCursorTrackingPose,
  type CursorTrackingState,
} from "./AxolotlCursorTracking";
import {
  DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  type AxolotlBehavior,
  type AxolotlProps,
  type IdleMicroTriggerType,
  type MascotLifecycleState,
} from "./Axolotl.types";

interface AxolotlCoreProps extends AxolotlProps {
  activeMicroTrigger: IdleMicroTriggerType;
  microTriggerRef: React.MutableRefObject<IdleMicroTriggerType>;
  microStartMsRef: React.MutableRefObject<number>;
}

const _sharedSizeVec = new THREE.Vector2();
let sharedAxolotlRenderer: THREE.WebGLRenderer | null = null;
let sharedAxolotlRendererUsers = 0;

function acquireSharedAxolotlRenderer(
  isSoftwareGl: boolean
): THREE.WebGLRenderer {
  if (!sharedAxolotlRenderer) {
    sharedAxolotlRenderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: "low-power",
      depth: true,
      stencil: false,
    });
    sharedAxolotlRenderer.outputColorSpace = THREE.SRGBColorSpace;
    sharedAxolotlRenderer.toneMapping = THREE.NoToneMapping;
    sharedAxolotlRenderer.shadowMap.enabled = false;
  }
  sharedAxolotlRendererUsers += 1;
  return sharedAxolotlRenderer;
}

function releaseSharedAxolotlRenderer(): void {
  sharedAxolotlRendererUsers = Math.max(0, sharedAxolotlRendererUsers - 1);
  if (sharedAxolotlRendererUsers === 0 && sharedAxolotlRenderer) {
    sharedAxolotlRenderer.forceContextLoss?.();
    sharedAxolotlRenderer.dispose();
    sharedAxolotlRenderer = null;
  }
}

const AxolotlCoreCanvas: React.FC<AxolotlCoreProps> = ({
  width = 180,
  height = 200,
  isOpen = false,
  behavior = "idle",
  actionTick = 0,
  animationEnabled = true,
  reducedMotion = false,
  isScreenFocused = true,
  idleTimeoutMs = DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  enableCursorTracking = true,
  cursorTrackingRadiusPx = 220,
  skipInitialReveal = false,
  className,
  activeMicroTrigger,
  microTriggerRef,
  microStartMsRef,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const resizeHandlerRef = useRef<
    ((nextW: number, nextH: number) => void) | null
  >(null);
  const sizeRef = useRef({ width, height });
  sizeRef.current = { width, height };

  const cursorTrackingRef = useRef<CursorTrackingState>(
    createInitialCursorTrackingState()
  );
  const [lifecycleState, setLifecycleState] =
    useState<MascotLifecycleState>("revealing");

  const propsRef = useRef({
    isOpen,
    behavior,
    animationEnabled,
    reducedMotion,
    isScreenFocused,
    idleTimeoutMs,
    skipInitialReveal,
  });
  propsRef.current = {
    isOpen,
    behavior,
    animationEnabled,
    reducedMotion,
    isScreenFocused,
    idleTimeoutMs,
    skipInitialReveal,
  };

  const activeBehaviorRef = useRef<AxolotlBehavior>(behavior);
  const syncLoopStateRef = useRef<
    ((forceNewBehavior?: AxolotlBehavior) => void) | null
  >(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();

    const initialW = Math.max(1, sizeRef.current.width);
    const initialH = Math.max(1, sizeRef.current.height);

    const camera = new THREE.PerspectiveCamera(
      32,
      initialW / initialH,
      0.1,
      50
    );
    camera.position.set(0.04, 1.3, 7.52);
    camera.lookAt(0.04, 1.24, 0);
    cameraRef.current = camera;

    const renderer = acquireSharedAxolotlRenderer(isSoftwareGl);
    const getTargetPixelRatio = () =>
      isSoftwareGl
        ? 1.5
        : Math.min(Math.max(window.devicePixelRatio || 1, 1.75), 2.25);

    let currentW = initialW;
    let currentH = initialH;
    let currentDpr = getTargetPixelRatio();
    let pixelWidth = Math.max(1, Math.round(currentW * currentDpr));
    let pixelHeight = Math.max(1, Math.round(currentH * currentDpr));

    const displayCanvas = document.createElement("canvas");
    displayCanvas.width = pixelWidth;
    displayCanvas.height = pixelHeight;
    displayCanvas.style.display = "block";
    displayCanvas.style.width = `${currentW}px`;
    displayCanvas.style.height = `${currentH}px`;
    const displayCtx = displayCanvas.getContext("2d");

    const renderToDisplayCanvas = () => {
      renderer.getSize(_sharedSizeVec);
      if (
        _sharedSizeVec.x !== currentW ||
        _sharedSizeVec.y !== currentH ||
        renderer.getPixelRatio() !== currentDpr
      ) {
        renderer.setPixelRatio(currentDpr);
        renderer.setSize(currentW, currentH, false);
      }
      renderer.render(scene, camera);
      if (displayCtx) {
        displayCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        displayCtx.drawImage(
          renderer.domElement,
          0,
          0,
          pixelWidth,
          pixelHeight
        );
      }
    };

    container.innerHTML = "";
    container.appendChild(displayCanvas);

    // Shared Resource Caching: reuse module-level geometries, materials, and blush texture
    const maxAniso = isSoftwareGl
      ? 1
      : renderer.capabilities.getMaxAnisotropy();
    const {
      torsoGeo,
      legGeo,
      armGeo,
      tailGeo,
      headGeo,
      gillGeo,
      eyeGeo,
      primaryCatchGeo,
      secondaryCatchGeo,
      happyArcGeo,
      smileGeo,
      smileCapGeo,
      openMouthGeo,
      blushGeo,
    } = getSharedAxolotlGeometries();

    const {
      torsoBodyMaterial,
      headBodyMaterial,
      gillMaterial,
      eyeMaterial,
      highlightMaterial,
      mouthMaterial,
      happyMouthFillMaterial,
      blushMaterial,
    } = getSharedAxolotlMaterials(maxAniso);

    const BASE_SEAT_Y = 0.14;
    const axolotlRoot = new THREE.Group();
    const initialReveal = evaluateSwimRevealPose(
      propsRef.current.skipInitialReveal ? 10 : 0,
      Boolean(reducedMotion)
    );
    axolotlRoot.position.set(0, BASE_SEAT_Y + initialReveal.revealYOffset, 0);
    axolotlRoot.scale.setScalar(initialReveal.revealScale);
    scene.add(axolotlRoot);

    // 1. Smooth LatheGeometry Pear-Shaped Torso
    const torsoMesh = new THREE.Mesh(torsoGeo, torsoBodyMaterial);
    torsoMesh.matrixAutoUpdate = false;
    torsoMesh.updateMatrix();
    axolotlRoot.add(torsoMesh);

    // 2. Smooth Stubby Legs
    const leftLeg = new THREE.Mesh(legGeo, torsoBodyMaterial);
    leftLeg.position.set(-0.25, -0.14, 0.04);
    leftLeg.matrixAutoUpdate = false;
    leftLeg.updateMatrix();
    axolotlRoot.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, torsoBodyMaterial);
    rightLeg.position.set(0.25, -0.14, 0.04);
    rightLeg.matrixAutoUpdate = false;
    rightLeg.updateMatrix();
    axolotlRoot.add(rightLeg);

    // 3. Smooth Articulated Stubby Arms
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.49, 0.98, 0.08);
    leftArmPivot.rotation.z = -0.26;
    const leftArmMesh = new THREE.Mesh(armGeo, torsoBodyMaterial);
    leftArmMesh.matrixAutoUpdate = false;
    leftArmMesh.updateMatrix();
    leftArmPivot.add(leftArmMesh);
    axolotlRoot.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.49, 0.98, 0.08);
    rightArmPivot.rotation.z = 0.26;
    const rightArmMesh = new THREE.Mesh(armGeo, torsoBodyMaterial);
    rightArmMesh.matrixAutoUpdate = false;
    rightArmMesh.updateMatrix();
    rightArmPivot.add(rightArmMesh);
    axolotlRoot.add(rightArmPivot);

    // 4. Reference-Matched Plump Vertically-Finned Axolotl Tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0.18, 0.16, -0.1);
    const tailMesh = new THREE.Mesh(tailGeo, gillMaterial);
    tailMesh.position.set(-0.18, -0.3, 0.1);
    tailMesh.matrixAutoUpdate = false;
    tailMesh.updateMatrix();
    tailPivot.add(tailMesh);
    axolotlRoot.add(tailPivot);

    // 5. High-Resolution Smooth Ellipsoid Head Group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.62, 0.06);
    axolotlRoot.add(headGroup);

    const headMesh = new THREE.Mesh(headGeo, headBodyMaterial);
    headMesh.matrixAutoUpdate = false;
    headMesh.updateMatrix();
    headGroup.add(headMesh);

    // 6. Plump Teardrop Club Gill Fronds / Whiskers (3 Left, 3 Right)
    const leftGillsGroup = new THREE.Group();
    leftGillsGroup.position.set(-0.78, 0.04, -0.06);
    headGroup.add(leftGillsGroup);

    const rightGillsGroup = new THREE.Group();
    rightGillsGroup.position.set(0.78, 0.04, -0.06);
    headGroup.add(rightGillsGroup);

    const gillConfigs = [
      { y: 0.24, angle: 1.04, scale: 1.02 },
      { y: -0.02, angle: 1.4, scale: 1.06 },
      { y: -0.26, angle: 1.75, scale: 0.88 },
    ];

    const leftGillMeshes: THREE.Mesh[] = [];
    const rightGillMeshes: THREE.Mesh[] = [];

    gillConfigs.forEach((cfg) => {
      const lGill = new THREE.Mesh(gillGeo, gillMaterial);
      lGill.position.set(0, cfg.y, 0);
      lGill.rotation.z = cfg.angle;
      lGill.scale.setScalar(cfg.scale);
      leftGillsGroup.add(lGill);
      leftGillMeshes.push(lGill);

      const rGill = new THREE.Mesh(gillGeo, gillMaterial);
      rGill.position.set(0, cfg.y, 0);
      rGill.rotation.z = -cfg.angle;
      rGill.scale.setScalar(cfg.scale);
      rightGillsGroup.add(rGill);
      rightGillMeshes.push(rGill);
    });

    // 7. Crisp Expressive Eyes + Dual Specular Catchlights
    const leftEyePivot = new THREE.Group();
    leftEyePivot.position.set(-0.37, -0.02, 0.745);
    headGroup.add(leftEyePivot);

    const leftEye = new THREE.Mesh(eyeGeo, eyeMaterial);
    leftEye.matrixAutoUpdate = false;
    leftEye.updateMatrix();
    leftEyePivot.add(leftEye);

    const leftCatch1 = new THREE.Mesh(primaryCatchGeo, highlightMaterial);
    leftCatch1.position.set(-0.025, 0.036, 0.066);
    leftCatch1.matrixAutoUpdate = false;
    leftCatch1.updateMatrix();
    leftEyePivot.add(leftCatch1);

    const leftCatch2 = new THREE.Mesh(secondaryCatchGeo, highlightMaterial);
    leftCatch2.position.set(0.02, -0.035, 0.066);
    leftCatch2.matrixAutoUpdate = false;
    leftCatch2.updateMatrix();
    leftEyePivot.add(leftCatch2);

    const rightEyePivot = new THREE.Group();
    rightEyePivot.position.set(0.37, -0.02, 0.745);
    headGroup.add(rightEyePivot);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMaterial);
    rightEye.matrixAutoUpdate = false;
    rightEye.updateMatrix();
    rightEyePivot.add(rightEye);

    const rightCatch1 = new THREE.Mesh(primaryCatchGeo, highlightMaterial);
    rightCatch1.position.set(-0.025, 0.036, 0.066);
    rightCatch1.matrixAutoUpdate = false;
    rightCatch1.updateMatrix();
    rightEyePivot.add(rightCatch1);

    const rightCatch2 = new THREE.Mesh(secondaryCatchGeo, highlightMaterial);
    rightCatch2.position.set(0.02, -0.035, 0.066);
    rightCatch2.matrixAutoUpdate = false;
    rightCatch2.updateMatrix();
    rightEyePivot.add(rightCatch2);

    const leftHappyEye = new THREE.Mesh(happyArcGeo, eyeMaterial);
    leftHappyEye.position.set(-0.37, -0.02, 0.745);
    leftHappyEye.visible = false;
    leftHappyEye.matrixAutoUpdate = false;
    leftHappyEye.updateMatrix();
    headGroup.add(leftHappyEye);

    const rightHappyEye = new THREE.Mesh(happyArcGeo, eyeMaterial);
    rightHappyEye.position.set(0.37, -0.02, 0.745);
    rightHappyEye.visible = false;
    rightHappyEye.matrixAutoUpdate = false;
    rightHappyEye.updateMatrix();
    headGroup.add(rightHappyEye);

    // 8. Crisp Expressive Mouths: Gentle Smile + Cheerful Open Mouth
    const smileGroup = new THREE.Group();
    headGroup.add(smileGroup);

    const smileMesh = new THREE.Mesh(smileGeo, mouthMaterial);
    smileMesh.matrixAutoUpdate = false;
    smileMesh.updateMatrix();
    const leftSmileCap = new THREE.Mesh(smileCapGeo, mouthMaterial);
    leftSmileCap.position.set(-0.13, -0.115, 0.778);
    leftSmileCap.matrixAutoUpdate = false;
    leftSmileCap.updateMatrix();
    const rightSmileCap = new THREE.Mesh(smileCapGeo, mouthMaterial);
    rightSmileCap.position.set(0.13, -0.115, 0.778);
    rightSmileCap.matrixAutoUpdate = false;
    rightSmileCap.updateMatrix();
    smileGroup.add(smileMesh);
    smileGroup.add(leftSmileCap);
    smileGroup.add(rightSmileCap);

    const openMouthMesh = new THREE.Mesh(openMouthGeo, happyMouthFillMaterial);
    openMouthMesh.position.set(0, -0.145, 0.79);
    openMouthMesh.visible = false;
    headGroup.add(openMouthMesh);

    // 9. Soft Airbrushed Rosy Cheek Blushes
    const leftBlush = new THREE.Mesh(blushGeo, blushMaterial);
    leftBlush.position.set(-0.57, -0.15, 0.64);
    leftBlush.rotation.y = -0.42;
    leftBlush.matrixAutoUpdate = false;
    leftBlush.updateMatrix();
    headGroup.add(leftBlush);

    const rightBlush = new THREE.Mesh(blushGeo, blushMaterial);
    rightBlush.position.set(0.57, -0.15, 0.64);
    rightBlush.rotation.y = 0.42;
    rightBlush.matrixAutoUpdate = false;
    rightBlush.updateMatrix();
    headGroup.add(rightBlush);

    // Shader Pre-Compilation on hardware WebGL
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let rafId = 0;
    let timerId = 0;
    let isLoopRunning = false;
    let isIntersecting = true;
    const mountStartMs = performance.now();
    let lastTime = mountStartMs;
    let behaviorStart = mountStartMs;
    let renderTickCount = 0;
    let lastReportedLifecycle: MascotLifecycleState = "revealing";

    const SW_PAUSE_AFTER_DRAW_MS = 48;

    function scheduleNextFrame(cb: () => void) {
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(() => cb());
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext | null;
      if (gl && typeof gl.fenceSync === "function") {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (!sync) {
            timerId = window.setTimeout(cb, SW_PAUSE_AFTER_DRAW_MS);
            return;
          }
          const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            timerId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            timerId = window.setTimeout(cb, SW_PAUSE_AFTER_DRAW_MS);
          }
        };
        timerId = window.setTimeout(poll, 5);
      } else {
        timerId = window.setTimeout(cb, SW_PAUSE_AFTER_DRAW_MS);
      }
    }

    function applyLivingKinematics(
      dt: number,
      now: number
    ): {
      shouldContinueLoop: boolean;
    } {
      const {
        isOpen: curOpen,
        animationEnabled: curAnimEnabled,
        reducedMotion: curReduced,
        isScreenFocused: curFocused,
        idleTimeoutMs: curIdleTimeoutMs,
        skipInitialReveal: curSkipReveal,
      } = propsRef.current;

      const effectiveReduced = Boolean(curReduced) || !curAnimEnabled;
      const rawElapsedSec = Math.max(0, (now - mountStartMs) / 1000);
      const elapsedSec = curSkipReveal
        ? Math.max(rawElapsedSec, 10)
        : rawElapsedSec;
      const behaviorElapsedSec = Math.max(0, (now - behaviorStart) / 1000);
      const microElapsedSec = Math.max(
        0,
        (now - microStartMsRef.current) / 1000
      );

      const reveal = evaluateSwimRevealPose(
        elapsedSec,
        Boolean(curReduced) || Boolean(curSkipReveal)
      );
      const resolvedLifecycle = resolveMascotLifecycleState({
        isScreenFocused: Boolean(curFocused ?? true),
        animationEnabled: Boolean(curAnimEnabled),
        reducedMotion: Boolean(curReduced),
        revealElapsedSec: elapsedSec,
        idleTimeoutMs: curIdleTimeoutMs,
      });

      if (resolvedLifecycle.lifecycleState !== lastReportedLifecycle) {
        lastReportedLifecycle = resolvedLifecycle.lifecycleState;
        setLifecycleState(resolvedLifecycle.lifecycleState);
      }

      if (containerRef.current) {
        containerRef.current.style.opacity = String(reveal.revealOpacity);
        containerRef.current.setAttribute(
          "data-reveal-progress",
          reveal.revealProgress.toFixed(3)
        );
        containerRef.current.setAttribute(
          "data-lifecycle-state",
          resolvedLifecycle.lifecycleState
        );
        containerRef.current.setAttribute(
          "data-idle-micro-trigger",
          microTriggerRef.current
        );
      }

      const pose = evaluateAxolotlIdlePose({
        elapsedSec,
        behaviorElapsedSec,
        microElapsedSec,
        behavior: activeBehaviorRef.current,
        microTrigger: microTriggerRef.current,
        isOpen: Boolean(curOpen),
        reducedMotion: effectiveReduced,
      });

      const targetRootY = BASE_SEAT_Y + pose.rootYOffset + reveal.revealYOffset;

      if (effectiveReduced && !reveal.isRevealing) {
        axolotlRoot.position.set(0, targetRootY, 0);
        axolotlRoot.scale.setScalar(1);
        axolotlRoot.rotation.set(0, 0, 0);
        headGroup.rotation.set(0, 0, 0);
        leftArmPivot.rotation.z = pose.leftArmZRad;
        rightArmPivot.rotation.z = pose.rightArmZRad;
        leftGillsGroup.rotation.set(0, 0, 0);
        rightGillsGroup.rotation.set(0, 0, 0);
        gillConfigs.forEach((cfg, idx) => {
          leftGillMeshes[idx].rotation.set(0, 0, cfg.angle);
          rightGillMeshes[idx].rotation.set(0, 0, -cfg.angle);
        });
        tailPivot.rotation.set(0, 0, 0);
        leftEyePivot.visible = true;
        rightEyePivot.visible = true;
        leftHappyEye.visible = false;
        rightHappyEye.visible = false;
        smileGroup.visible = true;
        openMouthMesh.visible = false;
        leftEyePivot.scale.y = 1;
        rightEyePivot.scale.y = 1;
        leftEyePivot.position.x = -0.37;
        rightEyePivot.position.x = 0.37;
        leftEyePivot.position.y = -0.02;
        rightEyePivot.position.y = -0.02;
        camera.position.set(0.04, 1.3, 7.52);
        camera.lookAt(0.04, 1.24, 0);
        if (containerRef.current) {
          containerRef.current.setAttribute(
            "data-root-y",
            axolotlRoot.position.y.toFixed(3)
          );
          containerRef.current.setAttribute(
            "data-cursor-tracking-active",
            "false"
          );
          containerRef.current.setAttribute("data-cursor-yaw", "0.000");
          containerRef.current.setAttribute("data-cursor-pitch", "0.000");
        }
        return { shouldContinueLoop: false };
      }

      const lambda = reveal.isRevealing ? 14 : 8.5;

      // Smoothly step cursor-tracking pose (stays at 0 if AxolotlCursorTracking is inactive/removed)
      const cursorState = cursorTrackingRef.current;
      const cursorPose = stepCursorTrackingPose(
        cursorState.smoothed,
        cursorState.target,
        dt
      );

      // Subtle Three.js camera interaction parallax when tracking the cursor
      camera.position.set(
        0.04 + cursorPose.cameraOffsetX,
        1.3 + cursorPose.cameraOffsetY,
        7.52
      );
      camera.lookAt(
        0.04 + cursorPose.cameraOffsetX * 0.35,
        1.24 + cursorPose.cameraOffsetY * 0.35,
        0
      );

      axolotlRoot.position.y =
        reveal.isRevealing || curSkipReveal
          ? targetRootY
          : THREE.MathUtils.damp(
              axolotlRoot.position.y,
              targetRootY,
              lambda,
              dt
            );
      axolotlRoot.position.x = THREE.MathUtils.damp(
        axolotlRoot.position.x,
        pose.rootXOffset,
        lambda,
        dt
      );
      axolotlRoot.rotation.z = THREE.MathUtils.damp(
        axolotlRoot.rotation.z,
        pose.rootRollRad,
        lambda,
        dt
      );
      axolotlRoot.scale.setScalar(
        curSkipReveal
          ? 1
          : THREE.MathUtils.damp(
              axolotlRoot.scale.x,
              reveal.revealScale,
              lambda,
              dt
            )
      );

      headGroup.rotation.y = THREE.MathUtils.damp(
        headGroup.rotation.y,
        pose.headYawRad + cursorPose.headYawRad,
        lambda,
        dt
      );
      headGroup.rotation.x = THREE.MathUtils.damp(
        headGroup.rotation.x,
        pose.headPitchRad + reveal.revealHeadPitchRad + cursorPose.headPitchRad,
        lambda,
        dt
      );
      headGroup.rotation.z = THREE.MathUtils.damp(
        headGroup.rotation.z,
        pose.headRollRad + cursorPose.headRollRad,
        lambda,
        dt
      );

      leftArmPivot.rotation.z = THREE.MathUtils.damp(
        leftArmPivot.rotation.z,
        pose.leftArmZRad,
        lambda,
        dt
      );
      rightArmPivot.rotation.z = THREE.MathUtils.damp(
        rightArmPivot.rotation.z,
        pose.rightArmZRad,
        lambda,
        dt
      );

      const targetGillGroupZ = pose.gillGroupZRad + reveal.revealGillSweepRad;
      leftGillsGroup.rotation.z = THREE.MathUtils.damp(
        leftGillsGroup.rotation.z,
        targetGillGroupZ,
        lambda,
        dt
      );
      rightGillsGroup.rotation.z = THREE.MathUtils.damp(
        rightGillsGroup.rotation.z,
        -targetGillGroupZ,
        lambda,
        dt
      );
      gillConfigs.forEach((cfg, idx) => {
        const wave = pose.gillFrondWaveRads[idx] ?? 0;
        leftGillMeshes[idx].rotation.z = THREE.MathUtils.damp(
          leftGillMeshes[idx].rotation.z,
          cfg.angle + wave,
          lambda,
          dt
        );
        leftGillMeshes[idx].rotation.x = THREE.MathUtils.damp(
          leftGillMeshes[idx].rotation.x,
          wave * 0.35,
          lambda,
          dt
        );
        rightGillMeshes[idx].rotation.z = THREE.MathUtils.damp(
          rightGillMeshes[idx].rotation.z,
          -cfg.angle - wave,
          lambda,
          dt
        );
        rightGillMeshes[idx].rotation.x = THREE.MathUtils.damp(
          rightGillMeshes[idx].rotation.x,
          -wave * 0.35,
          lambda,
          dt
        );
      });

      tailPivot.rotation.y = THREE.MathUtils.damp(
        tailPivot.rotation.y,
        pose.tailYawYRad + reveal.revealTailSwimRad,
        lambda,
        dt
      );
      tailPivot.rotation.z = THREE.MathUtils.damp(
        tailPivot.rotation.z,
        pose.tailRollZRad,
        lambda,
        dt
      );
      tailPivot.rotation.x = THREE.MathUtils.damp(
        tailPivot.rotation.x,
        pose.tailPitchXRad,
        lambda,
        dt
      );

      leftHappyEye.visible = pose.showHappyEyes;
      rightHappyEye.visible = pose.showHappyEyes;
      leftEyePivot.visible = !pose.showHappyEyes;
      rightEyePivot.visible = !pose.showHappyEyes;

      leftEyePivot.scale.y = pose.eyeScaleY;
      rightEyePivot.scale.y = pose.eyeScaleY;
      leftEyePivot.position.x =
        -0.37 + pose.eyeGazeXOffset + cursorPose.eyeGazeXOffset;
      rightEyePivot.position.x =
        0.37 + pose.eyeGazeXOffset + cursorPose.eyeGazeXOffset;
      leftEyePivot.position.y = -0.02 + cursorPose.eyeGazeYOffset;
      rightEyePivot.position.y = -0.02 + cursorPose.eyeGazeYOffset;

      openMouthMesh.visible = pose.showOpenMouth;
      smileGroup.visible = !pose.showOpenMouth;
      if (pose.showOpenMouth) {
        openMouthMesh.scale.set(1.15, pose.mouthScaleY, 1);
      }

      if (containerRef.current) {
        containerRef.current.setAttribute(
          "data-root-y",
          axolotlRoot.position.y.toFixed(3)
        );
        containerRef.current.setAttribute(
          "data-cursor-tracking-active",
          cursorState.target.isTrackingActive ? "true" : "false"
        );
        containerRef.current.setAttribute(
          "data-cursor-yaw",
          cursorPose.headYawRad.toFixed(3)
        );
        containerRef.current.setAttribute(
          "data-cursor-pitch",
          cursorPose.headPitchRad.toFixed(3)
        );
      }

      return { shouldContinueLoop: resolvedLifecycle.shouldAnimateLoop };
    }

    function stepLoop() {
      const isVisible =
        typeof document === "undefined" ||
        document.visibilityState !== "hidden";

      if (!isVisible || !isIntersecting) {
        isLoopRunning = false;
        return;
      }

      isLoopRunning = true;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const { shouldContinueLoop } = applyLivingKinematics(dt, now);
      renderToDisplayCanvas();
      renderTickCount += 1;
      if (containerRef.current && renderTickCount % 4 === 0) {
        containerRef.current.setAttribute(
          "data-render-ticks",
          String(renderTickCount)
        );
      }

      if (shouldContinueLoop && isIntersecting) {
        scheduleNextFrame(stepLoop);
      } else {
        isLoopRunning = false;
      }
    }

    function syncLoopState(forceNewBehavior?: AxolotlBehavior) {
      const now = performance.now();
      if (forceNewBehavior !== undefined) {
        activeBehaviorRef.current = forceNewBehavior;
        behaviorStart = now;
      }
      const {
        animationEnabled: curAnim,
        reducedMotion: curRed,
        isScreenFocused: curFocused,
        idleTimeoutMs: curIdleTimeoutMs,
      } = propsRef.current;
      const elapsedSec = Math.max(0, (now - mountStartMs) / 1000);
      const resolved = resolveMascotLifecycleState({
        isScreenFocused: Boolean(curFocused ?? true),
        animationEnabled: Boolean(curAnim),
        reducedMotion: Boolean(curRed),
        revealElapsedSec: elapsedSec,
        idleTimeoutMs: curIdleTimeoutMs,
      });

      const isDocVisible =
        typeof document === "undefined" ||
        document.visibilityState !== "hidden";

      if (resolved.shouldAnimateLoop && isDocVisible && isIntersecting) {
        if (!isLoopRunning) {
          lastTime = now;
          scheduleNextFrame(stepLoop);
        }
      } else {
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
        isLoopRunning = false;
        if (isDocVisible && isIntersecting) {
          applyLivingKinematics(0.016, now);
          renderToDisplayCanvas();
        }
      }
    }

    // Responsive Canvas Sizing and DPR-Aware Rendering: resize displayCanvas & camera aspect without rebuilding scene
    resizeHandlerRef.current = (nextW: number, nextH: number) => {
      const safeW = Math.max(1, nextW);
      const safeH = Math.max(1, nextH);
      const nextDpr = getTargetPixelRatio();
      if (
        safeW === currentW &&
        safeH === currentH &&
        Math.abs(nextDpr - currentDpr) < 0.01
      ) {
        return;
      }
      currentW = safeW;
      currentH = safeH;
      currentDpr = nextDpr;
      pixelWidth = Math.max(1, Math.round(currentW * currentDpr));
      pixelHeight = Math.max(1, Math.round(currentH * currentDpr));
      displayCanvas.width = pixelWidth;
      displayCanvas.height = pixelHeight;
      displayCanvas.style.width = `${currentW}px`;
      displayCanvas.style.height = `${currentH}px`;
      camera.aspect = currentW / currentH;
      camera.updateProjectionMatrix();
      renderToDisplayCanvas();
    };

    syncLoopStateRef.current = syncLoopState;

    // Visibility-Aware Rendering & State-Preserving Suspension
    const handleVisibilityChange = () => {
      syncLoopState();
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && containerRef.current) {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          if (isIntersecting === entry.isIntersecting) return;
          isIntersecting = entry.isIntersecting;
          syncLoopState();
        },
        { threshold: 0.01 }
      );
      intersectionObserver.observe(containerRef.current);
    }

    applyLivingKinematics(0.016, mountStartMs);
    renderToDisplayCanvas();
    syncLoopState(behavior);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      isLoopRunning = false;
      syncLoopStateRef.current = null;
      resizeHandlerRef.current = null;
      cameraRef.current = null;
      if (typeof document !== "undefined") {
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange
        );
      }
      intersectionObserver?.disconnect();
      releaseSharedAxolotlRenderer();
    };
  }, []);

  // Responsive Canvas Sizing and DPR-Aware Rendering update when width or height props change
  useEffect(() => {
    resizeHandlerRef.current?.(width, height);
  }, [width, height]);

  useEffect(() => {
    syncLoopStateRef.current?.(behavior);
  }, [
    isOpen,
    behavior,
    actionTick,
    animationEnabled,
    reducedMotion,
    isScreenFocused,
    idleTimeoutMs,
    skipInitialReveal,
  ]);

  return (
    <div
      ref={containerRef}
      data-testid="axolotl-3d-canvas-container"
      data-behavior={behavior}
      data-idle-micro-trigger={activeMicroTrigger}
      data-animation-enabled={animationEnabled ? "true" : "false"}
      data-screen-focused={isScreenFocused ? "true" : "false"}
      data-idle-timeout-ms={idleTimeoutMs}
      data-lifecycle-state={lifecycleState}
      className={className}
      style={{
        ...axolotlStyles.canvasContainer,
        width,
        height,
      }}
    >
      {/* Standalone, removable Three.js camera cursor-tracking component (non-touch devices only, active while folder is open) */}
      <AxolotlCursorTracking
        containerRef={containerRef}
        trackingRef={cursorTrackingRef}
        cameraRef={cameraRef}
        isOpen={isOpen}
        animationEnabled={animationEnabled}
        reducedMotion={reducedMotion}
        enabled={enableCursorTracking}
        trackingRadiusPx={cursorTrackingRadiusPx}
      />
      <div ref={mountRef} style={axolotlStyles.mountViewport} />
    </div>
  );
};

const MemoizedAxolotlCoreCanvas = React.memo(AxolotlCoreCanvas);

/**
 * Standalone, reusable High-Clarity 3D Axolotl Component (`Axolotl`).
 * Can be imported and rendered independently across any application feature, or slotted inside `<FolderMascot />`.
 */
export const Axolotl: React.FC<AxolotlProps> = (props) => {
  const { animationEnabled = true, reducedMotion = false } = props;

  return (
    <AxolotlAnimation
      animationEnabled={animationEnabled}
      reducedMotion={reducedMotion}
    >
      {({ activeMicroTrigger, microTriggerRef, microStartMsRef }) => (
        <MemoizedAxolotlCoreCanvas
          {...props}
          activeMicroTrigger={activeMicroTrigger}
          microTriggerRef={microTriggerRef}
          microStartMsRef={microStartMsRef}
        />
      )}
    </AxolotlAnimation>
  );
};
Axolotl.displayName = "Axolotl";

export const FolderMascot3D = Axolotl;
export default Axolotl;
