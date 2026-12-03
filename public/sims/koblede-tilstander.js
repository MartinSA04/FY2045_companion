/**
 * Produkttilstander og koblede tilstander, for FY2045, modulen «Addisjon av dreieimpulser».
 *
 * To dreieimpulser med kvantetall j₁ og j₂ legges sammen. På den ene siden står de
 * (2j₁ + 1)(2j₂ + 1) produkttilstandene |m₁, m₂⟩, i rader etter m = m₁ + m₂ og vannrett etter
 * m₁ − m₂, så rutenettet av (m₁, m₂) står dreid 45°. På den andre siden står de koblede tilstandene
 * |j, m⟩ som stiger, én kolonne for hver j fra j₁ + j₂ ned til |j₁ − j₂|, med J₋ mellom trinnene og
 * en stiplet ⊥ fra toppen av hver ny stige til trinnene ved siden av. Radene ligger i samme høyde på
 * begge sider.
 *
 * Leseren klikker (eller trykker Enter på) en tilstand. Tilstandene i samme rad på den andre siden får
 * koeffisienten sin som etikett, fyllingen viser C² og fargen fortegnet (aksentfarge +, cyan −).
 * Det som laget et valgt trinn, J₋-pila, ⊥-linja eller produkttilstanden på toppen, utheves.
 * Clebsch–Gordan-koeffisientene regnes med Racahs formel, med fortegnskonvensjonen i tabellene
 * (koeffisienten med m₁ = j₁ er positiv i toppen av hver stige).
 *
 * Matematikken settes med KaTeX (`usesMath`): brikker, linjer og piler er SVG, og etikettene legges
 * i api.mathLabels over tegningen. Brikkene er så brede som etikettene, målt med mathLabels.width.
 *
 * Laget for skjermen på en datamaskin: de to sidene ved siden av hverandre i høyden fra propen
 * `height`. Er scenen smalere enn WIDE_MIN, står produkttilstandene over stigene, og scenen setter sin
 * egen høyde.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, tex }.
 */

export const usesMath = true;

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const WIDE_MIN = 600;
const POS = "var(--accent)";
const NEG = "var(--cyan)";
const J1S = [0.5, 1, 1.5, 2];
const J2S = [0.5, 1];

// ── tall og brøker ──
const fact = (n) => {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
};
const I = (x) => Math.round(x);
/** ⟨j₁ m₁ j₂ m₂ | j m⟩ med Racahs formel. */
function cg(j1, m1, j2, m2, j, m) {
  if (Math.abs(m1 + m2 - m) > 1e-9) return 0;
  if (j < Math.abs(j1 - j2) - 1e-9 || j > j1 + j2 + 1e-9) return 0;
  if (Math.abs(m1) > j1 || Math.abs(m2) > j2 || Math.abs(m) > j) return 0;
  const pre = Math.sqrt(
    ((2 * j + 1) * fact(I(j + j1 - j2)) * fact(I(j - j1 + j2)) * fact(I(j1 + j2 - j))) / fact(I(j1 + j2 + j + 1)),
  );
  const pre2 = Math.sqrt(
    fact(I(j + m)) * fact(I(j - m)) * fact(I(j1 - m1)) * fact(I(j1 + m1)) * fact(I(j2 - m2)) * fact(I(j2 + m2)),
  );
  let s = 0;
  for (let k = 0; k <= 40; k++) {
    const a = [k, I(j1 + j2 - j) - k, I(j1 - m1) - k, I(j2 + m2) - k, I(j - j2 + m1) + k, I(j - j1 - m2) + k];
    if (a.some((x) => x < 0)) continue;
    s += (k % 2 ? -1 : 1) / a.reduce((p, x) => p * fact(x), 1);
  }
  return pre * pre2 * s;
}
/** Et kvadrat som brøk p/q (q ≤ 200). */
function frac(x) {
  for (let q = 1; q <= 200; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9) return [p, q];
  }
  return [Math.round(x * 1000), 1000];
}
const isqrt = (n) => {
  const r = Math.round(Math.sqrt(n));
  return r * r === n ? r : null;
};
/** |c| som TeX, i formen modulen og eksamen bruker: 1/√2, √3/2, 2/√5, √(2/3). */
function magTex(c) {
  const [p, q] = frac(c * c);
  if (p === 0) return "0";
  if (p === q) return "1";
  const a = isqrt(p);
  const b = isqrt(q);
  if (a === null && b === null) return `\\sqrt{\\tfrac{${p}}{${q}}}`;
  const num = a === null ? `\\sqrt{${p}}` : String(a);
  const den = b === null ? `\\sqrt{${q}}` : String(b);
  return `\\tfrac{${num}}{${den}}`;
}
/** Et halvtall som TeX: \tfrac{1}{2}, -\tfrac{3}{2}, 2. */
function halfTex(x) {
  const t = Math.round(2 * Math.abs(x));
  const s = x < -1e-9 ? "-" : "";
  return t % 2 ? `${s}\\tfrac{${t}}{2}` : `${s}${t / 2}`;
}
/** Det samme som tekst, til aria-etiketter. */
function half(x) {
  const t = Math.round(2 * Math.abs(x));
  const s = x < -1e-9 ? "−" : "";
  return t % 2 ? `${s}${t}/2` : `${s}${t / 2}`;
}
const ARROW = (m) => (m > 0 ? "\\uparrow" : "\\downarrow");

export default function init({ stage, controls, getSize, onResize, signal, tex, mathLabels }) {
  const T = tex;
  const ML = mathLabels;
  const state = { j1: 0.5, j2: 0.5, sel: { side: "J", j: 1, m: 0 } };
  const texWidth = (src, px) => ML.width(src, px);

  // ── kontroller ──
  function slider(nameTex, values, value, aria, onInput) {
    const label = document.createElement("label");
    const name = document.createElement("span");
    name.innerHTML = T(nameTex);
    const out = document.createElement("output");
    const input = document.createElement("input");
    input.type = "range";
    input.min = "0";
    input.max = String(values.length - 1);
    input.step = "1";
    input.value = String(values.indexOf(value));
    input.setAttribute("aria-label", aria);
    label.append(name, " ", out, input);
    input.addEventListener("input", () => onInput(values[Number(input.value)]), { signal });
    return { label, out, input };
  }
  const s1 = slider("j_1", J1S, state.j1, "Kvantetallet j₁ til den første dreieimpulsen", (v) => {
    state.j1 = v;
    reset();
  });
  const s2 = slider("j_2", J2S, state.j2, "Kvantetallet j₂ til den andre dreieimpulsen", (v) => {
    state.j2 = v;
    reset();
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;width:100%";
  row.append(s1.label, s2.label);
  controls.append(row);
  function sync() {
    s1.out.innerHTML = T(halfTex(state.j1));
    s2.out.innerHTML = T(halfTex(state.j2));
    s1.input.value = String(J1S.indexOf(state.j1));
    s2.input.value = String(J2S.indexOf(state.j2));
  }
  function reset() {
    const J = state.j1 + state.j2;
    state.sel = { side: "J", j: J, m: J - 1 };
    sync();
    render();
  }
  sync();

  // ── tilstandene ──
  function model() {
    const { j1, j2 } = state;
    const M = j1 + j2;
    const spins = j1 === 0.5 && j2 === 0.5;
    const prod = [];
    for (let m1 = j1; m1 >= -j1 - 1e-9; m1--) {
      for (let m2 = j2; m2 >= -j2 - 1e-9; m2--) prod.push({ m1, m2, m: m1 + m2 });
    }
    const js = [];
    for (let j = M; j >= Math.abs(j1 - j2) - 1e-9; j--) js.push(j);
    const ms = [];
    for (let m = M; m >= -M - 1e-9; m--) ms.push(m);
    // \lvert, så et minus først i ketten er et fortegn og ikke en minusoperasjon.
    const pTex = (s) => (spins ? `\\lvert{${ARROW(s.m1)}${ARROW(s.m2)}}\\rangle` : `\\lvert ${halfTex(s.m1)}, ${halfTex(s.m2)}\\rangle`);
    const pText = (s) => (spins ? `|${s.m1 > 0 ? "↑" : "↓"}${s.m2 > 0 ? "↑" : "↓"}⟩` : `m₁ = ${half(s.m1)} og m₂ = ${half(s.m2)}`);
    const jTex = (j, m) => `\\lvert ${halfTex(j)}, ${halfTex(m)}\\rangle`;
    return { j1, j2, M, spins, prod, js, ms, pTex, pText, jTex };
  }
  const same = (a, b) => Math.abs(a - b) < 1e-9;

  // ── tegning ──
  function render() {
    const { w, h: hProp } = getSize();
    if (w < 60) return;
    const wide = w >= WIDE_MIN;
    ML.clear();
    const { j1, j2, M, spins, prod, js, ms, pTex, pText, jTex } = model();
    const nRows = ms.length;

    // Skriftstørrelse og brikkebredde: så stor som bredden og høyden tillater.
    const gap = 26;
    const readY = 22;
    const headY = 56;
    let fs = nRows <= 3 ? 19 : 16;
    let L;
    for (;;) {
      const sfs = Math.max(11, fs - 2);
      const chipH = Math.round(fs * 2.2);
      const pw = Math.max(...prod.map((s) => texWidth(pTex(s), fs))) + 18;
      const jw = Math.max(...js.map((j) => texWidth(jTex(j, -j), fs))) + 18;
      const labW = Math.max(...ms.map((m) => texWidth(`m = ${halfTex(m)}`, sfs))) + 16;
      const dx = (pw + 10) / 2;
      const prodW = 2 * M * dx + pw;
      const ladW = js.length * (jw + 18);
      const rowMin = chipH + sfs + 14; // brikke + etiketten over
      let ok;
      let h;
      let rowH;
      let top1;
      let top2;
      if (wide) {
        h = hProp;
        const first = headY + 30 + sfs + 12 + chipH / 2;
        const span = h - 10 - chipH / 2 - first;
        rowH = nRows > 1 ? Math.min(nRows <= 3 ? 100 : 78, span / (nRows - 1)) : 0;
        const used = (nRows - 1) * rowH;
        top1 = top2 = first + Math.max(0, (span - used) / 2) * 0.35;
        ok = labW + prodW + gap + ladW <= w - 6 && (nRows === 1 || rowH >= rowMin);
      } else {
        rowH = Math.max(rowMin, Math.min(60, rowMin + 6));
        top1 = headY + 18 + sfs + 12 + chipH / 2;
        const block = (nRows - 1) * rowH + chipH / 2;
        top2 = top1 + block + 86 + sfs + 12;
        h = top2 + block + 14;
        ok = labW + Math.max(prodW, ladW) <= w - 4;
      }
      L = { sfs, chipH, pw, jw, labW, dx, prodW, ladW, h, rowH, top1, top2 };
      if (ok || fs <= 10) break;
      fs -= 0.5;
    }
    const { sfs, chipH, pw, jw, labW, dx, prodW, ladW, h, rowH, top1, top2 } = L;
    stage.style.height = stage.style.minHeight = h + "px";
    const yRow = (m, top) => top + (M - m) * rowH;

    // Panelenes plass.
    let pcx; // midten av produktrutenettet
    let lx0; // venstre kant av stigene
    if (wide) {
      const free = w - labW - prodW - gap - ladW;
      pcx = labW + Math.max(0, free * 0.25) + prodW / 2;
      lx0 = pcx + prodW / 2 + gap + Math.max(0, free * 0.5);
    } else {
      pcx = labW + (w - labW) / 2;
      lx0 = labW + Math.max(0, (w - labW - ladW) / 2);
    }
    const colX = (k) => lx0 + k * (jw + 18) + (jw + 18) / 2;
    const pX = (s) => pcx - (s.m1 - s.m2) * dx;
    const pTop = top1;
    const jTop = wide ? top1 : top2;

    // Koeffisientene for det valgte, og utviklingen som TeX.
    const sel = state.sel;
    const weights = new Map(); // nøkkel → koeffisient
    const sub = (t) => (spins ? "" : `_${t}`);
    const sum = (terms, s2) =>
      terms
        .map((t, i) => {
          const sign = i ? (t.c < 0 ? " - " : " + ") : t.c < 0 ? "-" : "";
          const mag = magTex(Math.abs(t.c));
          return `${sign}${mag === "1" ? "" : mag + "\\,"}${t.l}${sub(s2)}`;
        })
        .join("");
    let readout;
    if (sel.side === "J") {
      const terms = [];
      for (const s of prod) {
        if (!same(s.m, sel.m)) continue;
        const c = cg(j1, s.m1, j2, s.m2, sel.j, sel.m);
        weights.set(`P${s.m1},${s.m2}`, c);
        if (Math.abs(c) > 1e-12) terms.push({ c, l: pTex(s) });
      }
      readout = `${jTex(sel.j, sel.m)}${sub("J")} = ${sum(terms, "S")}`;
    } else {
      const terms = [];
      for (const j of js) {
        if (Math.abs(sel.m) > j + 1e-9) continue;
        const c = cg(j1, sel.m1, j2, sel.m2, j, sel.m);
        weights.set(`J${j},${sel.m}`, c);
        if (Math.abs(c) > 1e-12) terms.push({ c, l: jTex(j, sel.m) });
      }
      readout = `${pTex(sel)}${sub("S")} = ${sum(terms, "J")}`;
    }

    let svg = "";
    const line = (x1, y1, x2, y2, style) =>
      `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const label = (x, y, src, { px = sfs, color = "var(--fg)", anchor = "middle" } = {}) =>
      ML.add(x, y, src, { size: px, color, anchor });
    // Overskriften: ordet i SVG, ketten i KaTeX rett etter.
    const head = (x, y, text, texPart) => {
      const st = `font-family:var(--font-mono);font-size:var(--text-sm);fill:var(--muted);${HALO}`;
      const t = (tx, anchor) =>
        `<text x="${P(tx)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="${st}">${text}</text>`;
      if (!texPart) {
        svg += t(x, "middle");
        return;
      }
      svg += t(x - 3, "end");
      label(x + 3, y, texPart, { px: Math.max(13, sfs), color: "var(--muted)", anchor: "start" });
    };

    // Utviklingen øverst.
    label(w / 2, readY, readout, { px: wide ? Math.min(19, fs + 1) : 14 });

    // Overskrifter, stigenes j og radetiketter.
    const jHeadY = jTop - chipH / 2 - sfs - 24;
    head(pcx, headY, "Produkttilstander", spins ? "" : "\\lvert m_1, m_2\\rangle");
    head(lx0 + ladW / 2, wide ? headY : jHeadY - 30, "Koblede tilstander", "\\lvert j, m\\rangle");
    const rows = (top) => {
      for (const m of ms) {
        const y = yRow(m, top);
        label(6, y, `m = ${halfTex(m)}`, { px: sfs, color: "var(--muted)", anchor: "start" });
        svg += line(labW - 4, y, w - 4, y, "stroke:var(--border);stroke-width:1;stroke-dasharray:2 4");
      }
    };
    rows(pTop);
    if (!wide) rows(jTop);

    // Rutenettet av (m₁, m₂): svake linjer med fast m₁ og fast m₂.
    const at = (m1, m2) => ({ x: pcx - (m1 - m2) * dx, y: yRow(m1 + m2, pTop) });
    {
      const gst = "stroke:var(--border-strong);stroke-width:1.2;opacity:0.55";
      for (let m1 = j1; m1 >= -j1 - 1e-9; m1--) {
        const a = at(m1, j2);
        const b = at(m1, -j2);
        svg += line(a.x, a.y, b.x, b.y, gst);
      }
      for (let m2 = j2; m2 >= -j2 - 1e-9; m2--) {
        const a = at(j1, m2);
        const b = at(-j1, m2);
        svg += line(a.x, a.y, b.x, b.y, gst);
      }
    }

    // Brikkene: SVG-rektangler (klikkbare), etiketten og koeffisienten i laget over.
    const chip = (x, y, wch, src, key, opts) => {
      const { selected, dim, c, aria, shift = false } = opts;
      const x0 = x - wch / 2;
      const y0 = y - chipH / 2;
      let g = `<g data-key="${key}" tabindex="0" role="button" aria-pressed="${selected ? "true" : "false"}" aria-label="${aria}" style="cursor:pointer;outline:none">`;
      const stroke = selected ? "var(--accent)" : dim ? "var(--border)" : "var(--border-strong)";
      g += `<rect x="${P(x0)}" y="${P(y0)}" width="${P(wch)}" height="${chipH}" rx="5" style="fill:var(--bg-elevated);stroke:${stroke};stroke-width:${selected ? 2.6 : 1.2}"/>`;
      if (c !== undefined && Math.abs(c) > 1e-12) {
        g += `<rect x="${P(x0 + 1.5)}" y="${P(y0 + 1.5)}" width="${P((wch - 3) * c * c)}" height="${chipH - 3}" rx="4" style="fill:${c > 0 ? POS : NEG};opacity:0.3"/>`;
      }
      g += `</g>`;
      svg += g;
      label(x, y, src, { px: fs, color: dim ? "var(--faint)" : "var(--fg)" });
      if (c !== undefined) {
        const col = Math.abs(c) < 1e-12 ? "var(--muted)" : c > 0 ? POS : NEG;
        const t = (c < -1e-12 ? "-" : "") + magTex(Math.abs(c));
        // Over en stige står koeffisienten til høyre for J₋-pila.
        const lx = shift ? x + 8 : x;
        label(lx, y0 - sfs * 0.75 - 4, t, { px: sfs, color: col, anchor: shift ? "start" : "middle" });
      }
    };

    // Stigene: j over hver kolonne, J₋-piler mellom trinnene, ⊥ fra toppen av hver ny stige.
    const origin = sel.side === "J" ? { k: js.findIndex((j) => same(j, sel.j)), top: same(sel.m, sel.j) } : null;
    js.forEach((j, k) => {
      const x = colX(k);
      label(x, jHeadY, `j = ${halfTex(j)}`, { px: sfs });
      for (let m = j; m > -j + 1e-9; m--) {
        const y1 = yRow(m, jTop) + chipH / 2 + 2;
        const y2 = yRow(m - 1, jTop) - chipH / 2 - 3;
        if (y2 - y1 < 5) continue;
        const hot = origin && origin.k === k && same(sel.m, m - 1);
        svg += `<path d="M${P(x)} ${P(y1)}L${P(x)} ${P(y2)}" style="fill:none;stroke:${hot ? "var(--accent)" : "var(--muted)"};stroke-width:${hot ? 2.4 : 1.3}" marker-end="url(#kt-head${hot ? "-hot" : ""})"/>`;
        const busy = sel.side === "S" && same(sel.m, m - 1);
        if (((k === 0 && same(m, j)) || hot) && !busy) {
          label(x + 7, (y1 + y2) / 2, "J_-", { px: sfs, color: hot ? "var(--accent)" : "var(--muted)", anchor: "start" });
        }
      }
      if (k > 0) {
        const y = yRow(j, jTop);
        const hot = origin && origin.k === k && origin.top;
        const col = hot ? "var(--accent)" : "var(--muted)";
        svg += line(colX(0), y, x, y, `stroke:${col};stroke-width:${hot ? 2.2 : 1.2};stroke-dasharray:4 3`);
        // Står koeffisientene i raden under, tar de plassen, og linja alene viser ⊥.
        const busy = sel.side === "S" && same(sel.m, j - 1);
        if (!busy) label(x - (jw + 18) / 2, y + chipH / 2 + 10, "\\perp", { px: fs, color: col });
      }
    });

    // Produkttilstandene.
    for (const s of prod) {
      const key = `P${s.m1},${s.m2}`;
      const selected = sel.side === "S" && same(sel.m1, s.m1) && same(sel.m2, s.m2);
      const inRow = same(s.m, sel.m);
      const c = sel.side === "J" && inRow ? weights.get(key) : undefined;
      const hotTop = sel.side === "J" && origin && origin.k === 0 && origin.top && inRow;
      chip(pX(s), yRow(s.m, pTop), pw, pTex(s), key, {
        selected: selected || hotTop,
        dim: sel.side === "J" ? !inRow : !selected,
        c,
        aria: `Produkttilstanden ${pText(s)}`,
      });
    }
    // De koblede tilstandene.
    js.forEach((j, k) => {
      for (let m = j; m >= -j - 1e-9; m--) {
        const key = `J${j},${m}`;
        const selected = sel.side === "J" && same(sel.j, j) && same(sel.m, m);
        const inRow = same(m, sel.m);
        const c = sel.side === "S" && inRow ? weights.get(key) : undefined;
        chip(colX(k), yRow(m, jTop), jw, jTex(j, m), key, {
          selected,
          dim: sel.side === "S" ? !inRow : !selected,
          c,
          shift: m < j - 1e-9,
          aria: `Den koblede tilstanden med j = ${half(j)} og m = ${half(m)}`,
        });
      }
    });

    const defs =
      `<defs>` +
      `<marker id="kt-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--muted)"/></marker>` +
      `<marker id="kt-head-hot" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--accent)"/></marker>` +
      `</defs>`;
    const focused = stage.querySelector("[data-key]:focus")?.getAttribute("data-key");
    const aria = `To dreieimpulser med j₁ = ${half(j1)} og j₂ = ${half(j2)}: ${prod.length} produkttilstander og stiger med j = ${js.map(half).join(", ")}.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="group" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${defs}${svg}</svg>`;
    if (focused) stage.querySelector(`[data-key="${focused}"]`)?.focus();
  }

  // ── valg ──
  function pick(key) {
    if (!key) return;
    const [a, b] = key.slice(1).split(",").map(Number);
    state.sel = key[0] === "P" ? { side: "S", m1: a, m2: b, m: a + b } : { side: "J", j: a, m: b };
    render();
  }
  stage.addEventListener("click", (ev) => pick(ev.target.closest?.("[data-key]")?.getAttribute("data-key")), { signal });
  stage.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    const key = ev.target.closest?.("[data-key]")?.getAttribute("data-key");
    if (!key) return;
    ev.preventDefault();
    pick(key);
  }, { signal });

  onResize(render);
  render();
}
