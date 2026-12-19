# flyo★ — Y2K magazine redesign

**A redesign of [flyo405.com](https://flyo405.com) as a ripped 2004 Counter-Strike magazine:**
torn paper, photocopy grain, pink graffiti, pixel-art stickers and Windows 98 dialogs, rebuilt as a modern website.

## 👉 [Open the live site](https://kaito-ocean.github.io/flyo-redesign/)

No install needed, just click. Russian is the default; press **EN** in the top-right for English.

![Homepage cover](docs/home.jpg)
![Socials page: a 2004 desktop full of shortcuts](docs/socials.jpg)

---

## Things to try

| Do this | What happens |
|---|---|
| Click any video | It plays inside the site in a retro media-player window, with an "Up next" list |
| Press <kbd>/</kbd> or <kbd>Ctrl</kbd>+<kbd>K</kbd> | Search every video by title or channel |
| Press <kbd>`</kbd> (the key left of 1) | Opens a Counter-Strike–style console. Try `help`, `random`, `crosshair 1`, `sv_gravity 0` |
| Go to **Videos** | Filter by category and channel, and sort by date, views or length |
| Hover a thumbnail | The timecode scrubs along the "tape" |

## Run it on your own computer

You only need **[Node.js](https://nodejs.org)** (the LTS download, version 22 or newer).

**Easiest: double-click a launcher**

1. Download this project: the green **Code** button → **Download ZIP**, then unzip it.
2. Double-click the launcher for your system:
   - **Mac:** `start-mac.command`. If macOS blocks it the first time, right-click it → **Open** → **Open**.
   - **Windows:** `start-windows.bat`
3. Your browser opens the site. The first start takes a minute while it installs.

**Or from a terminal**

```bash
npm install
npm start
```

The site opens at <http://localhost:4321>. Press <kbd>Ctrl</kbd>+<kbd>C</kbd> in the terminal to stop it.

---

## For developers

| Command | Does |
|---|---|
| `npm start` | Dev server, opens the browser |
| `npm run build` | Static site in `dist/` |
| `npm run preview` | Serve the built site |
| `npm run sync` | Re-download the latest content (videos, views, links) from flyo405.com |

- **Stack:** [Astro](https://astro.build), plain CSS and small vanilla-JS modules. No UI framework.
- **Content:** real data from flyo405.com, stored in `public/video-index.json` and `src/data/site.json`. Nothing is made up.
- **Languages:** Russian at `/` and English at `/en/`. All strings are in `src/i18n/`.
- **Deploy:** every push to `main` publishes to GitHub Pages (`.github/workflows/deploy.yml`). Set `SITE_URL` and `BASE_PATH` to build for another domain or subfolder. The defaults target flyo405.com.
- **Design notes:** see [REDESIGN.md](REDESIGN.md) for the audit of the original site, the design system and the asset report.

---

Redesign concept for flyo405.com. All videos, thumbnails, channel names and links belong to flyo and the respective creators. Platform names and logos belong to their owners.
