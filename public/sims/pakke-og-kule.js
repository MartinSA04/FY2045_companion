/**
 * Bølgepakke og kule: en bølgepakke og en klassisk kule slippes i ro fra samme sted
 * i samme brønn. Pakken følger Schrödingerlikningen, kula Newtons andre lov.
 *
 * Tegningen: brønnen V(x) som kurve, |Ψ(x,t)|² fylt på gulvet, ⟨x⟩ som oransje
 * trekant på gulvet og kula som en ring på brønnkurven (som en kule i en skål), med
 * en svak loddlinje ned til gulvet. Under gulvet to piler fra ⟨x⟩: kraften pakken får
 * i snitt, ⟨F⟩ = −⟨V′(x)⟩ (hel), og kraften en kule ville fått på stedet ⟨x⟩,
 * F(⟨x⟩) (stiplet). I den harmoniske brønnen er kraften lineær, og pilene er like
 * lange; i x⁴-brønnen er ⟨F⟩ = F(⟨x⟩) − (1/6)⟨x⟩(Δx)² for en symmetrisk pakke,
 * sterkere mot midten enn F(⟨x⟩).
 *
 * Modell: enheter med ħ = m = 1. V = x²/2 (ω = 1) og V = x⁴/72, valgt så begge har
 * V(±6) = 18. Start i x = −6 med impuls 0, Gauss-pakke med bredde Δx (|Ψ|² har
 * standardavvik Δx). Pakken: split-operator med FFT, 512 punkter på [−16, 16).
 * Kula: hastighets-Verlet. Tida går 2,1 enheter per sekund, så en svingning i den
 * harmoniske brønnen (2π) tar tre sekunder.
 *
 * Kontrakt: default-eksportert init(api), api = { ctx, controls, getSize, onResize,
 * signal }. Fargene er sidens CSS-variabler, så figuren bytter tema.
 */
const N = 512;
const LBOX = 32;
const DX = LBOX / N;
const X0 = -6;
const DT = 0.005;
const SPEED = 2.1; // tidsenheter per sekund
const TMAX = 42; // åtte svingninger i x⁴-brønnen, før pakken samler seg igjen
const XVIEW = 7.4; // tegner x ∈ [−XVIEW, XVIEW]
const VTOP = 26; // V som når toppen av tegneflaten

const POT = {
  harm: { V: (x) => 0.5 * x * x, F: (x) => -x },
  kvart: { V: (x) => (x * x * x * x) / 72, F: (x) => (-1 / 18) * x * x * x },
};

export const usesMath = true;

export default function init({ ctx, controls, getSize, onResize, signal, mathLabels, tex }) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduced;
  let pot = "harm";
  let sigma = 0.6;

  // ── gitter og fasefaktorer ──────────────────────────────────────────────────
  const xs = new Float64Array(N);
  const kinRe = new Float64Array(N);
  const kinIm = new Float64Array(N);
  for (let j = 0; j < N; j++) {
    xs[j] = -LBOX / 2 + j * DX;
    const k = ((2 * Math.PI) / LBOX) * (j < N / 2 ? j : j - N);
    const ph = -0.5 * k * k * DT; // e^{−ik²Δt/2}
    kinRe[j] = Math.cos(ph);
    kinIm[j] = Math.sin(ph);
  }
  const potRe = new Float64Array(N);
  const potIm = new Float64Array(N);
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  let xc = X0;
  let pc = 0;
  let acc = 0; // tid som venter på å bli regnet
  let t = 0;

  function reset() {
    const V = POT[pot].V;
    for (let j = 0; j < N; j++) {
      const ph = -0.5 * V(xs[j]) * DT;
      potRe[j] = Math.cos(ph);
      potIm[j] = Math.sin(ph);
    }
    const norm = Math.pow(2 * Math.PI * sigma * sigma, -0.25);
    for (let j = 0; j < N; j++) {
      const d = xs[j] - X0;
      re[j] = norm * Math.exp(-(d * d) / (4 * sigma * sigma));
      im[j] = 0;
    }
    xc = X0;
    pc = 0;
    acc = 0;
    t = 0;
  }

  function fft(inv) {
    for (let i = 1, j = 0; i < N; i++) {
      let bit = N >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = re[i];
        re[i] = re[j];
        re[j] = t;
        t = im[i];
        im[i] = im[j];
        im[j] = t;
      }
    }
    for (let len = 2; len <= N; len <<= 1) {
      const ang = ((2 * Math.PI) / len) * (inv ? 1 : -1);
      const wr = Math.cos(ang);
      const wi = Math.sin(ang);
      const half = len >> 1;
      for (let i = 0; i < N; i += len) {
        let cr = 1;
        let ci = 0;
        for (let j = 0; j < half; j++) {
          const a = i + j;
          const b = a + half;
          const vr = re[b] * cr - im[b] * ci;
          const vi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - vr;
          im[b] = im[a] - vi;
          re[a] += vr;
          im[a] += vi;
          const ncr = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = ncr;
        }
      }
    }
    if (inv) {
      for (let i = 0; i < N; i++) {
        re[i] /= N;
        im[i] /= N;
      }
    }
  }
  function mul(fRe, fIm) {
    for (let j = 0; j < N; j++) {
      const a = re[j];
      const b = im[j];
      re[j] = a * fRe[j] - b * fIm[j];
      im[j] = a * fIm[j] + b * fRe[j];
    }
  }
  function step() {
    mul(potRe, potIm);
    fft(false);
    mul(kinRe, kinIm);
    fft(true);
    mul(potRe, potIm);
    const F = POT[pot].F;
    const a0 = F(xc);
    xc += pc * DT + 0.5 * a0 * DT * DT;
    pc += 0.5 * (a0 + F(xc)) * DT;
  }
  // ⟨x⟩, ⟨F⟩ og F(⟨x⟩) for pakken nå
  function moments() {
    const F = POT[pot].F;
    let n = 0;
    let sx = 0;
    let sf = 0;
    for (let j = 0; j < N; j++) {
      const d = (re[j] * re[j] + im[j] * im[j]) * DX;
      n += d;
      sx += xs[j] * d;
      sf += F(xs[j]) * d;
    }
    const mx = sx / n;
    return { mx, fMean: sf / n, fAt: F(mx) };
  }

  // ── kontroller ──────────────────────────────────────────────────────────────
  const nb = (v, d = 1) => v.toFixed(d).replace(".", ",");
  function makeBtn(text, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = text;
    b.addEventListener("click", onClick, { signal });
    return b;
  }
  const harmBtn = makeBtn("Harmonisk", () => setPot("harm"));
  const kvartBtn = makeBtn(tex("x^4"), () => setPot("kvart"));
  harmBtn.setAttribute("aria-label", "Harmonisk brønn, V proporsjonal med x i andre");
  kvartBtn.setAttribute("aria-label", "Brønn med V proporsjonal med x i fjerde");
  function setPot(p) {
    pot = p;
    harmBtn.setAttribute("aria-pressed", String(p === "harm"));
    kvartBtn.setAttribute("aria-pressed", String(p === "kvart"));
    reset();
    draw();
  }
  harmBtn.setAttribute("aria-pressed", "true");
  kvartBtn.setAttribute("aria-pressed", "false");

  const sLabel = document.createElement("label");
  const sName = document.createElement("span");
  sName.innerHTML = `Bredde ${tex("\\Delta x")}`;
  sLabel.append(sName, " ");
  const sOut = document.createElement("output");
  sOut.textContent = nb(sigma);
  const sInput = document.createElement("input");
  sInput.type = "range";
  sInput.min = "0.3";
  sInput.max = "1.2";
  sInput.step = "0.1";
  sInput.value = String(sigma);
  sInput.setAttribute("aria-label", "Bredden Δx til pakken ved start");
  sLabel.append(sOut, sInput);
  sInput.addEventListener(
    "input",
    () => {
      sigma = Number(sInput.value);
      sOut.textContent = nb(sigma);
      reset();
      draw();
    },
    { signal },
  );

  const playBtn = makeBtn(playing ? "Pause" : "Spill av", () => {
    if (!playing && t >= TMAX) reset();
    playing = !playing;
    playBtn.textContent = playing ? "Pause" : "Spill av";
    if (playing) start();
  });
  const resetBtn = makeBtn("Start på nytt", () => {
    reset();
    draw();
  });
  controls.append(harmBtn, kvartBtn, sLabel, playBtn, resetBtn);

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
      acc += SPEED * dt;
      let n = 0;
      while (acc >= DT && n < 80 && t < TMAX) {
        step();
        acc -= DT;
        t += DT;
        n++;
      }
      if (t >= TMAX) {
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

  function arrow(x0, x1, y, color, dashed) {
    const dir = Math.sign(x1 - x0) || 1;
    const len = Math.abs(x1 - x0);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    if (len < 3) {
      ctx.beginPath();
      ctx.arc(x0, y, 2.5, 0, 2 * Math.PI);
      ctx.fill();
      return;
    }
    const head = Math.min(9, len);
    ctx.setLineDash(dashed ? [5, 4] : []);
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1 - dir * head, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x1 - dir * head, y - 5);
    ctx.lineTo(x1 - dir * head, y + 5);
    ctx.closePath();
    if (dashed) {
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else ctx.fill();
  }

  function draw() {
    const { w, h } = getSize();
    if (w < 80 || h < 80) return;
    ctx.clearRect(0, 0, w, h);
    mathLabels.clear();
    const math = (x, y, s, color, anchor = "middle", size = 13) => mathLabels.add(x, y, s, { color, anchor, size, halo: true });
    const accent = cssVar("--accent", "#9b2d6f");
    const orange = cssVar("--orange", "#c2410c");
    const fg = cssVar("--fg", "#111");
    const muted = cssVar("--muted", "#6b7280");
    const strong = cssVar("--border-strong", "#b0b7c1");
    const mono = cssVar("--font-mono", "ui-monospace, monospace");
    const bg = cssVar("--canvas-bg", cssVar("--bg-elevated", "#ffffff"));

    const pad = 12;
    const yT = 14;
    const yF = h - 78; // gulvet
    const px = (x) => pad + ((x + XVIEW) / (2 * XVIEW)) * (w - 2 * pad);
    const py = (v) => yF - (v / VTOP) * (yF - yT);
    const V = POT[pot].V;

    // brønnen
    ctx.strokeStyle = strong;
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 200; i++) {
      const x = -XVIEW + (2 * XVIEW * i) / 200;
      const v = V(x);
      if (v > VTOP) {
        started = false;
        continue;
      }
      const y = py(v);
      if (!started) {
        ctx.moveTo(px(x), y);
        started = true;
      } else ctx.lineTo(px(x), y);
    }
    ctx.stroke();
    ctx.font = `12px ${mono}`;
    ctx.fillStyle = muted;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    // merkelapp på brønnkurven til høyre
    // merkelapp på venstre gren, nær toppen, der kula aldri snur
    const xl = pot === "harm" ? -6.9 : -6.4;
    math(px(xl) + 10, py(V(xl)), "V(x)", muted, "start");

    // gulvet
    ctx.strokeStyle = strong;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, yF);
    ctx.lineTo(w - pad, yF);
    ctx.stroke();

    // |Ψ|²
    const RHO_TOP = 1.45; // |Ψ|² som når toppen
    const ry = (r) => yF - (Math.min(r, RHO_TOP) / RHO_TOP) * (yF - yT) * 0.8;
    ctx.beginPath();
    ctx.moveTo(px(-XVIEW), yF);
    for (let j = 0; j < N; j++) {
      const x = xs[j];
      if (x < -XVIEW || x > XVIEW) continue;
      ctx.lineTo(px(x), ry(re[j] * re[j] + im[j] * im[j]));
    }
    ctx.lineTo(px(XVIEW), yF);
    ctx.closePath();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.28;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    started = false;
    for (let j = 0; j < N; j++) {
      const x = xs[j];
      if (x < -XVIEW || x > XVIEW) continue;
      const y = ry(re[j] * re[j] + im[j] * im[j]);
      if (!started) {
        ctx.moveTo(px(x), y);
        started = true;
      } else ctx.lineTo(px(x), y);
    }
    ctx.stroke();

    // kula: ring på brønnkurven, loddlinje ned til gulvet
    const bx = px(xc);
    const by = py(V(xc)) - 8;
    ctx.strokeStyle = muted;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(bx, by + 8);
    ctx.lineTo(bx, yF);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, 2 * Math.PI);
    ctx.stroke();
    // over ringen, holdt innenfor lerretet
    ctx.textAlign = "center";
    const kw = ctx.measureText("kule").width;
    const kx = Math.min(w - 2 - kw / 2, Math.max(2 + kw / 2, bx));
    ctx.strokeStyle = bg;
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.strokeText("kule", kx, by - 16);
    ctx.fillStyle = fg;
    ctx.fillText("kule", kx, by - 16);

    // ⟨x⟩
    const m = moments();
    const mx = px(m.mx);
    ctx.fillStyle = orange;
    ctx.beginPath();
    ctx.moveTo(mx, yF - 9);
    ctx.lineTo(mx - 6, yF + 1);
    ctx.lineTo(mx + 6, yF + 1);
    ctx.closePath();
    ctx.fill();
    math(mx, yF + 14, "\\langle x\\rangle", orange);

    // kreftene fra ⟨x⟩
    const fScale = (0.42 * (w - 2 * pad)) / 14; // piksler per kraftenhet
    const ya = yF + 36;
    const yb = yF + 58;
    arrow(mx, mx + m.fMean * fScale, ya, orange, false);
    arrow(mx, mx + m.fAt * fScale, yb, orange, true);
    const lab = (src, f, y) => {
      const xe = mx + f * fScale;
      const right = f >= 0;
      let anchor = right ? "start" : "end";
      let tx = right ? xe + 6 : xe - 6;
      // hold merkelappen innenfor lerretet
      const tw = mathLabels.width(src, 13);
      if (right && tx + tw > w - 2) {
        anchor = "end";
        tx = Math.min(mx - 6, w - 2);
      } else if (!right && tx - tw < 2) {
        anchor = "start";
        tx = Math.max(mx + 6, 2);
      }
      math(tx, y, src, orange, anchor);
    };
    lab("\\langle F\\rangle", m.fMean, ya);
    lab("F(\\langle x\\rangle)", m.fAt, yb);
  }

  reset();
  onResize(draw);
  draw();
  if (playing) start();
}
