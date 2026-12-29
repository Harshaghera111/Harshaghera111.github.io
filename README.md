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
| `css/base.css` | Design tokens, reset, header/nav, hero, field-pass card, ticker, the press preloader, cursor |
| `css/sections.css` | Mission, stats, work deck, four project illustrations, torn edges |
| `css/sections-b.css` | Toolkit bento, journey timeline, field wins, contact, footer, toast |
| `css/motion.css` | Reveal animations, responsive breakpoints, reduced-motion support |
| `css/fieldkit.css` | Field kit part 1: pass flip + passport, translator desk, receipts toggle, demo shells |
| `css/fieldkit-b.css` | Field kit part 2 + the wow batch: brief builder, field-note dialog, field console & Field Guide, sound toggle, print dossier, tear-off pass, Wire it up, N-body bench, Incident Room, Résumé press, mobile + reduced-motion tweaks |
| `script.js` | Preloader (with optional printer ratchet), cursor, role rotator, reveals, counters, sticky deck, tilt, marquee, N-body canvas, copy email, IST clock |
| `js/fieldkit.js` | Translator, Warden's desk, mock viva, ETA lab, GPU race, toolkit receipts |
| `js/fieldkit-b.js` | Pass flip, field passport + stamps, field-note dialog, brief builder, field console & Field Guide, sound synth + printer ratchet, tear-off pass, Wire it up, N-body bench, Incident Room, Résumé press |
| `js/nbody-worker.js` | Web Worker that runs the in-browser N-body micro-benchmark (seeded, deterministic) |
| `assets/favicon.svg` | Favicon |
| `assets/Harsh_Aghera_Resume.pdf` | One-page résumé PDF (hero link, Résumé press download/print, console) |

## Sections

- **Opening** — the press at work: a small dark press rig (brand strip, rail with a scanning print head, spinning rollers, output slot) feeds a cream proof sheet out of the rollers, laying down ink while the register target settles and the counter runs to 100%. A **Ship it** stamp lands, then the whole press lifts away on a torn edge to reveal the page. When sounds are on and the browser allows audio without a click, the print head also plays the same zig-zig-zig ratchet and a stamp thud. The print takes ~2.1 s, with a short hold and a 4.5 s safety cut-off; skipped under `prefers-reduced-motion` and with JS off.
- **Hero** — "HARSH / Aghera.", rotating role strip, field-pass card, quick links.
- **About** — dictionary definition of a forward-deployed engineer, three working-principle cards.
- **By the numbers** — animated counters (CGPA, projects, LeetCode, CUDA speedup).
- **Selected work** — Passmate, PrepFlow AI, DeliverIQ and a CUDA N-body simulation in a sticky-scroll card deck, each with hand-drawn CSS/SVG/canvas art and a **Wire it up** map of the real stack.
- **Toolkit** — scrolling marquees and a bento grid of languages, backend, frontend, data/AI, tools and currently-learning items.
- **On-Call Drill** — **The 9:05 PM Incident Room**, a playable on-call incident on the Passmate stack: read the logs, name the root cause, pick the fix and file a post-mortem.
- **Journey** — education and training timeline plus "Field wins" (PromptWars, Indiaspora Global AI Summit, LeetCode, AWS).
- **Contact** — email with copy button, socials, location and local IST clock, a **Brief Builder** that drafts a short email locally and opens it in your mail app, and a **Résumé press** that prints a miniature preview of the one-page résumé and then unlocks the real PDF to download or print.

## The field kit

- **Field pass** — the hero pass flips to show how Harsh works; the back also tracks your collected stamps.
- **Translator desk** — pick a messy problem ("Wardens drown in paper passes") and see the shipped project that answers it.
- **Warden's desk** — review three gate-pass requests with Approve / Send back; late returns get flagged in the audit log.
- **Mock viva** — answer a DSA, DBMS or React question and get an instant rubric score with what was missing.
- **ETA lab** — move distance, prep time, weather and load sliders to see a toy delivery estimate and the 40-minute promise.
- **Race the GPU** — replay the CUDA N-body benchmark: 10,000 bodies, 100 steps, 0.177 s on the GPU vs 140.38 s on the CPU (~793×).
- **Toolkit receipts** — toggle short notes showing where each tool was actually used.
- **Field passport** — collect four stamps as you read (About → Listen, Work → Build, Journey → Prove, Contact → Ship). All four unlock **Field Note #001**; stamps live for the current page visit only and every fresh page load (reload included) starts back at 0/4.
- **Field console** — press `/` or `Ctrl/Cmd+K` (or the footer button) to jump to sections and the Incident Room, start a demo, copy the email, open the stamp card or download the résumé.
- **Field Guide answers** — type a question into the Field Console ("why FDE", "what's your stack", "what is the incident room", "how do I print the dossier", "printer sound", "sudo"…) and the console answers in its own field-guide card.
- **Tactile sound** — the header **SOUNDS** toggle (or the **Press sound** chip beside *Print my résumé*) synthesises small Web Audio clicks, stamps, dings and a printer ratchet (no audio files, no network). Off by default; the choice is remembered per browser. Pressing *Print my résumé* when you've never touched the switch turns sound on so the press can whir — if you've explicitly muted sounds, it stays silent. The opening press's whir and stamp only play when sounds are on and the browser permits audio before a click (autoplay policy); the Résumé press always has a click gesture, so its sound works whenever sounds are on.
- **Field Dossier (print)** — `@media print` strips the chrome and interactive demos and lays the page out as an A4 dossier; use **Print dossier** in the footer or `Ctrl/Cmd+P`.
- **Tear off your pass** — once all four stamps are collected, **Tear off your pass** draws a stamped 1080×1350 Field Pass PNG on a canvas in your browser and downloads it as `harsh-aghera-field-pass.png`.
- **Wire it up** — each project card's **Wire it up** button swaps the miniature demo for a hand-drawn map of what was actually built; every node is clickable and explains its layer.
- **Run it yourself (N-body bench)** — inside the CUDA demo, run a real N = 1,000 × 40-step direct O(N²) simulation in a Web Worker on your own device and compare normalised throughput with the CUDA kernel's ≈ 28.25B pair-interactions/s. Explicitly *not a like-for-like race*; fixed seed, `performance.now()` timing.
- **The 9:05 PM Incident Room** — a fictional, local-only on-call drill on the Passmate stack: five evidence cards (app, API, SQLite, auth, gate scanner) unlock the diagnosis after three opens; pick the root cause and the fix, write or draft a one-line post-mortem, file the report with a RESOLVED stamp and a drill score, copy it, or run the drill again.
- **Résumé press** — a miniature printing press in Contact: press **Print my résumé** and the head scans the rail while a mini one-page sheet feeds out and inks line by line (~3.2 s), then pops off the machine with a **Fresh off the press** stamp. While it prints, a synthesised **zig-zig-zig printer ratchet** plays (stepped pulses that rise and fall with the head's passes, a tick on each turnaround and paper-feed hiss, panned left↔right) — gated by the **Press sound** chip, which mirrors the header SOUNDS toggle. Only when it's done do **Download PDF** (saves the real `Harsh_Aghera_Resume.pdf`) and **Open PDF to print** (opens the PDF in a new tab to print/save from your viewer) unlock. **Print it again** re-runs the press; the preview facts match the real PDF.

### Demo honesty

Every interactive piece runs entirely in the browser with deterministic, hand-written logic — there are no API calls, no AI requests and no network calls. The Warden's desk, mock viva, ETA lab and GPU race are labelled as playable demos that illustrate the real projects' behaviour; the actual stacks (Passmate's REST API + SQLite, PrepFlow's Gemini questions + Groq LLaMA 3.1 grading, DeliverIQ's model trained on 41,944 orders, the CUDA N-body code) are described separately in the project copy, and **Wire it up** shows those stacks layer by layer. The ETA lab is a simple estimate (base 24 km/h, rain ×1.18, 40-minute promise), not the trained model. The **Run it yourself** bench is a real JS N-body run, but its ratio against CUDA compares normalised throughput, not the same N, step count or hardware; the GPU reference numbers (N = 10,000, 100 steps, 0.177 s kernel time on an RTX 5050) are Harsh's own measurements. The **9:05 PM Incident Room** uses fictional logs and a fictional student on Passmate's real stack; no real users, no network. The Brief Builder only composes a `mailto:` draft — nothing is sent from the page. The **Résumé press** is a drawn miniature press, not a real printer: its preview is HTML/CSS rendered in the browser from the same facts as the real one-page PDF, and **Download PDF** / **Open PDF to print** simply hand off to the actual PDF file (download, or a new tab where printing happens in your PDF viewer). Its zig-zig-zig printing sound is synthesised live with the Web Audio API (no samples, no audio files, no network); playback never blocks or throws when a browser's autoplay policy keeps the opening press silent.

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
- Field kit demos and dialogs are keyboard-accessible (console: arrows, Home/End, Enter, Esc; pass card: Enter/Space; Incident Room and Résumé press: native buttons + live status regions; native `<dialog>` focus handling) and respect `prefers-reduced-motion` (instant GPU race and instant résumé print, no pulse/stamp/reveal animations, shorter auto-note delay).
