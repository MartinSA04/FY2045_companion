/**
 * Én dreieimpuls om gangen, for FY2045, modulen «Addisjon av dreieimpulser».
 *
 * Leseren legger til dreieimpulser med kvantetall ½ eller 1, én etter én (høyst seks). Kolonne k
 * viser de mulige kvantetallene j for summen av de k første, på en felles j-akse oppover. Hver
 * mulig j har én prikk per stige med den j-en, og linjene viser hvilken j i forrige kolonne hver
 * stige kommer fra: regelen for to dreieimpulser, j = |j' − a|, …, j' + a, brukt på hver av dem.
 * Under hver kolonne står antall tilstander, Σ(2j + 1) over prikkene, som er produktet av (2a + 1).
 * Den siste kolonnen er summen av alt som er lagt til, og er tegnet sterkest.
 *
 * Laget for skjermen på en datamaskin; på en telefon blir kolonnene smalere og prikkene mindre.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const TXT = (color = "var(--fg)", size = "var(--text-sm)") =>
  `font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}`;
const MAXN = 6;

export const usesMath = true;

/** Et halvtall som TeX: \tfrac{1}{2}, 2. */
function halfTex(x) {
  const t = Math.round(2 * Math.abs(x));
  return t % 2 ? `\\tfrac{${t}}{2}` : `${t / 2}`;
}
/** Det samme som tekst, til aria-etiketter. */
function half(x) {
  const t = Math.round(2 * Math.abs(x));
  return t % 2 ? `${t}/2` : `${t / 2}`;
}

/** Kolonnene: for hver k en Map fra 2j til antall stiger, og hvilke 2j' i forrige kolonne som gir hver 2j. */
function columns(adds) {
  const cols = [];
  let prev = null;
  for (const a of adds) {
    const A = Math.round(2 * a);
    const cur = new Map();
    const from = new Map();
    if (!prev) {
      cur.set(A, 1);
    } else {
      for (const [J, n] of prev) {
        for (let K = Math.abs(J - A); K <= J + A; K += 2) {
          cur.set(K, (cur.get(K) || 0) + n);
          if (!from.has(K)) from.set(K, []);
          from.get(K).push(J);
        }
      }
    }
    cols.push({ a, cur, from });
    prev = cur;
  }
  return cols;
}

export default function init({ stage, controls, getSize, onResize, signal, tex, mathLabels }) {
  const T = tex;
  const state = { adds: [0.5, 0.5] };

  // ── kontroller ──
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Dreieimpulsene som legges sammen");
  const btn = (label, onClick) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = label;
    b.addEventListener("click", onClick, { signal });
    row.append(b);
    return b;
  };
  const addHalf = btn(`Legg til ${T("\\tfrac12")}`, () => { if (state.adds.length < MAXN) state.adds.push(0.5); update(); });
  const addOne = btn("Legg til 1", () => { if (state.adds.length < MAXN) state.adds.push(1); update(); });
  const pop = btn("Fjern siste", () => { if (state.adds.length > 1) state.adds.pop(); update(); });
  const clear = btn("Start på nytt", () => { state.adds = [0.5]; update(); });
  controls.append(row);
  function update() {
    const full = state.adds.length >= MAXN;
    addHalf.disabled = full;
    addOne.disabled = full;
    pop.disabled = state.adds.length <= 1;
    clear.disabled = state.adds.length <= 1 && state.adds[0] === 0.5;
    render();
  }

  // ── tegning ──
  function render() {
    const { w, h } = getSize();
    if (w < 60) return;
    const narrow = w < 600;
    stage.style.height = stage.style.minHeight = h + "px";
    const cols = columns(state.adds);
    const N = cols.length;
    const top2J = Math.max(4, Math.round(2 * state.adds.reduce((s, a) => s + a, 0)));
    const axisW = narrow ? 40 : 56;
    const colW = Math.min(150, (w - axisW - 8) / MAXN);
    const x0 = axisW + 4;
    const colX = (k) => x0 + colW * (k + 0.5);
    const yTop = 66;
    const yBot = h - 44;
    const y = (J2) => yBot - (J2 / top2J) * (yBot - yTop);
    const r = narrow ? 3.6 : 5;
    const sp = r * 2.5;
    const perRow = narrow ? 4 : 5;

    let svg = "";
    const text = (x, yy, t, style, anchor = "middle") =>
      `<text x="${P(x)}" y="${P(yy)}" text-anchor="${anchor}" dominant-baseline="middle" style="${style}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) =>
      `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const XS = narrow ? "11px" : "var(--text-xs)";
    const SM = narrow ? "12px" : "var(--text-sm)";

    // j-aksen med en strek for hver halvdel.
    // Etikettene med matematikk legges i api.mathLabels over SVG-en.
    mathLabels.clear();
    const label = (x, yy, src, { px = 15, color = "var(--fg)", anchor = "middle" } = {}) =>
      mathLabels.add(x, yy, src, { size: px, color, anchor });
    const LPX = narrow ? 13 : 15;
    label(8, yTop - 30, "j", { px: LPX + 2, color: "var(--muted)", anchor: "start" });
    for (let J2 = 0; J2 <= top2J; J2++) {
      const yy = y(J2);
      const whole = J2 % 2 === 0;
      svg += line(axisW - 6, yy, w - 4, yy, `stroke:var(--border);stroke-width:1;stroke-dasharray:${whole ? "2 4" : "1 6"};opacity:${whole ? 1 : 0.7}`);
      if (top2J <= 8 || whole) label(axisW - 10, yy, halfTex(J2 / 2), { px: LPX, color: "var(--muted)", anchor: "end" });
    }

    // Klyngene av prikker: plassen til hver klynge, så linjene kan gå mellom kantene.
    const cluster = (n) => {
      const cols_ = Math.min(n, perRow);
      const rows = Math.ceil(n / perRow);
      return { wd: (cols_ - 1) * sp + 2 * r, ht: (rows - 1) * sp + 2 * r, cols_, rows };
    };
    // Linjene først, bak prikkene.
    cols.forEach((c, k) => {
      if (k === 0) return;
      const last = k === N - 1;
      for (const [K, srcs] of c.from) {
        const cb = cluster(c.cur.get(K));
        for (const J of srcs) {
          const ca = cluster(cols[k - 1].cur.get(J));
          svg += line(colX(k - 1) + ca.wd / 2 + 4, y(J), colX(k) - cb.wd / 2 - 4, y(K),
            `stroke:${last ? "var(--muted)" : "var(--border-strong)"};stroke-width:${last ? 1.4 : 1.1}`);
        }
      }
    });
    // Prikkene, overskriftene og antall tilstander.
    cols.forEach((c, k) => {
      const last = k === N - 1;
      const x = colX(k);
      const fill = last ? "var(--accent)" : "var(--muted)";
      for (const [K, n] of c.cur) {
        const cb = cluster(n);
        for (let i = 0; i < n; i++) {
          const ci = i % perRow;
          const ri = Math.floor(i / perRow);
          const inRow = ri === cb.rows - 1 ? n - ri * perRow : perRow;
          const cx = x - ((Math.min(inRow, perRow) - 1) * sp) / 2 + ci * sp;
          const cy = y(K) - ((cb.rows - 1) * sp) / 2 + ri * sp;
          svg += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${r}" style="fill:${fill};stroke:var(--canvas-bg);stroke-width:1"/>`;
        }
      }
      // Hva som ble lagt til.
      const added = k === 0 ? halfTex(c.a) : `+${halfTex(c.a)}`;
      svg += `<rect x="${P(x - (narrow ? 22 : 28))}" y="${P(yTop - 54)}" width="${narrow ? 44 : 56}" height="${narrow ? 28 : 32}" rx="${narrow ? 14 : 16}" style="fill:var(--bg-elevated);stroke:${last ? "var(--accent)" : "var(--border-strong)"};stroke-width:${last ? 2 : 1.2}"/>`;
      label(x, yTop - 54 + (narrow ? 14 : 16), added, { px: LPX + 1 });
      // Antall tilstander.
      let count = 0;
      for (const [K, n] of c.cur) count += n * (K + 1);
      svg += text(x, h - 18, colW < 100 ? `${count}` : `${count} tilstander`, TXT(last ? "var(--fg)" : "var(--muted)", XS) + (last ? ";font-weight:700" : ""));
    });
    // Tomme plasser for det som ennå kan legges til.
    for (let k = N; k < MAXN; k++) {
      const x = colX(k);
      svg += `<rect x="${P(x - (narrow ? 22 : 28))}" y="${P(yTop - 54)}" width="${narrow ? 44 : 56}" height="${narrow ? 28 : 32}" rx="${narrow ? 14 : 16}" style="fill:none;stroke:var(--border);stroke-width:1;stroke-dasharray:3 3"/>`;
    }

    const last = cols[N - 1];
    const js = [...last.cur.entries()].sort((a, b) => b[0] - a[0]).map(([K, n]) => `${half(K / 2)}${n > 1 ? ` (${n} stiger)` : ""}`);
    const aria = `Lagt sammen: ${state.adds.map(half).join(", ")}. Mulige j: ${js.join(", ")}.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${svg}</svg>`;
  }

  onResize(render);
  update();
}
