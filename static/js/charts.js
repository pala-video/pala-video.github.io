/* Charts and the results table. Plain SVG, rendered at the container's
 * pixel width so type stays one size on every screen.
 * Colour follows the entity: blue = PALA physics search only (PALA*),
 * orange = full PALA with late aesthetic guidance, grey = everything else. */
(function () {
  "use strict";
  const D = window.PALA;
  if (!D) return;
  const NS = "http://www.w3.org/2000/svg";
  const COL = { phys: "#1668e3", aes: "#ec6a12", bon: "#3a4558", other: "#8b95a5", otherBar: "#b4bcc8", early: "#c3cad5", middle: "#8b95a5", ring: "#ffffff" };
  const MINUS = "−";

  const svg = (name, attrs, parent, text) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  };
  const html = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const signed = (v, digits) => (v < 0 ? MINUS : "+") + Math.abs(v).toFixed(digits);
  const plain = (v, digits) => (v < 0 ? MINUS : "") + Math.abs(v).toFixed(digits);
  const thousands = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const textW = (s, size) => s.length * size * 0.56;

  /* names such as "PALA₂₄*" carry unicode subscripts; render them as real
   * subscripts so they stay in the page font */
  const SUBS = "₀₁₂₃₄₅₆₇₈₉";
  function runs(text) {
    const out = []; let cur = "", sub = false;
    for (const ch of String(text)) {
      const i = SUBS.indexOf(ch), isSub = i >= 0;
      if (isSub !== sub && cur) { out.push({ t: cur, sub }); cur = ""; }
      sub = isSub; cur += isSub ? String(i) : ch;
    }
    if (cur) out.push({ t: cur, sub });
    return out;
  }
  function rich(node, text) {
    runs(text).forEach((r) => node.appendChild(r.sub ? html("sub", null, r.t) : document.createTextNode(r.t)));
    return node;
  }
  function richSvg(node, text) {
    let down = false;
    runs(text).forEach((r) => {
      const attrs = r.sub ? { dy: down ? 0 : 3.5, "font-size": "0.74em" } : (down ? { dy: -3.5 } : {});
      svg("tspan", attrs, node, r.t);
      down = r.sub;
    });
    return node;
  }

  /* ------------------------------------------------------------ tooltip */
  const tip = document.getElementById("tip");
  function showTip(evt, rows, anchor) {
    if (!tip) return;
    tip.replaceChildren();
    rows.forEach(([tag, text]) => tip.appendChild(rich(html(tag), text)));
    tip.hidden = false;
    let x, y;
    if (evt && evt.clientX != null && evt.type !== "focus") { x = evt.clientX; y = evt.clientY; }
    else { const r = anchor.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top; }
    const w = tip.offsetWidth, hgt = tip.offsetHeight;
    let left = x + 14, top = y - hgt - 12;
    if (left + w > window.innerWidth - 8) left = x - w - 14;
    if (left < 8) left = 8;
    if (top < 8) top = y + 16;
    tip.style.left = left + "px";
    tip.style.top = top + "px";
  }
  const hideTip = () => { if (tip) tip.hidden = true; };
  window.addEventListener("scroll", hideTip, { passive: true });

  function bindTip(target, chart, mark, rows) {
    const on = (e) => { chart.classList.add("is-hovering"); if (mark) mark.classList.add("is-on"); showTip(e, rows(), target); };
    const off = () => { chart.classList.remove("is-hovering"); if (mark) mark.classList.remove("is-on"); hideTip(); };
    target.addEventListener("pointerenter", on);
    target.addEventListener("pointermove", on);
    target.addEventListener("pointerleave", off);
    target.addEventListener("focus", on);
    target.addEventListener("blur", off);
    target.setAttribute("tabindex", "0");
  }

  function niceTicks(lo, hi, count) {
    const span = hi - lo, raw = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count + 0.5) || 10 * mag;
    const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, ticks = [];
    for (let v = a; v <= b + step * 0.001; v += step) ticks.push(Number(v.toFixed(6)));
    return ticks;
  }

  /* rounded data-end, square at the baseline */
  function barPath(x0, x1, y, t, r) {
    const dir = x1 >= x0 ? 1 : -1, len = Math.abs(x1 - x0);
    r = Math.min(r, len, t / 2);
    return "M" + x0 + " " + y + "H" + (x1 - dir * r) + "Q" + x1 + " " + y + " " + x1 + " " + (y + r) + "V" + (y + t - r) + "Q" + x1 + " " + (y + t) + " " + (x1 - dir * r) + " " + (y + t) + "H" + x0 + "Z";
  }
  function colPath(x, y0, y1, t, r) {
    const dir = y1 <= y0 ? -1 : 1, len = Math.abs(y1 - y0);
    r = Math.min(r, len, t / 2);
    return "M" + x + " " + y0 + "V" + (y1 - dir * r) + "Q" + x + " " + y1 + " " + (x + r) + " " + y1 + "H" + (x + t - r) + "Q" + (x + t) + " " + y1 + " " + (x + t) + " " + (y1 - dir * r) + "V" + y0 + "Z";
  }

  /* ------------------------------------------- 1. score against compute */
  function renderEfficiency(state) {
    const root = document.getElementById("chart-eff");
    if (!root) return;
    const gen = D.generators.find((g) => g.id === state.gen);
    const bench = D.benchmarks.find((b) => b.id === state.bench);
    const rows = D.results[state.gen][state.bench].map((r, i) => ({ m: D.methods[i], score: r[0], cost: r[1] }));
    const bon16 = rows.find((r) => r.m.id === "bon16");

    document.getElementById("eff-title").textContent = bench.full + " against inference cost";
    // subtitle: how to read the chart, then the paper's claim for this view
    const unit = bench.unit === "%" ? " pp" : bench.digits === 3 ? "" : " points";
    const star = rows.find((r) => r.m.id === "pala24s");
    const isTop = rows.every((r) => r.score <= star.score);
    const sub = document.getElementById("eff-sub");
    sub.replaceChildren(document.createTextNode(gen.name + ". Higher and further left is better. "));
    sub.appendChild(rich(html("b"), "PALA₂₄*, the physics search alone, " + (isTop ? "has the highest score: " : "scores ") +
      signed(star.score - bon16.score, bench.digits) + unit + " over Best-of-16, " + (bon16.cost / star.cost).toFixed(2) + "× faster."));

    const W = Math.max(300, root.clientWidth), H = W < 560 ? 350 : 440;
    const m = { l: bench.digits === 3 ? 50 : 42, r: 16, t: 18, b: 46 };
    const xLo = Math.log10(118), xHi = Math.log10(24000);
    const X = (v) => m.l + (W - m.l - m.r) * (Math.log10(v) - xLo) / (xHi - xLo);
    const scores = rows.map((r) => r.score), sMin = Math.min(...scores), sMax = Math.max(...scores);
    const yLo = sMin - (sMax - sMin) * 0.1, yHi = sMax + (sMax - sMin) * 0.13;
    const ticks = niceTicks(yLo, yHi, 5).filter((t) => t >= yLo && t <= yHi);
    const Y = (v) => m.t + (H - m.t - m.b) * (1 - (v - yLo) / (yHi - yLo));

    root.replaceChildren();
    const s = svg("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": bench.full + " against GPU-seconds per video on " + gen.name + ". The table below lists every value." }, root);

    ticks.forEach((t) => {
      svg("line", { class: "grid", x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t) }, s);
      svg("text", { x: m.l - 8, y: Y(t) + 4, "text-anchor": "end" }, s, t.toFixed(bench.digits === 3 ? 2 : 0));
    });
    [[200, "200"], [500, "500"], [1000, "1K"], [2000, "2K"], [5000, "5K"], [10000, "10K"], [20000, "20K"]].forEach(([v, lab]) => {
      svg("line", { class: "grid", x1: X(v), x2: X(v), y1: H - m.b, y2: H - m.b + 5 }, s);
      svg("text", { x: X(v), y: H - m.b + 19, "text-anchor": "middle" }, s, lab);
    });
    svg("text", { class: "axis-title", x: (m.l + W - m.r) / 2, y: H - 6, "text-anchor": "middle" }, s, "GPU-seconds per video · log scale");

    // Best-of-N frontier
    const bon = rows.filter((r) => r.m.group === "bon");
    svg("path", { d: bon.map((r, i) => (i ? "L" : "M") + X(r.cost).toFixed(1) + " " + Y(r.score).toFixed(1)).join(""), fill: "none", stroke: COL.bon, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round", class: "mark" }, s);

    const style = (g) => g === "pala" ? { fill: COL.aes, r: 7 } : g === "pala-phys" ? { fill: COL.phys, r: 7 } : g === "bon" ? { fill: COL.bon, r: 4.5 } : { fill: COL.other, r: 5.5 };
    const marks = [];
    rows.forEach((r) => {
      const st = style(r.m.group), cx = X(r.cost), cy = Y(r.score);
      const c = svg("circle", { class: "mark", cx, cy, r: st.r, fill: st.fill, stroke: COL.ring, "stroke-width": 2 }, s);
      marks.push({ r, cx, cy, rad: st.r, node: c });
    });

    // direct labels, placed greedily where they do not cover a mark or each other
    const boxes = marks.map((k) => ({ x0: k.cx - k.rad - 2, x1: k.cx + k.rad + 2, y0: k.cy - k.rad - 2, y1: k.cy + k.rad + 2 }));
    for (let i = 1; i < bon.length; i++) {
      const ax = X(bon[i - 1].cost), ay = Y(bon[i - 1].score), bx = X(bon[i].cost), byy = Y(bon[i].score);
      const n = Math.ceil(Math.hypot(bx - ax, byy - ay) / 8);
      for (let j = 1; j < n; j++) {
        const px = ax + (bx - ax) * j / n, py = ay + (byy - ay) * j / n;
        boxes.push({ x0: px - 4, x1: px + 4, y0: py - 4, y1: py + 4 });
      }
    }
    const hits = (b) => b.x0 < m.l - 2 || b.x1 > W - 2 || b.y0 < 2 || b.y1 > H - m.b - 2 || boxes.some((o) => !(b.x1 < o.x0 || b.x0 > o.x1 || b.y1 < o.y0 || b.y0 > o.y1));
    const by = (id) => marks.find((k) => k.r.m.id === id);
    const pair = (a, b) => ({ cx: (a.cx + b.cx) / 2, cy: (a.cy + b.cy) / 2, hw: Math.abs(a.cx - b.cx) / 2 + 8, hh: Math.abs(a.cy - b.cy) / 2 + 8 });
    const single = (k) => ({ cx: k.cx, cy: k.cy, hw: k.rad + 3, hh: k.rad + 3 });
    const labels = [];
    [["pala24s", "pala24", "PALA₂₄", ["t", "r", "l", "b"]], ["pala16s", "pala16", "PALA₁₆", ["l", "b", "t", "r"]]].forEach(([a, b, name, order]) => {
      const ka = by(a), kb = by(b);
      if (Math.hypot(ka.cx - kb.cx, ka.cy - kb.cy) < 30) labels.push([name, pair(ka, kb), true, order]);
      else {
        const hi = ka.cy < kb.cy ? [ka, name + "*"] : [kb, name], lo = ka.cy < kb.cy ? [kb, name] : [ka, name + "*"];
        labels.push([hi[1], single(hi[0]), true, ["t", "tl", "l", "r"]], [lo[1], single(lo[0]), true, ["b", "br", "l", "r", "tl"]]);
      }
    });
    labels.push(
      ["Best-of-16", single(by("bon16")), false, ["r", "br", "b", "t", "l"]],
      ["Single sample", single(by("n1")), false, ["br", "r", "b", "tl", "t"]],
      ["WMReward", single(by("wm")), false, ["t", "l", "b"]],
      ["Beam + Stitch", single(by("beam")), false, ["b", "l", "r", "t"]],
      ["FK + Stitch", single(by("fk")), false, ["r", "b", "t", "l"]],
      ["GeoPhy++", single(by("geo")), false, ["r", "t", "b", "l"]],
      ["PhaseLock", single(by("phase")), false, ["r", "l", "tl", "t", "b"]],
      ["N = 8", single(by("bon8")), false, ["br", "tl", "b", "t"]],
      ["N = 4", single(by("bon4")), false, ["br", "tl", "b", "t"]],
      ["N = 2", single(by("bon2")), false, ["br", "tl", "b", "t"]]
    );
    labels.forEach(([text, a, strong, order]) => {
      const size = 12.5, tw = textW(text, size) + 4, th = 15;
      for (const side of order) {
        let x, y, anchor;
        if (side === "t") { x = a.cx; y = a.cy - a.hh - 6; anchor = "middle"; }
        else if (side === "b") { x = a.cx; y = a.cy + a.hh + th; anchor = "middle"; }
        else if (side === "r") { x = a.cx + a.hw + 5; y = a.cy + 4.5; anchor = "start"; }
        else if (side === "br") { x = a.cx + a.hw; y = a.cy + a.hh + th - 2; anchor = "start"; }
        else if (side === "tl") { x = a.cx - a.hw; y = a.cy - a.hh - 3; anchor = "end"; }
        else { x = a.cx - a.hw - 5; y = a.cy + 4.5; anchor = "end"; }
        const x0 = anchor === "middle" ? x - tw / 2 : anchor === "start" ? x : x - tw;
        const box = { x0, x1: x0 + tw, y0: y - th + 3, y1: y + 3 };
        if (hits(box)) continue;
        boxes.push(box);
        richSvg(svg("text", { class: strong ? "lbl" : "lbl lbl--mute", x, y, "text-anchor": anchor }, s), text);
        break;
      }
    });

    // hover layer: each point gets a target well beyond its painted radius
    marks.forEach((k) => {
      const hit = svg("circle", { class: "hit", cx: k.cx, cy: k.cy, r: 15, "aria-label": k.r.m.name + ": " + k.r.score.toFixed(bench.digits) + " at " + thousands(k.r.cost) + " GPU-seconds" }, s);
      bindTip(hit, root, k.node, () => [
        ["span", k.r.m.name],
        ["b", k.r.score.toFixed(bench.digits) + (bench.unit === "%" ? "%" : "")],
        ...(k.r === bon16 ? [] : [["em", signed(k.r.score - bon16.score, bench.digits) + unit + " vs Best-of-16"]]),
        ["em", thousands(k.r.cost) + " GPU-s" + (k.r === bon16 ? "" : " · " + (bon16.cost / k.r.cost).toFixed(2) + "× vs Best-of-16")],
      ]);
    });

    // legend
    const lg = document.getElementById("eff-legend");
    lg.replaceChildren();
    [["dot", COL.aes, "PALA · full method"], ["dot", COL.phys, "PALA* · physics search only"], ["line", COL.bon, "Best-of-N, N = 1 … 16"], ["dot", COL.other, "Other baselines"]].forEach(([shape, color, text]) => {
      const li = html("li"), i = html("i", shape);
      i.style.background = color;
      li.append(i, html("span", null, text));
      lg.appendChild(li);
    });

  }

  /* ------------------------------------------------ 2. aesthetic change */
  function renderAesthetics(state) {
    const root = document.getElementById("chart-aes");
    if (!root) return;
    const gen = D.generators.find((g) => g.id === state.gen);
    const bench = D.benchmarks.find((b) => b.id === state.bench);
    const benchName = bench.id.startsWith("m") ? "Morpheus" : bench.name;
    document.getElementById("aes-sub").textContent = "Mean percentage change over six evaluators on " + benchName + " prompts, " + gen.name + ". Only LAION guides PALA; the other five are held out.";
    const rows = D.aesthetics.methods.map((mm, i) => ({ m: mm, v: D.aesthetics[state.gen][i][bench.aes] }));

    const W = Math.max(280, root.clientWidth);
    const m = { l: 104, r: 54, t: 6, b: 30 };   // right margin holds the value label of the longest bar
    let rowH = 36;
    const leftSvg = document.querySelector("#chart-eff svg");
    if (leftSvg && !window.matchMedia("(max-width: 1060px)").matches) {
      const headH = (id) => document.getElementById(id).closest(".chartcard").querySelector(".chartcard__head").offsetHeight;
      const target = headH("chart-eff") + leftSvg.getBoundingClientRect().height - headH("chart-aes");
      rowH = Math.max(30, Math.min(56, (target - m.t - m.b) / rows.length));
    }
    const t = Math.round(Math.max(14, Math.min(18, rowH * 0.38)));
    const H = Math.round((m.t + rows.length * rowH + m.b) * 10) / 10;
    // the axis spans the values of this view (always including zero), so the bars use the full width
    const vals = rows.map((r) => r.v), vMin = Math.min(0, ...vals), hi = Math.max(0.5, ...vals);
    const span = hi - vMin, lo = vMin < 0 ? vMin - span * 0.03 : 0;
    const step = [0.5, 1, 2, 5, 10].find((st) => span / st <= 6) || 10;
    const xTicks = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) xTicks.push(Math.round(v * 10) / 10);
    const X = (v) => m.l + (W - m.l - m.r) * (v - lo) / (hi - lo);

    root.replaceChildren();
    const s = svg("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": "Mean aesthetic change relative to a single sample on " + benchName + ", " + gen.name + "." }, root);
    xTicks.forEach((v) => {
      svg("line", { class: v === 0 ? "zero" : "grid", x1: X(v), x2: X(v), y1: m.t, y2: H - m.b }, s);
      svg("text", { x: X(v), y: H - m.b + 17, "text-anchor": "middle" }, s, v === 0 ? "0" : signed(v, step < 1 ? 1 : 0) + "%");
    });
    rows.forEach((r, i) => {
      const y = m.t + i * rowH + (rowH - t) / 2;
      const fill = r.m.group === "pala" ? COL.aes : r.m.group === "pala-phys" ? COL.phys : COL.otherBar;
      const strong = r.m.group !== "other";
      richSvg(svg("text", { class: strong ? "lbl" : "lbl lbl--mute", x: m.l - 10, y: y + t / 2 + 4.5, "text-anchor": "end" }, s), r.m.name);
      const x0 = X(0), x1 = Math.abs(r.v) < 0.05 ? X(0) + 1.5 : X(r.v);
      const bar = svg("path", { class: "mark", d: barPath(x0, x1, y, t, 4), fill }, s);
      svg("text", { class: "val", x: (r.v < 0 ? x0 : x1) + 6, y: y + t / 2 + 4.5, "text-anchor": "start" }, s, signed(r.v, 1) + "%");
      const hit = svg("rect", { class: "hit", x: 0, y: m.t + i * rowH, width: W, height: rowH, "aria-label": r.m.name + ": " + signed(r.v, 1) + " percent" }, s);
      bindTip(hit, root, bar, () => [["span", r.m.name], ["b", signed(r.v, 1) + "%"], ["em", "mean of six aesthetic evaluators, vs single sample"]]);
    });
  }

  /* ------------------------------------- 3. guidance window (two panels) */
  function renderGuidanceWindow() {
    const G = D.guidanceWindow;
    const fills = [COL.early, COL.middle, COL.aes];
    const lg = document.getElementById("gw-legend");
    if (lg) {
      lg.replaceChildren();
      G.windows.forEach((name, i) => {
        const li = html("li"), sw = html("i");
        sw.style.background = fills[i];
        li.append(sw, html("span", null, name));
        lg.appendChild(li);
      });
    }
    D.generators.forEach((gen) => {
      const root = document.getElementById("chart-gw-" + gen.id);
      if (!root) return;
      const W = Math.max(220, root.clientWidth), H = 250;
      const m = { l: 30, r: 14, t: 16, b: 28 };
      const lo = -2.6, hi = 6.2;
      const Y = (v) => m.t + (H - m.t - m.b) * (1 - (v - lo) / (hi - lo));
      const band = (W - m.l - m.r) / G.benchmarks.length;
      const t = Math.min(22, (band - 14) / 3 - 2);
      root.replaceChildren();
      const s = svg("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": "Physical loss per one percent aesthetic gain for early, middle and late guidance on " + gen.name + "." }, root);
      [-2, 0, 2, 4, 6].forEach((v) => {
        svg("line", { class: v === 0 ? "zero" : "grid", x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v) }, s);
        svg("text", { x: m.l - 7, y: Y(v) + 4, "text-anchor": "end" }, s, plain(v, 0));
      });
      const short = band < 78 ? ["P-IQ", "VP-1", "VP-2", "Morph."] : G.benchmarks;
      G[gen.id].forEach((vals, bi) => {
        const cx = m.l + band * (bi + 0.5), x0 = cx - (3 * t + 4) / 2;
        svg("text", { x: cx, y: H - 8, "text-anchor": "middle" }, s, short[bi]);
        vals.forEach((v, wi) => {
          const x = x0 + wi * (t + 2);
          const y1 = Math.abs(v) < 0.05 ? Y(0) - 1.5 : Y(v);
          const col = svg("path", { class: "mark", d: colPath(x, Y(0), y1, t, 4), fill: fills[wi] }, s);
          if (wi === 2) svg("text", { class: "val", x: x + 1, y: v < 0 ? y1 + 14 : y1 - 5, "text-anchor": "start" }, s, plain(v, 2));
          const top = Math.min(Y(0), y1) - 6, hgt = Math.abs(Y(0) - y1) + 12;
          const hit = svg("rect", { class: "hit", x: x - 1, y: top, width: t + 2, height: hgt, "aria-label": G.benchmarks[bi] + ", " + G.windows[wi] + ": " + plain(v, 2) }, s);
          bindTip(hit, root, col, () => [["span", gen.name + " · " + G.benchmarks[bi]], ["b", plain(v, 2)], ["em", G.windows[wi]]]);
        });
      });
    });
  }

  /* ----------------------------------------------------- 4. full table */
  function renderTable(state) {
    const root = document.getElementById("table-main");
    if (!root) return;
    const gen = D.generators.find((g) => g.id === state.gen);
    const R = D.results[state.gen];
    document.getElementById("table-title").textContent = "All four benchmarks on " + gen.name + " (Table 1 of the paper)";
    const cols = [
      { key: "piq", name: "Physics-IQ Verified", fmt: (i) => R.piq[i][0].toFixed(2), best: [(i) => R.piq[i][0]], on: ["piq"] },
      { key: "vp1", name: "VideoPhy-1 · PC pass rate (%)", fmt: (i) => R.vp1[i][0].toFixed(1), best: [(i) => R.vp1[i][0]], on: ["vp1"] },
      { key: "vp2", name: "VideoPhy-2 · PC pass rate (%)", fmt: (i) => R.vp2[i][0].toFixed(1), best: [(i) => R.vp2[i][0]], on: ["vp2"] },
      { key: "mdyn", name: "Morpheus · dynamical / invariance", best: [(i) => R.mdyn[i][0], (i) => R.minv[i][0]], on: ["mdyn", "minv"] },
    ];
    const idx = D.methods.map((_, i) => i);
    const table = html("table"), thead = html("thead"), tbody = html("tbody");
    const r1 = html("tr"), r2 = html("tr");
    r1.appendChild(html("th", null, "Method")); r2.appendChild(html("th", null, ""));
    cols.forEach((c) => {
      const on = c.on.includes(state.bench);
      const th = html("th", on ? "is-col" : null, c.name); th.colSpan = 2; r1.appendChild(th);
      r2.appendChild(html("th", "c-first" + (on ? " is-col" : ""), "Result ↑"));
      r2.appendChild(html("th", on ? "is-col" : null, "GPU-s ↓ (speedup)"));
    });
    thead.append(r1, r2);
    idx.forEach((i) => {
      const mth = D.methods[i], tr = html("tr");
      if (mth.group.startsWith("pala")) tr.classList.add("r-pala");
      if (mth.id === "pala16s" || mth.id === "wm") tr.classList.add("r-sep");
      tr.appendChild(rich(html("td"), mth.name));
      cols.forEach((c) => {
        const on = c.on.includes(state.bench);
        const td = html("td", "c-first" + (on ? " is-col" : ""));
        const isBest = c.best.map((f) => f(i) === Math.max(...idx.map(f)));
        if (c.key === "mdyn") {
          const a = html(isBest[0] ? "b" : "span", null, R.mdyn[i][0].toFixed(3).slice(1));
          const b = html(isBest[1] ? "b" : "span", null, R.minv[i][0].toFixed(3).slice(1));
          td.append(a, document.createTextNode(" / "), b);
        } else {
          td.textContent = c.fmt(i);
          if (isBest[0]) td.classList.add("is-best");
        }
        tr.appendChild(td);
        const cost = R[c.key][i][1], base = R[c.key][4][1];
        const tc = html("td", on ? "is-col" : null, thousands(cost));
        const printed = R[c.key][i][2];
        tc.appendChild(html("small", null, "(" + (printed != null ? printed : base / cost).toFixed(2) + "×)"));
        tr.appendChild(tc);
      });
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    root.replaceChildren(table);
  }

  /* ----------------------------------------------------------- filters */
  const state = { gen: "wan", bench: "piq" };
  function segment(rootId, items, key) {
    const root = document.getElementById(rootId);
    if (!root) return;
    const buttons = items.map((it) => {
      const b = html("button", null, it.name); b.type = "button";
      b.setAttribute("aria-pressed", it.id === state[key] ? "true" : "false");
      b.addEventListener("click", () => {
        state[key] = it.id;
        buttons.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
        renderScoped();
      });
      root.appendChild(b);
      return b;
    });
  }
  function renderScoped() { renderEfficiency(state); renderAesthetics(state); renderTable(state); }
  function renderAll() { renderScoped(); renderGuidanceWindow(); }

  segment("f-gen", D.generators, "gen");
  segment("f-bench", D.benchmarks.filter((b) => b.chart !== false), "bench");
  renderAll();
  const fold = document.getElementById("timing-fold");
  if (fold) fold.addEventListener("toggle", () => { if (fold.open) renderGuidanceWindow(); });
  let lastW = window.innerWidth, timer = 0;
  window.addEventListener("resize", () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(renderAll, 120);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(renderAll);
})();
