# flyo405.com: Y2K magazine redesign

A ripped 2004 Counter-Strike magazine, rebuilt as a modern site. Same content and features
as https://flyo405.com, new visual identity.

```bash
npm install
npm run dev      # http://localhost:4321  (RU at /, EN at /en/)
npm run build    # static output in dist/
npm run sync     # refresh content from the live site (see "Data" below)
```

## 1. Audit of the live site (source of truth)

The original repository was not available, so the audit was done against the published site.

| Area | Finding |
|---|---|
| Framework / build | Astro, static output, Tailwind-style utility classes. Rebuilt here in **Astro** too, so it maps onto the real repo. |
| Routing | RU at root (`/`, `/videos/` …), EN under `/en/`. Trailing slashes. 404 page with both languages. |
| Data | `/video-index.json` (64 videos: id, title, channel, description, date, duration, views, flags `pf` portfolio / `sh` short) plus page-level data rendered at build time from YouTube. |
| Player | `<dialog data-player>`: any `[data-video-id]` link opens a youtube-nocookie embed. `?v=` deep links, back button closes, Up Next follows the clicked section's order, portfolio mode shows a credit line, "Order an edit" and "Subscribe to flyo". |
| Search | Fuse.js overlay. Opens with the button, `/` or Ctrl/Cmd+K, has arrow-key navigation, Enter plays. |
| Console | `` ` `` toggles a CS-style console with about 40 commands (play, pause, volume, map, lang, sound, cl_showfps, crosshair, sv_gravity …). |
| Videos page | Category (All / Edits), channel and sort filters, URL sync, 24 per page, Show more plus auto-load, empty state with reset. 58 archive items, 54 shown under "All". |
| Portfolio | 6 projects, creator filter (`?author=`), featured CS2 MENACE, "Worked with" (Aveo, MADE IN CSGO, Logan Fletcher). |
| Extras | First-visit intro animation, interface sounds (off by default), Twitch-live badge, tab title and blinking favicon while playing, remembered language, avatar and WebP fallbacks, reveal-on-scroll. |
| Risks | (1) Barlow Condensed has **no Cyrillic** and most titles are Russian, so it is paired with *Fira Sans Extra Condensed* Black Italic. (2) The real build pipeline (YouTube API) isn't here, so content is a **snapshot** (see Data). |

All of the above is reimplemented in `src/scripts/*`. These are readable ports of the original bundles, with the same events (`player:open`, `flyo:player-*`), storage keys and URL parameters.

## 2. Data

`scripts/sync-live.mjs` reads the live site and writes:

- `public/video-index.json`: the original index, byte-for-byte.
- `src/data/site.json`: hero video, homepage row order, archive flags, channels, collaborators, portfolio authors and socials.

Pages render from these files. No titles, links or numbers are typed by hand. FAQ text is in `src/data/faq.js`, copied verbatim.

**When merging into the real repo:** replace the sync script with the original YouTube data loader and keep the same field names. Subscriber counts are stored as the rounded values the live site shows (for example 13.9K → 13900), so they display identically.

## 3. Design system

- **Tokens and textures:** `src/styles/global.css` holds the palette, a layered background (void, soft photocopy noise, 32px grid, scattered marks, dust) and paper surfaces (light / grey / dark / purple / newsprint). All textures are generated SVG data URIs, so there are no image downloads.
- **TornPaper:** `components/deco/TornPaper.astro` with deterministic `clip-path` rips (`lib/torn.js`) in the light, grey, dark, purple and news variants.
- **Scribble:** `components/deco/Scribble.astro`. Hand-drawn arrows, chevrons, stars, underline, circle, smiley, crown and zigzag, roughened by one shared SVG filter.
- **Pixel:** `components/deco/Pixel.astro`. Original pixel art (smiley, heart, cursor, hand, star, cat, soldier, `<3` bubble, controller, floppy, CPU, RAM, GPU, mouse, keyboard, headphones) as crisp SVG.
- **RetroWindow:** `components/deco/RetroWindow.astro`. Win98/XP chrome. Decorative controls are inert. Only real buttons are interactive. The hero "Subscribe?" window's **Yes** is the real subscribe link and **No** closes the window.
- **Buttons:** OS bevel buttons and pink buttons that press down 2px.
- **VideoCard:** printed thumbnail on paper. Hovering zooms the image 1.03, shows a retro play button, adds a pink marker underline, and scrubs the timecode along the tape.
- **Fonts:** Barlow Condensed 800i plus Fira Sans Extra Condensed 800i (display, Cyrillic), Press Start 2P (labels only), Inter (body), Caveat (handwriting), JetBrains Mono (console). All self-hosted through `@fontsource`.
- **Motion:** respects `prefers-reduced-motion`. The real cursor is never replaced; the console's `crosshair 1` is opt-in, as on the original.

## 4. Asset report

**Authentic assets in use (nothing generated stands in for them):**

| Asset | Source |
|---|---|
| All video and portfolio thumbnails | `i.ytimg.com` (same URLs and WebP→JPG fallback as live) |
| Homepage cover photo | flyo's own thumbnail for *НОВЫЕ БАГИ НА НОВОМ CACHE* (`Gl-H6N_Ni8E`), printed in grayscale |
| Cover scrap and Portfolio featured image | Optimized CS2 MENACE frames from the live site (`public/media/`) |
| New-video hero | Optimized *ПОШЛИ ИГРАТЬ* frames from the live site (`public/media/`) |
| Footer banner | Same Cache thumbnail, duotone on purple paper |
| Channel, collaborator and author avatars | `yt3.ggpht.com`, as on live |
| Favicons, manifest icons, sounds, robots, sitemap | Copied from the live site into `public/` |

**Missing assets (optional, nothing is blocked by them).** Drop these files in and point the cover at them:

```
public/assets/
  branding/
    flyo-logo-white.svg        # vector wordmark, if one exists (the current logo is live text, styled)
  characters/
    cs2-soldier-cutout.png     # transparent cutout of an in-game soldier from flyo's own footage/renders
  photos/
    map-dust2-*.webp           # flyo's own CS2 screenshots (grayscale works best), for more collage scraps
    setup-*.webp               # real photos of the PC, mouse, keyboard and headphones for the FAQ, if any exist
```

Check usage rights for any official Valve renders before adding them.

## 5. Notes

- Video titles and channel names keep their original casing. Only section headings are set uppercase.
- Decorative handwritten notes ("works by flyo", "stay tuned…") are in `deco.*` keys in `src/i18n/strings.js`, in both languages. They make no factual claims about flyo.
- Please review the copy and visuals before publishing.

## 6. Hand-made pass

A second pass to remove signs of "generated" design:

- **Less decoration, concentrated on the cover.** Stickers, scribbles and pixel sprites were cut by about 40% elsewhere. Generic notes ("watch this one!", "click!", "stay tuned…", "issue #01", "spec sheet") are gone.
- **Irregular tilts.** Each print gets a stable tilt from its video id: about 80% sit straight and about 20% are knocked 1.6–3.8° crooked. No repeating patterns or periodic grid offsets.
- **Natural tears.** `lib/torn.js` uses a random walk with occasional deep bites and uneven spacing. `TornPaper` shows the paper's white fibre core along torn edges.
- **Varied headings** (`components/deco/Heading.astro`): plain, chevron (used once), ransom-note letters, rubber stamp, and label-maker tape.
- **Fewer repeated gags.** `.exe` windows remain only on the cover, the Socials desktop and the 404 page. Empty states are paper notes.
- **Personal pixel art.** A hand-drawn @flyo405 avatar replaces the stock smiley. The cover window shows a C4 and the footer an AWP.
- **Calm motion.** The only scroll animation left is the Edits prints dropping onto their board.

Still to do with real material: hand-drawn marker scans, real handwriting, real paper and tape photos, and copy in flyo's own voice.
