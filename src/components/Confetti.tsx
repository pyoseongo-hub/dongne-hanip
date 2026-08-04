import { useEffect, useRef } from 'react';
import { PLAYER_COLORS } from '../game/types';

/** 우승 폭죽. 라이브러리 없이 캔버스로 직접 뿌린다(앱 용량 0). */
export function Confetti({ seconds = 3 }: { seconds?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = (canvas.width = canvas.clientWidth * dpr);
    const h = (canvas.height = canvas.clientHeight * dpr);
    const colors = [...PLAYER_COLORS, '#FFD600'];

    const bits = Array.from({ length: 90 }, () => ({
      x: Math.random() * w,
      y: -Math.random() * h * 0.5,
      vx: (Math.random() - 0.5) * 2.4 * dpr,
      vy: (1.6 + Math.random() * 2.6) * dpr,
      size: (5 + Math.random() * 7) * dpr,
      spin: (Math.random() - 0.5) * 0.3,
      angle: Math.random() * Math.PI,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let raf = 0;
    const until = Date.now() + seconds * 1000;

    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      for (const b of bits) {
        b.x += b.vx;
        b.y += b.vy;
        b.angle += b.spin;
        if (b.y > h + 20) {
          b.y = -20;
          b.x = Math.random() * w;
        }
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
        ctx.restore();
      }
      if (Date.now() < until) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(frame);

    return () => cancelAnimationFrame(raf);
  }, [seconds]);

  return <canvas ref={ref} className="confetti" aria-hidden />;
}
