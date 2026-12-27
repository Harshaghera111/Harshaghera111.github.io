/* ============================================================
   HARSH AGHERA — PORTFOLIO
   js/fieldkit.js · pop-up field lab (part 1)
   Warden's desk, mock viva, ETA lab, GPU race, translator, receipts
   All demo logic is local and deterministic. No network calls.
   ============================================================ */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const UI = window.HarshUI || { toast: () => {}, copyText: async () => false, isReduced: () => false };
  const isReduced = () => UI.isReduced();

  /* ==========================================================
     1. TRANSLATOR DESK — messy problem in, shipped thing out
     ========================================================== */
  const TRANSLATIONS = {
    passmate: {
      kicker: 'Brief 01 · Campus operations',
      stamp: 'Shipped → Passmate',
      listenTitle: 'Five roles, one paper trail.',
      listen: 'Students, parents, wardens and guards all needed a different view of the same request. The real bottleneck was trust: who approved what, and when.',
      buildTitle: 'One REST API, five permissions.',
      build: 'React + TypeScript on top of Node/Express and SQLite, with JWT + OTP auth and role-based access control for every actor in the flow.',
      shipTitle: 'A QR pass with a memory.',
      ship: 'Parent and warden approvals, late-return flags, emergency overrides and an audit trail guards can actually check.',
      outcome: 'Shipped as Passmate — a working gate-pass system with a live demo and source on GitHub.',
      linkLabel: 'Try the warden’s desk',
      href: '#demo-passmate'
    },
    prepflow: {
      kicker: 'Brief 02 · Interview preparation',
      stamp: 'Shipped → PrepFlow AI',
      listenTitle: 'Generic questions, no feedback loop.',
      listen: 'Students grinding DSA wanted practice that felt like a real interview — questions by topic, company and difficulty, with feedback on the answer they actually gave.',
      buildTitle: 'Two models, two jobs.',
      build: 'A React app on Firebase Auth + Firestore. Gemini generates daily questions; Groq (LLaMA 3.1) evaluates code and text answers, with content caching and an API-quota fallback.',
      shipTitle: 'A viva that answers back.',
      ship: 'Google sign-in, streaks and progress tracking, and a practice loop that keeps working even when an LLM quota runs dry. Deployed on Vercel.',
      outcome: 'Shipped as PrepFlow AI — live on Vercel, with source on GitHub.',
      linkLabel: 'Try the mock viva',
      href: '#demo-viva'
    },
    deliveriq: {
      kicker: 'Brief 03 · Delivery intelligence',
      stamp: 'Shipped → DeliverIQ',
      listenTitle: '“30–40 minutes” is not a promise.',
      listen: 'A delivery ETA hides kitchen prep, distance, traffic and weather inside one number. Customers and dispatchers needed a realistic estimate — and a signal for when a promise is at risk.',
      buildTitle: '41,944 orders → one model.',
      build: 'Co-developed a FastAPI + React + PostgreSQL app. I owned preprocessing, feature engineering and evaluation with Pandas and Scikit-learn; Random Forest won at MAE 3.15 min, R² 0.823.',
      shipTitle: 'An ETA you can interrogate.',
      ship: 'A full-stack predictor where changing distance, prep time, traffic or weather gives a new estimate — and shows how close it sits to the delivery promise.',
      outcome: 'Shipped as DeliverIQ — live on Vercel, with the model and source on GitHub.',
      linkLabel: 'Try the ETA lab',
      href: '#demo-eta'
    },
    cuda: {
      kicker: 'Brief 04 · GPU systems',
      stamp: 'Shipped → CUDA N-Body',
      listenTitle: '140 seconds is too long to wait.',
      listen: 'A 2D gravitational simulation with 10,000 bodies over 100 timesteps took 140.38 s on a single CPU thread. Direct O(N²) gravity meant every body recalculated every other body.',
      buildTitle: 'Move the O(N²) loop to the GPU.',
      build: 'Implemented the simulation in C and CUDA C/C++, moved the force loop onto an RTX 5050 Laptop GPU, and profiled with NVIDIA Nsight Systems and Compute to find the remaining stalls.',
      shipTitle: '0.177 s. 793× faster. 5.7×10⁻⁶ error.',
      ship: 'Validated the GPU output against the CPU reference, with host–device transfer excluded from kernel time. The CPU-vs-GPU performance and accuracy paper is in progress.',
      outcome: 'A working CUDA N-Body simulation and benchmark study — paper in progress, code walkthrough on GitHub.',
      linkLabel: 'Race the GPU',
      href: '#demo-cuda'
    }
  };

  const translator = $('#translator');
  if (translator) {
    const sheet = $('.translator-sheet', translator);
    const chips = $$('.translator-chip', translator);
    const setText = (sel, value) => {
      const el = $(sel, translator);
      if (el) el.textContent = value;
    };

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const key = chip.dataset.translate;
        const data = TRANSLATIONS[key];
        if (!data) return;

        chips.forEach((c) => {
          const on = c === chip;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        translator.dataset.tr = key;

        setText('[data-tr-kicker]', data.kicker);
        setText('[data-tr-stamp]', data.stamp);
        setText('[data-tr-listen-title]', data.listenTitle);
        setText('[data-tr-listen]', data.listen);
        setText('[data-tr-build-title]', data.buildTitle);
        setText('[data-tr-build]', data.build);
        setText('[data-tr-ship-title]', data.shipTitle);
        setText('[data-tr-ship]', data.ship);
        setText('[data-tr-outcome]', data.outcome);

        const link = $('[data-tr-link]', translator);
        if (link) {
          link.setAttribute('href', data.href);
          link.innerHTML = `${data.linkLabel} <svg class="icon" aria-hidden="true"><use href="#i-arrow-down"/></svg>`;
        }

        if (sheet) {
          sheet.classList.remove('is-enter');
          if (!isReduced()) {
            void sheet.offsetWidth;
            sheet.classList.add('is-enter');
          }
        }
      });
    });
  }

  /* ==========================================================
     2. PASSMATE — Warden's desk demo
     ========================================================== */
  const passRoot = $('#demo-passmate');
  if (passRoot) {
    const REQUESTS = [
      { id: '#PM-042', name: 'Aarav Sharma', route: 'Hostel → Home · Gate 2', reason: 'Sister’s birthday', out: '5:10 PM', due: '8:30 PM', late: false },
      { id: '#PM-043', name: 'Meera Nair', route: 'Hostel → City clinic · Gate 1', reason: 'Dentist follow-up', out: '4:40 PM', due: '9:25 PM', late: true },
      { id: '#PM-044', name: 'Rohan Patil', route: 'Hostel → Robotics lab · Gate 2', reason: 'Club build night', out: '6:00 PM', due: '8:50 PM', late: false }
    ];

    const ticket = $('[data-pass-ticket]', passRoot);
    const countEl = $('[data-pass-count]', passRoot);
    const actions = $('[data-pass-actions]', passRoot);
    const done = $('[data-pass-done]', passRoot);
    const resetBtn = $('[data-pass-reset]', passRoot);
    const summary = $('[data-pass-summary]', passRoot);
    const mark = $('[data-pass-mark]', passRoot);
    const log = $('[data-pass-log]', passRoot);
    const buttons = $$('[data-pass-action]', passRoot);
    const el = {
      id: $('[data-pass-id]', passRoot),
      out: $('[data-pass-out]', passRoot),
      name: $('[data-pass-name]', passRoot),
      route: $('[data-pass-route]', passRoot),
      reason: $('[data-pass-reason]', passRoot),
      ret: $('[data-pass-return]', passRoot)
    };

    const state = { index: 0, approved: 0, rejected: 0, violations: 0, busy: false, timer: null };

    function setLog(message, tone) {
      log.classList.remove('is-ok', 'is-late');
      if (tone) log.classList.add(tone);
      log.innerHTML = '';
      const span = document.createElement('span');
      span.textContent = message;
      log.appendChild(span);
    }

    function loadRequest(i, animate) {
      const req = REQUESTS[i];
      if (!req) return;
      el.id.textContent = req.id;
      el.out.textContent = 'Out · ' + req.out;
      el.name.textContent = req.name;
      el.route.textContent = req.route;
      el.reason.textContent = req.reason;
      el.ret.textContent = req.late
        ? `Return by ${req.due} · after 9:00 PM cut-off`
        : `Return by ${req.due} · on time`;
      el.ret.classList.toggle('is-late', req.late);
      countEl.textContent = `Request ${i + 1} / ${REQUESTS.length}`;

      ticket.classList.remove('is-approved', 'is-rejected', 'is-entering');
      mark.classList.remove('is-on');
      mark.removeAttribute('data-kind');
      mark.textContent = 'APPROVED';
      setLog('› Awaiting warden action…', '');
      if (animate && !isReduced()) {
        void ticket.offsetWidth;
        ticket.classList.add('is-entering');
      }
    }

    function finishDesk() {
      state.busy = true;
      actions.hidden = true;
      done.hidden = false;
      const flagWord = state.violations === 1 ? 'late-return flag' : 'late-return flags';
      summary.textContent = `${state.approved} approved, ${state.rejected} sent back. ${state.violations} ${flagWord} written to the audit log.`;
      countEl.textContent = `${REQUESTS.length} / ${REQUESTS.length} reviewed`;
      const active = document.activeElement;
      if (!active || active === document.body || passRoot.contains(active)) {
        resetBtn.focus({ preventScroll: true });
      }
    }

    function decide(kind) {
      if (state.busy || state.index >= REQUESTS.length) return;
      const req = REQUESTS[state.index];
      state.busy = true;
      buttons.forEach((b) => { b.disabled = true; });

      if (kind === 'approve') {
        state.approved += 1;
        ticket.classList.add('is-approved');
        mark.textContent = 'APPROVED';
        mark.dataset.kind = 'approved';
        mark.classList.add('is-on');
        if (req.late) {
          state.violations += 1;
          setLog(`✓ Approved · QR issued · late return (${req.due}) flagged as a violation`, 'is-late');
        } else {
          setLog(`✓ Approved · QR issued · valid till ${req.due}`, 'is-ok');
        }
      } else {
        state.rejected += 1;
        ticket.classList.add('is-rejected');
        mark.textContent = 'SENT BACK';
        mark.dataset.kind = 'rejected';
        mark.classList.add('is-on');
        setLog(
          req.late
            ? '↩ Sent back · ask for a return time before 9:00 PM'
            : '↩ Sent back · student notified, no QR issued',
          'is-ok'
        );
      }

      const delay = isReduced() ? 900 : 1450;
      state.timer = window.setTimeout(() => {
        state.index += 1;
        if (state.index >= REQUESTS.length) {
          finishDesk();
          return;
        }
        state.busy = false;
        buttons.forEach((b) => { b.disabled = false; });
        loadRequest(state.index, true);
      }, delay);
    }

    function resetDesk() {
      window.clearTimeout(state.timer);
      state.index = 0;
      state.approved = 0;
      state.rejected = 0;
      state.violations = 0;
      state.busy = false;
      done.hidden = true;
      actions.hidden = false;
      buttons.forEach((b) => { b.disabled = false; });
      loadRequest(0, true);
      if (document.activeElement && passRoot.contains(document.activeElement)) {
        buttons[0].focus({ preventScroll: true });
      }
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => decide(btn.dataset.passAction));
    });
    if (resetBtn) resetBtn.addEventListener('click', resetDesk);
    loadRequest(0, false);
  }

  /* ==========================================================
     3. PREPFLOW — Mock viva (local deterministic rubric)
     ========================================================== */
  const vivaRoot = $('#demo-viva');
  if (vivaRoot) {
    const BANK = {
      dsa: [
        {
          meta: 'Arrays · Medium',
          q: 'Given an array of positive integers and a number K, how would you find the length of the longest subarray whose sum is ≤ K? Talk through the approach.',
          keys: [
            { label: 'sliding window', words: ['sliding window', 'window', 'two pointer', 'two-pointer', 'two pointers'] },
            { label: 'expand right', words: ['expand', 'grow', 'advance right', 'right pointer', 'add the right', 'increase the window', 'move right'] },
            { label: 'shrink left', words: ['shrink', 'remove', 'move left', 'left pointer', 'decrease', 'drop the left'] },
            { label: 'running sum', words: ['sum', 'total'] },
            { label: 'linear time', words: ['o(n)', 'linear', 'one pass', 'single pass', 'each element once', 'each index'] },
            { label: 'positivity matters', words: ['positive', 'monotonic', 'never decreases', 'only increases'] }
          ],
          model: 'Expand the right edge and add to a running sum. While the sum is greater than K, shrink from the left. Track the best length. Because every value is positive the window is monotonic, and each index enters and leaves once — O(n) time, O(1) space.'
        },
        {
          meta: 'Hashing · Easy',
          q: 'How would you find the first non-repeating character in a string? Which data structure would you use, and what is the time and space complexity?',
          keys: [
            { label: 'hash map / frequency count', words: ['hash map', 'hashmap', 'hash table', 'dictionary', 'object', 'frequency', 'freq', 'count'] },
            { label: 'two passes / order', words: ['first', 'order', 'index', 'iterate', 'scan', 'second pass', 'left to right'] },
            { label: 'time complexity', words: ['o(n)', 'linear', 'one pass', 'two pass', 'single pass'] },
            { label: 'space complexity', words: ['space', 'o(1)', 'o(k)', 'alphabet', 'storage', 'memory', 'o(n)'] }
          ],
          model: 'Do one pass to count each character in a hash map, then scan again left to right and return the first character whose count is 1. That is O(n) time; space is O(1) for a fixed alphabet or O(k) for the distinct characters in the string.'
        },
        {
          meta: 'Binary Search · Medium',
          q: 'Given a rotated sorted array with distinct values, how would you find a target in O(log n) time?',
          keys: [
            { label: 'binary search', words: ['binary search', 'mid', 'middle', 'log n', 'o(log n)', 'logn'] },
            { label: 'which half is sorted', words: ['sorted half', 'one half', 'which half', 'compare', 'left half', 'right half', 'pivot', 'rotation', 'rotated'] },
            { label: 'bounds', words: ['low', 'high', 'left', 'right', 'pointer', 'bounds', 'search space', 'start', 'end'] },
            { label: 'discard a half', words: ['discard', 'narrow', 'eliminate', 'half', 'target'] }
          ],
          model: 'Binary search with low and high pointers. At each step, one half of the current range is still sorted: check the midpoint against the left boundary to identify it, then decide whether the target falls inside that sorted half. Either way you discard half the search space, giving O(log n) time and O(1) space.'
        }
      ],
      dbms: [
        {
          meta: 'Indexing · Core',
          q: 'What is a database index, and why can adding one make reads faster while making writes slower?',
          keys: [
            { label: 'lookup data structure', words: ['b-tree', 'b tree', 'btree', 'balanced', 'data structure', 'sorted', 'pointer', 'structure'] },
            { label: 'faster reads', words: ['read', 'select', 'query', 'scan', 'lookup', 'seek', 'faster'] },
            { label: 'slower writes', words: ['write', 'insert', 'update', 'delete', 'slower', 'overhead', 'maintain', 'maintenance'] },
            { label: 'extra storage', words: ['space', 'storage', 'disk', 'memory', 'extra'] }
          ],
          model: 'An index is a separate lookup structure — usually a B-tree — that lets the engine jump to matching rows instead of scanning the whole table. Reads get faster, but every insert, update or delete must also update the index, and the index takes extra disk space.'
        },
        {
          meta: 'Normalization · Core',
          q: 'Explain 1NF, 2NF and 3NF in one minute. Why would you ever denormalize?',
          keys: [
            { label: '1NF — atomic values', words: ['atomic', '1nf', 'first normal', 'single value'] },
            { label: '2NF — no partial dependency', words: ['partial', '2nf', 'second normal', 'composite key', 'whole primary key', 'whole key'] },
            { label: '3NF — no transitive dependency', words: ['transitive', '3nf', 'third normal', 'non-key', 'non key'] },
            { label: 'denormalize for reads', words: ['denormal', 'performance', 'read', 'join', 'joins', 'report', 'analytics', 'speed'] }
          ],
          model: '1NF: every column holds a single atomic value. 2NF: every non-key column depends on the whole primary key, not part of a composite key. 3NF: non-key columns depend only on the key, not on other non-key columns. You denormalize when read performance matters more than write purity — for example pre-joining data for dashboards or reports, at the cost of duplicated data and more careful updates.'
        },
        {
          meta: 'Transactions · Core',
          q: 'What does ACID mean, and how does a database keep those guarantees during a crash?',
          keys: [
            { label: 'atomicity', words: ['atomic', 'all or nothing', 'rollback', 'commit'] },
            { label: 'consistency', words: ['consistent', 'constraint', 'valid', 'integrity'] },
            { label: 'isolation', words: ['isolat', 'concurrent', 'concurrency'] },
            { label: 'durability / crash safety', words: ['durab', 'persist', 'crash', 'log', 'wal', 'write-ahead', 'disk'] }
          ],
          model: 'Atomicity: a transaction is all-or-nothing. Consistency: it moves the database from one valid state to another, respecting constraints. Isolation: concurrent transactions do not corrupt each other’s intermediate state. Durability: once committed, it survives a crash — usually because changes were written to a durable write-ahead log and flushed to disk before the commit returns.'
        }
      ],
      react: [
        {
          meta: 'Hooks · Medium',
          q: 'What problem does useEffect solve, and what belongs in its dependency array?',
          keys: [
            { label: 'synchronising with external systems', words: ['side effect', 'sync', 'synchron', 'fetch', 'subscription', 'timer', 'dom', 'external', 'network'] },
            { label: 'values read inside the effect', words: ['depend', 'array', 'deps', 'values', 'props', 'state', 're-run', 'rerun', 'used inside'] },
            { label: 'cleanup function', words: ['cleanup', 'return', 'unsubscribe', 'clear', 'cancel', 'teardown'] },
            { label: 'runs after render', words: ['render', 'after', 'paint', 'commit', 'infinite', 'loop', 'mount'] }
          ],
          model: 'useEffect lets a component synchronise with something outside React — a network request, subscription, timer or browser API — after rendering. The dependency array lists every reactive value the effect reads: props, state and derived values. If one changes, the effect re-runs; returning a cleanup function cancels or unsubscribes before the next run and on unmount.'
        },
        {
          meta: 'State · Medium',
          q: 'When would you reach for useMemo or useCallback, and when are they a premature optimisation?',
          keys: [
            { label: 'cache an expensive computation', words: ['memo', 'cache', 'expensive', 'recalculate', 'recompute', 'heavy', 'calculation'] },
            { label: 'stable reference / identity', words: ['reference', 'identity', 'referential', 're-render', 'rerender', 'child', 'dependencies', 'props', 'same function'] },
            { label: 'cheap work is not worth it', words: ['premature', 'cheap', 'simple', 'overhead', 'every render', 'unnecessary', 'not needed', 'trivial'] },
            { label: 'measure first', words: ['profil', 'measure', 'bottleneck', 'actual', 'first', 'slow'] }
          ],
          model: 'useMemo caches the result of an expensive calculation between renders; useCallback keeps a function’s reference stable, which matters when passing it to a memoised child or putting it in another hook’s dependency array. They are premature when the work is cheap or nothing downstream depends on identity — the hook call itself and the extra dependency bookkeeping can cost more than it saves. Profile first.'
        },
        {
          meta: 'Rendering · Core',
          q: 'What is the difference between props and state in React? Give an example of when each changes.',
          keys: [
            { label: 'props come from the parent', words: ['props', 'parent', 'passed', 'input', 'read-only', 'read only', 'immutable'] },
            { label: 'state is internal and triggers renders', words: ['state', 'internal', 'own', 'usestate', 'setstate', 'mutable', 're-render', 'rerender', 'trigger'] },
            { label: 'concrete example', words: ['example', 'counter', 'form', 'input', 'user', 'click', 'modal', 'fetch', 'toggle', 'search'] },
            { label: 're-render on change', words: ['render', 're-render', 'rerender', 'update', 'ui'] }
          ],
          model: 'Props are read-only inputs passed from a parent; state is data a component owns and changes itself with a setter. A product card receives its product as props, and the parent passes a new value when the data changes. A search box owns its typed value as state, and setState on each keystroke re-renders the input. Both changing cause a re-render, but only the owner should mutate its own state.'
        }
      ]
    };

    const vivaState = { track: 'dsa', index: 0, graded: 0, evaluated: false };
    const v = {
      meta: $('[data-viva-meta]', vivaRoot),
      q: $('[data-viva-question]', vivaRoot),
      count: $('[data-viva-count]', vivaRoot),
      input: $('#viva-answer', vivaRoot),
      evalBtn: $('[data-viva-eval]', vivaRoot),
      nextBtn: $('[data-viva-next]', vivaRoot),
      result: $('[data-viva-result]', vivaRoot),
      score: $('[data-viva-score]', vivaRoot),
      verdict: $('[data-viva-verdict]', vivaRoot),
      feedback: $('[data-viva-feedback]', vivaRoot),
      bars: {
        k: $('[data-viva-bar="k"]', vivaRoot),
        s: $('[data-viva-bar="s"]', vivaRoot),
        c: $('[data-viva-bar="c"]', vivaRoot)
      },
      chips: $$('.viva-chip', vivaRoot)
    };

    function currentQuestion() {
      return BANK[vivaState.track][vivaState.index];
    }

    function updateBars(k, s, c) {
      v.bars.k.style.width = k + '%';
      v.bars.s.style.width = s + '%';
      v.bars.c.style.width = c + '%';
    }

    function clearResult() {
      vivaState.evaluated = false;
      v.result.hidden = true;
      updateBars(0, 0, 0);
      v.feedback.textContent = '';
    }

    function loadQuestion(resetInput) {
      const item = currentQuestion();
      v.meta.textContent = item.meta;
      v.q.textContent = item.q;
      v.input.value = '';
      clearResult();
      if (resetInput) v.input.setAttribute('placeholder', 'Type your approach here…');
    }

    function selectTrack(track) {
      if (!BANK[track]) return;
      vivaState.track = track;
      vivaState.index = 0;
      v.chips.forEach((chip) => {
        const on = chip.dataset.vivaTrack === track;
        chip.classList.toggle('is-active', on);
        chip.setAttribute('aria-pressed', String(on));
      });
      loadQuestion(true);
    }

    function evaluateAnswer() {
      const item = currentQuestion();
      const text = v.input.value.replace(/\s+/g, ' ').trim();
      if (!text) {
        v.input.focus();
        UI.toast('Type a rough answer first — even two sentences help');
        return;
      }

      const lower = text.toLowerCase();
      const hits = item.keys.map((group) => ({
        label: group.label,
        hit: group.words.some((word) => lower.includes(word))
      }));
      const matched = hits.filter((h) => h.hit).length;
      const missing = hits.filter((h) => !h.hit).map((h) => h.label);
      const kScore = Math.round((matched / hits.length) * 100);

      const words = text.split(' ').filter(Boolean).length;
      const units = text.split(/[.!?\n]+/).map((s) => s.trim()).filter(Boolean);
      const unitCount = Math.max(1, units.length);
      const avgUnit = words / unitCount;

      let sScore = 0;
      sScore += Math.min(45, (words / 45) * 45);
      sScore += unitCount >= 2 ? 25 : 12;
      if (/\b(first|then|next|finally|because|so|while|if|when|instead|however|therefore|but|after)\b/i.test(text)) sScore += 20;
      if (/\b(o\([^)]+\)|space|time|complexity|for example|example|e\.g\.|steps?)\b/i.test(text)) sScore += 10;
      sScore = clamp(Math.round(sScore), 0, 100);

      let cScore = 45;
      cScore += words >= 14 ? 15 : -15;
      cScore += avgUnit >= 6 && avgUnit <= 30 ? 25 : (avgUnit > 30 ? -10 : 5);
      cScore += text.length >= 90 ? 10 : 0;
      if (/\b(um+|idk|stuff|things|whatever|etc)\b/i.test(text)) cScore -= 15;
      if (/\b(first|second|because|so|then)\b/i.test(text)) cScore += 10;
      cScore = clamp(Math.round(cScore), 0, 100);

      const total = clamp(Math.round(kScore * 0.5 + sScore * 0.25 + cScore * 0.25), 0, 100);
      const verdict = total >= 80 ? 'Strong answer' : total >= 60 ? 'Solid, tighten it' : total >= 35 ? 'Halfway there' : 'Needs another pass';

      let fb = '';
      if (missing.length) {
        fb = `Still missing: ${missing.join(', ')}. `;
      } else {
        fb = 'You hit every key idea we look for. ';
      }
      fb += item.model;
      if (words < 22) fb += ' Next time, add one concrete step or complexity line.';

      v.result.hidden = false;
      v.verdict.textContent = verdict;
      v.feedback.textContent = fb;
      updateBars(0, 0, 0);
      requestAnimationFrame(() => {
        updateBars(kScore, sScore, cScore);
      });
      v.score.textContent = String(total);

      if (!vivaState.evaluated) {
        vivaState.graded += 1;
        v.count.textContent = `${vivaState.graded} graded`;
        vivaState.evaluated = true;
      }
      v.result.scrollIntoView({ block: 'nearest', behavior: isReduced() ? 'auto' : 'smooth' });
    }

    v.chips.forEach((chip) => {
      chip.addEventListener('click', () => selectTrack(chip.dataset.vivaTrack));
    });
    v.evalBtn.addEventListener('click', evaluateAnswer);
    v.nextBtn.addEventListener('click', () => {
      vivaState.index = (vivaState.index + 1) % BANK[vivaState.track].length;
      loadQuestion(true);
      v.input.focus({ preventScroll: true });
    });
    v.input.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        evaluateAnswer();
      }
    });

    loadQuestion(true);
  }

  /* ==========================================================
     4. DELIVERIQ — ETA lab
     ========================================================== */
  const etaRoot = $('#demo-eta');
  if (etaRoot) {
    const map = $('.eta-map', etaRoot);
    const svg = $('.eta-map-svg', etaRoot);
    const route = $('#eta-route');
    const scooter = $('[data-eta-scooter]', etaRoot);
    const readout = $('[data-eta-readout]', etaRoot);
    const valueEl = $('[data-eta-value]', etaRoot);
    const deltaEl = $('[data-eta-delta]', etaRoot);
    const distance = $('#eta-distance', etaRoot);
    const prep = $('#eta-prep', etaRoot);
    const distOut = $('[data-eta-distance-out]', etaRoot);
    const prepOut = $('[data-eta-prep-out]', etaRoot);
    const trafficBtns = $$('[data-eta-traffic]', etaRoot);
    const rainBtns = $$('[data-eta-rain]', etaRoot);
    const PROMISE = 40;
    const BASE_SPEED_KMH = 24;
    const RAIN_FACTOR = 1.18;
    const etaState = { traffic: 1, rain: 0, eta: 0, progress: 0 };

    function setActive(group, activeBtn) {
      group.forEach((btn) => {
        const on = btn === activeBtn;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    }

    function positionScooter(animate) {
      const svgRect = svg.getBoundingClientRect();
      const mapRect = map.getBoundingClientRect();
      if (!svgRect.width || !route) return;
      const total = route.getTotalLength();
      const pt = route.getPointAtLength(total * etaState.progress);
      const x = svgRect.left - mapRect.left + (pt.x / 340) * svgRect.width;
      const y = svgRect.top - mapRect.top + (pt.y / 190) * svgRect.height;
      scooter.style.left = x.toFixed(1) + 'px';
      scooter.style.top = y.toFixed(1) + 'px';
      route.style.strokeDashoffset = (-etaState.progress * 60).toFixed(1);
      if (animate && !isReduced()) {
        scooter.classList.remove('is-moving');
        void scooter.offsetWidth;
        scooter.classList.add('is-moving');
      }
    }

    function updateEta(animate) {
      const d = Number(distance.value);
      const p = Number(prep.value);
      distOut.textContent = d + ' km';
      prepOut.textContent = p + ' min';

      const travel = (d / BASE_SPEED_KMH) * 60 * etaState.traffic * (etaState.rain ? RAIN_FACTOR : 1);
      const eta = Math.max(1, Math.round(p + travel));
      etaState.eta = eta;
      valueEl.textContent = String(eta);

      let note = '';
      let risk = false;
      if (eta <= PROMISE) {
        const margin = PROMISE - eta;
        note = margin === 0 ? 'Right on the 40-min promise' : `${margin} min inside the 40-min promise`;
      } else if (eta <= PROMISE + 6) {
        risk = true;
        note = `At risk · ${eta - PROMISE} min past the 40-min promise`;
      } else {
        risk = true;
        note = `Late risk · ${eta - PROMISE} min past the 40-min promise`;
      }
      deltaEl.textContent = note;
      deltaEl.classList.toggle('is-risk', risk);
      readout.dataset.state = risk ? 'risk' : 'ok';

      map.classList.toggle('is-raining', Boolean(etaState.rain));
      scooter.classList.toggle('is-raining', Boolean(etaState.rain));

      const maxLoad = 15 * 1.55 * RAIN_FACTOR;
      etaState.progress = clamp((d * etaState.traffic * (etaState.rain ? RAIN_FACTOR : 1)) / maxLoad, 0.06, 1);
      positionScooter(animate);
    }

    distance.addEventListener('input', () => updateEta(true));
    prep.addEventListener('input', () => updateEta(true));
    trafficBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        setActive(trafficBtns, btn);
        etaState.traffic = Number(btn.dataset.etaTraffic);
        updateEta(true);
      });
    });
    rainBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        setActive(rainBtns, btn);
        etaState.rain = Number(btn.dataset.etaRain);
        updateEta(true);
      });
    });

    window.addEventListener('resize', () => positionScooter(false));
    requestAnimationFrame(() => updateEta(false));
  }

  /* ==========================================================
     5. CUDA — Race the GPU demo
     ========================================================== */
  const raceRoot = $('#demo-cuda');
  if (raceRoot) {
    const gpuBar = $('[data-race-bar="gpu"]', raceRoot);
    const cpuBar = $('[data-race-bar="cpu"]', raceRoot);
    const gpuTime = $('[data-race-time="gpu"]', raceRoot);
    const cpuTime = $('[data-race-time="cpu"]', raceRoot);
    const status = $('[data-race-status]', raceRoot);
    const result = $('[data-race-result]', raceRoot);
    const speed = $('[data-race-speed]', raceRoot);
    const runBtn = $('[data-race-run]', raceRoot);
    const DURATION = 3600; // ms of time-lapse; labels always show real kernel seconds
    let raf = null;
    let running = false;
    let popTimer = null;

    function setStatus(text, cls) {
      status.textContent = text;
      status.className = 'race-status' + (cls ? ' ' + cls : '');
    }

    function finishRace() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      running = false;
      gpuBar.style.width = '100%';
      cpuBar.style.width = '100%';
      gpuTime.textContent = '0.177 s';
      cpuTime.textContent = '140.38 s';
      setStatus('GPU wins — 793× faster', 'is-done');
      result.textContent = '0.177 s vs 140.38 s. Same 10,000 bodies, 100 steps — 793× on the GPU.';
      result.classList.add('is-final');
      speed.textContent = '793×';
      raceRoot.classList.remove('is-running');
      raceRoot.classList.add('is-popping');
      runBtn.disabled = false;
      runBtn.textContent = 'Race again ↻';
      window.clearTimeout(popTimer);
      popTimer = window.setTimeout(() => raceRoot.classList.remove('is-popping'), 700);
    }

    function runRace() {
      if (running) return;
      window.dispatchEvent(new CustomEvent('fieldkit:gpu-race'));
      if (isReduced()) {
        finishRace();
        return;
      }

      running = true;
      raceRoot.classList.remove('is-popping');
      raceRoot.classList.add('is-running');
      gpuBar.style.width = '0%';
      cpuBar.style.width = '0%';
      gpuTime.textContent = '—';
      cpuTime.textContent = '—';
      speed.textContent = '…';
      result.textContent = 'Racing 10,000 bodies through 100 steps…';
      result.classList.remove('is-final');
      setStatus('Racing…', '');
      runBtn.disabled = true;
      runBtn.textContent = 'Racing…';

      const start = performance.now();
      let gpuShown = false;

      const frame = (now) => {
        const elapsed = now - start;
        const t = Math.min(1, elapsed / DURATION);

        if (!gpuShown && elapsed >= 180) {
          gpuShown = true;
          gpuBar.style.width = '100%';
          gpuTime.textContent = '0.177 s';
          setStatus('GPU done — CPU still running (time-lapse)', 'is-gpu');
        }
        cpuBar.style.width = (t * 100).toFixed(1) + '%';
        cpuTime.textContent = (140.38 * t).toFixed(2) + ' s';

        if (t < 1) {
          raf = requestAnimationFrame(frame);
        } else {
          finishRace();
        }
      };
      raf = requestAnimationFrame(frame);
    }

    if (runBtn) runBtn.addEventListener('click', runRace);
  }

  /* ==========================================================
     6. TOOLKIT — show / hide receipts
     ========================================================== */
  const receiptsBtn = $('#receipts-toggle');
  const bento = $('.bento');
  if (receiptsBtn && bento) {
    const label = $('[data-receipts-label]', receiptsBtn);
    const stateEl = $('[data-receipts-state]', receiptsBtn);

    const setReceipts = (on) => {
      receiptsBtn.setAttribute('aria-pressed', String(on));
      bento.classList.toggle('is-receipts', on);
      if (label) label.textContent = on ? 'Hide receipts' : 'Show receipts';
      if (stateEl) stateEl.textContent = on ? 'On' : 'Off';
    };

    receiptsBtn.addEventListener('click', () => {
      const next = receiptsBtn.getAttribute('aria-pressed') !== 'true';
      setReceipts(next);
      if (next) UI.toast('Receipts shown — every tool maps to a real project');
    });
  }
})();
