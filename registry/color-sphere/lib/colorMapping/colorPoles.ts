import { ColorPole, Vec3 } from "../types";

function unit(x: number, y: number, z: number): Vec3 {
  const len = Math.hypot(x, y, z) || 1;
  return { x: x / len, y: y / len, z: z / len };
}

/**
 * 60 3D Spherical Color Poles calibrated for Visual Reference Matching and Material Fidelity
 * with high-definition von Mises-Fisher concentration (`kappa: 19.5..21.5`).
 * Each pole preserves its vivid chromatic identity without muddy cross-sphere averaging,
 * yielding 60 distinct, rich #RRGGBB color variations across:
 * - Front Hemisphere (24 poles): Center (1), Inner Ring (6), Mid Ring (8), Outer Ring (9)
 * - Equatorial Transition Rim (12 poles): Full 360° horizon ring immediately visible as the sphere rotates
 * - Back Hemisphere (24 poles): Outer Back Ring (9), Mid Back Ring (8), Inner Back Ring (6), Antipode (1)
 */
export const COLOR_POLES: readonly ColorPole[] = [
  // ============================================================================
  // 1. FRONT HEMISPHERE — CENTER & INNER RING (7 Poles, z >= 0.84)
  // ============================================================================
  {
    // 01. Front-Center: Luminous Pastel Orchid-Pink
    direction: unit(0.0, 0.0, 1.0),
    rgb: [0.95, 0.44, 0.92], // #F270EB
    kappa: 20.0,
    weight: 1.25,
  },
  {
    // 02. Front-Inner-0° (Top): Soft Lilac-Blossom
    direction: unit(0.0, 0.54, 0.84),
    rgb: [0.84, 0.58, 1.0], // #D694FF
    kappa: 20.0,
    weight: 1.22,
  },
  {
    // 03. Front-Inner-60° (Upper-Right): Warm Peach-Blush
    direction: unit(0.47, 0.27, 0.84),
    rgb: [1.0, 0.64, 0.72], // #FFA3B8
    kappa: 20.0,
    weight: 1.22,
  },
  {
    // 04. Front-Inner-120° (Lower-Right): Warm Rose-Coral
    direction: unit(0.47, -0.27, 0.84),
    rgb: [1.0, 0.44, 0.58], // #FF7094
    kappa: 20.0,
    weight: 1.22,
  },
  {
    // 05. Front-Inner-180° (Bottom): Vivid Strawberry-Pink
    direction: unit(0.0, -0.54, 0.84),
    rgb: [1.0, 0.22, 0.46], // #FF3875
    kappa: 20.0,
    weight: 1.25,
  },
  {
    // 06. Front-Inner-240° (Lower-Left): Electric Amethyst-Orchid
    direction: unit(-0.47, -0.27, 0.84),
    rgb: [0.76, 0.24, 0.96], // #C23DF5
    kappa: 20.0,
    weight: 1.22,
  },
  {
    // 07. Front-Inner-300° (Upper-Left): Royal Violet-Iris
    direction: unit(-0.47, 0.27, 0.84),
    rgb: [0.54, 0.36, 1.0], // #8A5CFF
    kappa: 20.0,
    weight: 1.25,
  },

  // ============================================================================
  // 2. FRONT HEMISPHERE — MID RING (8 Poles, z ~ 0.58)
  // ============================================================================
  {
    // 08. Front-Mid-22.5° (Top-Right): Buttercup Cream-Gold
    direction: unit(0.31, 0.75, 0.58),
    rgb: [1.0, 0.92, 0.54], // #FFEB8A
    kappa: 20.5,
    weight: 1.26,
  },
  {
    // 09. Front-Mid-67.5° (Upper-Right): Sunlit Amber-Apricot
    direction: unit(0.75, 0.31, 0.58),
    rgb: [1.0, 0.76, 0.28], // #FFC247
    kappa: 20.5,
    weight: 1.26,
  },
  {
    // 10. Front-Mid-112.5° (Lower-Right): Bright Mandarin-Tangerine
    direction: unit(0.75, -0.31, 0.58),
    rgb: [1.0, 0.52, 0.16], // #FF8529
    kappa: 20.5,
    weight: 1.26,
  },
  {
    // 11. Front-Mid-157.5° (Bottom-Right): Fiery Persimmon-Coral
    direction: unit(0.31, -0.75, 0.58),
    rgb: [1.0, 0.3, 0.22], // #FF4D38
    kappa: 20.5,
    weight: 1.26,
  },
  {
    // 12. Front-Mid-202.5° (Bottom-Left): Deep Ruby-Crimson
    direction: unit(-0.31, -0.75, 0.58),
    rgb: [0.9, 0.08, 0.38], // #E61461
    kappa: 20.5,
    weight: 1.28,
  },
  {
    // 13. Front-Mid-247.5° (Lower-Left): Neon Magenta-Fuchsia
    direction: unit(-0.75, -0.31, 0.58),
    rgb: [0.9, 0.08, 0.84], // #E614D6
    kappa: 20.5,
    weight: 1.28,
  },
  {
    // 14. Front-Mid-292.5° (Upper-Left): Ultramarine Indigo
    direction: unit(-0.75, 0.31, 0.58),
    rgb: [0.34, 0.18, 1.0], // #572EFF
    kappa: 20.5,
    weight: 1.28,
  },
  {
    // 15. Front-Mid-337.5° (Top-Left): Sky Periwinkle-Azure
    direction: unit(-0.31, 0.75, 0.58),
    rgb: [0.36, 0.74, 1.0], // #5CBDFF
    kappa: 20.5,
    weight: 1.26,
  },

  // ============================================================================
  // 3. FRONT HEMISPHERE — OUTER RING (9 Poles, z ~ 0.30)
  // ============================================================================
  {
    // 16. Front-Outer-0° (Top Crown): Icy Mint-Crystal
    direction: unit(0.0, 0.95, 0.3),
    rgb: [0.72, 1.0, 0.9], // #B8FFE6
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 17. Front-Outer-40°: Vivid Lemon-Canary
    direction: unit(0.61, 0.73, 0.3),
    rgb: [0.98, 0.96, 0.18], // #FAF52E
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 18. Front-Outer-80°: Golden Marigold-Honey
    direction: unit(0.94, 0.17, 0.3),
    rgb: [1.0, 0.66, 0.08], // #FFA814
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 19. Front-Outer-120°: Flame Vermilion-Orange
    direction: unit(0.83, -0.48, 0.3),
    rgb: [1.0, 0.36, 0.06], // #FF5C0F
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 20. Front-Outer-160°: Hot Scarlet-Red
    direction: unit(0.33, -0.9, 0.3),
    rgb: [1.0, 0.1, 0.18], // #FF1A2E
    kappa: 21.0,
    weight: 1.32,
  },
  {
    // 21. Front-Outer-200°: Vivid Raspberry-Cerise
    direction: unit(-0.33, -0.9, 0.3),
    rgb: [0.84, 0.04, 0.54], // #D60A8A
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 22. Front-Outer-240°: Deep Byzantium-Plum
    direction: unit(-0.83, -0.48, 0.3),
    rgb: [0.64, 0.06, 0.88], // #A30FE0
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 23. Front-Outer-280°: Electric Cobalt-Blue
    direction: unit(-0.94, 0.17, 0.3),
    rgb: [0.16, 0.36, 1.0], // #295CFF
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 24. Front-Outer-320°: Crisp Aqua-Cyan
    direction: unit(-0.61, 0.73, 0.3),
    rgb: [0.1, 0.88, 0.98], // #1AE0FA
    kappa: 21.0,
    weight: 1.3,
  },

  // ============================================================================
  // 4. EQUATORIAL TRANSITION RIM (12 Poles, z = 0.0)
  // ============================================================================
  {
    // 25. Equator-15°: Fresh Pistachio-Spring
    direction: unit(0.26, 0.97, 0.0),
    rgb: [0.52, 0.96, 0.52], // #85F585
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 26. Equator-45°: Zesty Chartreuse-Lime
    direction: unit(0.71, 0.71, 0.0),
    rgb: [0.72, 0.96, 0.12], // #B8F51F
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 27. Equator-75°: Warm Ochre-Mustard
    direction: unit(0.97, 0.26, 0.0),
    rgb: [0.92, 0.74, 0.1], // #EBBD1A
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 28. Equator-105°: Burnt Amber-Copper
    direction: unit(0.97, -0.26, 0.0),
    rgb: [0.92, 0.44, 0.12], // #EB701F
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 29. Equator-135°: Salmon Papaya-Melon
    direction: unit(0.71, -0.71, 0.0),
    rgb: [1.0, 0.56, 0.44], // #FF8F70
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 30. Equator-165°: Garnet Pomegranate
    direction: unit(0.26, -0.97, 0.0),
    rgb: [0.78, 0.12, 0.22], // #C71F38
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 31. Equator-195°: Rich Mulberry-Wine
    direction: unit(-0.26, -0.97, 0.0),
    rgb: [0.64, 0.1, 0.44], // #A31A70
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 32. Equator-225°: Mauve Rose-Quartz
    direction: unit(-0.71, -0.71, 0.0),
    rgb: [0.86, 0.46, 0.72], // #DB75B8
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 33. Equator-255°: Royal Cornflower-Sapphire
    direction: unit(-0.97, -0.26, 0.0),
    rgb: [0.24, 0.52, 0.96], // #3D85F5
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 34. Equator-285°: Luminous Turquoise-Lagoon
    direction: unit(-0.97, 0.26, 0.0),
    rgb: [0.06, 0.82, 0.82], // #0FD1D1
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 35. Equator-315°: Lush Emerald-Jade
    direction: unit(-0.71, 0.71, 0.0),
    rgb: [0.08, 0.84, 0.52], // #14D685
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 36. Equator-345°: Bright Seafoam-Mint
    direction: unit(-0.26, 0.97, 0.0),
    rgb: [0.28, 0.96, 0.74], // #47F5BD
    kappa: 21.0,
    weight: 1.3,
  },

  // ============================================================================
  // 5. BACK HEMISPHERE — OUTER RING (9 Poles, z ~ -0.30)
  // ============================================================================
  {
    // 37. Back-Outer-20°: Electric Lime-Kiwi
    direction: unit(0.33, 0.9, -0.3),
    rgb: [0.42, 0.9, 0.16], // #6BE629
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 38. Back-Outer-60°: Citron Olive-Gold
    direction: unit(0.83, 0.48, -0.3),
    rgb: [0.76, 0.82, 0.18], // #C2D12E
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 39. Back-Outer-100°: Azure Cerulean-Wave
    direction: unit(0.94, -0.17, -0.3),
    rgb: [0.08, 0.64, 0.96], // #14A3F5
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 40. Back-Outer-140°: Terracotta Cinnamon-Sienna
    direction: unit(0.61, -0.73, -0.3),
    rgb: [0.84, 0.34, 0.22], // #D65738
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 41. Back-Outer-180°: Deep Burgundy-Merlot
    direction: unit(0.0, -0.95, -0.3),
    rgb: [0.56, 0.08, 0.24], // #8F143D
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 42. Back-Outer-220°: Warm Marigold-Saffron
    direction: unit(-0.61, -0.73, -0.3),
    rgb: [0.96, 0.6, 0.2], // #F59933
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 43. Back-Outer-260°: Deep Peacock-Teal
    direction: unit(-0.94, -0.17, -0.3),
    rgb: [0.06, 0.58, 0.68], // #0F94AD
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 44. Back-Outer-300°: Viridian Forest-Green
    direction: unit(-0.83, 0.48, -0.3),
    rgb: [0.06, 0.66, 0.42], // #0FA86B
    kappa: 21.0,
    weight: 1.3,
  },
  {
    // 45. Back-Outer-340°: Glacial Ice-Blue
    direction: unit(-0.33, 0.9, -0.3),
    rgb: [0.54, 0.88, 1.0], // #8AE0FF
    kappa: 21.0,
    weight: 1.3,
  },

  // ============================================================================
  // 6. BACK HEMISPHERE — MID RING (8 Poles, z ~ -0.58)
  // ============================================================================
  {
    // 46. Back-Mid-0° (Top): Celadon Sage-Mint
    direction: unit(0.0, 0.81, -0.58),
    rgb: [0.56, 0.88, 0.68], // #8FE0AD
    kappa: 20.5,
    weight: 1.26,
  },
  {
    // 47. Back-Mid-45°: Malachite Shamrock-Green
    direction: unit(0.58, 0.58, -0.58),
    rgb: [0.12, 0.76, 0.36], // #1FC25C
    kappa: 20.5,
    weight: 1.26,
  },
  {
    // 48. Back-Mid-90°: Twilight Cobalt-Sapphire
    direction: unit(0.81, 0.0, -0.58),
    rgb: [0.12, 0.3, 0.84], // #1F4DD6
    kappa: 20.5,
    weight: 1.28,
  },
  {
    // 49. Back-Mid-135°: Deep Aegean-Cyan
    direction: unit(0.58, -0.58, -0.58),
    rgb: [0.1, 0.48, 0.74], // #1A7ABD
    kappa: 20.5,
    weight: 1.26,
  },
  {
    // 50. Back-Mid-180° (Bottom): Dusk Amethyst-Purple
    direction: unit(0.0, -0.81, -0.58),
    rgb: [0.56, 0.18, 0.9], // #8F2EE6
    kappa: 20.5,
    weight: 1.28,
  },
  {
    // 51. Back-Mid-225°: Vivid Boysenberry-Magenta
    direction: unit(-0.58, -0.58, -0.58),
    rgb: [0.8, 0.2, 0.66], // #CC33A8
    kappa: 20.5,
    weight: 1.26,
  },
  {
    // 52. Back-Mid-270°: Dusty Rose-Blossom
    direction: unit(-0.81, 0.0, -0.58),
    rgb: [0.92, 0.46, 0.54], // #EB758A
    kappa: 20.5,
    weight: 1.26,
  },
  {
    // 53. Back-Mid-315°: Warm Champagne-Sand
    direction: unit(-0.58, 0.58, -0.58),
    rgb: [0.96, 0.82, 0.52], // #F5D185
    kappa: 20.5,
    weight: 1.26,
  },

  // ============================================================================
  // 7. BACK HEMISPHERE — INNER RING & ANTIPODE (7 Poles, z <= -0.84)
  // ============================================================================
  {
    // 54. Back-Inner-30°: Pastel Periwinkle-Lavender
    direction: unit(0.27, 0.47, -0.84),
    rgb: [0.68, 0.66, 0.98], // #ADA8FA
    kappa: 20.0,
    weight: 1.22,
  },
  {
    // 55. Back-Inner-90°: Bright Cerulean-Sky
    direction: unit(0.54, 0.0, -0.84),
    rgb: [0.22, 0.68, 1.0], // #38ADFF
    kappa: 20.0,
    weight: 1.22,
  },
  {
    // 56. Back-Inner-150°: Electric Dodger-Blue
    direction: unit(0.27, -0.47, -0.84),
    rgb: [0.16, 0.46, 0.94], // #2975F0
    kappa: 20.0,
    weight: 1.22,
  },
  {
    // 57. Back-Inner-210°: Deep Velvet-Indigo
    direction: unit(-0.27, -0.47, -0.84),
    rgb: [0.36, 0.16, 0.82], // #5C29D1
    kappa: 20.0,
    weight: 1.22,
  },
  {
    // 58. Back-Inner-270°: Flamingo Coral-Pink
    direction: unit(-0.54, 0.0, -0.84),
    rgb: [0.98, 0.36, 0.68], // #FA5CAD
    kappa: 20.0,
    weight: 1.22,
  },
  {
    // 59. Back-Inner-330°: Soft Mint-pistachio
    direction: unit(-0.27, 0.47, -0.84),
    rgb: [0.64, 0.94, 0.38], // #A3F061
    kappa: 20.0,
    weight: 1.22,
  },
  {
    // 60. Back-Center Antipode: Rich Royal Tanzanite
    direction: unit(0.0, 0.0, -1.0),
    rgb: [0.44, 0.3, 0.92], // #704DEB
    kappa: 20.0,
    weight: 1.25,
  },
];
