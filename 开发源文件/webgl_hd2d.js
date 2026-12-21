'use strict';
// Lightweight zero-dependency WebGL2 HD-2D Post & Lighting Compositor.
// Upgrades our crisp pixel-art layers with:
//   1) GPU Sobel relief normal-mapping illuminated dynamically by the traveler's lantern,
//      watchtower rooftop bonfire, five-star celestial radiance, and 2D silk brocade sheen;
//   2) Real-time GPU lake wave UV refraction, dynamic ripple-ring reflection distortion & Fresnel depth;
//   3) Occluded volumetric Kunlun mountain-pass dawn shafts (god-rays);
//   4) Bayer-4x4 ordered-dithered selective pixel bloom (zero muddy Gaussian blur!) & audio reactivity.
// Gracefully returns null if WebGL2 is unavailable so Canvas 2D fallback runs seamlessly.
function createHD2DRenderer(glCanvas) {
  let gl = null;
  try {
    gl = glCanvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
  } catch {
    return null;
  }
  if (!gl) return null;

  const VS = `#version 300 es
  precision highp float;
  const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
  out vec2 v_uv;
  void main() {
    vec2 p = POS[gl_VertexID];
    v_uv = p * 0.5 + 0.5;
    gl_Position = vec4(p, 0.0, 1.0);
  }`;

  const FS = `#version 300 es
  precision highp float;
  in vec2 v_uv;
  out vec4 outColor;

  uniform sampler2D u_scene;
  uniform sampler2D u_waterMask;
  uniform vec2 u_res;          // logical pixel resolution (e.g. 960 x 540 or W x H)
  uniform float u_time;
  uniform float u_audioEnergy; // 0..1 live Web Audio RMS
  uniform float u_litRatio;    // 0..1 fraction of 5 stars lit
  uniform float u_finale;      // 0..1 all-5-stars climax ramp

  // Intro 2D brocade state for real-time 3D silk normal sheen & cylindrical roller edge shading
  uniform float u_brocadeMix;  // 1 in 2D showcase -> 0 in 3D scene
  uniform vec4 u_brocadeRect;  // (leftU, topV, rightU, bottomV) in texture UV (top=0, bot=1)
  uniform float u_unroll;      // 0..1

  // Dynamic 3D light anchors in top-down UV (0..1, 0..1)
  uniform vec2 u_passPos;      // Kunlun mountain pass glow center
  uniform vec2 u_lanternPos;   // Traveler lantern
  uniform float u_lanternAmt;  // 0..1 (fades in with opening)
  uniform vec2 u_firePos;      // Watchtower rooftop bonfire
  uniform float u_fireAmt;     // 0..1 when beacon fire is lit
  uniform vec4 u_ripples[6];   // Up to 6 simultaneous delicate lake ripples: (uvX, uvY, age, scale)
  uniform int u_rippleCount;
  uniform vec2 u_panTilt;      // Normalized camera yaw/tilt (-1..1)

  // Bayer 4x4 ordered dithering threshold in [0..1] for authentic HD-2D pixel light bands
  float bayer4(vec2 px) {
    int x = int(mod(floor(px.x), 4.0));
    int y = int(mod(floor(px.y), 4.0));
    int idx = y * 4 + x;
    const float M[16] = float[16](
      0.0, 8.0, 2.0, 10.0,
      12.0, 4.0, 14.0, 6.0,
      3.0, 11.0, 1.0, 9.0,
      15.0, 7.0, 13.0, 5.0
    );
    return (M[idx] + 0.5) / 16.0;
  }

  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  vec3 sampleScene(vec2 uv) {
    // WebGL default UNPACK_FLIP_Y=false places Canvas top row (y=0) at texture v=0, matching top-down uv directly.
    return texture(u_scene, uv).rgb;
  }

  float sampleWater(vec2 uv) {
    return texture(u_waterMask, uv).r;
  }

  // Real-time Sobel relief normal derived directly from pixel luminance gradients
  vec3 sobelNormal(vec2 uv, vec2 tx, float strength) {
    float tl = luma(sampleScene(uv + vec2(-tx.x, -tx.y)));
    float tc = luma(sampleScene(uv + vec2(  0.0, -tx.y)));
    float tr = luma(sampleScene(uv + vec2( tx.x, -tx.y)));
    float ml = luma(sampleScene(uv + vec2(-tx.x,   0.0)));
    float mr = luma(sampleScene(uv + vec2( tx.x,   0.0)));
    float bl = luma(sampleScene(uv + vec2(-tx.x,  tx.y)));
    float bc = luma(sampleScene(uv + vec2(  0.0,  tx.y)));
    float br = luma(sampleScene(uv + vec2( tx.x,  tx.y)));
    float gx = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
    float gy = (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr);
    return normalize(vec3(gx * strength, gy * strength, 1.0));
  }

  // Pixel-quantized point light attenuation with Bayer dithering for pure HD-2D aesthetic
  float pixelPointLight(vec2 uv, vec2 lightUV, float radius, vec3 N, float zHeight, vec2 aspect, vec2 px, float bands) {
    vec2 d = (lightUV - uv) * aspect;
    float dist = length(d);
    if (dist >= radius) return 0.0;
    float att = pow(1.0 - dist / radius, 1.85);
    vec3 L = normalize(vec3(d.x, d.y, zHeight));
    float ndl = max(0.0, dot(N, L));
    float raw = att * (0.42 + 0.58 * ndl);
    // Subtle Bayer quantization keeps the pixel-art soul intact
    float q = floor(raw * bands + bayer4(px)) / bands;
    return mix(raw, q, 0.55);
  }

  void main() {
    // Convert WebGL bottom-up v_uv to logical top-down uv
    vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
    vec2 tx = 1.0 / u_res;
    vec2 px = floor(uv * u_res);
    // Snap sampling strictly to logical pixel centers for razor-sharp pixel fidelity
    vec2 snapUV = (px + 0.5) * tx;
    vec2 aspect = vec2(u_res.x / u_res.y, 1.0);

    float water = sampleWater(snapUV);
    vec2 sampleUV = snapUV;
    float rippleCrest = 0.0;

    // 1) Real-time GPU Lake Water Wave UV Refraction & Interactive Circular Ripple Physics
    if (water > 0.15 && u_brocadeMix < 0.5) {
      float depth = clamp((snapUV.y - 0.52) / 0.24, 0.0, 1.0);
      // Pixel-snapped horizontal shimmer refraction
      float waveX = sin(px.y * 0.48 + u_time * 2.5 + sin(px.x * 0.06)) * (0.45 + 0.55 * depth);
      float waveY = cos(px.x * 0.18 - u_time * 1.9) * 0.25;

      // Subtle overlapping circular ripples physically refracting star & mountain reflections
      for (int rIdx = 0; rIdx < 6; rIdx++) {
        if (rIdx >= u_rippleCount) break;
        vec4 rp = u_ripples[rIdx];
        float rAge = rp.z;
        if (rAge < 0.0 || rAge > 2.4) continue;
        float sc = rp.w;
        // Foreshortened elliptical water perspective (tighter near far shore, wider near viewer)
        vec2 rd = (snapUV - rp.xy) * vec2(aspect.x, 3.1) / max(0.35, sc);
        float rDist = length(rd);
        float front = rAge * 0.042;
        float life = (1.0 - smoothstep(0.55, 2.35, rAge)) * smoothstep(0.0, 0.08, rAge);
        float ringEnv = exp(-abs(rDist - front) * 92.0) * life;
        float ringWave = sin((rDist - front) * 280.0) * ringEnv;
        vec2 rDir = rDist > 0.0005 ? rd / rDist : vec2(0.0);
        waveX += rDir.x * ringWave * 1.9;
        waveY += rDir.y * ringWave * 0.9;
        rippleCrest += max(0.0, ringWave) * 0.24;
      }

      vec2 refractedUV = snapUV + vec2(floor(waveX + 0.5) * tx.x, floor(waveY + 0.5) * tx.y);
      if (sampleWater(refractedUV) > 0.15) {
        sampleUV = refractedUV;
      }
    }

    vec3 col = sampleScene(sampleUV);
    float baseLum = luma(col);

    // 2) Real-Time Sobel Relief Normal-Map Lighting
    if (u_brocadeMix > 0.02) {
      // 2D museum silk brocade: fine silk-thread normal micro-specular & cylindrical unroll edge shading
      bool insideBrocade = snapUV.x >= u_brocadeRect.x && snapUV.x <= u_brocadeRect.z &&
                           snapUV.y >= u_brocadeRect.y && snapUV.y <= u_brocadeRect.w;
      if (insideBrocade) {
        vec3 silkN = sobelNormal(snapUV, tx, 2.2);
        // Gliding gallery spotlight across silk threads
        float sweep = mod(u_time * 0.36, 2.6) - 0.8;
        vec2 lightUV = vec2(mix(u_brocadeRect.x, u_brocadeRect.z, clamp(sweep, 0.0, 1.0)),
                            mix(u_brocadeRect.y, u_brocadeRect.w, 0.35));
        vec3 L = normalize(vec3((lightUV - snapUV) * aspect, 0.38));
        vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
        float spec = pow(max(0.0, dot(silkN, H)), 18.0) * 0.22 * u_brocadeMix;
        // Subtle 3D cylindrical roll darkening near left/right scroll rollers while unrolling
        float uNorm = (snapUV.x - u_brocadeRect.x) / max(0.001, u_brocadeRect.z - u_brocadeRect.x);
        float edgeDist = min(uNorm, 1.0 - uNorm);
        float curlShade = mix(0.68, 1.0, smoothstep(0.0, 0.07 + 0.12 * (1.0 - u_unroll), edgeDist));
        col *= mix(1.0, curlShade, u_brocadeMix);
        col += vec3(1.0, 0.90, 0.68) * spec * (0.45 + 0.55 * baseLum);
      }
    }

    if (u_lanternAmt > 0.02) {
      vec3 N = sobelNormal(sampleUV, tx, 3.4);

      // Light A: Traveler's Warm Lantern (flickering normal-mapped warm rim light on cloak, horse, trail & poplar)
      float flickerL = 0.92 + 0.08 * sin(u_time * 6.8 + sin(u_time * 2.7));
      float lan = pixelPointLight(snapUV, u_lanternPos, 0.24, N, 0.055, aspect, px, 6.0) * u_lanternAmt * flickerL;
      col += vec3(1.0, 0.66, 0.25) * lan * 0.34 * (1.0 - water * 0.55);

      // Light B: Watchtower Rooftop Bonfire (real-time dynamic firelight on masonry bricks, battlements & hillside)
      if (u_fireAmt > 0.01) {
        float flickerF = 0.88 + 0.12 * sin(u_time * 8.6 + cos(u_time * 4.3));
        float fireL = pixelPointLight(snapUV, u_firePos, 0.26, N, 0.06, aspect, px, 6.0) * u_fireAmt * flickerF;
        col += vec3(1.0, 0.48, 0.16) * fireL * 0.44 * (1.0 - water * 0.45);
        // Subtle distant red-gold fire shimmer cast onto the eastern lake water
        if (water > 0.2) {
          vec2 mirrorFire = vec2(u_firePos.x - 0.08, 0.64);
          float wf = exp(-length((snapUV - mirrorFire) * vec2(4.8, 9.5))) * u_fireAmt * flickerF;
          float spark = step(0.42, sin(px.y * 0.7 - u_time * 4.2 + px.x * 0.15) * 0.5 + 0.5);
          col += vec3(1.0, 0.52, 0.20) * wf * (0.14 + 0.16 * spark);
        }
      }

      // Light C: Five-Star Celestial & Eastern Pass Illumination (modulates subtly with live audio energy!)
      float starBoost = (0.28 + 0.52 * u_litRatio + 0.25 * u_finale) * (1.0 + u_audioEnergy * 0.38);
      float passLight = pixelPointLight(snapUV, u_passPos, 0.68, N, 0.18, aspect, px, 7.0) * u_lanternAmt;
      col += vec3(0.95, 0.78, 0.54) * passLight * 0.12 * starBoost;

      // 3) Occluded Volumetric Kunlun Mountain-Pass God-Rays (delicate dawn starlight shafts)
      vec2 toPass = u_passPos - snapUV;
      float passDist = length(toPass * aspect);
      if (passDist < 0.62 && snapUV.y < 0.64) {
        float rayAccum = 0.0;
        vec2 stepUV = toPass / 6.0;
        vec2 p = snapUV;
        for (int i = 0; i < 6; i++) {
          p += stepUV;
          float sLum = luma(sampleScene(p));
          // Bright sky/pass emits light shafts; darker mountain peaks naturally occlude them!
          rayAccum += smoothstep(0.24, 0.66, sLum);
        }
        rayAccum /= 6.0;
        float angle = atan(toPass.y, toPass.x);
        float beamPattern = 0.72 + 0.28 * sin(angle * 11.0 + u_time * 0.28);
        float shaft = rayAccum * pow(1.0 - passDist / 0.62, 2.2) * beamPattern * u_lanternAmt;
        float ditherShaft = (floor(shaft * 8.0 + bayer4(px)) / 8.0);
        col += vec3(1.0, 0.76, 0.44) * mix(shaft, ditherShaft, 0.45) * (0.08 + 0.10 * u_finale + 0.06 * u_audioEnergy);
      }

      // Ripple crest highlight on lake
      if (rippleCrest > 0.001) {
        col += vec3(0.68, 0.90, 1.0) * rippleCrest * (0.7 + 0.3 * bayer4(px));
      }
    }

    // 4) Bayer-Dithered Selective HD-2D Pixel Bloom (extracts only luminous emissives: stars, lantern, fire, glints)
    vec3 bloom = vec3(0.0);
    const vec2 OFF[8] = vec2[8](
      vec2( 2.0,  0.0), vec2(-2.0,  0.0), vec2( 0.0,  2.0), vec2( 0.0, -2.0),
      vec2( 4.0,  3.0), vec2(-4.0,  3.0), vec2( 4.0, -3.0), vec2(-4.0, -3.0)
    );
    for (int i = 0; i < 8; i++) {
      vec3 s = sampleScene(snapUV + OFF[i] * tx);
      float sl = luma(s);
      float mask = smoothstep(0.68, 0.94, sl);
      bloom += s * mask * (i < 4 ? 0.16 : 0.09);
    }
    float bThresh = bayer4(px) * 0.045;
    vec3 crispBloom = max(vec3(0.0), bloom - vec3(bThresh)) * (0.28 + 0.16 * u_finale + 0.18 * u_audioEnergy);
    col += crispBloom;

    // 5) Subtle museum edge vignette (keeps visual focus locked onto the center)
    vec2 vDist = (snapUV - vec2(0.5, 0.48)) * vec2(1.12, 1.25);
    float vig = 1.0 - smoothstep(0.58, 1.08, length(vDist)) * 0.22;
    col *= vig;

    // Mild filmic highlight rolloff so incandescent fire/stars never clip harshly
    col = col / (vec3(1.0) + col * 0.08);
    outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }`;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('HD2D shader error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  const vs = compile(gl.VERTEX_SHADER, VS);
  const fs = compile(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('HD2D link error:', gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  function createTex(unit) {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  const sceneTex = createTex(0);
  const waterTex = createTex(1);

  const U = {};
  [
    'u_scene', 'u_waterMask', 'u_res', 'u_time', 'u_audioEnergy', 'u_litRatio', 'u_finale',
    'u_brocadeMix', 'u_brocadeRect', 'u_unroll', 'u_passPos', 'u_lanternPos', 'u_lanternAmt',
    'u_firePos', 'u_fireAmt', 'u_ripples', 'u_rippleCount', 'u_panTilt'
  ].forEach(name => { U[name] = gl.getUniformLocation(prog, name); });

  gl.uniform1i(U.u_scene, 0);
  gl.uniform1i(U.u_waterMask, 1);

  let lastW = 0, lastH = 0;

  function render(sourceCanvas, waterMaskCanvas, params) {
    const w = sourceCanvas.width, h = sourceCanvas.height;
    if (w !== lastW || h !== lastH) {
      glCanvas.width = w;
      glCanvas.height = h;
      gl.viewport(0, 0, w, h);
      lastW = w;
      lastH = h;
    }

    gl.useProgram(prog);
    gl.bindVertexArray(vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, waterTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, waterMaskCanvas);

    gl.uniform2f(U.u_res, w, h);
    gl.uniform1f(U.u_time, params.time);
    gl.uniform1f(U.u_audioEnergy, params.audioEnergy);
    gl.uniform1f(U.u_litRatio, params.litRatio);
    gl.uniform1f(U.u_finale, params.finale);
    gl.uniform1f(U.u_brocadeMix, params.brocadeMix);
    gl.uniform4f(U.u_brocadeRect, params.brocadeRect[0], params.brocadeRect[1], params.brocadeRect[2], params.brocadeRect[3]);
    gl.uniform1f(U.u_unroll, params.unroll);
    gl.uniform2f(U.u_passPos, params.passPos[0], params.passPos[1]);
    gl.uniform2f(U.u_lanternPos, params.lanternPos[0], params.lanternPos[1]);
    gl.uniform1f(U.u_lanternAmt, params.lanternAmt);
    gl.uniform2f(U.u_firePos, params.firePos[0], params.firePos[1]);
    gl.uniform1f(U.u_fireAmt, params.fireAmt);
    const rFlat = new Float32Array(24);
    const rList = params.ripples || [];
    const rCount = min(6, rList.length);
    for (let i = 0; i < rCount; i++) {
      const rp = rList[i];
      rFlat[i * 4] = rp[0];
      rFlat[i * 4 + 1] = rp[1];
      rFlat[i * 4 + 2] = rp[2];
      rFlat[i * 4 + 3] = rp[3];
    }
    gl.uniform4fv(U.u_ripples, rFlat);
    gl.uniform1i(U.u_rippleCount, rCount);
    gl.uniform2f(U.u_panTilt, params.panTilt[0], params.panTilt[1]);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    backend: 'WebGL2 HD-2D',
    canvas: glCanvas,
    render
  };
}
