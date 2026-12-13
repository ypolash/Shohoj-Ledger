"use client";

import { useEffect, useRef, useState } from "react";

export type WaveDirection = "toSignup" | "toSignin";
export type WaveVariant = "split" | "full";

interface WaveCurtainProps {
  /** Active transition direction, or null when idle. */
  direction: WaveDirection | null;
  /** "split" rests at 45%/55% for split auth cards; "full" sweeps 0%->100%->0% across full cards. */
  variant?: WaveVariant;
  /** Called at the exact midpoint (50%) when the curtain fully covers the card. */
  onMidpoint: () => void;
  /** Called when the sweep animation finishes. */
  onComplete: () => void;
  /** Total duration of the two-phase sweep in milliseconds. */
  durationMs?: number;
}

const VIEW_W = 1000;
const VIEW_H = 600;
const SAMPLE_COUNT = 24;

/** Smooth cubic ease-in-out. */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Generates horizontal wave offsets along the vertical edge of the curtain,
 * producing an organic S-curve liquid edge that bows smoothly without jaggedness.
 */
function buildWaveEdgePath(
  anchorSide: "left" | "right",
  baseX: number,
  phase: number,
  amplitude: number
): string {
  const pts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= SAMPLE_COUNT; i++) {
    const yNorm = i / SAMPLE_COUNT;
    const y = yNorm * VIEW_H;
    const wave =
      Math.sin(yNorm * Math.PI * 1.35 + phase * 2.6) * 0.65 +
      Math.cos(yNorm * Math.PI * 0.85 - phase * 1.9) * 0.35;
    const x = baseX + amplitude * wave;
    pts.push({ x, y });
  }

  const anchorX = anchorSide === "left" ? 0 : VIEW_W;
  let d = `M ${anchorX} 0 L ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;

  for (let i = 0; i < pts.length - 1; i++) {
    const curr = pts[i];
    const next = pts[i + 1];
    const midX = ((curr.x + next.x) / 2).toFixed(1);
    const midY = ((curr.y + next.y) / 2).toFixed(1);
    d += ` Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${midX} ${midY}`;
  }

  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)} L ${anchorX} ${VIEW_H} Z`;
  return d;
}

/**
 * Computes the SVG path for the two-phase liquid wave curtain at normalized progress p in [0, 1].
 */
function computeCurtainPath(
  direction: WaveDirection,
  p: number,
  variant: WaveVariant = "split"
): string {
  const isCoverPhase = p < 0.5;
  const localT = easeInOutCubic(isCoverPhase ? p * 2 : (p - 0.5) * 2);
  const amplitude = Math.sin(localT * Math.PI) * 145;

  if (variant === "full") {
    if (direction === "toSignup") {
      if (isCoverPhase) {
        const baseX = -220 + (1220 - -220) * localT;
        return buildWaveEdgePath("left", baseX, localT, amplitude);
      }
      const baseX = -220 + (1220 - -220) * localT;
      return buildWaveEdgePath("right", baseX, localT + 0.5, amplitude);
    }

    if (isCoverPhase) {
      const baseX = 1220 + (-220 - 1220) * localT;
      return buildWaveEdgePath("right", baseX, localT, amplitude);
    }
    const baseX = 1220 + (-220 - 1220) * localT;
    return buildWaveEdgePath("left", baseX, localT + 0.5, amplitude);
  }

  if (direction === "toSignup") {
    if (isCoverPhase) {
      // Phase 1: Blue panel on left (450) sweeps across to cover the right edge (> 1000)
      const baseX = 450 + (1220 - 450) * localT;
      return buildWaveEdgePath("left", baseX, localT, amplitude);
    }
    // Phase 2: Blue curtain anchored on right recedes from left (-220) to 550
    const baseX = -220 + (550 - -220) * localT;
    return buildWaveEdgePath("right", baseX, localT + 0.5, amplitude);
  }

  // direction === "toSignin"
  if (isCoverPhase) {
    // Phase 1: Blue panel on right (550) sweeps left to cover the left edge (< 0)
    const baseX = 550 + (-220 - 550) * localT;
    return buildWaveEdgePath("right", baseX, localT, amplitude);
  }
  // Phase 2: Blue curtain anchored on left recedes from right (1220) to 450
  const baseX = 1220 + (450 - 1220) * localT;
  return buildWaveEdgePath("left", baseX, localT + 0.5, amplitude);
}

/**
 * Full-card SVG overlay that renders a 60fps liquid wave-edge curtain sweep
 * when transitioning between Sign In and Create Account views.
 */
export function WaveCurtain({
  direction,
  variant = "split",
  onMidpoint,
  onComplete,
  durationMs = 920,
}: WaveCurtainProps) {
  const [pathD, setPathD] = useState<string>("");
  const midpointFiredRef = useRef(false);
  const onMidpointRef = useRef(onMidpoint);
  const onCompleteRef = useRef(onComplete);

  onMidpointRef.current = onMidpoint;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!direction) {
      setPathD("");
      return;
    }

    midpointFiredRef.current = false;
    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(elapsed / durationMs, 1);

      if (p >= 0.5 && !midpointFiredRef.current) {
        midpointFiredRef.current = true;
        onMidpointRef.current();
      }

      setPathD(computeCurtainPath(direction, p, variant));

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        onCompleteRef.current();
      }
    };

    setPathD(computeCurtainPath(direction, 0, variant));
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [direction, durationMs, variant]);

  if (!direction || !pathD) return null;

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 30,
        pointerEvents: "none",
      }}
    >
      <defs>
        <linearGradient id="shohoj-wave-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2575fc" />
          <stop offset="55%" stopColor="#1557d0" />
          <stop offset="100%" stopColor="#0f42a8" />
        </linearGradient>
      </defs>
      <path d={pathD} fill="url(#shohoj-wave-gradient)" />
    </svg>
  );
}
