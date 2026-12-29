# John Philji: portfolio

A portfolio you can play. The page is a 3D piano, and every key in the octave opens a project.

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
| 3D piano | `js/piano.js` |
| Piano sound | `js/sound.js` |

## Publish it

On GitHub, open **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.

## Credits

[three.js](https://threejs.org) (MIT), bundled in `vendor/`. Fonts: Anybody and Instrument Sans (SIL Open Font License).
