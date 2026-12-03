# Top 100 Egypt

The best 100 in Egypt across 10 categories: movies, series, music, books, places, restaurants, cafés, drinks, mobiles and apps.

This version replaces the original 2017 Laravel app with a static site built from plain HTML, CSS and JavaScript. It has no build step and no backend. It works as an installable, offline-capable Progressive Web App.

## Features

- **10 categories × 100 picks**, each with its own themed top 10 (`js/stages.js`, `css/stages.css`), then #11–100:
  - Movies: a cinema screen with a film strip
  - Series: a retro TV with a channel remote
  - Music: a turntable and a crate of record sleeves
  - Books: a bookshelf of spines
  - Places: boarding passes
  - Restaurants: a printed menu
  - Cafés: a chalkboard
  - Drinks: a fridge of bottles and cups
  - Mobiles: a phone display table
  - Apps: a phone home screen
  
  Picking an item (click, keyboard or hover) shows it in a spotlight panel next to the stage.
- **Home page**:
  - a pick of the day, plus a "Surprise me" button that opens a random pick
  - a "This or that" game
  - the number ones
  - a trending-this-week ticker
  - animated stats
  - "Pick up where you left off"
- **Thumbnails** for every pick: posters, artist photos, book covers, place photos, logos and phones from Wikipedia/Wikimedia Commons (`img` + `imgPage` in the data files). Picks without a good match show a coloured initials tile. Each item sheet credits its image source.
- **Search everything** across all 1,000 picks and the category names, in English and Arabic. Press `/` or `Ctrl+K`. The empty search shows your recently viewed picks.
- **Filter, sort and tag chips** on every category.
- **Rate 1–10 and save to My list.** Both are stored in `localStorage`, so no account is needed. Your rating counts toward the community score you see.
- **Find it** links on every pick: Google Maps for places, restaurants and cafés; YouTube, Spotify and Anghami for songs; trailers and IMDb for films and series; Goodreads for books; specs for phones; store links for apps.
- **Back up / restore** My list as a JSON file to move it to another device.
- **Item sheet** with prev/next navigation (the ← → keys also work) and sharing through the Web Share API or the clipboard.
- **PWA**: a richer install dialog with screenshots (`assets/screenshots/`), works offline, shows an "update available" toast, and has home-screen shortcuts.
- **Responsive**: a top nav on desktop and a bottom tab bar plus bottom-sheet dialogs on phones.
- **Light and dark themes**: follows the system setting, with a manual toggle.

## Run locally

Service workers need `http://`, not `file://`. The repo includes a tiny server with no dependencies:

```bash
node scripts/serve.mjs 8080
```

Then open http://localhost:8080.

## Sharing and search engines

- **Share card:** `assets/social/og-image.jpg` (1200×630) is used for Open Graph and Twitter/X `summary_large_image` cards (Facebook, WhatsApp, LinkedIn, Telegram, X, iMessage).
- **Meta tags:** `index.html` has the description, canonical URL, `hreflang` for English/Arabic, theme colours, home-screen tags and JSON-LD (WebSite, Organization, WebApplication).
- **Per page:** every page and every opened pick updates the title, description and share tags while you browse.
- **Crawling:** `robots.txt` and `sitemap.xml` are in the root.
- **Site address:** the live address is assumed to be `https://samehbilal.github.io/top-100/`. If you host it elsewhere, replace that URL in `index.html`, `robots.txt` and `sitemap.xml`; social cards need the full address to show the image.

## Deploy

Upload the folder to any static host, such as GitHub Pages, Netlify or Cloudflare Pages. All paths are relative and routing uses the URL hash (`#/c/movies/12`), so it also works from a sub-path like `username.github.io/top-100/`.

## Project structure

```
index.html              App shell
css/styles.css          Core styles (design tokens at the top)
css/stages.css          Themed top-10 stages and home-page extras
css/theme.css           Visual theme: colours, Archivo/JetBrains Mono type, slabs, motion styles
js/motion.js            Scroll reveals, scroll-lit text, hero hand-off, mascot eyes
js/app.js               Router, views, search, ratings, PWA glue
js/stages.js            Themed top-10 stage per category
js/categories.js        The 10 categories (name, colour, tagline)
js/icons.js             Inline SVG icons
data/<category>.json    100 items per category
assets/art/             Category illustrations (from the original artwork)
assets/icons/           Logo + PWA icons
assets/video/           "How it works" video
sw.js                   Service worker (offline cache)
manifest.webmanifest    PWA manifest
scripts/serve.mjs       Local dev server
```

## Editing the lists

Each `data/<category>.json` file is an array of objects:

```json
{ "rank": 1, "name": "Cairo Station", "nameAr": "باب الحديد", "meta": "1958 · Youssef Chahine",
  "description": "One-line summary.", "rating": 9.6, "votes": 4821, "tags": ["Drama", "Classic"],
  "img": "https://upload.wikimedia.org/…/320px-Poster.jpg", "imgPage": "https://en.wikipedia.org/wiki/Cairo_Station" }
```

Keep `rank` running from 1 to 100 in order. Saved items and ratings are keyed by category + name, so they survive re-ranking.

**After changing any file, bump `VERSION` in `sw.js`.** Returning visitors then get the new precache and see the "new version available" prompt.
