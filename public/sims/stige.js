/**
 * Stigeoperatorene, for FY2045, modulen «Harmonisk oscillator».
 *
 * Den harmoniske brønnen V = ½ξ² (i ħω) med de sju laveste nivåene n + ½ som trinn.
 * Tilstanden ψ_n står på trinnet sitt (tykk, aksentfarge). I posisjonsbasisen er
 *   a = (ξ + d/dξ)/√2,   a† = (ξ − d/dξ)/√2,   ξ = √(mω/ħ) x.
 * «Bruk a†» tegner de to leddene ξψ_n (grønn, stiplet) og −dψ_n/dξ (fiolett, stiplet)
 * på trinnet over, delt på samme tall √(2(n+1)), så summen er den normerte ψ_{n+1}
 * (aksentfarge). «Bruk a» gjør det samme med +dψ_n/dξ og trinnet under. På ψ₀ er de to
 * leddene speilbilder av hverandre, og summen er null: a|0⟩ = 0. Den forrige tilstanden
 * står svakt igjen på trinnet sitt. Tegningen stopper på n = 6, stigen gjør det ikke.
 *
 * ψ_n fra rekursjonen ψ_{n+1} = √(2/(n+1)) ξψ_n − √(n/(n+1)) ψ_{n−1},
 * ψ_n′ = √(n/2) ψ_{n−1} − √((n+1)/2) ψ_{n+1}.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const NMAX = 6;
const XI = 4.8; // ξ ∈ [−XI, XI]
const EBOT = -0.35;
const ETOP = 7.35;
const AMP = 0.78; // ħω per enhet bølgefunksjon
const ROOT = { 1: "", 2: "\\sqrt2\\,", 3: "\\sqrt3\\,", 4: "2", 5: "\\sqrt5\\,", 6: "\\sqrt6\\," };

export const usesMath = true;

/** ψ_0 … ψ_{nmax+1} i punktet ξ. */
function psiAll(xi, nmax) {
  const out = new Float64Array(nmax + 2);
  out[0] = Math.pow(Math.PI, -0.25) * Math.exp(-0.5 * xi * xi);
  if (nmax + 1 >= 1) out[1] = Math.SQRT2 * xi * out[0];
  for (let n = 1; n <= nmax; n++) out[n + 1] = Math.sqrt(2 / (n + 1)) * xi * out[n] - Math.sqrt(n / (n + 1)) * out[n - 1];
  return out;
}
const psi = (n, xi) => psiAll(xi, NMAX)[n];
function dpsi(n, xi) {
  const p = psiAll(xi, NMAX);
  return (n > 0 ? Math.sqrt(n / 2) * p[n - 1] : 0) - Math.sqrt((n + 1) / 2) * p[n + 1];
}

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  // last: { op: "up" | "down", from, to } eller null
  const state = { n: 0, last: null };

  function makeBtn(text, onClick, label) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = text;
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", onClick, { signal });
    return b;
  }
  const upBtn = makeBtn(`Bruk ${tex("a^\\dagger")}`, () => {
    if (state.n >= NMAX) return;
    state.last = { op: "up", from: state.n, to: state.n + 1 };
    state.n += 1;
    sync();
    render();
  }, "Bruk heveoperatoren a dagger");
  const downBtn = makeBtn(`Bruk ${tex("a")}`, () => {
    if (state.n === 0) state.last = { op: "down", from: 0, to: null };
    else {
      state.last = { op: "down", from: state.n, to: state.n - 1 };
      state.n -= 1;
    }
    sync();
    render();
  }, "Bruk senkeoperatoren a");
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
  row.append(upBtn, downBtn);
  controls.append(row);
  function sync() {
    upBtn.disabled = state.n >= NMAX;
  }
  sync();

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    const narrow = w < 480;
    const left = narrow ? 30 : 40;
    const right = w - 10;
    const top = 62;
    const bot = h - 10;
    const xPx = (xi) => left + ((xi + XI) / (2 * XI)) * (right - left);
    const yPx = (E) => bot - ((E - EBOT) / (ETOP - EBOT)) * (bot - top);
    let s = "";
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle") => mathLabels.add(x, y, t, { color, anchor, size: 14, halo: true });
    const text = (x, y, t, color, anchor = "middle", extra = "") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);fill:${color};${HALO};${extra}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) =>
      `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const curve = (f, base, style) => {
      let d = "";
      const N = 220;
      for (let i = 0; i <= N; i++) {
        const xi = -XI + (2 * XI * i) / N;
        d += `${i ? "L" : "M"}${P(xPx(xi))} ${P(yPx(base + AMP * f(xi)))}`;
      }
      return `<path d="${d}" style="fill:none;${style}"/>`;
    };

    // Brønnen.
    {
      let d = "";
      const N = 160;
      const xe = Math.sqrt(2 * (ETOP - 0.05));
      for (let i = 0; i <= N; i++) {
        const xi = -xe + (2 * xe * i) / N;
        d += `${i ? "L" : "M"}${P(xPx(xi))} ${P(yPx(0.5 * xi * xi))}`;
      }
      s += `<path d="${d}" style="fill:none;stroke:var(--fg);stroke-width:2"/>`;
    }
    // Trinnene, med n til venstre.
    const target = state.last ? (state.last.to ?? 0) : state.n;
    for (let n = 0; n <= NMAX; n++) {
      const E = n + 0.5;
      const xw = Math.sqrt(2 * E);
      const strong = n === state.n || n === target;
      s += line(xPx(-xw), yPx(E), xPx(xw), yPx(E), `stroke:${strong ? "var(--muted)" : "var(--border-strong)"};stroke-width:${strong ? 1.4 : 1}`);
      s += text(left - 8, yPx(E), String(n), n === state.n ? "var(--accent)" : "var(--muted)", "end", n === state.n ? "font-weight:700" : "");
    }
    math(left - 8, top - 14, "n", "var(--muted)", "end");

    const L = state.last;
    if (L) {
      const k = L.op === "up" ? L.from + 1 : Math.max(L.from, 1);
      const c = 1 / Math.sqrt(2 * k);
      const sign = L.op === "up" ? -1 : 1;
      const m = L.from;
      const base = (L.to ?? 0) + 0.5;
      // Den forrige tilstanden, svakt.
      if (L.to !== null) s += curve((xi) => psi(m, xi), m + 0.5, "stroke:var(--muted);stroke-width:1.6;stroke-opacity:0.55");
      // De to leddene og summen.
      s += curve((xi) => c * xi * psi(m, xi), base, "stroke:var(--green);stroke-width:2;stroke-dasharray:6 4");
      s += curve((xi) => sign * c * dpsi(m, xi), base, "stroke:var(--violet);stroke-width:2;stroke-dasharray:2 4;stroke-linecap:round");
      if (L.to !== null) s += curve((xi) => psi(L.to, xi), base, "stroke:var(--accent);stroke-width:3");
      else s += line(xPx(-XI), yPx(base), xPx(XI), yPx(base), "stroke:var(--accent);stroke-width:3");
      // Forklaringen øverst: hvilke ledd.
      const t1 = `\\xi\\psi_${m}`;
      const t2 = `${sign < 0 ? "-" : "+"}d\\psi_${m}/d\\xi`;
      const lx = left + 4;
      const ly = 12;
      s += line(lx, ly, lx + 22, ly, "stroke:var(--green);stroke-width:2;stroke-dasharray:6 4");
      math(lx + 28, ly, t1, "var(--green)", "start");
      const lx2 = lx + 28 + mathLabels.width(t1, 14) + 18;
      s += line(lx2, ly, lx2 + 22, ly, "stroke:var(--violet);stroke-width:2;stroke-dasharray:2 4;stroke-linecap:round");
      math(lx2 + 28, ly, t2, "var(--violet)", "start");
      // Resultatet ved summen.
      let res;
      if (L.op === "up") res = `a^\\dagger|${L.from}\\rangle = ${ROOT[L.to]}|${L.to}\\rangle`;
      else if (L.to === null) res = "a|0\\rangle = 0";
      else res = `a|${L.from}\\rangle = ${ROOT[L.from]}|${L.to}\\rangle`;
      math(lx, 38, res, "var(--accent)", "start");
    } else {
      s += curve((xi) => psi(state.n, xi), state.n + 0.5, "stroke:var(--accent);stroke-width:3");
      math(left + 4, 38, `\\psi_${state.n}`, "var(--accent)", "start");
    }

    let aria;
    if (!L) aria = `Tilstanden er grunntilstanden psi ${state.n}.`;
    else if (L.to === null) aria = "a brukt på grunntilstanden: de to leddene er speilbilder, og summen er null.";
    else aria = `${L.op === "up" ? "a dagger" : "a"} brukt på psi ${L.from} gir psi ${L.to}.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  onResize(render);
  render();
}
