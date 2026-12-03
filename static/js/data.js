/* PALA project page — content and numbers.
 * Every number below is copied from the paper (main text, Tabs. 1–3, Fig. 5)
 * or its supplement. Edit here; the page re-renders from this file. */

window.PALA = {
  /* Fill these in when the links exist. An empty string renders the button
   * as "coming soon" and keeps it disabled. */
  links: {
    paper: "",   // e.g. "https://arxiv.org/abs/XXXX.XXXXX"
    code: "",    // e.g. "https://github.com/pala-video/pala"
  },

  /* ------------------------------------------------------------ Table 1 */
  methods: [
    { id: "n1",      name: "Single sample (N=1)",  short: "Single sample", group: "bon" },
    { id: "bon2",    name: "Best-of-2",            short: "Best-of-2",     group: "bon" },
    { id: "bon4",    name: "Best-of-4",            short: "Best-of-4",     group: "bon" },
    { id: "bon8",    name: "Best-of-8",            short: "Best-of-8",     group: "bon" },
    { id: "bon16",   name: "Best-of-16",           short: "Best-of-16",    group: "bon" },
    { id: "wm",      name: "WMReward",             short: "WMReward",      group: "other" },
    { id: "geo",     name: "GeoPhy++",             short: "GeoPhy++",      group: "other" },
    { id: "fk",      name: "FKSteering + Stitch",  short: "FK + Stitch",   group: "other" },
    { id: "beam",    name: "Beam search + Stitch", short: "Beam + Stitch", group: "other" },
    { id: "phase",   name: "PhaseLock",            short: "PhaseLock",     group: "other" },
    { id: "pala16s", name: "PALA₁₆*",              short: "PALA₁₆*",       group: "pala-phys" },
    { id: "pala16",  name: "PALA₁₆",               short: "PALA₁₆",        group: "pala" },
    { id: "pala24s", name: "PALA₂₄*",              short: "PALA₂₄*",       group: "pala-phys" },
    { id: "pala24",  name: "PALA₂₄",               short: "PALA₂₄",        group: "pala" },
  ],

  generators: [
    { id: "wan", name: "Wan2.2" },
    { id: "cosmos", name: "Cosmos3-Nano" },
  ],

  benchmarks: [
    { id: "piq",   name: "Physics-IQ",       full: "Physics-IQ Verified",          unit: "score",            digits: 2, aes: 0 },
    { id: "vp1",   name: "VideoPhy-1",       full: "VideoPhy-1 · PC pass rate",    unit: "%",                digits: 1, aes: 1 },
    { id: "vp2",   name: "VideoPhy-2",       full: "VideoPhy-2 · PC pass rate",    unit: "%",                digits: 1, aes: 2 },
    /* Morpheus is listed in the full table only (chart: false keeps it out of
     * the benchmark switcher above the charts). */
    { id: "mdyn",  name: "Morpheus (dyn.)",  full: "Morpheus · dynamical score",   unit: "score",            digits: 3, aes: 3, chart: false },
    { id: "minv",  name: "Morpheus (inv.)",  full: "Morpheus · invariance score",  unit: "score",            digits: 3, aes: 3, chart: false },
  ],

  /* results[generator][benchmark] = one [score, GPU-seconds] pair per method,
   * in the order of `methods`. Morpheus cost is shared by both of its scores.
   * Speedups are the Best-of-16 cost divided by the method's cost; an optional
   * third value gives the speedup as printed in Table 1 where the ratio of the
   * rounded costs differs from it by one digit. */
  results: {
    wan: {
      piq:  [[30.03,185],[31.79,371],[33.06,742],[33.91,1483],[34.81,2966],[34.99,14787],[35.14,2840],[35.34,1292],[35.62,1043],[33.24,191],[36.63,1054],[36.09,1087],[37.12,1218],[37.07,1251]],
      vp1:  [[21.8,185],[27.6,371],[27.9,742],[28.8,1483],[30.8,2966],[31.0,14787],[27.0,2840],[27.9,1292],[27.3,1043],[25.0,191],[29.7,1005],[28.7,1038],[32.6,1210],[30.5,1243]],
      vp2:  [[60.0,185],[61.3,371],[61.7,742],[63.0,1483],[64.5,2966],[64.0,14787],[62.7,2840],[64.2,1292],[62.5,1043],[60.2,191],[64.3,1007],[62.8,1040],[65.2,1211],[62.2,1244]],
      mdyn: [[0.660,185],[0.720,371],[0.691,742],[0.672,1483],[0.631,2966],[0.660,14787],[0.604,2840],[0.679,1292],[0.716,1043],[0.685,191],[0.607,1058],[0.648,1091],[0.678,1288],[0.700,1320]],
      minv: [[0.665,185],[0.683,371],[0.717,742],[0.722,1483],[0.743,2966],[0.741,14787],[0.747,2840],[0.748,1292],[0.731,1043],[0.662,191],[0.737,1058],[0.748,1091],[0.742,1288],[0.748,1320]],
    },
    cosmos: {
      piq:  [[32.06,222],[33.58,444],[34.74,888],[35.41,1776],[35.60,3552],[35.80,17514],[35.11,3534],[37.14,1539],[36.47,1246],[32.29,231],[37.11,1260],[36.79,1293],[37.97,1473],[37.23,1506]],
      vp1:  [[17.7,222],[19.8,444],[21.2,888],[20.6,1776],[23.3,3552],[23.0,17514],[22.4,3534],[25.0,1539],[25.3,1246],[18.6,231],[23.8,1218],[21.8,1251],[26.5,1427],[24.4,1460]],
      vp2:  [[53.7,222],[55.2,444],[54.2,888],[56.7,1776],[57.3,3552],[57.9,17514],[58.8,3534],[56.8,1539],[57.3,1246],[52.8,231],[58.7,1224],[58.3,1257],[59.0,1449],[58.2,1482]],
      mdyn: [[0.585,222],[0.577,444],[0.517,888],[0.540,1776],[0.522,3552],[0.531,17514],[0.511,3534],[0.644,1539],[0.586,1246],[0.609,231],[0.553,1238],[0.563,1271,2.80],[0.525,1387],[0.547,1420]],
      minv: [[0.667,222],[0.733,444],[0.735,888],[0.768,1776],[0.769,3552],[0.763,17514],[0.695,3534],[0.760,1539],[0.768,1246],[0.695,231],[0.736,1238],[0.746,1271,2.80],[0.751,1387],[0.749,1420]],
    },
  },

  /* ------------------------------------------------------------ Table 2
   * Mean percentage change over six aesthetic evaluators, relative to the
   * single sample. Columns: Physics-IQ, VideoPhy-1, VideoPhy-2, Morpheus. */
  aesthetics: {
    methods: [
      { name: "Best-of-8",     group: "other" },
      { name: "Best-of-16",    group: "other" },
      { name: "WMReward",      group: "other" },
      { name: "GeoPhy++",      group: "other" },
      { name: "FK + Stitch",   group: "other" },
      { name: "Beam + Stitch", group: "other" },
      { name: "PhaseLock",     group: "other" },
      { name: "PALA₂₄*",       group: "pala-phys" },
      { name: "PALA₂₄",        group: "pala" },
    ],
    wan:    [[0.3,-1.2,-2.1,0.1],[0.4,1.4,0.8,-0.6],[0.6,1.3,0.4,-0.4],[0.6,1.3,-0.3,0.7],[0.7,1.0,-0.3,-0.2],[0.5,1.1,0.1,0.1],[-0.1,-2.8,-6.4,0.1],[1.0,4.8,0.8,0.1],[3.3,8.8,4.3,2.6]],
    cosmos: [[0.6,0.1,2.3,-0.1],[0.5,2.2,4.1,0.3],[0.5,1.8,3.6,0.0],[0.9,3.0,3.8,0.3],[1.5,2.7,4.0,0.4],[1.6,3.2,4.4,0.5],[-0.4,-1.7,-0.9,0.1],[1.9,5.7,6.7,0.8],[4.0,9.6,9.9,2.9]],
  },

  /* ------------------------------------------------------------ Fig. 5
   * Percentage physical-score loss per 1% mean aesthetic gain, relative to
   * PALA24*. [early (0–19), middle (15–34), late (30–49)] per benchmark. */
  guidanceWindow: {
    benchmarks: ["Physics-IQ", "VideoPhy-1", "VideoPhy-2", "Morpheus"],
    windows: ["Early · steps 0–19", "Middle · steps 15–34", "Late · steps 30–49 (PALA)"],
    wan:    [[2.26,2.35,0.06],[3.63,4.31,1.76],[1.19,1.60,1.42],[1.03,-0.97,-1.30]],
    cosmos: [[2.96,1.82,0.63],[4.20,5.63,2.18],[1.96,1.54,0.47],[0.27,-1.70,-1.92]],
  },

  /* ------------------------------------------------- Physics comparisons
   * Prompts and per-method observations are the authors' annotations from
   * the comparison videos. */
  physicsMethods: [
    { id: "base",      name: "Single sample" },
    { id: "bon16",     name: "Best-of-16" },
    { id: "wmreward",  name: "WMReward" },
    { id: "geophy",    name: "GeoPhy++" },
    { id: "fk",        name: "FKSteering + Stitch" },
    { id: "beam",      name: "Beam search + Stitch" },
    { id: "phaselock", name: "PhaseLock" },
  ],
  physicsScenes: [
    {
      id: "orange", title: "Cutting an orange",
      prompt: "A tangerine that has been cut in half is placed on a glass cutting board. A knife is slicing through the tangerine. Static shot with no camera movement.",
      watch: "Count the pieces between the halves.",
      pala: "Two halves stay separate", real: "Two separated halves",
      notes: { base: "Hand enters and turns fruit", bon16: "Extra pieces appear", wmreward: "Extra pieces appear", geophy: "Finger count and cut face change", fk: "Extra pieces appear", beam: "Extra pieces appear", phaselock: "Hand enters and turns fruit" },
    },
    {
      id: "teapot", title: "Rotating teapot",
      prompt: "A teapot is placed on a rotating display that rotates clockwise. Static shot with no camera movement.",
      watch: "Watch the red handle and the direction the spout turns.",
      pala: "Handle stays solid", real: "Reference rotation",
      notes: { base: "Handle becomes translucent", bon16: "Handle distorts", wmreward: "Handle distorts", geophy: "Handle becomes translucent", fk: "Wrong rotation direction", beam: "Wrong rotation direction", phaselock: "Spout and handle lose their positions" },
    },
    {
      id: "paper-water", title: "Paper in water",
      prompt: "A small piece of crumpled white paper is being lowered into a tall glass containing blue liquid with a green band showing the water level. The crumpled paper is released into the glass. Static shot with no camera movement.",
      watch: "Follow the waterline against the green band.",
      pala: "", real: "",
      notes: { base: "Horizontal bands appear", bon16: "Paper sinks", wmreward: "Paper sinks", geophy: "Paper sinks", fk: "Paper sinks and shrinks", beam: "Paper unfolds and sinks", phaselock: "Horizontal bands appear" },
    },
    {
      id: "covered-ball", title: "Covered ball",
      prompt: "A woven basket is hanging from a rope with a strong magnet attached to the bottom. An orange tennis ball is placed on a table beneath it. The basket is lowered and covers the ball and then the basket starts to lift again. Static shot with no camera movement.",
      watch: "",
      pala: "", real: "",
      notes: { base: "Swings and covers ball again", bon16: "Rises, then descends", wmreward: "Rises, then descends", geophy: "Rises, then descends", fk: "Cover flattens", beam: "Cover flattens", phaselock: "Swings and covers ball again" },
    },
    {
      id: "glass-ball", title: "Rolling ball",
      prompt: "A piece of clear glass resting on the edge of a light-colored wooden table against a plain white wall. A blue tennis ball rolls on the wooden table and towards the glass. Static shot with no camera movement.",
      watch: "Watch the table edge.",
      pala: "", real: "",
      notes: { base: "Repeated return to table", bon16: "Reappears on table", wmreward: "Reappears on table", geophy: "Rolls too slowly", fk: "Reappears on table", beam: "Rolls too fast", phaselock: "Repeated return to table" },
    },
    {
      id: "duck", title: "Falling duck",
      prompt: "A yellow rubber ducky is suspended above an open dark green fabric box on a wooden table. The duck is then released. Static shot with no camera movement.",
      watch: "",
      pala: "", real: "",
      notes: { base: "Box lid suddenly opens", bon16: "Falls slowly", wmreward: "Box lid suddenly opens", geophy: "Yellow outline at box opening", fk: "Falls slowly", beam: "Stuck at box opening", phaselock: "Box lid suddenly opens" },
    },
    {
      id: "smoke", title: "Burning paper",
      prompt: "A piece of folded paper is placed on a glass cutting board. The paper is being burnt and white smoke is emitting from it. Static shot with no camera movement.",
      watch: "",
      pala: "", real: "",
      notes: { base: "Sudden dense white smoke", bon16: "Sudden dense white smoke", wmreward: "Sudden dense white smoke", geophy: "Paper and smoke source shift", fk: "Smoke thickens, then thins", beam: "Sudden dense white smoke", phaselock: "Sudden dense white smoke" },
    },
  ],

  /* ----------------------------------------------- Aesthetic comparisons
   * `focus` is the centre of the detail zoom, as a fraction of the frame. */
  aestheticScenes: [
    { id: "bird",     title: "Bird on rocks",     focus: [0.731, 0.298], zoom: 3.0, hint: "Look at the green crown, the rust-coloured wing patch and the fine feather edges." },
    { id: "necklace", title: "Necklace",          focus: [0.527, 0.639], zoom: 3.0, hint: "Look at the blue centre stone and the metalwork." },
    { id: "yacht",    title: "Yacht at dusk",     focus: [0.510, 0.562], zoom: 3.2, hint: "Look at the warm cabin lights and their reflection on the water." },
    { id: "painting", title: "Framed painting",   focus: [0.480, 0.470], zoom: 3.0, hint: "" },
    { id: "pour",     title: "Pouring liquid", focus: [0.560, 0.470], zoom: 2.2, hint: "" },
  ],
  aestheticWindows: [
    { id: "early",  name: "Early",  steps: "steps 0–19" },
    { id: "middle", name: "Middle", steps: "steps 15–34" },
    { id: "late",   name: "Late",   steps: "steps 30–49 · PALA" },
  ],
};
