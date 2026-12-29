# EyeSpeak

A talking board you control by looking. Look at a word, hold, and it joins your message. Look at **SPEAK** and the computer says it out loud. It opens with **Snow Day**: a snowball fight that also shows how well the eye control is working, and a giant ice piano.

**This is an early version, not a medical device.** It has been tested with simulated input and one still picture of a face. It has not been tested with children. Always keep the person's usual way of communicating nearby, and involve a speech therapist.

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer, Chrome or Edge, and a webcam.

```bash
npm install
```

```bash
npm run dev
```

Open the address it prints. No account or AI key is needed. `npm run build` makes a copy to host, and `npm test` runs the checks.

## How it works

1. **Follow the ship.** Nine dots teach the app how this person's eyes move.
2. **Snowball fight.** The yeti hides in 11 places. Hold your look on it to throw. **TALK** is always on screen, so nobody has to win to speak.
3. **Ice piano.** Look at a key to play it, or follow the glowing keys through a song. The tunes are in the public domain.
4. **Talking board.** Twelve big keys, always in the same places. Nothing is spoken until SPEAK is picked, and it says exactly the words shown.

A key is picked once per look, a blink never picks anything, and picking pauses when no face is visible. Mouse, touch and eye trackers that move the mouse pointer also work, and are more precise than a webcam.

## Privacy

Face tracking and speech run on this computer. The camera is used without the microphone, pictures are never saved, and only voices built into the computer are used. The built version also tells the browser to block connections to other websites. Look time, voice and sound choices are saved in the browser; messages are not.

## What we can and can't claim

- Reviews of eye-gaze communication devices found [some positive results but limited, weak evidence](https://pubmed.ncbi.nlm.nih.gov/28862491/), so careful testing matters.
- One small study of nine nonspeaking autistic people found eye movements [consistent with some of them choosing their own words](https://pubmed.ncbi.nlm.nih.gov/32398782/) on a letterboard. How to read it is debated.
- Eye exercises are [not shown to help learning difficulties](https://aao.org/eye-health/tips-prevention/vision-training-not-proven-to-make-vision-sharper). The game is for fun and aiming, not treatment.

## The earlier version

The AI character version is untouched at `/maggie.html` when running `npm run dev`. See [MAGGIE.md](MAGGIE.md) before using it.

Face tracking: Google MediaPipe (Apache 2.0). Fonts: Lexend and Bowlby One (SIL Open Font License).
