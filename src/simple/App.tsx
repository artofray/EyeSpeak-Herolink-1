import React, { useCallback, useEffect, useRef, useState } from 'react';
import { START, message, press, tiles, type Board, type Tile } from './board';
import { IDLE, dwell, fit, look, type Model, type Sample } from './gaze';
import { startCamera, type Face } from './camera';
import { chime, localVoices, note as strikeNote, say, splat, wakeSound } from './voice';
import Sky from './Sky';
import Piano from './Piano';
import Ship from './Ship';
import { HZ, QUIET, finished, nextSong, strike, wanted } from './songs';
import { Hill, Mound, Puff, Yeti } from './Snow';

type Stage = 'setup' | 'starting' | 'face' | 'dots' | 'game' | 'result' | 'piano' | 'board';
const DOTS = [[.5, .5], [.12, .12], [.5, .12], [.88, .12], [.88, .5], [.88, .88], [.5, .88], [.12, .88], [.12, .5]];
const ROUNDS = 10, AIM = 700, HIDE = 6000, THROW = 1100; // snowball fight: throws, hold ms, yeti hides after ms, throw animation ms
const TOUCH = 280, AGAIN = 420; // ice piano: ms of looking before a key sounds, and before a wanted note repeats
const TALK = 11; // the last place in the snow is always the way to the talking board
const SETTLE = 900, RECORD = 1300; // ms at each dot
const saved = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const keep = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };

export default function App() {
    const [stage, setStage] = useState<Stage>('setup');
    const [board, setBoard] = useState<Board>(START);
    const [charge, setCharge] = useState<{ id: string | null; p: number }>({ id: null, p: 0 });
    const [locked, setLocked] = useState<string | null>(null);
    const [spoken, setSpoken] = useState(0);
    const [note, setNote] = useState('');
    const [faceSeen, setFaceSeen] = useState(false);
    const [dot, setDot] = useState(0);
    const [game, setGame] = useState({ round: 0, hits: 0, cell: -1, shot: -1 });
    const [hold, setHold] = useState(() => Number(saved('eyespeak_hold', '1500')) || 1500);
    const [sound, setSound] = useState(() => saved('eyespeak_sound', 'on') === 'on');
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [voice, setVoice] = useState(() => saved('eyespeak_voice', ''));

    const video = useRef<HTMLVideoElement>(null), stopCam = useRef<(() => void) | null>(null);
    const useCam = useRef(false), face = useRef<Face>(null), faceAt = useRef(0), model = useRef<Model | null>(null);
    const point = useRef<{ x: number; y: number } | null>(null), restUntil = useRef(0);
    const boardRef = useRef(board); boardRef.current = board;

    useEffect(() => {
        const load = () => setVoices(localVoices());
        load(); speechSynthesis.addEventListener('voiceschanged', load);
        return () => speechSynthesis.removeEventListener('voiceschanged', load);
    }, []);
    useEffect(() => () => stopCam.current?.(), []);

    const pick = useCallback((t: Tile) => {
        const now = boardRef.current, next = press(now, t);
        if (sound) chime();
        setLocked(t.id); setTimeout(() => setLocked(null), 450);
        if (next.screen !== now.screen) restUntil.current = performance.now() + 700; // time to find the new keys
        if (t.kind === 'speak' && message(now)) {
            if (say(message(now), voice)) { setSpoken(n => n + 1); setNote(''); }
            else { setNote('This computer has no built-in voice, so nothing was spoken.'); return; }
        }
        boardRef.current = next; setBoard(next);
    }, [sound, voice]);

    // Snowball fight: the yeti pops up in one of 11 places. The first place held gets the snowball.
    const gameRef = useRef(game), waited = useRef(0);
    const nextYeti = useCallback((fresh: boolean) => {
        const g = gameRef.current, round = fresh ? 0 : g.round + 1;
        let cell = Math.floor(Math.random() * 10); if (g.cell >= 0 && cell >= g.cell) cell++;
        gameRef.current = { round, hits: fresh ? 0 : g.hits + (g.shot === g.cell ? 1 : 0), cell, shot: -1 };
        waited.current = 0; restUntil.current = performance.now() + 350;
        setGame(gameRef.current);
        if (round >= ROUNDS) setStage('result');
    }, []);
    const throwAt = useCallback((shot: number) => {
        gameRef.current = { ...gameRef.current, shot }; setGame(gameRef.current);
        restUntil.current = performance.now() + THROW;
        if (sound) splat(shot === gameRef.current.cell);
    }, [sound]);
    useEffect(() => {
        if (stage !== 'game' || game.shot < 0) return;
        const t = setTimeout(() => nextYeti(false), THROW);
        return () => clearTimeout(t);
    }, [stage, game.shot, nextYeti]);
    const play = () => { nextYeti(true); setStage('game'); };

    // Ice piano
    const [playing, setPlaying] = useState(QUIET);
    const playingRef = useRef(playing);
    const hitNote = useCallback((i: number) => {
        strikeNote(HZ[i]);
        const was = playingRef.current, now = strike(was, i);
        playingRef.current = now; setPlaying(now);
        if (finished(now) && !finished(was)) { setSpoken(n => n + 1); [0, 2, 4, 7].forEach((k, j) => setTimeout(() => strikeNote(HZ[k]), 500 + j * 110)); }
    }, []);
    const openPiano = useCallback(() => { playingRef.current = QUIET; setPlaying(QUIET); restUntil.current = performance.now() + 600; setStage('piano'); }, []);
    const pianoPick = useCallback((id: string) => {
        if (sound) chime();
        restUntil.current = performance.now() + 700;
        if (id === 'talk') setStage('board');
        else if (id === 'snow') { nextYeti(true); setStage('game'); }
        else { playingRef.current = nextSong(playingRef.current); setPlaying(playingRef.current); }
    }, [sound, nextYeti]);

    // Looking (or resting the mouse) on a key long enough picks it.
    useEffect(() => {
        if (stage !== 'board' && stage !== 'game' && stage !== 'piano') return;
        let raf = 0, before = performance.now(), d = IDLE;
        const move = (e: PointerEvent) => { if (!useCam.current && e.pointerType === 'mouse') point.current = { x: e.clientX, y: e.clientY }; };
        const leave = () => { if (!useCam.current) point.current = null; };
        const tick = (now: number) => {
            raf = requestAnimationFrame(tick);
            const dt = Math.min(100, now - before); before = now;
            if (useCam.current) {
                const seen = now - faceAt.current < 500; setFaceSeen(seen);
                if (!seen) point.current = null;
                else if (face.current?.blink) return; // a blink pauses, it never picks
            }
            const p = now < restUntil.current ? null : point.current;
            const id = p ? document.elementFromPoint(p.x, p.y)?.closest('[data-key]')?.getAttribute('data-key') ?? null : null;
            const isNote = !!d.id?.startsWith('note:');
            // A song with the same note twice plays on while the look stays on that key.
            if (isNote && d.done && (d.ms += dt) > TOUCH + AGAIN && wanted(playingRef.current) === +d.id!.slice(5)) d = { ...d, ms: TOUCH, done: false };
            const need = stage === 'piano' ? (isNote ? TOUCH : hold) : stage === 'game' && id !== 'talk' && d.id !== 'talk' ? AIM : hold;
            if (stage === 'game' && gameRef.current.shot < 0 && (p || !useCam.current)) { waited.current += dt; if (waited.current > HIDE) nextYeti(false); }
            const r = dwell(d, id, dt, need); d = r.next;
            setCharge({ id: d.id, p: d.done ? 0 : Math.min(1, d.ms / need) });
            if (r.pick && stage === 'piano') { if (isNote) hitNote(+d.id!.slice(5)); else pianoPick(d.id!); }
            else if (r.pick && stage === 'game') { if (d.id === 'talk') { if (sound) chime(); restUntil.current = now + 700; setStage('board'); } else throwAt(+d.id!.slice(5)); }
            else if (r.pick) { const t = tiles(boardRef.current).find(k => k?.id === d.id); if (t) pick(t); }
        };
        addEventListener('pointermove', move); document.documentElement.addEventListener('pointerleave', leave); raf = requestAnimationFrame(tick);
        return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); };
    }, [stage, hold, sound, pick, nextYeti, throwAt, hitNote, pianoPick]);

    const onFace = useCallback((f: Face) => {
        face.current = f;
        if (!f) return;
        faceAt.current = performance.now();
        if (model.current && !f.blink) {
            const g = look(model.current, f.f), x = g.x * innerWidth, y = g.y * innerHeight, o = point.current;
            point.current = o ? { x: o.x + (x - o.x) * 0.18, y: o.y + (y - o.y) * 0.18 } : { x, y };
        }
    }, []);

    const begin = async (cam: boolean, then: 'board' | 'game' | 'piano' = 'board') => {
        wakeSound(); useCam.current = cam; point.current = null; model.current = null; setNote('');
        if (!cam) return then === 'game' ? play() : then === 'piano' ? openPiano() : setStage('board');
        if (stopCam.current) return setStage('face');
        setStage('starting');
        try { stopCam.current = await startCamera(video.current!, onFace); setStage('face'); }
        catch (e) {
            console.error(e); setStage('setup');
            setNote((e as Error).name === 'NotAllowedError' ? 'The camera is blocked. Allow it in the browser’s address bar, then try again.'
                : (e as Error).name === 'NotFoundError' ? 'No camera found. Plug one in, or use the mouse or eye tracker option.' : 'The camera didn’t start. Close other apps that use it, then try again.');
        }
    };
    const quit = useCallback(() => {
        stopCam.current?.(); stopCam.current = null; model.current = null; face.current = null;
        setBoard(START); setNote(''); setStage('setup');
    }, []);
    useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') quit(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [quit]);

    useEffect(() => {
        if (stage !== 'face') return;
        const t = setInterval(() => setFaceSeen(performance.now() - faceAt.current < 500), 200);
        return () => clearInterval(t);
    }, [stage]);

    // Calibration: follow the ship. Time only counts while a face is in view with eyes open.
    useEffect(() => {
        if (stage !== 'dots') return;
        model.current = null;
        const all: Sample[] = []; let i = 0, ms = 0, before = performance.now(), last = 0, raf = 0;
        setDot(0);
        const tick = (now: number) => {
            const dt = Math.min(100, now - before); before = now;
            const seen = now - faceAt.current < 300; setFaceSeen(seen);
            if (seen && face.current && !face.current.blink) {
                ms += dt;
                if (ms > SETTLE && faceAt.current !== last) { last = faceAt.current; all.push({ f: face.current.f, x: DOTS[i][0], y: DOTS[i][1] }); }
                if (ms > SETTLE + RECORD) {
                    ms = 0; i++;
                    if (i === DOTS.length) { model.current = fit(all); point.current = null; play(); return; }
                    setDot(i);
                }
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [stage]);

    const text = message(board), good = game.hits >= 8, flying = stage === 'board' || stage === 'game' || stage === 'piano';
    return (
        <main className={'app' + (stage === 'board' ? ' board' : stage === 'game' ? ' game' : '')}>
            <section className="window">
                <Sky spoken={spoken} snow={stage === 'game' || stage === 'result' || stage === 'piano'} />
                <div className="glass" aria-hidden="true" />
                {stage === 'board' && <>
                    <p className={'message' + (board.spoken ? ' spoken' : '')} style={{ fontSize: `clamp(1.6rem, ${Math.min(6.2, 105 / Math.max(12, text.length))}vw, 6rem)` }}>
                        {text ? <>{board.words.map((w, i) => <span key={i}>{w} </span>)}{board.spelling && <span className="spelling">{board.spelling}</span>}</> : ''}
                    </p>
                </>}
{stage === 'game' && <p className="message score">{game.round || game.shot >= 0 ? <span key={game.hits}>{game.hits} {game.hits === 1 ? 'hit' : 'hits'}</span> : <span>Look at the yeti!</span>}</p>}
                {flying && <>
                    <div className="corner">{stage === 'board' && <button onClick={play}>Snowball fight</button>}{stage !== 'piano' && <button onClick={openPiano}>Ice piano</button>}<button onClick={quit}>Exit</button></div>
                    {(note || (useCam.current && !faceSeen)) && <p className="alert" role="status">{note || 'I can’t see a face. Move closer to the camera.'}</p>}
                </>}
            </section>

            {stage === 'board' && <section className="console">
                {tiles(board).map((t, i) => t ? (
                    <button key={t.id} data-key={t.id} className={`key ${t.kind}${charge.id === t.id ? ' looking' : ''}${locked === t.id ? ' locked' : ''}`}
                        style={{ '--p': charge.id === t.id ? charge.p : 0 } as React.CSSProperties} onClick={() => pick(t)}>
                        <span className="cap"><span className={t.label.length > 8 ? 'long' : ''}>{t.label}</span></span>
                    </button>
                ) : <div key={'empty' + i} className="blank" />)}
            </section>}

            {stage === 'game' && <section className="console snowfield">
                {Array.from({ length: 11 }, (_, i) => {
                    const here = i === game.cell, hit = here && game.shot === i;
                    return (
                        <div key={i} data-key={'spot:' + i} className={'spot' + (here ? ' here' : '') + (hit ? ' hit' : '') + (charge.id === 'spot:' + i && game.shot < 0 ? ' looking' : '')}
                            style={{ '--p': charge.id === 'spot:' + i ? charge.p : 0, '--dx': `${(1.5 - i % 4) * 100}%`, '--dy': `${(3 - Math.floor(i / 4)) * 100}%` } as React.CSSProperties}>
                            {i % 4 === 0 && <Hill row={i / 4} />}
                            {here && <div className="pop" key={game.round}><Yeti hit={hit} /></div>}
                            <Mound i={i} />
                            <div className="aim" />
                            {game.shot === i && <><div className="throw"><i /></div>{!hit && <Puff />}</>}
                        </div>
                    );
                })}
                <button key={TALK} data-key="talk" className={'key speak' + (charge.id === 'talk' ? ' looking' : '')} style={{ '--p': charge.id === 'talk' ? charge.p : 0 } as React.CSSProperties} onClick={() => setStage('board')}>
                    <span className="cap"><span>TALK</span></span>
                </button>
            </section>}

            {stage === 'piano' && <Piano playing={playing} charge={charge} onNote={hitNote} onPick={pianoPick} />}

            {(stage === 'setup' || stage === 'starting') && <section className="setup">
                <div className="title"><h1>EyeSpeak</h1><p>Look at a word. Hold. Say it out loud.</p></div>
                <div className="ship"><Ship /></div>
                <div className="panel">
                    <div className="go">
                        <button className="main" disabled={stage === 'starting'} onClick={() => begin(true)}>{stage === 'starting' ? 'Starting the camera…' : 'Start with the camera'}</button>
                        <button onClick={() => begin(false)}>Talk with a mouse, touch or eye tracker</button>
                        <div className="snowday"><b>Snow Day</b><button onClick={() => begin(false, 'game')}>Snowball fight</button><button onClick={() => begin(false, 'piano')}>Ice piano</button></div>
                    </div>
                    <div className="options">
                        <label>Look time: {(hold / 1000).toFixed(1)} seconds
                            <input type="range" min="800" max="4000" step="100" value={hold} onChange={e => { setHold(+e.target.value); keep('eyespeak_hold', e.target.value); }} /></label>
                        <label>Voice
                            {voices.length ? <select value={voice} onChange={e => { setVoice(e.target.value); keep('eyespeak_voice', e.target.value); say('hello', e.target.value); }}>
                                <option value="">Automatic</option>{voices.map(v => <option key={v.name} value={v.name}>{v.name}</option>)}</select>
                                : <span className="none">No built-in voice found on this computer</span>}</label>
                        <label className="check"><input type="checkbox" checked={sound} onChange={e => { setSound(e.target.checked); keep('eyespeak_sound', e.target.checked ? 'on' : 'off'); }} />Chime when a key is picked</label>
                    </div>
                    {note && <p className="problem" role="alert">{note}</p>}
                    <p className="small">Camera pictures stay on this computer and are never saved. This is an early version, not a medical device. Always keep the child’s usual way of communicating nearby.</p>
                </div>
            </section>}

            <section className="faceCheck" hidden={stage !== 'face'}>
                <h2>{faceSeen ? 'Hello, pilot. I can see you.' : 'Looking for your face…'}</h2>
                <video ref={video} muted playsInline />
                <p>Sit an arm’s length away, with light on your face. Next, follow the ship with your eyes.</p>
                <button className="main" disabled={!faceSeen} onClick={() => setStage('dots')}>Follow the ship</button>
            </section>

            {stage === 'dots' && <section className="dots">
                <div className="target" style={{ left: DOTS[dot][0] * 100 + '%', top: DOTS[dot][1] * 100 + '%' }}><Ship /></div>
                {!faceSeen && <p className="alert" role="status">Paused. I can’t see a face.</p>}
            </section>}

            {stage === 'result' && <section className="faceCheck">
                <h2>{game.hits} of {ROUNDS} snowballs hit{game.hits && useCam.current ? ', just by looking' : ''}</h2>
                <p>The yeti had 11 places to hide, so guessing would hit about 1 in 11.
                    {good ? ' Aim like that should work well on the talking board.' : ' For reliable words, aim for 8 or more. Try more light on the face, a camera at eye level and less head movement. A dedicated eye tracker works better than a webcam.'}</p>
                <div className="pair">
                    <button className={good ? 'main' : ''} onClick={() => setStage('board')}>Open the talking board</button>
                    <button onClick={play}>Play again</button>
                    <button onClick={openPiano}>Ice piano</button>
                    {useCam.current && <button className={good ? '' : 'main'} onClick={() => setStage('dots')}>Follow the ship again</button>}
                </div>
            </section>}
        </main>
    );
}
