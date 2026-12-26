# The ClipDock website

The page at <https://getclipdock.github.io/>, for the Windows app [ClipDock](https://github.com/Abdalllah10Ahmed/ClipDock). Plain HTML, CSS and JavaScript, nothing to build. What is on `main` is what is online, about a minute later.

| File | What it is |
| --- | --- |
| `index.html` | the page and all its words |
| `style.css` | how it looks, in light and dark, on a PC and a phone |
| `looks.css` | the twelve looks of the app, with the same colours as [`themes.py`](https://github.com/Abdalllah10Ahmed/ClipDock/blob/main/youtube_downloader/gui/themes.py) |
| `app.js` | the working model of the window, the site search, the trim and the pause demo |
| `img`, `film`, `font` | pictures, the 39-second film and the typeface |

To see a change before it goes online, run `python -m http.server` in this folder and open <http://localhost:8000>.

The version and the size of the installer come from the latest release by themselves. The names in "Does it work with" come from [the list of tested sites](https://github.com/Abdalllah10Ahmed/ClipDock/blob/main/docs/SITES.md).

If the page moves, change the address in `index.html`, `404.html`, `robots.txt` and `sitemap.xml`.

## Licences

The code is under the MIT licence, like ClipDock itself. Archivo is under the SIL Open Font License (`font/OFL.txt`). The pictures and scenes from Big Buck Bunny, Sintel, Cosmos Laundromat and Spring are (CC) Blender Foundation | studio.blender.org. The photos from space are from NASA.
