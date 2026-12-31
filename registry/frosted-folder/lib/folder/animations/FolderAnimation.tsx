import React from "react";
import {
  computeMascotKinematics,
  type FolderAnimationProps,
} from "../types/Folder.types";

/**
 * Coordinates the folder's static geometry (`openProgress = 0`) while preserving
 * all `isOpen` state activity and mascot kinematics.
 */
export const FolderAnimation: React.FC<FolderAnimationProps> = ({
  isOpen,
  behavior,
  reducedMotion = false,
  children,
}) => {
  // Folder geometry remains static (no opening/closing panel morph animation) while keeping isOpen activity intact
  const openProgress = 0;
  const kinematics = computeMascotKinematics(isOpen, behavior, reducedMotion);

  return (
    <>
      {children({
        openProgress,
        kinematics,
      })}
    </>
  );
};

export default FolderAnimation;
