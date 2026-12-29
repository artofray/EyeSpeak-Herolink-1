// The little ship a child follows with their eyes during calibration. The window is the spot to look at.
import React from 'react';
export default function Ship() {
    return (
        <svg viewBox="-60 -60 120 120" aria-hidden="true">
            <path d="M-15 36 Q0 62 15 36 Z" fill="#ffc861" className="flame" />
            <path d="M-20 12 L-44 36 L-40 44 L-14 34 Z M20 12 L44 36 L40 44 L14 34 Z" fill="#8f2a2c" />
            <path d="M0 -54 C24 -34 27 6 17 38 H-17 C-27 6 -24 -34 0 -54 Z" fill="#e2503a" />
            <path d="M0 -54 C24 -34 27 6 17 38 H6 C15 4 13 -32 0 -54 Z" fill="#b93b32" />
            <path d="M0 -54 C9 -47 15 -38 19 -28 H-19 C-15 -38 -9 -47 0 -54 Z" fill="#f6ead2" />
            <circle r="16" cy="-4" fill="#f6ead2" /><circle r="11.5" cy="-4" fill="#1b1436" /><circle r="4" cy="-4" fill="#ffe7a6" />
        </svg>
    );
}
