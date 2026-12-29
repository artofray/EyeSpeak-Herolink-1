import test from 'node:test';
import assert from 'node:assert/strict';
import { START, message, predict, press, tiles } from '../src/simple/board.ts';
import { IDLE, dwell, features, fit, look } from '../src/simple/gaze.ts';
import { HZ, QUIET, SONGS, finished, nextSong, strike, wanted } from '../src/simple/songs.ts';

const run = (...labels) => labels.reduce((b, l) => {
    const t = tiles(b).find(t => t?.label === l);
    assert.ok(t, `no key "${l}" on ${b.screen}`);
    return press(b, t);
}, START);

test('builds a sentence from words, letters and a suggestion', () => {
    const b = run('I', 'WANT', 'LETTERS', 'A B C D E', 'A', 'K L M N O', 'BACK', 'P Q R S T', 'P', 'APPLE', 'SPEAK');
    assert.equal(message(b), 'I WANT APPLE'); assert.equal(b.spoken, true);
});
test('after speaking, the next pick starts a new message, and SPEAK can repeat', () => {
    assert.equal(message(run('YES', 'SPEAK', 'NO')), 'NO');
    assert.equal(message(run('YES', 'SPEAK', 'SPEAK')), 'YES');
});
test('letters typed without a suggestion are kept as typed', () => {
    assert.equal(message(run('LETTERS', 'P Q R S T', 'R', 'BACK', 'YES')), 'R YES');
    assert.equal(message(run('LETTERS', 'P Q R S T', 'R', 'NEXT WORD', 'A B C D E', 'A')), 'R A');
});
test('undo removes one letter, then one word', () => {
    assert.equal(message(run('I', 'LETTERS', 'A B C D E', 'A', 'UNDO', 'UNDO')), '');
});
test('every screen has 12 places and unique keys, and every letter can be reached', () => {
    const letters = new Set();
    for (const s of ['home', 'words', 'help', 'letters', ...['ABCDE', 'FGHIJ', 'KLMNO', 'PQRST', 'UVWXYZ'].map(g => 'letters:' + g)]) {
        const t = tiles({ ...START, screen: s, spelling: 'S' }); assert.equal(t.length, 12, s);
        const ids = t.filter(Boolean).map(x => x.id); assert.equal(new Set(ids).size, ids.length, s);
        t.filter(x => x?.kind === 'letter').forEach(x => letters.add(x.label));
    }
    assert.equal(letters.size, 26);
});
test('suggestions always start with the child’s own letters', () => {
    for (const s of ['A', 'HE', 'TH', 'Q']) for (const w of predict(s)) assert.ok(w.startsWith(s));
});
test('a look must be held, picks once, and survives a short wobble', () => {
    let d = IDLE, picks = 0;
    const go = (id, ms) => { for (let t = 0; t < ms; t += 20) { const r = dwell(d, id, 20, 1500); d = r.next; picks += r.pick; } };
    go('a', 1400); assert.equal(picks, 0); go('b', 100); go('a', 200); assert.equal(picks, 1);
    go('a', 9000); assert.equal(picks, 1, 'staring must not repeat');
    go(null, 400); go('a', 1600); assert.equal(picks, 2);
    go('b', 1000); go(null, 400); go('b', 1000); assert.equal(picks, 2, 'looking away resets');
});

test('songs: the right note moves on, a wrong one costs nothing, and every tune can be finished', () => {
    for (let song = 0; song < SONGS.length; song++) {
        let p = { ...QUIET, song };
        for (const n of SONGS[song].notes) { assert.equal(wanted(p), n); const at = p.at; p = strike(p, (n + 1) % 8); assert.equal(p.at, at); p = strike(p, n); assert.equal(p.at, at + 1); }
        assert.ok(finished(p)); assert.equal(wanted(p), -1);
    }
    assert.equal(SONGS.reduce(p => nextSong(p), nextSong(QUIET)).song, -1, 'after the last song comes free play');
    assert.ok(SONGS.every(s => s.notes.every(n => HZ[n])));
});

// A made-up face whose eyes turn towards a screen point, with camera noise and small head sway.
let seed = 1; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, noise = s => (rand() + rand() + rand() - 1.5) * s;
function faceAt(x, y, n) {
    const p = Array.from({ length: 478 }, () => ({ x: .5, y: .5 })), hx = .5 + noise(.01), hy = .45 + noise(.01), yaw = -(x - .5) * .02, set = (i, a, b) => (p[i] = { x: hx + a + noise(n), y: hy + b + noise(n) });
    for (const [o, i, t, b, r, c] of [[33, 133, 159, 145, 468, -.05], [263, 362, 386, 374, 473, .05]]) {
        const s = Math.sign(c); set(o, c + s * .02, 0); set(i, c - s * .02, 0); set(t, c, -.012 + (y - .5) * .006); set(b, c, .012); set(r, c - (x - .5) * .018, (y - .5) * .012);
    }
    set(1, yaw, .08); return features(p, 16 / 9);
}
const DOTS = [.12, .5, .88].flatMap(y => [.12, .5, .88].map(x => [x, y]));
const samples = n => DOTS.flatMap(([x, y]) => Array.from({ length: 35 }, () => ({ f: faceAt(x, y, n), x, y })));
test('calibration learns where a simulated child is looking, including mirrored cameras', () => {
    const s = samples(.0003), m = fit(s);
    const hits = s.filter(q => { const g = look(m, faceAt(q.x, q.y, .0003)); return Math.abs(g.x - q.x) < .125 && Math.abs(g.y - q.y) < .11; }).length;
    assert.ok(hits / s.length > .9, `${hits}/${s.length}`);
    for (const [x, y] of [[.3, .4], [.7, .8], [.5, .5]]) { const g = look(m, faceAt(x, y, 0)); assert.ok(Math.hypot(g.x - x, g.y - y) < .1, `${g.x},${g.y}`); }
});
test('if the camera learns nothing, the pointer sits still instead of guessing', () => {
    const m = fit(samples(.0003).map(q => ({ ...q, f: faceAt(.5, .5, .0003) })));
    for (const [x, y] of DOTS) { const g = look(m, faceAt(.5, .5, .0003)); assert.ok(Math.hypot(g.x - .5, g.y - .5) < .3); }
});
