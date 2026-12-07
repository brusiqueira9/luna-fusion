import * as THREE from "three";

let cachedIsSoftwareGl: boolean | null = null;

/**
 * Probes the WebGL2 renderer string once to detect software rasterizers
 * (SwiftShader, llvmpipe, WARP) for frame pacing and pixel ratio cost tuning.
 */
export function detectSoftwareGl(): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  if (typeof document === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareGl;
  } catch {
    cachedIsSoftwareGl = true;
    return true;
  }
}

export interface SoftwarePacer {
  scheduleNext: (cb: () => void) => void;
  cancel: () => void;
}

/**
 * Software-WebGL safe frame scheduler using WebGL2 fenceSync + 90ms breathing pause
 * on CPU renderers, or standard requestAnimationFrame on GPUs.
 */
export function createFramePacer(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): SoftwarePacer {
  let rafId = 0;
  let timerId = 0;
  let cancelled = false;

  const cancel = () => {
    cancelled = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (timerId) {
      window.clearTimeout(timerId);
      timerId = 0;
    }
  };

  const scheduleNext = (cb: () => void) => {
    cancelled = false;
    if (!isSoftwareGl) {
      rafId = requestAnimationFrame(cb);
      return;
    }

    const gl = renderer.getContext();
    if (typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext) {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (cancelled) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(() => {
            if (!cancelled) cb();
          }, 90);
        }
      };
      timerId = window.setTimeout(poll, 8);
    } else {
      timerId = window.setTimeout(() => {
        if (!cancelled) cb();
      }, 110);
    }
  };

  return { scheduleNext, cancel };
}
