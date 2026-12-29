/* ============================================================
   HARSH AGHERA — PORTFOLIO
   script.js · interactions, scroll choreography, N-body canvas
   ============================================================ */
(() => {
  'use strict';

  const html = document.documentElement;
  const body = document.body;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const isReduced = () => reducedMotion.matches;

  /* ----------------------------------------------------------
     1. Preloader
     ---------------------------------------------------------- */
  const preloader = $('.preloader');
  const loaderCount = $('.preloader-count');
  const loaderBar = $('.preloader-bar span');
  const loaderState = $('[data-proof-state]');
  let loaderDone = false;
  let pressSoundTried = false;
  // The field-sound engine lives in fieldkit-b.js and is shared so the opening
  // press can whir too — but only when sounds are on and the browser lets audio
  // start without a click (otherwise it would just sit muted or throw).
  const getSounds = () => (window.HarshUI && window.HarshUI.sounds) || null;

  function finishLoading() {
    if (loaderDone) return;
    loaderDone = true;
    const sounds = getSounds();
    if (sounds) sounds.printerStop();
    html.classList.remove('is-loading');
    html.classList.add('is-loaded');
    if (preloader) {
      preloader.classList.add('is-done');
      window.setTimeout(() => preloader.remove(), 1250);
    }
  }

  if (preloader && !isReduced()) {
    // The press at work: the print head scans the rail (--head), the proof
    // sheet feeds out of the rollers (--feed), the ink + orange plates slide
    // into registration (--mis 1.4 → 0.2), then a stamp lands at 100%.
    const start = performance.now();
    const duration = 2100;
    const phases = ['Feeding the sheet', 'Laying down ink', 'Checking registration', 'Off the press'];
    let lastPhase = -1;
    const tick = (now) => {
      if (loaderDone) return;
      const t = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 2);
      const pct = Math.round(eased * 100);

      // zig-zig-zig printer ratchet, synced to the head's passes (one try)
      if (!pressSoundTried) {
        const sounds = getSounds();
        if (sounds) {
          pressSoundTried = true;
          if (sounds.isOn()) sounds.printerStart({ duration: duration / 1000, passes: 9, auto: true });
        }
      }
      if (loaderCount) loaderCount.textContent = pct + '%';
      if (loaderBar) loaderBar.style.transform = `scaleX(${eased})`;

      // paper feeds steadily over most of the run, easing at both ends
      const feedRaw = clamp((t - 0.015) / 0.885, 0, 1);
      const feed = feedRaw * feedRaw * (3 - 2 * feedRaw);
      preloader.style.setProperty('--feed', feed.toFixed(4));
      preloader.style.setProperty('--edge', (-18 + feed * 136).toFixed(2) + '%');

      // registration settles by 90%
      const mis = clamp(1.4 - (t / 0.9) * 1.2, 0.2, 1.4);
      preloader.style.setProperty('--mis', mis.toFixed(3));

      // carriage scans back and forth like a print head laying down lines
      const passes = 9;
      const cycle = t * passes;
      const leg = Math.floor(cycle);
      const frac = cycle - leg;
      const scan = leg % 2 ? 1 - frac : frac;
      preloader.style.setProperty('--head', (5 + scan * 90).toFixed(1) + '%');

      const phase = t < 0.08 ? 0 : t < 0.9 ? 1 : t < 0.995 ? 2 : 3;
      if (phase !== lastPhase) {
        lastPhase = phase;
        if (loaderState) loaderState.textContent = phases[phase];
      }
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        preloader.style.setProperty('--feed', '1');
        preloader.style.setProperty('--edge', '118%');
        preloader.classList.add('is-ready');
        const sounds = getSounds();
        if (sounds) sounds.playIfRunning('stamp');
        window.setTimeout(finishLoading, 240);
      }
    };
    requestAnimationFrame(tick);
    window.setTimeout(finishLoading, 4500); // never trap the page
  } else {
    finishLoading();
  }

  /* ----------------------------------------------------------
     2. Custom cursor (dot + trailing ring)
     ---------------------------------------------------------- */
  const cursorDot = $('.cursor-dot');
  const cursorRing = $('.cursor-ring');

  if (cursorDot && cursorRing && finePointer.matches && !isReduced()) {
    html.classList.add('has-cursor');
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;

    window.addEventListener('mousemove', (e) => {
      mx = e.clientX;
      my = e.clientY;
      cursorDot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
    }, { passive: true });

    const renderCursor = () => {
      rx = lerp(rx, mx, 0.16);
      ry = lerp(ry, my, 0.16);
      cursorRing.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(renderCursor);
    };
    requestAnimationFrame(renderCursor);

    const hoverSel = 'a, button, [data-tilt], .bento-card, summary';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest && e.target.closest(hoverSel)) {
        cursorRing.classList.add('is-hover');
        cursorDot.classList.add('is-hover');
      }
    });
    document.addEventListener('mouseout', (e) => {
      const from = e.target.closest ? e.target.closest(hoverSel) : null;
      const to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest(hoverSel) : null;
      if (from && !to) {
        cursorRing.classList.remove('is-hover');
        cursorDot.classList.remove('is-hover');
      }
    });
    document.addEventListener('mouseleave', () => html.classList.remove('has-cursor'));
    document.addEventListener('mouseenter', () => html.classList.add('has-cursor'));
  }

  /* ----------------------------------------------------------
     3. Header state + mobile menu + active nav
     ---------------------------------------------------------- */
  const header = $('#site-header');
  const menuToggle = $('#menu-toggle');
  const mobileMenu = $('#mobile-menu');
  const navLinks = $$('.nav-links a');

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    html.classList.toggle('menu-open', open);
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('is-open')));
    $$('.mobile-link', mobileMenu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        setMenu(false);
        menuToggle.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1120) setMenu(false);
    });
  }

  function setActiveNav(id) {
    navLinks.forEach((a) => {
      const on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  const navSections = ['about', 'work', 'toolkit', 'journey', 'contact'];
  if ('IntersectionObserver' in window && navLinks.length) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveNav(entry.target.id);
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    navSections.forEach((id) => {
      const el = document.getElementById(id);
      if (el) navObserver.observe(el);
    });
    window.addEventListener('scroll', () => {
      if (window.scrollY < 140) setActiveNav('');
    }, { passive: true });
  }

  /* ----------------------------------------------------------
     4. Scroll reveals
     ---------------------------------------------------------- */
  const revealEls = $$('[data-reveal]');

  if ('IntersectionObserver' in window && !isReduced()) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ----------------------------------------------------------
     5. Rotating role words
     ---------------------------------------------------------- */
  const rotator = $('#role-rotator');
  if (rotator) {
    const words = (rotator.dataset.words || rotator.textContent || '')
      .split('|').map((w) => w.trim()).filter(Boolean);
    if (words.length) {
      rotator.textContent = '';
      rotator.setAttribute('aria-label', 'Aspiring Forward-Deployed Engineer');
      const spans = words.map((word, i) => {
        const span = document.createElement('span');
        span.className = 'rotator-word' + (i === 0 ? ' is-active' : '');
        span.textContent = word;
        span.setAttribute('aria-hidden', 'true');
        rotator.appendChild(span);
        return span;
      });
      if (words.length > 1 && !isReduced()) {
        let index = 0;
        window.setInterval(() => {
          const current = spans[index];
          const nextIndex = (index + 1) % spans.length;
          const next = spans[nextIndex];
          current.classList.remove('is-active');
          current.classList.add('is-out');
          next.classList.remove('is-out');
          next.classList.add('is-active');
          window.setTimeout(() => current.classList.remove('is-out'), 520);
          index = nextIndex;
        }, 2700);
      }
    }
  }

  /* ----------------------------------------------------------
     6. Animated counters
     ---------------------------------------------------------- */
  const counters = $$('[data-count]');

  function formatCount(value, decimals, suffix) {
    const text = decimals > 0 ? value.toFixed(decimals) : Math.round(value).toLocaleString('en-US');
    return text + (suffix || '');
  }

  function animateCounter(el) {
    const target = parseFloat(el.dataset.count || '0');
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    const duration = 1700;
    const start = performance.now();
    const step = (now) => {
      const t = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = formatCount(target * eased, decimals, suffix);
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = formatCount(target, decimals, suffix);
    };
    requestAnimationFrame(step);
  }

  if (counters.length) {
    if (isReduced() || !('IntersectionObserver' in window)) {
      counters.forEach((el) => {
        el.textContent = formatCount(
          parseFloat(el.dataset.count || '0'),
          parseInt(el.dataset.decimals || '0', 10),
          el.dataset.suffix || ''
        );
      });
    } else {
      const counterObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.6 });
      counters.forEach((el) => counterObserver.observe(el));
    }
  }

  /* ----------------------------------------------------------
     7. Marquee scroll-velocity skew
     ---------------------------------------------------------- */
  const marquees = $$('.marquee');
  let scrollVelocity = 0;
  let lastScrollY = window.scrollY;
  let marqueeRaf = null;

  function applyMarqueeSkew() {
    scrollVelocity *= 0.86;
    const skew = clamp(scrollVelocity * 0.32, -6, 6);
    marquees.forEach((m) => {
      m.style.transform = Math.abs(skew) > 0.06 ? `skewX(${skew.toFixed(2)}deg)` : '';
    });
    if (Math.abs(scrollVelocity) > 0.12 && !isReduced()) {
      marqueeRaf = requestAnimationFrame(applyMarqueeSkew);
    } else {
      marqueeRaf = null;
      marquees.forEach((m) => { m.style.transform = ''; });
    }
  }

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    scrollVelocity = clamp(y - lastScrollY, -90, 90);
    lastScrollY = y;
    if (!marqueeRaf && !isReduced()) marqueeRaf = requestAnimationFrame(applyMarqueeSkew);
  }, { passive: true });

  /* ----------------------------------------------------------
     8. Scroll-driven effects (progress, header, card stack, timeline)
     ---------------------------------------------------------- */
  const progressBar = $('.scroll-progress span');
  const projects = $$('.project');
  const timeline = $('#timeline');
  const timelineFill = $('#timeline-fill');
  let scrollTicking = false;

  function updateProgress() {
    const max = html.scrollHeight - window.innerHeight;
    const p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    if (progressBar) progressBar.style.transform = `scaleX(${p})`;
  }

  function updateStack() {
    const active = window.matchMedia('(min-width: 961px)').matches && !isReduced();
    projects.forEach((project, i) => {
      const inner = project.querySelector('.project-inner');
      if (!inner) return;
      if (!active || i === projects.length - 1) {
        inner.style.transform = '';
        inner.style.filter = '';
        return;
      }
      const next = projects[i + 1];
      const nextTop = next.getBoundingClientRect().top;
      const nextSticky = parseFloat(getComputedStyle(next).top) || 108;
      const travel = Math.max(1, window.innerHeight - nextSticky - 70);
      const progress = clamp(1 - (nextTop - nextSticky) / travel, 0, 1);
      const scale = 1 - progress * 0.055;
      inner.style.transform = `scale(${scale.toFixed(4)})`;
      inner.style.filter = `brightness(${(1 - progress * 0.24).toFixed(3)})`;
    });
  }

  function updateTimeline() {
    if (!timeline || !timelineFill) return;
    const rect = timeline.getBoundingClientRect();
    const anchor = window.innerHeight * 0.66;
    const p = clamp((anchor - rect.top) / Math.max(1, rect.height), 0, 1);
    timelineFill.style.setProperty('--fill', p.toFixed(4));
  }

  function updateScrollFx() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
    updateProgress();
    updateStack();
    updateTimeline();
  }

  function requestScrollFx() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      updateScrollFx();
    });
  }

  window.addEventListener('scroll', requestScrollFx, { passive: true });
  window.addEventListener('resize', requestScrollFx);
  window.addEventListener('load', requestScrollFx);
  updateScrollFx();

  /* timeline dots light up with reveals */
  if ('IntersectionObserver' in window) {
    const tlItems = $$('.tl-item');
    const tlObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25 });
    tlItems.forEach((item) => tlObserver.observe(item));
  }

  /* ----------------------------------------------------------
     9. Tilt cards + magnetic buttons + hero spotlight
     ---------------------------------------------------------- */
  if (finePointer.matches && !isReduced()) {
    $$('[data-tilt]').forEach((el) => {
      const max = el.classList.contains('pass-card') ? 9 : 5;
      let raf = null;
      el.addEventListener('mousemove', (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = null;
          const r = el.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          el.style.setProperty('--rx', (-py * max).toFixed(2) + 'deg');
          el.style.setProperty('--ry', (px * max).toFixed(2) + 'deg');
        });
      }, { passive: true });
      el.addEventListener('mouseleave', () => {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });

    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22;
        const y = (e.clientY - r.top - r.height / 2) * 0.32;
        el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.translate = '0px 0px';
      });
    });

    const hero = $('.hero');
    if (hero) {
      let hraf = null;
      let hx = 58;
      let hy = 42;
      hero.addEventListener('mousemove', (e) => {
        if (hraf) return;
        hraf = requestAnimationFrame(() => {
          hraf = null;
          const r = hero.getBoundingClientRect();
          hx = ((e.clientX - r.left) / r.width) * 100;
          hy = ((e.clientY - r.top) / r.height) * 100;
          hero.style.setProperty('--mx', hx.toFixed(1) + '%');
          hero.style.setProperty('--my', hy.toFixed(1) + '%');
        });
      }, { passive: true });
    }
  }

  /* ----------------------------------------------------------
     10. CUDA N-body canvas (orbiting particle simulation)
     ---------------------------------------------------------- */
  const simCanvas = $('#nbody-canvas');
  if (simCanvas) {
    const ctx = simCanvas.getContext('2d');
    const stage = simCanvas.parentElement;

    if (ctx && stage) {
      const palette = ['#f2ecdf', '#f2ecdf', '#d8f24b', '#ff4a1c', '#9db0ff'];
      const particles = [];
      const count = window.innerWidth < 720 ? 70 : 130;

      for (let i = 0; i < count; i++) {
        const rel = 0.1 + Math.pow(Math.random(), 0.75) * 0.88;
        particles.push({
          angle: Math.random() * Math.PI * 2,
          radius: rel,
          speed: 0.0035 + 0.011 / (rel * 3 + 1),
          size: 0.5 + Math.random() * 1.5,
          alpha: 0.35 + Math.random() * 0.65,
          color: palette[Math.floor(Math.random() * palette.length)],
          wobble: Math.random() * Math.PI * 2
        });
      }

      const sim = { running: false, raf: null, t: 0, w: 0, h: 0, boost: 0 };
      let resizeRaf = null;

      function resizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        if (!w || !h) return;
        sim.w = w;
        sim.h = h;
        simCanvas.width = Math.floor(w * dpr);
        simCanvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!sim.running) drawSim(false);
      }

      function drawSim(fade) {
        const { w, h } = sim;
        if (!w || !h) return;
        if (fade) {
          ctx.fillStyle = 'rgba(9, 9, 8, 0.24)';
          ctx.fillRect(0, 0, w, h);
        } else {
          ctx.clearRect(0, 0, w, h);
        }
        const cx = w / 2;
        const cy = h * 0.47;
        const base = Math.min(w, h) * 0.5;

        if (!fade) {
          const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, base * 0.72);
          glow.addColorStop(0, 'rgba(216, 242, 75, 0.4)');
          glow.addColorStop(0.32, 'rgba(255, 74, 28, 0.14)');
          glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, base * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }

        // bright core
        ctx.fillStyle = '#f2ecdf';
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1.6, base * 0.032), 0, Math.PI * 2);
        ctx.fill();

        const sizeScale = clamp(base / 150, 0.75, 1.4);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const angle = p.angle + sim.t * p.speed;
          const wobble = 1 + Math.sin(sim.t * 0.6 + p.wobble) * 0.035;
          const r = p.radius * base * wobble;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r * 0.62;
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(x, y, p.size * sizeScale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      function simLoop() {
        if (!sim.running) {
          sim.raf = null;
          return;
        }
        sim.t += 1 + sim.boost;
        if (sim.boost > 0) sim.boost *= 0.94;
        if (sim.boost < 0.05) sim.boost = 0;
        drawSim(true);
        sim.raf = requestAnimationFrame(simLoop);
      }

      function startSim() {
        if (isReduced()) {
          drawSim(false);
          return;
        }
        if (sim.running) return;
        sim.running = true;
        if (!sim.raf) sim.raf = requestAnimationFrame(simLoop);
      }

      function stopSim() {
        sim.running = false;
      }

      // the "Race the GPU" demo nudges the simulation into a brief burst of speed
      window.addEventListener('fieldkit:gpu-race', () => {
        sim.boost = 11;
        if (isReduced()) drawSim(false);
      });

      resizeCanvas();
      const ro = new ResizeObserver(() => {
        if (resizeRaf) return;
        resizeRaf = requestAnimationFrame(() => {
          resizeRaf = null;
          resizeCanvas();
        });
      });
      ro.observe(stage);

      if ('IntersectionObserver' in window) {
        const simObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) startSim();
            else stopSim();
          });
        }, { threshold: 0.05 });
        simObserver.observe(stage);
      } else {
        startSim();
      }

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopSim();
        else if (!isReduced()) startSim();
      });
    }
  }

  /* ----------------------------------------------------------
     11. Copy email + toast
     ---------------------------------------------------------- */
  const copyBtn = $('#copy-email');
  const toast = $('#toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2300);
  }

  async function copyToClipboard(text) {
    // Modern API first, but never let a blocked/absent clipboard hang the UI.
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        const ok = await Promise.race([
          navigator.clipboard.writeText(text).then(() => true),
          new Promise((resolve) => window.setTimeout(() => resolve(false), 700))
        ]);
        if (ok) return true;
      } catch (err) {
        // fall through to the legacy path
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || 'agheraharsh2@gmail.com';
      let copied = false;
      try {
        copied = await copyToClipboard(email);
      } catch (err) {
        copied = false;
      }

      const label = copyBtn.querySelector('span');
      const original = label ? label.textContent : 'Copy';

      if (copied) {
        copyBtn.classList.add('is-copied');
        if (label) label.textContent = 'Copied!';
        showToast('Email copied — talk soon.');
        window.setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          if (label) label.textContent = original;
        }, 2000);
      } else {
        // Clipboard blocked (permissions / unfocused tab): select the visible address instead.
        const emailLink = $('.contact-email');
        if (emailLink) {
          try {
            const range = document.createRange();
            range.selectNodeContents(emailLink);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
          } catch (err) {
            // selection is best-effort only
          }
        }
        showToast('Clipboard blocked — address selected, press Ctrl+C');
        if (label) label.textContent = 'Select & copy';
        window.setTimeout(() => {
          if (label) label.textContent = original;
        }, 2400);
      }
    });
  }

  /* ----------------------------------------------------------
     12. Bengaluru clock + year
     ---------------------------------------------------------- */
  const timeEl = $('#ist-time');
  function updateClock() {
    if (!timeEl) return;
    try {
      timeEl.textContent = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      }).format(new Date());
    } catch (err) {
      timeEl.textContent = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit', minute: '2-digit', hour12: false
      });
    }
  }
  updateClock();
  window.setInterval(updateClock, 30000);

  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  // shared with js/fieldkit.js and js/fieldkit-b.js
  window.HarshUI = { toast: showToast, copyText: copyToClipboard, isReduced };
})();
