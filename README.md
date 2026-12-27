# The ClipDock website

The page at <https://getclipdock.github.io/>, for the Windows app [ClipDock](https://github.com/Abdalllah10Ahmed/ClipDock). Plain HTML, CSS and JavaScript, nothing to build. What is on `main` is what is online, about a minute later.

| File | What it is |
| --- | --- |
| `index.html` | the page and all its words |
| `style.css` | how the page looks, on a PC and on a phone |
| `sky.js` | the moving light behind everything, drawn on the graphics card, and its colours for each look |
| `window.js`, `window.css` | the working model of the ClipDock window, and the tour it gives by itself |
| `looks.css` | the twelve looks of the app, with the same colours as [`themes.py`](https://github.com/Abdalllah10Ahmed/ClipDock/blob/main/youtube_downloader/gui/themes.py) |
| `app.js` | the rest: the site search, the trim and the pause that take turns, the small scenes, the film |
| `tools.js` | small things the others share |
| `img`, `font` | pictures and the typeface |
| `film` | the 39-second film, a short preview of it, and a minute of Big Buck Bunny in 720p for the trim. A browser only loads the seconds it shows |

There is one background for the whole page. `MOODS` in `app.js` says how bright it is behind each part: strong at the start and at the end, dark where people read.

People who asked their system for less motion get the same page standing still, and a computer without a usable graphics card gets a simple gradient. Try both when you change something that moves. What moves all the time is left to the graphics card (`transform` in CSS or `element.animate`), and numbers change a few times a second, so that the page stays smooth on a slow computer.

To see a change before it goes online, run `python -m http.server` in this folder and open <http://localhost:8000>. Browsers keep files for ten minutes, so when you change a style or a script, raise the number behind `?v=` in the head of `index.html`, everywhere at once.

The version and the size of the installer come from the latest release by themselves. The names in "Does it work with" come from [the list of tested sites](https://github.com/Abdalllah10Ahmed/ClipDock/blob/main/docs/SITES.md).

If the page moves, change the address in `index.html`, `404.html`, `robots.txt` and `sitemap.xml`.

## Licences

The code is under the MIT licence, like ClipDock itself. Archivo is under the SIL Open Font License (`font/OFL.txt`). The pictures and scenes from Big Buck Bunny, Sintel, Cosmos Laundromat and Spring are (CC) Blender Foundation | studio.blender.org. The photos from space are from NASA.
