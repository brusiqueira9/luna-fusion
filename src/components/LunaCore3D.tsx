import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { hexToRgbNormalized } from "../utils/color";
import { createFramePacer, detectSoftwareGl } from "../utils/webgl";

interface LunaCore3DProps {
  accentHex: string;
  voiceActive: boolean;
  voiceSpeaking: boolean;
  audioLevelRef: React.MutableRefObject<number>;
  onClick?: () => void;
  paused?: boolean;
  petPulseKey?: number;
  className?: string;
}

const CORE_VERT = `
  uniform float uTime;
  uniform float uAudioLevel;
  uniform float uPulse;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    float wave = sin(position.x * 3.4 + uTime * 1.9)
               * cos(position.y * 3.2 - uTime * 1.6)
               * sin(position.z * 3.1 + uTime * 1.4);
    float displace = (0.025 + uAudioLevel * 0.14 + uPulse * 0.08) * wave;
    vec3 displaced = position + normal * displace;

    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const CORE_FRAG = `
  precision highp float;
  uniform float uTime;
  uniform vec3 uTint;
  uniform float uAudioLevel;
  uniform float uRespond;
  uniform float uDiscreet;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    vec3 n = normalize(vNormal);
    float ndotv = clamp(dot(viewDir, n), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.35);

    float iridPhase = dot(vLocalPos, vec3(1.6, 2.1, 1.3)) + uTime * 0.9;
    vec3 ivory = vec3(0.955, 0.935, 0.895);
    vec3 coolPearl = vec3(0.76, 0.84, 0.94);
    vec3 irid = mix(uTint, coolPearl, 0.5 + 0.5 * sin(iridPhase));

    vec3 innerCol = mix(
      vec3(0.14, 0.16, 0.21),
      ivory,
      0.42 + 0.35 * pow(ndotv, 1.4) + uRespond * 0.28
    );
    vec3 rimCol = mix(irid, ivory, 0.55 + uRespond * 0.35);

    vec3 finalCol = innerCol + rimCol * fresnel * (1.25 + uAudioLevel * 0.85 + uRespond * 0.5);

    float band = smoothstep(0.92, 1.0, sin(vLocalPos.y * 9.0 - uTime * 2.6) * 0.5 + 0.5);
    finalCol += ivory * band * (0.12 + uRespond * 0.25);

    finalCol *= mix(1.0, 0.38, uDiscreet);
    float alpha = mix(0.86, 0.98, fresnel);
    gl_FragColor = vec4(finalCol, alpha);
  }
`;

const FIB_VERT = `
  uniform float uTime;
  uniform float uAudioLevel;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vBrightness;

  void main() {
    float breathe =
      1.0 +
      0.045 * sin(uTime * 1.7 + aSeed * 6.2831) +
      uAudioLevel * 0.16 * sin(uTime * 7.2 + aSeed * 12.0);
    vec3 pos = position * breathe;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = (2.2 + 1.4 * sin(aSeed * 10.0)) * uPixelRatio * (4.6 / max(-mvPos.z, 1.0));
    vBrightness = 0.48 + 0.52 * sin(uTime * 1.9 + aSeed * 6.2831);
  }
`;

const FIB_FRAG = `
  precision highp float;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vBrightness;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.08, d);
    gl_FragColor = vec4(uColor, soft * vBrightness * uOpacity);
  }
`;

/**
 * Six-layer interactive Three.js core for Luna:
 * Fresnel pearl sphere + geodesic wireframe + Fibonacci point cloud +
 * 3 brushed PBR orbital rings + 24 orbital beads + concentric voice ripples.
 */
export const LunaCore3D: React.FC<LunaCore3DProps> = ({
  accentHex,
  voiceActive,
  voiceSpeaking,
  audioLevelRef,
  onClick,
  paused = false,
  petPulseKey = 0,
  className = "w-full h-[184px] shrink-0 cursor-pointer select-none relative",
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    accentHex,
    voiceActive,
    voiceSpeaking,
    paused,
    petEnergy: 0,
  });
  stateRef.current.accentHex = accentHex;
  stateRef.current.voiceActive = voiceActive;
  stateRef.current.voiceSpeaking = voiceSpeaking;
  stateRef.current.paused = paused;

  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (petPulseKey > 0) {
      stateRef.current.petEnergy = 1.0;
    }
    wakeRef.current?.();
  }, [accentHex, voiceActive, voiceSpeaking, paused, petPulseKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    camera.position.set(0, 0, 5.2);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    keyLight.position.set(3.2, 4.0, 4.5);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xb8cbe8, 0x161924, 1.1);
    scene.add(hemiLight);

    const rimLight = new THREE.PointLight(0xf2ede4, 1.8, 14);
    rimLight.position.set(-3.0, -2.2, 2.6);
    scene.add(rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Central Fresnel / Iridescent Core Sphere
    const initRgb = hexToRgbNormalized(stateRef.current.accentHex);
    const coreGeo = new THREE.IcosahedronGeometry(0.92, 4);
    const coreUniforms = {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(initRgb[0], initRgb[1], initRgb[2]) },
      uAudioLevel: { value: 0 },
      uRespond: { value: 0 },
      uPulse: { value: 0 },
      uDiscreet: { value: stateRef.current.paused ? 1 : 0 },
    };
    const coreMat = new THREE.ShaderMaterial({
      uniforms: coreUniforms,
      vertexShader: CORE_VERT,
      fragmentShader: CORE_FRAG,
      transparent: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    // 2. Geodesic Inner Wireframe Lattice
    const geoCageGeometry = new THREE.IcosahedronGeometry(1.06, 2);
    const wireGeo = new THREE.WireframeGeometry(geoCageGeometry);
    const wireMat = new THREE.LineBasicMaterial({
      color: 0xf2ede4,
      transparent: true,
      opacity: 0.24,
    });
    const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
    rootGroup.add(wireMesh);

    // 3. Fibonacci Breathing Point Shell (340 points)
    const fibCount = 340;
    const fibPositions = new Float32Array(fibCount * 3);
    const fibSeeds = new Float32Array(fibCount);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const fibRadius = 1.18;
    for (let i = 0; i < fibCount; i++) {
      const y = 1 - (i / (fibCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      fibPositions[i * 3] = Math.cos(theta) * r * fibRadius;
      fibPositions[i * 3 + 1] = y * fibRadius;
      fibPositions[i * 3 + 2] = Math.sin(theta) * r * fibRadius;
      fibSeeds[i] = i / fibCount;
    }
    const fibGeo = new THREE.BufferGeometry();
    fibGeo.setAttribute("position", new THREE.BufferAttribute(fibPositions, 3));
    fibGeo.setAttribute("aSeed", new THREE.BufferAttribute(fibSeeds, 1));
    const fibUniforms = {
      uTime: { value: 0 },
      uAudioLevel: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uColor: { value: new THREE.Color("#f2ede4") },
      uOpacity: { value: 0.85 },
    };
    const fibMat = new THREE.ShaderMaterial({
      uniforms: fibUniforms,
      vertexShader: FIB_VERT,
      fragmentShader: FIB_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const fibPoints = new THREE.Points(fibGeo, fibMat);
    rootGroup.add(fibPoints);

    // 4. Three Brushed Metallic Orbital Rings
    const ringMat1 = new THREE.MeshPhysicalMaterial({
      color: 0xf2ede4,
      metalness: 0.88,
      roughness: 0.22,
      clearcoat: 0.6,
      transparent: true,
      opacity: 0.62,
    });
    const ringMat2 = new THREE.MeshPhysicalMaterial({
      color: 0xd8d3ca,
      metalness: 0.82,
      roughness: 0.34,
      transparent: true,
      opacity: 0.44,
    });
    const ringMat3 = new THREE.MeshPhysicalMaterial({
      color: 0xe8e1d5,
      metalness: 0.9,
      roughness: 0.18,
      transparent: true,
      opacity: 0.5,
    });

    const ringGeo1 = new THREE.TorusGeometry(1.42, 0.011, 12, 96);
    const ringGeo2 = new THREE.TorusGeometry(1.56, 0.0085, 12, 96);
    const ringGeo3 = new THREE.TorusGeometry(1.28, 0.009, 12, 96);

    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.set(1.12, 0.42, 0.2);

    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.set(-0.85, 0.92, -0.35);

    const ring3 = new THREE.Mesh(ringGeo3, ringMat3);
    ring3.rotation.set(0.32, -1.05, 0.78);

    rootGroup.add(ring1, ring2, ring3);

    // 5. Orbital Micro-Particles (24 InstancedMesh beads)
    const beadGeo = new THREE.SphereGeometry(0.026, 10, 10);
    const beadMat = new THREE.MeshBasicMaterial({ color: 0xf2ede4 });
    const beadCount = 24;
    const orbitalBeads = new THREE.InstancedMesh(beadGeo, beadMat, beadCount);
    orbitalBeads.frustumCulled = false;
    rootGroup.add(orbitalBeads);

    // 6. Concentric Voice Response Ripples
    const rippleGeo = new THREE.RingGeometry(1.02, 1.055, 64);
    const rippleMat1 = new THREE.MeshBasicMaterial({
      color: 0xf2ede4,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rippleMat2 = rippleMat1.clone();
    const ripple1 = new THREE.Mesh(rippleGeo, rippleMat1);
    const ripple2 = new THREE.Mesh(rippleGeo, rippleMat2);
    rootGroup.add(ripple1, ripple2);

    const dummy = new THREE.Object3D();
    const targetTint = new THREE.Color("#f2ede4");
    const ivoryMix = new THREE.Color("#f2ede4");
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    const updateSize = () => {
      const w = container.clientWidth || 180;
      const h = container.clientHeight || 180;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    updateSize();

    const resizeObs = new ResizeObserver(() => updateSize());
    resizeObs.observe(container);

    const prefersReducedMotion = () =>
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

    const onPointerMove = (e: PointerEvent) => {
      if (stateRef.current.paused || prefersReducedMotion()) return;
      const rect = container.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      pointerTarget.x = THREE.MathUtils.clamp((e.clientX - cx) / 360, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp((e.clientY - cy) / 360, -1, 1);
    };

    const pacer = createFramePacer(renderer, isSoftwareGl);
    const onContextLost = (e: Event) => {
      e.preventDefault();
      pacer.cancel();
    };
    const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => wakeRef.current?.();

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("webglcontextlost", onContextLost);
    motionQuery?.addEventListener?.("change", onMotionChange);

    let lastTime = performance.now();
    let elapsed = 0;
    let smoothedAudio = 0;
    let smoothedRespond = 0;
    let smoothedDiscreet = 0;
    let disposed = false;
    let isLoopRunning = false;

    const shouldPause = () => {
      const s = stateRef.current;
      return (prefersReducedMotion() || s.paused) && !s.voiceActive && s.petEnergy <= 0.001;
    };

    const renderFrame = (dt: number, snap = false) => {
      const s = stateRef.current;
      const reduced = prefersReducedMotion();

      const [nr, ng, nb] = hexToRgbNormalized(s.accentHex);
      targetTint.setRGB(nr, ng, nb);

      // Blend live WebAudio RMS level with organic minimum oscillation while active
      const liveLevel = Math.max(0, Math.min(1, audioLevelRef.current || 0));
      let targetAudio = liveLevel;
      let targetRespond = 0;
      if (s.voiceActive && !s.voiceSpeaking) {
        const organicListen =
          0.32 +
          0.18 * Math.sin(elapsed * 7.8) +
          0.12 * Math.sin(elapsed * 13.4 + 1.2) * Math.cos(elapsed * 4.1);
        targetAudio = Math.max(liveLevel, organicListen);
      } else if (s.voiceSpeaking) {
        const organicRespond =
          0.42 + 0.22 * Math.sin(elapsed * 5.6) + 0.14 * Math.cos(elapsed * 9.8);
        targetAudio = Math.max(liveLevel, organicRespond);
        targetRespond = 1.0;
      }

      if (s.petEnergy > 0.001) {
        s.petEnergy = Math.max(0, s.petEnergy - dt * 1.4);
      }

      const damp = snap ? 1.0 : 1 - Math.exp(-6.0 * dt);
      smoothedAudio = THREE.MathUtils.lerp(smoothedAudio, targetAudio, damp);
      smoothedRespond = THREE.MathUtils.lerp(smoothedRespond, targetRespond, damp);
      smoothedDiscreet = THREE.MathUtils.lerp(smoothedDiscreet, s.paused ? 1 : 0, damp);

      coreUniforms.uTime.value = elapsed;
      coreUniforms.uTint.value.lerp(targetTint, damp);
      coreUniforms.uAudioLevel.value = smoothedAudio;
      coreUniforms.uRespond.value = smoothedRespond;
      coreUniforms.uPulse.value = s.petEnergy;
      coreUniforms.uDiscreet.value = smoothedDiscreet;

      fibUniforms.uTime.value = elapsed;
      fibUniforms.uAudioLevel.value = smoothedAudio;
      fibUniforms.uColor.value.copy(coreUniforms.uTint.value).lerp(ivoryMix, 0.65);
      fibUniforms.uOpacity.value = (0.82 + smoothedRespond * 0.18) * (1 - smoothedDiscreet * 0.65);

      wireMat.opacity = (0.22 + smoothedAudio * 0.18) * (1 - smoothedDiscreet * 0.6);

      const speedMult = s.voiceActive ? (s.voiceSpeaking ? 1.65 : 2.1) : 1.0;

      coreMesh.rotation.y += dt * 0.28 * speedMult;
      wireMesh.rotation.y -= dt * 0.18 * speedMult;
      wireMesh.rotation.x += dt * 0.1 * speedMult;
      fibPoints.rotation.y += dt * 0.15 * speedMult;
      fibPoints.rotation.z += dt * 0.06 * speedMult;

      const ringScale = s.voiceSpeaking
        ? 1.04 + smoothedAudio * 0.1
        : s.voiceActive
        ? 0.94 + smoothedAudio * 0.16
        : 1.0 + Math.sin(elapsed * 1.2) * 0.025;

      ring1.scale.setScalar(ringScale);
      ring2.scale.setScalar(1.0 + (ringScale - 1.0) * 1.18);
      ring3.scale.setScalar(1.0 - (ringScale - 1.0) * 0.65);

      ring1.rotation.z += dt * 0.45 * speedMult;
      ring1.rotation.x += dt * 0.12 * speedMult;
      ring2.rotation.y -= dt * 0.36 * speedMult;
      ring2.rotation.z -= dt * 0.14 * speedMult;
      ring3.rotation.x -= dt * 0.42 * speedMult;
      ring3.rotation.y += dt * 0.22 * speedMult;

      const ringOpacityFactor = 1 - smoothedDiscreet * 0.6;
      ringMat1.opacity = (0.58 + smoothedRespond * 0.32) * ringOpacityFactor;
      ringMat2.opacity = (0.4 + smoothedAudio * 0.3) * ringOpacityFactor;
      ringMat3.opacity = (0.46 + smoothedRespond * 0.25) * ringOpacityFactor;

      for (let i = 0; i < beadCount; i++) {
        const orbitIdx = i % 3;
        const baseR = orbitIdx === 0 ? 1.42 : orbitIdx === 1 ? 1.56 : 1.28;
        const r = baseR * ringScale;
        const angle = (i / beadCount) * Math.PI * 2 + elapsed * (0.48 + orbitIdx * 0.18) * speedMult;
        const tiltX = orbitIdx === 0 ? 1.12 : orbitIdx === 1 ? -0.85 : 0.32;
        const tiltY = orbitIdx === 0 ? 0.42 : orbitIdx === 1 ? 0.92 : -1.05;

        const x0 = Math.cos(angle) * r;
        const y0 = Math.sin(angle) * r;
        const cosX = Math.cos(tiltX);
        const sinX = Math.sin(tiltX);
        const y1 = y0 * cosX;
        const z1 = y0 * sinX;
        const cosY = Math.cos(tiltY);
        const sinY = Math.sin(tiltY);

        dummy.position.set(x0 * cosY + z1 * sinY, y1, -x0 * sinY + z1 * cosY);
        const sVal = (0.7 + 0.45 * Math.sin(elapsed * 3.0 + i)) * (1 - smoothedDiscreet * 0.55);
        dummy.scale.setScalar(sVal);
        dummy.updateMatrix();
        orbitalBeads.setMatrixAt(i, dummy.matrix);
      }
      orbitalBeads.instanceMatrix.needsUpdate = true;

      const rippleActive = Math.max(smoothedRespond, smoothedAudio * 0.55, s.petEnergy);
      if (rippleActive > 0.05 && !s.paused && !reduced) {
        const phase1 = (elapsed * 0.95) % 1;
        const phase2 = (elapsed * 0.95 + 0.5) % 1;
        ripple1.scale.setScalar(0.95 + phase1 * 0.92);
        rippleMat1.opacity = (1 - phase1) * 0.45 * rippleActive;
        ripple2.scale.setScalar(0.95 + phase2 * 0.92);
        rippleMat2.opacity = (1 - phase2) * 0.36 * rippleActive;
      } else {
        rippleMat1.opacity = 0;
        rippleMat2.opacity = 0;
      }

      if (s.paused || reduced) {
        pointerTarget.x = 0;
        pointerTarget.y = 0;
      }
      pointerSmooth.x = THREE.MathUtils.lerp(
        pointerSmooth.x,
        pointerTarget.x,
        snap ? 1 : 1 - Math.exp(-5 * dt)
      );
      pointerSmooth.y = THREE.MathUtils.lerp(
        pointerSmooth.y,
        pointerTarget.y,
        snap ? 1 : 1 - Math.exp(-5 * dt)
      );

      rootGroup.rotation.y = pointerSmooth.x * 0.34;
      rootGroup.rotation.x = pointerSmooth.y * 0.28;

      renderer.render(scene, camera);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (!shouldPause()) {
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
      if (shouldPause()) {
        pacer.cancel();
        isLoopRunning = false;
        renderFrame(0.016, true);
      } else if (!isLoopRunning) {
        isLoopRunning = true;
        lastTime = performance.now();
        tick();
      }
    };

    if (shouldPause()) {
      renderFrame(0.016, true);
    } else {
      isLoopRunning = true;
      tick();
    }

    return () => {
      disposed = true;
      wakeRef.current = null;
      pacer.cancel();
      resizeObs.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      motionQuery?.removeEventListener?.("change", onMotionChange);
      coreGeo.dispose();
      coreMat.dispose();
      geoCageGeometry.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      fibGeo.dispose();
      fibMat.dispose();
      ringGeo1.dispose();
      ringGeo2.dispose();
      ringGeo3.dispose();
      ringMat1.dispose();
      ringMat2.dispose();
      ringMat3.dispose();
      beadGeo.dispose();
      beadMat.dispose();
      rippleGeo.dispose();
      rippleMat1.dispose();
      rippleMat2.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [audioLevelRef]);

  return (
    <div
      ref={containerRef}
      onClick={onClick}
      data-testid="luna-core-3d"
      data-voice-state={voiceSpeaking ? "responding" : voiceActive ? "listening" : "ready"}
      className={className}
      title={onClick ? "Toque para falar com a Luna" : undefined}
      aria-label="Núcleo 3D interativo da Luna"
    />
  );
};
