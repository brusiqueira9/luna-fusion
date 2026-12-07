import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { hexToRgbNormalized } from "../utils/color";
import { createFramePacer, detectSoftwareGl } from "../utils/webgl";

interface AmbientLightCanvasProps {
  isOn: boolean;
  brightness: number; // 0 to 100
  lightHex: string;
  mediaAccentHex?: string;
  voiceActive?: boolean;
  voiceSpeaking?: boolean;
  paused?: boolean;
}

const WALL_WASH_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const WALL_WASH_FRAG = `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform vec3 uLightColor;
  uniform vec3 uMediaColor;
  uniform float uBrightness;
  uniform float uVoiceEnergy;
  uniform float uDiscreet;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

    // Base deep obsidian architectural wall (#08090d)
    vec3 baseCol = vec3(0.028, 0.032, 0.047);

    // Architectural ceiling/left wall-wash reacting to room light Kelvin/RGB & brightness
    vec2 washOrigin = vec2(-0.18 * aspect + uPointer.x * 0.05, 0.42 + uPointer.y * 0.03);
    float washDist = length((p - washOrigin) * vec2(0.95, 1.35));
    float washBeam = exp(-washDist * 3.1) * (0.045 + 0.115 * uBrightness);

    // Soft grazing light behind the Room dimmer zone
    vec2 dimmerOrigin = vec2(-0.22 * aspect, 0.08);
    float dimmerDist = length((p - dimmerOrigin) * vec2(1.05, 1.55));
    float dimmerGlow = exp(-dimmerDist * 3.6) * (0.095 * uBrightness);

    // Luna 3D volumetric aura
    vec2 lunaOrigin = vec2(0.24 * aspect - uPointer.x * 0.03, 0.30);
    float lunaDist = length((p - lunaOrigin) * vec2(1.25, 1.25));
    float lunaPulse = 0.035 + 0.11 * uVoiceEnergy * (0.85 + 0.15 * sin(uTime * 3.4));
    float lunaHalo = exp(-lunaDist * 3.5) * lunaPulse;

    // Subtle cinema ambience around Cinema & TV band
    vec2 cinemaOrigin = vec2(0.0, -0.13);
    float cinemaDist = length((p - cinemaOrigin) * vec2(0.85, 1.75));
    float cinemaGlow = exp(-cinemaDist * 3.2) * 0.065;

    // Subtle volumetric atmospheric mist motion
    float mist = noise(uv * vec2(2.6, 4.2) + vec2(uTime * 0.018, -uTime * 0.012));
    float mistSoft = smoothstep(0.25, 0.9, mist) * 0.014 * (0.35 + 0.65 * uBrightness);

    vec3 ivoryTint = vec3(0.949, 0.929, 0.894);
    vec3 col = baseCol;
    col += uLightColor * (washBeam + dimmerGlow + mistSoft);
    col += mix(uLightColor, ivoryTint, 0.55) * lunaHalo;
    col += uMediaColor * cinemaGlow;

    // Vignette framing for architectural obsidian depth
    float vig = smoothstep(1.3, 0.2, length(p * vec2(0.95, 0.85)));
    col *= mix(0.62, 1.0, vig);

    // Discreet mode luminance attenuation
    col = mix(col, baseCol * 0.88, uDiscreet * 0.85);

    // Subtle anti-banding dither
    float grain = (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.008;
    col += grain;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const PARTICLE_VERT = `
  attribute float aScale;
  attribute float aPhase;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uVoiceEnergy;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float drift = uTime * 0.16 + aPhase;
    pos.y += sin(drift) * 0.18;
    pos.x += cos(drift * 0.72) * 0.12;
    pos.x += uPointer.x * (0.28 + pos.z * 0.12);
    pos.y += uPointer.y * (0.22 + pos.z * 0.1);

    pos.xy *= 1.0 + uVoiceEnergy * 0.06 * sin(uTime * 2.4 + aPhase);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = aScale * uPixelRatio * (18.0 / max(-mvPos.z, 1.0));
    vAlpha = (0.16 + 0.28 * (0.5 + 0.5 * sin(uTime * 0.9 + aPhase))) * (1.0 + uVoiceEnergy * 0.4);
  }
`;

const PARTICLE_FRAG = `
  precision highp float;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity);
  }
`;

/**
 * Dual-pass WebGL2 architectural backdrop: volumetric room/media wash +
 * subtle atmospheric particle depth reactive to voice and discreet mode.
 */
export const AmbientLightCanvas: React.FC<AmbientLightCanvasProps> = ({
  isOn,
  brightness,
  lightHex,
  mediaAccentHex = "#6c8ab5",
  voiceActive = false,
  voiceSpeaking = false,
  paused = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    isOn,
    brightness,
    lightHex,
    mediaAccentHex,
    voiceActive,
    voiceSpeaking,
    paused,
  });
  stateRef.current = {
    isOn,
    brightness,
    lightHex,
    mediaAccentHex,
    voiceActive,
    voiceSpeaking,
    paused,
  };
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    wakeRef.current?.();
  }, [isOn, brightness, lightHex, mediaAccentHex, voiceActive, voiceSpeaking, paused]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(pixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    // Pass 1: Fullscreen architectural wall-wash shader
    const bgScene = new THREE.Scene();
    const bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const initLightRgb = hexToRgbNormalized(stateRef.current.lightHex);
    const initMediaRgb = hexToRgbNormalized(stateRef.current.mediaAccentHex);

    const wallUniforms = {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uLightColor: { value: new THREE.Color(initLightRgb[0], initLightRgb[1], initLightRgb[2]) },
      uMediaColor: { value: new THREE.Color(initMediaRgb[0], initMediaRgb[1], initMediaRgb[2]) },
      uBrightness: { value: stateRef.current.isOn ? stateRef.current.brightness / 100 : 0.03 },
      uVoiceEnergy: { value: 0 },
      uDiscreet: { value: stateRef.current.paused ? 1 : 0 },
    };

    const bgGeo = new THREE.PlaneGeometry(2, 2);
    const bgMat = new THREE.ShaderMaterial({
      uniforms: wallUniforms,
      vertexShader: WALL_WASH_VERT,
      fragmentShader: WALL_WASH_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    const bgQuad = new THREE.Mesh(bgGeo, bgMat);
    bgScene.add(bgQuad);

    // Pass 2: 68 atmospheric dust/light particles
    const pScene = new THREE.Scene();
    const pCamera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      50
    );
    pCamera.position.z = 7.5;

    const particleCount = 68;
    const positions = new Float32Array(particleCount * 3);
    const scales = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const u = ((i * 0.61803398875) % 1) * 2 - 1;
      const v = ((i * 0.38196601125 + 0.17) % 1) * 2 - 1;
      const z = ((i * 0.75487766624) % 1) * 4.5 - 2.2;
      positions[i * 3] = u * 5.2;
      positions[i * 3 + 1] = v * 6.8;
      positions[i * 3 + 2] = z;
      scales[i] = 1.6 + (i % 5) * 0.65;
      phases[i] = i * 0.93;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    pGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    const pUniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uVoiceEnergy: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uColor: { value: new THREE.Color(initLightRgb[0], initLightRgb[1], initLightRgb[2]) },
      uOpacity: { value: 0.75 },
    };

    const pMat = new THREE.ShaderMaterial({
      uniforms: pUniforms,
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(pGeo, pMat);
    pScene.add(particles);

    renderer.autoClear = false;

    const updateSize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      wallUniforms.uResolution.value.set(w, h);
      pCamera.aspect = w / Math.max(h, 1);
      pCamera.updateProjectionMatrix();
    };
    updateSize();

    const prefersReducedMotion = () =>
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

    const targetLightColor = new THREE.Color();
    const targetMediaColor = new THREE.Color();
    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerCurrent = new THREE.Vector2(0, 0);

    const onPointerMove = (e: PointerEvent) => {
      if (stateRef.current.paused || prefersReducedMotion()) return;
      pointerTarget.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerTarget.y = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
    };

    const pacer = createFramePacer(renderer, isSoftwareGl);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      pacer.cancel();
    };

    const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => wakeRef.current?.();

    window.addEventListener("resize", updateSize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("webglcontextlost", onContextLost);
    motionQuery?.addEventListener?.("change", onMotionChange);

    let lastTime = performance.now();
    let elapsed = 0;
    let disposed = false;
    let isLoopRunning = false;

    const renderFrame = (dt: number, snap = false) => {
      const s = stateRef.current;
      const reduced = prefersReducedMotion();

      const [lr, lg, lb] = hexToRgbNormalized(s.lightHex);
      targetLightColor.setRGB(lr, lg, lb);

      const [mr, mg, mb] = hexToRgbNormalized(s.mediaAccentHex);
      targetMediaColor.setRGB(mr, mg, mb);

      const targetBright = s.isOn ? Math.max(0.03, Math.min(1, s.brightness / 100)) : 0.03;
      const targetVoice = s.voiceSpeaking ? 1.0 : s.voiceActive ? 0.72 : 0.0;
      const targetDiscreet = s.paused ? 1.0 : 0.0;

      const dampAlpha = snap ? 1.0 : 1 - Math.exp(-4.2 * dt);

      wallUniforms.uLightColor.value.lerp(targetLightColor, dampAlpha);
      wallUniforms.uMediaColor.value.lerp(targetMediaColor, dampAlpha);
      wallUniforms.uBrightness.value = THREE.MathUtils.lerp(
        wallUniforms.uBrightness.value,
        targetBright,
        dampAlpha
      );
      wallUniforms.uVoiceEnergy.value = THREE.MathUtils.lerp(
        wallUniforms.uVoiceEnergy.value,
        targetVoice,
        dampAlpha
      );
      wallUniforms.uDiscreet.value = THREE.MathUtils.lerp(
        wallUniforms.uDiscreet.value,
        targetDiscreet,
        dampAlpha
      );

      if (reduced || s.paused) {
        pointerTarget.set(0, 0);
      }
      pointerCurrent.lerp(pointerTarget, snap ? 1.0 : 1 - Math.exp(-3.0 * dt));
      wallUniforms.uPointer.value.copy(pointerCurrent);
      wallUniforms.uTime.value = elapsed;

      pUniforms.uTime.value = elapsed;
      pUniforms.uPointer.value.copy(pointerCurrent);
      pUniforms.uVoiceEnergy.value = wallUniforms.uVoiceEnergy.value;
      pUniforms.uColor.value.copy(wallUniforms.uLightColor.value);
      pUniforms.uOpacity.value =
        reduced || s.paused ? 0.0 : 0.25 + wallUniforms.uBrightness.value * 0.65;

      renderer.clear();
      renderer.render(bgScene, bgCamera);
      if (!reduced && !s.paused) {
        renderer.render(pScene, pCamera);
      }
    };

    const shouldPauseLoop = () => {
      const s = stateRef.current;
      return prefersReducedMotion() || (s.paused && !s.voiceActive);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (!shouldPauseLoop()) {
        elapsed += dt;
        renderFrame(dt, false);
        pacer.scheduleNext(tick);
      } else {
        renderFrame(dt, true);
        isLoopRunning = false;
      }
    };

    wakeRef.current = () => {
      if (disposed) return;
      if (shouldPauseLoop()) {
        pacer.cancel();
        isLoopRunning = false;
        renderFrame(0.016, true);
      } else if (!isLoopRunning) {
        isLoopRunning = true;
        lastTime = performance.now();
        tick();
      }
    };

    if (shouldPauseLoop()) {
      renderFrame(0.016, true);
    } else {
      isLoopRunning = true;
      tick();
    }

    return () => {
      disposed = true;
      wakeRef.current = null;
      pacer.cancel();
      window.removeEventListener("resize", updateSize);
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      motionQuery?.removeEventListener?.("change", onMotionChange);
      bgGeo.dispose();
      bgMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="ambient-webgl-canvas"
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
};
