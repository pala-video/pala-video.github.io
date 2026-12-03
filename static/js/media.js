/* Synchronised video comparisons: the physics arena and the aesthetic
 * before/after viewer. Clips load only when their section approaches the
 * viewport and play only while it is visible. */
(function () {
  "use strict";
  const D = window.PALA;
  if (!D) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const VID = "static/videos/";

  const h = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const ICON = {
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.500 2.800v10.400l8.500-5.200z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor"/></svg>',
  };

  /* ---------------------------------------------------------- SyncGroup
   * Keeps a set of equally long clips on one clock. The first video is the
   * master; the others are nudged back whenever they drift. */
  class SyncGroup {
    constructor() {
      this.videos = []; this.master = null; this.rate = 1;
      this.want = !reduce; this.inView = false; this.ui = null; this.timer = 0;
      this._ended = () => { this.seek(0); this._apply(); };
      this._err = () => {
        const next = this.videos.find((v) => v !== this.master && !v.error);
        if (next) this._setMaster(next);
      };
      document.addEventListener("visibilitychange", () => this._apply());
    }
    _setMaster(v) {
      if (this.master) { this.master.removeEventListener("ended", this._ended); this.master.removeEventListener("error", this._err); }
      this.master = v;
      if (v) { v.addEventListener("ended", this._ended); v.addEventListener("error", this._err); }
    }
    set(videos) { this.videos = videos; this._setMaster(videos[0] || null); this._apply(); }
    get on() { return this.want && this.inView && !document.hidden; }
    toggle() { this.want = !this.want; this._apply(); }
    setRate(r) { this.rate = r; this.videos.forEach((v) => { v.playbackRate = r; }); }
    setInView(flag) { this.inView = flag; this._apply(); }
    seek(t) { this.videos.forEach((v) => { if (v.readyState >= 1) { try { v.currentTime = t; } catch (e) { /* not seekable yet */ } } }); }
    get duration() { const d = this.master && this.master.duration; return isFinite(d) && d > 0 ? d : 5; }
    get time() { return this.master ? this.master.currentTime : 0; }
    _apply() {
      const on = this.on;
      this.videos.forEach((v) => {
        v.playbackRate = this.rate;
        if (on) { if (v.paused && !v.ended && v.getAttribute("src")) v.play().catch(() => {}); }
        else if (!v.paused) v.pause();
      });
      clearInterval(this.timer);
      if (on) this.timer = setInterval(() => this._tick(), 250);
      if (this.ui) this.ui.sync();
    }
    _tick() {
      const m = this.master;
      if (!m || m.readyState < 2) return;
      const t = m.currentTime;
      this.videos.forEach((v) => {
        if (v === m || v.readyState < 2 || v.seeking) return;
        if (Math.abs(v.currentTime - t) > 0.09 && t < this.duration - 0.15) v.currentTime = t;
        if (v.paused && !v.ended && this.on) v.play().catch(() => {});
      });
    }
  }

  /* transport: play/pause, speed, scrubber */
  function buildPlayer(root, group) {
    if (!root) return;
    const btn = h("button", "player__btn"); btn.type = "button";
    const rate = h("button", "player__rate", "1×"); rate.type = "button";
    rate.setAttribute("aria-label", "Playback speed");
    const seek = h("input", "player__seek"); seek.type = "range"; seek.min = "0"; seek.max = "1000"; seek.value = "0";
    seek.setAttribute("aria-label", "Scrub through the clips");
    const time = h("span", "player__time", "0.0 s");
    root.append(btn, seek, time, rate);
    const rates = [1, 0.5, 0.25];
    let scrubbing = false, raf = 0;
    const ui = {
      sync() {
        btn.innerHTML = group.want ? ICON.pause : ICON.play;
        btn.setAttribute("aria-label", group.want ? "Pause all clips" : "Play all clips");
        if (group.on && !raf) raf = requestAnimationFrame(loop);
      },
    };
    function loop() {
      raf = 0;
      if (!scrubbing) seek.value = String(Math.round(group.time / group.duration * 1000));
      time.textContent = group.time.toFixed(1) + " s";
      if (group.on) raf = requestAnimationFrame(loop);
    }
    btn.addEventListener("click", () => group.toggle());
    rate.addEventListener("click", () => {
      const r = rates[(rates.indexOf(group.rate) + 1) % rates.length];
      group.setRate(r);
      rate.textContent = r + "×";
    });
    seek.addEventListener("input", () => {
      scrubbing = true;
      const t = Number(seek.value) / 1000 * (group.duration - 0.05);
      group.seek(t);
      time.textContent = t.toFixed(1) + " s";
    });
    const release = () => { scrubbing = false; };
    seek.addEventListener("change", release);
    seek.addEventListener("pointerup", release);
    group.ui = ui;
    ui.sync();
  }

  function tabs(root, items, thumb, onPick) {
    const buttons = items.map((it, i) => {
      const b = h("button", "tab"); b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === 0 ? "true" : "false");
      const img = new Image(); img.src = thumb(it); img.alt = ""; img.loading = "lazy"; img.width = 62; img.height = 40;
      b.append(img, h("span", null, it.title));
      b.addEventListener("click", () => {
        buttons.forEach((x) => x.setAttribute("aria-selected", x === b ? "true" : "false"));
        onPick(it);
      });
      root.append(b);
      return b;
    });
  }

  function whenNear(el, margin, cb) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); cb(); }
    }, { rootMargin: margin });
    io.observe(el);
  }
  function watchView(el, group) {
    new IntersectionObserver((entries) => group.setInView(entries[0].isIntersecting), { threshold: 0.12 }).observe(el);
  }
  function mkVideo(label) {
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "none";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    if (label) v.setAttribute("aria-label", label);
    return v;
  }

  /* ------------------------------------------------------ physics arena */
  (function arena() {
    const root = document.getElementById("arena");
    if (!root) return;
    const lead = document.getElementById("phys-lead");
    const grid = document.getElementById("phys-grid");
    const prompt = document.getElementById("phys-prompt");
    const watch = document.getElementById("phys-watch");
    const group = new SyncGroup();
    let armed = false, scene = D.physicsScenes[0];

    function clip(id, name, kind) {
      const fig = h("figure", "clip" + (kind ? " clip--" + kind.split(" ").join(" clip--") : ""));
      const media = h("div", "clip__media");
      const video = mkVideo(name);
      if (kind) media.append(h("span", "clip__badge", name));
      media.append(video);
      const cap = h("figcaption", "clip__cap");
      const nm = h("span", "clip__name", kind ? "" : name);
      const note = h("span", "clip__note");
      cap.append(nm, note);
      fig.append(media, cap);
      return { id, fig, video, nm, note };
    }

    const pala = clip("pala", "PALA · ours", "lead pala");
    const real = clip("real", "Real video", "lead");
    lead.append(real.fig, pala.fig);
    const others = D.physicsMethods.map((m) => clip(m.id, m.name, ""));
    others.forEach((c) => grid.append(c.fig));
    const info = h("div", "clip clip--info");
    info.append(h("b", null, "Nine clips, one clock."), h("span", null, "Slow the playback or drag the scrubber to inspect contact, shape and motion frame by frame."));
    grid.append(info);
    const all = [pala, real, ...others];
    group.set(all.map((c) => c.video));
    buildPlayer(document.getElementById("phys-player"), group);

    function load() {
      all.forEach((c) => {
        c.video.preload = "auto";
        c.video.src = VID + "physics/" + scene.id + "/" + c.id + ".mp4";
        c.video.load();
      });
      group._apply();
    }
    function show(s) {
      scene = s;
      prompt.textContent = s.prompt;
      watch.textContent = s.watch || "";
      pala.nm.textContent = "PALA";
      pala.note.textContent = s.pala || "";
      real.nm.textContent = "Reference";
      real.note.textContent = s.real || "Physics-IQ recording";
      others.forEach((c) => { c.note.textContent = s.notes[c.id] || ""; });
      if (armed) load();
    }
    tabs(document.getElementById("phys-tabs"), D.physicsScenes, (s) => VID + "physics/" + s.id + "/thumb.jpg", show);
    show(scene);
    whenNear(root, "900px 0px", () => { armed = true; load(); });
    watchView(root, group);
  })();

  /* ------------------------------------------------- aesthetic compare */
  (function compare() {
    const root = document.getElementById("aes");
    if (!root) return;
    const stage = document.getElementById("compare-stage");
    const clipEl = document.getElementById("compare-clip");
    const handle = document.getElementById("compare-handle");
    const tagB = document.getElementById("compare-tag-b");
    const va = stage.querySelector(".compare__a");
    const vb = stage.querySelector(".compare__b");
    const heat = document.getElementById("aes-heat");
    const verdict = document.getElementById("aes-verdict");
    const hint = document.getElementById("aes-hint");
    const zoomBtn = document.getElementById("aes-zoom");
    const group = new SyncGroup();
    group.set([va, vb, heat]);
    buildPlayer(document.getElementById("aes-player"), group);

    const VERDICT = {
      early: "Early guidance, steps 0–19. Updates this early can alter object shape and scene content.",
      middle: "Middle guidance, steps 15–34. Larger aesthetic gains than the late window, at a greater physical cost on Physics-IQ and VideoPhy.",
      late: "Late guidance, steps 30–49. Structure and motion are preserved while colour and detail are refined.",
    };
    let armed = false, scene = D.aestheticScenes[0], win = "late", zoomed = false, pos = 50;

    const src = (name) => VID + "aesthetics/" + scene.id + "/" + name + ".mp4";
    function setSrc(v, url) {
      const t = group.time;
      v.preload = "auto";
      v.src = url;
      v.load();
      v.addEventListener("loadeddata", () => { try { v.currentTime = v === group.master ? 0 : t; } catch (e) { /* ignore */ } group._apply(); }, { once: true });
    }
    function loadScene() {
      [[va, "unguided"], [vb, win], [heat, "heatmap"]].forEach(([v, n]) => {
        v.preload = "auto"; v.poster = v === heat ? "" : VID + "aesthetics/" + scene.id + "/poster.jpg";
        v.src = src(n); v.load();
      });
      group._apply();
    }
    function setPos(p) {
      pos = Math.max(0, Math.min(100, p));
      clipEl.style.clipPath = "inset(0 0 0 " + pos + "%)";
      handle.style.left = pos + "%";
      handle.setAttribute("aria-valuenow", String(Math.round(pos)));
    }
    function applyZoom() {
      let tf = "";
      if (zoomed) {
        const s = scene.zoom, clampT = (t) => Math.max(1 - s, Math.min(0, t));
        const tx = clampT(0.5 - s * scene.focus[0]) * 100, ty = clampT(0.5 - s * scene.focus[1]) * 100;
        tf = "translate(" + tx.toFixed(2) + "%," + ty.toFixed(2) + "%) scale(" + s + ")";
      }
      va.style.transform = tf; vb.style.transform = tf;
      zoomBtn.setAttribute("aria-pressed", zoomed ? "true" : "false");
    }
    function describe() {
      const w = D.aestheticWindows.find((x) => x.id === win);
      tagB.textContent = w.name + " guidance" + (win === "late" ? " · PALA" : "");
      tagB.classList.toggle("is-off", win !== "late");
      verdict.textContent = VERDICT[win];
      hint.textContent = win === "late" ? scene.hint : "";
    }

    // window selector
    const seg = document.getElementById("aes-windows");
    const segButtons = D.aestheticWindows.map((w) => {
      const b = h("button", null, w.name); b.type = "button";
      const small = h("small", null, w.steps); b.append(small);
      b.setAttribute("aria-pressed", w.id === win ? "true" : "false");
      b.addEventListener("click", () => {
        win = w.id;
        segButtons.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
        describe();
        if (armed) setSrc(vb, src(win));
      });
      seg.append(b);
      return b;
    });

    zoomBtn.addEventListener("click", () => { zoomed = !zoomed; applyZoom(); });

    // divider: drag anywhere on the stage, or use the arrow keys
    let dragging = false;
    const move = (e) => { const r = stage.getBoundingClientRect(); setPos((e.clientX - r.left) / r.width * 100); };
    stage.addEventListener("pointerdown", (e) => { dragging = true; stage.setPointerCapture(e.pointerId); move(e); });
    stage.addEventListener("pointermove", (e) => { if (dragging) move(e); });
    const stop = () => { dragging = false; };
    stage.addEventListener("pointerup", stop);
    stage.addEventListener("pointercancel", stop);
    handle.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 10 : 2;
      if (e.key === "ArrowLeft") setPos(pos - step);
      else if (e.key === "ArrowRight") setPos(pos + step);
      else if (e.key === "Home") setPos(0);
      else if (e.key === "End") setPos(100);
      else return;
      e.preventDefault();
    });

    function show(s) {
      scene = s;
      describe();
      applyZoom();
      if (armed) loadScene();
    }
    tabs(document.getElementById("aes-tabs"), D.aestheticScenes, (s) => VID + "aesthetics/" + s.id + "/thumb.jpg", show);
    setPos(50);
    show(scene);
    whenNear(root, "900px 0px", () => { armed = true; loadScene(); });
    watchView(root, group);
  })();
})();
