"use client";
import { useEffect, useRef } from "react";

type Props = { count?: number; className?: string; seed?: number };
export default function Constellation({ count = 170, className, seed = 27 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const context = el.getContext("2d");
    if (!context) return;
    const ctx: CanvasRenderingContext2D = context;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, frame = 0, visible = false, destroyed = false;
    const start = performance.now();
    let state = seed >>> 0;
    const rand = () => { state = (1664525 * state + 1013904223) >>> 0; return state / 4294967296; };
    const pts = Array.from({ length: count }, (_, i) => {
      const z = rand() * 2 - 1, theta = rand() * Math.PI * 2, r = Math.sqrt(1 - z * z);
      const cluster = i % 23 === 0, spread = cluster ? .86 : 1;
      return { x: Math.cos(theta) * r * spread, y: Math.sin(theta) * r * spread, z, bright: cluster || i % 47 === 0, ember: i % 39 === 0, size: cluster ? 1.55 + rand() * 1.2 : .55 + rand() * .65, phase: rand() * 6.28 };
    });
    const schedule = () => {
      if (!frame && visible && !document.hidden && !destroyed) frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      const rect = el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = rect.width; h = rect.height; el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); schedule();
    };
    function draw(now: number) {
      frame = 0;
      if (!visible || document.hidden || destroyed) return;
      ctx.clearRect(0, 0, w, h);
      const time = reduced ? 0 : (now - start) / 1000, rot = time * .02;
      const scale = Math.min(w, h) * .43, ox = w * .52, oy = h * .49;
      const points = pts.map(p => {
        const x = p.x * Math.cos(rot) - p.z * Math.sin(rot), z = p.x * Math.sin(rot) + p.z * Math.cos(rot);
        const perspective = 1 / (1.5 - z * .35), pulse = reduced ? 1 : .86 + Math.sin(time * .48 + p.phase) * .14;
        return { x: ox + x * scale * perspective, y: oy + p.y * scale * perspective, z, p, pulse, alpha: Math.max(.14, .7 + z * .25) };
      });
      ctx.lineWidth = .65;
      for (let i = 0; i < points.length; i++) if (points[i].p.bright) {
        let links = 0;
        for (let j = i + 1; j < points.length && links < 2; j++) if (points[j].p.bright) {
          const dx = points[i].x - points[j].x, dy = points[i].y - points[j].y, d = Math.hypot(dx, dy);
          if (d < scale * .28) { ctx.strokeStyle = `rgba(245,245,247,${.1 * Math.min(points[i].alpha, points[j].alpha)})`; ctx.beginPath(); ctx.moveTo(points[i].x, points[i].y); ctx.lineTo(points[j].x, points[j].y); ctx.stroke(); links++; }
        }
      }
      for (const q of points) {
        if (q.z < -.65 && !q.p.bright) continue;
        const r = q.p.size * q.pulse * (q.p.bright ? 1.35 : 1);
        ctx.beginPath(); ctx.fillStyle = q.p.ember ? `rgba(255,138,76,${q.alpha})` : `rgba(245,245,247,${q.alpha * (q.p.bright ? 1 : .62)})`; ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.fill();
        if (q.p.bright) { ctx.beginPath(); ctx.fillStyle = q.p.ember ? `rgba(255,90,31,${.12 * q.alpha})` : `rgba(255,255,255,${.09 * q.alpha})`; ctx.arc(q.x, q.y, r * 4, 0, Math.PI * 2); ctx.fill(); }
      }
      if (!reduced) schedule();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    });
    io.observe(el);
    resize();
    const onVisibility = () => {
      if (!document.hidden && visible) schedule();
      else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      destroyed = true;
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [count, seed]);
  return <canvas ref={canvas} className={className ?? "constellation"} aria-hidden="true" />;
}
