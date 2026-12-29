// The view through the windshield. Every spoken message flies out as a comet and stays as a star.
import React, { useEffect, useRef } from 'react';

const rnd = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const smooth = (x: number, seed: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return rnd(i + seed) * (1 - u) + rnd(i + 1 + seed) * u; };
const ridge = (x: number, seed: number) => smooth(x, seed) * 0.6 + smooth(x * 2.3, seed + 50) * 0.27 + smooth(x * 5.1, seed + 90) * 0.13;

// far to near: base height, size, width, speed, top colour, bottom colour
const LAND: [number, number, number, number, string, string][] = [
    [0.80, 0.20, 0.0042, 5, '#a8475c', '#d8705a'],
    [0.88, 0.22, 0.0055, 11, '#6d2f58', '#a5465c'],
    [0.97, 0.24, 0.0072, 24, '#3a1f4a', '#64305a'],
    [1.06, 0.24, 0.0095, 48, '#170f2b', '#2b183f'],
];

const DUSK = { sky: ['#0d0b22', '#2a1845', '#7a2f5c', '#e0694f', '#ffc27a'], land: LAND.map(l => [l[4], l[5]]), sun: ['255,220,150', '255,150,90'] };
const SNOW = { sky: ['#0b1236', '#1f2c6b', '#5a5aa8', '#c98bb4', '#ffd2b0'], land: [['#8a8fcb', '#b9a9d6'], ['#7f9bd3', '#a9bfe6'], ['#a9c4ea', '#cfdff5'], ['#dfeafa', '#f4f8ff']], sun: ['255,232,206', '255,176,168'] };

export default function Sky({ spoken, snow }: { spoken: number; snow: boolean }) {
    const ref = useRef<HTMLCanvasElement>(null), count = useRef(spoken), launched = useRef(-1e9);
    useEffect(() => { if (spoken > count.current) launched.current = performance.now(); count.current = spoken; }, [spoken]);
    useEffect(() => {
        const c = ref.current!, g = c.getContext('2d')!, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        let raf = 0, w = 0, h = 0, travel = 400, before = performance.now(), back: HTMLCanvasElement | null = null;

        const look = snow ? SNOW : DUSK;
        const paintBack = () => {
            back = document.createElement('canvas'); back.width = c.width; back.height = c.height;
            const b = back.getContext('2d')!; b.scale(c.width / w, c.height / h);
            const s = b.createLinearGradient(0, 0, 0, h);
            [0, 0.32, 0.58, 0.78, 0.92].forEach((p, i) => s.addColorStop(p, look.sky[i]));
            b.fillStyle = s; b.fillRect(0, 0, w, h);
            for (let i = 0; i < 260; i++) {
                const y = rnd(i + 7) ** 1.7 * h * 0.62;
                b.globalAlpha = (0.25 + rnd(i + 900) * 0.75) * (1 - y / (h * 0.68)); b.fillStyle = rnd(i + 40) > 0.8 ? '#ffd9b0' : '#fff';
                b.beginPath(); b.arc(rnd(i) * w, y, 0.5 + rnd(i + 300) ** 5 * 1.8, 0, 7); b.fill();
            }
            b.globalAlpha = 1;
            // Ringed giant, lit from the horizon.
            const R = Math.min(h * 0.3, w * 0.13) * (snow ? 0.42 : 1), X = w * (snow ? 0.15 : 0.8), Y = h * (snow ? 0.15 : 0.36);
            const ring = (from: number, to: number) => {
                b.save(); b.translate(X, Y); b.rotate(-0.32); b.scale(1, 0.23);
                [[1.42, 0.1, '#f3c79a', 0.85], [1.62, 0.16, '#d98d74', 0.7], [1.86, 0.07, '#f3c79a', 0.45]].forEach(([r, t, k, a]) => {
                    b.globalAlpha = a as number; b.strokeStyle = k as string; b.lineWidth = R * (t as number);
                    b.beginPath(); b.arc(0, 0, R * (r as number), from, to); b.stroke();
                });
                b.restore(); b.globalAlpha = 1;
            };
            ring(Math.PI, Math.PI * 2);
            b.save(); b.beginPath(); b.arc(X, Y, R, 0, 7); b.clip();
            b.fillStyle = '#c65f56'; b.fillRect(X - R, Y - R, 2 * R, 2 * R);
            b.translate(X, Y); b.rotate(-0.32);
            for (let i = 0; i < 22; i++) {
                const y = -R + (i / 22) * 2 * R; b.fillStyle = ['#e58a66', '#b04d58', '#f0ac7c', '#8f3c58'][Math.floor(rnd(i + 3) * 4)]; b.globalAlpha = 0.55;
                b.beginPath(); b.moveTo(-R * 1.2, y);
                for (let x = -R * 1.2; x <= R * 1.2; x += R / 12) b.lineTo(x, y + Math.sin(x / R * 4 + i) * R * 0.018);
                const t = R * (0.03 + rnd(i + 60) * 0.08);
                for (let x = R * 1.2; x >= -R * 1.2; x -= R / 12) b.lineTo(x, y + t + Math.sin(x / R * 5 + i * 2) * R * 0.018);
                b.fill();
            }
            b.globalAlpha = 1; b.rotate(0.32);
            const sh = b.createRadialGradient(-R * 0.35, R * 0.5, R * 0.25, -R * 0.2, R * 0.3, R * 1.55);
            sh.addColorStop(0, 'rgba(255,214,160,.35)'); sh.addColorStop(0.45, 'rgba(60,20,60,0)'); sh.addColorStop(1, 'rgba(18,10,38,.94)');
            b.fillStyle = sh; b.fillRect(-R, -R, 2 * R, 2 * R); b.restore();
            ring(0, Math.PI);
            const M = Math.min(h * 0.036, w * 0.016);
            // Small moon and the coming sun.
            b.save(); b.translate(w * 0.72, h * 0.09); b.rotate(-0.6); b.fillStyle = '#f7dcc0'; b.beginPath();
            b.arc(0, 0, M, Math.PI / 2, Math.PI * 1.5); b.quadraticCurveTo(-M * 0.9, 0, 0, M); b.fill(); b.restore();
            const sun = b.createRadialGradient(w * 0.3, h * 0.86, 0, w * 0.3, h * 0.86, w * 0.42);
            sun.addColorStop(0, 'rgba(255,246,214,.95)'); sun.addColorStop(0.07, `rgba(${look.sun[0]},.75)`); sun.addColorStop(0.4, `rgba(${look.sun[1]},.22)`); sun.addColorStop(1, 'rgba(255,120,90,0)');
            b.fillStyle = sun; b.fillRect(0, 0, w, h);
        };
        const size = () => {
            w = c.clientWidth; h = c.clientHeight; if (!w || !h) return;
            const d = Math.min(devicePixelRatio, 2); c.width = w * d; c.height = h * d; paintBack();
        };
        const home = (i: number) => ({ x: w * (0.05 + rnd(i + 11) * 0.66), y: h * (0.06 + rnd(i + 77) * 0.3) });
        const star = (x: number, y: number, r: number, a: number) => {
            g.save(); g.translate(x, y); g.globalAlpha = a;
            const q = g.createRadialGradient(0, 0, 0, 0, 0, r * 4); q.addColorStop(0, 'rgba(255,226,160,.6)'); q.addColorStop(1, 'rgba(255,200,120,0)');
            g.fillStyle = q; g.fillRect(-r * 4, -r * 4, r * 8, r * 8); g.fillStyle = '#fff6dc'; g.beginPath();
            for (let k = 0; k < 8; k++) { const p = k * Math.PI / 4, s = k % 2 ? r * 0.3 : r * 1.5; g.lineTo(Math.sin(p) * s, -Math.cos(p) * s); }
            g.fill(); g.restore();
        };
        const draw = (now: number) => {
            raf = requestAnimationFrame(draw);
            if (!w || !h || !back) return size();
            const dt = Math.min(0.05, (now - before) / 1000); before = now;
            const t = (now - launched.current) / 1600, flying = t >= 0 && t < 1;
            if (!still) travel += dt * (flying ? 1 + 3.5 * Math.sin(t * Math.PI) : 1);
            g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(c.width / w, 0, 0, c.height / h, 0, 0);
            const n = count.current;
            for (let i = Math.max(0, n - 60); i < n - (flying ? 1 : 0); i++) { const p = home(i); star(p.x, p.y, 4 + rnd(i) * 3, 0.8 + (still ? 0 : 0.2 * Math.sin(now / 900 + i))); }
            if (flying) {
                const e = 1 - (1 - t) ** 3, p = home(n - 1), sx = w * 0.5, sy = h * 0.9;
                for (let k = 24; k >= 0; k--) { const q = Math.max(0, e - k * 0.012); star(sx + (p.x - sx) * q, sy + (p.y - sy) * q - Math.sin(q * Math.PI) * h * 0.18, (1 - k / 25) * 8, (1 - k / 25) ** 2); }
            }
            LAND.forEach(([base, amp, wide, speed], i) => {
                if (snow) speed = 0; // the snowball fight stands still, so nothing pulls the eyes away
                const [top, low] = look.land[i];
                const f = g.createLinearGradient(0, h * (base - amp), 0, h); f.addColorStop(0, top); f.addColorStop(1, low);
                g.fillStyle = f; g.beginPath(); g.moveTo(0, h);
                for (let x = 0; x <= w + 5; x += 5) g.lineTo(x, h * (base - amp * ridge((x + travel * speed) * wide * 640 / Math.max(h, 320), i * 200)));
                g.lineTo(w, h); g.fill();
            });
            if (snow) for (let i = 0; i < 70; i++) {
                const s = 0.4 + rnd(i + 5) * 0.9, y = (rnd(i) * h + (still ? 0 : now * 0.018 * s)) % h;
                g.globalAlpha = 0.35 + s * 0.3; g.fillStyle = '#fff'; g.beginPath(); g.arc((rnd(i + 31) * w + Math.sin(now / 2600 + i) * 14) % w, y, s * 1.9, 0, 7); g.fill(); g.globalAlpha = 1;
            }
        };
        const o = new ResizeObserver(size); o.observe(c); size(); raf = requestAnimationFrame(draw);
        return () => { cancelAnimationFrame(raf); o.disconnect(); };
    }, [snow]);
    return <canvas ref={ref} className="sky" aria-hidden="true" />;
}
