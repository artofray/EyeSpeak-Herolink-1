// Speech and sounds, all made on this computer.
// Some browser voices send text to a server; those have localService === false and are never used.
export const localVoices = () => speechSynthesis.getVoices().filter(v => v.localService);

export function say(text: string, voiceName: string): boolean {
    const all = localVoices();
    const voice = all.find(v => v.name === voiceName) ?? all.find(v => v.lang.startsWith('en')) ?? all[0];
    if (!voice) return false;
    const u = new SpeechSynthesisUtterance(text.toLowerCase().replace(/\bi\b/g, 'I'));
    u.voice = voice; u.lang = voice.lang; u.rate = 0.9;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    return true;
}

let ctx: AudioContext | null = null;
export function wakeSound() { ctx ??= new AudioContext(); void ctx.resume(); }

/** A soft two-note bell when a key locks in. */
export function chime() {
    if (!ctx) return;
    [392, 587].forEach((hz, i) => {
        const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * 0.07;
        o.type = 'sine'; o.frequency.value = hz;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + 0.55);
    });
}

/** A snowball: a whoosh, then a soft splat (and a happy note if it hit). */
export function splat(hit: boolean) {
    if (!ctx) return;
    const noise = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate), d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const burst = (at: number, long: number, from: number, to: number, loud: number) => {
        const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(), t = ctx!.currentTime + at;
        s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long);
        g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + long);
        s.connect(f).connect(g).connect(ctx!.destination); s.start(t); s.stop(t + long);
    };
    burst(0, 0.35, 300, 1400, 0.05); burst(0.4, 0.22, 1600, 200, 0.22);
    if (hit) setTimeout(chime, 480);
}
