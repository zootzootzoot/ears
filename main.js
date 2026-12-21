// Ears storefront behaviour: synced A/B player, lens players, CTA config.

// Flip to true once the license server is deployed (see server/license-worker/SETUP.md in the core repo).
const SALES_OPEN = false;
const CHECKOUT_URL = SALES_OPEN ? "/checkout" : null; // same server as the site
const CHECKOUT_LABEL = "Buy Ears · $19";

if (CHECKOUT_URL) {
  const line = document.querySelector("[data-price-line]");
  if (line) line.textContent = "$19 once. Lifetime license, free updates, up to 3 computers. Your key and download appear right after checkout.";
  const fine = document.querySelector("#buy .fineprint");
  if (fine) fine.textContent = "Secure checkout by Stripe. Refunds within 14 days.";
  document.querySelectorAll("[data-cta]").forEach((a) => {
    a.href = CHECKOUT_URL;
    a.textContent = CHECKOUT_LABEL;
    a.removeAttribute("target");
  });
}

// ---------- Hero song: three passes of one song, in sync. Picking a pass switches what you hear and see, mid-play.
(() => {
  const root = document.querySelector("[data-song]");
  if (!root) return;
  const DUR = (16 * 4 * 60) / 104; // 16 bars at 104 BPM
  const playBtn = root.querySelector("[data-play]");
  const passes = [...root.querySelectorAll("[data-pass]")];
  const head = root.querySelector("[data-head]");
  const lanes = head.parentElement;
  const timeEl = root.querySelector("[data-time]");
  const nowEl = root.querySelector("[data-now]");
  let ctx = null, pass = "3", playing = false, offset = 0, startedAt = 0, raf = 0, demo = [];
  const tracks = {}; // pass -> { gain, ready, buffer, node }

  const position = () => (playing ? offset + Math.max(0, ctx.currentTime - startedAt) : offset);

  function track(k) {
    if (tracks[k]) return tracks[k];
    const t = (tracks[k] = { gain: ctx.createGain(), node: null, buffer: null });
    t.gain.gain.value = k === pass ? 1 : 0;
    t.gain.connect(ctx.destination);
    t.ready = fetch(`assets/demo/song-${k}.mp3`)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((d) => new Promise((ok, err) => ctx.decodeAudioData(d, ok, err)))
      .then((b) => { t.buffer = b; if (playing) attach(t); });
    t.ready.catch(() => { delete tracks[k]; });
    return t;
  }

  function attach(t) {
    if (t.node || !t.buffer) return;
    const at = Math.max(startedAt, ctx.currentTime + 0.02);
    t.node = ctx.createBufferSource();
    t.node.buffer = t.buffer;
    t.node.connect(t.gain);
    t.node.start(at, Math.min(DUR, offset + at - startedAt));
  }

  function detach() {
    for (const t of Object.values(tracks)) if (t.node) { try { t.node.stop(); } catch (_) {} t.node.disconnect(); t.node = null; }
  }

  function draw() {
    const t = Math.min(DUR, position());
    head.style.transform = `translateX(${(t / DUR) * lanes.clientWidth}px)`;
    timeEl.textContent = `0:${String(Math.floor(t)).padStart(2, "0")}`;
  }

  function tick() {
    if (!playing) return;
    if (position() >= DUR) { pause(); offset = 0; draw(); return; }
    draw();
    raf = requestAnimationFrame(tick);
  }

  function pause() {
    if (!playing) return;
    offset = position();
    playing = false;
    detach();
    cancelAnimationFrame(raf);
    playBtn.dataset.state = "";
    playBtn.setAttribute("aria-label", "Play the song");
  }

  async function play(from) {
    endDemo();
    document.querySelectorAll("[data-ab] [data-play][data-state='playing'], [data-lenses] [data-playing]").forEach((p) => p.click());
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    if (playing) pause();
    offset = from;
    playBtn.dataset.state = "loading";
    try { let k; do { k = pass; await track(k).ready; } while (k !== pass); } catch (_) { playBtn.dataset.state = ""; return; }
    if (playing) return;
    root.dataset.started = "";
    playing = true;
    startedAt = ctx.currentTime + 0.03;
    ["1", "2", "3"].forEach((k) => attach(track(k)));
    playBtn.dataset.state = "playing";
    playBtn.setAttribute("aria-label", "Pause");
    tick();
  }

  function show(k) {
    root.dataset.v = k;
    passes.forEach((b) => {
      const on = b.dataset.pass === k;
      b.setAttribute("aria-pressed", String(on));
      if (on) nowEl.textContent = b.dataset.name;
    });
  }

  function choose(k) {
    pass = k;
    show(k);
    if (!ctx) return;
    for (const [n, t] of Object.entries(tracks)) {
      const g = t.gain.gain;
      g.cancelScheduledValues(ctx.currentTime);
      g.setValueAtTime(g.value, ctx.currentTime);
      g.linearRampToValueAtTime(n === k ? 1 : 0, ctx.currentTime + 0.02);
    }
  }

  playBtn.addEventListener("click", () => {
    if (playBtn.dataset.state === "loading") return;
    if (playing) pause(); else play(offset);
  });
  passes.forEach((b) => b.addEventListener("click", () => { endDemo(); choose(b.dataset.pass); if (!playing && playBtn.dataset.state !== "loading") play(offset); }));
  root.querySelector("[data-seek]").addEventListener("click", (e) => {
    const r = lanes.getBoundingClientRect();
    const f = (e.clientX - r.left) / r.width;
    if (f >= 0 && f < 1 && playBtn.dataset.state !== "loading") play(f * DUR);
  });
  // Any other player on the page stops the song.
  document.querySelectorAll("[data-ab] [data-play], [data-ab] [data-seek], [data-lenses] [data-src]").forEach((p) => p.addEventListener("click", pause));
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  window.addEventListener("resize", draw);

  // First time it scrolls into view, the song fills in pass by pass (silent). Any interaction ends that early.
  function endDemo() { if (demo.length) { demo.forEach(clearTimeout); demo = []; show(pass); } }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      if (playing || playBtn.dataset.state) return;
      root.dataset.v = "0";
      demo = [["1", 350], ["2", 2100], ["3", 3900]].map(([k, ms]) => setTimeout(() => { show(k); if (k === "3") demo = []; }, ms));
    }, { threshold: 0.35 });
    io.observe(root);
  }
})();

// ---------- A/B player: both versions run in lockstep; switching flips a gain, like a monitor controller.
(() => {
  const root = document.querySelector("[data-ab]");
  if (!root) return;
  const SRC = { a: "assets/demo/compare.mp3", b: "assets/demo/compare-1.mp3" };
  const PLOT_L = 64 / 1200, PLOT_W = 1120 / 1200; // spectrogram plot area inside the card
  const DUR = 16; // bars 1-8 at 120 BPM

  const playBtn = root.querySelector("[data-play]");
  const sideBtns = root.querySelectorAll("[data-side]");
  const imgs = { a: root.querySelector('[data-img="a"]'), b: root.querySelector('[data-img="b"]') };
  const texts = { a: root.querySelector('[data-text="a"]'), b: root.querySelector('[data-text="b"]') };
  const head = root.querySelector("[data-head]");
  const card = root.querySelector("[data-seek]");
  const timeEl = root.querySelector("[data-time]");

  let ctx, buffers, gains, sources = null, side = "a", offset = 0, startedAt = 0, raf = 0, loading = null;

  const fmt = (t) => `0:${String(Math.floor(t)).padStart(2, "0")}`;

  function load() {
    if (loading) return loading;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    playBtn.dataset.state = "loading";
    loading = Promise.all(
      ["a", "b"].map((k) => fetch(SRC[k]).then((r) => r.arrayBuffer()).then((d) => new Promise((ok, err) => ctx.decodeAudioData(d, ok, err))))
    ).then(([a, b]) => {
      buffers = { a, b };
      gains = { a: ctx.createGain(), b: ctx.createGain() };
      gains.a.connect(ctx.destination);
      gains.b.connect(ctx.destination);
      setGains(0);
    });
    return loading;
  }

  function setGains(ramp) {
    const t = ctx.currentTime;
    for (const k of ["a", "b"]) {
      const g = gains[k].gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(k === side ? 1 : 0, t + ramp);
    }
  }

  const position = () => (sources ? (offset + ctx.currentTime - startedAt) % DUR : offset);

  function start(at) {
    stopSources();
    const len = Math.min(buffers.a.duration, buffers.b.duration, DUR);
    sources = {};
    const when = ctx.currentTime + 0.03;
    for (const k of ["a", "b"]) {
      const s = ctx.createBufferSource();
      s.buffer = buffers[k];
      s.loop = true;
      s.loopEnd = len;
      s.connect(gains[k]);
      s.start(when, at);
      sources[k] = s;
    }
    offset = at;
    startedAt = when;
    playBtn.dataset.state = "playing";
    playBtn.setAttribute("aria-label", "Pause");
    root.dataset.started = "";
    tick();
  }

  function stopSources() {
    if (!sources) return;
    for (const k of ["a", "b"]) { try { sources[k].stop(); } catch (_) {} sources[k].disconnect(); }
    sources = null;
  }

  function pause() {
    offset = position();
    stopSources();
    cancelAnimationFrame(raf);
    playBtn.dataset.state = "";
    playBtn.setAttribute("aria-label", "Play");
  }

  function draw(t) {
    const w = card.clientWidth;
    head.style.transform = `translateX(${(PLOT_L + (Math.max(0, t) / DUR) * PLOT_W) * w}px)`;
    head.style.left = "0";
    timeEl.textContent = fmt(Math.max(0, t));
  }

  function tick() {
    draw(position());
    raf = requestAnimationFrame(tick);
  }

  playBtn.addEventListener("click", async () => {
    if (playBtn.dataset.state === "loading") return;
    await load();
    if (ctx.state === "suspended") await ctx.resume();
    if (sources) pause();
    else start(offset);
  });

  function choose(k) {
    side = k;
    sideBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.side === k)));
    for (const s of ["a", "b"]) { imgs[s].hidden = s !== k; if (texts[s]) texts[s].hidden = s !== k; }
    if (gains) setGains(0.015);
  }
  sideBtns.forEach((b) => b.addEventListener("click", () => choose(b.dataset.side)));

  card.addEventListener("click", async (e) => {
    const r = card.getBoundingClientRect();
    const frac = ((e.clientX - r.left) / r.width - PLOT_L) / PLOT_W;
    if (frac < 0 || frac > 1) return;
    const t = frac * DUR;
    await load();
    if (ctx.state === "suspended") await ctx.resume();
    root.dataset.started = "";
    if (sources) start(t);
    else { offset = t; draw(t); start(t); }
  });

  window.addEventListener("resize", () => draw(position()));
  document.addEventListener("visibilitychange", () => { if (document.hidden && sources) pause(); });
})();

// ---------- Lens players: one clip at a time.
(() => {
  const btns = document.querySelectorAll("[data-lenses] [data-src]");
  if (!btns.length) return;
  const audio = new Audio();
  audio.preload = "none";
  let current = null;
  const reset = () => { if (current) { current.removeAttribute("data-playing"); current.setAttribute("aria-pressed", "false"); } current = null; };
  audio.addEventListener("ended", reset);
  btns.forEach((b) => {
    b.setAttribute("aria-pressed", "false");
    const lens = b.closest(".lens").querySelector("h3").textContent;
    b.setAttribute("aria-label", `Play ${b.textContent.trim().toLowerCase()} mix through the ${lens} lens`);
    b.addEventListener("click", () => {
      if (current === b) { audio.pause(); reset(); return; }
      reset();
      document.querySelectorAll("[data-ab] [data-play][data-state='playing']").forEach((p) => p.click());
      audio.src = b.dataset.src;
      audio.currentTime = 0;
      audio.play().catch(() => {});
      current = b;
      b.setAttribute("data-playing", "");
      b.setAttribute("aria-pressed", "true");
    });
  });
  // Starting the A/B player stops any lens clip.
  const ab = document.querySelector("[data-ab] [data-play]");
  if (ab) ab.addEventListener("click", () => { if (current) { audio.pause(); reset(); } });
})();
