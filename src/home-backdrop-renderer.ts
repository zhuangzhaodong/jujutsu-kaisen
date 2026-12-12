const VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Unified full-frame GPU shader sampling night-rift.webp directly:
// 1) Seamless dual-phase COUNTER-CLOCKWISE pixel flow-map advection of the black hole vortex
// 2) Organic drifting FBM smoke/mist clouds scattering the purple portal glow
// 3) Soft backlit multi-depth misty rain + live wet-street purple puddle refraction ripples
const FRAGMENT_SHADER = `
precision highp float;

varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uResolution;
uniform float uTime;
uniform float uReduced;

const vec2 IMG_SIZE = vec2(1600.0, 900.0);
const float ASPECT = 1600.0 / 900.0;
const vec2 RIFT_CENTER = vec2(0.756, 0.402);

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

// Soft misty backlit rain layer (no hard razor lines — silky atmospheric veil).
float rainLayer(vec2 uv, float scaleX, float scaleY, float speed, float tilt, float t, float seedOffset) {
  vec2 p = uv;
  p.x += p.y * tilt;
  p.x *= scaleX;
  p.y *= scaleY;
  p.y -= t * speed;

  vec2 cell = floor(p);
  vec2 f = fract(p);

  float h = hash21(cell + seedOffset);
  if (h < 0.52) return 0.0;

  float xPos = 0.18 + 0.64 * hash21(cell + seedOffset + 19.3);
  float dx = abs(f.x - xPos);
  float width = 0.055 + 0.045 * fract(h * 17.3);
  float across = exp(-(dx * dx) / (width * width));

  // Tapered soft rain streak: dim tail at top, slightly brighter soft head at bottom.
  float along = smoothstep(0.06, 0.72, f.y) * (1.0 - smoothstep(0.86, 0.99, f.y));
  float shimmer = 0.68 + 0.32 * sin(t * 2.8 + h * 42.0);
  return across * along * shimmer;
}

void main() {
  float t = uReduced > 0.5 ? 0.0 : uTime;

  // Match CSS object-fit: cover; object-position: 57% center; identically.
  float coverScale = max(uResolution.x / IMG_SIZE.x, uResolution.y / IMG_SIZE.y);
  vec2 drawn = IMG_SIZE * coverScale;
  vec2 offset = (uResolution - drawn) * vec2(0.57, 0.50);
  vec2 uv = (vUv * uResolution - offset) / drawn;
  vec2 safeUv = clamp(uv, 0.001, 0.999);

  // 1. Live wet-pavement puddle shimmer & tiny rain ripples refracting the road reflections.
  float puddleZone = smoothstep(0.70, 0.78, safeUv.y) * smoothstep(0.20, 0.42, safeUv.x);
  vec2 puddleUv = safeUv;
  if (puddleZone > 0.001 && uReduced < 0.5) {
    float n1 = noise(vec2(safeUv.x * 26.0, safeUv.y * 58.0 - t * 1.4));
    float n2 = noise(vec2(safeUv.x * 42.0 + t * 0.7, safeUv.y * 92.0 + t * 1.9));
    float ripWave = sin((n1 * 6.2831) + t * 3.1) * 0.5 + sin((n2 * 6.2831) - t * 2.4) * 0.5;
    puddleUv.x += ripWave * 0.0022 * puddleZone;
    puddleUv.y += (n2 - 0.5) * 0.0014 * puddleZone;
  }

  // 2. Direct seamless COUNTER-CLOCKWISE pixel advection of the black hole vortex in night-rift.webp.
  vec2 d = vec2((puddleUv.x - RIFT_CENTER.x) * ASPECT, puddleUv.y - RIFT_CENTER.y);
  float r = length(d);
  float outerVortex = 1.0 - smoothstep(0.145, 0.305, r);

  // Keep solid stone stairs, foreground eaves, and railway bridge piers strictly unwarped.
  float stairMask = 1.0 - smoothstep(0.50, 0.56, puddleUv.y) * smoothstep(0.69, 0.77, puddleUv.x);
  float roofMask = 1.0 - smoothstep(0.44, 0.52, puddleUv.y) * smoothstep(0.80, 0.87, puddleUv.x);
  float bridgeMask = smoothstep(0.585, 0.655, puddleUv.x + (0.42 - puddleUv.y) * 0.42);
  float vortexMask = outerVortex * stairMask * roofMask * bridgeMask;

  vec3 col;
  if (vortexMask > 0.001 && uReduced < 0.5) {
    // In top-down UV (+x right, +y down), counter-clockwise tangent is (+d.y, -d.x).
    vec2 dir = d / max(r, 0.001);
    vec2 ccwTan = vec2(dir.y, -dir.x);
    vec2 inward = -dir;

    // Smooth angular velocity peaking along the luminous violet swirl ring & tapering at outer haze.
    float swirlSpeed = vortexMask * (0.48 + 0.82 * exp(-r * 6.2)) * smoothstep(0.015, 0.068, r);
    vec2 flow = (ccwTan * 0.165 + inward * 0.032) * swirlSpeed;
    vec2 flowUv = vec2(flow.x / ASPECT, flow.y);

    // Dual-phase half-cycle flowmap crossfade (Wallpaper Engine advection — zero seam, real image pixels!).
    float cycle = t * 0.32;
    float p0 = fract(cycle);
    float p1 = fract(cycle + 0.5);
    float w = abs(2.0 * p0 - 1.0);

    vec2 uv0 = clamp(puddleUv - flowUv * (p0 - 0.5), 0.001, 0.999);
    vec2 uv1 = clamp(puddleUv - flowUv * (p1 - 0.5), 0.001, 0.999);
    vec3 c0 = texture2D(uTex, uv0).rgb;
    vec3 c1 = texture2D(uTex, uv1).rgb;
    col = mix(c0, c1, w);

    // Subtle counter-clockwise luminous wave pulsing inside the actual purple-blue rift energy!
    float angle = atan(d.y, d.x);
    float ccwWave = 0.5 + 0.5 * sin(angle * 3.0 + t * 2.2 - r * 24.0);
    float violetEnergy = smoothstep(0.16, 0.62, col.b * 0.72 + col.r * 0.38 - col.g * 0.25);
    col += vec3(0.09, 0.05, 0.20) * violetEnergy * vortexMask * ccwWave * 0.85;

    // Gentle abyssal breathing depth at the event horizon center.
    float corePulse = (1.0 - smoothstep(0.02, 0.095, r)) * vortexMask;
    col *= 1.0 - corePulse * (0.12 + 0.08 * sin(t * 1.7));
  } else {
    col = texture2D(uTex, puddleUv).rgb;
  }

  // 3. Integrated drifting FBM volumetric mist / smoke clouds (烟云气息).
  float lowSmokeZone = smoothstep(0.46, 0.88, safeUv.y) * (1.0 - smoothstep(0.88, 1.0, safeUv.y));
  float skySmokeZone = (1.0 - smoothstep(0.18, 0.56, safeUv.y)) * smoothstep(0.32, 0.78, safeUv.x);

  float mistA = fbm(vec2(safeUv.x * 3.1 - t * 0.042, safeUv.y * 2.4 + t * 0.012));
  float mistB = fbm(vec2(safeUv.x * 5.2 - t * 0.068 + 4.3, safeUv.y * 3.6 - t * 0.016));
  float mistShape = smoothstep(0.34, 0.84, mistA * 0.62 + mistB * 0.38);

  float portalGlow = exp(-r * 3.2);
  vec3 alleyMistColor = mix(vec3(0.24, 0.22, 0.38), vec3(0.56, 0.44, 0.88), portalGlow * 0.72);
  vec3 skyMistColor = mix(vec3(0.18, 0.20, 0.34), vec3(0.46, 0.36, 0.82), portalGlow * 0.85);

  float mistDensity = uReduced > 0.5 ? 0.14 : 0.23;
  col = mix(col, alleyMistColor, mistShape * lowSmokeZone * mistDensity);
  col += skyMistColor * mistShape * skySmokeZone * (uReduced > 0.5 ? 0.10 : 0.18);

  // 4. Cinematic soft misty backlit rain (柔和朦胧的雨, lit naturally by portal & window glow).
  float rFar = rainLayer(safeUv, 52.0, 7.5, 0.34, 0.13, t, 1.7);
  float rMid = rainLayer(safeUv, 32.0, 5.2, 0.48, 0.15, t, 7.3);
  float rNear = rainLayer(safeUv, 19.0, 3.6, 0.62, 0.16, t, 14.9);

  float sceneLight = dot(col, vec3(0.299, 0.587, 0.114));
  float rainLighting = 0.42 + 0.85 * portalGlow + 0.65 * smoothstep(0.08, 0.52, sceneLight);
  // Keep left UI text area calmer & subtler so typography remains razor-legible.
  float rightReveal = 0.52 + 0.48 * smoothstep(0.22, 0.62, safeUv.x);

  float rainSum = (rFar * 0.11 + rMid * 0.16 + rNear * 0.12) * rainLighting * rightReveal;
  vec3 rainColor = mix(vec3(0.72, 0.80, 0.96), vec3(0.84, 0.74, 1.0), portalGlow * 0.65);
  col += rainColor * rainSum * (uReduced > 0.5 ? 0.45 : 1.0);

  // Subtle wet puddle ring glints along the lower rain-soaked street.
  if (puddleZone > 0.01 && uReduced < 0.5) {
    vec2 rp = vec2(safeUv.x * 16.0, safeUv.y * 44.0);
    vec2 rCell = floor(rp);
    vec2 rf = fract(rp) - 0.5;
    float rh = hash21(rCell + 51.2);
    if (rh > 0.68) {
      float age = fract(t * (0.28 + 0.18 * fract(rh * 13.7)) + rh);
      float ringDist = abs(length(rf * vec2(1.0, 2.2)) - age * 0.44);
      float ring = smoothstep(0.045, 0.0, ringDist) * (1.0 - age) * (1.0 - age);
      col += rainColor * ring * 0.22 * puddleZone;
    }
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

export interface HomeBackdropWebGL {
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
 * Initializes a lightweight WebGL renderer that animates night-rift.webp pixels directly
 * (counter-clockwise flowmap vortex, volumetric FBM smoke, soft backlit misty rain, wet-puddle ripples).
 */
export function createHomeBackdropWebGL(canvas: HTMLCanvasElement): HomeBackdropWebGL | null {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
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
    },
  };
}
