import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  stroke: boolean;
  angle: number;
  spin: number;
  tilt: number;
  tiltSpeed: number;
  life: number;
  maxLife: number;
}

const PALETTE = ['#2440E6', '#FFE14D', '#0B7A44', '#FFFFFF', '#14161F'];

/**
 * Paper-and-Ink Confetti Burst — physical paper slips & print dots (zero emoji/rainbow slop).
 * Runs on <canvas>, pointer-events: none, ~1.7s duration, skipped on prefers-reduced-motion.
 */
export function PaperConfetti({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    if (
      typeof window === 'undefined' ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.min(window.innerWidth, 430);
    const height = Math.min(window.innerHeight, 560);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const originX = width * 0.5;
    const originY = 128;

    const particles: Particle[] = Array.from({ length: 46 }, (_, i) => {
      const spread = (Math.random() - 0.5) * Math.PI * 1.15;
      const speed = 4.2 + Math.random() * 6.8;
      const color = PALETTE[i % PALETTE.length];
      return {
        x: originX + (Math.random() - 0.5) * 40,
        y: originY + (Math.random() - 0.5) * 16,
        vx: Math.sin(spread) * speed,
        vy: -Math.abs(Math.cos(spread)) * speed - 1.5,
        w: 6 + Math.random() * 5,
        h: 4 + Math.random() * 6,
        color,
        stroke: color === '#FFFFFF',
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.24,
        tilt: Math.random() * Math.PI,
        tiltSpeed: 0.1 + Math.random() * 0.14,
        life: 0,
        maxLife: 72 + Math.floor(Math.random() * 34),
      };
    });

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      let alive = 0;

      for (const p of particles) {
        p.life += 1;
        if (p.life > p.maxLife) continue;
        alive += 1;

        p.vx *= 0.975; // crisp air drag
        p.vy = p.vy * 0.985 + 0.24; // gravity
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.spin;
        p.tilt += p.tiltSpeed;

        const progress = p.life / p.maxLife;
        const alpha = progress > 0.68 ? Math.max(0, 1 - (progress - 0.68) / 0.32) : 1;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        if (p.stroke) {
          ctx.strokeStyle = '#14161F';
          ctx.lineWidth = 1;
          ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      if (alive > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: '50%',
        transform: 'translateX(-50%)',
        width: '100%',
        maxWidth: 'var(--pk-max-width)',
        height: 560,
        pointerEvents: 'none',
        zIndex: 65,
      }}
    />
  );
}
