# developerajgit.github.io

Portfolio of **Ajay Kumar Gannamaneni**, Microsoft MVP (Power Apps) and Power Platform Architect.
Served by GitHub Pages at https://developerajgit.github.io.

The site is hand-built static HTML, CSS and JavaScript, with no framework and no build step.

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | The page |
| `assets/styles.css` | Design tokens for the four themes (Midnight, Ember, Jade, Sakura), glass and glow effects, layout |
| `assets/main.js` | Navigation, reveal-on-scroll, article list, MVP figures |
| `assets/fx.js` | Theme switcher, sky particles, cursor spotlight, card tilt, counters, featured article covers |
| `brand.html`, `assets/brand.css`, `assets/brand.js` | Live UI brand kit: themes, colour, type, effects, components, motion, rules, tokens |
| `assets/img/covers/` | Article cover art used in the Writing section (WebP; `assets/img/og.jpg` stays JPEG for social previews) |
| `assets/architecture.js` | Interactive reference architecture |
| `assets/articles.js` | Index of LinkedIn articles (title, date, URL, topic) |
| `assets/data/mvp.json` | MVP figures shown on the page (see below) |
| `assets/powerfx.js` | A small Power Fx interpreter used by the Canvas Apps playground |
| `assets/playground/` | One module per playground tab: `architect`, `flow`, `canvas`, `codeapps`, `agent`, `sharepoint`, `dataverse`, `apis`, `alm`. `core.js` holds shared helpers and `boot.js` builds the tabs. `lazy.js` is the only one the pages include: it loads `powerfx.js` and the modules when the playground nears the viewport, the URL is `#play-…`, or "Ask my agent" is pressed |
| `assets/playground.css` | Playground styles |
| `assets/dojo.css`, `assets/dojo.js` | Professional view: Dusk Orange theme tokens, At a glance, case study and credential styles, theme sync and toasts |
| `anime.html`, `assets/anime-mode.css`, `assets/anime-mode.js` | Anime mode: the original anime site (Autumn Shinobi theme, intro, Shinobi profile, Jutsu Lab, missions, chakra spiral, shuriken, ramen easter egg) |
| `assets/trophy3d.js`, `assets/img/trophy/` | 3D MVP trophy (WebGL), textured with artwork extracted from a photo of the award |
| `assets/vendor/three-r128.min.js` | Self-hosted three.js r128 (MIT). The award photo shows first; three.js and the WebP textures load only on mouse hover over the photo or the "View in 3D" button |
| `assets/Ajay-Kumar-Gannamaneni-CV.pdf`, `cv.html` | Downloadable CV; `cv.html` is the print source for the PDF. Keep it single-column and print from Chrome (Save as PDF, A4) so ATS parsers get TrueType text in reading order; it fits one page |
| `robots.txt`, `sitemap.xml`, `404.html` | Crawling rules, a sitemap listing only the main page, and the GitHub Pages not-found page (absolute links, no shared assets) |
| `assets/depth.css`, `assets/depth.js` | 3D layer: hero parallax scene (pointer, or gyro on Android), extruded headings, flip-able holographic MVP card with an orbiting seal ring, tilt + glare on cards, 3D scroll reveals, pressable 3D keys |
| `assets/anime/` | Pieces copied from the `UI/` kit: `core/` (tokens, base, `AnimeUI`), `fx/impact.*`, and components 01 eyecatch preloader, 04 command palette, 17 status window, 25 next-episode footer |

To add a playground tab, create a module that calls `PG.register({ id, order, group, short, name, color, icon, init })`, then add it to the `FILES` list in `assets/playground/lazy.js`, before `boot.js`.

## Professional view and Anime mode

`index.html` is the professional view (the default). `anime.html` is Anime mode: the original anime site, kept as it was, with `assets/anime-mode.css` and `assets/anime-mode.js`. The **Anime** switch in the nav, the Ctrl/⌘ K menu, or typing `anime` anywhere moves between the two pages. The choice is never stored and the main link never redirects: every visit to `index.html` opens the professional view, even in a browser that tried Anime mode before. (Older versions stored `mode` in `localStorage`; `index.html` now deletes that key.) `anime.html` is marked `noindex` so search engines only list the professional page. The switch styles are shared in `assets/mode-switch.css`.

## Content-Security-Policy

`index.html` and `anime.html` each set a CSP in a `<meta>` tag (GitHub Pages can't send headers). Each page's theme-init inline script is allowed by its SHA-256 hash, so if you edit that script, recompute the hash (swap the filename below) and update that page's `script-src` value:

```sh
python3 -c "import re,hashlib,base64;s=open('index.html').read();m=re.search(r'<script>(.*?)</script>',s,re.S);print('sha256-'+base64.b64encode(hashlib.sha256(m.group(1).encode()).digest()).decode())"
```

## Updating the MVP count

Every place that shows the number of Power Apps MVPs in India reads `assets/data/mvp.json`. The browser fetches it on each visit, so a change to that file goes live on the next page load:

```json
{ "powerAppsMvpsInIndia": 11, "asOf": "2025-12-01" }
```

## Run locally

Open `index.html` directly, or serve the folder (for example `python3 -m http.server`) so `mvp.json` is fetched the same way it is in production.
