const VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Unified full-frame GPU shader animating night-rift.webp pixels directly:
// 1) True continuous COUNTER-CLOCKWISE polar rotation of the black-hole core + outer CCW flow-map advection
// 2) Rolling volumetric FBM smoke / mist clouds lit by the purple portal
// 3) Soft misty backlit rain (朦胧细雨) + shimmering wet-street purple puddle ripples
const FRAGMENT_SHADER = `
precision highp float;

varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uResolution;
uniform float uTime;
uniform float uReduced;

const vec2 IMG_SIZE = vec2(1600.0, 900.0);
const float ASPECT = 1600.0 / 900.0;
const vec2 RIFT_CENTER = vec2(0.748, 0.386);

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
  for (int i = 0; i < 4; i++) {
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
  return smoothstep(0.09, 0.28, chroma) * smoothstep(0.08, 0.25, blueViolet);
}

// Softer gate for distant pale-purple / lavender black-hole edge wisps extending into the clouds.
float riftPaleGate(vec3 c) {
  float mx = max(c.r, max(c.g, c.b));
  float mn = min(c.r, min(c.g, c.b));
  float chroma = mx - mn;
  float blueViolet = c.b - c.g * 0.78;
  return smoothstep(0.04, 0.16, chroma) * smoothstep(0.03, 0.14, blueViolet) * smoothstep(0.16, 0.34, c.b);
}

// Soft misty backlit drizzle (毛毛细雨 — gentle, clearly visible, feathered, never harsh thick stripes).
float rainLayer(vec2 uv, float scaleX, float scaleY, float speed, float tilt, float t, float seedOffset) {
  vec2 p = uv;
  p.x += p.y * tilt;
  p.x *= scaleX;
  p.y *= scaleY;
  p.y -= t * speed;

  vec2 cell = floor(p);
  vec2 f = fract(p);

  float h = hash21(cell + seedOffset);
  if (h < 0.42) return 0.0;

  float xPos = 0.16 + 0.68 * hash21(cell + seedOffset + 19.3);
  float dx = abs(f.x - xPos);
  float width = 0.044 + 0.032 * fract(h * 17.3);
  float across = exp(-(dx * dx) / (width * width));

  // Soft tapered drizzle streak fading smoothly at both ends.
  float along = smoothstep(0.08, 0.65, f.y) * (1.0 - smoothstep(0.82, 0.98, f.y));
  float shimmer = 0.68 + 0.32 * sin(t * 2.4 + h * 42.0);
  return across * along * shimmer;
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

  // 1. Live wet-pavement puddle shimmer & rain ripples refracting the purple reflections.
  float puddleZone = smoothstep(0.70, 0.78, safeUv.y) * smoothstep(0.18, 0.42, safeUv.x);
  vec2 puddleUv = safeUv;
  if (puddleZone > 0.001 && uReduced < 0.5) {
    float n1 = noise(vec2(safeUv.x * 24.0, safeUv.y * 54.0 - t * 1.3));
    float n2 = noise(vec2(safeUv.x * 40.0 + t * 0.65, safeUv.y * 86.0 + t * 1.7));
    float ripWave = sin((n1 * 6.2831) + t * 2.9) * 0.5 + sin((n2 * 6.2831) - t * 2.2) * 0.5;
    puddleUv.x += ripWave * 0.0028 * puddleZone;
    puddleUv.y += (n2 - 0.5) * 0.0016 * puddleZone;
  }

  vec3 baseCol = texture2D(uTex, puddleUv).rgb;
  vec3 col = baseCol;

  // 2. Strict zero-architecture-warp COUNTER-CLOCKWISE animation of black hole core + distant pale cloud-edge wisps!
  vec2 d = vec2((puddleUv.x - RIFT_CENTER.x) * ASPECT, puddleUv.y - RIFT_CENTER.y);
  float r = length(d);

  // Strict architecture exclusion planes: protects viaduct, steel gantry, right tiled roofs, shrine eaves & stairs 100%!
  float aboveStairs = 1.0 - smoothstep(0.452, 0.485, puddleUv.y);
  float noLowerRightRoof = 1.0 - smoothstep(0.405, 0.440, puddleUv.y + (puddleUv.x - 0.768) * 0.62);
  float leftOfRightHouses = 1.0 - smoothstep(0.812, 0.848, puddleUv.x) * smoothstep(0.18, 0.26, puddleUv.y);
  float rightOfViaduct = smoothstep(0.620, 0.675, puddleUv.x + (0.37 - puddleUv.y) * 0.38);
  float coreArchSafe = aboveStairs * noLowerRightRoof * leftOfRightHouses * rightOfViaduct;

  if (uReduced < 0.5 && r < 0.60) {
    vec2 dir = d / max(r, 0.001);
    vec2 ccwTan = vec2(dir.y, -dir.x);
    vec2 inward = -dir;
    float theta = atan(d.y, d.x);

    // 2a. Inner black-hole abyss (tightly bounded r <= 0.094, completely clear of the lower-right shrine roof!).
    float coreEdge = 0.088 + 0.007 * sin(theta * 3.0 + t * 0.85) + 0.005 * cos(theta * 2.0 - t * 0.55);
    float innerMask = (1.0 - smoothstep(coreEdge - 0.026, coreEdge + 0.012, r)) * coreArchSafe;
    if (innerMask > 0.001) {
      float omega = 0.42;
      float breathe = 1.0 + 0.015 * sin(t * 1.35 - r * 14.0);
      float rSample = clamp(r * breathe, 0.001, 0.098);
      float mildSpiral = 0.22 * (1.0 - smoothstep(0.0, 0.098, r));
      vec3 rotCol = texture2D(uTex, polarToUv(rSample, theta + t * omega + mildSpiral)).rgb;
      col = mix(col, rotCol, innerMask);
    }

    // 2b. Outer vivid flames + distant pale-purple black-hole edge wisps reaching far into the storm clouds (r up to 0.58)!
    float vividGate = riftEnergyGate(baseCol);
    // Open upper sky mask (strictly clear of viaduct, gantry, and right-hand houses/windows)
    float openUpperSky = (1.0 - smoothstep(0.24, 0.34, puddleUv.y))
      * smoothstep(0.54, 0.62, puddleUv.x + (0.28 - puddleUv.y) * 0.42)
      * (1.0 - smoothstep(0.835, 0.875, puddleUv.x) * smoothstep(0.10, 0.18, puddleUv.y));
    float paleGate = riftPaleGate(baseCol) * openUpperSky;

    float nearRiftMask = vividGate * (1.0 - smoothstep(0.22, 0.38, r)) * coreArchSafe;
    float farRiftMask = max(vividGate * openUpperSky, paleGate) * (1.0 - smoothstep(0.32, 0.58, r));
    float outerEnergyMask = clamp(max(nearRiftMask, farRiftMask) * (1.0 - innerMask * 0.85), 0.0, 1.0);

    if (outerEnergyMask > 0.002) {
      // Smooth counter-clockwise swirl + gentle inward pull across both near ring and distant pale cloud edges!
      float flowStrength = (0.14 + 0.11 * exp(-r * 3.8)) * smoothstep(0.04, 0.10, r);
      vec2 flow = ccwTan * flowStrength + inward * (flowStrength * 0.24);
      vec2 flowUv = vec2(flow.x / ASPECT, flow.y);

      float cycle = t * 0.34;
      float p0 = fract(cycle);
      float p1 = fract(cycle + 0.5);
      float blendW = abs(2.0 * p0 - 1.0);
      vec3 s0 = texture2D(uTex, clamp(puddleUv - flowUv * (p0 - 0.5), 0.001, 0.999)).rgb;
      vec3 s1 = texture2D(uTex, clamp(puddleUv - flowUv * (p1 - 0.5), 0.001, 0.999)).rgb;
      vec3 flowCol = mix(s0, s1, blendW);

      // Dual-guard: only blend where sampled pixels are also rift/pale-cloud energy (zero building bleed!).
      float sampleGate = max(riftEnergyGate(flowCol), riftPaleGate(flowCol) * openUpperSky);
      float safeBlend = outerEnergyMask * smoothstep(0.05, 0.24, sampleGate);
      col = mix(col, flowCol, safeBlend);

      // Counter-clockwise traveling violet/pale-blue luminous wave out to the distant rift edge!
      float ccwWave = 0.5 + 0.5 * sin(theta * 3.0 + t * 2.0 - r * 14.0);
      col += vec3(0.10, 0.06, 0.22) * outerEnergyMask * ccwWave;
    }

    // 2c. Swirling storm-cloud vortex haze in the open sky above & around the black hole.
    if (openUpperSky > 0.002) {
      float cloudSpiral = fbm(vec2(theta * 1.6 + t * 0.26 + r * 3.0, r * 6.2 - t * 0.18));
      float cloudSwirlMask = smoothstep(0.32, 0.76, cloudSpiral) * openUpperSky;
      vec3 cloudRiftTint = mix(vec3(0.18, 0.16, 0.34), vec3(0.52, 0.34, 0.90), exp(-r * 2.6));
      col += cloudRiftTint * cloudSwirlMask * 0.30;
    }

    // Gentle deep event-horizon breathing right at the abyssal center.
    float corePulse = (1.0 - smoothstep(0.015, 0.068, r)) * coreArchSafe;
    col *= 1.0 - corePulse * (0.14 + 0.08 * sin(t * 1.6));
  }

  // 3. Clearly visible curling volumetric smoke & misty haze (烟云缭绕) drifting across the wet alley, bridge arches & sky!
  float lowSmokeZone = smoothstep(0.42, 0.80, safeUv.y) * (1.0 - smoothstep(0.88, 1.0, safeUv.y));
  float midSmokeZone = smoothstep(0.28, 0.56, safeUv.y) * (1.0 - smoothstep(0.64, 0.86, safeUv.y)) * smoothstep(0.22, 0.68, safeUv.x);
  float skySmokeZone = (1.0 - smoothstep(0.18, 0.52, safeUv.y)) * smoothstep(0.28, 0.84, safeUv.x);

  float mistA = fbm(vec2(safeUv.x * 2.8 - t * 0.068, safeUv.y * 2.2 + sin(safeUv.x * 3.0 + t * 0.35) * 0.18));
  float mistB = fbm(vec2(safeUv.x * 4.6 - t * 0.105 + 4.3, safeUv.y * 3.4 - t * 0.025));
  float mistShape = smoothstep(0.28, 0.78, mistA * 0.56 + mistB * 0.44);
  float curlWisp = smoothstep(0.42, 0.84, fbm(vec2(safeUv.x * 3.6 - t * 0.09, safeUv.y * 2.8 + mistA * 0.65)));

  float portalGlow = exp(-r * 2.6);
  vec3 alleyMistColor = mix(vec3(0.32, 0.30, 0.48), vec3(0.66, 0.54, 0.96), portalGlow * 0.72);
  vec3 skyMistColor = mix(vec3(0.24, 0.26, 0.44), vec3(0.56, 0.44, 0.92), portalGlow * 0.80);

  float mistDensity = uReduced > 0.5 ? 0.18 : 0.42;
  col = mix(col, alleyMistColor, mistShape * lowSmokeZone * mistDensity);
  col += alleyMistColor * curlWisp * midSmokeZone * (uReduced > 0.5 ? 0.08 : 0.20);
  col += skyMistColor * mistShape * skySmokeZone * (uReduced > 0.5 ? 0.10 : 0.24);

  // 4. Clearly visible soft misty backlit drizzle (毛毛细雨 — gentle, layered, poetic).
  float rFar = rainLayer(safeUv, 82.0, 7.6, 0.40, 0.13, t, 1.7);
  float rMid = rainLayer(safeUv, 56.0, 5.8, 0.54, 0.15, t, 7.3);
  float rNear = rainLayer(safeUv, 38.0, 4.4, 0.68, 0.16, t, 14.9);

  float sceneLight = dot(col, vec3(0.299, 0.587, 0.114));
  float rainLighting = 0.62 + 0.88 * portalGlow + 0.65 * smoothstep(0.05, 0.45, sceneLight);
  float rightReveal = 0.64 + 0.36 * smoothstep(0.18, 0.58, safeUv.x);

  float rainSum = (rFar * 0.18 + rMid * 0.25 + rNear * 0.20) * rainLighting * rightReveal;
  vec3 rainColor = mix(vec3(0.78, 0.86, 1.0), vec3(0.90, 0.80, 1.0), portalGlow * 0.62);
  col += rainColor * rainSum * (uReduced > 0.5 ? 0.45 : 1.0);

  // Expanding soft raindrop rings glimmering on the purple wet pavement puddles.
  if (puddleZone > 0.01 && uReduced < 0.5) {
    vec2 rp = vec2(safeUv.x * 16.0, safeUv.y * 44.0);
    vec2 rCell = floor(rp);
    vec2 rf = fract(rp) - 0.5;
    float rh = hash21(rCell + 51.2);
    if (rh > 0.60) {
      float age = fract(t * (0.28 + 0.16 * fract(rh * 13.7)) + rh);
      float ringDist = abs(length(rf * vec2(1.0, 2.2)) - age * 0.44);
      float ring = smoothstep(0.052, 0.0, ringDist) * (1.0 - age) * (1.0 - age);
      col += rainColor * ring * 0.32 * puddleZone;
    }
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

export interface HomeBackdropRenderer {
  render: (cssW: number, cssH: number, dpr: number, timeSec: number, reducedMotion: boolean) => void;
  setImage: (img: HTMLImageElement) => void;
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
 * (continuous counter-clockwise black-hole rotation, volumetric FBM smoke, soft misty rain, puddle ripples).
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

  const posLoc = gl.getAttribLocation(program, 'aPos');
  const resLoc = gl.getUniformLocation(program, 'uResolution');
  const timeLoc = gl.getUniformLocation(program, 'uTime');
  const redLoc = gl.getUniformLocation(program, 'uReduced');
  const texLoc = gl.getUniformLocation(program, 'uTex');

  let hasTexture = false;

  return {
    setImage(img: HTMLImageElement) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      hasTexture = true;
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
      gl.uniform2f(resLoc, cssW, cssH);
      gl.uniform1f(timeLoc, timeSec);
      gl.uniform1f(redLoc, reducedMotion ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/**
 * Fallback Canvas 2D renderer used only if a device/WebView disables WebGL:
 * rotates a feathered circular crop of night-rift.webp itself counter-clockwise with soft misty rain & smoke.
 */
export function createHomeBackdropFallback2D(canvas: HTMLCanvasElement): HomeBackdropRenderer | null {
  const ctx = canvas.getContext('2d');
  if (ctx === null) return null;
  let source: HTMLImageElement | null = null;
  return {
    setImage(img: HTMLImageElement) {
      source = img;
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
        const cx = ox + dw * 0.748;
        const cy = oy + dh * 0.386;
        const r = dh * 0.102;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.translate(cx, cy);
        ctx.rotate(-timeSec * 0.42);
        ctx.translate(-cx, -cy);
        ctx.globalAlpha = 0.88;
        ctx.drawImage(source, ox, oy, dw, dh);
        ctx.restore();
      }
      ctx.restore();
    },
    dispose() {
      source = null;
    },
  };
}
