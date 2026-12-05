"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/**
 * Gateway Flow — dotted bezier paths flowing in from the left and right edges
 * and converging in the centre, with a particle travelling along each path and
 * a ripple that pushes particles away where the user taps.
 *
 * Native, performance-first rebuild of the "Gateway Flow" effect (the original
 * embeds a whole page in an iframe and loads Tailwind CDN, GSAP, Iconify and
 * Google Fonts). Here:
 *  - the dashed paths are drawn ONCE to an offscreen canvas and blitted, so each
 *    frame only draws the small moving particles;
 *  - rendering pauses when the canvas is off screen or the tab is hidden;
 *  - resolution is capped (DPR ≤ 2) and sizes follow the parent element;
 *  - prefers-reduced-motion shows the paths without movement.
 */
export type GatewayFlowProps = {
  /** Animation speed multiplier. */
  speed?: number;
  /** Number of paths (left + right combined). */
  paths?: number;
  /** Path dot colour (any CSS colour). */
  lineColor?: string;
  /** Particle colour (any CSS colour). */
  particleColor?: string;
  /** Particle size in CSS px. */
  particleSize?: number;
  /** Overall opacity of the effect. */
  opacity?: number;
  /** React to taps/clicks with a ripple. */
  interactive?: boolean;
  className?: string;
  style?: CSSProperties;
};

type Path = { isLeft: boolean; startY: number; t: number; speed: number };
type Ripple = { x: number; y: number; radius: number; life: number };

function bezier(t: number, a: number, b: number, c: number, d: number) {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
}

export default function GatewayFlow({
  speed = 1,
  paths: pathCount = 40,
  lineColor = "rgba(255, 255, 255, 0.35)",
  particleColor = "rgba(255, 255, 255, 0.75)",
  particleSize = 3,
  opacity = 1,
  interactive = true,
  className,
  style,
}: GatewayFlowProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const linesLayer = document.createElement("canvas");
    const linesCtx = linesLayer.getContext("2d")!;

    let width = 0;
    let height = 0;
    let paths: Path[] = [];
    let ripples: Ripple[] = [];

    const geometry = (p: Path) => {
      const cx = width / 2;
      const cy = height / 2;
      return {
        x0: p.isLeft ? 0 : width, y0: p.startY,
        x1: p.isLeft ? cx * 0.5 : width - cx * 0.5, y1: p.startY,
        x2: p.isLeft ? cx * 0.8 : width - cx * 0.8, y2: cy,
        x3: cx, y3: cy,
      };
    };

    // Draw all dashed paths once; frames just copy this layer.
    const drawLines = () => {
      linesCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      linesCtx.clearRect(0, 0, width, height);
      linesCtx.strokeStyle = lineColor;
      linesCtx.lineWidth = 1.2;
      linesCtx.setLineDash([1, 4]);
      for (const p of paths) {
        const g = geometry(p);
        linesCtx.beginPath();
        linesCtx.moveTo(g.x0, g.y0);
        linesCtx.bezierCurveTo(g.x1, g.y1, g.x2, g.y2, g.x3, g.y3);
        linesCtx.stroke();
      }
      linesCtx.setLineDash([]);
    };

    const setup = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      for (const c of [canvas, linesLayer]) {
        c.width = Math.round(width * dpr);
        c.height = Math.round(height * dpr);
      }
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const previous = paths;
      paths = Array.from({ length: pathCount }, (_, i) => ({
        isLeft: i % 2 === 0,
        startY: (i / pathCount) * height * 1.4 - height * 0.2,
        t: previous[i]?.t ?? Math.random(),
        speed: previous[i]?.speed ?? 0.0015 + Math.random() * 0.002,
      }));
      drawLines();
    };

    const drawFrame = (advance: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(linesLayer, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      for (const r of ripples) {
        r.radius += 15 * advance;
        r.life -= 0.015 * advance;
      }
      ripples = ripples.filter((r) => r.life > 0);

      ctx.fillStyle = particleColor;
      const half = particleSize / 2;
      for (const p of paths) {
        p.t += p.speed * speed * advance;
        if (p.t > 1) p.t -= 1;
        const g = geometry(p);
        let x = bezier(p.t, g.x0, g.x1, g.x2, g.x3);
        let y = bezier(p.t, g.y0, g.y1, g.y2, g.y3);
        for (const r of ripples) {
          const dx = x - r.x;
          const dy = y - r.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < r.radius + 120 && dist > r.radius - 120) {
            const force = (1 - Math.abs(dist - r.radius) / 120) * r.life;
            x += (dx / dist) * force * 80;
            y += (dy / dist) * force * 80;
          }
        }
        ctx.fillRect(x - half, y - half, particleSize, particleSize);
      }
    };

    setup();
    drawFrame(0);

    let rafId = 0;
    let last = 0;
    let onScreen = true;
    const loop = (now: number) => {
      rafId = 0;
      // advance is in "60fps frames", so speed is the same at any frame rate
      const advance = last ? Math.min((now - last) / (1000 / 60), 3) : 1;
      last = now;
      drawFrame(advance);
      if (onScreen && !document.hidden) rafId = requestAnimationFrame(loop);
    };
    const sync = () => {
      const run = !reduceMotion && onScreen && !document.hidden;
      if (run && !rafId) {
        last = 0;
        rafId = requestAnimationFrame(loop);
      } else if (!run && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    io.observe(canvas);
    document.addEventListener("visibilitychange", sync);

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        setup();
        drawFrame(0);
      }, 120);
    });
    ro.observe(host);

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      ripples.push({ x, y, radius: 0, life: 1 });
    };
    if (interactive && !reduceMotion) window.addEventListener("pointerdown", onPointer, { passive: true });

    sync();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(resizeTimer);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [speed, pathCount, lineColor, particleColor, particleSize, interactive]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ display: "block", pointerEvents: "none", opacity, ...style }}
    />
  );
}
