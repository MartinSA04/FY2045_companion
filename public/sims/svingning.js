/**
 * Oscillatoren i tid, for FY2045, modulen «Harmonisk oscillator».
 *
 * Den harmoniske brønnen V = ½x² (enheter med ħ = m = ω = 1, så x er i √(ħ/mω) og
 * energien i ħω). Trinnene er nivåene n + ½. Sannsynligheten |c_n|² for hvert nivå er
 * en strek i en søyle til høyre, på høyden til trinnet (lengde ∝ |c_n|², hele søylen
 * er 1). |Ψ(x, t)|² er fylt
 * på gulvet, med sin egen høyde, og ⟨x⟩ er den oransje trekanten under gulvet.
 *
 * Tilstander:
 *   «Ett nivå»     c_n = δ_{n,N}, N = 0 … 6 med glidebryteren.
 *   «3|0⟩ + 4|1⟩»  c₀ = 3/5, c₁ = 4/5 (eksempelet i forelesningsnotatene).
 *   «Koherent»     c_n = e^{−α²/2} αⁿ/√n!, α = x₀/√2 reell, så pakken starter i ro i x₀.
 *   «Smal pakke»   en Gauss-pakke i ro i x₀ med halve bredden til grunntilstanden
 *                  (|Ψ|² har standardavvik 1/(2√2)); c_n ved numerisk projeksjon.
 * Ψ(x, t) = Σ c_n ψ_n(x) e^{−i(n+½)t}, med 60 nivåer. ⟨x⟩ fra stigeoperatorene:
 *   ⟨x⟩ = √2 Σ √(n+1) Re(c_n* c_{n+1} e^{−it}).
 * Tida går slik at én periode T = 2π/ω tar 3,5 s. Å bytte tilstand setter t = 0.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const NL = 60;
const XV = 5.2; // tegner x ∈ [−XV, XV]
const ETOP = 12.2;
const NRUNG = 11; // trinn n = 0 … 11
const DENS = 5; // ħω per enhet tetthet
const SEC_PER_T = 3.5;
const NG = 281; // punkter på tegnegitteret

/** ψ_0 … ψ_{NL−1} i x (normerte Hermite-funksjoner). */
function psiAll(x) {
  const out = new Float64Array(NL);
  out[0] = Math.pow(Math.PI, -0.25) * Math.exp(-0.5 * x * x);
  out[1] = Math.SQRT2 * x * out[0];
  for (let n = 1; n < NL - 1; n++) out[n + 1] = Math.sqrt(2 / (n + 1)) * x * out[n] - Math.sqrt(n / (n + 1)) * out[n - 1];
  return out;
}

// ψ_n på tegnegitteret, én gang.
const XS = new Float64Array(NG);
const PSI = [];
for (let j = 0; j < NG; j++) {
  XS[j] = -XV + (2 * XV * j) / (NG - 1);
  PSI.push(psiAll(XS[j]));
}

function coeffs(kind, N, x0) {
  const c = new Float64Array(NL);
  if (kind === "ett") c[N] = 1;
  else if (kind === "to") {
    c[0] = 0.6;
    c[1] = 0.8;
  } else if (kind === "koh") {
    const a = x0 / Math.SQRT2;
    let v = Math.exp(-0.5 * a * a);
    for (let n = 0; n < NL; n++) {
      c[n] = v;
      v *= a / Math.sqrt(n + 1);
    }
  } else {
    const s = 1 / (2 * Math.SQRT2);
    const norm = Math.pow(2 * Math.PI * s * s, -0.25);
    const M = 2401;
    const L = 12;
    const dx = (2 * L) / (M - 1);
    for (let j = 0; j < M; j++) {
      const x = -L + j * dx;
      const f = norm * Math.exp(-((x - x0) * (x - x0)) / (4 * s * s)) * dx;
      const p = psiAll(x);
      for (let n = 0; n < NL; n++) c[n] += p[n] * f;
    }
  }
  return c;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { kind: "to", N: 1, x0: 2.5, t: 0, playing: !reduced };
  let c = coeffs(state.kind, state.N, state.x0);

  // ── kontroller ──────────────────────────────────────────────────────────────
  function makeBtn(text, onClick, label) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = text;
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", onClick, { signal });
    return b;
  }
  const kinds = [
    ["ett", "Ett nivå", "Ett energinivå"],
    ["to", tex("3|0\\rangle + 4|1\\rangle"), "Superposisjonen tre ganger null pluss fire ganger en, delt på fem"],
    ["koh", "Koherent", "Koherent tilstand"],
    ["smal", "Smal pakke", "Smal gausspakke"],
  ];
  const kindBtns = kinds.map(([k, t, l]) => makeBtn(t, () => setKind(k), l));
  const row1 = document.createElement("div");
  row1.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
  row1.append(...kindBtns);

  const sLabel = document.createElement("label");
  const sName = document.createElement("span");
  const sOut = document.createElement("output");
  const sInput = document.createElement("input");
  sInput.type = "range";
  sLabel.append(sName, " ", sOut, sInput);
  sInput.addEventListener("input", () => {
    if (state.kind === "ett") state.N = Number(sInput.value);
    else state.x0 = Number(sInput.value);
    restart();
  }, { signal });
  const playBtn = makeBtn("", () => {
    state.playing = !state.playing;
    syncPlay();
    if (state.playing) loop();
  });
  function syncPlay() {
    playBtn.textContent = state.playing ? "Pause" : "Spill av";
  }
  const row2 = document.createElement("div");
  row2.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin-top:6px";
  row2.append(playBtn, sLabel);
  controls.append(row1, row2);

  const nb = (v, d = 1) => v.toFixed(d).replace(".", ",");
  function syncControls() {
    kinds.forEach(([k], i) => kindBtns[i].setAttribute("aria-pressed", String(state.kind === k)));
    if (state.kind === "to") {
      sLabel.style.visibility = "hidden";
      return;
    }
    sLabel.style.visibility = "visible";
    if (state.kind === "ett") {
      sName.innerHTML = tex("n");
      sInput.min = "0";
      sInput.max = "6";
      sInput.step = "1";
      sInput.value = String(state.N);
      sOut.textContent = String(state.N);
      sInput.setAttribute("aria-label", "Nivået n");
    } else {
      sName.innerHTML = tex("x_0");
      sInput.min = "0";
      sInput.max = "3";
      sInput.step = "0.1";
      sInput.value = String(state.x0);
      sOut.textContent = nb(state.x0);
      sInput.setAttribute("aria-label", "Startpunktet x null");
    }
  }
  function setKind(k) {
    state.kind = k;
    restart();
  }
  function restart() {
    c = coeffs(state.kind, state.N, state.x0);
    state.t = 0;
    syncControls();
    render();
  }

  // ── tegningen ───────────────────────────────────────────────────────────────
  const re = new Float64Array(NG);
  const im = new Float64Array(NG);
  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle") => mathLabels.add(x, y, t, { color, anchor, size: 14, halo: true });
    const left = 24;
    const colR = w - 6;
    const colW = Math.max(80, Math.min(150, Math.round((w - left) * 0.24)));
    const colL = colR - colW;
    const right = colL - 12;
    const top = 30;
    const floorY = h - 40;
    const xPx = (x) => left + ((x + XV) / (2 * XV)) * (right - left);
    const yPx = (E) => floorY - (E / ETOP) * (floorY - top);
    let s = "";
    const text = (x, y, t, color, anchor = "middle", extra = "") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);fill:${color};${HALO};${extra}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) =>
      `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;

    // Tettheten nå.
    const t = state.t;
    re.fill(0);
    im.fill(0);
    for (let n = 0; n < NL; n++) {
      if (Math.abs(c[n]) < 1e-7) continue;
      const ph = -(n + 0.5) * t;
      const cr = c[n] * Math.cos(ph);
      const ci = c[n] * Math.sin(ph);
      for (let j = 0; j < NG; j++) {
        const p = PSI[j][n];
        re[j] += cr * p;
        im[j] += ci * p;
      }
    }
    let d = `M${P(xPx(-XV))} ${P(floorY)}`;
    for (let j = 0; j < NG; j++) {
      const rho = re[j] * re[j] + im[j] * im[j];
      d += `L${P(xPx(XS[j]))} ${P(Math.max(top - 6, yPx(DENS * rho)))}`;
    }
    d += `L${P(xPx(XV))} ${P(floorY)}Z`;
    s += `<path d="${d}" style="fill:var(--accent);fill-opacity:0.28;stroke:var(--accent);stroke-width:1.6"/>`;

    // Brønnen og trinnene.
    {
      let p = "";
      const xe = Math.sqrt(2 * ETOP);
      const M = 160;
      for (let i = 0; i <= M; i++) {
        const x = -xe + (2 * xe * i) / M;
        p += `${i ? "L" : "M"}${P(xPx(x))} ${P(yPx(0.5 * x * x))}`;
      }
      s += `<path d="${p}" style="fill:none;stroke:var(--fg);stroke-width:2"/>`;
    }
    for (let n = 0; n <= NRUNG; n++) {
      const E = n + 0.5;
      const xw = Math.sqrt(2 * E);
      s += line(xPx(-xw), yPx(E), xPx(xw), yPx(E), "stroke:var(--border-strong);stroke-width:1");
      s += line(xPx(xw) + 4, yPx(E), colR, yPx(E), "stroke:var(--border-strong);stroke-width:1;stroke-dasharray:1 4");
      const wgt = c[n] * c[n];
      if (wgt > 0.002) s += line(colL, yPx(E), colL + wgt * colW, yPx(E), "stroke:var(--green);stroke-width:7;stroke-linecap:butt");
      if (n % 5 === 0) s += text(left - 6, yPx(E), String(n), "var(--muted)", "end");
    }
    math(left - 6, top - 14, "n", "var(--muted)", "end");
    s += line(colL, top - 4, colL, floorY, "stroke:var(--border-strong);stroke-width:1");
    s += line(colR, floorY - 4, colR, floorY + 4, "stroke:var(--border-strong);stroke-width:1");
    s += text(colL, floorY + 14, "0", "var(--muted)");
    s += text(colR, floorY + 14, "1", "var(--muted)", "end");
    math(colL + 4, top - 14, "|c_n|^2", "var(--green)", "start");
    // Gulvet og ⟨x⟩.
    s += line(xPx(-XV), floorY, xPx(XV), floorY, "stroke:var(--fg);stroke-width:1.2");
    let mx = 0;
    for (let n = 0; n < NL - 1; n++) mx += Math.SQRT2 * Math.sqrt(n + 1) * c[n] * c[n + 1] * Math.cos(t);
    const tx = xPx(mx);
    s += `<path d="M${P(tx)} ${P(floorY + 3)}L${P(tx - 7)} ${P(floorY + 15)}L${P(tx + 7)} ${P(floorY + 15)}Z" style="fill:var(--orange)"/>`;
    math(tx, floorY + 28, "\\langle x\\rangle", "var(--orange)");
    // Tida.
    math(xPx(0), top - 14, `t = ${nb(t / (2 * Math.PI), 2).replace(",", "{,}")}\\,T`, "var(--fg)");

    const names = { ett: `nivå ${state.N}`, to: "tre null pluss fire en", koh: "koherent tilstand", smal: "smal pakke" };
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="Oscillatoren i tilstanden ${names[state.kind]}." ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  // ── tida ────────────────────────────────────────────────────────────────────
  let last = null;
  let raf = 0;
  function loop() {
    cancelAnimationFrame(raf);
    last = null;
    const tick = (now) => {
      if (signal.aborted || !state.playing) return;
      if (last !== null) {
        const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
        state.t += (dt * 2 * Math.PI) / SEC_PER_T;
      }
      last = now;
      render();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  signal.addEventListener("abort", () => cancelAnimationFrame(raf));

  syncControls();
  syncPlay();
  onResize(render);
  render();
  if (state.playing) loop();
}
