import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

interface Star {
  x: number;
  y: number;
  r: number;
  baseAlpha: number;
  phase: number;
  speed: number;
  color: string;
  glint: boolean;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
  thickness: number;
  hue: string;
}

export function RealisticStarfieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let animId = 0;

    const starColors = ['#ffffff', '#e0f2fe', '#e0e7ff', '#fef3c7'];
    const stars: Star[] = Array.from({ length: 135 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.6 + Math.random() * 1.5,
      baseAlpha: 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 2.2,
      color: starColors[Math.floor(Math.random() * starColors.length)],
      glint: Math.random() > 0.88,
    }));

    const meteors: Meteor[] = [];
    let nextMeteorAt = performance.now() + 900;

    const spawnMeteor = () => {
      const fromRight = Math.random() > 0.35;
      const startX = fromRight
        ? width * (0.35 + Math.random() * 0.65)
        : width * (0.05 + Math.random() * 0.45);
      const startY = -20 + Math.random() * (height * 0.35);
      const angle = fromRight
        ? Math.PI * (0.68 + Math.random() * 0.14)
        : Math.PI * (0.18 + Math.random() * 0.14);
      const speed = 950 + Math.random() * 650; // px/s
      meteors.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 110 + Math.random() * 130,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45,
        thickness: 1.4 + Math.random() * 1.3,
        hue: Math.random() > 0.3 ? '186, 230, 253' : '253, 230, 138',
      });
    };

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      for (const s of stars) {
        s.x = Math.random() * width;
        s.y = Math.random() * height;
      }
    };
    window.addEventListener('resize', onResize);

    let prev = performance.now();
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const t = now / 1000;

      ctx.clearRect(0, 0, width, height);

      // Twinkling stars
      for (const s of stars) {
        const twinkle = shouldReduceMotion
          ? 1
          : 0.45 + 0.55 * Math.sin(t * s.speed + s.phase);
        const alpha = s.baseAlpha * twinkle;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.glint && twinkle > 0.82) {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 0.6;
          ctx.globalAlpha = alpha * 0.55;
          const arm = s.r * 3.4;
          ctx.beginPath();
          ctx.moveTo(s.x - arm, s.y);
          ctx.lineTo(s.x + arm, s.y);
          ctx.moveTo(s.x, s.y - arm);
          ctx.lineTo(s.x, s.y + arm);
          ctx.stroke();
        }
      }

      // Realistic shooting stars
      if (!shouldReduceMotion) {
        if (now >= nextMeteorAt) {
          spawnMeteor();
          nextMeteorAt = now + 1800 + Math.random() * 2800;
        }

        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.life += dt;
          if (m.life >= m.maxLife) {
            meteors.splice(i, 1);
            continue;
          }
          m.x += m.vx * dt;
          m.y += m.vy * dt;

          const progress = m.life / m.maxLife;
          const envelope =
            progress < 0.18
              ? progress / 0.18
              : 1 - (progress - 0.18) / 0.82;

          const speedMag = Math.hypot(m.vx, m.vy);
          const dx = -(m.vx / speedMag) * m.length;
          const dy = -(m.vy / speedMag) * m.length;

          const grad = ctx.createLinearGradient(m.x, m.y, m.x + dx, m.y + dy);
          grad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * envelope})`);
          grad.addColorStop(0.22, `rgba(${m.hue}, ${0.75 * envelope})`);
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');

          ctx.globalAlpha = 1;
          ctx.strokeStyle = grad;
          ctx.lineWidth = m.thickness;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x + dx, m.y + dy);
          ctx.stroke();

          // Bright coma head
          const headGlow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.thickness * 4.2);
          headGlow.addColorStop(0, `rgba(255, 255, 255, ${0.95 * envelope})`);
          headGlow.addColorStop(0.4, `rgba(${m.hue}, ${0.5 * envelope})`);
          headGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = headGlow;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.thickness * 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, [shouldReduceMotion]);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-0" />;
}
