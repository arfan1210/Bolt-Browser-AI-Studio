import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useBolt } from '../state/BoltContext';

// Faithful port of BoltEggActivity.kt (Bolt Dash — infinite RNG one-tap dodger)
interface Bar {
  x: number;
  gapTop: number;
  gapBot: number;
  w: number;
  scored: boolean;
}

const BOLT_POLY: [number, number][] = [
  [0.05, -1.0],
  [-0.52, 0.08],
  [-0.1, 0.08],
  [-0.34, 1.0],
  [0.52, -0.12],
  [0.1, -0.12],
];

export function BoltDashModal() {
  const { dashOpen, setDashOpen, prefs, updatePrefs } = useBolt();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!dashOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gravity = 1180;
    const flapV = -480;
    const speed0 = 205;
    const playerR = 15;

    let started = false;
    let dead = false;
    let score = 0;
    let best = prefs.eggBest;
    let width = 420;
    let height = 560;
    let titleH = height * 0.12;
    let py = height * 0.44;
    let vy = 0;
    let lastT = performance.now();
    let raf = 0;
    const bars: Bar[] = [];

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      return {
        bg: cs.getPropertyValue('--bolt-surface').trim() || '#1A1A22',
        bar: cs.getPropertyValue('--bolt-text-dim').trim() || '#9A9AA8',
        bolt: cs.getPropertyValue('--bolt-accent').trim() || '#3E8BFF',
        text: cs.getPropertyValue('--bolt-text').trim() || '#EDEDF2',
        dim: cs.getPropertyValue('--bolt-text-dim').trim() || '#9A9AA8',
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      width = Math.max(280, rect.width);
      height = Math.max(360, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      titleH = height * 0.12;
      if (!started && !dead) py = height * 0.44;
    };

    const maybeSpawn = () => {
      let right = bars.length === 0 ? width + 40 : bars[bars.length - 1].x + bars[bars.length - 1].w;
      const horizon = width + 80;
      while (right < horizon) {
        const spacing = 235 + Math.random() * 140;
        const bw = 64 + Math.random() * 22;
        const gap = Math.min(height - titleH - 80, 190 + Math.random() * 75);
        const top = titleH + 26 + Math.random() * Math.max(1, height - titleH - gap - 60);
        const x = right + spacing;
        bars.push({ x, gapTop: top, gapBot: top + gap, w: bw, scored: false });
        right = x + bw;
      }
    };

    const resetRun = () => {
      started = false;
      dead = false;
      score = 0;
      py = height * 0.44;
      vy = 0;
      bars.length = 0;
      maybeSpawn();
      lastT = performance.now();
    };

    const die = () => {
      dead = true;
      if (score > best) {
        best = score;
        updatePrefs({ eggBest: best });
      }
    };

    const tap = () => {
      if (dead) resetRun();
      if (!started) {
        started = true;
        lastT = performance.now();
      }
      vy = flapV;
    };

    const draw = () => {
      const c = readColors();
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, width, height);

      // Obstacles
      ctx.fillStyle = c.bar;
      for (const b of bars) {
        if (b.x > width || b.x + b.w < 0) continue;
        ctx.beginPath();
        ctx.roundRect(b.x, titleH, b.w, Math.max(0, b.gapTop - titleH), 10);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(b.x, b.gapBot, b.w, Math.max(0, height - b.gapBot), 10);
        ctx.fill();
      }

      // Bolt silhouette
      const px = width * 0.3;
      const angle = Math.min(38, Math.max(-38, vy / 10)) * (Math.PI / 180);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.beginPath();
      const s = playerR * 1.25;
      BOLT_POLY.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x * s, y * s);
        else ctx.lineTo(x * s, y * s);
      });
      ctx.closePath();
      ctx.fillStyle = c.bolt;
      ctx.fill();
      ctx.restore();

      // Score
      ctx.textAlign = 'center';
      ctx.fillStyle = c.text;
      ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(String(score), width / 2, titleH * 0.7);
      if (best > 0) {
        ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = c.dim;
        ctx.fillText(`Best: ${best}`, width / 2, titleH * 0.98);
      }

      if (!started || dead) {
        ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = c.text;
        ctx.fillText(dead ? 'Tap or press Space to retry' : 'Tap or press Space to start', width / 2, height * 0.6);
        if (dead) {
          ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = c.dim;
          ctx.fillText('Bolt Dash', width / 2, height * 0.6 + 24);
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0, (now - lastT) / 1000));
      lastT = now;
      if (started && !dead) {
        vy += gravity * dt;
        py += vy * dt;
        for (const b of bars) b.x -= speed0 * dt;
        while (bars.length > 0 && bars[0].x + bars[0].w < -20) bars.shift();
        maybeSpawn();
        const px = width * 0.3;
        for (const b of bars) {
          if (!b.scored && b.x + b.w < px) {
            b.scored = true;
            score++;
          }
        }
        if (py - playerR < titleH || py + playerR > height) die();
        else {
          for (const b of bars) {
            if (px + playerR < b.x || px - playerR > b.x + b.w) continue;
            if (py - playerR < b.gapTop || py + playerR > b.gapBot) {
              die();
              break;
            }
          }
        }
      }
      draw();
      raf = requestAnimationFrame(tick);
    };

    resize();
    resetRun();
    window.addEventListener('resize', resize);
    const onPointerDown = () => tap();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        tap();
      } else if (e.key === 'Escape') {
        setDashOpen(false);
      }
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [dashOpen, prefs.eggBest, setDashOpen, updatePrefs]);

  if (!dashOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="bolt-surface relative flex h-[min(580px,86vh)] w-full max-w-md flex-col overflow-hidden">
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{ borderColor: 'var(--bolt-outline)' }}
        >
          <span className="text-sm font-semibold" style={{ color: 'var(--bolt-text)' }}>
            Bolt Dash
          </span>
          <button
            type="button"
            onClick={() => setDashOpen(false)}
            aria-label="Close game"
            className="bolt-btn-ghost flex h-9 w-9 items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <canvas ref={canvasRef} className="block h-full w-full cursor-pointer touch-none" />
      </div>
    </div>
  );
}
