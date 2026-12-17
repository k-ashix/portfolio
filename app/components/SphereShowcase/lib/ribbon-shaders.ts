import { DESKTOP_RIBBON_CONFIG } from './ribbon-math';

function glFloat(value: number): string {
  return Number.isInteger(value) ? value.toFixed(1) : String(value);
}

const LEAN_GLSL = /* glsl */ `
uniform float u_leanA;
uniform float u_leanW;

float leanRamp(float s) {
  s = clamp(s, -1.0, 1.0);
  return s * (1.5 - 0.5 * s * s);
}

float leanSlope(float s) {
  s = min(abs(s), 1.0);
  return 1.5 * (1.0 - s * s);
}

vec4 lean(vec4 w, float k) {
  if (u_leanW > 0.001 && k > 0.001) {
    w.z += u_leanA * leanRamp(w.x / u_leanW) * k;
  }
  return w;
}
`;

const SHEET_GLSL = /* glsl */ `
const float SHEET_PI = 3.141592653589793;
const float DENT_EDGE = ${glFloat(DESKTOP_RIBBON_CONFIG.dentEdgeBand)};
const float DENT_NEAR = ${glFloat(DESKTOP_RIBBON_CONFIG.dentNearBand)};
const float DENT_SHADE = 1.3;

uniform float u_bank;
uniform float u_rearY;
uniform float u_rearZ;
uniform float u_vtwist;
uniform float u_tail;
uniform float u_shift;

uniform float u_sheetW;
uniform float u_sheetD;
uniform float u_sheetT;
uniform float u_sheetC;
uniform float u_sheetP;
uniform float u_sheetV;

uniform float u_hover;
uniform float u_dent;
uniform float u_dentR;
uniform vec2 u_mouse;

float sheetQ(float wx) {
  return wx / max(u_sheetW, 0.0001) * u_sheetT + u_shift;
}

float sheetShape(float q) {
  return mix(1.0 - q * q, sin(SHEET_PI * q), u_sheetC) * exp(-u_tail * q * q);
}

float sheetShapeSlope(float q) {
  float g = exp(-u_tail * q * q);
  float dBowl = -2.0 * q * (1.0 + u_tail * (1.0 - q * q));
  float dWave = SHEET_PI * cos(SHEET_PI * q) - 2.0 * u_tail * q * sin(SHEET_PI * q);
  return mix(dBowl, dWave, u_sheetC) * g;
}

float sheetZ(float wx) {
  return -u_sheetD * sheetShape(sheetQ(wx));
}

float sheetRoll(float wx) {
  if (u_sheetW < 0.001) return 0.0;
  return u_bank * (sheetShapeSlope(sheetQ(wx)) / SHEET_PI) * u_sheetC * u_sheetP;
}

vec4 sheetWind(vec4 w) {
  float a = sheetRoll(w.x);
  if (u_sheetV > 0.001 && u_sheetW > 0.001 && u_sheetP > 0.001) {
    float qe = w.x / u_sheetW;
    a += u_vtwist * u_sheetV * smoothstep(0.3, 0.9, abs(qe)) * sign(qe) * u_sheetP;
  }
  if (abs(a) < 0.0001) return w;
  float s = sin(a);
  float c = cos(a);
  return vec4(w.x, w.y * c - w.z * s, w.y * s + w.z * c, w.w);
}

vec4 sheet(vec4 w) {
  w = sheetWind(w);
  w.z += sheetZ(w.x) * u_sheetP;
  if (u_sheetW > 0.001 && u_sheetV > 0.001) {
    float m = 1.0 - smoothstep(-1.0, 0.3, w.x / u_sheetW);
    w.y += u_rearY * u_sheetW * u_sheetV * m * u_sheetP;
    w.z += u_rearZ * u_sheetW * u_sheetV * m * u_sheetP;
  }
  return w;
}

vec2 dentEdge(float x, float span, float band) {
  float a = clamp(x * span / band, 0.0, 1.0);
  float b = clamp((1.0 - x) * span / band, 0.0, 1.0);
  float ma = a * a * a * (a * (a * 6.0 - 15.0) + 10.0);
  float mb = b * b * b * (b * (b * 6.0 - 15.0) + 10.0);
  float da = 30.0 * a * a * (1.0 - a) * (1.0 - a);
  float db = 30.0 * b * b * (1.0 - b) * (1.0 - b);
  return vec2(ma * mb, span / band * (da * mb - ma * db));
}

vec3 dentField(vec2 uv, vec2 res) {
  float asp = res.x / max(res.y, 0.0001);
  vec2 sc = vec2(asp, 1.0);
  vec2 d = (uv - u_mouse) * sc;
  float r2 = max(u_dentR * u_dentR, 0.0001);
  float g = exp(-dot(d, d) / r2);
  vec2 dg = g * (-2.0 / r2) * d * sc;
  vec2 ex = dentEdge(uv.x, asp, DENT_EDGE);
  vec2 ey = dentEdge(uv.y, 1.0, DENT_EDGE);
  float m = ex.x * ey.x;
  float am = 0.5 + 0.5 * dentEdge(u_mouse.x, asp, DENT_NEAR).x * dentEdge(u_mouse.y, 1.0, DENT_NEAR).x;
  return am * vec3(g * m, dg * m + g * vec2(ex.y * ey.x, ex.x * ey.y));
}

vec2 dentGrad(vec2 uv, vec2 res) {
  if (u_hover < 0.0001) return vec2(0.0);
  vec3 f = dentField(uv, res);
  float a = u_hover * u_dent;
  return vec2(-a * res.y * f.y / max(res.x, 0.0001), -a * f.z);
}

float sheetShade(float wx, vec2 uv, vec2 res) {
  if (u_sheetD < 0.001) return 0.0;
  float d = u_sheetW > 0.001 && u_sheetP > 0.001
    ? clamp((u_sheetD - sheetZ(wx)) / (2.0 * u_sheetD), 0.0, 1.0) * u_sheetP
    : 0.0;
  if (u_hover > 0.0001) {
    d += u_hover * u_dent * DENT_SHADE * dentField(uv, res).x;
  }
  return clamp(d, 0.0, 1.0);
}

float sheetOffset(float wx, vec2 uv, vec2 res) {
  float z = 0.0;
  if (u_sheetW > 0.001 && u_sheetP > 0.001 && u_sheetD > 0.001) {
    z += sheetZ(wx) * u_sheetP;
  }
  if (u_leanW > 0.001) {
    z += u_leanA * leanRamp(wx / u_leanW) * u_sheetP;
  }
  if (u_hover > 0.0001) {
    z -= u_hover * u_dent * res.y * dentField(uv, res).x;
  }
  return z;
}

vec3 sheetNormalG(float wx, vec2 g) {
  float dzdx = g.x;
  float dzdy = g.y;
  if (u_sheetW > 0.001 && u_sheetP > 0.001 && u_sheetD > 0.001) {
    dzdx += -u_sheetD * sheetShapeSlope(sheetQ(wx)) * u_sheetT / u_sheetW * u_sheetP;
  }
  if (u_leanW > 0.001) {
    dzdx += (u_leanA / u_leanW) * leanSlope(wx / u_leanW) * u_sheetP;
  }
  vec3 n = normalize(vec3(-dzdx, -dzdy, 1.0));
  float a = sheetRoll(wx);
  if (abs(a) > 0.0001) {
    float s = sin(a);
    float c = cos(a);
    n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c);
  }
  return n;
}

float sheetDome(vec2 uv) {
  vec2 q = uv * 2.0 - 1.0;
  return (1.0 - q.x * q.x) * (1.0 - q.y * q.y);
}
`;

const RIBBON_FRAME_GLSL = /* glsl */ `
uniform float u_diagX;

vec4 toRibbon(vec4 w) {
  return vec4(-w.y, w.x, w.z, w.w);
}

vec4 fromRibbon(vec4 r) {
  return vec4(r.y, -r.x, r.z, r.w);
}

vec3 fromRibbonDir(vec3 r) {
  return vec3(r.y, -r.x, r.z);
}

float ribbonAlong(vec3 flatW) {
  return -flatW.y;
}

vec4 ribbonDiag(vec4 w) {
  w.x += u_diagX * w.y * u_sheetP;
  return w;
}

vec3 ribbonSurface(vec3 flatW, vec2 uv, vec2 res) {
  vec3 p = flatW + vec3(0.0, 0.0, sheetOffset(ribbonAlong(flatW), uv, res));
  p.x += u_diagX * p.y * u_sheetP;
  return p;
}

vec3 ribbonNormal(vec3 flatW, vec2 uv, vec2 res) {
  float al = ribbonAlong(flatW);
  vec2 gw = dentGrad(uv, res);
  vec3 n = sheetNormalG(al, vec2(-gw.y, gw.x));
  n = fromRibbonDir(n);
  float k = u_diagX * u_sheetP;
  return normalize(vec3(n.x, n.y - k * n.x, n.z));
}
`;

const LIGHTING_GLSL = /* glsl */ `
uniform vec3 u_lightDir;
uniform float u_gloss;
uniform float u_spec;
uniform float u_diff;
uniform vec3 u_specTint;
uniform vec3 u_diffTint;

vec3 sheetLit(vec3 col, vec3 n, vec3 v, float amt) {
  if (amt < 0.001) return col;
  float d = dot(n, u_lightDir) * 0.5 + 0.5;
  col *= 1.0 - u_diff * amt * (1.0 - d) * u_diffTint;
  vec3 h = normalize(u_lightDir + v);
  return col + pow(max(dot(n, h), 0.0), u_gloss) * u_spec * amt * u_specTint;
}
`;

const UV_COVER_AND_SDF_GLSL = /* glsl */ `
vec2 uvCover(vec2 planeSize, vec2 imageSize, vec2 uv) {
  float planeRatio = planeSize.x / max(planeSize.y, 0.0001);
  float imageRatio = imageSize.x / max(imageSize.y, 0.0001);
  vec2 newSize = planeRatio < imageRatio
    ? vec2(imageSize.x * (planeSize.y / max(imageSize.y, 0.0001)), planeSize.y)
    : vec2(planeSize.x, imageSize.y * (planeSize.x / max(imageSize.x, 0.0001)));
  vec2 newOffset = (planeRatio < imageRatio
    ? vec2((newSize.x - planeSize.x) * 0.5, 0.0)
    : vec2(0.0, (newSize.y - planeSize.y) * 0.5)) / max(newSize, vec2(0.0001));
  return uv * planeSize / max(newSize, vec2(0.0001)) + newOffset;
}

float roundedBoxSdf(vec2 p, vec2 mid, float r) {
  vec2 q = abs(p - mid) - (mid - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`;

export const RIBBON_VERTEX_SHADER = /* glsl */ `
uniform vec2 u_res;
uniform float u_flat;
uniform float u_lift;
uniform vec2 u_stretch;
varying vec2 vUv;
varying vec3 vFlat;

${LEAN_GLSL}
${SHEET_GLSL}
${RIBBON_FRAME_GLSL}

void main() {
  vUv = uv;
  vec3 flatLocal = position;
  if (u_hover > 0.0001) {
    flatLocal.z -= u_hover * u_dent * u_res.y * dentField(uv, u_res).x;
  }
  vec4 flatWorld = modelMatrix * vec4(flatLocal, 1.0);
  vFlat = (modelMatrix * vec4(position, 1.0)).xyz;

  vec4 w = flatWorld;
  w = toRibbon(w);
  w = sheet(w);
  w = lean(w, u_sheetP);
  w = fromRibbon(w);
  w = ribbonDiag(w);

  w.xyz = mix(w.xyz, flatWorld.xyz, u_flat);

  float sl = length(u_stretch);
  if (sl > 0.0001) {
    float lead = dot(uv - 0.5, u_stretch / sl);
    w.xy += u_stretch * lead;
  }
  w.z += u_lift * (0.5 + 0.5 * sheetDome(uv));

  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const RIBBON_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D u_texture;
uniform vec2 u_size;
uniform vec2 u_res;
uniform float u_alpha;
uniform float u_flat;
uniform float u_shade;
uniform float u_shadeS;
uniform vec3 u_shadeColor;
uniform float u_sheen;
uniform float u_dentLit;
uniform float u_corner;

varying vec2 vUv;
varying vec3 vFlat;

${LEAN_GLSL}
${SHEET_GLSL}
${RIBBON_FRAME_GLSL}
${LIGHTING_GLSL}
${UV_COVER_AND_SDF_GLSL}

void main() {
  vec4 tex = texture2D(u_texture, uvCover(u_res, u_size, vUv));
  float al = ribbonAlong(vFlat);
  float bent = 1.0 - u_flat;

  if (u_shade > 0.001 && bent > 0.001) {
    float depth = sheetShade(al, vUv, u_res);
    tex.rgb = mix(tex.rgb, u_shadeColor, u_shade * bent * 0.8 * pow(depth, u_shadeS));
  }

  if (u_hover > 0.0001 && u_dentLit > 0.001) {
    vec3 nd = normalize(vec3(-dentGrad(vUv, u_res), 1.0));
    float rel = dot(nd, u_lightDir) - u_lightDir.z;
    float k = u_dentLit;
    tex.rgb *= 1.0 + k * min(rel, 0.0);
    tex.rgb += (1.0 - tex.rgb) * k * max(rel, 0.0) * u_specTint;
  }

  if (u_sheen > 0.001 && bent > 0.001) {
    vec3 p = ribbonSurface(vFlat, vUv, u_res);
    tex.rgb = sheetLit(
      tex.rgb,
      ribbonNormal(vFlat, vUv, u_res),
      normalize(cameraPosition - p),
      u_sheen * bent
    );
  }

  float alpha = u_alpha;
  if (u_corner > 0.0001) {
    vec2 sz = vec2(u_res.x / max(u_res.y, 0.0001), 1.0);
    vec2 mid = sz * 0.5;
    float r = min(u_corner, min(mid.x, mid.y));
    float d = roundedBoxSdf(vUv * sz, mid, r);
    float aa = max(fwidth(d), 0.0001);
    alpha *= 1.0 - smoothstep(-aa, aa, d);
  }

  gl_FragColor = vec4(tex.rgb, alpha);
}
`;
