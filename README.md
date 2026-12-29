# John Philji: portfolio

A portfolio you can play. The first screen is a grand piano in black lacquer: every note sends coloured light up through the polish, and when you stop playing, the piano answers you. Below it, every key in the octave opens a project.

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
| 3D piano | `js/piano.js` |
| Moving light | `js/fluid.js` |
| The piano's replies | `js/duet.js` |
| Piano sound | `js/sound.js` |

## Ideas it borrows

- The replies: François Pachet, *The Continuator* (2002), and Pachet, Roy and Carré, [*Assisted music creation with Flow Machines*](https://arxiv.org/abs/2006.09232). A Markov model of your last notes, with the last note of the reply fixed to your first.
- Showing the next notes before they are played: Scarlatos et al., [*ReaLJam*](https://arxiv.org/abs/2502.21267) (2025).
- The light: Jos Stam, *Stable Fluids* (1999).
- Lighter colours for higher notes: Palmer et al., [*Music-color associations are mediated by emotion*](https://pmc.ncbi.nlm.nih.gov/articles/PMC3670360/) (2013).

## Publish it

On GitHub, open **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.

## Credits

[three.js](https://threejs.org) (MIT), bundled in `vendor/`. Fonts: Anybody and Instrument Sans (SIL Open Font License).
