// Artwork for the snowball fight: a grumpy little yeti who pops up from behind snow mounds.
import React from 'react';

const fluff = (rx: number, ry: number, cy: number, n: number, puff: number) => {
    const at = (i: number) => { const a = (i / n) * Math.PI * 2; return [Math.sin(a) * rx, cy - Math.cos(a) * ry]; };
    let d = `M${at(0).map(v => v.toFixed(1)).join(' ')}`;
    for (let i = 1; i <= n; i++) d += `A${puff} ${puff} 0 0 1 ${at(i).map(v => v.toFixed(1)).join(' ')}`;
    return d + 'Z';
};
const COAT = fluff(35, 40, 8, 17, 8.5), PAW = fluff(9, 9, 0, 8, 4.4);

export function Yeti({ hit, glad }: { hit: boolean; glad?: boolean }) {
    return (
        <svg viewBox="-70 -62 140 118" className="yeti" aria-hidden="true">
            <path d="M-24 -22 C-40 -28 -44 -44 -36 -54 C-34 -42 -26 -38 -14 -34 Z M24 -22 C40 -28 44 -44 36 -54 C34 -42 26 -38 14 -34 Z" fill="#f6ead2" />
            <g className="arm left"><path d="M-30 20 C-52 14 -56 0 -52 -14" stroke="#3f8fae" strokeWidth="15" strokeLinecap="round" fill="none" /><path d={PAW} transform="translate(-52 -16)" fill="#6fc3d6" /></g>
            <g className="arm right"><path d="M30 20 C52 14 56 0 52 -14" stroke="#3f8fae" strokeWidth="15" strokeLinecap="round" fill="none" />{!glad && <><circle cx="53" cy="-31" r="12" fill="#fff" /><path d="M43 -26 a12 12 0 0 0 20 1 a14 14 0 0 1 -20 -1" fill="#c4d9ee" /></>}<path d={PAW} transform="translate(52 -16)" fill="#6fc3d6" /></g>
            <path d={COAT} fill="#6fc3d6" />
            {glad ? <><ellipse cx="-15" cy="50" rx="14" ry="6.5" fill="#3f8fae" /><ellipse cx="15" cy="50" rx="14" ry="6.5" fill="#3f8fae" /></>
                : <path d="M-30 32 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 V60 H-30 Z" fill="#4a9dba" />}
            <path d="M0 -20 C8 -28 27 -25 27 -5 C27 15 14 25 0 25 C-14 25 -27 15 -27 -5 C-27 -25 -8 -28 0 -20 Z" fill="#fdf1dc" />
            <circle cx="-17" cy="8" r="5" fill="#f2a08c" /><circle cx="17" cy="8" r="5" fill="#f2a08c" />
            {hit ? <g fill="none" stroke="#1b1436" strokeWidth="3.6" strokeLinecap="round"><path d="M-17 -9 l9 8 M-8 -9 l-9 8 M8 -9 l9 8 M17 -9 l-9 8" /><path d="M-8 15 q4 -5 8 0 t8 0" /></g>
                : <g><ellipse cx="-11" cy="-4" rx="5.4" ry="6.6" fill="#1b1436" /><ellipse cx="11" cy="-4" rx="5.4" ry="6.6" fill="#1b1436" /><circle cx="-9" cy="-7" r="2" fill="#fff" /><circle cx="13" cy="-7" r="2" fill="#fff" />
                    <path d={glad ? 'M-18 -14 Q-12 -20 -6 -15 M18 -14 Q12 -20 6 -15' : 'M-19 -15 L-6 -11 M19 -15 L6 -11'} fill="none" stroke="#3f8fae" strokeWidth="4" strokeLinecap="round" /><path d="M-10 9 Q0 20 10 9 Z" fill="#8f2a2c" /><path d="M-7 9.5 l3 5 l3 -5 Z M1 9.5 l3 5 l3 -5 Z" fill="#fff" /></g>}
            {hit && <g className="splat"><path d="M-6 -46 C6 -58 14 -40 22 -44 C36 -48 34 -30 28 -24 C40 -18 28 -6 18 -12 C14 0 2 -6 0 -14 C-10 -4 -24 -10 -18 -22 C-34 -26 -24 -44 -6 -46 Z" fill="#fff" /><path d="M-18 -22 C-10 -14 -4 -20 0 -14 C6 -20 12 -12 18 -12 C28 -8 36 -16 28 -24 C22 -16 -8 -14 -18 -22 Z" fill="#cfe1f3" /></g>}
        </svg>
    );
}

export function Mound({ i }: { i: number }) {
    const k = (i * 37) % 11 - 5; // each mound a little different
    return (
        <svg viewBox="-100 -40 200 70" className="mound" preserveAspectRatio="none" aria-hidden="true">
            <path d={`M-100 30 C-92 -2 -60 ${-14 + k} -34 ${-8 - k} C-14 ${-24 + k} 24 ${-22 - k} 42 ${-8 + k} C70 ${-12 - k} 94 2 100 30 Z`} fill="#eef5ff" />
            <path d={`M-100 30 C-80 12 -50 ${12 + k} -20 14 C10 ${4 - k} 50 ${10 + k} 100 30 Z`} fill="#b9cdea" />
        </svg>
    );
}

export const Puff = () => <svg viewBox="-50 -50 100 100" className="puff" aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6].map(i => <circle key={i} cx={Math.sin(i * .9) * 24} cy={-Math.cos(i * .9) * 20} r={13 - i % 3 * 3} fill={i % 2 ? '#fff' : '#d5e4f5'} />)}</svg>;

/** One snowy hillside behind each row, so the mounds stand on something. */
export const Hill = ({ row }: { row: number }) => (
    <svg viewBox="0 0 1000 300" className="hill" preserveAspectRatio="none" aria-hidden="true">
        <path d={['M0 60 C160 0 300 30 480 46 S820 -8 1000 40 V300 H0 Z', 'M0 30 C200 66 340 6 560 24 S860 70 1000 22 V300 H0 Z', 'M0 50 C140 10 330 12 520 44 S840 20 1000 54 V300 H0 Z'][row]} fill={['#93abdd', '#b0c6ea', '#d0dff4'][row]} />
    </svg>
);
