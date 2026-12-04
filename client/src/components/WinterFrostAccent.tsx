import { useEffect, useRef } from "react";

interface WinterFrostAccentProps {
  /** Height of the snowfall airspace above the top rim (px) */
  skyHeight?: number;
  /** Maximum accumulated snowdrift height along the rim (px) */
  maxDrift?: number;
  /** Compact mode for narrower widgets like the AI Concierge chat bar */
  compact?: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  alpha: number;
}

/**
 * Antigravity-inspired Winter Frost & Snow-Accumulation Accent.
 * Renders gentle micro-snowflakes that organically accumulate into a smooth
 * snowdrift along the top rim of a dark glass bar, paired with subtle
 * frosted ice-crystal corner sheen. Zero layout shift & pointer-events-none.
 */
export function WinterFrostAccent({
  skyHeight = 76,
  maxDrift = 7,
  compact = false,
}: WinterFrostAccentProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    const totalH = skyHeight + maxDrift + 4;
    const cols = compact ? 72 : 140;
    const drift = new Float32Array(cols);

    // Subtle initial snow dusting so the rim looks alive immediately and grows further
    for (let i = 0; i < cols; i++) {
      const edgeFade = Math.min(1, i / 8, (cols - 1 - i) / 8);
      const wave =
        0.55 +
        0.3 * Math.sin(i * 0.24) +
        0.15 * Math.cos(i * 0.57 + 1.1);
      drift[i] = Math.max(0.25, wave * (maxDrift * 0.32) * edgeFade);
    }

    const flakeCount = compact ? 24 : 46;
    const flakes: Flake[] = [];

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(160, Math.floor(rect?.width || 360));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(totalH * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${totalH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnFlake = (randomY: boolean): Flake => ({
      x: Math.random() * (width || 400),
      y: randomY ? Math.random() * skyHeight : -Math.random() * 14,
      r: 0.7 + Math.random() * 1.45,
      vy: 0.28 + Math.random() * 0.52,
      vx: (Math.random() - 0.5) * 0.22,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.58,
    });

    resize();
    for (let i = 0; i < flakeCount; i++) {
      flakes.push(spawnFlake(true));
    }

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);

    const baseLine = skyHeight + 2;

    const depositSnow = (x: number, radius: number) => {
      const idx = Math.floor((x / Math.max(1, width)) * cols);
      if (idx < 2 || idx >= cols - 2) return;
      const edgeFade = Math.min(1, idx / 7, (cols - 1 - idx) / 7);
      const amount = radius * 0.22 * edgeFade;
      drift[idx] = Math.min(maxDrift, drift[idx] + amount);
      drift[idx - 1] = Math.min(maxDrift, drift[idx - 1] + amount * 0.65);
      drift[idx + 1] = Math.min(maxDrift, drift[idx + 1] + amount * 0.65);
      drift[idx - 2] = Math.min(maxDrift, drift[idx - 2] + amount * 0.25);
      drift[idx + 2] = Math.min(maxDrift, drift[idx + 2] + amount * 0.25);
    };

    const smoothDrift = () => {
      for (let i = 2; i < cols - 2; i++) {
        const avg = (drift[i - 1] + drift[i] * 2 + drift[i + 1]) * 0.25;
        drift[i] = drift[i] * 0.92 + avg * 0.08;
      }
    };

    let frame = 0;

    const render = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }

      frame++;
      ctx.clearRect(0, 0, width, totalH);

      // 1. Update & draw falling micro-snowflakes
      if (!prefersReduced) {
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.y += f.vy;
          f.x += f.vx + Math.sin(frame * 0.018 + f.phase) * 0.24;

          if (f.x < 4) f.x = width - 4;
          if (f.x > width - 4) f.x = 4;

          // Fade smoothly near the top of the sky band
          const fadeIn = Math.min(1, Math.max(0, f.y / 22));
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(235, 245, 255, ${(f.alpha * fadeIn).toFixed(3)})`;
          ctx.fill();

          const colIdx = Math.max(0, Math.min(cols - 1, Math.floor((f.x / Math.max(1, width)) * cols)));
          const landingY = baseLine - drift[colIdx];
          if (f.y >= landingY) {
            depositSnow(f.x, f.r);
            flakes[i] = spawnFlake(false);
          }
        }
        if (frame % 12 === 0) smoothDrift();
      }

      // 2. Draw organic accumulated snowdrift ridge along the top edge
      const padX = compact ? 14 : 20;
      const span = Math.max(40, width - padX * 2);
      const step = span / (cols - 1);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(padX, baseLine + 1);
      for (let i = 0; i < cols; i++) {
        const px = padX + i * step;
        const py = baseLine - drift[i];
        if (i === 0) {
          ctx.lineTo(px, py);
        } else {
          const prevX = padX + (i - 1) * step;
          const prevY = baseLine - drift[i - 1];
          const midX = (prevX + px) * 0.5;
          const midY = (prevY + py) * 0.5;
          ctx.quadraticCurveTo(prevX, prevY, midX, midY);
        }
      }
      ctx.lineTo(padX + span, baseLine + 1);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseLine - maxDrift, 0, baseLine + 2);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.94)");
      grad.addColorStop(0.55, "rgba(218, 232, 248, 0.78)");
      grad.addColorStop(1, "rgba(180, 204, 230, 0.18)");
      ctx.fillStyle = grad;
      ctx.shadowColor = "rgba(220, 238, 255, 0.45)";
      ctx.shadowBlur = 5;
      ctx.fill();
      ctx.restore();

      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [skyHeight, maxDrift, compact]);

  return (
    <>
      {/* Snowfall airspace + accumulated snowdrift ridge sitting cleanly on the top rim */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 right-0 z-30 select-none"
        style={{ bottom: "calc(100% - 3px)" }}
      />

      {/* Frosted ice-crystal corner sheen inside the frame (Antigravity-style) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden z-10"
      >
        <div
          className="absolute inset-x-0 top-0 h-[1.5px]"
          style={{
            background:
              "linear-gradient(90deg, rgba(226,240,255,0.55) 0%, rgba(255,255,255,0.22) 25%, rgba(212,175,55,0.35) 50%, rgba(255,255,255,0.22) 75%, rgba(226,240,255,0.55) 100%)",
          }}
        />
        <div
          className="absolute top-0 left-0 w-28 h-20 opacity-45"
          style={{
            background:
              "radial-gradient(ellipse at 0% 0%, rgba(225, 240, 255, 0.34) 0%, rgba(186, 214, 245, 0.12) 45%, transparent 74%)",
          }}
        />
        <div
          className="absolute top-0 right-0 w-28 h-20 opacity-45"
          style={{
            background:
              "radial-gradient(ellipse at 100% 0%, rgba(225, 240, 255, 0.34) 0%, rgba(186, 214, 245, 0.12) 45%, transparent 74%)",
          }}
        />
      </div>
    </>
  );
}
