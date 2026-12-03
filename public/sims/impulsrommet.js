/**
 * Posisjon og impuls: én fri bølgepakke, tegnet både som Ψ(x, t) og som Φ(p, t).
 *
 * Øverst: |Ψ(x,t)|² fylt over aksen, Re Ψ som tynn linje rundt aksen (egen skala),
 * ⟨x⟩ som oransje trekant. Nederst: |Φ(p,t)|² fylt, ⟨p⟩ som oransje trekant,
 * merke ved p = 0. Begge tetthetene har fast skala, så arealet under hver er 1.
 *
 * Modell: fri partikkel, enheter med ħ = m = 1, Gauss-pakke med bredde Δx = σ
 * (standardavviket til |Ψ|²) og midlere impuls p₀, startet i x₀ = −2:
 *   Φ(p,t) = (2σ²/π)^(1/4) e^(−σ²(p−p₀)²) e^(−ipx₀) e^(−ip²t/2),   Δp = 1/(2σ),
 *   Ψ(x,t) = (2πσ²)^(−1/4) (1 + iτ)^(−1/2)
 *            · exp(−(x − x₀ − p₀t)²/(4σ²(1 + iτ)) + ip₀(x − x₀) − ip₀²t/2),  τ = t/(2σ²).
 * |Φ|² endrer seg aldri; pakken flytter seg med farten p₀ og blir bredere, fordi
 * delene med stor p løper foran. Tida går 1,2 enheter per sekund og stopper ved t = 25,
 * eller før, når pakken (⟨x⟩ ± 2 bredder) når kanten av tegningen.
 *
 * Kontrakt: default-eksportert init(api), api = { ctx, controls, getSize, onResize,
 * signal }. Fargene er sidens CSS-variabler, så figuren bytter tema.
 */
const X0 = -2;
const XMIN = -8;
const XMAX = 34;
const PMIN = -3;
const PMAX = 6;
const TMAX = 25;
const SPEED = 1.2;
const RHO_X = 0.85; // |Ψ|² som når toppen av øverste felt
const RHO_P = 2.1; // |Φ|² som når toppen av nederste felt

export const usesMath = true;

export default function init({ ctx, controls, getSize, onResize, signal, mathLabels, tex }) {
  let playing = false;
  let sigma = 1.5;
  let p0 = 2;
  let t = 0;

  // komplekse hjelpere
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  };
  const cexp = (a) => {
    const e = Math.exp(a[0]);
    return [e * Math.cos(a[1]), e * Math.sin(a[1])];
  };
  const csqrt = (a) => {
    const r = Math.hypot(a[0], a[1]);
    const re = Math.sqrt((r + a[0]) / 2);
    const im = Math.sign(a[1]) * Math.sqrt((r - a[0]) / 2);
    return [re, im];
  };
  function psi(x) {
    const tau = t / (2 * sigma * sigma);
    const one = [1, tau];
    const pre = cdiv([Math.pow(2 * Math.PI * sigma * sigma, -0.25), 0], csqrt(one));
    const d = x - X0 - p0 * t;
    const g = cdiv([-(d * d), 0], [4 * sigma * sigma, 4 * sigma * sigma * tau]);
    const ph = [g[0], g[1] + p0 * (x - X0) - 0.5 * p0 * p0 * t];
    return cmul(pre, cexp(ph));
  }
  const phi2 = (p) => Math.sqrt((2 * sigma * sigma) / Math.PI) * Math.exp(-2 * sigma * sigma * (p - p0) * (p - p0));

  // Stopp når tida er ute, eller før pakken (⟨x⟩ ± 2 bredder) når kanten av tegningen.
  const width = (tt) => sigma * Math.sqrt(1 + (tt / (2 * sigma * sigma)) ** 2);
  function tStop() {
    let tt = 0;
    while (tt < TMAX) {
      const c = X0 + p0 * tt;
      if (c + 2 * width(tt) > XMAX || c - 2 * width(tt) < XMIN) break;
      tt += 0.02;
    }
    return Math.max(tt, 0.5);
  }

  // ── kontroller ──────────────────────────────────────────────────────────────
  const nb = (v, d = 1) => v.toFixed(d).replace(".", ",");
  function slider(html, min, max, step, value, aria, onInput) {
    const label = document.createElement("label");
    const name = document.createElement("span");
    name.innerHTML = html;
    label.append(name, " ");
    const out = document.createElement("output");
    out.textContent = nb(value);
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.setAttribute("aria-label", aria);
    label.append(out, input);
    input.addEventListener(
      "input",
      () => {
        const v = Number(input.value);
        out.textContent = nb(v);
        onInput(v);
        t = 0;
        draw();
      },
      { signal },
    );
    return label;
  }
  function makeBtn(text, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.textContent = text;
    b.addEventListener("click", onClick, { signal });
    return b;
  }
  const wLabel = slider(`Bredde ${tex("\\Delta x")}`, 0.5, 2.5, 0.1, sigma, "Bredden Δx til pakken ved start", (v) => (sigma = v));
  const pLabel = slider(tex("\\langle p\\rangle"), 0, 3, 0.1, p0, "Den midlere impulsen ⟨p⟩", (v) => (p0 = v));
  const playBtn = makeBtn("Spill av", () => {
    if (!playing && t >= tStop()) t = 0;
    playing = !playing;
    playBtn.textContent = playing ? "Pause" : "Spill av";
    if (playing) start();
  });
  const resetBtn = makeBtn("Start på nytt", () => {
    t = 0;
    draw();
  });
  controls.append(wLabel, pLabel, playBtn, resetBtn);

  // ── animasjon ───────────────────────────────────────────────────────────────
  let raf = 0;
  let last = 0;
  function start() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (playing) {
      t += SPEED * dt;
      const tEnd = tStop();
      if (t >= tEnd) {
        t = tEnd;
        playing = false;
        playBtn.textContent = "Spill av";
      }
    }
    draw();
    if (playing) raf = requestAnimationFrame(frame);
  }
  signal.addEventListener("abort", () => cancelAnimationFrame(raf));

  // ── tegning ─────────────────────────────────────────────────────────────────
  const cssVar = (name, fallback) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

  function triangle(x, y, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x - 6, y + 1);
    ctx.lineTo(x + 6, y + 1);
    ctx.closePath();
    ctx.fill();
  }
  function filled(pts, y0, color) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], y0);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.lineTo(pts[pts.length - 1][0], y0);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.28;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }

  function draw() {
    const { w, h } = getSize();
    if (w < 80 || h < 80) return;
    ctx.clearRect(0, 0, w, h);
    mathLabels.clear();
    const math = (x, y, s, color, anchor = "middle", size = 13) => mathLabels.add(x, y, s, { color, anchor, size, halo: true });
    const accent = cssVar("--accent", "#9b2d6f");
    const orange = cssVar("--orange", "#c2410c");
    const muted = cssVar("--muted", "#6b7280");
    const strong = cssVar("--border-strong", "#b0b7c1");
    const mono = cssVar("--font-mono", "ui-monospace, monospace");

    const pad = 12;
    const split = Math.round(h * 0.56);
    // øverste felt: posisjon
    const xT = 22;
    const xB = split - 58; // aksen for |Ψ|² og Re Ψ
    const amp = 30; // største utslag av Re Ψ i piksler
    const pxX = (x) => pad + ((x - XMIN) / (XMAX - XMIN)) * (w - 2 * pad);
    // nederste felt: impuls
    const pT = split + 22;
    const pB = h - 30;
    const pxP = (p) => pad + ((p - PMIN) / (PMAX - PMIN)) * (w - 2 * pad);

    ctx.font = `12px ${mono}`;
    ctx.textBaseline = "middle";

    // ── posisjon ──
    const n = Math.max(200, Math.round(w * 1.5));
    const pts = [];
    const wave = [];
    const amp0 = Math.pow(2 * Math.PI * sigma * sigma, -0.25); // |Ψ| i toppen ved t = 0
    for (let i = 0; i <= n; i++) {
      const x = XMIN + ((XMAX - XMIN) * i) / n;
      const v = psi(x);
      const r = v[0] * v[0] + v[1] * v[1];
      pts.push([pxX(x), xB - (Math.min(r, RHO_X) / RHO_X) * (xB - xT)]);
      wave.push([pxX(x), xB - (v[0] / amp0) * amp]);
    }
    ctx.strokeStyle = strong;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, xB);
    ctx.lineTo(w - pad, xB);
    ctx.stroke();
    filled(pts, xB, accent);
    ctx.strokeStyle = muted;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    wave.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    const mx = pxX(X0 + p0 * t); // ⟨x⟩ = x₀ + ⟨p⟩t/m, eksakt
    triangle(mx, xB + 40, orange);
    math(mx, xB + 52, "\\langle x\\rangle", orange);
    const rho = "|\\Psi(x,t)|^2";
    math(pad, 11, rho, accent, "start");
    math(pad + mathLabels.width(rho, 13) + 16, 11, "\\operatorname{Re}\\Psi", muted, "start");
    math(w - pad, xB + 12, "x", muted, "end");

    // skillelinje
    ctx.strokeStyle = cssVar("--border", "#d0d5dc");
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, split);
    ctx.lineTo(w, split);
    ctx.stroke();

    // ── impuls ──
    const qts = [];
    for (let i = 0; i <= n; i++) {
      const p = PMIN + ((PMAX - PMIN) * i) / n;
      qts.push([pxP(p), pB - (Math.min(phi2(p), RHO_P) / RHO_P) * (pB - pT)]);
    }
    ctx.strokeStyle = strong;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, pB);
    ctx.lineTo(w - pad, pB);
    ctx.stroke();
    filled(qts, pB, accent);
    // merke ved p = 0
    ctx.strokeStyle = muted;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pxP(0), pB);
    ctx.lineTo(pxP(0), pB + 5);
    ctx.stroke();
    const mp = pxP(p0);
    if (Math.abs(mp - pxP(0)) > 22) math(pxP(0), pB + 14, "0", muted);
    triangle(mp, pB, orange);
    math(mp, pB + 14, "\\langle p\\rangle", orange);
    math(pad, split + 13, "|\\Phi(p,t)|^2", accent, "start");
    math(w - pad, pB + 14, "p", muted, "end");
  }

  onResize(draw);
  draw();
}
