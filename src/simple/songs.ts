// The ice piano: eight keys, C to C. Every tune here is in the public domain.
export const HZ = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25];
export const SONGS = [
    { name: 'Twinkle, Twinkle', notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
    { name: 'Ode to Joy', notes: [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1] },
    { name: 'Jingle Bells', notes: [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2, 3, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 2, 1, 4] },
];
/** song -1 is free play. at is the next note. count goes up with every note, so repeats can be seen. */
export type Playing = { song: number; at: number; last: number; count: number };
export const QUIET: Playing = { song: -1, at: 0, last: -1, count: 0 };

export const wanted = (p: Playing) => (p.song < 0 ? -1 : SONGS[p.song].notes[p.at] ?? -1);
export const finished = (p: Playing) => p.song >= 0 && p.at >= SONGS[p.song].notes.length;
/** Any key makes its sound. Only the right key moves the song along, and a wrong one costs nothing. */
export const strike = (p: Playing, key: number): Playing => ({ ...p, at: key === wanted(p) ? p.at + 1 : p.at, last: key, count: p.count + 1 });
export const nextSong = (p: Playing): Playing => ({ ...QUIET, count: p.count, song: p.song + 1 >= SONGS.length ? -1 : p.song + 1 });
