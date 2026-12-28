/* ============================================================
   N-body on your device — deterministic Web Worker benchmark
   Direct O(N²) gravitational integration in plain JavaScript.
   Same structure as the CUDA kernel (pair-force loop + Euler
   step), but a much smaller system so it finishes in a blink.
   Fixed seed → identical initial conditions and result each run.
   ============================================================ */
self.onmessage = function (event) {
  const data = event.data || {};
  if (data.type !== 'run') return;

  const n = Math.max(100, Math.min(3000, data.n | 0 || 1000));
  const steps = Math.max(1, Math.min(120, data.steps | 0 || 40));
  let seed = (data.seed | 0) || 20261228;

  // mulberry32 — small deterministic PRNG
  function rnd() {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const x = new Float64Array(n), y = new Float64Array(n);
  const vx = new Float64Array(n), vy = new Float64Array(n);
  const ax = new Float64Array(n), ay = new Float64Array(n);
  const m = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    x[i] = rnd() * 2 - 1;
    y[i] = rnd() * 2 - 1;
    vx[i] = (rnd() - 0.5) * 0.4;
    vy[i] = (rnd() - 0.5) * 0.4;
    m[i] = 0.5 + rnd();
  }

  const G = 1, eps2 = 0.01, dt = 0.01;

  // tiny warm-up so the timed pass is not paying the first-call compile cost
  (function warm() {
    let acc = 0;
    for (let i = 0; i < 20000; i++) acc += Math.sqrt(i + 1) / (i + 2);
    return acc;
  })();

  const t0 = performance.now();
  for (let step = 0; step < steps; step++) {
    ax.fill(0);
    ay.fill(0);
    for (let i = 0; i < n; i++) {
      const xi = x[i], yi = y[i], mi = m[i];
      let axi = ax[i], ayi = ay[i];
      for (let j = i + 1; j < n; j++) {
        const dx = x[j] - xi, dy = y[j] - yi;
        const inv = 1 / (dx * dx + dy * dy + eps2);
        const f = G * inv * Math.sqrt(inv); // 1 / r³
        const fx = dx * f, fy = dy * f;
        axi += fx * m[j];
        ayi += fy * m[j];
        ax[j] -= fx * mi;
        ay[j] -= fy * mi;
      }
      ax[i] = axi;
      ay[i] = ayi;
    }
    for (let i = 0; i < n; i++) {
      vx[i] += ax[i] * dt;
      vy[i] += ay[i] * dt;
      x[i] += vx[i] * dt;
      y[i] += vy[i] * dt;
    }
  }
  const computeMs = performance.now() - t0;

  let checksum = 0;
  for (let i = 0; i < n; i++) checksum += x[i] + y[i];

  self.postMessage({
    type: 'done',
    n: n,
    steps: steps,
    computeMs: computeMs,
    pairInteractions: (n * (n - 1) / 2) * steps,
    checksum: checksum
  });
};
