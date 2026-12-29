import React from 'react';
import { SONGS, finished, wanted, type Playing } from './songs';
import { Yeti } from './Snow';

const GLOW = ['#e2503a', '#f08a3c', '#ffc861', '#6fbf73', '#2f9c9a', '#4f86d9', '#8a63c9', '#d65a9a'];

export default function Piano({ playing, charge, onNote, onPick }: {
    playing: Playing; charge: { id: string | null; p: number }; onNote: (i: number) => void; onPick: (id: string) => void;
}) {
    const want = wanted(playing), song = playing.song < 0 ? null : SONGS[playing.song], done = finished(playing);
    const top = (id: string, label: string, kind: string) => (
        <button data-key={id} className={`key ${kind}${charge.id === id ? ' looking' : ''}`} style={{ '--p': charge.id === id ? charge.p : 0 } as React.CSSProperties} onClick={() => onPick(id)}>
            <span className="cap"><span>{label}</span></span>
        </button>
    );
    return (
        <section className="piano">
            <div className="tops">{top('song', done ? 'NEXT SONG' : song ? song.name : 'PLAY A SONG', 'go')}{top('snow', 'SNOWBALLS', 'space')}{top('talk', 'TALK', 'speak')}</div>
            <p className="tune" role="status">{done ? `You played ${song!.name}!` : song ? <span className="beads">{song.notes.map((n, i) => <i key={i} className={i < playing.at ? 'on' : i === playing.at ? 'next' : ''} style={{ '--glow': GLOW[n] } as React.CSSProperties} />)}</span> : 'Look at the ice to play it'}</p>
            <div className="stagefloor">
                <div className="dancer" style={{ left: `${((playing.last < 0 ? 3.5 : playing.last) + 0.5) * 12.5}%` }}><div className={'hop h' + (playing.count % 2)}><Yeti hit={false} glad /></div></div>
                <div className="floor">
                    {GLOW.map((glow, i) => (
                        <button key={i} data-key={'note:' + i} aria-label={'Note ' + 'CDEFGABC'[i]} style={{ '--glow': glow } as React.CSSProperties}
                            className={'ice' + (want === i ? ' want' : '') + (charge.id === 'note:' + i ? ' under' : '')} onPointerDown={() => onNote(i)}>
                            {playing.last === i && <span key={playing.count} className="lit" />}
                            <b>{'CDEFGABC'[i]}</b>
                        </button>
                    ))}
                </div>
            </div>
        </section>
    );
}
