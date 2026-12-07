import React, { useCallback, useEffect, useRef } from "react";
import gsap from "gsap";

interface TactileCardProps {
  children: React.ReactNode;
  className?: string;
  tiltEnabled?: boolean;
  maxTilt?: number;
  rimColor?: string;
  as?: "div" | "section" | "article";
  onClick?: React.MouseEventHandler<HTMLElement>;
  style?: React.CSSProperties;
  "aria-label"?: string;
  "data-testid"?: string;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
}

/**
 * Architectural surface card with pointer-tracked specular rim-light and
 * subtle clamped 3D spring tilt via GSAP.
 */
export const TactileCard: React.FC<TactileCardProps> = ({
  children,
  className = "",
  tiltEnabled = true,
  maxTilt = 2.2,
  rimColor,
  as = "div",
  onClick,
  style,
  "aria-label": ariaLabel,
  "data-testid": testId,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || (tiltEnabled && !prefersReducedMotion())) return;
    el.style.setProperty("--rim-opacity", "0");
    gsap.set(el, { rotateX: 0, rotateY: 0 });
  }, [tiltEnabled]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const el = ref.current;
      if (!el || !tiltEnabled || prefersReducedMotion()) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const relX = (e.clientX - rect.left) / rect.width;
      const relY = (e.clientY - rect.top) / rect.height;

      el.style.setProperty("--mx", `${(relX * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(relY * 100).toFixed(1)}%`);
      el.style.setProperty("--rim-opacity", "1");

      const clampedTilt = Math.min(maxTilt, 2.5);
      const rotY = (relX - 0.5) * 2 * clampedTilt;
      const rotX = (0.5 - relY) * 2 * clampedTilt;

      gsap.to(el, {
        rotateX: rotX,
        rotateY: rotY,
        transformPerspective: 900,
        duration: 0.35,
        ease: "power2.out",
        overwrite: "auto",
      });
    },
    [tiltEnabled, maxTilt]
  );

  const handlePointerLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rim-opacity", "0");
    if (!tiltEnabled || prefersReducedMotion()) return;
    gsap.to(el, {
      rotateX: 0,
      rotateY: 0,
      duration: 0.72,
      ease: "elastic.out(1, 0.55)",
      overwrite: "auto",
    });
  }, [tiltEnabled]);

  const Component = as as React.ElementType;

  return (
    <Component
      ref={ref}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label={ariaLabel}
      data-testid={testId}
      className={`tactile-surface ${className}`}
      style={{
        ...(rimColor ? ({ "--rim-color": rimColor } as React.CSSProperties) : {}),
        ...style,
      }}
    >
      {children}
    </Component>
  );
};
