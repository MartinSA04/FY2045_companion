/**
 * Bredden på prøvefunksjonen, for FY2045, modulen «Variasjonsmetoden».
 *
 * Harmonisk oscillator med enhetene ħ = m = ω = 1: lengder i √(ħ/mω), energier i ħω, V(x) = x²/2.
 * To familier av prøvefunksjoner, begge med bredden Δx = √⟨x²⟩ som parameter (⟨x⟩ = 0):
 *   «Gauss»: ψ ∝ e^{−bx²} med b = 1/(4Δx²), normert ψ(x) = (2πΔx²)^{−1/4} e^{−x²/4Δx²}, ⟨T⟩ = 1/(8Δx²).
 *   «Spiss»: ψ ∝ e^{−κ|x|} med κ = 1/(√2 Δx), normert ψ(x) = √κ e^{−κ|x|}, ⟨T⟩ = κ²/2 = 1/(4Δx²).
 *   ⟨V⟩ = Δx²/2 for begge, og ⟨H⟩ = ⟨T⟩ + ⟨V⟩.
 * Minimum: Gauss ved Δx = 1/√2 = 0,707 med ⟨H⟩ = 0,500 = E₀ (familien inneholder grunntilstanden);
 *   spiss ved Δx = 2^{−1/4} = 0,841 med ⟨H⟩ = 1/√2 = 0,707. I begge minimumene er ⟨T⟩ = ⟨V⟩.
 *
 * Venstre (eller øverst): parabelen V = x²/2 opp til 3,4ħω, E₀ = ½ħω som stiplet linje, ⟨H⟩ som aksentlinje
 *   mellom vendepunktene, og prøvefunksjonen tegnet på ⟨H⟩-linjen med fast skala (1 enhet ψ = 1ħω i høyden).
 *   For de smaleste spiss-funksjonene (Δx ≤ 0,35) ville toppen gått over rammen; der krympes skalaen så
 *   spissen akkurat får plass. Gaussfunksjonen har fast skala for alle Δx. Under gulvet viser en pil bredden Δx.
 *   Glideren går fra Δx = 0,30, der ⟨H⟩ for spissen er 2,82ħω og ligger i rammen.
 * Høyre (eller nederst): ⟨V⟩, ⟨T⟩ og ⟨H⟩ mot Δx fra 0 til 2, energi fra 0 til 2,5ħω, E₀ stiplet,
 *   minimumet til ⟨H⟩ som en åpen ring og prikker der den loddrette streken står ved valgt Δx. Over 2,5ħω
 *   (spiss, Δx < 0,32) står en trekant i overkanten i stedet for prikken.
 * Amplituden til ψ er ikke i samme skala som energien; høyden over ⟨H⟩-linjen er bare formen.
 *
 * Laget for skjermen på en datamaskin: oscillatoren og grafen side om side i høyden fra propen `height`.
 * Er scenen smalere enn WIDE_MIN, står oscillatoren over grafen, og scenen setter sin egen høyde.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const WIDE_MIN = 600;
const PHONE_H = 640;
const PHONE_TOP = 285; // høyden til oscillatoren i stablet oppsett
const XR = 3.2; // oscillatoren viser |x| ≤ XR
const ETOP = 3.4; // toppen av oscillatoren, i ħω
const KPSI = 1; // ħω i høyden per enhet ψ
const DMIN = 0.3;
const DMAX = 2;
const GXMAX = 2; // grafen: Δx fra 0 til GXMAX
const GEMAX = 2.5; // grafen: energi fra 0 til GEMAX

const num = (x, d = 2) => x.toFixed(d).replace("-", "−").replace(".", "{,}");
const plain = (x, d = 2) => x.toFixed(d).replace("-", "−").replace(".", ",");

const V = (d) => (d * d) / 2;
const FAM = {
  gauss: {
    T: (d) => 1 / (8 * d * d),
    psi: (x, d) => Math.pow(2 * Math.PI * d * d, -0.25) * Math.exp(-(x * x) / (4 * d * d)),
    dmin: Math.SQRT1_2,
    btn: "e^{-bx^2}",
    aria: "Gaussfunksjon",
  },
  spiss: {
    T: (d) => 1 / (4 * d * d),
    psi: (x, d) => {
      const k = 1 / (Math.SQRT2 * d);
      return Math.sqrt(k) * Math.exp(-k * Math.abs(x));
    },
    dmin: Math.pow(2, -0.25),
    btn: "e^{-\\kappa\\lvert x\\rvert}",
    aria: "Eksponentialfunksjon med spiss i midten",
  },
};
const Hof = (f, d) => FAM[f].T(d) + V(d);

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { fam: "gauss", d: 1.2 };

  // ── kontroller ──
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center;width:100%";
  const group = document.createElement("div");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Prøvefunksjon");
  group.style.cssText = "display:flex;gap:6px;align-items:center";
  const famBtns = Object.keys(FAM).map((key) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = tex(FAM[key].btn);
    b.setAttribute("aria-label", FAM[key].aria);
    b.dataset.fam = key;
    b.addEventListener("click", () => {
      state.fam = key;
      sync();
      render();
    }, { signal });
    return b;
  });
  group.append(...famBtns);

  const label = document.createElement("label");
  const name = document.createElement("span");
  name.innerHTML = `Bredde ${tex("\\Delta x")} `;
  const out = document.createElement("output");
  name.append(out);
  const input = document.createElement("input");
  input.type = "range";
  input.min = String(DMIN);
  input.max = String(DMAX);
  input.step = "0.01";
  input.value = String(state.d);
  input.setAttribute("aria-label", "Bredden Δx på prøvefunksjonen, i enheter av kvadratroten av ħ/mω");
  label.append(name, input);
  input.addEventListener("input", () => {
    state.d = Math.round(Number(input.value) * 100) / 100;
    sync();
    render();
  }, { signal });
  row.append(group, label);
  controls.append(row);

  function sync() {
    famBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fam === state.fam)));
    out.textContent = plain(state.d);
    input.value = String(state.d);
  }
  sync();

  function render() {
    const { w, h: hProp } = getSize();
    if (w < 60) return;
    const wide = w >= WIDE_MIN;
    const H = wide ? hProp : PHONE_H;
    stage.style.height = stage.style.minHeight = H + "px";
    mathLabels.clear();

    const f = FAM[state.fam];
    const d = state.d;
    const T = f.T(d);
    const Vd = V(d);
    const E = T + Vd;
    const Emin = Hof(state.fam, f.dmin);

    let s = "";
    const text = (x, y, t, color = "var(--muted)", anchor = "start", size = "var(--text-xs)") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${P(p[0])} ${P(p[1])}`).join("");
    const poly = (pts, style) => `<path d="${path(pts)}" style="${style}"/>`;
    const math = (x, y, t, color, anchor = "middle", size = 15) =>
      mathLabels.add(x, y, t, { color, anchor, size, halo: true });

    // ── paneler ──
    let osc;
    let gr;
    if (wide) {
      const lw = Math.round(w * 0.48);
      osc = { x0: 12, x1: lw - 10, top: 12, floor: H - 46 };
      gr = { x0: lw + 54, x1: w - 20, top: 34, bot: H - 46 };
    } else {
      osc = { x0: 8, x1: w - 8, top: 10, floor: PHONE_TOP - 46 };
      gr = { x0: 46, x1: w - 18, top: PHONE_TOP + 40, bot: H - 46 };
    }

    // ── oscillatoren ──
    {
      const cx = (osc.x0 + osc.x1) / 2;
      const sx = (osc.x1 - osc.x0) / (2 * XR);
      const sE = (osc.floor - osc.top) / ETOP;
      const X = (x) => cx + x * sx;
      const Y = (e) => osc.floor - e * sE;
      const clipH = osc.floor - osc.top + 2;
      s += `<defs><clipPath id="ob-osc"><rect x="${P(osc.x0)}" y="${P(osc.top)}" width="${P(osc.x1 - osc.x0)}" height="${P(clipH)}"/></clipPath></defs>`;
      let g = "";

      // parabelen
      const par = [];
      for (let i = 0; i <= 160; i++) {
        const x = -XR + (2 * XR * i) / 160;
        par.push([X(x), Math.max(osc.top - 40, Y(V(x)))]);
      }
      g += poly(par, "fill:none;stroke:var(--fg);stroke-width:1.8;stroke-linejoin:round");

      const y0 = Y(0.5);
      // prøvefunksjonen på ⟨H⟩-linjen
      const yH = Y(E);
      const xt = Math.sqrt(2 * E); // vendepunktene
      {
        // fast skala, men aldri over rammen: toppen ψ(0) får høyst plassen over ⟨H⟩-linjen
        const amp = Math.min(KPSI * sE, (yH - osc.top - 4) / f.psi(0, d));
        const K = 400;
        const curve = [];
        for (let i = 0; i <= K; i++) {
          const x = -XR + (2 * XR * i) / K; // i = K/2 gir x = 0, så spissen er med
          curve.push([X(x), Math.max(osc.top - 40, yH - amp * f.psi(x, d))]);
        }
        g += `<path d="${path(curve)}L${P(X(XR))} ${P(yH)}L${P(X(-XR))} ${P(yH)}Z" style="fill:var(--accent);fill-opacity:0.15;stroke:none"/>`;
        g += poly(curve, "fill:none;stroke:var(--fg);stroke-width:2.2;stroke-linejoin:round");
        g += poly([[X(-xt) - 8, yH], [X(xt) + 8, yH]], "fill:none;stroke:var(--accent);stroke-width:2.4;stroke-linecap:round");
      }
      // E₀ på tvers av parabelen, over ⟨H⟩-linjen så den synes når de faller sammen
      g += line(X(-1) - 8, y0, X(1) + 8, y0, "stroke:var(--muted);stroke-width:1.4;stroke-dasharray:4 4");
      s += `<g clip-path="url(#ob-osc)">${g}</g>`;

      // gulvet og x-aksen
      s += line(osc.x0, osc.floor, osc.x1, osc.floor, "stroke:var(--border-strong);stroke-width:1.2");
      math(osc.x1 - 2, osc.floor + 13, "x", "var(--muted)", "end", 14);

      // E₀-merket under linjen, utenfor parabelen til venstre
      const e0Long = "E_0 = \\tfrac12\\hbar\\omega";
      const e0Src = X(-1) - 6 - mathLabels.width(e0Long, 14) >= osc.x0 + 2 ? e0Long : "E_0";
      math(X(-1) - 6, y0 + 15, e0Src, "var(--muted)", "end", 14);

      // ⟨H⟩-merket under linjen, utenfor parabelen til høyre (eller til venstre når det ikke er plass)
      {
        const wl = mathLabels.width("\\langle H\\rangle", 15);
        if (X(xt) + 8 + wl <= osc.x1 + 2) math(X(xt) + 8, yH + 13, "\\langle H\\rangle", "var(--accent)", "start");
        else math(X(-xt) - 8, yH + 13, "\\langle H\\rangle", "var(--accent)", "end");
      }

      // bredden Δx som en pil under gulvet
      const ya = osc.floor + 13;
      const xa = X(0);
      const xb = X(d);
      const head = Math.min(5, (xb - xa) / 2 - 0.5);
      s += line(xa, osc.floor + 5, xa, osc.floor + 21, "stroke:var(--muted);stroke-width:1.2");
      s += line(xb, osc.floor + 5, xb, osc.floor + 21, "stroke:var(--muted);stroke-width:1.2");
      s += line(xa + 1, ya, xb - 1, ya, "stroke:var(--muted);stroke-width:1.4");
      s += `<path d="M${P(xa + head + 1)} ${P(ya - 3.5)}L${P(xa + 1)} ${P(ya)}L${P(xa + head + 1)} ${P(ya + 3.5)}M${P(xb - head - 1)} ${P(ya - 3.5)}L${P(xb - 1)} ${P(ya)}L${P(xb - head - 1)} ${P(ya + 3.5)}" style="fill:none;stroke:var(--muted);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round"/>`;
      math((xa + xb) / 2, osc.floor + 31, "\\Delta x", "var(--muted)", "middle", 14);
    }

    // ── grafen mot Δx ──
    {
      const gx = (v) => gr.x0 + (v / GXMAX) * (gr.x1 - gr.x0);
      const gy = (e) => gr.bot - (e / GEMAX) * (gr.bot - gr.top);
      const clamp = (y) => Math.max(gr.top - 30, Math.min(gr.bot + 30, y));
      s += `<defs><clipPath id="ob-gr"><rect x="${P(gr.x0)}" y="${P(gr.top - 2)}" width="${P(gr.x1 - gr.x0 + 4)}" height="${P(gr.bot - gr.top + 2)}"/></clipPath></defs>`;

      // hinder for merkene: punkter langs alt som er tegnet, og bokser for merker som er satt
      const obs = [];
      const cur = []; // den loddrette streken ved valgt Δx; verdimerket får ligge over den
      const boxes = [];
      const addPts = (pts, into = obs) => {
        for (let i = 0; i < pts.length; i++) {
          const [x1, y1] = pts[i];
          if (i > 0) {
            const [x0, y0] = pts[i - 1];
            const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
            for (let k = 1; k < n; k++) into.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
          }
          into.push([x1, y1]);
        }
      };
      const box = (x, y, src, size, anchor) => {
        const wl = mathLabels.width(src, size);
        const hh = size * 0.68;
        const x0 = anchor === "start" ? x : anchor === "end" ? x - wl : x - wl / 2;
        return { x0, x1: x0 + wl, y0: y - hh, y1: y + hh };
      };
      /** Hvor mye et merke i boksen b treffer: 0 er fritt. */
      const cost = (b, bounds, overCursor) => {
        if (b.x0 < bounds.x0 || b.x1 > bounds.x1 || b.y0 < bounds.y0 || b.y1 > bounds.y1) return 1e6;
        const pad = 2.5;
        const hit = ([px, py]) => px > b.x0 - pad && px < b.x1 + pad && py > b.y0 - pad && py < b.y1 + pad;
        let c = obs.filter(hit).length;
        if (!overCursor) c += cur.filter(hit).length;
        for (const o of boxes) if (b.x0 < o.x1 + 3 && b.x1 > o.x0 - 3 && b.y0 < o.y1 + 2 && b.y1 > o.y0 - 2) c += 100;
        return c;
      };
      const plotBounds = { x0: gr.x0 + 3, x1: w - 4, y0: gr.top - 8, y1: gr.bot - 3 };
      /** Det første frie stedet blant kandidatene, ellers det som treffer minst. */
      const place = (cands, src, color, size = 15, overCursor = false) => {
        let pick = cands[0];
        let best = Infinity;
        for (const c of cands) {
          const k = cost(box(c[0], c[1], src, size, c[2]), plotBounds, overCursor);
          if (k < best) {
            best = k;
            pick = c;
          }
          if (k === 0) break;
        }
        boxes.push(box(pick[0], pick[1], src, size, pick[2]));
        math(pick[0], pick[1], src, color, pick[2], size);
      };

      // aksene
      s += line(gr.x0, gr.bot, gr.x1 + 6, gr.bot, "stroke:var(--border-strong);stroke-width:1.2");
      s += line(gr.x0, gr.bot, gr.x0, gr.top - 8, "stroke:var(--border-strong);stroke-width:1.2");
      addPts([[gr.x0, gr.bot], [gr.x1 + 6, gr.bot]]);
      addPts([[gr.x0, gr.bot], [gr.x0, gr.top - 8]]);
      for (const v of [0.5, 1, 1.5, 2]) {
        s += line(gx(v), gr.bot, gx(v), gr.bot + 5, "stroke:var(--border-strong);stroke-width:1.2");
        s += text(gx(v), gr.bot + 15, plain(v, 1), "var(--muted)", "middle");
        s += line(gr.x0 - 5, gy(v), gr.x0, gy(v), "stroke:var(--border-strong);stroke-width:1.2");
        s += text(gr.x0 - 8, gy(v), plain(v, 1), "var(--muted)", "end");
      }
      s += text(gr.x0 - 6, gr.bot + 13, "0", "var(--muted)", "end");
      math(gr.x1 + 4, gr.bot + 34, "\\Delta x\\,/\\sqrt{\\hbar/m\\omega}", "var(--muted)", "end", 14);
      math(gr.x0, gr.top - 22, "E\\,/\\hbar\\omega", "var(--muted)", "middle", 14);
      boxes.push(box(gr.x0, gr.top - 22, "E\\,/\\hbar\\omega", 14, "middle"));

      // kurvene
      const NS = 400;
      const ds = Array.from({ length: NS + 1 }, (_, i) => 0.02 + ((GXMAX - 0.02) * i) / NS);
      const cV = ds.map((v) => [gx(v), clamp(gy(V(v)))]);
      const cT = ds.map((v) => [gx(v), clamp(gy(f.T(v)))]);
      const cH = ds.map((v) => [gx(v), clamp(gy(f.T(v) + V(v)))]);
      const inPlot = (pts) => pts.filter(([, y]) => y >= gr.top - 2 && y <= gr.bot);
      addPts(inPlot(cV));
      addPts(inPlot(cT));
      addPts(inPlot(cH));
      let g = "";
      g += line(gr.x0, gy(0.5), gr.x1, gy(0.5), "stroke:var(--muted);stroke-width:1.4;stroke-dasharray:4 4");
      addPts([[gr.x0, gy(0.5)], [gr.x1, gy(0.5)]]);
      g += poly(cV, "fill:none;stroke:var(--muted);stroke-width:1.6;stroke-linejoin:round");
      g += poly(cT, "fill:none;stroke:var(--muted);stroke-width:1.6;stroke-dasharray:6 4;stroke-linejoin:round");
      g += poly(cH, "fill:none;stroke:var(--accent);stroke-width:2.6;stroke-linejoin:round");
      s += `<g clip-path="url(#ob-gr)">${g}</g>`;

      // minimumet
      const mx = gx(f.dmin);
      const my = gy(Emin);
      s += `<circle cx="${P(mx)}" cy="${P(my)}" r="7.5" style="fill:none;stroke:var(--accent);stroke-width:1.6"/>`;
      addPts([[mx - 7, my], [mx + 7, my], [mx, my - 7], [mx, my + 7]]);

      // valgt Δx: loddrett strek og prikker
      const cx = gx(d);
      s += line(cx, gr.bot, cx, gr.top - 4, "stroke:var(--fg);stroke-width:1;stroke-dasharray:2 3;opacity:0.7");
      addPts([[cx, gr.bot], [cx, gr.top - 4]], cur);
      const dot = (e, color, r) => {
        if (gy(e) < gr.top - 1) return;
        s += `<circle cx="${P(cx)}" cy="${P(gy(e))}" r="${r}" style="fill:${color};stroke:var(--canvas-bg);stroke-width:1.5"/>`;
        addPts([[cx - r, gy(e) - r], [cx + r, gy(e) + r], [cx - r, gy(e) + r], [cx + r, gy(e) - r]]);
      };
      dot(Vd, "var(--muted)", 3.8);
      dot(T, "var(--muted)", 3.8);
      const over = gy(E) < gr.top - 1;
      const hy = over ? gr.top : gy(E);
      if (over) {
        s += `<path d="M${P(cx - 6)} ${P(gr.top + 4)}L${P(cx)} ${P(gr.top - 6)}L${P(cx + 6)} ${P(gr.top + 4)}Z" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5;stroke-linejoin:round"/>`;
        addPts([[cx - 7, gr.top - 7], [cx + 7, gr.top + 5]]);
      } else {
        dot(E, "var(--accent)", 4.8);
      }

      // verdien ved den aksentfargede prikken
      const valSrc = `\\langle H\\rangle = ${num(E)}\\,\\hbar\\omega`;
      const cands = [];
      const wv = mathLabels.width(valSrc, 15);
      // venstre kant fra cx + 10 (merket til høyre for prikken) til cx − 10 − wv (til venstre)
      const ts = d < f.dmin ? [0, 0.25, 0.5, 0.75, 1] : [1, 0.75, 0.5, 0.25, 0];
      const side = ts.map((t) => ["start", 10 - t * (wv + 20)]);
      if (over) {
        for (const dy of [14, 30]) for (const dx of [12, 26, 42, 60, 80]) cands.push([cx + dx, gr.top + dy, "start"]);
      }
      for (const dy of [-16, -26, -38, -52, -66, -80]) for (const [a, dx] of side) cands.push([cx + dx, hy + dy, a]);
      for (const dy of [18, 30]) for (const [a, dx] of side) cands.push([cx + dx, hy + dy, a]);
      for (const [a, dx] of side) cands.push([cx + dx, gr.top + 8, a]);
      place(cands, valSrc, "var(--accent)", 15, true);

      // ⟨T⟩: over halen, der den stiplede kurven er alene; ellers til venstre for den bratte delen
      const Tinv = (e) => (state.fam === "gauss" ? 1 / Math.sqrt(8 * e) : 1 / Math.sqrt(4 * e));
      const tC = [];
      for (const v of [1.6, 1.45, 1.75, 1.3, 1.15, 1.9]) tC.push([gx(v), gy(f.T(v)) - 15, "middle"]);
      for (const e of [1.9, 1.6, 1.3]) tC.push([gx(Tinv(e)) - 8, gy(e), "end"]);
      place(tC, "\\langle T\\rangle", "var(--muted)", 15);

      // ⟨V⟩: under og til høyre for kurven
      const vC = [];
      for (const v of [1.55, 1.3, 1.75, 1.1]) vC.push([gx(v) + 9, gy(V(v)) + 13, "start"]);
      place(vC, "\\langle V\\rangle", "var(--muted)", 15);

      // E₀
      const eC = [
        [gr.x1, gy(0.5) - 14, "end"],
        [gr.x1 - 16, gy(0.5) - 14, "end"],
        [gr.x1, gy(0.5) + 14, "end"],
        [gr.x0 + 8, gy(0.5) - 14, "start"],
        [gx(1.3), gy(0.5) - 14, "middle"],
      ];
      place(eC, "E_0", "var(--muted)", 14);
    }

    const famName = state.fam === "gauss" ? "Gaussfunksjonen" : "Eksponentialfunksjonen med spiss i midten";
    stage.setAttribute(
      "aria-label",
      `${famName} har bredden Δx = ${plain(d)}. ⟨H⟩ = ${plain(E)} ħω, ⟨T⟩ = ${plain(T)} ħω og ⟨V⟩ = ${plain(Vd)} ħω. ` +
        `Minimumet er ${plain(Emin)} ħω ved Δx = ${plain(f.dmin)}; grunntilstandsenergien er E₀ = 0,50 ħω.`,
    );
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(H)}" aria-hidden="true" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  onResize(render);
  render();
}
