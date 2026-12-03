/* Page chrome: links, scroll progress, section highlighting, reveals,
 * count-up figures, the film overlay and the BibTeX copy button. */
(function () {
  "use strict";
  const D = window.PALA || { links: {} };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* external links: empty entries in data.js render as "coming soon" */
  document.querySelectorAll("[data-link]").forEach((a) => {
    const url = (D.links || {})[a.dataset.link];
    if (url) {
      a.href = url; a.target = "_blank"; a.rel = "noopener";
    } else {
      a.removeAttribute("href");
      a.classList.add("is-soon");
      a.setAttribute("aria-disabled", "true");
      a.title = "Coming soon";
      if (a.classList.contains("nav__cta")) a.textContent = "Paper · coming soon";
      else { const tag = document.createElement("span"); tag.className = "soon"; tag.textContent = "soon"; a.appendChild(tag); }
    }
  });

  /* scroll progress (blue while "early", orange once "late") and nav state */
  const nav = document.getElementById("nav");
  const bar = document.getElementById("progress");
  let ticking = false;
  function onScroll() {
    ticking = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    if (bar) bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    if (nav) nav.classList.toggle("is-stuck", window.scrollY > 8);
  }
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  const links = Array.from(document.querySelectorAll(".nav__links a"));
  const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.remove("is-active"));
      const a = byId.get(e.target.id);
      if (a) a.classList.add("is-active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  byId.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

  /* reveal on scroll */
  const reveals = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach((n) => n.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const sibs = Array.from(e.target.parentElement.children).filter((n) => n.classList.contains("reveal"));
        e.target.style.transitionDelay = Math.min(sibs.indexOf(e.target), 4) * 70 + "ms";
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    reveals.forEach((n) => io.observe(n));
  }

  /* count-up for the headline figures */
  const counters = document.querySelectorAll("[data-count]");
  const fmt = (n, v) => (n.dataset.prefix || "") + v.toFixed(Number(n.dataset.digits || 0)) + (n.dataset.suffix || "");
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const n = e.target, target = Number(n.dataset.count), t0 = performance.now(), dur = 1100;
        (function step(now) {
          const u = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - u, 3);
          n.textContent = fmt(n, target * k);
          if (u < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.6 });
    counters.forEach((n) => io.observe(n));
  }

  /* film: large play button over the poster */
  const film = document.getElementById("film");
  const video = document.getElementById("film-video");
  const play = document.getElementById("film-play");
  if (film && video && play) {
    video.controls = false;
    const start = () => { video.controls = true; video.play().catch(() => {}); };
    play.addEventListener("click", start);
    video.addEventListener("play", () => { video.controls = true; film.classList.add("is-playing"); });
    document.querySelectorAll('a[href="#film"]').forEach((a) => a.addEventListener("click", () => {
      setTimeout(start, 650);
    }));
  }

  /* BibTeX */
  const copy = document.getElementById("bib-copy");
  const bib = document.getElementById("bib-text");
  if (copy && bib) {
    copy.addEventListener("click", async () => {
      const text = bib.textContent;
      try { await navigator.clipboard.writeText(text); }
      catch (e) {
        const r = document.createRange(); r.selectNodeContents(bib);
        const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        try { document.execCommand("copy"); } catch (e2) { /* selection stays for manual copy */ }
      }
      copy.textContent = "Copied";
      setTimeout(() => { copy.textContent = "Copy BibTeX"; }, 1600);
    });
  }
})();
