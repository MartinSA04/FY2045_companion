/**
 * Radiallikningen for hydrogen, for FY2045, modulen «Dreieimpuls».
 *
 * Potensialet i radiallikningen for u = rR, V(r) + ħ²l(l+1)/2m_e r² (heltrukket), med
 * coulombpotensialet V(r) = −e²/4πε₀r alene stiplet. Nivåene E₁, E₂, E₃ er strekene,
 * og u_nl er tegnet på nivået sitt, skalert til samme høyde for alle n og l. Ligger
 * nivået under bunnen av brønnen for den valgte l, finnes ingen tilstand: nivået blir
 * rødt og stiplet.
 *
 * Atomære enheter: r i a₀, E i hartree (27,211 eV), vist i eV. Bunnen av brønnen for l > 0 er
 * merket med verdien. u_nl normert, ∫u² dr = 1.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const HARTREE = 27.211;
const RMAX = 20;
const EMIN = -15.6; // eV
const EMAX = 3.2;
const LETTER = ["s", "p", "d"];

const U = {
  "1,0": (r) => 2 * r * Math.exp(-r),
  "2,0": (r) => (1 / Math.SQRT2) * r * (1 - r / 2) * Math.exp(-r / 2),
  "2,1": (r) => (1 / (2 * Math.sqrt(6))) * r * r * Math.exp(-r / 2),
  "3,0": (r) => (2 / Math.sqrt(27)) * r * (1 - (2 * r) / 3 + (2 * r * r) / 27) * Math.exp(-r / 3),
  "3,1": (r) => (8 / (27 * Math.sqrt(6))) * r * r * (1 - r / 6) * Math.exp(-r / 3),
  "3,2": (r) => (4 / (81 * Math.sqrt(30))) * r * r * r * Math.exp(-r / 3),
};
const En = (n) => (-0.5 / (n * n)) * HARTREE; // eV
const nb = (v) => v.toFixed(1).replace(".", ",").replace("-", "−");
const Veff = (r, l) => (-1 / r + (l * (l + 1)) / (2 * r * r)) * HARTREE;

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { l: 0, n: 1 };

  function makeBtn(text, onClick, label) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = text;
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", onClick, { signal });
    return b;
  }
  const lBtns = [0, 1, 2].map((l) => makeBtn(tex(`l = ${l}`), () => { state.l = l; sync(); render(); }, `Kvantetallet l lik ${l}`));
  const nBtns = [1, 2, 3].map((n) => makeBtn(tex(`n = ${n}`), () => { state.n = n; sync(); render(); }, `Nivået n lik ${n}`));
  const row1 = document.createElement("div");
  row1.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
  row1.append(...lBtns);
  const row2 = document.createElement("div");
  row2.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-top:6px";
  row2.append(...nBtns);
  controls.append(row1, row2);
  function sync() {
    lBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === state.l)));
    nBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === state.n)));
  }
  sync();

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle", size = 14) => mathLabels.add(x, y, t, { color, anchor, size, halo: true });
    const { l, n } = state;
    const left = 54;
    const right = w - 40;
    const top = 56;
    const bot = h - 30;
    const X = (r) => left + (r / RMAX) * (right - left);
    const Y = (E) => top + ((EMAX - E) / (EMAX - EMIN)) * (bot - top);
    let s = "";
    const text = (x, y, t, color, anchor = "middle", extra = "") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);fill:${color};${HALO};${extra}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const path = (f, r0, r1, style, clip = true) => {
      let d = "";
      let pen = false;
      const N = 400;
      for (let i = 0; i <= N; i++) {
        const r = r0 + ((r1 - r0) * i) / N;
        const E = f(r);
        if (clip && (E > EMAX + 0.5 || E < EMIN - 0.5 || !Number.isFinite(E))) {
          pen = false;
          continue;
        }
        d += `${pen ? "L" : "M"}${P(X(r))} ${P(Y(E))}`;
        pen = true;
      }
      return `<path d="${d}" style="fill:none;${style}"/>`;
    };

    // Aksene.
    s += line(left, Y(0), right, Y(0), "stroke:var(--border-strong);stroke-width:1");
    s += line(left, top - 6, left, bot, "stroke:var(--border-strong);stroke-width:1");
    for (const r of [0, 5, 10, 15, 20]) {
      s += line(X(r), bot, X(r), bot + 4, "stroke:var(--border-strong);stroke-width:1");
      s += text(X(r), bot + 14, String(r), "var(--muted)");
      // Enheten i KaTeX rett etter tallet (to tegn i IBM Plex Mono, 0,6 em hver).
      if (r === 20) math(X(r) + 10, bot + 14, "a_0", "var(--muted)", "start", 13);
    }
    s += text(left - 6, Y(0), "0", "var(--muted)", "end");
    math(left - 6, top - 10, "E", "var(--muted)", "end");

    // Coulombpotensialet alene (stiplet) og med sentrifugalleddet (heltrukket).
    s += path((r) => Veff(r, 0), 0.02, RMAX, "stroke:var(--muted);stroke-width:1.4;stroke-dasharray:5 4");
    s += path((r) => Veff(r, l), 0.02, RMAX, "stroke:var(--fg);stroke-width:2.2");
    math(X(2.15), Y(-15.0), "V(r)", "var(--muted)", "start");
    // Bunnen av brønnen for l > 0, med verdien.
    if (l > 0) {
      const rm = l * (l + 1);
      const Vm = Veff(rm, l);
      s += line(left, Y(Vm), X(rm), Y(Vm), "stroke:var(--muted);stroke-width:1;stroke-dasharray:1 3");
      s += `<circle cx="${P(X(rm))}" cy="${P(Y(Vm))}" r="3.5" style="fill:var(--fg)"/>`;
      s += text(X(rm) + 6, Y(Vm) + 12, nb(Vm), "var(--fg)", "start");
    }

    // Nivåene.
    const allowed = n > l;
    const key = `${n},${l}`;
    for (let k = 1; k <= 3; k++) {
      const E = En(k);
      const sel = k === n;
      const bad = sel && !allowed;
      // Den klassisk tillatte delen (E over potensialet) heltrukket, resten svakt.
      let style = "stroke:var(--border-strong);stroke-width:1;stroke-dasharray:3 4";
      if (sel) style = bad ? "stroke:var(--red);stroke-width:2;stroke-dasharray:6 4" : "stroke:var(--muted);stroke-width:1.4";
      s += line(left, Y(E), right, Y(E), style);
      math(right + 4, Y(E), `E_{${k}}`, sel ? (bad ? "var(--red)" : "var(--accent)") : "var(--muted)", "start", 13);
      s += text(left - 6, Y(E), nb(E), sel ? (bad ? "var(--red)" : "var(--accent)") : "var(--muted)", "end", sel ? "font-weight:700" : "");
    }

    // u_nl på nivået sitt.
    if (allowed) {
      const f = U[key];
      let max = 0;
      for (let i = 1; i <= 400; i++) max = Math.max(max, Math.abs(f((RMAX * i) / 400)));
      const amp = (Math.min(40, (bot - top) * 0.14) * ((EMAX - EMIN) / (bot - top))) / max; // eV per enhet u
      const base = En(n);
      s += path((r) => base + amp * f(r), 0, RMAX, "stroke:var(--accent);stroke-width:3", false);
    }

    // Overskrift.
    let head;
    let col = "var(--accent)";
    if (allowed) head = `\\mathrm{${n}${LETTER[l]}}\\text{: }n = ${n},\\; l = ${l}`;
    else {
      head = `\\text{Ingen tilstand med }n = ${n},\\; l = ${l}`;
      col = "var(--red)";
    }
    math(10, 16, head, col, "start", 15);

    const aria = allowed
      ? `Tilstanden ${n}${LETTER[l]}: radialfunksjonen u tegnet på nivået E ${n}.`
      : `Nivået E ${n} ligger under bunnen av potensialet for l lik ${l}, så det finnes ingen tilstand.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  onResize(render);
  render();
}
