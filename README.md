# Harsh Aghera — Portfolio

A hand-built, single-page portfolio for **Harsh Aghera**, aspiring Forward-Deployed Engineer and B.Tech CSE undergrad at Dayananda Sagar University.

The design is an editorial "field notes" scrapbook: warm paper, ink, vermilion, cobalt and acid-lime accents, with tape strips, torn paper edges, sticky notes, a rotating field-pass card and a sticky-stacking project deck.

**Live site:** https://harshaghera111.github.io/

## Open it

No build step, no dependencies. Either:

1. **Double-click `index.html`** — everything runs from the static files.
2. Or serve the folder locally (recommended for clipboard + smooth fonts):

   ```powershell
   cd C:\Users\HARSH\portfolio
   python -m http.server 8123
   # then open http://127.0.0.1:8123
   ```

Deploy by uploading the whole `portfolio` folder to GitHub Pages, Netlify, Vercel, or any static host.

## What's inside

| File | Purpose |
| --- | --- |
| `index.html` | All page markup, inline SVG icon sprite and project artwork |
| `css/base.css` | Design tokens, reset, header/nav, hero, field-pass card, ticker, preloader, cursor |
| `css/sections.css` | Mission, stats, work deck, four project illustrations, torn edges |
| `css/sections-b.css` | Toolkit bento, journey timeline, field wins, contact, footer, toast |
| `css/motion.css` | Reveal animations, responsive breakpoints, reduced-motion support |
| `script.js` | Preloader, cursor, role rotator, reveals, counters, sticky deck, tilt, marquee, N-body canvas, copy email, IST clock |
| `assets/favicon.svg` | Favicon |
| `assets/Harsh_Aghera_Resume.pdf` | Résumé linked from the hero |

## Sections

- **Hero** — "HARSH / Aghera.", rotating role strip, field-pass card, quick links.
- **About** — dictionary definition of a forward-deployed engineer, three working-principle cards.
- **By the numbers** — animated counters (CGPA, projects, LeetCode, CUDA speedup).
- **Selected work** — Passmate, PrepFlow AI, DeliverIQ and a CUDA N-body simulation in a sticky-scroll card deck, each with hand-drawn CSS/SVG/canvas art.
- **Toolkit** — scrolling marquees and a bento grid of languages, backend, frontend, data/AI, tools and currently-learning items.
- **Journey** — education and training timeline plus "Field wins" (PromptWars, Indiaspora Global AI Summit, LeetCode, AWS).
- **Contact** — email with copy button, socials, location and local IST clock.

## Editing

- **Colours, fonts, spacing** live as CSS custom properties at the top of `css/base.css`.
- **Text and links** are plain HTML in `index.html`; project links are the `.project-links` anchors in the Work section.
- **Counters** use `data-count`, optional `data-decimals` and `data-suffix`.
- **Rotating hero roles** come from the `data-words` attribute on `#role-rotator` (pipe-separated).
- **Résumé** — replace `assets/Harsh_Aghera_Resume.pdf` with an updated file of the same name.

## Notes

- Fully responsive: desktop, tablet and mobile layouts (the sticky card deck becomes a stacked list under 960px).
- Respects `prefers-reduced-motion`; the N-body canvas pauses when off-screen.
- All animations are CSS/vanilla JS — no libraries, frameworks or trackers. Fonts load from Google Fonts, so the typography needs an internet connection (system fallbacks are defined).
- The copy-email button falls back to selecting the address if the browser blocks clipboard access.
