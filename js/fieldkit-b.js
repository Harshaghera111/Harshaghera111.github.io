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
  let soundPref = null; // null = never chosen, true/false = remembered choice
  try {
    const saved = localStorage.getItem(SOUND_KEY);
    if (saved !== null) soundPref = JSON.parse(saved) === true;
  } catch (err) { /* default off */ }
  let soundOn = soundPref === true;
  let audioCtx;
  function ensureCtx() {
    if (!audioCtx && typeof AudioContext !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    return audioCtx;
  }
  function playTone(ctx, kind) {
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
  // Browsers only allow Web Audio to start after a gesture. Some widgets chime
  // during page setup (with remembered sound on), so wait for the first real
  // interaction instead of waking a context that can only sit suspended.
  function canStartAudio() {
    if (!navigator.userActivation) return true; // older browser: just try
    return navigator.userActivation.hasBeenActive === true;
  }
  function playSound(kind) {
    if (!soundOn) return;
    if (!canStartAudio()) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    playTone(ctx, kind);
  }
  // Used by the opening press (no click has happened yet): only play into a
  // context that is already running, so nothing queues up to burst out later.
  function playSoundIfRunning(kind) {
    if (!soundOn || !audioCtx || audioCtx.state !== 'running') return;
    playTone(audioCtx, kind);
  }

  /* --- the printer: a pulsed stepper "zig-zig-zig" for both presses --- */
  let printToken = 0;
  let activePrint = null;

  function noiseFor(ctx) {
    if (!ctx._harshNoise) {
      const len = Math.floor(ctx.sampleRate * 1.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let seed = 0x9e3779b9;
      for (let i = 0; i < len; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        data[i] = (seed / 2147483648) - 1;
      }
      ctx._harshNoise = buf;
    }
    return ctx._harshNoise;
  }

  // Schedules a whole print run: paper hiss + motor hum under a print head that
  // zips across on every pass (pitch rising left→right, falling on the way
  // back) in ~22-per-second stepped pulses, with a tick at each turnaround.
  function schedulePrinter(ctx, t0, duration, passes, level) {
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, t0);
    master.gain.linearRampToValueAtTime(level, t0 + 0.045);
    master.gain.setValueAtTime(level, t0 + duration - 0.08);
    master.gain.linearRampToValueAtTime(0.0001, t0 + duration + 0.02);
    master.connect(ctx.destination);
    const noise = noiseFor(ctx);
    const sources = [];
    const passDur = duration / passes;
    const end = t0 + duration;

    // paper feed hiss
    const hiss = ctx.createBufferSource();
    hiss.buffer = noise; hiss.loop = true;
    const hissF = ctx.createBiquadFilter();
    hissF.type = 'highpass'; hissF.frequency.value = 2600;
    const hissG = ctx.createGain();
    hissG.gain.setValueAtTime(0.0001, t0);
    hissG.gain.linearRampToValueAtTime(0.014, t0 + 0.12);
    hissG.gain.setValueAtTime(0.014, Math.max(t0 + 0.13, t0 + duration - 0.12));
    hissG.gain.linearRampToValueAtTime(0.0001, t0 + duration);
    hiss.connect(hissF); hissF.connect(hissG); hissG.connect(master);
    hiss.start(t0); hiss.stop(end + 0.03); sources.push(hiss);

    // motor hum under the carriage
    const hum = ctx.createOscillator();
    hum.type = 'sawtooth'; hum.frequency.value = 56;
    const humF = ctx.createBiquadFilter();
    humF.type = 'lowpass'; humF.frequency.value = 210;
    const humG = ctx.createGain(); humG.gain.value = 0.03;
    hum.connect(humF); humF.connect(humG); humG.connect(master);
    hum.start(t0); hum.stop(end + 0.03); sources.push(hum);

    const STEP = 0.046; // ~22 zig-zigs per second
    for (let i = 0; i < passes; i++) {
      const tp = t0 + i * passDur;
      const span = Math.min(passDur * 0.88, end - tp);
      if (span < 0.05) break;
      const dir = i % 2 === 0 ? 1 : -1;
      // carriage zip: pulsed saw sweeping up on even passes, down on odd
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(dir > 0 ? 165 : 330, tp);
      osc.frequency.exponentialRampToValueAtTime(dir > 0 ? 330 : 165, tp + span);
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass'; filt.frequency.value = 1050; filt.Q.value = 1.3;
      const zipG = ctx.createGain();
      const steps = Math.max(2, Math.round(span / STEP));
      const step = span / steps;
      zipG.gain.setValueAtTime(0.0001, tp);
      for (let s = 0; s < steps; s++) {
        const ts = tp + s * step;
        const accent = s % 2 === 0 ? 1 : 0.72;
        zipG.gain.setValueAtTime(0.0001, ts);
        zipG.gain.linearRampToValueAtTime(0.078 * accent, ts + step * 0.24);
        zipG.gain.exponentialRampToValueAtTime(0.0009, ts + step * 0.92);
      }
      zipG.gain.setValueAtTime(0.0001, tp + span);
      osc.connect(filt); filt.connect(zipG);
      if (typeof ctx.createStereoPanner === 'function') {
        const pan = ctx.createStereoPanner();
        pan.pan.setValueAtTime(dir > 0 ? -0.4 : 0.4, tp);
        pan.pan.linearRampToValueAtTime(dir > 0 ? 0.4 : -0.4, tp + span);
        zipG.connect(pan); pan.connect(master);
      } else {
        zipG.connect(master);
      }
      osc.start(tp); osc.stop(tp + span + 0.04); sources.push(osc);

      // turnaround tick as the head reverses
      if (i > 0) {
        const tick = ctx.createBufferSource();
        tick.buffer = noise;
        const tF = ctx.createBiquadFilter();
        tF.type = 'bandpass'; tF.frequency.value = 2700; tF.Q.value = 1.2;
        const tG = ctx.createGain();
        tG.gain.setValueAtTime(0.085, tp);
        tG.gain.exponentialRampToValueAtTime(0.0006, tp + 0.04);
        tick.connect(tF); tF.connect(tG); tG.connect(master);
        tick.start(tp, (i * 0.153) % 0.8, 0.05); sources.push(tick);
      }
    }
    return { master, sources };
  }

  function haltActivePrint() {
    if (!activePrint) return;
    const { master, sources } = activePrint;
    activePrint = null;
    const ctx = audioCtx;
    if (ctx) {
      const now = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      } catch (err) { master.gain.value = 0; }
    }
    window.setTimeout(() => {
      sources.forEach((src) => { try { src.stop(); } catch (err) { /* not started yet */ } });
      try { master.disconnect(); } catch (err) { /* already disconnected */ }
    }, 110);
  }

  function printerStart(opts) {
    if (!soundOn) return false;
    const o = opts || {};
    // The opening press starts without a click. Unless a running context is
    // already there, only wake one when the browser says autoplay is allowed —
    // otherwise it would just sit suspended and log an autoplay warning. (The
    // Résumé press is called from a click, so it skips this check.)
    if (o.auto && !(audioCtx && audioCtx.state === 'running')) {
      let policy = 'disallowed';
      try {
        if (typeof navigator.getAutoplayPolicy === 'function') policy = navigator.getAutoplayPolicy('audiocontext');
      } catch (err) { /* treat as disallowed */ }
      if (policy !== 'allowed') return false;
    }
    const ctx = ensureCtx();
    if (!ctx) return false;
    const duration = Math.max(0.4, Math.min(16, Number(o.duration) || 2.1));
    const passes = Math.max(2, Math.round(Number(o.passes) || 8));
    const level = Math.max(0.15, Math.min(1.4, Number(o.level) || 0.95));
    const token = ++printToken;
    const begin = () => {
      if (token !== printToken || !soundOn || ctx.state !== 'running') return;
      haltActivePrint();
      activePrint = schedulePrinter(ctx, ctx.currentTime + 0.03, duration, passes, level);
    };
    if (ctx.state === 'running') {
      begin();
      return true;
    }
    try {
      const pending = ctx.resume();
      if (pending && typeof pending.then === 'function') pending.then(begin).catch(() => {});
    } catch (err) { /* stays silent until a gesture */ }
    return false;
  }

  function printerStop() {
    printToken += 1;
    haltActivePrint();
  }

  const soundToggle = $('[data-sound-toggle]');
  const soundMirrors = $$('[data-sound-mirror]');
  function setSoundUI() {
    if (soundToggle) {
      soundToggle.setAttribute('aria-pressed', String(soundOn));
      soundToggle.setAttribute('aria-label', soundOn ? 'Field sounds on — turn off' : 'Field sounds off — turn on');
      soundToggle.classList.toggle('is-muted', !soundOn);
      const use = soundToggle.querySelector('use');
      if (use) use.setAttribute('href', soundOn ? '#i-speaker' : '#i-speaker-off');
    }
    soundMirrors.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(soundOn));
      btn.setAttribute('aria-label', soundOn ? 'Press sound on — turn off' : 'Press sound off — turn on');
      const label = $('[data-rpress-sound-label]', btn);
      if (label) label.textContent = soundOn ? 'Press sound: on' : 'Press sound: off';
      const use = btn.querySelector('use');
      if (use) use.setAttribute('href', soundOn ? '#i-speaker' : '#i-speaker-off');
    });
  }
  function setSound(next, opts) {
    soundOn = Boolean(next);
    soundPref = soundOn;
    try { localStorage.setItem(SOUND_KEY, JSON.stringify(soundOn)); } catch (err) { /* storage blocked */ }
    if (!soundOn) printerStop();
    setSoundUI();
    if (!opts || !opts.silent) playSound(soundOn ? 'ding' : 'click');
  }
  setSoundUI();
  if (soundToggle) soundToggle.addEventListener('click', () => setSound(!soundOn));
  soundMirrors.forEach((btn) => btn.addEventListener('click', () => setSound(!soundOn)));

  // shared with script.js so the opening press can whir too
  UI.sounds = { isOn: () => soundOn, play: playSound, playIfRunning: playSoundIfRunning, printerStart, printerStop };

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

  /* ==========================================================
     RUN IT YOURSELF — N-body benchmark in a Web Worker
     ========================================================== */
  const benchRoot = $('[data-bench]');
  if (benchRoot) {
    const BENCH = { n: 1000, steps: 40, seed: 20261228 };
    // CUDA reference: 0.177 s kernel time for 10,000 bodies x 100 steps
    const GPU_REF_RATE = ((10000 * 9999 / 2) * 100) / 0.177;
    const runBtn = $('[data-bench-run]', benchRoot);
    const label = $('[data-bench-label]', benchRoot);
    const status = $('[data-bench-status]', benchRoot);
    const out = $('[data-bench-out]', benchRoot);
    const foot = $('[data-bench-foot]', benchRoot);
    const timeEl = $('[data-bench-time]', benchRoot);
    const pairsEl = $('[data-bench-pairs]', benchRoot);
    const ratioEl = $('[data-bench-ratio]', benchRoot);
    let busy = false;

    function fmtRate(rate) {
      if (rate >= 1e9) return (rate / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B/s';
      if (rate >= 1e6) return Math.round(rate / 1e6) + 'M/s';
      if (rate >= 1e3) return Math.round(rate / 1e3) + 'k/s';
      return Math.round(rate) + '/s';
    }
    function fmtSecs(secs) {
      if (secs < 0.001) return (secs * 1e6).toFixed(0) + ' µs';
      if (secs < 1) return (secs * 1000).toFixed(secs < 0.01 ? 2 : 1) + ' ms';
      return secs.toFixed(2) + ' s';
    }

    function renderBench(res, where) {
      const secs = Math.max(res.computeMs / 1000, 0.0001);
      const pairRate = res.pairInteractions / secs;
      const gap = GPU_REF_RATE / pairRate;
      timeEl.textContent = fmtSecs(secs);
      pairsEl.textContent = fmtRate(pairRate);
      ratioEl.textContent = '≈ ' + (gap >= 10 ? Math.round(gap) : gap.toFixed(1)) + '×';
      out.hidden = false;
      foot.hidden = false;
      foot.textContent = `Fixed seed · ${BENCH.n.toLocaleString('en-US')} bodies × ${BENCH.steps} steps = ${(res.pairInteractions / 1e6).toFixed(1)}M pair-updates, timed with performance.now() ${where}. Not a like-for-like race: the CUDA kernel is native C++ at N = 10,000 on an RTX 5050 (≈ ${fmtRate(GPU_REF_RATE)}). Throughput is normalised per pair-interaction.`;
      status.textContent = `Done in ${fmtSecs(secs)} — ${where === 'on the main thread' ? 'Worker unavailable' : 'on this device'}`;
      status.className = 'bench-status is-done';
      runBtn.disabled = false;
      runBtn.classList.remove('is-running');
      runBtn.classList.add('is-done');
      label.textContent = 'Run it again ↻';
      busy = false;
      playSound('ding');
    }

    function finishBenchErr(message) {
      busy = false;
      runBtn.disabled = false;
      runBtn.classList.remove('is-running');
      label.textContent = 'Run N-body on your device';
      status.textContent = message;
      status.className = 'bench-status is-err';
    }

    // Fallback if Workers are blocked — same deterministic loop on the main thread
    function runInline() {
      const n = BENCH.n, steps = BENCH.steps;
      let seed = BENCH.seed;
      const rnd = () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const x = new Float64Array(n), y = new Float64Array(n);
      const vx = new Float64Array(n), vy = new Float64Array(n);
      const ax = new Float64Array(n), ay = new Float64Array(n);
      const m = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        x[i] = rnd() * 2 - 1; y[i] = rnd() * 2 - 1;
        vx[i] = (rnd() - 0.5) * 0.4; vy[i] = (rnd() - 0.5) * 0.4;
        m[i] = 0.5 + rnd();
      }
      const eps2 = 0.01, dt = 0.01;
      const t0 = performance.now();
      for (let step = 0; step < steps; step++) {
        ax.fill(0); ay.fill(0);
        for (let i = 0; i < n; i++) {
          const xi = x[i], yi = y[i], mi = m[i];
          let axi = ax[i], ayi = ay[i];
          for (let j = i + 1; j < n; j++) {
            const dx = x[j] - xi, dy = y[j] - yi;
            const inv = 1 / (dx * dx + dy * dy + eps2);
            const f = inv * Math.sqrt(inv);
            const fx = dx * f, fy = dy * f;
            axi += fx * m[j]; ayi += fy * m[j];
            ax[j] -= fx * mi; ay[j] -= fy * mi;
          }
          ax[i] = axi; ay[i] = ayi;
        }
        for (let i = 0; i < n; i++) {
          vx[i] += ax[i] * dt; vy[i] += ay[i] * dt;
          x[i] += vx[i] * dt; y[i] += vy[i] * dt;
        }
      }
      const computeMs = performance.now() - t0;
      return { computeMs, pairInteractions: (n * (n - 1) / 2) * steps };
    }

    function runBench() {
      if (busy || !runBtn) return;
      busy = true;
      playSound('click');
      runBtn.disabled = true;
      runBtn.classList.remove('is-done');
      runBtn.classList.add('is-running');
      label.textContent = 'Integrating 1,000 bodies…';
      status.textContent = 'Running in a Web Worker — the page stays responsive';
      status.className = 'bench-status';

      function runOnMain() {
        window.setTimeout(() => {
          try { renderBench(runInline(), 'on the main thread'); }
          catch (err) { finishBenchErr('Could not finish the run in this browser'); }
        }, 40);
      }

      if (typeof Worker !== 'function') { runOnMain(); return; }

      let worker;
      try {
        worker = new Worker(new URL('js/nbody-worker.js', document.baseURI));
      } catch (err) { runOnMain(); return; }

      let settled = false;
      const stopWorker = () => {
        try { worker.terminate(); } catch (err) { /* already gone */ }
      };
      const guard = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        stopWorker();
        runOnMain();
      }, 8000);

      worker.onmessage = (event) => {
        const data = event.data || {};
        if (data.type !== 'done' || settled) return;
        settled = true;
        window.clearTimeout(guard);
        stopWorker();
        renderBench(data, 'in a Web Worker');
      };
      worker.onerror = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(guard);
        stopWorker();
        runOnMain();
      };
      worker.postMessage({ type: 'run', n: BENCH.n, steps: BENCH.steps, seed: BENCH.seed });
    }

    if (runBtn) runBtn.addEventListener('click', runBench);
  }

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

  // Every fresh page load starts at 0/4 — stamps live for this visit only.
  // Clear any pass saved by earlier builds so a reload never restores 4/4.
  try { window.sessionStorage.removeItem(PASS_KEY); } catch (err) { /* storage blocked — nothing to clear */ }
  const collected = new Set();
  let autoNoteShown = false;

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
    renderPassport(key);

    const count = collected.size;
    if (count === STAMP_KEYS.length) {
      playSound('stamp');
      if (!autoNoteShown) {
        autoNoteShown = true;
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

  /* render the passport at its default 0/4 state */
  renderPassport();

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
     3B. RÉSUMÉ PRESS — a tiny press that prints the one-page résumé
     ========================================================== */
  const rpress = $('[data-rpress]');
  if (rpress) {
    const PRINT_MS = 3200;
    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    const stage = $('[data-rpress-stage]', rpress);
    const goBtn = $('[data-rpress-go]', rpress);
    const goLabel = $('[data-rpress-go-label]', rpress);
    const statusEl = $('[data-rpress-status]', rpress);
    const phaseEl = $('[data-rpress-phase]', rpress);
    const countEl = $('[data-rpress-count]', rpress);
    const liveEl = $('[data-rpress-live]', rpress);
    const machineState = $('[data-rpress-machine-state]', rpress);
    const lines = $$('.rpress-line', rpress);
    const LINE_COUNT = lines.length || 11;
    const handoutLinks = $$('[data-rpress-handout] a', rpress);
    let printing = false;
    let printed = false;
    let printRaf = 0;

    function lockHandout(locked) {
      handoutLinks.forEach((a) => {
        a.classList.toggle('is-locked', locked);
        if (locked) {
          a.setAttribute('aria-disabled', 'true');
          a.setAttribute('tabindex', '-1');
        } else {
          a.removeAttribute('aria-disabled');
          a.removeAttribute('tabindex');
        }
      });
    }

    function setGoBusy(busy) {
      if (!goBtn) return;
      goBtn.classList.toggle('is-printing', busy);
      if (busy) {
        goBtn.setAttribute('aria-disabled', 'true');
        goBtn.setAttribute('aria-busy', 'true');
      } else {
        goBtn.removeAttribute('aria-disabled');
        goBtn.removeAttribute('aria-busy');
      }
    }

    function setProgress(p) {
      const value = clamp01(p);
      rpress.style.setProperty('--p', value.toFixed(4));
      const inked = Math.floor(value * LINE_COUNT + 0.0001);
      lines.forEach((line, i) => line.classList.toggle('is-inked', i < inked || value >= 1));
      if (countEl) countEl.textContent = Math.round(value * 100) + '%';
    }

    function finishPress() {
      if (!printing) return;
      printing = false;
      printed = true;
      rpress.classList.remove('is-printing');
      rpress.classList.add('is-done');
      setProgress(1);
      lines.forEach((line) => line.classList.add('is-inked'));
      if (statusEl) statusEl.textContent = 'Fresh off the press — the sheet is ready. Download the real PDF, or open it in a new tab to print.';
      if (phaseEl) phaseEl.textContent = 'Off the press';
      if (machineState) machineState.textContent = 'Done';
      if (goLabel) goLabel.textContent = 'Print it again';
      setGoBusy(false);
      lockHandout(false);
      if (liveEl) liveEl.textContent = 'Résumé printed. Download PDF and Open PDF to print are ready.';
      printerStop();
      playSound('stamp');
      window.setTimeout(() => playSound('ding'), 140);
    }

    function startPress() {
      if (printing) return;
      window.cancelAnimationFrame(printRaf);
      printed = false;
      printing = true;
      rpress.classList.remove('is-done');
      rpress.classList.add('is-printing');
      lockHandout(true);
      lines.forEach((line) => line.classList.remove('is-inked'));
      setProgress(0);
      if (stage) stage.style.setProperty('--head', '5%');
      if (statusEl) statusEl.textContent = 'Feeding the sheet…';
      if (phaseEl) phaseEl.textContent = 'Feeding';
      if (machineState) machineState.textContent = 'Printing';
      if (goLabel) goLabel.textContent = 'Printing…';
      if (liveEl) liveEl.textContent = 'Printing your résumé.';
      setGoBusy(true);

      // the first print doubles as a "yes" to sound: if the visitor has never
      // touched the SOUNDS switch, turn field sounds on so the press can whir
      if (soundPref === null) setSound(true, { silent: true });

      if (isReduced()) {
        // reduced motion: skip the feed, pop the finished sheet straight out
        setProgress(1);
        finishPress();
        return;
      }

      playSound('paper');
      const passes = 7;
      printerStart({ duration: PRINT_MS / 1000, passes, level: 1 });
      const start = performance.now();
      const frame = (now) => {
        if (!printing) return;
        const t = Math.min(1, (now - start) / PRINT_MS);
        const feed = Math.min(1, t / 0.94);

        // the print head scans back and forth like a real carriage
        const cycle = t * passes;
        const leg = Math.floor(cycle);
        const frac = cycle - leg;
        const scan = leg % 2 ? 1 - frac : frac;
        if (stage) stage.style.setProperty('--head', (5 + scan * 90).toFixed(1) + '%');

        if (t < 0.08) {
          if (statusEl) statusEl.textContent = 'Feeding the sheet…';
          if (phaseEl) phaseEl.textContent = 'Feeding';
        } else if (t < 0.94) {
          setProgress(feed);
          const lineNo = Math.min(LINE_COUNT, Math.max(1, Math.ceil(feed * LINE_COUNT)));
          if (statusEl) statusEl.textContent = `Laying down ink — line ${lineNo} of ${LINE_COUNT}.`;
          if (phaseEl) phaseEl.textContent = 'Printing';
        } else {
          setProgress(1);
          if (statusEl) statusEl.textContent = 'Checking the sheet…';
          if (phaseEl) phaseEl.textContent = 'Checking';
        }

        if (t < 1) {
          printRaf = requestAnimationFrame(frame);
        } else {
          finishPress();
        }
      };
      printRaf = requestAnimationFrame(frame);
    }

    handoutLinks.forEach((a) => {
      a.addEventListener('click', (e) => {
        if (printed) return;
        e.preventDefault();
        if (liveEl) liveEl.textContent = 'Print the résumé first, then download or open the PDF.';
        if (goBtn) goBtn.focus({ preventScroll: true });
      });
    });

    if (goBtn) goBtn.addEventListener('click', startPress);

    // initial state: blank sheet, handout links locked until the press runs
    setProgress(0);
    lockHandout(true);
    setGoBusy(false);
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
    { re: /\bwhat('s| is) (the )?incident room\b|\bwhat('s| is) the on[- ]call drill\b|\bhow does the incident room work\b/, a: 'The 9:05 PM Incident Room is a fictional on-call drill: a valid Passmate pass gets rejected at the hostel gate. Open the logs, name the root cause, pick the fix you’d ship and file a one-line post-mortem. Runs entirely in your browser — no real users, no network.', m: 'On-call drill · INC-0905' },
    { re: /\bwhat does wire it up do\b|\bhow does wire it up work\b|\bwhat('s| is) wire it up\b/, a: 'Wire it up swaps a project’s local toy demo for a hand-drawn map of its real build — every box is clickable and explains the actual stack. The demo is the miniature; the map is what was really shipped.', m: 'Wire it up · real stack' },
    { re: /\bwhat('s| is) the tear[- ]off pass\b|\btear[- ]off\b.*\bpass\b|\bhow do i (tear|download|save) (off )?my pass\b|\bhow do i (download|save) the pass\b/, a: 'Collect all four stamps — listen, build, prove, ship — around the site, then hit “Tear off your pass”. It draws a stamped Field Pass PNG on a canvas in your browser and saves it as harsh-aghera-field-pass.png.', m: 'Tear-off pass · 4/4 stamps' },
    { re: /\bwhat does run it yourself do\b|\bhow does the (run it yourself|n[- ]body) (bench|benchmark|button) work\b|\bwhat('s| is) run it yourself\b/, a: '“Run it yourself” runs a real N-body simulation on your device — N = 1,000, 40 steps, direct O(N²) in a Web Worker. The result compares normalised throughput against the CUDA kernel’s ≈ 28.25B pair-interactions/s. It is deliberately not a like-for-like race: the GPU reference is native C++ at N = 10,000 on an RTX 5050.', m: 'Run it yourself · N-body on device' },
    { re: /\bhow do i (turn on|enable|toggle|turn off|mute) (the )?sounds?\b|\bwhat does the sound (toggle|button) do\b|\bprinter sound\b|\bzig[- ]?zig\b/, a: 'The SOUNDS button in the header — or the “Press sound” chip beside Print my résumé — toggles small synthesised Web Audio clicks, stamps, dings and the press’s zig-zig-zig stepper whir. No audio files, no network. It starts off by default and your choice is remembered in this browser; the first “Print my résumé” counts as choosing sound on. The opening press only whirs when sounds are on and the browser allows audio before any click.', m: 'Tactile sound · printer ratchet' },
    { re: /\bhow do i (print|save|download) (the )?(field )?dossier\b|\bwhat('s| is) the field dossier\b|\bprint (this|the) (page|site|portfolio|dossier)\b/, a: 'Hit “Print dossier” in the footer (or Ctrl/Cmd + P). A print stylesheet strips the chrome and the interactive demos and lays the site out as an A4 field dossier — cover, projects, timeline.', m: 'Field dossier · print layout' },
    { re: /\bwhat does the r[eé]sum[eé] press do\b|\bhow does the r[eé]sum[eé] press work\b|\bwhat('s| is) the r[eé]sum[eé] press\b|\bhow do i print (your|the) r[eé]sum[eé]\b/, a: 'The Résumé press in Contact prints a miniature copy of my one-page résumé line by line — with a synthesised zig-zig-zig printer whir when sounds are on — right in your browser. Once the sheet pops out, “Download PDF” saves the real PDF (assets/Harsh_Aghera_Resume.pdf) and “Open PDF to print” opens it in a new tab so you can print or save it from your PDF viewer. Nothing is sent anywhere and no physical printer is needed.', m: 'Résumé press · one-page PDF' },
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

  /* ==========================================================
     THE 9:05 PM INCIDENT ROOM — playable on-call drill
     Fictional logs on the real Passmate stack. Deterministic,
     local-only, keyboard accessible. Root cause: UTC expiry read
     as local wall-clock time at the gate.
     ========================================================== */
  const incident = $('[data-incident]');
  if (incident) {
    const MIN_EVIDENCE = 3;
    const PM_MIN = 20;
    const DEFAULT_VIEWER = 'Tap a card above to read its log.\nEvery line here is fictional — written for this drill.';

    const EVIDENCE = {
      app: {
        title: 'Student app · browser console',
        tag: '21:04 IST',
        body: [
          '21:04:52  GET /api/passes/412             200',
          '          { "status": "approved",',
          '            "validUntil": "2026-12-28T16:30:00Z" }',
          '21:04:53  PassCard render → "Approved · valid till 22:00"',
          '21:05:06  Student taps "Open QR" → scans at gate-2'
        ].join('\n')
      },
      api: {
        title: 'API response · GET /api/passes/412',
        tag: '200 OK',
        body: [
          'HTTP/1.1 200 OK',
          '{',
          '  "id": 412,',
          '  "student": "S. Rao",',
          '  "status": "approved",',
          '  "approvedBy": "warden@hostel",',
          '  "approvedAt": "2026-12-28T15:28:41Z",',
          '  "validFrom": "2026-12-28T15:30:00Z",',
          '  "validUntil": "2026-12-28T16:30:00Z",',
          '  "serverTime": "2026-12-28T15:35:12Z",',
          '  "valid": true',
          '}'
        ].join('\n')
      },
      db: {
        title: 'SQLite row · passes (id 412)',
        tag: 'SQLite',
        body: [
          'sqlite> SELECT id, status, approved_by, approved_at, valid_until',
          '        FROM passes WHERE id = 412;',
          '',
          'id            412',
          'status        approved',
          'approved_by   warden@hostel',
          'approved_at   2026-12-28 15:28:41+00:00',
          'valid_from    2026-12-28 15:30:00+00:00',
          'valid_until   2026-12-28 16:30:00+00:00'
        ].join('\n')
      },
      otp: {
        title: 'Auth log · OTP + JWT',
        tag: 'auth ok',
        body: [
          '20:39:58  POST /auth/otp/request   student  +91•••••4412',
          '20:41:03  POST /auth/otp/verify    → 200  JWT issued (role: student)',
          '20:57:10  POST /auth/otp/request   warden   +91•••••7780',
          '20:57:46  POST /auth/otp/verify    → 200  JWT issued (role: warden)',
          '20:58:41  POST /api/passes/412/approve   role=warden  → 200'
        ].join('\n')
      },
      gate: {
        title: 'Gate scanner · gate-2',
        tag: 'DENY',
        body: [
          '21:05:07  scan.start           gate-2',
          '21:05:07  qr.decode            "PASS:412:v2"  ok',
          '21:05:07  signature.verify     valid',
          '21:05:07  expiry.check         now=2026-12-28 21:05:07',
          '                               validUntil=2026-12-28 16:30:00',
          '                               → 16:30:00 < 21:05:07 → EXPIRED',
          '21:05:07  decision             DENY (code: PASS_EXPIRED)',
          '21:05:08  student message      "Pass expired. Contact the warden."'
        ].join('\n')
      }
    };

    const CAUSE_BAD = {
      otp: 'Not it. The auth log shows the student’s OTP verified at 20:41 and a JWT was issued — the warden’s OTP verified at 20:57 too. Login worked.',
      warden: 'Not it. The SQLite row and the API response both say status “approved”, approved_by warden@hostel at 20:58 IST. The approval is real — keep looking.',
      qr: 'Not it. The gate log says qr.decode ok and signature.verify valid. The scanner read the pass perfectly — it only rejected the expiry.'
    };
    const CAUSE_OK = 'That’s it. 16:30:00Z is 22:00 IST. The API knows the pass is valid (serverTime 15:35Z < validUntil 16:30Z) and the app renders it as 10:00 PM — but the scanner compares the UTC timestamp to its local clock: 16:30 < 21:05 → EXPIRED. Same instant, two clocks.';

    const FIX_BAD = {
      override: 'An override gets this student through the gate and leaves the bug in place — and a blanket override erases the audit trail that makes overrides accountable.',
      extend: 'That’s a patch on the symptom. Pass durations would silently stretch, and the next time-zone edge (travel, DST, another client) would still slip through.',
      noexpiry: 'Then every expired pass opens the gate. Never trade a security check for a time-zone bug.'
    };
    const FIX_OK = 'Clean fix. One rule: UTC on the wire, in the database and in every comparison; local time only at the human edge. The regression test pins this exact pass so it can’t come back.';

    const cards = $$('[data-inc-ev]', incident);
    const opened = new Set();
    let viewerCurrent = null;

    const readEl = $('[data-inc-read]', incident);
    const viewer = $('[data-inc-viewer]', incident);
    const viewerTitle = $('[data-inc-viewer-title]', incident);
    const viewerTag = $('[data-inc-viewer-tag]', incident);
    const viewerCode = $('[data-inc-viewer-code]', incident);

    const stepEls = $$('[data-inc-step]', incident);
    const causeBlock = $('[data-inc-block="cause"]', incident);
    const fixBlock = $('[data-inc-block="fix"]', incident);
    const writeBlock = $('[data-inc-block="write"]', incident);
    const causeBtns = $$('[data-inc-cause]', incident);
    const fixBtns = $$('[data-inc-fix]', incident);
    const causeHint = $('[data-inc-cause-hint]', incident);
    const causeFeedback = $('[data-inc-cause-feedback]', incident);
    const fixFeedback = $('[data-inc-fix-feedback]', incident);

    const pmInput = $('[data-inc-pm]', incident);
    const pmCount = $('[data-inc-pm-count]', incident);
    const chips = $$('[data-inc-chip]', incident);
    const fileBtn = $('[data-inc-file]', incident);
    const fileHint = $('[data-inc-file-hint]', incident);

    const report = $('[data-inc-report]', incident);
    const reportEv = $('[data-inc-report-ev]', incident);
    const reportWrong = $('[data-inc-report-wrong]', incident);
    const reportPm = $('[data-inc-report-pm]', incident);
    const scoreEl = $('[data-inc-score]', incident);
    const copyBtn = $('[data-inc-copy]', incident);
    const resetBtn = $('[data-inc-reset]', incident);
    const againBtn = $('[data-inc-again]', incident);

    let causeSolved = false;
    let fixSolved = false;
    let filed = false;
    let wrongCause = 0;
    let wrongFix = 0;
    let reportText = '';

    function updateSteps() {
      const readDone = opened.size >= MIN_EVIDENCE;
      const activeIdx = !readDone ? 0 : !causeSolved ? 1 : !fixSolved ? 2 : !filed ? 3 : -1;
      const doneArr = [readDone, causeSolved, fixSolved, filed];
      stepEls.forEach((el, i) => {
        el.classList.toggle('is-done', doneArr[i]);
        el.classList.toggle('is-active', i === activeIdx);
        if (i === activeIdx) el.setAttribute('aria-current', 'step');
        else el.removeAttribute('aria-current');
      });
      incident.classList.toggle('is-filed', filed);
    }

    function renderRead() {
      const n = opened.size;
      if (readEl) readEl.textContent = `${n} / 5 opened`;
      const unlocked = n >= MIN_EVIDENCE;
      if (!causeSolved) {
        causeBtns.forEach((btn) => {
          if (btn.classList.contains('is-wrong')) return;
          btn.disabled = !unlocked;
        });
        if (causeHint) causeHint.hidden = unlocked;
      }
    }

    function focusQuietly(el) {
      if (!el || el.disabled) return;
      try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
    }

    function showFeedback(el, kind, text) {
      if (!el) return;
      el.hidden = false;
      el.className = 'inc-feedback ' + (kind === 'ok' ? 'is-ok' : 'is-bad');
      el.textContent = text;
    }

    function pulseViewer() {
      if (!viewer) return;
      viewer.classList.remove('is-pulse');
      void viewer.offsetWidth;
      viewer.classList.add('is-pulse');
    }

    function openEvidence(id, card) {
      const ev = EVIDENCE[id];
      if (!ev || !card) return;
      if (viewerTitle) viewerTitle.textContent = ev.title;
      if (viewerTag) viewerTag.textContent = ev.tag;
      if (viewerCode) viewerCode.textContent = ev.body;
      const first = !opened.has(id);
      opened.add(id);
      card.setAttribute('aria-pressed', 'true');
      pulseViewer();
      if (first) playSound('click');
      renderRead();
      updateSteps();
    }

    function revealBlock(el) {
      if (!el) return;
      window.setTimeout(() => {
        if (el.hidden) return;
        const r = el.getBoundingClientRect();
        if (r.top < 80 || r.bottom > window.innerHeight - 16) {
          el.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: (el === report || el === incident) ? 'start' : 'center' });
        }
      }, 90);
    }

    cards.forEach((card) => {
      card.addEventListener('click', () => openEvidence(card.dataset.incEv, card));
    });

    /* --- root cause --- */
    function pickCause(btn) {
      if (btn.disabled || causeSolved) return;
      const id = btn.dataset.incCause;
      if (id === 'tz') {
        causeSolved = true;
        btn.classList.add('is-right');
        btn.setAttribute('aria-pressed', 'true');
        causeBtns.forEach((b) => { if (b !== btn) b.disabled = true; });
        if (causeHint) causeHint.hidden = true;
        showFeedback(causeFeedback, 'ok', CAUSE_OK);
        playSound('stamp');
        fixBlock.hidden = false;
        updateSteps();
        revealBlock(fixBlock);
        // the solved button just became disabled, so hand keyboard focus to the next step's heading
        focusQuietly($('.inc-block-title', fixBlock));
      } else {
        wrongCause++;
        btn.classList.add('is-wrong');
        btn.disabled = true;
        showFeedback(causeFeedback, 'bad', CAUSE_BAD[id]);
        playSound('click');
      }
    }
    causeBtns.forEach((btn) => btn.addEventListener('click', () => pickCause(btn)));

    /* --- fix --- */
    function pickFix(btn) {
      if (btn.disabled || !causeSolved || fixSolved) return;
      const id = btn.dataset.incFix;
      if (id === 'utc') {
        fixSolved = true;
        btn.classList.add('is-right');
        btn.setAttribute('aria-pressed', 'true');
        fixBtns.forEach((b) => { if (b !== btn) b.disabled = true; });
        showFeedback(fixFeedback, 'ok', FIX_OK);
        playSound('stamp');
        writeBlock.hidden = false;
        updateSteps();
        revealBlock(writeBlock);
        focusQuietly(pmInput);
      } else {
        wrongFix++;
        btn.classList.add('is-wrong');
        btn.disabled = true;
        showFeedback(fixFeedback, 'bad', FIX_BAD[id]);
        playSound('click');
      }
    }
    fixBtns.forEach((btn) => btn.addEventListener('click', () => pickFix(btn)));

    /* --- post-mortem --- */
    function syncPm() {
      const len = pmInput.value.trim().length;
      if (pmCount) pmCount.textContent = String(pmInput.value.length);
      const ready = causeSolved && fixSolved && len >= PM_MIN;
      if (fileBtn) fileBtn.disabled = !ready;
      if (fileHint) {
        fileHint.textContent = ready
          ? 'Ready to file — edit it until it reads like yours.'
          : `Write at least ${PM_MIN} characters to file it.`;
      }
    }
    if (pmInput) {
      pmInput.addEventListener('input', () => {
        chips.forEach((c) => {
          c.classList.toggle('is-picked', pmInput.value.trim() === c.dataset.pm);
        });
        syncPm();
      });
    }
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        if (!pmInput || pmInput.disabled) return;
        pmInput.value = chip.dataset.pm || '';
        chips.forEach((c) => c.classList.toggle('is-picked', c === chip));
        pmInput.focus();
        try { pmInput.setSelectionRange(pmInput.value.length, pmInput.value.length); } catch (err) { /* fine */ }
        syncPm();
        playSound('click');
      });
    });

    function fileReport() {
      if (filed || !causeSolved || !fixSolved || !pmInput) return;
      reportText = pmInput.value.trim();
      if (reportText.length < PM_MIN) return;
      filed = true;
      const score = Math.max(40, 100 - wrongCause * 15 - wrongFix * 10);
      if (scoreEl) scoreEl.textContent = String(score);
      if (reportEv) reportEv.textContent = `${opened.size} / 5`;
      if (reportWrong) reportWrong.textContent = String(wrongCause + wrongFix);
      if (reportPm) reportPm.textContent = '“' + reportText + '”';
      if (report) {
        report.hidden = false;
        report.classList.remove('is-in');
        void report.offsetWidth;
        report.classList.add('is-in');
      }
      pmInput.disabled = true;
      chips.forEach((c) => { c.disabled = true; });
      if (fileBtn) fileBtn.disabled = true;
      if (fileHint) fileHint.textContent = 'Filed. The drill is logged — see the incident report below.';
      if (resetBtn) resetBtn.hidden = false;
      updateSteps();
      playSound('stamp');
      UI.toast(`Incident report filed — INC-0905 resolved · ${score}/100`);
      revealBlock(report);
      focusQuietly(report);
    }
    if (fileBtn) fileBtn.addEventListener('click', fileReport);

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        if (!filed) return;
        const text = `INC-0905 · Passmate gate pass rejected at 21:05\nRoot cause: UTC expiry compared against local IST at the gate.\nFix: UTC on the wire, in SQLite and at the gate; IST only for display, plus a pinned regression test.\nPost-mortem: ${reportText}`;
        let ok = false;
        try { ok = await UI.copyText(text); } catch (err) { ok = false; }
        UI.toast(ok ? 'Post-mortem copied — INC-0905' : 'Clipboard blocked — select the post-mortem text and copy it');
        if (ok) playSound('ding');
      });
    }

    function resetIncident(silent) {
      opened.clear();
      causeSolved = false;
      fixSolved = false;
      filed = false;
      wrongCause = 0;
      wrongFix = 0;
      reportText = '';
      cards.forEach((c) => c.setAttribute('aria-pressed', 'false'));
      if (viewerTitle) viewerTitle.textContent = 'Evidence viewer';
      if (viewerTag) viewerTag.textContent = 'idle';
      if (viewerCode) viewerCode.textContent = DEFAULT_VIEWER;
      if (viewer) viewer.classList.remove('is-pulse');
      causeBtns.forEach((b) => {
        b.disabled = true;
        b.classList.remove('is-right', 'is-wrong');
        b.removeAttribute('aria-pressed');
      });
      fixBtns.forEach((b) => {
        b.disabled = false;
        b.classList.remove('is-right', 'is-wrong');
        b.removeAttribute('aria-pressed');
      });
      [causeFeedback, fixFeedback].forEach((el) => {
        if (!el) return;
        el.hidden = true;
        el.textContent = '';
        el.className = 'inc-feedback';
      });
      if (causeHint) {
        causeHint.hidden = false;
        causeHint.textContent = `Read ${MIN_EVIDENCE} evidence cards to unlock your call.`;
      }
      if (fixBlock) fixBlock.hidden = true;
      if (writeBlock) writeBlock.hidden = true;
      if (report) {
        report.hidden = true;
        report.classList.remove('is-in');
      }
      if (pmInput) {
        pmInput.value = '';
        pmInput.disabled = false;
      }
      chips.forEach((c) => {
        c.disabled = false;
        c.classList.remove('is-picked');
      });
      if (pmCount) pmCount.textContent = '0';
      if (fileBtn) fileBtn.disabled = true;
      if (fileHint) fileHint.textContent = `Write at least ${PM_MIN} characters to file it.`;
      if (resetBtn) resetBtn.hidden = true;
      renderRead();
      updateSteps();
      if (!silent) {
        playSound('paper');
        revealBlock(incident);
        focusQuietly(cards[0]);
        UI.toast('Incident Room reset — fresh shift, same logs');
      }
    }
    if (resetBtn) resetBtn.addEventListener('click', () => resetIncident(false));
    if (againBtn) againBtn.addEventListener('click', () => resetIncident(false));

    resetIncident(true);
  }
})();
