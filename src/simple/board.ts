// What is on the board and what each tile does. No tile ever speaks except SPEAK,
// and SPEAK says exactly the words shown in the message bar.
import { CORE_VOCABULARY } from '../vocabulary.ts';

export type Tile = { id: string; label: string; kind: 'word' | 'letter' | 'go' | 'speak' | 'undo' | 'space' };
export type Board = { screen: string; words: string[]; spelling: string; spoken: boolean };

export const START: Board = { screen: 'home', words: [], spelling: '', spoken: false };
const GROUPS = ['ABCDE', 'FGHIJ', 'KLMNO', 'PQRST', 'UVWXYZ'];

const word = (label: string): Tile => ({ id: 'word:' + label, label, kind: 'word' });
const go = (screen: string, label: string): Tile => ({ id: 'go:' + screen, label, kind: 'go' });
const speak: Tile = { id: 'speak', label: 'SPEAK', kind: 'speak' };
const undo: Tile = { id: 'undo', label: 'UNDO', kind: 'undo' };
const back = go('home', 'BACK');

export function predict(spelling: string): string[] {
    if (!spelling) return [];
    return CORE_VOCABULARY.filter(w => w.startsWith(spelling) && w !== spelling).slice(0, 3);
}

/** Always 12 places, so tiles stay big and never move. null is an empty place. */
export function tiles(b: Board): (Tile | null)[] {
    let list: (Tile | null)[];
    if (b.screen === 'words') {
        list = [...['MOM', 'DAD', 'PLAY', 'EAT', 'DRINK', 'SLEEP', 'HAPPY', 'SAD', 'HI'].map(word), back, undo, speak];
    } else if (b.screen === 'help') {
        list = [...['I NEED HELP', 'I AM HURT', 'I FEEL SICK', 'I AM LOST', 'BAD TOUCH', 'I AM SCARED'].map(word), null, null, null, back, undo, speak];
    } else if (b.screen === 'letters') {
        const p = predict(b.spelling);
        list = [...GROUPS.map(g => go('letters:' + g, g.split('').join(' '))), { id: 'space', label: 'NEXT WORD', kind: 'space' },
            ...[0, 1, 2].map(i => (p[i] ? word(p[i]) : null)), back, undo, speak];
    } else if (b.screen.startsWith('letters:')) {
        const l: (Tile | null)[] = b.screen.slice(8).split('').map(c => ({ id: 'letter:' + c, label: c, kind: 'letter' }));
        while (l.length < 9) l.push(null);
        list = [...l, go('letters', 'BACK'), null, null];
    } else {
        list = [...['YES', 'NO', 'I', 'WANT', 'MORE', 'STOP'].map(word), go('words', 'WORDS'), go('letters', 'LETTERS'), go('help', 'HELP'), word('DONE'), undo, speak];
    }
    return list;
}

export function message(b: Board): string {
    return [...b.words, b.spelling].filter(Boolean).join(' ');
}

export function press(b: Board, t: Tile): Board {
    if (t.kind === 'speak') return message(b) ? { screen: 'home', words: message(b).split(' '), spelling: '', spoken: true } : b;
    if (t.kind === 'go') return { ...b, screen: t.id.slice(3) };
    if (t.kind === 'undo') {
        if (b.spelling) return { ...b, spelling: b.spelling.slice(0, -1) };
        return { ...b, words: b.words.slice(0, -1), spoken: false };
    }
    // After a message has been spoken, the next pick starts a new one.
    const base = b.spoken ? { ...b, words: [], spelling: '', spoken: false } : b;
    if (t.kind === 'letter') return { ...base, screen: 'letters', spelling: base.spelling + t.label };
    if (t.kind === 'space') return { ...base, words: base.spelling ? [...base.words, base.spelling] : base.words, spelling: '' };
    // A suggested word replaces the letters typed so far.
    const typed = base.spelling && !t.label.startsWith(base.spelling) ? [base.spelling] : [];
    return { ...base, words: [...base.words, ...typed, t.label], spelling: '' };
}
