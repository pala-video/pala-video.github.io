/* Hero animation: N independent denoising trajectories are pruned to K and
 * then to one by the physics ranking; only the survivor is guided by
 * aesthetic gradients over the last 20 steps. The geometry is illustrative;
 * N, K, the mean decision steps and the step counts follow the paper. */
(function () {
  "use strict";
  const canvas = document.getElementById("hero-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const out = document.getElementById("stage-out");
  const outVideo = out ? out.querySelector("video") : null;
  const elActive = document.getElementById("m-active");
  const elPala = document.getElementById("m-pala");
  const elPalaNum = document.getElementById("m-pala-num");
  const elBon = document.getElementById("m-bon");
  const elBonNum = document.getElementById("m-bon-num");

  const N = 24, K = 8, T = 50, BON = 16, GUIDE_FROM = 30;
  // The decision steps adapt per prompt. Every loop uses their means on
  // Wan2.2 Physics-IQ (supplementary), so the step counter always ends at
  // 24 x 4.95 + 8 x 20.45 + 24.6 = 307, the number quoted under the meter.
  const D1 = 4.95, D2 = 25.4;
  const LIFT = 0.19, LIFT_SPAN = 14;
  const SPEED = 7.2;                      // denoising steps per second
  const HOLD = { intro: 0.7, gate: 0.85, guide: 0.45, end: 3.6, fade: 0.55 };
  const C = {
    ink: "#2b3445", mute: "#c9d0da", phys: "#1668e3", physHi: "#19b4ff",
    aes: "#ec6a12", aesHi: "#ffad2e", grid: "#e4e8ef", text: "#6b7688",
    physWash: "rgba(22,104,227,.055)", aesWash: "rgba(236,106,18,.07)",
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pad = { l: 14, r: 14, t: 30, b: 10 };

  let W = 0, H = 0, dpr = 1, run = null, t0 = 0, raf = 0, visible = true, lastLit = false;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const X = (s) => pad.l + (W - pad.l - pad.r) * (s / T);
  const Y = (f) => pad.t + (H - pad.t - pad.b) * f;

  function newRun() {
    const d1 = D1, d2 = D2;
    const order = Array.from({ length: N }, (_, i) => i);
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const kept = order.slice(0, K).sort((a, b) => a - b);
    const winner = order[0];
    const trajs = [];
    for (let i = 0; i < N; i++) {
      const rank = kept.indexOf(i);
      trajs.push({
        y0: (i + 0.5) / N,
        yK: rank < 0 ? null : 0.5 + (rank - (K - 1) / 2) * 0.072,
        win: i === winner,
        end: rank < 0 ? d1 : (i === winner ? T : d2),
        amp: 0.65 + Math.random() * 0.8,
        f: [0.32 + Math.random() * 0.4, 0.8 + Math.random() * 0.7, 1.6 + Math.random() * 1.1],
        p: [Math.random() * 6.283, Math.random() * 6.283, Math.random() * 6.283],
      });
    }
    run = { d1, d2, trajs };
    // segment boundaries of the timeline, in seconds
    const a = HOLD.intro, b = a + d1 / SPEED, c = b + HOLD.gate;
    const d = c + (d2 - d1) / SPEED, e = d + HOLD.gate;
    const f = e + (GUIDE_FROM - d2) / SPEED, g = f + HOLD.guide;
    const h = g + (T - GUIDE_FROM) / SPEED, i2 = h + HOLD.end, j2 = i2 + HOLD.fade;
    run.tl = { a, b, c, d, e, f, g, h, i: i2, j: j2 };
  }

  /* timeline -> playhead step p, prune progress kA/kB, end glow, global fade */
  function stateAt(t) {
    const L = run.tl, s = { p: 0, kA: 0, kB: 0, intro: clamp(t / L.a, 0, 1), end: 0, fade: 1 };
    if (t < L.a) s.p = 0;
    else if (t < L.b) s.p = (t - L.a) * SPEED;
    else if (t < L.c) { s.p = run.d1; s.kA = (t - L.b) / HOLD.gate; }
    else if (t < L.d) { s.p = run.d1 + (t - L.c) * SPEED; s.kA = 1; }
    else if (t < L.e) { s.p = run.d2; s.kA = 1; s.kB = (t - L.d) / HOLD.gate; }
    else if (t < L.f) { s.p = run.d2 + (t - L.e) * SPEED; s.kA = s.kB = 1; }
    else if (t < L.g) { s.p = GUIDE_FROM; s.kA = s.kB = 1; }
    else if (t < L.h) { s.p = GUIDE_FROM + (t - L.g) * SPEED; s.kA = s.kB = 1; }
    else { s.p = T; s.kA = s.kB = 1; s.end = clamp((t - L.h) / 0.5, 0, 1); }
    if (t > L.i) s.fade = 1 - clamp((t - L.i) / HOLD.fade, 0, 1);
    return s;
  }

  function yOf(tr, s, guided) {
    let lane = tr.y0;
    if (tr.yK !== null && s > run.d1) lane += (tr.yK - tr.y0) * smooth((s - run.d1) / 5);
    const A = 0.034 * Math.exp(-s / 8) + 0.003;
    const w = Math.sin(tr.f[0] * s + tr.p[0]) * 0.5 + Math.sin(tr.f[1] * s + tr.p[1]) * 0.32 + Math.sin(tr.f[2] * s + tr.p[2]) * 0.18;
    let y = lane + tr.amp * A * w;
    if (guided && tr.win && s > GUIDE_FROM) y -= LIFT * smooth((s - GUIDE_FROM) / LIFT_SPAN);
    return y;
  }

  function trace(tr, s0, s1, guided) {
    if (s1 <= s0) return false;
    ctx.beginPath();
    ctx.moveTo(X(s0), Y(yOf(tr, s0, guided)));
    for (let s = s0 + 0.25; s < s1; s += 0.25) ctx.lineTo(X(s), Y(yOf(tr, s, guided)));
    ctx.lineTo(X(s1), Y(yOf(tr, s1, guided)));
    return true;
  }

  function stroke(color, width, alpha) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function pill(x, text, color, alpha) {
    ctx.font = '600 11px "IBM Plex Mono", ui-monospace, monospace';
    const w = ctx.measureText(text).width + 14, h = 19;
    const left = clamp(x - w / 2, 1, W - w - 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(left, 3, w, h, 6);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, left + w / 2, 3 + h / 2 + 0.5);
  }

  function draw(st) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const top = pad.t - 6, bottom = H - pad.b + 4;

    // stage washes and step grid
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.physWash;
    ctx.beginPath(); ctx.roundRect(X(0) - 6, top, X(GUIDE_FROM) - X(0) + 5, bottom - top, [10, 0, 0, 10]); ctx.fill();
    ctx.fillStyle = C.aesWash;
    ctx.beginPath(); ctx.roundRect(X(GUIDE_FROM) + 1, top, X(T) - X(GUIDE_FROM) + 5, bottom - top, [0, 10, 10, 0]); ctx.fill();
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (let s = 10; s < T; s += 10) {
      ctx.beginPath(); ctx.moveTo(Math.round(X(s)) + 0.5, top); ctx.lineTo(Math.round(X(s)) + 0.5, bottom); ctx.stroke();
    }

    const g = st.fade, p = st.p;

    // decision gates
    [[run.d1, st.kA, N + " → " + K], [run.d2, st.kB, K + " → 1"]].forEach(([d, k, label]) => {
      if (p < d) return;
      const a = g * clamp(k * 3, 0, 1);
      ctx.globalAlpha = a * 0.9;
      ctx.strokeStyle = C.phys; ctx.lineWidth = 1.4; ctx.setLineDash([2, 5]);
      ctx.beginPath(); ctx.moveTo(X(d), top + 2); ctx.lineTo(X(d), bottom - 2); ctx.stroke();
      ctx.setLineDash([]);
      pill(X(d), label, C.phys, a);
    });

    // pruned trajectories first, survivors on top
    const order = run.trajs.slice().sort((a, b) => a.end - b.end);
    order.forEach((tr) => {
      const k = tr.end === run.d1 ? st.kA : tr.end === run.d2 ? st.kB : 0;
      const sEnd = Math.min(p, tr.end);
      if (sEnd <= 0) return;
      const live = 1 - smooth(k);
      // exploration phase: every candidate is an independent charcoal path
      if (trace(tr, 0, Math.min(sEnd, run.d1), false)) {
        if (live < 1) stroke(C.mute, 1.2, g * (1 - live) * 0.95);
        if (live > 0) { trace(tr, 0, Math.min(sEnd, run.d1), false); stroke(C.ink, 1.25, g * live * 0.78); }
      }
      // K survivors, in physics blue
      if (tr.yK !== null && trace(tr, run.d1, Math.min(sEnd, run.d2), false)) {
        if (live < 1) stroke(C.mute, 1.4, g * (1 - live) * 0.95);
        if (live > 0) { trace(tr, run.d1, Math.min(sEnd, run.d2), false); stroke(C.phys, tr.win ? 2.2 : 1.7, g * live * 0.92); }
      }
      if (tr.win) {
        if (trace(tr, run.d2, Math.min(sEnd, GUIDE_FROM), false)) stroke(C.phys, 2.8, g);
        if (p > GUIDE_FROM) {
          // unguided reference, then the guided path
          trace(tr, GUIDE_FROM, p, false);
          ctx.setLineDash([4, 6]); stroke(C.text, 1.4, g * 0.7); ctx.setLineDash([]);
          const grad = ctx.createLinearGradient(X(GUIDE_FROM), 0, X(T), 0);
          grad.addColorStop(0, C.phys); grad.addColorStop(0.12, C.aes); grad.addColorStop(1, C.aesHi);
          trace(tr, GUIDE_FROM, p, true);
          ctx.shadowColor = "rgba(236,106,18,.45)"; ctx.shadowBlur = 12;
          stroke(grad, 3.4, g);
          ctx.shadowBlur = 0;
          // gradient arrows from the reference towards the guided path
          [38, 42, 46].forEach((s) => {
            if (p < s + 0.6) return;
            const x = X(s), ya = Y(yOf(tr, s, false)) - 4, yb = Y(yOf(tr, s, true)) + 6;
            if (ya - yb < 9) return;
            ctx.globalAlpha = g * clamp((p - s) / 1.5, 0, 1);
            ctx.strokeStyle = C.aes; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(x, ya); ctx.lineTo(x, yb);
            ctx.moveTo(x - 3.5, yb + 4); ctx.lineTo(x, yb); ctx.lineTo(x + 3.5, yb + 4); ctx.stroke();
          });
          // the two paths, named once they have separated
          if (p > 41) {
            ctx.globalAlpha = g * clamp((p - 41) / 3, 0, 1);
            ctx.font = '500 10.5px "IBM Plex Mono", ui-monospace, monospace';
            ctx.textBaseline = "alphabetic";
            ctx.textAlign = "right";
            ctx.fillStyle = C.text;
            ctx.fillText("unguided", X(T) - 2, Y(yOf(tr, T, false)) + 15);
            if (W > 520) {
              ctx.fillStyle = "#b4500a";
              ctx.fillText("∇ aesthetic reward", X(39) - 8, Y(yOf(tr, 39, true)) - 9);
            }
          }
        }
      }
      // rejection mark
      if (k > 0 && tr.end < T) {
        const x = X(tr.end), y = Y(yOf(tr, tr.end, false)), r = 3.6;
        ctx.globalAlpha = g * smooth(k * 2);
        ctx.strokeStyle = C.phys; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke();
      }
    });

    // noise seeds and moving heads
    run.trajs.forEach((tr, i) => {
      const appear = clamp(st.intro * 1.6 - i / N * 0.6, 0, 1);
      const pruned = tr.end === run.d1 ? st.kA : tr.end === run.d2 ? st.kB : 0;
      ctx.globalAlpha = g * appear * (1 - 0.7 * smooth(pruned));
      ctx.fillStyle = pruned >= 1 ? C.mute : C.ink;
      ctx.beginPath(); ctx.arc(X(0), Y(yOf(tr, 0, false)), 2.4 * appear, 0, 6.283); ctx.fill();
      if (p > 0 && p < tr.end + 0.001 && pruned === 0) {
        const guided = tr.win && p > GUIDE_FROM;
        ctx.globalAlpha = g;
        ctx.fillStyle = guided ? C.aes : p > run.d1 ? C.phys : C.ink;
        ctx.beginPath(); ctx.arc(X(p), Y(yOf(tr, p, true)), tr.win && p > run.d2 ? 4.2 : 2.6, 0, 6.283); ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
  }

  function meters(st) {
    const p = st.p;
    const active = st.kA < 0.5 ? N : st.kB < 0.5 ? K : 1;
    const spent = Math.round(N * Math.min(p, run.d1) + K * clamp(p - run.d1, 0, run.d2 - run.d1) + clamp(p - run.d2, 0, T - run.d2));
    const bon = Math.round(BON * Math.min(p, T));
    if (elActive) elActive.textContent = String(active);
    if (elPalaNum) elPalaNum.textContent = String(spent);
    if (elBonNum) elBonNum.textContent = String(bon);
    if (elPala) elPala.style.width = (spent / (BON * T) * 100).toFixed(2) + "%";
    if (elBon) elBon.style.width = (bon / (BON * T) * 100).toFixed(2) + "%";
    const lit = st.end > 0 && st.fade > 0.5;
    if (lit !== lastLit && out) {
      lastLit = lit;
      out.classList.toggle("is-lit", lit);
      if (outVideo && !reduce) {
        if (lit) { outVideo.currentTime = 0; outVideo.play().catch(() => {}); }
        else outVideo.pause();
      }
    }
  }

  function frame(now) {
    raf = 0;
    if (!run) newRun();
    let t = (now - t0) / 1000;
    if (t > run.tl.j) { newRun(); t0 = now; t = 0; }
    const st = stateAt(t);
    draw(st);
    meters(st);
    if (visible) raf = requestAnimationFrame(frame);
  }

  function still() {                       // reduced motion: the finished run
    if (!run) newRun();
    const st = { p: T, kA: 1, kB: 1, intro: 1, end: 1, fade: 1 };
    draw(st);
    meters(st);
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (reduce) still();
  }

  if (!ctx.roundRect) {                    // older browsers
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  }

  new ResizeObserver(resize).observe(canvas);
  resize();
  if (reduce) { still(); return; }

  let inView = true;
  const wake = () => {
    visible = inView && !document.hidden;
    if (visible && !raf) { run = null; t0 = performance.now(); raf = requestAnimationFrame(frame); }
  };
  new IntersectionObserver((entries) => { inView = entries[0].isIntersecting; wake(); }, { threshold: 0.05 }).observe(canvas);
  document.addEventListener("visibilitychange", wake);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (reduce) still(); });
  t0 = performance.now();
  raf = requestAnimationFrame(frame);
})();
