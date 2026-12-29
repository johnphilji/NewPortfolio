# John Philji: portfolio

A portfolio you can play. The first screen is a grand piano in black lacquer: every key you press sends up a beam of coloured light. It only plays when you do. Ask it, and it answers your tune, or turns it into a link you can send. Below it, every key in the octave opens a project.

## Run it

No build step. Serve the folder and open it:

```
python3 -m http.server 3000
```

## Edit it

| What | Where |
|---|---|
| Projects, colours, timeline | `js/data.js` |
| Headings, about, contact | `index.html` |
| Look and layout | `css/style.css` |
| Résumé page | `resume.html` |
| Touch, mouse and finding the key | `js/piano.js`, `js/view.js` |
| 3D keys and light | `js/scene.js`, drawn on its own thread by `js/worker.js` |
| Piano sound | `js/sound.js`, recordings in `assets/piano/` |
| The piano's replies | `js/duet.js` |
| Tunes as links | `js/tune.js` |
| Reading a typed ASHA visit | `js/visit.js` |

## Ideas it borrows

- The replies: François Pachet, *The Continuator* (2002), and Pachet, Roy and Carré, [*Assisted music creation with Flow Machines*](https://arxiv.org/abs/2006.09232). A Markov model of your last notes, with the last note of the reply fixed to your first.
- Showing the next notes before they are played: Scarlatos et al., [*ReaLJam*](https://arxiv.org/abs/2502.21267) (2025).
- Lighter colours for higher notes: Palmer et al., [*Music-color associations are mediated by emotion*](https://pmc.ncbi.nlm.nih.gov/articles/PMC3670360/) (2013).

## Keeping it fast

The sound never waits for the picture. Recordings are decoded ahead of time, the key under your finger is found with a little arithmetic, and all the 3D drawing happens in a worker. Nothing is drawn while nobody is playing, and slower machines get a lighter picture automatically. A finished still (`assets/img/still-tall.webp`, `still-wide.webp`) shows from the first moment, and the live piano fades in over it.

Phones have their own layout, in the `max-width: 900px` part of `css/style.css`. A finger that lands on the piano to scroll does not play a note.

## Publish it

On GitHub, open **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.

## Credits

Piano sound: [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), shortened and levelled.

[three.js](https://threejs.org) (MIT), bundled in `vendor/`. Fonts: Anybody and Instrument Sans (SIL Open Font License).
