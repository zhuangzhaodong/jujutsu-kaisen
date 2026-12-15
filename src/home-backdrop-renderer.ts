const VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Unified full-frame GPU shader animating night-rift.webp pixels directly with pixel-accurate mask (uMask):
//   mask.r = inner black-hole void (zero poles/roofs/stairs overlap)
//   mask.g = open-sky rift & distant pale-purple cloud wisps (carved cleanly around utility poles & upper-right houses)
//   mask.b = wet cobblestone pavement (for multi-ring expanding water ripples & reflection refraction)
// Plus:
//   - Rich domain-warped 3-layer volumetric fog & smoke (烟雨蒙蒙 / 烟云缭绕)
//   - Short, fragmented, breeze-fluttering misty drizzle droplets (毛毛零碎的雨 — never rigid straight lines)
//   - Concentric expanding ground puddle ripples (滴落地面碧波荡漾)
const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vUv;
uniform sampler2D uTex;
uniform sampler2D uMask;
uniform vec2 uResolution;
uniform float uTime;
uniform float uReduced;

const vec2 IMG_SIZE = vec2(1600.0, 900.0);
const float ASPECT = 1600.0 / 900.0;
const vec2 RIFT_CENTER = vec2(0.750, 0.378);

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += amp * noise(p);
    p = rot * p * 2.03 + vec2(17.1, 31.7);
    amp *= 0.5;
  }
  return v;
}

// Strict chroma gate for vivid purple/violet/cyan rift energy.
float riftEnergyGate(vec3 c) {
  float mx = max(c.r, max(c.g, c.b));
  float mn = min(c.r, min(c.g, c.b));
  float chroma = mx - mn;
  float blueViolet = c.b - c.g * 0.64;
  return smoothstep(0.08, 0.26, chroma) * smoothstep(0.07, 0.24, blueViolet);
}

// Softer gate for distant pale-purple / lavender black-hole edge wisps extending into the clouds.
float riftPaleGate(vec3 c) {
  float mx = max(c.r, max(c.g, c.b));
  float mn = min(c.r, min(c.g, c.b));
  float chroma = mx - mn;
  float blueViolet = c.b - c.g * 0.78;
  return smoothstep(0.035, 0.14, chroma) * smoothstep(0.025, 0.12, blueViolet) * smoothstep(0.14, 0.30, c.b);
}

// Short, fragmented, breeze-fluttering misty drizzle droplets (毛毛零碎的雨 — soft broken flecks, NOT rigid straight lines!).
float mistyDrizzleLayer(vec2 uv, float scaleX, float scaleY, float speed, float wind, float t, float seedOffset) {
  vec2 p = uv;
  // Gentle breeze curvature so droplets drift slightly instead of falling on ruler-straight rails.
  float breeze = sin(p.y * 5.2 + t * 0.85 + seedOffset) * 0.018 + p.y * wind;
  p.x += breeze;
  p.x *= scaleX;
  p.y *= scaleY;
  p.y -= t * speed;

  vec2 cell = floor(p);
  vec2 f = fract(p);

  float h = hash21(cell + seedOffset);
  if (h < 0.52) return 0.0;

  float h2 = hash21(cell + seedOffset + 37.1);
  float h3 = hash21(cell + seedOffset + 73.9);

  // Randomize position, short droplet length, and slight individual slant inside each cell.
  float xCenter = 0.20 + 0.60 * h2 + sin(f.y * 3.1415 + h * 12.0) * 0.04;
  float yCenter = 0.22 + 0.56 * h3;
  float halfLen = 0.09 + 0.16 * fract(h * 19.7); // short & fragmented!
  float width = 0.048 + 0.038 * fract(h2 * 13.3);

  float dx = abs(f.x - xCenter);
  float dy = (f.y - yCenter) / halfLen;

  // Soft misty teardrop / micro-streak profile with gentle feathered halo.
  float across = exp(-(dx * dx) / (width * width));
  float along = exp(-(dy * dy) * 2.2) * smoothstep(-1.3, 0.2, dy);
  float twinkle = 0.58 + 0.42 * sin(t * 3.0 + h * 50.0);
  return across * along * twinkle;
}

// Concentric multi-ring raindrop ripple field on the wet stone pavement (滴落地面碧波荡漾).
// Returns vec3(refractX, refractY, ringGlow).
vec3 puddleRippleField(vec2 uv, float t, float gridX, float gridY, float speed, float seedOffset) {
  vec2 gp = vec2(uv.x * gridX, uv.y * gridY);
  vec2 baseCell = floor(gp);
  vec2 refractAcc = vec2(0.0);
  float glowAcc = 0.0;

  // Check 3x3 neighborhood so expanding concentric ripples never clip at cell boundaries!
  for (int oy = -1; oy <= 1; oy++) {
    for (int ox = -1; ox <= 1; ox++) {
      vec2 cell = baseCell + vec2(float(ox), float(oy));
      float h = hash21(cell + seedOffset);
      if (h < 0.36) continue;

      vec2 jitter = vec2(0.2 + 0.6 * hash21(cell + seedOffset + 11.7), 0.2 + 0.6 * hash21(cell + seedOffset + 29.3));
      vec2 diff = (gp - (cell + jitter));
      // Perspective-foreshortened circular ripple on the flat ground plane.
      vec2 flatDiff = vec2(diff.x, diff.y * 2.15);
      float dist = length(flatDiff);

      float period = speed * (0.72 + 0.56 * fract(h * 17.3));
      float age = fract(t * period + h * 7.13);
      float maxR = 0.68 + 0.34 * fract(h * 23.1);
      float lifeFade = smoothstep(0.0, 0.12, age) * (1.0 - age) * (1.0 - age);

      // 2 concentric ripples expanding outward from the drop impact!
      float r1 = age * maxR;
      float r2 = max(0.0, (age - 0.18) * maxR);
      float w1 = exp(-pow((dist - r1) / 0.055, 2.0));
      float w2 = age > 0.18 ? exp(-pow((dist - r2) / 0.068, 2.0)) * 0.62 : 0.0;
      float wave = (w1 + w2) * lifeFade;

      vec2 radialDir = flatDiff / max(dist, 0.001);
      refractAcc += radialDir * wave;
      glowAcc += wave;
    }
  }
  return vec3(refractAcc, glowAcc);
}

vec2 polarToUv(float r, float theta) {
  vec2 d = vec2(cos(theta), sin(theta)) * r;
  return clamp(vec2(RIFT_CENTER.x + d.x / ASPECT, RIFT_CENTER.y + d.y), 0.001, 0.999);
}

void main() {
  float t = uReduced > 0.5 ? 0.0 : uTime;

  // Match CSS object-fit: cover; object-position: 57% center; identically.
  float coverScale = max(uResolution.x / IMG_SIZE.x, uResolution.y / IMG_SIZE.y);
  vec2 drawn = IMG_SIZE * coverScale;
  vec2 offset = (uResolution - drawn) * vec2(0.57, 0.50);
  vec2 uv = (vUv * uResolution - offset) / drawn;
  vec2 safeUv = clamp(uv, 0.001, 0.999);

  // Sample pixel-accurate region mask:
  //   mask.r = black-hole core, mask.g = open-sky rift & cloud tendrils, mask.b = wet pavement ripples
  vec3 mask = texture2D(uMask, safeUv).rgb;
  float coreMaskTex = mask.r;
  float skyRiftMaskTex = mask.g;
  float puddleMaskTex = mask.b;

  // 1. Live wet-pavement multi-ring ripples & reflection refraction (滴落地面碧波荡漾).
  vec2 puddleUv = safeUv;
  float rippleGlow = 0.0;
  if (puddleMaskTex > 0.005 && uReduced < 0.5) {
    vec3 ripA = puddleRippleField(safeUv, t, 12.0, 26.0, 0.34, 41.3);
    vec3 ripB = puddleRippleField(safeUv, t, 19.0, 42.0, 0.44, 89.7);
    vec2 ripDisp = (ripA.xy * 0.0065 + ripB.xy * 0.0042) * puddleMaskTex;
    // Gentle ambient water surface shimmer
    float sh1 = noise(vec2(safeUv.x * 26.0, safeUv.y * 58.0 - t * 1.1));
    float sh2 = noise(vec2(safeUv.x * 42.0 + t * 0.55, safeUv.y * 88.0 + t * 1.4));
    puddleUv.x += ripDisp.x + (sh1 - 0.5) * 0.0024 * puddleMaskTex;
    puddleUv.y += ripDisp.y * 0.55 + (sh2 - 0.5) * 0.0014 * puddleMaskTex;
    rippleGlow = clamp((ripA.z * 0.65 + ripB.z * 0.55) * puddleMaskTex, 0.0, 1.4);
  }

  vec3 baseCol = texture2D(uTex, clamp(puddleUv, 0.001, 0.999)).rgb;
  vec3 col = baseCol;

  // 2. Strict pixel-masked COUNTER-CLOCKWISE black hole + distant pale cloud-edge wisps (ZERO building/pole warp!).
  vec2 d = vec2((puddleUv.x - RIFT_CENTER.x) * ASPECT, puddleUv.y - RIFT_CENTER.y);
  float r = length(d);

  if (uReduced < 0.5 && (coreMaskTex > 0.002 || skyRiftMaskTex > 0.002)) {
    vec2 dir = d / max(r, 0.001);
    vec2 ccwTan = vec2(dir.y, -dir.x);
    vec2 inward = -dir;
    float theta = atan(d.y, d.x);

    // 2a. Inner black-hole core rotation strictly bounded by mask.r (zero overlap with poles, roofs, or stairs!).
    if (coreMaskTex > 0.002) {
      float omega = 0.40;
      float breathe = 1.0 + 0.015 * sin(t * 1.35 - r * 14.0);
      float rSample = clamp(r * breathe, 0.001, 0.092);
      float mildSpiral = 0.22 * (1.0 - smoothstep(0.0, 0.095, r));
      vec2 rotUv = polarToUv(rSample, theta + t * omega + mildSpiral);
      vec3 rotCol = texture2D(uTex, rotUv).rgb;
      col = mix(col, rotCol, coreMaskTex);
    }

    // 2b. Outer vivid purple flames AND distant pale-purple cloud-edge wisps strictly inside mask.g!
    if (skyRiftMaskTex > 0.002) {
      float energyGate = max(riftEnergyGate(baseCol), riftPaleGate(baseCol) * 0.92);
      float outerMask = skyRiftMaskTex * energyGate * (1.0 - coreMaskTex * 0.85);

      if (outerMask > 0.002) {
        float flowStrength = (0.14 + 0.11 * exp(-r * 3.6)) * smoothstep(0.03, 0.09, r);
        vec2 flow = ccwTan * flowStrength + inward * (flowStrength * 0.24);
        vec2 flowUv = vec2(flow.x / ASPECT, flow.y);

        float cycle = t * 0.34;
        float p0 = fract(cycle);
        float p1 = fract(cycle + 0.5);
        float blendW = abs(2.0 * p0 - 1.0);
        vec2 uv0 = clamp(puddleUv - flowUv * (p0 - 0.5), 0.001, 0.999);
        vec2 uv1 = clamp(puddleUv - flowUv * (p1 - 0.5), 0.001, 0.999);

        // Triple-guard: sampled pixels must ALSO lie inside mask.g so ZERO pole/roof pixels can ever bleed inward!
        float m0 = texture2D(uMask, uv0).g;
        float m1 = texture2D(uMask, uv1).g;
        vec3 s0 = texture2D(uTex, uv0).rgb;
        vec3 s1 = texture2D(uTex, uv1).rgb;
        vec3 flowCol = mix(s0, s1, blendW);
        float sampleMask = mix(m0, m1, blendW);
        float sampleGate = max(riftEnergyGate(flowCol), riftPaleGate(flowCol) * 0.9);

        float safeBlend = outerMask * sampleMask * smoothstep(0.05, 0.22, sampleGate);
        col = mix(col, flowCol, safeBlend);

        float ccwWave = 0.5 + 0.5 * sin(theta * 3.0 + t * 2.0 - r * 14.0);
        col += vec3(0.10, 0.06, 0.22) * outerMask * ccwWave;
      }

      // Soft swirling cloud-rift vapor strictly inside open sky mask.g!
      float cloudSpiral = fbm(vec2(theta * 1.5 + t * 0.24 + r * 2.8, r * 5.8 - t * 0.16));
      float cloudWisp = smoothstep(0.32, 0.78, cloudSpiral) * skyRiftMaskTex * (1.0 - coreMaskTex * 0.6);
      vec3 cloudTint = mix(vec3(0.18, 0.18, 0.34), vec3(0.50, 0.36, 0.88), exp(-r * 2.4));
      col += cloudTint * cloudWisp * 0.26;
    }

    // Subtle event-horizon breathing at the very center.
    float corePulse = (1.0 - smoothstep(0.014, 0.064, r)) * coreMaskTex;
    col *= 1.0 - corePulse * (0.14 + 0.08 * sin(t * 1.6));
  }

  // 3. Genuine poetic「烟雨蒙蒙 + 烟云缭绕」— 3 layers of domain-warped curling volumetric fog & smoke!
  float portalGlow = exp(-r * 2.5);

  // Domain-warped FBM produces organic curling smoke ribbons (not flat static noise!).
  vec2 warpA = vec2(
    fbm(vec2(safeUv.x * 2.4 - t * 0.045, safeUv.y * 2.0 + t * 0.012)),
    fbm(vec2(safeUv.x * 2.6 + 5.2 - t * 0.062, safeUv.y * 2.4 - t * 0.015))
  );
  float smokeRibbon = fbm(vec2(safeUv.x * 3.1 - t * 0.085, safeUv.y * 2.4) + warpA * 0.85);
  float smokeWisp = fbm(vec2(safeUv.x * 4.8 - t * 0.12 + 3.1, safeUv.y * 3.6 - t * 0.02) + warpA * 0.55);
  float curlingFog = smoothstep(0.28, 0.80, smokeRibbon * 0.60 + smokeWisp * 0.40);
  float fineVeil = smoothstep(0.22, 0.82, warpA.x * 0.55 + warpA.y * 0.45);

  // Layer A: Thick rolling mist hovering over the wet alley floor, bridge pier bases & lower stairs.
  float groundMistZone = smoothstep(0.46, 0.78, safeUv.y) * (1.0 - smoothstep(0.88, 1.0, safeUv.y));
  // Layer B: Mid-ground misty rain-veil (烟雨蒙蒙) drifting through the railway arches & alley depth.
  float midVeilZone = smoothstep(0.18, 0.48, safeUv.y) * (1.0 - smoothstep(0.68, 0.90, safeUv.y)) * smoothstep(0.12, 0.52, safeUv.x);
  // Layer C: Drifting night clouds & mist in the upper sky.
  float upperMistZone = (1.0 - smoothstep(0.14, 0.48, safeUv.y)) * smoothstep(0.22, 0.88, safeUv.x);

  vec3 groundMistCol = mix(vec3(0.42, 0.46, 0.62), vec3(0.68, 0.58, 0.96), portalGlow * 0.65);
  vec3 midVeilCol = mix(vec3(0.36, 0.42, 0.58), vec3(0.60, 0.54, 0.88), portalGlow * 0.72);
  vec3 upperMistCol = mix(vec3(0.30, 0.36, 0.52), vec3(0.56, 0.46, 0.90), portalGlow * 0.80);

  float fogScale = uReduced > 0.5 ? 0.45 : 1.0;
  col = mix(col, groundMistCol, curlingFog * groundMistZone * 0.46 * fogScale);
  col = mix(col, midVeilCol, fineVeil * midVeilZone * 0.24 * fogScale);
  col += midVeilCol * curlingFog * midVeilZone * 0.16 * fogScale;
  col += upperMistCol * curlingFog * upperMistZone * 0.22 * fogScale;

  // 4. Fragmented, breeze-fluttering misty drizzle (毛毛零碎的雨 — delicate short droplets, zero rigid ruler lines!).
  float dFar = mistyDrizzleLayer(safeUv, 52.0, 28.0, 0.52, 0.08, t, 3.1);
  float dMid = mistyDrizzleLayer(safeUv, 34.0, 21.0, 0.72, 0.11, t, 11.7);
  float dNear = mistyDrizzleLayer(safeUv, 22.0, 15.0, 0.92, 0.13, t, 23.4);

  float sceneLight = dot(col, vec3(0.299, 0.587, 0.114));
  float rainLighting = 0.68 + 0.90 * portalGlow + 0.62 * smoothstep(0.05, 0.42, sceneLight);
  float rightReveal = 0.68 + 0.32 * smoothstep(0.14, 0.54, safeUv.x);

  float drizzleSum = (dFar * 0.24 + dMid * 0.32 + dNear * 0.26) * rainLighting * rightReveal;
  vec3 drizzleCol = mix(vec3(0.76, 0.88, 1.0), vec3(0.90, 0.82, 1.0), portalGlow * 0.55);
  col += drizzleCol * drizzleSum * (uReduced > 0.5 ? 0.38 : 1.0);

  // 5. Luminous pale-cyan / lavender concentric ripple sheen on the wet cobblestones (碧波荡漾).
  if (rippleGlow > 0.005) {
    vec3 rippleCol = mix(vec3(0.56, 0.86, 0.98), vec3(0.84, 0.72, 1.0), portalGlow * 0.55 + smoothstep(0.56, 0.78, safeUv.x) * 0.35);
    col += rippleCol * rippleGlow * 0.34;
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

export interface HomeBackdropRenderer {
  render: (cssW: number, cssH: number, dpr: number, timeSec: number, reducedMotion: boolean) => void;
  setImage: (img: HTMLImageElement) => boolean;
  setMaskImage?: (img: HTMLImageElement) => boolean;
  dispose: () => void;
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (shader === null) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) !== true) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Initializes the GPU WebGL shader renderer that animates night-rift.webp pixels directly
 * with a pixel-accurate mask (uMask) so surrounding poles/houses stay 100% rigid while
 * black hole + cloud wisps swirl CCW, domain-warped mist curls through the alley,
 * fragmented drizzle falls softly, and concentric ripples shimmer across wet cobblestones.
 */
export function createHomeBackdropWebGL(canvas: HTMLCanvasElement): HomeBackdropRenderer | null {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
  if (gl === null) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (vs === null || fs === null) {
    if (vs !== null) gl.deleteShader(vs);
    if (fs !== null) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
    gl.deleteProgram(program);
    return null;
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const maskTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, maskTexture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  // Safe 1x1 black placeholder until night-rift-mask.webp finishes decoding.
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));

  const posLoc = gl.getAttribLocation(program, 'aPos');
  const resLoc = gl.getUniformLocation(program, 'uResolution');
  const timeLoc = gl.getUniformLocation(program, 'uTime');
  const redLoc = gl.getUniformLocation(program, 'uReduced');
  const texLoc = gl.getUniformLocation(program, 'uTex');
  const maskLoc = gl.getUniformLocation(program, 'uMask');

  let hasTexture = false;

  return {
    setImage(img: HTMLImageElement): boolean {
      try {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        if (gl.getError() !== gl.NO_ERROR) return false;
        hasTexture = true;
        return true;
      } catch {
        return false;
      }
    },
    setMaskImage(img: HTMLImageElement): boolean {
      try {
        gl.bindTexture(gl.TEXTURE_2D, maskTexture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        return gl.getError() === gl.NO_ERROR;
      } catch {
        return false;
      }
    },
    render(cssW: number, cssH: number, dpr: number, timeSec: number, reducedMotion: boolean) {
      if (!hasTexture) return;
      const pw = Math.max(1, Math.round(cssW * dpr));
      const ph = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      gl.viewport(0, 0, pw, ph);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(texLoc, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, maskTexture);
      gl.uniform1i(maskLoc, 1);

      gl.uniform2f(resLoc, cssW, cssH);
      gl.uniform1f(timeLoc, timeSec);
      gl.uniform1f(redLoc, reducedMotion ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteTexture(maskTexture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/**
 * Rich Canvas 2D fallback renderer used whenever a mobile WebView disables WebGL
 * or blocks cross-origin WebGL texture uploads: renders the CCW black hole swirl,
 * drifting curling mist clouds, fragmented misty drizzle, and concentric puddle ripples.
 */
export function createHomeBackdropFallback2D(canvas: HTMLCanvasElement): HomeBackdropRenderer | null {
  const ctx = canvas.getContext('2d');
  if (ctx === null) return null;
  let source: HTMLImageElement | null = null;
  return {
    setImage(img: HTMLImageElement): boolean {
      source = img;
      return true;
    },
    render(cssW: number, cssH: number, dpr: number, timeSec: number, reducedMotion: boolean) {
      if (source === null || source.naturalWidth <= 0) return;
      const pw = Math.max(1, Math.round(cssW * dpr));
      const ph = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const scale = Math.max(cssW / source.naturalWidth, cssH / source.naturalHeight);
      const dw = source.naturalWidth * scale;
      const dh = source.naturalHeight * scale;
      const ox = (cssW - dw) * 0.57;
      const oy = (cssH - dh) * 0.5;
      ctx.drawImage(source, ox, oy, dw, dh);
      if (!reducedMotion) {
        // 1. Counter-clockwise rotating black-hole core tightly bounded to the inner rift.
        const cx = ox + dw * 0.75;
        const cy = oy + dh * 0.378;
        const r = dh * 0.088;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.translate(cx, cy);
        ctx.rotate(-timeSec * 0.42);
        ctx.translate(-cx, -cy);
        ctx.globalAlpha = 0.9;
        ctx.drawImage(source, ox, oy, dw, dh);
        ctx.restore();

        // 2. Drifting volumetric curling mist clouds (烟雨蒙蒙).
        ctx.save();
        for (let i = 0; i < 6; i++) {
          const drift = ((timeSec * (0.045 + (i % 3) * 0.015) + i * 0.19) % 1.35) - 0.18;
          const mx = cssW * (1 - drift);
          const my = cssH * (0.56 + (i % 3) * 0.13) + Math.sin(timeSec * 0.6 + i * 2.1) * 14;
          const rx = cssW * (0.16 + (i % 2) * 0.07);
          const ry = cssH * (0.075 + (i % 3) * 0.025);
          const g = ctx.createRadialGradient(mx, my, rx * 0.1, mx, my, rx);
          g.addColorStop(0, i % 2 === 0 ? 'rgba(156, 140, 224, 0.22)' : 'rgba(124, 146, 198, 0.20)');
          g.addColorStop(1, 'rgba(124, 146, 198, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 3. Fragmented misty drizzle droplets fluttering in a gentle breeze (毛毛零碎细雨).
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 0; i < 42; i++) {
          const seed = i * 37.3 + 11.7;
          const h1 = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
          const h2 = Math.abs(Math.sin(seed * 78.233) * 43758.5453) % 1;
          const fall = (timeSec * (0.48 + h1 * 0.36) + h2) % 1;
          const rx = ((h1 * 1.15 - fall * 0.12 + Math.sin(fall * 5 + i) * 0.012 + 1) % 1) * cssW;
          const ry = fall * cssH;
          const len = 7 + h2 * 10;
          ctx.strokeStyle = i % 3 === 0 ? 'rgba(218, 206, 255, 0.34)' : 'rgba(196, 226, 255, 0.30)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 2.2, ry + len);
          ctx.stroke();
        }
        ctx.restore();

        // 4. Concentric ground puddle ripples on the wet cobblestone street (滴落地面碧波荡漾).
        ctx.save();
        for (let i = 0; i < 10; i++) {
          const seed = i * 53.1 + 7.3;
          const h1 = Math.abs(Math.sin(seed * 19.19) * 43758.5453) % 1;
          const h2 = Math.abs(Math.sin(seed * 41.71) * 43758.5453) % 1;
          const age = (timeSec * (0.36 + h1 * 0.24) + h2) % 1;
          const px = cssW * (0.14 + h1 * 0.76);
          const py = cssH * (0.76 + h2 * 0.2);
          const alpha = Math.sin(age * Math.PI) * (1 - age) * 0.44;
          const rx = 6 + age * 28;
          const ry = rx * 0.36;
          ctx.strokeStyle = i % 2 === 0 ? `rgba(148, 222, 252, ${String(alpha)})` : `rgba(210, 184, 255, ${String(alpha)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    },
    dispose() {
      source = null;
    },
  };
}
