// Ears storefront behaviour: synced A/B player, lens players, CTA config.

// The checkout and license server; scripts/set-urls.ps1 in the core repo fills in the address.
const LICENSE_SERVER = "https://ears-mcp.pages.dev";
const SALES_OPEN = true;
// Where this visit came from: ?from=name on a link we handed out, else the site that linked here. It is only counted and
// passed to the checkout, never stored in the browser.
const FROM = (() => {
  const q = new URLSearchParams(location.search);
  const tag = q.get("from") || q.get("utm_source");
  if (tag) return tag.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  try {
    const u = new URL(document.referrer);
    return u.host === location.host ? "" : `site-${u.hostname.replace(/^www\./, "").replace(/[^a-z0-9]+/g, "-")}`.slice(0, 40);
  } catch { return ""; }
})();
const count = (e) => {
  if (location.protocol !== "https:" || navigator.globalPrivacyControl || !navigator.sendBeacon) return;
  navigator.sendBeacon(`${LICENSE_SERVER}/hit`, new URLSearchParams({ e, from: FROM }));
};
count("visit");
document.querySelectorAll("[data-from]").forEach((i) => { i.value = FROM; });

const CHECKOUT_URL = SALES_OPEN && LICENSE_SERVER ? `${LICENSE_SERVER}/checkout${FROM ? `?from=${FROM}` : ""}` : null;
const CHECKOUT_LABEL = "Get early access";
const TRIAL_OPEN = false; // switch on together with TRIAL_OPEN on the license server
const MAC_SOON = false; // true adds a "Mac download is coming shortly" note

if (CHECKOUT_URL) {
  const line = document.querySelector("[data-price-line]");
  if (line) line.textContent = "$19 once for early access. Includes the full release and every update, on up to 3 computers. Your key and download appear right after checkout.";
  const fine = document.querySelector("#buy .fineprint");
  if (fine) fine.textContent = "Secure checkout by Stripe. Refunds within 14 days.";
  document.querySelectorAll("[data-cta]").forEach((a) => {
    a.href = CHECKOUT_URL;
    a.textContent = CHECKOUT_LABEL;
    a.removeAttribute("target");
  });
  if (MAC_SOON) {
    const note = "Windows is ready now. The Mac download is coming shortly.";
    if (fine) fine.textContent = `${note} ${fine.textContent}`;
    const hero = document.querySelector("main [data-cta], .hero [data-cta]");
    if (hero && !hero.closest("#buy")) {
      const p = document.createElement("p");
      p.className = "fineprint";
      p.textContent = note;
      hero.parentElement.after(p);
    }
  }
}

if (TRIAL_OPEN && LICENSE_SERVER) document.querySelectorAll("[data-trial]").forEach((a) => { a.href = `${LICENSE_SERVER}/trial`; a.hidden = false; });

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
    if (!root.dataset.started) count("demo");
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

// Keep one real, selectable label. Decorative glyphs never enter the accessible name.
document.querySelectorAll(".hero h1 > span, .lens h3, .hero [data-cta]").forEach((heading) => {
  const word = document.createElement("span");
  word.className = "flap";
  const label = document.createElement("span");
  label.className = "flap-label";
  label.textContent = heading.textContent;
  const strip = document.createElement("span");
  strip.className = "flap-strip";
  strip.setAttribute("aria-hidden", "true");

  const letters = Array.from(label.textContent);
  const step = Math.min(38, 190 / (letters.length - 1));
  letters.forEach((letter, index) => {
    const cell = document.createElement("span");
    cell.className = "flap-cell";
    cell.style.setProperty("--delay", Math.round(index * step) + "ms");
    for (const classes of ["flap-bottom", "flap-top flap-alt", "flap-top flap-moving", "flap-bottom flap-moving flap-alt"]) {
      const face = document.createElement("span");
      face.className = classes;
      face.dataset.letter = letter;
      cell.append(face);
    }
    strip.append(cell);
  });
  word.append(label, strip);
  heading.replaceChildren(word);
});
