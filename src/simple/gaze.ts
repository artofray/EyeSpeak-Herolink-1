// Turns face points into a place on the screen, learned from calibration.
type P = { x: number; y: number };
export type Sample = { f: number[]; x: number; y: number };
export type Model = { mean: number[]; sd: number[]; wx: number[]; wy: number[] };

const mid = (a: P, b: P): P => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

/** Where the irises sit in the eyes, plus which way the head points. aspect = video width / height. */
export function features(raw: P[], aspect: number): number[] {
    const at = (i: number): P => ({ x: raw[i].x * aspect, y: raw[i].y });
    const eye = (outer: number, inner: number, top: number, bottom: number, iris: number) => {
        const w = dist(at(outer), at(inner)) || 1e-6, c = mid(at(outer), at(inner)), i = at(iris);
        return [(i.x - c.x) / w, (i.y - c.y) / w, dist(at(top), at(bottom)) / w];
    };
    const l = eye(33, 133, 159, 145, 468), r = eye(263, 362, 386, 374, 473);
    const eyes = mid(at(33), at(263)), span = dist(at(33), at(263)) || 1e-6, nose = at(1);
    return [...l.map((v, i) => (v + r[i]) / 2), (nose.x - eyes.x) / span, (nose.y - eyes.y) / span, eyes.x, eyes.y];
}

function solve(A: number[][], b: number[]): number[] {
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
        let p = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
        [M[c], M[p]] = [M[p], M[c]];
        for (let r = 0; r < n; r++) if (r !== c) {
            const k = M[r][c] / M[c][c];
            for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j];
        }
    }
    return M.map((r, i) => r[n] / r[i]);
}

/** Ridge regression: the plainest fit that stays steady with only nine calibration dots. */
export function fit(samples: Sample[]): Model {
    const n = samples[0].f.length, N = samples.length;
    const mean = Array.from({ length: n }, (_, i) => samples.reduce((s, q) => s + q.f[i], 0) / N);
    // The floor stops tiny camera noise in a still head from being blown up into a signal.
    const sd = mean.map((m, i) => Math.max(0.01, Math.sqrt(samples.reduce((s, q) => s + (q.f[i] - m) ** 2, 0) / N)));
    const rows = samples.map(q => [1, ...q.f.map((v, i) => (v - mean[i]) / sd[i])]);
    const A = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) =>
        rows.reduce((s, r) => s + r[i] * r[j], 0) / N + (i === j && i > 0 ? 0.02 : 0)));
    const weights = (k: 'x' | 'y') => solve(A, A.map((_, i) => rows.reduce((s, r, q) => s + r[i] * samples[q][k], 0) / N));
    return { mean, sd, wx: weights('x'), wy: weights('y') };
}

export function look(m: Model, f: number[]): P {
    const row = [1, ...f.map((v, i) => (v - m.mean[i]) / m.sd[i])];
    const dot = (w: number[]) => w.reduce((s, v, i) => s + v * row[i], 0);
    return { x: dot(m.wx), y: dot(m.wy) };
}

export type Dwell = { id: string | null; ms: number; done: boolean; away: number };
export const IDLE: Dwell = { id: null, ms: 0, done: false, away: 0 };
const WOBBLE = 200; // ms the gaze may slip off a tile without losing progress

/** Hold your look on a tile to pick it. It is picked once; look away before picking it again. */
export function dwell(d: Dwell, id: string | null, dt: number, hold: number): { next: Dwell; pick: boolean } {
    if (id !== d.id) {
        const away = d.away + dt;
        if (d.id && away < WOBBLE) return { next: { ...d, away }, pick: false };
        return { next: { ...IDLE, id }, pick: false };
    }
    if (!id || d.done) return { next: { ...d, away: 0 }, pick: false };
    const ms = d.ms + dt, done = ms >= hold;
    return { next: { id, ms, done, away: 0 }, pick: done };
}
