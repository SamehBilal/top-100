# Top 100 Egypt (Aham 100)

The top 100 in Egypt across 10 categories: movies, series, music, books, places, restaurants, cafés, drinks, mobiles and apps.

This is the original 2017 Laravel site turned into plain static HTML, CSS and JavaScript. Every page keeps its original markup, CSS, images, fonts and scripts. Only the parts that needed the Laravel backend, or that never worked, were replaced. It also works as an installable, offline-capable PWA.

## What changed from the Laravel version

| Page / feature | Before | Now |
|---|---|---|
| Names and scores | Read from MySQL; most pages showed placeholders ("New cafe", "8.3") | Filled from `data/<category>.json` by `js/top100.js` |
| Search (home page) | Animation only, with dummy suggestions | Searches all 1,000 picks in English and Arabic; **Enter** opens the first result. "Recent" lists the categories you opened |
| Rating 1–10 | Posted to a broken route (`/movies{position}`) | Saved in this browser; your vote counts toward the score shown |
| Login / Register / Logout | Laravel auth | Local only: your name and e-mail are kept in this browser to unlock the logged-in parts (Start Rate, My Lists, Admin Panel). Passwords are never stored |
| My Lists | Hard-coded dummy entries | Your real rated picks per category, with Remove |
| Admin panel | Wrote to the database | Edits names and scores on this device |
| Places map icons | Linked to `#` | Open the place in Google Maps |
| Music | Stuck on a loading screen (wrong audio paths; the record player had no songs) | Album grid loads; clicking an album opens the song on YouTube |
| Series | Second row repeated #1–5; rate buttons used the wrong class | Shows #6–10; Start/Stop Rate work |
| Page titles | Left over from template demos ("Document", "Record Player \| Codrops") | "Aham 100 \| Movies" etc. |

## Run locally

Service workers need `http://`, not `file://`. The repo includes a tiny server with no dependencies:

```bash
node scripts/serve.mjs 8080
```

Then open http://localhost:8080.

## Deploy

Upload the folder to any static host (GitHub Pages, Netlify, Cloudflare Pages). All paths are relative, so it also works from a sub-path like `username.github.io/top-100/`.

## Project structure

```
index.html, about.html, categories.html, how-it-works.html,
my-lists.html, admin-panel.html, login.html, register.html
categories/<category>.html   The 10 category pages
css/, js/, img/, fonts/      Original assets from the Laravel public/ folder
js/top100.js                 Static-site glue: data, search, ratings, local login, PWA
data/<category>.json         100 items per category
Video/video.mp4              "How it works" video
mp3/                         Record-player sound effects
assets/icons/                PWA icons
assets/screenshots/          Screenshots shown in the install dialog
sw.js                        Service worker (offline cache)
manifest.webmanifest         PWA manifest
scripts/serve.mjs            Local dev server
```

## Editing the lists

Each `data/<category>.json` file is an array of objects:

```json
{ "rank": 1, "name": "Cairo Station", "nameAr": "باب الحديد", "meta": "1958 · Youssef Chahine",
  "description": "One-line summary.", "rating": 9.6, "votes": 4821, "tags": ["Drama", "Classic"] }
```

Keep `rank` running from 1 to 100 in order; it matches the position on the page.

**After changing any file, bump `VERSION` in `sw.js`** so returning visitors get the update.
