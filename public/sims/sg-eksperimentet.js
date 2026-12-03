/**
 * Stern–Gerlach-eksperimentet, for FY2045, modulen «Spinn».
 *
 * Øverst: strålen sett fra siden, i et snitt midt i strålen, der avbøyningen er størst. Atomene går fra ovnen gjennom to spalter og
 * magneten og treffer platen. I magneten er kraften F_z = −aμ_z konstant, så
 * banen bøyer av som en parabel; etter magneten går atomet rett fram.
 * Nederst: platen sett langs strålen, med omrisset av polene bak den: den
 * spisse polen over strålen og polen med en renne under. Spalten er lang i
 * x-retningen, og feltet endrer seg raskest rett under spissen, så
 * avbøyningen er størst midt på og faller mot endene (leppeformen på
 * Gerlachs postkort).
 *
 * Avbøyningen på platen er d = D·f(x)·u, der u = μ_z/|μ|:
 *   Klassisk: momentene peker i alle retninger, u jevnt fordelt i [−1, 1].
 *   l = 1:    u = m = −1, 0, 1 like ofte (banemoment, (μ_L)_z = −μ_B m, F_z = aμ_B m).
 *   Sølv:     u = ±1 (spinn ½, S_z = ±ħ/2 gir F_z = ±aμ_B).
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const MODES = [
  { key: "klassisk", label: "Klassisk", aria: "Klassiske magnetiske momenter i alle retninger" },
  { key: "l1", label: "Bane, l = 1", tex: "l = 1", aria: "Banedreieimpuls med l lik 1" },
  { key: "solv", label: "Sølv", aria: "Sølvatomer" },
];
const RATE = 120; // atomer per sekund
const TRAVEL = 1.6; // sekunder fra spalten til platen
const MAXHITS = 1400;

// Stråleretningen y i sidebildet, i brøkdeler av bredden.
const Y_OVN = 0.0;
const Y_SPALTE = 0.17;
const Y_SPALTE1 = 0.11;
const Y_M1 = 0.24;
const Y_M2 = 0.6;
const Y_PLATE = 0.95;

function sample(mode) {
  const x = Math.random() * 2 - 1;
  let u;
  if (mode === "klassisk") u = Math.random() * 2 - 1;
  else if (mode === "l1") u = [-1, 0, 1][Math.floor(Math.random() * 3)];
  else u = Math.random() < 0.5 ? -1 : 1;
  const jit = (Math.random() + Math.random() + Math.random() - 1.5) * 0.06;
  return { x, u, jit };
}
const f = (x) => Math.sqrt(Math.max(0, 1 - x * x));
// Avbøyning langs strålen, i brøkdeler av avbøyningen på platen.
function shape(y) {
  const L = Y_M2 - Y_M1;
  const total = 1 + (2 * (Y_PLATE - Y_M2)) / L;
  if (y <= Y_M1) return 0;
  if (y <= Y_M2) return ((y - Y_M1) / L) ** 2 / total;
  return (1 + (2 * (y - Y_M2)) / L) / total;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { mode: "solv", hits: [], flying: [], spawnAcc: 0 };

  const btns = MODES.map((m) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    if (m.tex) b.innerHTML = m.label.replace("l = 1", tex(m.tex));
    else b.textContent = m.label;
    b.setAttribute("aria-label", m.aria);
    b.addEventListener("click", () => {
      state.mode = m.key;
      state.hits = [];
      state.flying = [];
      if (reduce) prefill();
      sync();
      build();
    }, { signal });
    return b;
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
  row.append(...btns);
  controls.append(row);
  function sync() {
    btns.forEach((b, i) => b.setAttribute("aria-pressed", String(MODES[i].key === state.mode)));
  }
  sync();

  function prefill() {
    for (let i = 0; i < 900; i++) state.hits.push(sample(state.mode));
  }
  if (reduce) prefill();

  // Geometri, satt av build().
  let G = null;
  let hitPath = null;
  let flyPath = null;

  function build() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle", size = 14) => mathLabels.add(x, y, t, { color, anchor, size, halo: true });
    const narrow = w < 520;
    const pad = 10;
    // Sidebildet.
    const sTop = 26;
    const sH = Math.round(Math.min(150, h * 0.36));
    const sMid = sTop + sH / 2;
    const sX0 = pad + 4;
    const sX1 = w - pad - (narrow ? 4 : 40);
    const SX = (y) => sX0 + y * (sX1 - sX0);
    const gap = sH * 0.2; // halv åpning mellom polene i sidebildet
    const sD = sH * 0.36; // største avbøyning på platen i sidebildet (sterkt overdrevet)
    // Platen sett langs strålen.
    const pTop = sTop + sH + 50;
    const pH = h - pTop - 8;
    const pMid = pTop + pH * 0.52;
    const pW = Math.min(narrow ? (w - 2 * pad) * 0.62 : 300, (w - 2 * pad) * 0.7);
    const pCx = narrow ? pad + (w - 2 * pad) * 0.42 : w / 2 - 20;
    const pD = Math.min(pH * 0.26, pW * 0.34); // største avbøyning på platen
    const XP = (x) => pCx + x * (pW / 2);
    const ZP = (z) => pMid - z;
    G = { w, h, narrow, sTop, sH, sMid, SX, gap, sD, pTop, pH, pMid, pW, pCx, pD, XP, ZP };

    let s = "";
    const text = (x, y, t, color, anchor = "middle", extra = "") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);fill:${color};${HALO};${extra}">${t}</text>`;
    const rect = (x, y, ww, hh, style) => `<rect x="${P(x)}" y="${P(y)}" width="${P(ww)}" height="${P(hh)}" style="${style}"/>`;

    // ---- Sidebildet ----
    s += text(pad, 11, "Sett fra siden", "var(--muted)", "start");
    // Ovnen.
    const ovnW = SX(0.085) - SX(Y_OVN);
    s += rect(SX(Y_OVN), sMid - 15, ovnW, 30, "fill:var(--border);stroke:var(--muted);stroke-width:1.2;rx:3");
    s += text(SX(Y_OVN) + ovnW / 2, sMid + 26, "ovn", "var(--muted)");
    // De to spaltene.
    s += rect(SX(Y_SPALTE1) - 2, sMid - 22, 4, 18, "fill:var(--muted)");
    s += rect(SX(Y_SPALTE1) - 2, sMid + 4, 4, 18, "fill:var(--muted)");
    s += rect(SX(Y_SPALTE) - 2, sMid - 22, 4, 18, "fill:var(--muted)");
    s += rect(SX(Y_SPALTE) - 2, sMid + 4, 4, 18, "fill:var(--muted)");
    // Magneten: to polstykker.
    const mx = SX(Y_M1);
    const mw = SX(Y_M2) - SX(Y_M1);
    const poleH = Math.max(12, sH / 2 - gap - 4);
    s += rect(mx, sMid - gap - poleH, mw, poleH, "fill:var(--border-strong);stroke:var(--muted);stroke-width:1");
    s += rect(mx, sMid + gap, mw, poleH, "fill:var(--border-strong);stroke:var(--muted);stroke-width:1");
    s += text(mx + mw / 2, sMid - gap - poleH / 2, "magnet", "var(--muted)");
    // Platen.
    s += rect(SX(Y_PLATE) - 2.5, sMid - sH / 2 + 2, 5, sH - 4, "fill:var(--muted)");
    s += text(SX(Y_PLATE), sMid + sH / 2 + 10, "plate", "var(--muted)", narrow ? "end" : "middle");
    // Strålen uten felt fram til magneten.
    s += `<line x1="${P(SX(Y_SPALTE))}" y1="${P(sMid)}" x2="${P(SX(Y_M1))}" y2="${P(sMid)}" style="stroke:var(--accent);stroke-width:1;opacity:0.35"/>`;

    // ---- Platen sett langs strålen ----
    s += text(pad, pTop - 18, "Platen sett langs strålen", "var(--muted)", "start");
    // Polene bak platen: spiss pol over, pol med renne under.
    const tipY = ZP(pD * 1.32);
    const topY = pTop + 6;
    const half = pW / 2 + 18;
    s += `<path d="M${P(pCx - half)} ${P(topY)}L${P(pCx + half)} ${P(topY)}L${P(pCx + half)} ${P(tipY - (pD * 0.9))}L${P(pCx)} ${P(tipY)}L${P(pCx - half)} ${P(tipY - (pD * 0.9))}Z" style="fill:var(--border);opacity:0.75"/>`;
    const botY = pTop + pH - 2;
    const grooveY = ZP(-pD * 1.32);
    const gw = pW * 0.16;
    s += `<path d="M${P(pCx - half)} ${P(botY)}L${P(pCx - half)} ${P(grooveY)}L${P(pCx - gw)} ${P(grooveY)}L${P(pCx - gw)} ${P(grooveY + pD * 0.42)}L${P(pCx + gw)} ${P(grooveY + pD * 0.42)}L${P(pCx + gw)} ${P(grooveY)}L${P(pCx + half)} ${P(grooveY)}L${P(pCx + half)} ${P(botY)}Z" style="fill:var(--border);opacity:0.75"/>`;
    // Platen.
    s += rect(XP(-1) - 22, ZP(pD * 1.32) + 6, pW + 44, 2 * pD * 1.32 - 12, "fill:var(--bg);opacity:0.55;stroke:var(--border-strong);stroke-width:1");
    // Strålen uten felt, stiplet.
    s += `<line x1="${P(XP(-1))}" y1="${P(ZP(0))}" x2="${P(XP(1))}" y2="${P(ZP(0))}" style="stroke:var(--muted);stroke-width:1;stroke-dasharray:4 4;opacity:0.7"/>`;
    // Etiketter på stripene.
    const lx = XP(1) + 16;
    if (state.mode === "solv") {
      math(lx, ZP(pD), "+\\hbar/2", "var(--accent)", "start", 15);
      math(lx, ZP(-pD), "-\\hbar/2", "var(--accent)", "start", 15);
    } else if (state.mode === "l1") {
      s += text(lx, ZP(pD), "m = 1", "var(--accent)", "start", "font-weight:700");
      s += text(lx, ZP(0), "m = 0", "var(--accent)", "start", "font-weight:700");
      s += text(lx, ZP(-pD), "m = −1", "var(--accent)", "start", "font-weight:700");
    }
    // Pilen fra stripen til etiketten.
    if (state.mode !== "klassisk") {
      const zs = state.mode === "solv" ? [pD, -pD] : [pD, 0, -pD];
      for (const z of zs) {
        s += `<line x1="${P(XP(0.55))}" y1="${P(ZP(z * (z === 0 ? 1 : f(0.55))))}" x2="${P(lx - 5)}" y2="${P(ZP(z))}" style="stroke:var(--accent);stroke-width:0.8;opacity:0.45"/>`;
      }
    }

    const aria =
      state.mode === "solv"
        ? "Sølvatomer: strålen deler seg i to striper på platen, og ingen atomer treffer midt mellom dem."
        : state.mode === "l1"
          ? "Banedreieimpuls med l lik 1: tre striper, den midterste uten avbøyning."
          : "Klassiske momenter i alle retninger: et sammenhengende bånd på platen.";
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}` +
      `<path class="hits" d="" style="fill:none;stroke:var(--accent);stroke-width:3;stroke-linecap:round;opacity:0.7"/>` +
      `<path class="fly" d="" style="fill:none;stroke:var(--accent);stroke-width:4;stroke-linecap:round"/>` +
      `</svg>`;
    hitPath = stage.querySelector("path.hits");
    flyPath = stage.querySelector("path.fly");
    drawDynamic();
  }

  function hitXY(a) {
    const { XP, ZP, pD } = G;
    return [XP(a.x), ZP(pD * f(a.x) * a.u + a.jit * pD * 0.35)];
  }

  function drawDynamic() {
    if (!G || !hitPath) return;
    let d = "";
    for (const a of state.hits) {
      const [x, y] = hitXY(a);
      d += `M${P(x)} ${P(y)}h0`;
    }
    hitPath.setAttribute("d", d);
    let e = "";
    const { SX, sMid, sD } = G;
    for (const a of state.flying) {
      const y = Y_SPALTE + a.t * (Y_PLATE - Y_SPALTE);
      const z = sD * a.u * shape(y) + a.jit * 5;
      e += `M${P(SX(y))} ${P(sMid - z)}h0`;
    }
    flyPath.setAttribute("d", e);
  }

  // Animasjonen går bare når simuleringen er synlig.
  let visible = true;
  let raf = 0;
  let last = null;
  function tick(now) {
    if (signal.aborted) return;
    if (!visible || reduce) {
      raf = 0;
      return;
    }
    const dt = last === null ? 0 : Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    state.spawnAcc += dt * RATE;
    while (state.spawnAcc >= 1) {
      state.spawnAcc -= 1;
      state.flying.push({ ...sample(state.mode), t: 0 });
    }
    const keep = [];
    for (const a of state.flying) {
      a.t += dt / TRAVEL;
      if (a.t >= 1) state.hits.push(a);
      else keep.push(a);
    }
    state.flying = keep;
    if (state.hits.length > MAXHITS) state.hits.splice(0, state.hits.length - MAXHITS);
    drawDynamic();
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (raf || reduce) return;
    last = null;
    raf = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver((es) => {
    visible = es.some((e) => e.isIntersecting);
    if (visible) start();
  });
  io.observe(stage);
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(raf);
    io.disconnect();
  });

  onResize(build);
  build();
  start();
}
