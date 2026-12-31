import { COLOR_POLES } from "../colorMapping/colorPoles";

export const SPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPosition;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

function buildPolesGlsl(): string {
  return COLOR_POLES.map((pole) => {
    const { x, y, z } = pole.direction;
    const [r, g, b] = pole.rgb;
    return `
    {
      float d = dot(n, vec3(${x.toFixed(6)}, ${y.toFixed(6)}, ${z.toFixed(6)}));
      float w = ${pole.weight.toFixed(6)} * exp(${pole.kappa.toFixed(6)} * (d - 1.0));
      colorSum += vec3(${r.toFixed(6)}, ${g.toFixed(6)}, ${b.toFixed(6)}) * w;
      weightSum += w;
    }`;
  }).join("\n");
}

/**
 * Per-pixel analytical ray-sphere intersection fragment shader for Silhouette Fidelity,
 * Geometric Fidelity, and Material Fidelity across all 60 3D spherical color poles.
 * Eliminates all polygon silhouette stair-stepping/pixelation on every device
 * (Render-Everywhere Principle & Same Look, Different Delivery) and removes any dark/black background halo.
 */
export const SPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  uniform float uRadius;
  uniform mat3 uInvRotationMatrix;

  varying vec3 vWorldPosition;

  void main() {
    vec3 rayOrigin = cameraPosition;
    vec3 rayDir = normalize(vWorldPosition - cameraPosition);

    // Analytical closest approach of camera ray to sphere center (0, 0, 0)
    float proj = -dot(rayOrigin, rayDir);
    vec3 closestPoint = rayOrigin + rayDir * proj;
    float distFromCenter = length(closestPoint);
    float normalizedDist = distFromCenter / max(uRadius, 0.0001);

    // Sub-pixel screen-space derivative anti-aliasing for a razor-sharp circular edge
    float fw = max(fwidth(normalizedDist), 0.0032);
    float edgeAlpha = 1.0 - smoothstep(1.0 - fw * 1.6, 1.0 + fw * 0.4, normalizedDist);

    if (edgeAlpha <= 0.001) {
      discard;
    }

    // Clamp radial distance to <= 1.0 so anti-aliased fringe pixels sample the exact rim normal
    float clampedH = min(normalizedDist, 1.0);
    float halfChord = uRadius * sqrt(max(0.0, 1.0 - clampedH * clampedH));
    vec3 worldHitPoint = rayOrigin + rayDir * (proj - halfChord);
    vec3 worldNormal = normalize(worldHitPoint);

    // Transform world normal into local sphere space using inverse rotation matrix
    vec3 n = normalize(uInvRotationMatrix * worldNormal);

    vec3 colorSum = vec3(0.0);
    float weightSum = 0.0;

    ${buildPolesGlsl()}

    vec3 baseColor = colorSum / max(weightSum, 0.00001);

    // Subtle luminous 3D curvature sheen near the rim without any black edge darkening
    float ndotv = sqrt(max(0.0, 1.0 - clampedH * clampedH));
    float rimLuminance = smoothstep(0.42, 0.04, ndotv) * 0.055;
    vec3 finalColor = clamp(baseColor + vec3(rimLuminance), 0.0, 1.0);

    gl_FragColor = vec4(finalColor, uOpacity * edgeAlpha);
  }
`;
