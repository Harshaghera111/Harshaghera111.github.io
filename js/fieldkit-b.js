/* ============================================================
   HARSH AGHERA — PORTFOLIO
   js/fieldkit-b.js · pop-up field lab (part 2)
   hero pass flip, field passport + field note, brief builder,
   field console (command palette). No network calls.
   ============================================================ */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const UI = window.HarshUI || { toast: () => {}, copyText: async () => false, isReduced: () => false };
  const isReduced = () => UI.isReduced();
  const root = document.documentElement;
  const EMAIL = 'agheraharsh2@gmail.com';

  /* storage that degrades to in-memory if sessionStorage is blocked */
  const memoryStore = {};
  const store = {
    get(key) {
      try { return window.sessionStorage.getItem(key); } catch (err) { return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null; }
    },
    set(key, value) {
      memoryStore[key] = value;
      try { window.sessionStorage.setItem(key, value); } catch (err) { /* memory fallback already set */ }
    }
  };

  function syncModalLock() {
    root.classList.toggle('modal-open', Boolean(document.querySelector('dialog[open]')));
  }

  // `dialog.close()` can leave the `open` attribute in the DOM for a frame or two,
  // which would keep the scroll lock on. Release it using the live `.open` state.
  function releaseModalLock() {
    const stillOpen = [noteDialog, consoleDialog].some((d) => d && d.open);
    if (!stillOpen) root.classList.remove('modal-open');
  }

  /* ==========================================================
     FIELD SOUNDS — tactile audio, off by choice, no network
     ========================================================== */
  const SOUND_KEY = 'harsh-field-sound-v1';
  let soundOn = false;
  try { soundOn = JSON.parse(localStorage.getItem(SOUND_KEY) || 'false') === true; } catch (err) { /* default off */ }
  let audioCtx;
  function ensureCtx() {
    if (!audioCtx && typeof AudioContext !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    return audioCtx;
  }
  function playSound(kind) {
    if (!soundOn) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    const t = kind === 'click' ? 0.06 : kind === 'stamp' ? 0.28 : kind === 'paper' ? 0.14 : kind === 'ding' ? 0.5 : 0.06;
    if (kind === 'click') {
      osc.type = 'square'; osc.frequency.setValueAtTime(110, now); osc.frequency.exponentialRampToValueAtTime(420, now + 0.03);
      gain.gain.setValueAtTime(0.09, now); gain.gain.exponentialRampToValueAtTime(0.001, now + t);
    } else if (kind === 'stamp') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(120, now); osc.frequency.exponentialRampToValueAtTime(62, now + 0.15);
      gain.gain.setValueAtTime(0.18, now); gain.gain.linearRampToValueAtTime(0, now + t);
    } else if (kind === 'paper') {
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(380, now); osc.frequency.setValueAtTime(640, now + 0.05);
      gain.gain.setValueAtTime(0.06, now); gain.gain.exponentialRampToValueAtTime(0.001, now + t);
    } else if (kind === 'ding') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(900, now); osc.frequency.setValueAtTime(1350, now + 0.22);
      gain.gain.setValueAtTime(0.11, now); gain.gain.exponentialRampToValueAtTime(0.001, now + t);
    }
    osc.start(now); osc.stop(now + t + 0.03);
  }

  const soundToggle = $('[data-sound-toggle]');
  if (soundToggle) {
    function setSoundUI() {
      soundToggle.setAttribute('aria-pressed', String(soundOn));
      soundToggle.setAttribute('aria-label', soundOn ? 'Field sounds on — turn off' : 'Field sounds off — turn on');
      soundToggle.classList.toggle('is-muted', !soundOn);
      const use = soundToggle.querySelector('use');
      if (use) use.setAttribute('href', soundOn ? '#i-speaker' : '#i-speaker-off');
    }
    setSoundUI();
    soundToggle.addEventListener('click', () => {
      soundOn = !soundOn;
      try { localStorage.setItem(SOUND_KEY, JSON.stringify(soundOn)); } catch (err) { /* storage blocked */ }
      setSoundUI();
      playSound(soundOn ? 'ding' : 'click');
    });
  }

  /* ==========================================================
     WIRE IT UP — swap a project’s local demo for its real-stack map
     ========================================================== */
  $$('[data-wire-toggle]').forEach((btn) => {
    const project = btn.closest('.project');
    const art = project ? $('.project-art', project) : null;
    const panel = art ? $('[data-wire-panel]', art) : null;
    if (!art || !panel) return;
    const label = $('[data-wire-label]', btn);
    const nodes = $$('[data-wire-node]', panel);
    const detailTitle = $('[data-wire-detail] strong', panel);
    const detailText = $('[data-wire-detail] p', panel);

    function selectWireNode(node) {
      nodes.forEach((n) => n.setAttribute('aria-pressed', String(n === node)));
      if (!node) return;
      const nameEl = node.querySelector('b');
      if (detailTitle) detailTitle.textContent = nameEl ? nameEl.textContent : '';
      if (detailText) detailText.textContent = node.dataset.note || '';
    }

    nodes.forEach((node) => node.addEventListener('click', () => {
      selectWireNode(node);
      playSound('click');
    }));

    btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      art.classList.toggle('is-wired', on);
      panel.hidden = !on;
      btn.setAttribute('aria-pressed', String(on));
      if (label) label.textContent = on ? 'Back to demo' : 'Wire it up';
      if (on) {
        playSound('paper');
        const current = nodes.find((n) => n.getAttribute('aria-pressed') === 'true') || nodes[0];
        selectWireNode(current);
      }
    });
  });

  function selectContents(el) {
    if (!el) return;
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    } catch (err) {
      // selection is best-effort
    }
  }

  /* ==========================================================
     1. HERO FIELD PASS — click / Enter / Space to flip
     ========================================================== */
  const passCard = $('[data-pass-card]');
  let passFlipped = false;

  function setPassFlip(on) {
    if (!passCard) return;
    passFlipped = on;
    playSound('paper');
    passCard.classList.toggle('is-flipped', on);
    passCard.setAttribute('aria-pressed', String(on));
    passCard.setAttribute(
      'aria-label',
      on
        ? 'Field pass back: how I operate, plus collected stamps. Flip to see the front.'
        : 'Field pass front. Flip it to read how I operate and track collected stamps.'
    );
    const front = $('.pass-face--front', passCard);
    const back = $('.pass-face--back', passCard);
    if (front) front.setAttribute('aria-hidden', String(on));
    if (back) back.setAttribute('aria-hidden', String(!on));
  }

  if (passCard) {
    setPassFlip(false);
    passCard.addEventListener('click', () => setPassFlip(!passFlipped));
    passCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setPassFlip(!passFlipped);
      }
    });
  }

  /* ==========================================================
     2. FIELD PASSPORT — stamps + Field Note unlock
     ========================================================== */
  const STAMP_KEYS = ['listen', 'build', 'prove', 'ship'];
  const SECTION_STAMPS = { about: 'listen', work: 'build', journey: 'prove', contact: 'ship' };
  const STAMP_NAMES = { listen: 'Listen', build: 'Build', prove: 'Prove', ship: 'Ship' };
  const PASS_KEY = 'harsh-field-pass-v1';

  let savedPass = {};
  try {
    savedPass = JSON.parse(store.get(PASS_KEY) || '{}') || {};
  } catch (err) {
    savedPass = {};
  }
  const collected = new Set(
    Array.isArray(savedPass.stamps) ? savedPass.stamps.filter((key) => STAMP_KEYS.includes(key)) : []
  );
  let autoNoteShown = Boolean(savedPass.autoNoteShown);

  function persistPass() {
    store.set(PASS_KEY, JSON.stringify({ stamps: Array.from(collected), autoNoteShown }));
  }

  const passport = $('[data-passport]');
  const passportPanel = $('#passport-panel');
  const passportToggle = $('[data-passport-toggle]');
  const passportClose = $('[data-passport-close]');
  const miniStamps = $$('[data-mini-stamp]');
  const stampRows = $$('[data-stamp-row]');
  const passportCounts = $$('[data-passport-count]');
  const noteBtn = $('[data-note-open]');
  const noteState = $('[data-note-state]');
  const passReady = $('[data-pass-ready]');
  const miniCount = $('[data-mini-count]');
  const consoleStampCount = $('[data-console-stamp-count]');
  const consoleNoteRow = $('[data-console-note-row]');
  const tearButtons = $$('[data-tear-pass]');
  const tearState = $('[data-tear-state]');

  const noteDialog = $('#field-note-dialog');
  const consoleDialog = $('#field-console');

  function openNote() {
    if (!noteDialog) return;
    setPassportPanel(false, false);
    if (consoleDialog && consoleDialog.open) closeConsole(false);
    if (noteDialog.open) return;
    if (typeof noteDialog.showModal === 'function') noteDialog.showModal();
    else noteDialog.setAttribute('open', '');
    syncModalLock();
    const x = $('.note-x', noteDialog);
    if (x) x.focus({ preventScroll: true });
  }

  function closeNote() {
    if (!noteDialog || !noteDialog.open) return;
    if (typeof noteDialog.close === 'function') noteDialog.close();
    else noteDialog.removeAttribute('open');
    // release the scroll lock right away — the native `close` event can land a
    // few frames late, and a queued smooth scroll must not run against it
    releaseModalLock();
  }

  function renderPassport(popKey) {
    const count = collected.size;
    const complete = count === STAMP_KEYS.length;

    passportCounts.forEach((el) => { el.textContent = `${count}/${STAMP_KEYS.length}`; });
    if (miniCount) miniCount.textContent = String(count);
    if (consoleStampCount) consoleStampCount.textContent = `${count}/${STAMP_KEYS.length}`;

    miniStamps.forEach((el) => {
      const key = el.dataset.miniStamp;
      const on = collected.has(key);
      el.classList.toggle('is-collected', on);
      if (on && key === popKey) {
        el.classList.remove('is-pop');
        void el.offsetWidth;
        el.classList.add('is-pop');
        window.setTimeout(() => el.classList.remove('is-pop'), 750);
      }
    });

    stampRows.forEach((row) => {
      const key = row.dataset.stampRow;
      const on = collected.has(key);
      row.classList.toggle('is-collected', on);
      const status = $('[data-stamp-status]', row);
      if (status) status.textContent = on ? 'Collected' : 'Not yet';
    });

    if (passport) passport.classList.toggle('is-complete', complete);
    if (passCard) passCard.classList.toggle('is-complete', complete);

    if (noteBtn) {
      noteBtn.disabled = !complete;
      noteBtn.setAttribute('aria-disabled', String(!complete));
    }
    if (noteState) {
      noteState.textContent = complete
        ? 'Unlocked — read it now'
        : `Unlock at 4/4 stamps · ${STAMP_KEYS.length - count} to go`;
    }
    if (passReady) {
      passReady.textContent = complete
        ? 'FIELD-READY · Field Note #001 unlocked'
        : 'Catch all 4 stamps as you explore';
    }
    if (consoleNoteRow) consoleNoteRow.hidden = !complete;
    tearButtons.forEach((btn) => {
      btn.disabled = !complete;
      btn.setAttribute('aria-disabled', String(!complete));
    });
    if (tearState) {
      tearState.textContent = complete
        ? 'PNG keepsake · 4/4 stamps'
        : `Locked until 4/4 stamps · ${STAMP_KEYS.length - count} to go`;
    }
  }

  /* ==========================================================
     TEAR OFF YOUR PASS — draws a keepsake PNG on a canvas
     ========================================================== */
  function roundRectPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function drawSpark(c, cx, cy, r, color) {
    c.save();
    c.translate(cx, cy);
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.34;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
    c.restore();
  }

  function drawFieldPass() {
    const W = 1080, H = 1350;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const INK = '#14130f', PAPER = '#f2ecdf', CARD = '#fbf6ea', ORANGE = '#ff4a1c', BLUE = '#1f3bff', GREEN = '#1faa59';
    const mono = (size, weight = 600) => `${weight} ${size}px "JetBrains Mono", Consolas, monospace`;
    const sans = (size, weight = 600) => `${weight} ${size}px "Space Grotesk", "Segoe UI", sans-serif`;
    const serif = (size) => `italic 400 ${size}px "Instrument Serif", Georgia, serif`;
    const hand = (size) => `600 ${size}px "Caveat", "Segoe Script", cursive`;
    c.textBaseline = 'alphabetic';

    // paper + dot grid + soft colour washes
    c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(20, 19, 15, .075)';
    for (let y = 30; y < H; y += 36) {
      for (let x = 30; x < W; x += 36) {
        c.beginPath(); c.arc(x, y, 1.6, 0, Math.PI * 2); c.fill();
      }
    }
    let g = c.createRadialGradient(950, 130, 10, 950, 130, 430);
    g.addColorStop(0, 'rgba(255, 74, 28, .24)'); g.addColorStop(1, 'rgba(255, 74, 28, 0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(80, 1250, 10, 80, 1250, 360);
    g.addColorStop(0, 'rgba(31, 59, 255, .13)'); g.addColorStop(1, 'rgba(31, 59, 255, 0)');
    c.fillStyle = g; c.fillRect(0, 800, W, H - 800);

    // card
    c.save();
    c.shadowColor = 'rgba(20, 19, 15, .28)'; c.shadowBlur = 0; c.shadowOffsetX = 10; c.shadowOffsetY = 12;
    c.fillStyle = CARD; roundRectPath(c, 44, 44, W - 88, H - 88, 36); c.fill();
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 4; roundRectPath(c, 44, 44, W - 88, H - 88, 36); c.stroke();
    c.save();
    c.setLineDash([10, 12]); c.strokeStyle = 'rgba(20, 19, 15, .28)'; c.lineWidth = 2;
    roundRectPath(c, 66, 66, W - 132, H - 132, 22); c.stroke();
    c.restore();

    // top meta row
    c.fillStyle = INK; c.font = mono(21, 600);
    c.textAlign = 'left'; c.fillText('FIELD PASS  ·  NO. 001', 94, 128);
    c.textAlign = 'right'; c.fillText('HARSHAGHERA111.GITHUB.IO', W - 94, 128);
    c.strokeStyle = 'rgba(20, 19, 15, .25)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(94, 152); c.lineTo(W - 94, 152); c.stroke();

    // name lockup
    c.textAlign = 'left';
    c.fillStyle = INK; c.font = sans(152, 700);
    c.fillText('Harsh', 88, 322);
    drawSpark(c, 548, 226, 26, ORANGE);
    drawSpark(c, 598, 190, 11, BLUE);
    c.font = serif(232);
    const nameW = c.measureText('Aghera').width;
    c.fillStyle = ORANGE; c.fillRect(134, 462, nameW - 38, 28);
    c.fillStyle = INK; c.fillText('Aghera', 102, 512);
    c.fillStyle = ORANGE; c.beginPath(); c.arc(102 + nameW + 26, 492, 15, 0, Math.PI * 2); c.fill();

    // role pill
    c.font = mono(21, 600);
    const role = 'ASPIRING FORWARD-DEPLOYED ENGINEER';
    const pillW = c.measureText(role).width + 52;
    roundRectPath(c, 92, 556, pillW, 52, 26);
    c.fillStyle = CARD; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    c.fillStyle = INK; c.fillText(role, 118, 590);

    // divider
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(94, 654); c.lineTo(W - 94, 654); c.stroke();

    // info column
    const dateStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const rows = [
      ['ROLE', 'Aspiring FDE'],
      ['BASE', 'Bengaluru, IN'],
      ['VISITOR', 'Field Passholder'],
      ['STAMPED', dateStr],
    ];
    rows.forEach(([label, value], i) => {
      const y = 706 + i * 78;
      c.textAlign = 'left';
      c.fillStyle = 'rgba(20, 19, 15, .55)'; c.font = mono(17, 600);
      c.fillText(label, 94, y);
      c.fillStyle = INK; c.font = sans(33, 600);
      c.fillText(value, 94, y + 36);
    });

    // stamps grid (right)
    c.textAlign = 'right'; c.fillStyle = 'rgba(20, 19, 15, .55)'; c.font = mono(17, 600);
    c.fillText('4 / 4 STAMPS COLLECTED', W - 94, 676);
    const stamps = [
      { label: 'LISTEN', num: '01', color: ORANGE, rot: -0.13, cx: 742, cy: 768 },
      { label: 'BUILD', num: '02', color: BLUE, rot: 0.1, cx: 912, cy: 768 },
      { label: 'PROVE', num: '03', color: GREEN, rot: -0.08, cx: 742, cy: 950 },
      { label: 'SHIP', num: '04', color: INK, rot: 0.12, cx: 912, cy: 950 },
    ];
    stamps.forEach((s) => {
      c.save();
      c.translate(s.cx, s.cy);
      c.rotate(s.rot);
      c.globalAlpha = 0.07; c.fillStyle = s.color;
      c.beginPath(); c.arc(0, 0, 66, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = s.color; c.lineWidth = 7;
      c.beginPath(); c.arc(0, 0, 72, 0, Math.PI * 2); c.stroke();
      c.save();
      c.setLineDash([5, 5]); c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, 59, 0, Math.PI * 2); c.stroke();
      c.restore();
      c.fillStyle = s.color; c.textAlign = 'center';
      c.font = mono(15, 700); c.fillText(s.num, 0, -34);
      c.font = sans(27, 700); c.fillText(s.label, 0, 4);
      c.fillRect(-20, 14, 40, 2.5);
      c.font = mono(10, 600); c.fillText('FIELD VERIFIED', 0, 38);
      c.restore();
    });

    // divider
    c.strokeStyle = 'rgba(20, 19, 15, .3)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(94, 1062); c.lineTo(W - 94, 1062); c.stroke();

    // barcode
    c.fillStyle = INK;
    let bx = 94, seed = 17;
    for (let i = 0; i < 52 && bx < 372; i++) {
      seed = (seed * 73 + 41) % 97;
      const bw = 2 + (seed % 4);
      if (i % 2 === 0) c.fillRect(bx, 1092, bw, 76);
      bx += bw + 3;
    }
    c.textAlign = 'left'; c.font = mono(14, 500); c.fillStyle = 'rgba(20, 19, 15, .6)';
    c.fillText('PASS NO. 001  ·  4/4 STAMPS', 94, 1196);

    // handwritten sign-off + site
    c.save();
    c.translate(986, 1118); c.rotate(-0.045);
    c.textAlign = 'right'; c.fillStyle = INK; c.font = hand(52);
    c.fillText('Shipped, not just studied.', 0, 0);
    c.restore();
    c.textAlign = 'right'; c.fillStyle = INK; c.font = mono(15, 500);
    c.fillText('Issued ' + dateStr + '  ·  harshaghera111.github.io', W - 94, 1164);
    c.fillStyle = 'rgba(20, 19, 15, .6)'; c.font = mono(15, 500);
    c.fillText('@Harshaghera111  ·  Bengaluru, IN', W - 94, 1192);

    // footer line
    c.textAlign = 'center'; c.fillStyle = 'rgba(20, 19, 15, .58)'; c.font = mono(15, 500);
    c.fillText('STAMPED BY EXPLORING THE FIELD NOTES AT HARSHAGHERA111.GITHUB.IO', W / 2, 1266);
    return cv;
  }

  async function tearOffPass() {
    if (collected.size < STAMP_KEYS.length) {
      UI.toast('Collect all 4 stamps to tear off your pass');
      return;
    }
    playSound('paper');
    const canDraw = typeof document.createElement('canvas').getContext === 'function';
    if (!canDraw) { UI.toast('This browser cannot draw your pass'); return; }
    try {
      if (document.fonts && document.fonts.ready) {
        await Promise.race([document.fonts.ready, new Promise((resolve) => window.setTimeout(resolve, 1200))]);
      }
    } catch (err) { /* use fallback fonts */ }
    let blob;
    try {
      blob = await new Promise((resolve) => drawFieldPass().toBlob(resolve, 'image/png'));
    } catch (err) { blob = null; }
    if (!blob) { UI.toast('Could not draw your pass in this browser'); return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'harsh-aghera-field-pass.png';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    UI.toast('Pass torn off — saved as harsh-aghera-field-pass.png');
  }

  tearButtons.forEach((btn) => btn.addEventListener('click', tearOffPass));

  let panelOpen = false;
  function setPassportPanel(open, moveFocus = true) {
    if (!passportPanel || !passportToggle) return;
    panelOpen = open;
    passportPanel.hidden = !open;
    passportToggle.setAttribute('aria-expanded', String(open));
    passportToggle.setAttribute('aria-label', open ? 'Close field pass stamps' : 'Open field pass stamps');
    if (open && moveFocus) {
      const first = $('a, button', passportPanel);
      if (first) first.focus({ preventScroll: true });
    }
  }

  function collectStamp(key) {
    if (!key || collected.has(key)) return;
    collected.add(key);
    persistPass();
    renderPassport(key);

    const count = collected.size;
    if (count === STAMP_KEYS.length) {
      playSound('stamp');
      if (!autoNoteShown) {
        autoNoteShown = true;
        persistPass();
        window.setTimeout(() => openNote(), isReduced() ? 350 : 1000);
      } else {
        UI.toast('Field Pass complete — Field Note #001 is in your stamp card');
      }
    } else {
      playSound('stamp');
      UI.toast(`Field Pass ${count}/4 · ${STAMP_NAMES[key]} stamp collected`);
    }
  }

  if (passportToggle) {
    passportToggle.addEventListener('click', () => setPassportPanel(!panelOpen));
  }
  if (passportClose) {
    passportClose.addEventListener('click', () => {
      setPassportPanel(false);
      if (passportToggle) passportToggle.focus({ preventScroll: true });
    });
  }
  if (passportPanel) {
    stampRows.forEach((row) => row.addEventListener('click', () => setPassportPanel(false, false)));
  }
  if (noteBtn) {
    noteBtn.addEventListener('click', () => {
      setPassportPanel(false, false);
      openNote();
    });
  }
  document.addEventListener('click', (e) => {
    if (!panelOpen || !passport) return;
    if (!passport.contains(e.target)) setPassportPanel(false, false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panelOpen && !(noteDialog && noteDialog.open) && !(consoleDialog && consoleDialog.open)) {
      setPassportPanel(false);
      if (passportToggle) passportToggle.focus({ preventScroll: true });
    }
  });

  /* collect stamps as sections enter the reading band */
  const stampTargets = Object.keys(SECTION_STAMPS)
    .map((id) => ({ id, key: SECTION_STAMPS[id], el: document.getElementById(id) }))
    .filter((item) => item.el);

  // Position-based instead of IntersectionObserver: the observer can defer its
  // first callback for a few frames (background tabs, heavy scroll), which made
  // stamps show up late or not at all until the next scroll.
  const checkStamps = () => {
    if (collected.size === STAMP_KEYS.length) return;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    const bandTop = vh * 0.28;
    const bandBottom = vh * 0.54;
    stampTargets.forEach((item) => {
      if (collected.has(item.key)) return;
      const r = item.el.getBoundingClientRect();
      if (r.top <= bandBottom && r.bottom >= bandTop) collectStamp(item.key);
    });
  };
  window.addEventListener('scroll', checkStamps, { passive: true });
  window.addEventListener('resize', checkStamps, { passive: true });
  window.addEventListener('load', checkStamps);
  checkStamps();

  /* Field Note dialog wiring */
  if (noteDialog) {
    $$('[data-note-close]', noteDialog).forEach((btn) => btn.addEventListener('click', closeNote));
    noteDialog.addEventListener('click', (e) => {
      if (e.target === noteDialog) closeNote();
    });
    noteDialog.addEventListener('close', syncModalLock);
    noteDialog.addEventListener('cancel', () => window.setTimeout(releaseModalLock, 0));
    const briefBtn = $('[data-note-brief]', noteDialog);
    if (briefBtn) {
      briefBtn.addEventListener('click', () => {
        closeNote();
        window.setTimeout(() => {
          const builder = $('#brief-builder');
          if (!builder) return;
          builder.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
          const target = $('.brief-chip.is-active', builder) || $('.brief-chip', builder);
          if (target) target.focus({ preventScroll: true });
        }, isReduced() ? 20 : 120);
      });
    }
  }

  /* render initial passport, then auto-open the note if 4/4 was already reached */
  renderPassport();
  if (collected.size === STAMP_KEYS.length && !autoNoteShown) {
    autoNoteShown = true;
    persistPass();
    window.setTimeout(() => openNote(), isReduced() ? 350 : 1100);
  }

  /* ==========================================================
     3. BRIEF BUILDER — live composed email draft (nothing sent)
     ========================================================== */
  const brief = $('#brief-builder');
  if (brief) {
    const chips = $$('.brief-chip', brief);
    const areaSel = $('#brief-area', brief);
    const timeSel = $('#brief-timeline', brief);
    const nameInput = $('#brief-name', brief);
    const contextInput = $('#brief-context', brief);
    const subjectEl = $('[data-brief-subject]', brief);
    const bodyEl = $('[data-brief-body]', brief);
    const mailLink = $('[data-brief-mail]', brief);
    const paper = $('.brief-paper', brief);
    const copyBriefBtn = $('[data-brief-copy]', brief);

    const AREA_TEXT = {
      campus: { title: 'Campus ops / internal tools', phrase: 'campus operations and internal tools' },
      ai: { title: 'AI / LLM applications', phrase: 'AI and LLM applications' },
      data: { title: 'Data / predictions / ML', phrase: 'data, predictions and ML' },
      gpu: { title: 'GPU / performance', phrase: 'GPU performance and systems' },
      fullstack: { title: 'Full-stack product build', phrase: 'full-stack product builds' },
      open: { title: 'An open problem to shape', phrase: 'whatever problem needs solving' }
    };

    let intent = 'internship';
    let draft = { subject: '', body: '' };

    const sentence = (str) => {
      const s = str.trim().replace(/[.]+$/, '');
      if (!s) return '';
      return s.charAt(0).toUpperCase() + s.slice(1) + '.';
    };

    function composeBrief() {
      const area = AREA_TEXT[areaSel.value] || AREA_TEXT.open;
      const timeline = timeSel.options[timeSel.selectedIndex].textContent.trim();
      const name = nameInput.value.replace(/\s+/g, ' ').trim();
      const context = contextInput.value.replace(/\s+/g, ' ').trim();
      const signoff = name || '[your name]';

      let intro = '';
      if (name && context) intro = `${name} here. ${sentence(context)}`;
      else if (name) intro = `I’m ${name}.`;
      else if (context) intro = sentence(context);

      const greeting = 'Hi Harsh,';
      let subject = '';
      let purpose = '';
      let detail = '';
      let close = 'Thanks,';

      if (intent === 'project') {
        subject = `Project enquiry · ${area.title}`;
        purpose = `I’m reaching out about a project. We have a problem around ${area.phrase}, and I’d like to explore working on it with you.`;
        detail = 'I can share a short rundown of what we’re building, what’s already in place, and where we’re stuck. Would you be open to a 20-minute call to see if it’s a fit?';
      } else if (intent === 'hello') {
        subject = `Just saying hi${name ? ' — ' + name : ''}`;
        purpose = 'Just reaching out to say hi — no pitch attached. Your portfolio caught my attention, especially the working demos.';
        detail = `I’d love to hear what you’re exploring around ${area.phrase}. If you’re ever up for swapping notes, I’d enjoy that.`;
        close = 'Cheers,';
      } else {
        subject = `Internship / role · ${area.title}`;
        purpose = `I’m reaching out about an internship or role. The area I’d be most excited to work on is ${area.phrase}.`;
        detail = 'Your work across Passmate, PrepFlow AI and DeliverIQ stood out to me. Would you be open to a short conversation about whether there’s a fit?';
      }

      const timelineLine = `Timeline: ${timeline}.`;
      const blocks = [greeting];
      if (intro) blocks.push(intro);
      blocks.push(purpose);
      blocks.push(purpose && !intro ? `${timelineLine}` : timelineLine);
      blocks.push(detail);
      blocks.push(`${close}\n${signoff}`);

      const body = blocks.join('\n\n');
      draft = { subject, body };

      if (subjectEl) subjectEl.textContent = subject;
      if (bodyEl) bodyEl.textContent = body;
      if (mailLink) {
        mailLink.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        mailLink.setAttribute('aria-label', `Open draft email in your mail app: ${subject}`);
      }
    }

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        intent = chip.dataset.briefIntent || 'internship';
        chips.forEach((c) => {
          const on = c === chip;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        composeBrief();
      });
    });

    [areaSel, timeSel, nameInput, contextInput].forEach((field) => {
      field.addEventListener('input', composeBrief);
      field.addEventListener('change', composeBrief);
    });

    if (copyBriefBtn) {
      const copyLabel = $('span', copyBriefBtn);
      let copyTimer = null;
      copyBriefBtn.addEventListener('click', async () => {
        const text = `To: ${EMAIL}\nSubject: ${draft.subject}\n\n${draft.body}`;
        let ok = false;
        try {
          ok = await UI.copyText(text);
        } catch (err) {
          ok = false;
        }
        window.clearTimeout(copyTimer);
        if (ok) {
          copyBriefBtn.classList.add('is-copied');
          if (copyLabel) copyLabel.textContent = 'Copied';
          UI.toast('Brief copied — paste it into your mail app');
          copyTimer = window.setTimeout(() => {
            copyBriefBtn.classList.remove('is-copied');
            if (copyLabel) copyLabel.textContent = 'Copy brief';
          }, 2100);
        } else {
          selectContents(paper);
          if (copyLabel) copyLabel.textContent = 'Select & copy';
          UI.toast('Clipboard blocked — draft selected, press Ctrl+C');
          copyTimer = window.setTimeout(() => {
            if (copyLabel) copyLabel.textContent = 'Copy brief';
          }, 2600);
        }
      });
    }

    composeBrief();
  }

  /* ==========================================================
     4. FIELD CONSOLE — accessible command palette
     ========================================================== */
  const consoleInput = $('#console-input');
  const consoleItems = consoleDialog ? $$('[data-console-item]', consoleDialog) : [];
  const consoleEmpty = consoleDialog ? $('[data-console-empty]', consoleDialog) : null;
  const consoleGroups = consoleDialog ? $$('.console-group', consoleDialog) : [];
  let consoleFiltered = [];
  let consoleActive = 0;

  function isNoteLocked(item) {
    return item.dataset.consoleType === 'note' && collected.size < STAMP_KEYS.length;
  }

  function renderConsoleActive(scroll) {
    consoleItems.forEach((item) => {
      const on = item === consoleFiltered[consoleActive];
      item.classList.toggle('is-active', on);
      item.setAttribute('aria-selected', String(on));
    });
    const current = consoleFiltered[consoleActive];
    if (current && consoleInput) {
      consoleInput.setAttribute('aria-activedescendant', current.id);
      if (scroll) current.scrollIntoView({ block: 'nearest' });
    } else if (consoleInput) {
      consoleInput.removeAttribute('aria-activedescendant');
    }
  }

  // Field Guide entries are phrased as questions so they never hijack a plain
  // keyword search like "demo", "stack" or "stamp" — those still filter the list.
  const GUIDE = [
    { re: /\bwhy (an? )?fde\b|\bwhat('s| is) an? fde\b|\bforward[- ]deployed engineer\b|\bwhy forward[- ]deployed\b/, a: 'A Forward-Deployed Engineer sits between the code and the people who use it — translating messy problems into working systems, then staying to make sure they actually ship. That’s what I’m building toward.', m: 'Role · why FDE' },
    { re: /\bhardest (bug|problem|part|thing)\b|\bworst bug\b|\bbiggest bug\b|\bdebug story\b/, a: 'Chasing precision in the CUDA N-body: the GPU path runs 793× faster than the CPU path on 10,000 bodies, but it still has to agree with the reference answer within 5.7×10⁻⁶. Speed is the easy part — agreeing on the answer is the job.', m: 'Debug story · CUDA N-body' },
    { re: /\bwhat (are|r) (you|u) learning\b|\blearning (now|currently|next)\b|\bwhat('s| is) next\b/, a: 'Going deeper into systems: CUDA kernels and performance, production ETA and ML pipelines, and interfaces that feel physical, not just responsive. Everything here is built in public.', m: 'Currently learning' },
    { re: /^(should i |why |can i )?hire( you| him)?\??$|\bwhy hire\b|\bshould i hire\b/, a: 'I’m open to FDE / SDE internships in Bengaluru and remote. Drop a line via the contact form or the brief builder below — I reply fast.', m: 'Open to work · try “hire”' },
    { re: /^(just )?ship it\??$|\bhow do you ship\b|\bshipping mantra\b/, a: 'Ship early, ship ugly, then make it crafty. Every demo here runs locally in your browser — no fake AI, no backend theater.', m: 'Mantra · try “ship it”' },
    { re: /^sudo\b|\bwhoami\b|^root\??$|\badmin access\b/, a: 'Access denied — but nice try. Use the Field Console instead: press / anywhere, then type what you need.', m: 'Easter egg · try “sudo”' },
    { re: /\bwhat('s| is) (your|the) (tech )?stack\b|\byour stack\b|\btech stack\b/, a: 'Java · DSA · React · Node · FastAPI · CUDA · SQLite · GitHub Pages. Everything here is static HTML/CSS/JS — no build step, no trackers, no network calls.', m: 'Tech stack' },
  ];

  function renderConsoleGuide(query) {
    const guide = $('.field-guide', consoleDialog);
    if (!guide) return false;
    const q = query.toLowerCase().trim();
    const entry = GUIDE.find((item) => item.re.test(q));
    if (!entry) {
      guide.hidden = true;
      return false;
    }
    const ans = guide.querySelector('.fg-answer');
    const meta = guide.querySelector('.fg-meta');
    if (ans) ans.textContent = entry.a;
    if (meta) meta.textContent = entry.m;
    guide.hidden = false;
    consoleItems.forEach((item) => { item.parentElement.hidden = true; });
    consoleGroups.forEach((g) => { g.hidden = true; });
    if (consoleEmpty) consoleEmpty.hidden = true;
    consoleFiltered = [];
    consoleActive = 0;
    renderConsoleActive(false);
    return true;
  }

  function filterConsole(query) {
    if (!consoleDialog) return;
    // field guide answers for curious typing
    if (renderConsoleGuide(query)) return;
    const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    consoleItems.forEach((item) => {
      const haystack = `${item.textContent} ${item.dataset.consoleKeywords || ''}`.toLowerCase();
      const match = !isNoteLocked(item) && terms.every((term) => haystack.includes(term));
      item.parentElement.hidden = !match;
    });
    consoleGroups.forEach((group) => {
      let sib = group.nextElementSibling;
      let any = false;
      while (sib && !sib.classList.contains('console-group')) {
        if (!sib.hidden) { any = true; break; }
        sib = sib.nextElementSibling;
      }
      group.hidden = !any;
    });
    consoleFiltered = consoleItems.filter((item) => !item.parentElement.hidden);
    if (consoleEmpty) consoleEmpty.hidden = consoleFiltered.length > 0;
    consoleActive = 0;
    renderConsoleActive(false);
  }

  function closeConsole(restoreFocus = true) {
    if (!consoleDialog || !consoleDialog.open) return;
    playSound('click');
    if (typeof consoleDialog.close === 'function') {
      consoleDialog.close(restoreFocus ? '' : undefined);
    } else {
      consoleDialog.removeAttribute('open');
    }
    releaseModalLock();
  }

  function focusSoon(selector, delay) {
    window.setTimeout(() => {
      const target = $(selector);
      if (target) target.focus({ preventScroll: true });
    }, delay);
  }

  function runConsoleItem(item) {
    const type = item.dataset.consoleType;
    if (type === 'external' || type === 'resume') {
      // let the anchor's native target="_blank" / download behaviour run
      closeConsole();
      return;
    }

    if (type === 'scroll' || type === 'demo') {
      const id = (item.getAttribute('href') || '').replace('#', '');
      const target = id ? document.getElementById(id) : null;
      closeConsole();
      if (!target) return;
      window.setTimeout(() => {
        const scrollTarget = type === 'demo' && target.closest('.project') ? target.closest('.project') : target;
        scrollTarget.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
        try { window.history.replaceState(null, '', '#' + id); } catch (err) { /* ignore */ }
        if (type === 'demo') {
          const first = $('button:not([disabled]), input:not([disabled]), select, textarea', target);
          if (first) window.setTimeout(() => first.focus({ preventScroll: true }), isReduced() ? 30 : 700);
        }
      }, 70);
      return;
    }

    if (type === 'brief') {
      closeConsole();
      window.setTimeout(() => {
        const builder = $('#brief-builder');
        if (!builder) return;
        builder.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
        const chip = $('.brief-chip.is-active', builder) || $('.brief-chip', builder);
        if (chip) chip.focus({ preventScroll: true });
      }, 80);
      return;
    }

    if (type === 'copy') {
      closeConsole();
      window.setTimeout(() => {
        const copyBtn = $('#copy-email');
        if (copyBtn) copyBtn.click();
      }, 90);
      return;
    }

    if (type === 'passport') {
      closeConsole(false);
      window.setTimeout(() => {
        setPassportPanel(true, false);
        if (passport) passport.scrollIntoView({ block: 'nearest' });
        setPassportPanel(true, true);
      }, 80);
      return;
    }

    if (type === 'note') {
      closeConsole(false);
      window.setTimeout(() => openNote(), 80);
      return;
    }

    closeConsole();
  }

  function openConsole() {
    if (!consoleDialog) return;
    if (noteDialog && noteDialog.open) return;
    if (consoleDialog.open) {
      if (consoleInput) { consoleInput.focus({ preventScroll: true }); consoleInput.select(); }
      return;
    }
    if (consoleInput) consoleInput.value = '';
    filterConsole('');
    playSound('paper');
    if (typeof consoleDialog.showModal === 'function') consoleDialog.showModal();
    else consoleDialog.setAttribute('open', '');
    syncModalLock();
    if (consoleInput) {
      consoleInput.focus({ preventScroll: true });
      consoleInput.setSelectionRange(consoleInput.value.length, consoleInput.value.length);
    }
  }

  if (consoleDialog && consoleInput) {
    // the full placeholder is too long for a phone-width input
    const consoleNarrow = window.matchMedia('(max-width: 520px)');
    const setConsolePlaceholder = () => {
      consoleInput.placeholder = consoleNarrow.matches ? 'Jump to a section or demo…' : 'Jump to a section, try a demo, copy email…';
    };
    setConsolePlaceholder();
    if (typeof consoleNarrow.addEventListener === 'function') consoleNarrow.addEventListener('change', setConsolePlaceholder);

    $$('[data-console-open]').forEach((btn) => btn.addEventListener('click', openConsole));
    const consoleClose = $('[data-console-close]', consoleDialog);
    if (consoleClose) consoleClose.addEventListener('click', () => closeConsole());
    consoleDialog.addEventListener('click', (e) => {
      if (e.target === consoleDialog) closeConsole();
    });
    consoleDialog.addEventListener('close', syncModalLock);
    consoleDialog.addEventListener('cancel', () => window.setTimeout(releaseModalLock, 0));

    consoleInput.addEventListener('input', () => filterConsole(consoleInput.value));
    consoleInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && consoleFiltered.length) {
        e.preventDefault();
        consoleActive = (consoleActive + 1) % consoleFiltered.length;
        renderConsoleActive(true);
      } else if (e.key === 'ArrowUp' && consoleFiltered.length) {
        e.preventDefault();
        consoleActive = (consoleActive - 1 + consoleFiltered.length) % consoleFiltered.length;
        renderConsoleActive(true);
      } else if (e.key === 'Home' && consoleFiltered.length) {
        e.preventDefault();
        consoleActive = 0;
        renderConsoleActive(true);
      } else if (e.key === 'End' && consoleFiltered.length) {
        e.preventDefault();
        consoleActive = consoleFiltered.length - 1;
        renderConsoleActive(true);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (consoleFiltered[consoleActive]) consoleFiltered[consoleActive].click();
      }
    });

    consoleItems.forEach((item) => {
      item.addEventListener('click', (e) => {
        if (item.dataset.consoleType === 'external' || item.dataset.consoleType === 'resume') {
          runConsoleItem(item);
          return;
        }
        e.preventDefault();
        runConsoleItem(item);
      });
    });

    // Pointer selection follows real mouse movement only. A stationary cursor can
    // end up over a different row when the list re-filters under it, and that must
    // not steal the keyboard's current choice.
    consoleDialog.addEventListener('pointermove', (e) => {
      const item = e.target && e.target.closest ? e.target.closest('[data-console-item]') : null;
      if (!item || item.parentElement.hidden) return;
      const idx = consoleFiltered.indexOf(item);
      if (idx !== -1 && idx !== consoleActive) {
        consoleActive = idx;
        renderConsoleActive(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      const target = e.target;
      const editable = target && (
        target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable
      );
      const isSlash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !editable;
      const isCmdK = (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k';
      if (isSlash || isCmdK) {
        if (noteDialog && noteDialog.open) return;
        e.preventDefault();
        openConsole();
      }
    });

    // keep the list in sync if stamps unlock while the console is open (rare, but harmless)
    filterConsole('');
  }
})();
