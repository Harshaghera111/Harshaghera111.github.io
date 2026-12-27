# Harsh Aghera — Portfolio

A hand-built, single-page portfolio for **Harsh Aghera**, aspiring Forward-Deployed Engineer and B.Tech CSE undergrad at Dayananda Sagar University.

The design is an editorial "field notes" scrapbook: warm paper, ink, vermilion, cobalt and acid-lime accents, with tape strips, torn paper edges, sticky notes, a rotating field-pass card and a sticky-stacking project deck. On top of that sits a **pop-up field lab** — small interactive "field kit" pieces (a translator desk, four playable project demos, a stamp passport and a command console) built from the same paper-and-ink world.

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
| `css/fieldkit.css` | Field kit part 1: pass flip + passport, translator desk, receipts toggle, demo shells |
| `css/fieldkit-b.css` | Field kit part 2: brief builder, field-note dialog, field console, mobile + reduced-motion tweaks |
| `script.js` | Preloader, cursor, role rotator, reveals, counters, sticky deck, tilt, marquee, N-body canvas, copy email, IST clock |
| `js/fieldkit.js` | Translator, Warden's desk, mock viva, ETA lab, GPU race, toolkit receipts |
| `js/fieldkit-b.js` | Pass flip, field passport + stamps, field-note dialog, brief builder, field console |
| `assets/favicon.svg` | Favicon |
| `assets/Harsh_Aghera_Resume.pdf` | Résumé linked from the hero |

## Sections

- **Hero** — "HARSH / Aghera.", rotating role strip, field-pass card, quick links.
- **About** — dictionary definition of a forward-deployed engineer, three working-principle cards.
- **By the numbers** — animated counters (CGPA, projects, LeetCode, CUDA speedup).
- **Selected work** — Passmate, PrepFlow AI, DeliverIQ and a CUDA N-body simulation in a sticky-scroll card deck, each with hand-drawn CSS/SVG/canvas art.
- **Toolkit** — scrolling marquees and a bento grid of languages, backend, frontend, data/AI, tools and currently-learning items.
- **Journey** — education and training timeline plus "Field wins" (PromptWars, Indiaspora Global AI Summit, LeetCode, AWS).
- **Contact** — email with copy button, socials, location and local IST clock, plus a **Brief Builder** that drafts a short email locally and opens it in your mail app.

## The field kit

- **Field pass** — the hero pass flips to show how Harsh works; the back also tracks your collected stamps.
- **Translator desk** — pick a messy problem ("Wardens drown in paper passes") and see the shipped project that answers it.
- **Warden's desk** — review three gate-pass requests with Approve / Send back; late returns get flagged in the audit log.
- **Mock viva** — answer a DSA, DBMS or React question and get an instant rubric score with what was missing.
- **ETA lab** — move distance, prep time, weather and load sliders to see a toy delivery estimate and the 40-minute promise.
- **Race the GPU** — replay the CUDA N-body benchmark: 10,000 bodies, 100 steps, 0.177 s on the GPU vs 140.38 s on the CPU (~793×).
- **Toolkit receipts** — toggle short notes showing where each tool was actually used.
- **Field passport** — collect four stamps as you read (About → Listen, Work → Build, Journey → Prove, Contact → Ship). All four unlock **Field Note #001**; stamps persist per browser session via `sessionStorage`.
- **Field console** — press `/` or `Ctrl/Cmd+K` (or the footer button) to jump to sections, start a demo, copy the email, open the stamp card or download the résumé.

### Demo honesty

Every interactive piece runs entirely in the browser with deterministic, hand-written logic — there are no API calls, no AI requests and no network calls. The Warden's desk, mock viva, ETA lab and GPU race are labelled as playable demos that illustrate the real projects' behaviour; the actual stacks (Passmate's REST API + SQLite, PrepFlow's Gemini questions + Groq LLaMA 3.1 grading, DeliverIQ's model trained on 41,944 orders, the CUDA N-body code) are described separately in the project copy. The ETA lab is a simple estimate (base 24 km/h, rain ×1.18, 40-minute promise), not the trained model. The Brief Builder only composes a `mailto:` draft — nothing is sent from the page.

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
- Field kit demos and dialogs are keyboard-accessible (console: arrows, Home/End, Enter, Esc; pass card: Enter/Space; native `<dialog>` focus handling) and respect `prefers-reduced-motion` (instant GPU race, shorter auto-note delay).
