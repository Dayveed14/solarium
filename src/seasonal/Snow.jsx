import { useEffect, useRef } from 'react';

// Falling snow on one canvas laid over the page. It ignores clicks, stops while the tab is hidden,
// and is not drawn at all for people who ask their device for less motion.
export default function Snow() {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let w = 0; let h = 0; let flakes = []; let raf = 0; let last = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const make = (anywhere) => ({
      x: Math.random() * w, y: anywhere ? Math.random() * h : -10,
      r: 1 + Math.random() * 2.6, v: 24 + Math.random() * 46, sway: Math.random() * Math.PI * 2, swayV: 0.4 + Math.random() * 0.9, a: 0.5 + Math.random() * 0.45,
    });
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const want = Math.round(Math.min(140, Math.max(40, w / 11)));
      while (flakes.length < want) flakes.push(make(true));
      flakes.length = want;
    };
    const frame = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.v * dt; f.sway += f.swayV * dt; f.x += Math.sin(f.sway) * 18 * dt;
        if (f.y > h + 6) Object.assign(f, make(false));
        if (f.x < -8) f.x = w + 8; else if (f.x > w + 8) f.x = -8;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        // a faint blue rim keeps the flakes visible on the white pages too
        ctx.fillStyle = `rgba(255,255,255,${f.a})`; ctx.shadowColor = 'rgba(80,120,170,0.55)'; ctx.shadowBlur = 3; ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', onVisibility); };
  }, []);

  return <canvas ref={ref} className="festive-snow" aria-hidden="true" />;
}
