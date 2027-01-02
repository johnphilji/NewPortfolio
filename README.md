# John Philji: portfolio

Live at https://johnphilji.github.io

My portfolio. The first screen is a grand piano you can play with a mouse, fingers or the keyboard; below it is a one-octave piano where each white key opens a project and the black keys are for playing, then milestones and contact details.

## Run it

No build step. Serve the folder and open it:

```
python3 -m http.server 3000
```

## Edit it

| What | Where |
|---|---|
| Projects and milestones | `js/data.js` |
| Headings, about, contact | `index.html` |
| Look and layout | `css/style.css` |
| Résumé page | `resume.html` |
| ASHA Saathi demo | `js/asha.js`. Its rules are `js/asha-engine.js`, built from the app's own repository |
| Touch, mouse and finding the key | `js/piano.js`, `js/view.js` |
| 3D keys and light | `js/scene.js`, drawn on its own thread by `js/worker.js` |
| Piano sound | `js/sound.js`, recordings in `assets/piano/` |

## Link to one project

Add its name to the address: `johnphilji.github.io/#pyroclass`, `#swarm-ai`, `#secret-santa`, `#hackathon-alert`, `#autotrader-ai`, `#responsible-ai`. Opening a project puts its link in the address bar.

## Keeping it fast

The sound never waits for the picture. Recordings are decoded ahead of time, the key under your finger is found with a little arithmetic, and all the 3D drawing happens in a worker. Nothing is drawn while nobody is playing, and slower machines get a lighter picture automatically. A finished still (`assets/img/still-tall.webp`, `still-wide.webp`) shows from the first moment, and the live piano fades in over it.

Phones have their own layout, in the `max-width: 900px` part of `css/style.css`. A finger that lands on the piano to scroll does not play a note.

## Publish it

Every push to `main` goes live on GitHub Pages. The `NewPortfolio` folder keeps links to the old address, and their preview picture, working.

## Credits

Piano sound: [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), shortened and levelled.

Higher notes get lighter colours, after Palmer et al., [*Music-color associations are mediated by emotion*](https://pmc.ncbi.nlm.nih.gov/articles/PMC3670360/) (2013).

[three.js](https://threejs.org) (MIT), bundled in `vendor/`. Fonts: Anybody and Instrument Sans (SIL Open Font License).
