/**
 * Blochkula, for FY2045, modulen «Sammenfiltring».
 *
 * Hver tilstand av ett spinn ½ er et punkt r⃗ = ⟨σ⃗⟩ i enhetskula. En ket (ren tilstand) ligger på overflaten,
 * en blanding ligger i det vektede gjennomsnittet av punktene sine, altså inni. Simuleringen viser snittet y = 0,
 * så r_y = 0 og ρ er reell.
 *
 * Modellen:
 *   To rene tilstander |ψ₁⟩ og |ψ₂⟩ på randen, i vinklene t₁ og t₂ regnet fra +z mot +x (−180° < t ≤ 180°):
 *     r⃗_k = (sin t_k, 0, cos t_k).
 *   Vekten p på |ψ₁⟩ og 1 − p på |ψ₂⟩ (0 til 1 i steg på 0,05): r⃗ = p r⃗₁ + (1 − p) r⃗₂.
 *   ρ = ½ [[1 + r_z, r_x], [r_x, 1 − r_z]] i basisen |↑⟩, |↓⟩, og Tr ρ² = ½(1 + |r⃗|²).
 *   Måleaksen n̂ i vinkelen t_n (samme regel): P(+) = ½(1 + r⃗·n̂). Fotpunktet (r⃗·n̂) n̂ på n̂-diameteren
 *   står like langt inn på diameteren som P(+) sier, fra −-enden (0 %) til +-enden (100 %).
 * Kontrollverdier:
 *   |↑⟩ og |↓⟩, p = ½: r⃗ = 0, ρ = ½𝟙, Tr ρ² = 0,50, P(+) = 50 % langs alle n̂.
 *   Bare |+x⟩ (begge tilstandene på |+x⟩, p = 1): ρ = 0,50 overalt, Tr ρ² = 1,00; 50 % langs z, 100 % langs x.
 *   |+x⟩ og |−x⟩, p = ½: sentrum, ρ = ½𝟙.
 *   |↑⟩ og |+x⟩, p = ½: r⃗ = (0,5, 0, 0,5), ρ = [[0,75, 0,25], [0,25, 0,25]], Tr ρ² = 0,75, |r⃗| = 0,71;
 *     75 % langs z og x, 85 % langs n̂ på 45° (½(1 + 0,707) = 0,854).
 *   |↑⟩ og |↓⟩, p = 0,75: r⃗ = (0, 0, 0,5), ρ = diag(0,75, 0,25), Tr ρ² = 0,625 (vises som 0,63).
 *
 * Tegningen: randen er sirkelen |r⃗| = 1, aksene r_x og r_z går gjennom sentrum. Ringene på randen er |ψ₁⟩ og
 * |ψ₂⟩ (dras langs randen, fester seg ved hver 15° innenfor 4°). Den stiplede korden går mellom dem, og prikken
 * på korden er blandingen r⃗ med pila fra sentrum. Den stiplede diameteren er n̂, med et kvadratisk håndtak like
 * utenfor randen på +-enden (dras rundt, fester seg på samme måte); vinkelen til n̂ fra +z mot +x står ved
 * håndtaket i hele grader. Den prikkede linjen fra prikken står vinkelrett på n̂, og P(+) står ved foten (helst
 * på siden av aksen bort fra prikken, ellers midt på aksen; står det mer enn 20 px unna, går en tynn strek til
 * foten, og det krysser randen bare når ingen plass inni er ledig). Navnene på de fire rene
 * tilstandene står utenfor randen og viker til siden når n̂-håndtaket står der. ½𝟙 merker sentrum. Alle merkene
 * settes der de ikke treffer hverandre, håndtakene eller linjene (place); P(+) får en tett glorie, så randen og de
 * stiplede linjene ikke skinner gjennom. Kula, punktene og foten er i skala; ringene og prikken er bare merker.
 * Til høyre (på en telefon under): ρ med koherensene i aksentfargen, Tr ρ² og |r⃗|. Tallene i ρ er egne merker
 * lagt i kolonnene til en pmatrix med tomme plasser, så koherensene kan ha en annen farge enn diagonalen.
 *
 * Laget for skjermen på en datamaskin: kula og matrisen side om side i høyden fra propen `height`. Er scenen
 * smalere enn WIDE_MIN, står matrisen under kula, og scenen setter sin egen høyde (PHONE_H).
 * Tastatur: med scenen i fokus dreier ←/→ n̂ 15°, og ↑/↓ endrer p med 0,05.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const WIDE_MIN = 600;
// På en telefon står matrisen under kula; høyden følger radien (R = 94 px på en 292 px bred scene gir 518 px).
// Ved siden av kula står 52 px til navnene på |±x⟩ og merket ved n̂-håndtaket.
const phoneR = (w) => Math.round(Math.min(125, (w - 104) / 2));
const PHONE_H = (w) => 2 * phoneR(w) + 330;
const D2R = Math.PI / 180;
const SNAP = 15; // grader
const SNAP_WIN = 4; // grader
const N_OUT = 26; // px: n̂-håndtaket står så langt utenfor randen
const HIT = 14;

// Radene i en pmatrix med to rader står ±ROW_DY em fra midten av merket, ROW_OY em over (KaTeX-em = 1,21 ·
// størrelsen); målt mot KaTeX sin egen matrise.
const ROW_DY = 0.52;
const ROW_OY = -0.06;

const PRESETS = [
  { t1: 0, t2: 180, p: 0.5, tex: ["\\lvert\\uparrow\\rangle", " og ", "\\lvert\\downarrow\\rangle"], aria: "Opp og ned" },
  { t1: 90, t2: 90, p: 1, tex: ["Bare ", "\\lvert{+x}\\rangle"], aria: "Bare pluss x" },
  { t1: 90, t2: -90, p: 0.5, tex: ["\\lvert{+x}\\rangle", " og ", "\\lvert{-x}\\rangle"], aria: "Pluss x og minus x" },
  { t1: 0, t2: 90, p: 0.5, tex: ["\\lvert\\uparrow\\rangle", " og ", "\\lvert{+x}\\rangle"], aria: "Opp og pluss x" },
];

const wrapDeg = (a) => {
  const b = ((((a + 180) % 360) + 360) % 360) - 180;
  return b === -180 ? 180 : b;
};
const snapDeg = (a) => {
  const m = Math.round(a / SNAP) * SNAP;
  return wrapDeg(Math.abs(a - m) <= SNAP_WIN ? m : Math.round(a));
};
/** Avrundet med fortegn og størrelse hver for seg, så −0,00 aldri vises. */
const round = (x, d) => {
  const f = 10 ** d;
  const v = (Math.sign(x) * Math.round(Math.abs(x) * f + 1e-9)) / f;
  return v === 0 ? 0 : v;
};
const kn = (x, d = 2) => round(x, d).toFixed(d).replace(".", "{,}"); // for KaTeX
const pn = (x, d = 2) => round(x, d).toFixed(d).replace("-", "−").replace(".", ","); // ren tekst
const pct = (x) => Math.round(x * 100 + 1e-9);

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { t1: 0, t2: 180, p: 0.5, tn: 0 };
  let geo = null;
  let drag = null; // { k: "1" | "2" | "n" }

  // ── kontroller ──
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;width:100%";
  const group = document.createElement("div");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "To tilstander og vekten");
  group.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center";
  const btns = PRESETS.map((pr) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = pr.tex.map((t) => (t.startsWith("\\") ? tex(t) : t.replace(/ /g, "\u00a0"))).join("");
    b.setAttribute("aria-label", pr.aria);
    b.addEventListener("click", () => {
      state.t1 = pr.t1;
      state.t2 = pr.t2;
      state.p = pr.p;
      sync();
      render();
    }, { signal });
    return b;
  });
  group.append(...btns);

  const label = document.createElement("label");
  const name = document.createElement("span");
  name.innerHTML = `Vekt ${tex("p")} på ${tex("\\lvert\\psi_1\\rangle")} `;
  const out = document.createElement("output");
  name.append(out);
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = "1";
  input.step = "0.05";
  input.value = String(state.p);
  input.setAttribute("aria-label", "Vekten p på tilstanden psi 1; psi 2 har vekten 1 minus p");
  label.append(name, input);
  input.addEventListener("input", () => {
    state.p = Math.round(Number(input.value) * 100) / 100;
    sync();
    render();
  }, { signal });
  row.append(group, label);
  controls.append(row);

  function sync() {
    out.textContent = pn(state.p);
    input.value = String(state.p);
    btns.forEach((b, i) => {
      const pr = PRESETS[i];
      const on = pr.t1 === state.t1 && pr.t2 === state.t2 && Math.abs(pr.p - state.p) < 1e-9;
      b.setAttribute("aria-pressed", String(on));
    });
  }
  sync();

  // ── dra håndtakene ──
  stage.tabIndex = 0;
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  /** Håndtaket under pekeren: "1", "2", "n" eller null (det nærmeste innenfor rad). */
  const hit = (x, y, rad) => {
    if (!geo) return null;
    let best = null;
    let bd = rad;
    for (const [k, [hx, hy]] of [["n", geo.hn], ["1", geo.h1], ["2", geo.h2]]) {
      const d = Math.hypot(x - hx, y - hy);
      if (d < bd - 0.01) {
        bd = d;
        best = k;
      }
    }
    return best;
  };
  const angleAt = (x, y) => Math.atan2(x - geo.cx, geo.cy - y) / D2R;
  stage.addEventListener("pointerdown", (e) => {
    const [x, y] = local(e);
    const k = hit(x, y, e.pointerType === "mouse" ? HIT : HIT + 4);
    if (!k) return;
    drag = { k };
    stage.setPointerCapture(e.pointerId);
    e.preventDefault();
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (!geo) return;
    const [x, y] = local(e);
    if (drag) {
      const a = snapDeg(angleAt(x, y));
      const key = drag.k === "n" ? "tn" : drag.k === "1" ? "t1" : "t2";
      if (a !== state[key]) {
        state[key] = a;
        sync();
        render();
      }
      return;
    }
    stage.style.cursor = hit(x, y, HIT) ? "grab" : "";
  }, { signal });
  const end = (e) => {
    if (!drag) return;
    drag = null;
    if (stage.hasPointerCapture?.(e.pointerId)) stage.releasePointerCapture(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.addEventListener("keydown", (e) => {
    const k = e.key;
    if (k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault();
      state.tn = wrapDeg(Math.round((state.tn + (k === "ArrowRight" ? SNAP : -SNAP)) / SNAP) * SNAP);
    } else if (k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault();
      state.p = Math.round(Math.max(0, Math.min(1, state.p + (k === "ArrowUp" ? 0.05 : -0.05))) * 100) / 100;
    } else return;
    sync();
    render();
  }, { signal });

  function render() {
    const { w, h: hProp } = getSize();
    if (w < 60) return;
    const wide = w >= WIDE_MIN;
    const H = wide ? hProp : PHONE_H(w);
    stage.style.height = stage.style.minHeight = H + "px";
    mathLabels.clear();
    const math = (x, y, t, color, size = 15, anchor = "middle") =>
      mathLabels.add(x, y, t, { color, anchor, size, halo: true });

    let s = "";
    const text = (x, y, t, color = "var(--muted)", anchor = "start", size = "var(--text-xs)") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const xsChar = 0.6 * 0.72 * rem; // IBM Plex Mono går 0,6 em per tegn

    // ── fysikken ──
    const { t1, t2, p, tn } = state;
    const u1 = [Math.sin(t1 * D2R), Math.cos(t1 * D2R)]; // (x, z)
    const u2 = [Math.sin(t2 * D2R), Math.cos(t2 * D2R)];
    const nn = [Math.sin(tn * D2R), Math.cos(tn * D2R)];
    const clean = (v) => (Math.abs(v) < 1e-12 ? 0 : v);
    const rx = clean(p * u1[0] + (1 - p) * u2[0]);
    const rz = clean(p * u1[1] + (1 - p) * u2[1]);
    const r2 = rx * rx + rz * rz;
    const rLen = Math.sqrt(r2);
    const proj = rx * nn[0] + rz * nn[1];
    const Pplus = (1 + proj) / 2;
    const pur = (1 + r2) / 2;

    // ── panelene ──
    let ball;
    let panel;
    if (wide) {
      // kula får minst 55 % av bredden, og mer på en smal scene så lenge matrisen har 265 px; ved siden av
      // randen står 71 px til venstre (navnet på |−x⟩, n̂-håndtaket og merket med vinkelen) og 65 px til høyre
      const lw = Math.max(Math.round(w * 0.55), Math.min(w - 265, 432));
      const R = Math.round(Math.min(158, (H - 100) / 2, (lw - 130) / 2));
      ball = { cx: Math.round(lw / 2) + 6, cy: Math.round(H / 2), R, bounds: [4, 4, lw + 6, H - 4] };
      panel = { left: lw + 10, right: w - 6, my: Math.round(H / 2) - 86, size: 22 };
    } else {
      const R = phoneR(w);
      const cy = R + 46;
      ball = { cx: Math.round(w / 2), cy, R, bounds: [1, 4, w - 1, cy + R + 52] };
      panel = { left: 6, right: w - 6, my: cy + R + 96, size: 20 };
    }
    const { cx, cy, R } = ball;
    const S = (bx, bz) => [cx + R * bx, cy - R * bz];
    const dirOf = (t) => [Math.sin(t * D2R), -Math.cos(t * D2R)]; // skjermretning for vinkelen t

    const [h1x, h1y] = S(u1[0], u1[1]);
    const [h2x, h2y] = S(u2[0], u2[1]);
    const dn = dirOf(tn);
    const hn = [cx + (R + N_OUT) * dn[0], cy + (R + N_OUT) * dn[1]];
    const [mx, my] = S(rx, rz);
    const [fx, fy] = S(proj * nn[0], proj * nn[1]);
    geo = { cx, cy, h1: [h1x, h1y], h2: [h2x, h2y], hn };

    // ── hindringer for merkene: bokser og punkter langs linjer ──
    const boxes = [];
    const pts = []; // [x, y, vekt, merke]: "rim" for randen, "n" for n̂-aksen, "" ellers
    const seg = (x1, y1, x2, y2, wgt, tag = "", step = 5) => {
      const L = Math.hypot(x2 - x1, y2 - y1);
      const n = Math.max(1, Math.ceil(L / step));
      for (let i = 0; i <= n; i++) pts.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, wgt, tag]);
    };
    const disc = (x, y, r) => boxes.push([x - r, y - r, x + r, y + r]);
    const cost = (b, bounds, rim, skipN) => {
      let c = 0;
      if (b[0] < bounds[0] || b[1] < bounds[1] || b[2] > bounds[2] || b[3] > bounds[3]) c += 1000;
      for (const o of boxes) {
        const ox = Math.min(b[2], o[2]) - Math.max(b[0], o[0]);
        const oy = Math.min(b[3], o[3]) - Math.max(b[1], o[1]);
        if (ox > 0 && oy > 0) c += 60 + ox * oy;
      }
      for (const [px, py, wg, tag] of pts) {
        if (px <= b[0] || px >= b[2] || py <= b[1] || py >= b[3] || (skipN && tag === "n")) continue;
        c += tag === "rim" ? wg * rim : wg;
      }
      return c;
    };
    /**
     * Setter merket på den beste plassen blant kandidatene: den første ledige, eller den minst dårlige.
     * rim: hvor mye det koster å krysse randen (1 for navnene og |ψ⟩). width og draw: et merke som ikke er
     * én KaTeX-bit, med sin egen bredde og tegning.
     */
    const place = (src, size, color, cands, { hf = 1.25, pad = 2, rim = 1, width, draw, extra } = {}) => {
      const lw = width ?? mathLabels.width(src, size);
      const lh = size * hf;
      let best = null;
      // en kandidat er en funksjon (lw, lh) → [x, y], eventuelt { at, pref } med en pris for å stå lenger unna;
      // kandidatene står sortert etter pref, og den med lavest sum av kollisjon og pref vinner
      for (const c of cands) {
        const fn = typeof c === "function" ? c : c.at;
        const pref = typeof c === "function" ? 0 : c.pref;
        const skipN = typeof c !== "function" && c.skipN;
        if (best && pref >= best.k) break;
        const [x, y] = fn(lw, lh);
        const b = [x - lw / 2 - pad, y - lh / 2 - pad, x + lw / 2 + pad, y + lh / 2 + pad];
        const k = cost(b, ball.bounds, rim, skipN) + pref + (extra ? extra(x, y, b) : 0);
        if (!best || k < best.k) best = { x, y, b, k };
      }
      boxes.push(best.b);
      if (draw) draw(best.x, best.y, lw);
      else math(best.x, best.y, src, color, size);
      return best;
    };
    // halve utstrekningen til en boks lw × lh langs enhetsvektoren d
    const ext = (d, lw, lh) => Math.abs(d[0]) * (lw / 2) + Math.abs(d[1]) * (lh / 2);

    // ── kula ──
    s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(R)}" style="fill:var(--accent);fill-opacity:0.05;stroke:none"/>`;
    s += line(cx - R, cy, cx + R, cy, "stroke:var(--border);stroke-width:1");
    s += line(cx, cy - R, cx, cy + R, "stroke:var(--border);stroke-width:1");
    s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(R)}" style="fill:none;stroke:var(--fg);stroke-width:1.6"/>`;
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * 2 * Math.PI;
      pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a), 8, "rim"]);
    }
    s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="2.4" style="fill:var(--muted)"/>`;
    disc(cx, cy, 6);

    // måleaksen n̂: stiplet diameter ut til håndtaket
    s += line(cx - R * dn[0], cy - R * dn[1], hn[0], hn[1], "stroke:var(--muted);stroke-width:1.3;stroke-dasharray:6 4");
    seg(cx - R * dn[0], cy - R * dn[1], hn[0], hn[1], 3, "n");

    // korden mellom de to tilstandene
    const chord = Math.hypot(h2x - h1x, h2y - h1y) > 1;
    if (chord) {
      s += line(h1x, h1y, h2x, h2y, "stroke:var(--muted);stroke-width:1.2;stroke-dasharray:4 4");
      seg(h1x, h1y, h2x, h2y, 3);
    }

    // projeksjonen på n̂ og merket ved foten
    const off = Math.hypot(mx - fx, my - fy);
    if (off > 2) {
      s += line(mx, my, fx, fy, "stroke:var(--muted);stroke-width:1.4;stroke-dasharray:1.5 3.5;stroke-linecap:round");
      seg(mx, my, fx, fy, 3);
    }
    const vn = [-dn[1], dn[0]]; // vinkelrett på n̂ på skjermen
    s += line(fx - 7 * vn[0], fy - 7 * vn[1], fx + 7 * vn[0], fy + 7 * vn[1], "stroke:var(--fg);stroke-width:1.8;stroke-linecap:round");
    disc(fx, fy, 5);

    // pila r⃗ og prikken
    const L = rLen * R;
    if (L > 16) {
      const ux = (mx - cx) / L;
      const uy = (my - cy) / L;
      const tipx = mx - ux * 7;
      const tipy = my - uy * 7;
      const hs = 10;
      s += line(cx, cy, tipx - ux * (hs - 2), tipy - uy * (hs - 2), "stroke:var(--accent);stroke-width:2.4;stroke-linecap:round");
      s += `<path d="M${P(tipx)} ${P(tipy)}L${P(tipx - ux * hs - uy * hs * 0.42)} ${P(tipy - uy * hs + ux * hs * 0.42)}L${P(tipx - ux * hs + uy * hs * 0.42)} ${P(tipy - uy * hs - ux * hs * 0.42)}Z" style="fill:var(--accent)"/>`;
      seg(cx, cy, mx, my, 12);
    }

    // håndtakene på randen (ringer), prikken oppå
    for (const [hx, hy] of [[h2x, h2y], [h1x, h1y]]) {
      s += `<circle cx="${P(hx)}" cy="${P(hy)}" r="8.5" style="fill:var(--canvas-bg);stroke:var(--accent);stroke-width:2.2"/>`;
      disc(hx, hy, 10);
    }
    s += `<circle cx="${P(mx)}" cy="${P(my)}" r="6" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.4"/>`;
    disc(mx, my, 8);

    // n̂-håndtaket: et kvadrat som følger aksen
    s += `<rect x="${P(hn[0] - 5.5)}" y="${P(hn[1] - 5.5)}" width="11" height="11" rx="1.5" transform="rotate(${P(tn)} ${P(hn[0])} ${P(hn[1])})" style="fill:var(--bg-elevated);stroke:var(--accent);stroke-width:2"/>`;
    disc(hn[0], hn[1], 8.5);

    // treffområdene øverst
    for (const [hx, hy] of [[h2x, h2y], [h1x, h1y], hn]) {
      s += `<circle cx="${P(hx)}" cy="${P(hy)}" r="${HIT}" style="fill:transparent;touch-action:none;cursor:grab"/>`;
    }

    // ── merkene ──
    // størrelsene; på en telefon er kula mindre, og merkene med den
    const Z = wide
      ? { ket: 15, gap: 12, n: 17, psi: 16, P: 15, r: 17, ax: 14, half: 14 }
      : { ket: 13, gap: 10, n: 14, psi: 14, P: 13, r: 15, ax: 12, half: 12 };
    // navnene på de fire rene tilstandene, utenfor randen; de viker til siden for n̂-håndtaket
    const KETS = [
      [0, "\\lvert\\uparrow\\rangle"],
      [180, "\\lvert\\downarrow\\rangle"],
      [90, "\\lvert{+x}\\rangle"],
      [-90, "\\lvert{-x}\\rangle"],
    ];
    for (const [t, src] of KETS) {
      const u = dirOf(t);
      const v = [-u[1], u[0]];
      const away = (hn[0] - cx - R * u[0]) * v[0] + (hn[1] - cy - R * u[1]) * v[1] > 0 ? -1 : 1;
      const at = (sh, out = 0) => (lw, lh) => {
        const r = R + Z.gap + ext(u, lw, lh) + out;
        const shift = sh * (ext(v, lw, lh) + 13);
        return [cx + r * u[0] + shift * v[0], cy + r * u[1] + shift * v[1]];
      };
      place(src, Z.ket, "var(--muted)", [at(0), at(away), at(-away), at(away * 1.5), at(-away * 1.5), at(away, -4), at(-away, -4)]);
    }

    // n̂ ved håndtaket, med vinkelen fra +z mot +x
    {
      const deg = Math.round(tn);
      const angle = `${deg < 0 ? "−" : ""}${Math.abs(deg)}°`;
      const wn = mathLabels.width("\\hat n", Z.n);
      const angleSize = wide ? "var(--text-sm)" : "var(--text-xs)";
      const wa = angle.length * 0.6 * (wide ? 0.84 : 0.72) * rem;
      const gapA = wide ? 5 : 3;
      const width = wn + gapA + wa;
      // ved siden av håndtaket (på tvers av aksen), utenfor det, eller på skrå; out skyver merket lenger ut fra randen
      const at = (a, b, out = 0) => (lw, lh) => {
        const dv = b ? b * (11 + ext(vn, lw, lh)) : 0;
        const du = (a ? a * (11 + ext(dn, lw, lh)) : 0) + out;
        return [hn[0] + dv * vn[0] + du * dn[0], hn[1] + dv * vn[1] + du * dn[1]];
      };
      const cands = [at(0, 1), at(0, -1), at(1, 0), at(1, 1), at(1, -1)];
      for (const out of [8, 16]) cands.push(at(0, 1, out), at(0, -1, out));
      cands.push(at(-1, 1), at(-1, -1));
      place("", Z.n, "var(--fg)", cands, {
        width,
        draw: (x, y) => {
          math(x - width / 2 + wn / 2, y, "\\hat n", "var(--fg)", Z.n);
          s += text(x - width / 2 + wn + gapA, y + 1, angle, "var(--fg)", "start", angleSize);
        },
      });
    }

    // aksene, nær den positive enden; de viker innover langs aksen, men ikke forbi midten av halvaksen.
    // De står før |ψ⟩, P(+) og r⃗, så de merkene viker for dem.
    {
      const steps = [0, 1, 2, 3, 4].map((i) => 18 + i * 22).filter((d) => d <= 0.66 * R || d <= 62);
      const cz = [];
      for (const d of steps) for (const sx of [-1, 1]) cz.push((lw, lh) => [cx + sx * (9 + lw / 2), cy - R + d + lh / 2]);
      place("r_z", Z.ax, "var(--muted)", cz, { pad: 5 });
      const cx2 = [];
      for (const d of steps) for (const sy of [1, -1]) cx2.push((lw) => [cx + R - d - lw / 2, cy + sy * 13]);
      place("r_x", Z.ax, "var(--muted)", cx2, { pad: 5 });
    }

    // |ψ₁⟩ og |ψ₂⟩ innenfor randen, ved ringen
    for (const [t, src] of [[t1, "\\lvert\\psi_1\\rangle"], [t2, "\\lvert\\psi_2\\rangle"]]) {
      const at = (dt) => (lw, lh) => {
        const u = dirOf(t + dt);
        const r = R - 13 - ext(u, lw, lh);
        return [cx + r * u[0], cy + r * u[1]];
      };
      place(src, Z.psi, "var(--accent)", [10, -10, 18, -18, 0, 26, -26, 36, -36].map(at), { hf: 1.3 });
    }

    // P(+) ved foten: helst ved siden av aksen, på siden bort fra prikken; ellers forskjøvet langs aksen eller
    // midt på aksen (der merket dekker den stiplede linjen). Det krysser randen bare når ingen plass inni er ledig.
    {
      const side = (mx - fx) * vn[0] + (my - fy) * vn[1] > 0.5 ? -1 : 1;
      const cands = [];
      for (const [sd, pen] of [[side, 0], [-side, 8]]) {
        for (const extra of [0, 12, 24]) {
          for (let k = -6; k <= 6; k++) cands.push({ sd, extra, k, pref: Math.abs(k) * 10 + pen + extra * 0.5 });
        }
      }
      for (let k = -6; k <= 6; k++) if (Math.abs(k) >= 2) cands.push({ sd: 0, extra: 0, k, pref: 14 + Math.abs(k) * 10, skipN: true });
      cands.sort((A, B) => A.pref - B.pref);
      // hvor langt boksen står fra foten
      const farOf = (b) => Math.hypot(Math.max(b[0] + 4 - fx, 0, fx - b[2] + 4), Math.max(b[1] + 4 - fy, 0, fy - b[3] + 4));
      // en strek fra foten til et merke som står langt unna, skal ikke krysse andre merker
      const leaderCost = (x, y, b) => {
        if (farOf(b) <= 20) return 0;
        const d = Math.hypot(x - fx, y - fy);
        let c = 0;
        for (let t = 12; t < d; t += 4) {
          const px = fx + ((x - fx) * t) / d;
          const py = fy + ((y - fy) * t) / d;
          if (px > b[0] && px < b[2] && py > b[1] && py < b[3]) break;
          for (const o of boxes) if (px > o[0] - 4 && px < o[2] + 4 && py > o[1] - 4 && py < o[3] + 4) c += 25;
        }
        return c;
      };
      const pl = place(`P(+) = ${pct(Pplus)}\\ \\%`, Z.P, "var(--fg)", cands.map(({ sd, extra, k, pref, skipN }) => ({
        pref,
        skipN,
        at: (lw, lh) => {
          const d = sd ? sd * (9 + extra + ext(vn, lw, lh)) : 0;
          const al = k * 14 + (sd ? 0 : Math.sign(k) * (ext(dn, lw, lh) - 14));
          return [fx + d * vn[0] + al * dn[0], fy + d * vn[1] + al * dn[1]];
        },
      })), { rim: 2.5, pad: 4, extra: leaderCost });
      const [b0, b1, b2, b3] = pl.b;
      // en tynn strek fra merket til foten når merket står et stykke unna
      if (farOf(pl.b) > 20) {
        const dx = pl.x - fx;
        const dy = pl.y - fy;
        const d = Math.hypot(dx, dy);
        s += line(fx + (dx / d) * 8, fy + (dy / d) * 8, pl.x, pl.y, "stroke:var(--muted);stroke-width:1;pointer-events:none");
        seg(fx + (dx / d) * 8, fy + (dy / d) * 8, pl.x, pl.y, 6); // r⃗ og ½𝟙 skal ikke stå på streken
      }
      // en tett glorie: randen og de stiplede linjene skal ikke skinne gjennom mellom tegnene. Den er bakgrunnen
      // selv, med kulas toning der den ligger inni kula, så den ikke synes som en flekk.
      const plate = `x="${P(b0 + 2)}" y="${P(b1 + 3)}" width="${P(b2 - b0 - 4)}" height="${P(b3 - b1 - 6)}" rx="3"`;
      s += `<defs><clipPath id="blochkula-disk"><circle cx="${P(cx)}" cy="${P(cy)}" r="${P(R)}"/></clipPath></defs>`;
      s += `<rect ${plate} style="fill:var(--canvas-bg);pointer-events:none"/>`;
      s += `<rect ${plate} clip-path="url(#blochkula-disk)" style="fill:var(--accent);fill-opacity:0.05;pointer-events:none"/>`;
    }

    // r⃗ ved pila
    if (L > 30) {
      const ux = (mx - cx) / L;
      const uy = (my - cy) / L;
      const perp = [-uy, ux];
      const cands = [];
      for (const f of [0.5, 0.38, 0.62, 0.28, 0.72]) {
        for (const sd of [1, -1]) {
          cands.push((lw, lh) => {
            const d = sd * (6 + ext(perp, lw, lh));
            return [cx + ux * L * f + d * perp[0], cy + uy * L * f + d * perp[1]];
          });
        }
      }
      place("\\vec r", Z.r, "var(--accent)", cands, { hf: 1.3, rim: 0.4 });
    }

    // ½𝟙 ved sentrum
    {
      const cands = [];
      for (const g of [6, 16, 28]) {
        for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          cands.push((lw, lh) => [cx + sx * (g + 1 + lw / 2), cy + sy * (g + lh / 2)]);
        }
      }
      place("\\tfrac12\\mathbb{1}", Z.half, "var(--muted)", cands, { hf: 1.75, pad: 6 });
    }

    // ── matrisen og tallene, som en blokk midt i feltet ──
    {
      const { my: yM, size: MS } = panel;
      const neg = round(rx / 2, 2) < 0;
      const ph = `\\phantom{${neg ? "-" : ""}0{,}00}`;
      const m2 = `\\begin{pmatrix}${ph}&${ph}\\\\${ph}&${ph}\\end{pmatrix}`;
      const m1 = `\\begin{pmatrix}${ph}\\\\${ph}\\end{pmatrix}`;
      const full = `\\rho = ${m2}`;
      const wPh = mathLabels.width(ph, MS);
      const w2 = mathLabels.width(m2, MS);
      const w1 = mathLabels.width(m1, MS);
      const wFull = mathLabels.width(full, MS);
      const pre = wFull - w2;
      const par = (w1 - wPh) / 2;
      const gap = w2 - w1 - wPh;
      // blokken er så bred som den bredeste linjen: matrisen (med plass til et minus) eller forklaringen
      const blockW = Math.max(wFull + (neg ? 0 : 2 * mathLabels.width("-", MS)), 32 * xsChar);
      const x0 = Math.round(panel.left + Math.max(12, (panel.right - panel.left - blockW) / 2));
      mathLabels.add(x0, yM, full, { color: "var(--fg)", anchor: "start", size: MS });
      const c1 = x0 + pre + par + wPh / 2;
      const c2 = c1 + wPh + gap;
      const em = 1.21 * MS;
      const y1 = yM - ROW_DY * em + ROW_OY * em;
      const y2 = yM + ROW_DY * em + ROW_OY * em;
      const ent = (x, y, v, color) => mathLabels.add(x, y, kn(v), { color, anchor: "middle", size: MS });
      ent(c1, y1, (1 + rz) / 2, "var(--fg)");
      ent(c2, y1, rx / 2, "var(--accent)");
      ent(c1, y2, rx / 2, "var(--accent)");
      ent(c2, y2, (1 - rz) / 2, "var(--fg)");

      // forklaringen under matrisen
      const ind = x0 + 12 * xsChar;
      let ty = yM + 1.45 * em + 14;
      s += text(x0, ty, "diagonalen:");
      s += text(ind, ty, "sannsynlighetene for");
      ty += 17;
      const t2s = "opp og ned langs";
      s += text(ind, ty, t2s);
      mathLabels.add(ind + (t2s.length + 0.3) * xsChar, ty, "z", { color: "var(--muted)", anchor: "start", size: 13 });
      ty += 17;
      s += text(x0, ty, "utenfor:");
      s += text(ind, ty, "koherensene", "var(--accent)");

      // Tr ρ² og |r⃗|, med likhetstegnene under hverandre
      const NS = wide ? 19 : 18;
      const lhs = ["\\operatorname{Tr}\\rho^2", "\\lvert\\vec r\\rvert"];
      const xEq = x0 + Math.max(...lhs.map((t) => mathLabels.width(t, NS)));
      let ny = ty + (wide ? 46 : 40);
      for (const [l, v] of [[lhs[0], pur], [lhs[1], rLen]]) {
        mathLabels.add(xEq, ny, l, { color: "var(--fg)", anchor: "end", size: NS });
        mathLabels.add(xEq, ny, `{}= ${kn(v)}`, { color: "var(--fg)", anchor: "start", size: NS });
        ny += wide ? 36 : 32;
      }
    }

    const deg = (a) => `${a < 0 ? "minus " : ""}${Math.abs(a)} grader`;
    const aria =
      `Blochkula, snittet y = 0. Tilstanden psi 1 står ${deg(t1)} fra z-aksen og psi 2 ${deg(t2)}, med vekten p = ${pn(p)} på psi 1. ` +
      `Blandingen har x-komponenten ${pn(rx)} og z-komponenten ${pn(rz)}, lengden ${pn(rLen)} og sporet av rho i andre ${pn(pur)}. ` +
      `Langs aksen n, ${deg(tn)} fra z-aksen, gir målingen pluss med sannsynligheten ${pct(Pplus)} %. ` +
      "Dra ringene langs randen og firkanten rundt; venstre og høyre piltast dreier n, opp og ned endrer p.";
    stage.setAttribute("aria-label", aria);
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(H)}" aria-hidden="true" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  onResize(render);
  render();
}
