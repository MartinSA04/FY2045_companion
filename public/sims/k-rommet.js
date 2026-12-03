/**
 * Tilstander i k-rommet, for FY2045, modulen «Tredimensjonal boks».
 *
 * En fri partikkel i en boks med sider L (vegger, ψ = 0 på veggene) har bølgevektorene
 *   k = (π/L)(n_x, n_y, n_z),  n_i = 1, 2, 3, …
 * i én, to eller tre dimensjoner. Hver tilstand er ett punkt i k-rommet.
 * Venstre (eller øverst): punktene, med området |k| ≤ k(E) tonet: et linjestykke i 1D, en kvart sirkel
 * i 2D og en åttendedels kule i 3D. Punktene innenfor er tilstandene med energi under E.
 * Høyre (eller nederst): antall tilstander per volum, N/V, mot energien. Trappen er det eksakte
 * antallet punkter, kurven er formelen k/π, k²/4π eller k³/6π² (V er L, L² eller L³).
 *
 * Enheter: k̃ = kL₀/π for boksen L₀ man starter med, k̃ ≤ 3. Med boksen L = ℓL₀ er punktene k̃ = n/ℓ,
 * og N/V er telt opp og delt på ℓ^d. Energien er E ∝ k̃².
 *
 * Laget for skjermen på en datamaskin: k-rommet og grafen side om side i høyden fra propen `height`.
 * Er scenen smalere enn WIDE_MIN, står k-rommet over grafen, og scenen setter sin egen høyde.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const TXT = (color = "var(--fg)", size = "var(--text-sm)") =>
  `font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}`;
const WIDE_MIN = 600;
const KMAX = 3; // k̃ ved den høyeste energien
const ELL = [1, 1.5, 2, 3, 4];
const ELL_LABEL = ["L", "1,5L", "2L", "3L", "4L"];
const ELL_TEX = ["L", "1{,}5L", "2L", "3L", "4L"];
const ESTEPS = 60;
const C30 = Math.cos(Math.PI / 6);
const S30 = 0.5;

/** Antall punkter n ∈ {1, 2, …}^d med |n| ≤ R. */
function count(d, R) {
  const M = Math.floor(R);
  if (d === 1) return M;
  let c = 0;
  if (d === 2) {
    for (let a = 1; a <= M; a++) c += Math.max(0, Math.floor(Math.sqrt(Math.max(0, R * R - a * a))));
    return c;
  }
  for (let a = 1; a <= M; a++)
    for (let b = 1; b <= M; b++) {
      const q = R * R - a * a - b * b;
      if (q >= 1) c += Math.floor(Math.sqrt(q));
    }
  return c;
}
/** Formelen for N/V, k̃ i enheter av π/L₀. */
const smooth = (d, k) => (d === 1 ? k : d === 2 ? (Math.PI * k * k) / 4 : (Math.PI * k ** 3) / 6);
const FORMULA = { 1: "N/V = k/\\pi", 2: "N/V = k^2/4\\pi", 3: "N/V = k^3/6\\pi^2" };

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { d: 2, ei: 30, li: 0 };

  // ── kontroller ──
  const wrap = document.createElement("div");
  wrap.style.cssText = "display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;width:100%";
  const group = document.createElement("div");
  group.style.cssText = "display:flex;gap:6px";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Antall dimensjoner");
  const dbtn = [1, 2, 3].map((d) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.textContent = `${d}D`;
    b.addEventListener("click", () => { state.d = d; sync(); render(); }, { signal });
    group.append(b);
    return b;
  });
  function slider(name, max, value, aria, onInput) {
    const label = document.createElement("label");
    const out = document.createElement("output");
    const input = document.createElement("input");
    input.type = "range";
    input.min = "0";
    input.max = String(max);
    input.step = "1";
    input.value = String(value);
    input.setAttribute("aria-label", aria);
    const nameEl = document.createElement("span");
    nameEl.innerHTML = name === "E" ? tex("E") : name;
    label.append(nameEl, " ", out, input);
    input.addEventListener("input", () => onInput(Number(input.value)), { signal });
    return { label, out, input };
  }
  const es = slider("E", ESTEPS, state.ei, "Energien E", (v) => { state.ei = v; sync(); render(); });
  const ls = slider("Boksen", ELL.length - 1, state.li, "Størrelsen på boksen", (v) => { state.li = v; sync(); render(); });
  wrap.append(group, es.label, ls.label);
  controls.append(wrap);
  function sync() {
    dbtn.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === state.d)));
    es.out.textContent = "";
    ls.out.innerHTML = tex(ELL_TEX[state.li]);
  }
  sync();

  function render() {
    const { w, h: hProp } = getSize();
    if (w < 60) return;
    mathLabels.clear();
    // Matematikken settes med KaTeX, med samme glorie som SVG-tekstene.
    const math = (x, y, t, color = "var(--fg)", anchor = "middle", size = 14) =>
      mathLabels.add(x, y, t, { color, anchor, size, halo: true });
    const wide = w >= WIDE_MIN;
    const { d } = state;
    const ell = ELL[state.li];
    const ef = state.ei / ESTEPS; // E/E_max
    const k = KMAX * Math.sqrt(ef); // k̃
    const R = k * ell; // radius i n-rommet
    const panel = wide ? Math.min(hProp - 40, (w - 40) / 2) : Math.min(w - 20, 340);
    const h = wide ? hProp : panel * 2 + 44;
    stage.style.height = stage.style.minHeight = h + "px";
    let svg = "";
    const text = (x, y, t, style, anchor = "middle") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="${style}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) =>
      `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const arrowHead = (x1, y1, x2, y2, color) => {
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      return `<path d="M${P(x2)} ${P(y2)}L${P(x2 - ux * 8 - uy * 4)} ${P(y2 - uy * 8 + ux * 4)}L${P(x2 - ux * 8 + uy * 4)} ${P(y2 - uy * 8 - ux * 4)}Z" style="fill:${color}"/>`;
    };
    const kname = (i) => `k_${"xyz"[i]}`;

    // ── k-rommet ──
    const kx0 = 10;
    const ky0 = wide ? 30 : 30;
    svg += text(kx0, 14, "k-rommet", TXT("var(--muted)"), "start");
    const nmax = Math.ceil(KMAX * ell - 1e-9);
    if (d === 1) {
      const x0 = kx0 + 20;
      const s = (panel - 50) / (KMAX * 1.08);
      const y = ky0 + panel / 2;
      svg += line(x0, y, x0 + s * KMAX * 1.08, y, "stroke:var(--fg);stroke-width:1.4") + arrowHead(x0, y, x0 + s * KMAX * 1.08 + 2, y, "var(--fg)");
      math(x0 + s * KMAX * 1.08, y + 22, kname(0), "var(--fg)", "end");
      svg += line(x0, y, x0 + s * k, y, "stroke:var(--accent);stroke-width:7;stroke-linecap:round;opacity:0.35");
      for (let n = 1; n <= nmax; n++) {
        const kk = n / ell;
        const inside = n <= R + 1e-9;
        svg += `<circle cx="${P(x0 + s * kk)}" cy="${P(y)}" r="${inside ? 4 : 3}" style="fill:${inside ? "var(--accent)" : "var(--muted)"};opacity:${inside ? 1 : 0.6}"/>`;
      }
      math(x0 + s * k, y - 18, "k", "var(--accent)");
      math(x0, y + 22, "0", "var(--muted)", "middle", 12);
    } else if (d === 2) {
      const x0 = kx0 + 26;
      const y0 = ky0 + panel - 26;
      const s = (panel - 50) / (KMAX * 1.05);
      svg += line(x0, y0, x0 + s * KMAX * 1.05, y0, "stroke:var(--fg);stroke-width:1.4") + arrowHead(x0, y0, x0 + s * KMAX * 1.05 + 2, y0, "var(--fg)");
      svg += line(x0, y0, x0, y0 - s * KMAX * 1.05, "stroke:var(--fg);stroke-width:1.4") + arrowHead(x0, y0, x0, y0 - s * KMAX * 1.05 - 2, "var(--fg)");
      math(x0 + s * KMAX * 1.05, y0 + 18, kname(0), "var(--fg)", "end");
      math(x0 - 14, y0 - s * KMAX * 1.05 + 6, kname(1), "var(--fg)", "end");
      if (k > 0) svg += `<path d="M${P(x0)} ${P(y0)}L${P(x0 + s * k)} ${P(y0)}A${P(s * k)} ${P(s * k)} 0 0 0 ${P(x0)} ${P(y0 - s * k)}Z" style="fill:var(--accent);fill-opacity:0.16;stroke:var(--accent);stroke-width:2"/>`;
      const rr = Math.max(1.4, Math.min(4, (s / ell) * 0.22));
      for (let a = 1; a <= nmax; a++)
        for (let b = 1; b <= nmax; b++) {
          const inside = a * a + b * b <= R * R + 1e-9;
          svg += `<circle cx="${P(x0 + (s * a) / ell)}" cy="${P(y0 - (s * b) / ell)}" r="${P(inside ? rr + 0.6 : rr)}" style="fill:${inside ? "var(--accent)" : "var(--muted)"};opacity:${inside ? 1 : 0.55}"/>`;
        }
      // Avstanden mellom punktene.
      svg += line(x0 + s / ell, y0 + 10, x0 + (2 * s) / ell, y0 + 10, "stroke:var(--muted);stroke-width:1.2");
      math(x0 + (1.5 * s) / ell, y0 + 22, `\\pi/${ELL_TEX[state.li]}`, "var(--muted)", "middle", 12);
      if (k > 0.15) math(x0 + s * k * 0.74 + 6, y0 - s * k * 0.74 - 8, "k", "var(--accent)", "start");
    } else {
      const s = (panel - 40) / (KMAX * 2.05);
      const cx = kx0 + panel / 2 + 4;
      const cy = ky0 + panel / 2 + s * KMAX * 0.45;
      const pr = (x, y, z) => [cx + (y - x) * C30 * s, cy + (x + y) * S30 * s - z * s];
      const ax = (v, i) => {
        const e = [0, 0, 0];
        e[i] = KMAX * 1.12;
        const [x2, y2] = pr(...e);
        const e2 = [0, 0, 0];
        e2[i] = KMAX * 1.12 + 0.12;
        const [x3, y3] = pr(...e2);
        svg += line(cx, cy, x2, y2, "stroke:var(--fg);stroke-width:1.4") + arrowHead(cx, cy, x3, y3, "var(--fg)");
        const e4 = [0, 0, 0];
        e4[i] = KMAX * 1.12 + 0.42;
        const [x4, y4] = pr(...e4);
        math(x4, y4, kname(i), "var(--fg)");
      };
      // Åttendedelen av kula: tre kvarte sirkler i koordinatplanene.
      const arc = (i, j) => {
        let dd = "";
        for (let t = 0; t <= 24; t++) {
          const a = (t / 24) * (Math.PI / 2);
          const e = [0, 0, 0];
          e[i] = k * Math.cos(a);
          e[j] = k * Math.sin(a);
          const [x, y] = pr(...e);
          dd += `${t ? "L" : "M"}${P(x)} ${P(y)}`;
        }
        return dd;
      };
      // Punktene, de bakerste først.
      const pts = [];
      for (let a = 1; a <= nmax; a++)
        for (let b = 1; b <= nmax; b++)
          for (let c = 1; c <= nmax; c++) pts.push([a, b, c]);
      pts.sort((p, q) => p[0] + p[1] - p[2] - (q[0] + q[1] - q[2]));
      const rr = Math.max(1.1, Math.min(3.4, (s / ell) * 0.2));
      let outside = "";
      let inside = "";
      for (const [a, b, c] of pts) {
        const [x, y] = pr(a / ell, b / ell, c / ell);
        const inn = a * a + b * b + c * c <= R * R + 1e-9;
        if (inn) inside += `<circle cx="${P(x)}" cy="${P(y)}" r="${P(rr + 0.5)}"/>`;
        else outside += `<circle cx="${P(x)}" cy="${P(y)}" r="${P(rr)}"/>`;
      }
      svg += `<g style="fill:var(--muted);opacity:0.35">${outside}</g>`;
      if (k > 0) {
        // Flaten av åttendedelen tonet: området mellom de tre buene.
        const [ax0, ay0] = pr(k, 0, 0);
        let dd = `M${P(ax0)} ${P(ay0)}`;
        for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) dd += arc(i, j).replace(/^M[^L]*/, "");
        svg += `<path d="${dd}Z" style="fill:var(--accent);fill-opacity:0.12"/>`;
      }
      svg += `<g style="fill:var(--accent)">${inside}</g>`;
      ax(0, 0);
      ax(0, 1);
      ax(0, 2);
      if (k > 0) for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) svg += `<path d="${arc(i, j)}" style="fill:none;stroke:var(--accent);stroke-width:2"/>`;
    }

    // ── grafen ──
    const gx = wide ? panel + 40 + 44 : 54;
    const gy = wide ? 30 : panel + 60;
    const gw = (wide ? w - gx - 16 : w - gx - 16);
    const gh = panel - 60;
    const yTop = smooth(d, KMAX) * 1.08;
    const X = (e) => gx + e * gw;
    const Y = (n) => gy + gh - (n / yTop) * gh;
    svg += text(gx - 44, gy - 16 + 2, "Antall tilstander per volum", TXT("var(--muted)"), "start");
    svg += line(gx, gy + gh, gx + gw + 6, gy + gh, "stroke:var(--fg);stroke-width:1.4") + arrowHead(gx, gy + gh, gx + gw + 8, gy + gh, "var(--fg)");
    svg += line(gx, gy + gh, gx, gy - 6, "stroke:var(--fg);stroke-width:1.4") + arrowHead(gx, gy + gh, gx, gy - 8, "var(--fg)");
    math(gx + gw, gy + gh + 18, "E", "var(--fg)", "end");
    math(gx - 10, gy + 8, "N/V", "var(--fg)", "end");
    // Kurven.
    let dc = "";
    for (let i = 0; i <= 120; i++) {
      const e = i / 120;
      dc += `${i ? "L" : "M"}${P(X(e))} ${P(Y(smooth(d, KMAX * Math.sqrt(e))))}`;
    }
    svg += `<path d="${dc}" style="fill:none;stroke:var(--muted);stroke-width:2;stroke-dasharray:6 5"/>`;
    // Trappen: eksakt antall per volum.
    let ds = "";
    const NS = 400;
    let prev = null;
    for (let i = 0; i <= NS; i++) {
      const e = i / NS;
      const n = count(d, KMAX * Math.sqrt(e) * ell) / ell ** d;
      if (prev === null) ds += `M${P(X(e))} ${P(Y(n))}`;
      else if (n !== prev) ds += `L${P(X(e))} ${P(Y(prev))}L${P(X(e))} ${P(Y(n))}`;
      prev = n;
    }
    ds += `L${P(X(1))} ${P(Y(prev))}`;
    svg += `<path d="${ds}" style="fill:none;stroke:var(--accent);stroke-width:2.2"/>`;
    // Energien som er valgt.
    svg += line(X(ef), gy, X(ef), gy + gh, "stroke:var(--accent);stroke-width:1;stroke-dasharray:3 4;opacity:0.8");
    const nNow = count(d, R) / ell ** d;
    svg += `<circle cx="${P(X(ef))}" cy="${P(Y(nNow))}" r="4.5" style="fill:var(--accent)"/>`;
    math(gx + 10, gy + 10, FORMULA[d], "var(--muted)", "start", 12);
    svg += text(gx + 10, gy + 30, "trapp: punktene telt", TXT("var(--accent)", "var(--text-xs)"), "start");

    const aria = `${d} dimensjoner, boksen ${ELL_LABEL[state.li]}. ${count(d, R)} tilstander har energi under den valgte energien.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${svg}</svg>`;
  }

  onResize(render);
  render();
}
