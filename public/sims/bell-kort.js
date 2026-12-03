/**
 * Forhåndsbestemte svar, for FY2045, modulen «Sammenfiltring».
 *
 * Modellen: hvert par forlater kilden med et kort med ferdige svar for de tre aksene â, b̂ og ĉ. Kortet viser
 * fortegnene (a, b, c) til partikkel 1 (Alices). Partikkel 2 (Bobs) har motsatte fortegn, så samme akse gir alltid
 * motsatte resultater. De åtte korttypene, nummerert som i forelesningsnotatene (fortegn for â, b̂, ĉ):
 *   N₁ + + +,  N₂ + + −,  N₃ + − +,  N₄ + − −,  N₅ − + +,  N₆ − + −,  N₇ − − +,  N₈ − − −.
 * Leseren velger antallet N_i av hver type (heltall 0–12, 3 av hver til å begynne med), N = ΣN_i, og
 *   P(a⁺, b⁺) = (N₃ + N₄)/N   (Alice får + langs â og Bob + langs b̂ ⇔ kortet har a = +, b = −),
 *   P(a⁺, c⁺) = (N₂ + N₄)/N,   P(c⁺, b⁺) = (N₃ + N₇)/N.
 * Forskjellen P(a⁺, c⁺) + P(c⁺, b⁺) − P(a⁺, b⁺) = (N₂ + N₇)/N er aldri negativ (Bells ulikhet), og den er null
 * når N₂ = N₇ = 0. Øker N₃ og N₄, vokser begge tellerne like mye, men N vokser også, så i prosent stiger den
 * nederste måleren mindre enn den øverste; den kommer aldri under.
 * Kvantemekanikk for singletten med â ved 0, ĉ ved θ og b̂ ved 2θ (θ fra 0° til 90°, steg 5°, 60° først):
 *   P(a⁺, b⁺) = ½ sin²θ,   P(a⁺, c⁺) = P(c⁺, b⁺) = ½ sin²(θ/2), så høyre side er sin²(θ/2).
 * Kontrolltall: θ = 60°: 37,5 % mot 25 %; θ = 45°: 25 % mot 14,6 %; θ = 90°: 50 % mot 50 %; θ = 0: 0 mot 0.
 *   Like mange av hvert kort: 25 % mot 25 % + 25 % = 50 %. Med N = 0 står «ingen kort» og ingen fyll.
 *
 * Venstre (eller øverst): åtte bunker, én per korttype. En bunke er N_i tynne kortkanter med det øverste kortets
 *   forside på toppen (fortegnene for â, b̂, ĉ; + i aksentfargen, − dempet). En tom bunke er en stiplet forside.
 *   Antallet står ved håndtaket. Under bunken står N_i og merkene for målingene kortet gir + på begge sider i:
 *   a⁺b⁺ fylt, a⁺c⁺ og c⁺b⁺ omriss. På datamaskinen er en kortkant et tynt rektangel; i den smale utgaven, der
 *   kortene ligger tettere, en strek.
 * Høyre (eller nederst): de tre aksene i planet (â opp, ĉ ved θ, b̂ ved 2θ med klokka), og to målere fra 0 til
 *   100 %: P(a⁺, b⁺) i aksentfargen og P(a⁺, c⁺) + P(c⁺, b⁺) som to svakere fyll etter hverandre, med ≤ mellom
 *   dem. Tallet i enden av fyllet er kortenes verdi; trekanten over måleren og tallet under er kvantemekanikkens.
 * Ikke i skala: tykkelsen på kortene.
 *
 * Laget for skjermen på en datamaskin: bunkene til venstre, aksene og målerne til høyre, i høyden fra propen
 * `height`. Er scenen smalere enn WIDE_MIN, står bunkene i to rader over aksene og målerne, og scenen setter sin
 * egen høyde (om lag 680 px). En bunke dras opp og ned i prikken på toppen (med mus også i forsiden), så et sveip
 * ellers på scenen ruller siden. Med scenen i fokus velger ←/→ en bunke og ↑/↓ endrer antallet med 1.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const WIDE_MIN = 600;
const NMAX = 12;
const N0 = 3;
const MONO_CH = 0.6; // bredden av et tegn i monospace, i em

// fortegnene (a, b, c) på partikkel 1 for N₁ … N₈
const CARDS = [
  [1, 1, 1],
  [1, 1, -1],
  [1, -1, 1],
  [1, -1, -1],
  [-1, 1, 1],
  [-1, 1, -1],
  [-1, -1, 1],
  [-1, -1, -1],
];
const AXES = ["\\hat a", "\\hat b", "\\hat c"];
/** Målingene kortet gir + på begge sider i (Bobs svar er motsatt av kortets). */
function tags([a, b, c]) {
  const t = [];
  if (a > 0 && b < 0) t.push("ab");
  if (a > 0 && c < 0) t.push("ac");
  if (c > 0 && b < 0) t.push("cb");
  return t;
}
const TAG_TEX = { ab: "a^+b^+", ac: "a^+c^+", cb: "c^+b^+" };

/** Prosent med én desimal og desimalkomma; hele tall uten desimal («25 %», «37,5 %»). */
function pct(x) {
  const v = Math.round(x * 1000) / 10;
  const s = Number.isInteger(v) ? String(v) : v.toFixed(1);
  return s.replace(".", ",") + " %";
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const counts = Array(8).fill(N0);
  let deg = 60;
  let sel = 2; // bunken piltastene endrer
  let kbd = false;
  let drag = null;
  let geo = null;

  // ── kontroller ──
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;width:100%";
  const label = document.createElement("label");
  const name = document.createElement("span");
  name.innerHTML = `Vinkel ${tex("\\theta")}`;
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = "90";
  input.step = "5";
  input.value = String(deg);
  input.setAttribute("aria-label", "Vinkelen θ mellom â og ĉ og mellom ĉ og b̂, i grader");
  label.append(name, " ", out, input);
  input.addEventListener("input", () => {
    deg = Number(input.value);
    sync();
    render();
  }, { signal });
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "sim-btn";
  reset.textContent = "Like mange av hvert";
  reset.addEventListener("click", () => {
    counts.fill(N0);
    render();
  }, { signal });
  row.append(label, reset);
  controls.append(row);
  function sync() {
    out.textContent = `${deg}°`;
    input.value = String(deg);
  }
  sync();

  // ── dra bunkene ──
  stage.tabIndex = 0;
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const hit = (x, y, mouse) => {
    if (!geo) return -1;
    const rad = mouse ? 14 : 18;
    for (let i = 0; i < 8; i++) {
      const p = geo.piles[i];
      if (Math.hypot(x - p.cx, y - p.hy) <= rad) return i;
    }
    if (!mouse) return -1;
    for (let i = 0; i < 8; i++) {
      const p = geo.piles[i];
      if (Math.abs(x - p.cx) <= p.cw / 2 && y >= p.top && y <= p.bot) return i;
    }
    return -1;
  };
  const setN = (i, n) => {
    const v = Math.max(0, Math.min(NMAX, Math.round(n)));
    if (v !== counts[i]) {
      counts[i] = v;
      render();
    }
  };
  stage.addEventListener("pointerdown", (e) => {
    kbd = false;
    const [x, y] = local(e);
    const i = hit(x, y, e.pointerType === "mouse");
    if (i < 0) return;
    drag = { i, dy: y - geo.piles[i].hy };
    sel = i;
    stage.setPointerCapture(e.pointerId);
    e.preventDefault();
    render();
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (!geo) return;
    const [x, y] = local(e);
    if (drag) {
      const p = geo.piles[drag.i];
      setN(drag.i, (p.hy0 - (y - drag.dy)) / geo.g);
      return;
    }
    stage.style.cursor = hit(x, y, true) >= 0 ? "ns-resize" : "";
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
    if (k !== "ArrowLeft" && k !== "ArrowRight" && k !== "ArrowUp" && k !== "ArrowDown") return;
    e.preventDefault();
    kbd = true;
    if (k === "ArrowLeft") sel = Math.max(0, sel - 1);
    else if (k === "ArrowRight") sel = Math.min(7, sel + 1);
    else {
      setN(sel, counts[sel] + (k === "ArrowUp" ? 1 : -1));
      return;
    }
    render();
  }, { signal });
  stage.addEventListener("focus", () => render(), { signal });
  stage.addEventListener("blur", () => {
    kbd = false;
    render();
  }, { signal });

  function render() {
    const { w, h: hProp } = getSize();
    if (w < 60) return;
    const wide = w >= WIDE_MIN;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const xsPx = 0.72 * rem; // --text-xs
    const smPx = 0.84 * rem; // --text-sm
    const tw = (t, px) => t.length * MONO_CH * px;

    const N = counts.reduce((a, b) => a + b, 0);
    const pr = N ? { ab: (counts[2] + counts[3]) / N, ac: (counts[1] + counts[3]) / N, cb: (counts[2] + counts[6]) / N } : null;
    const th = (deg * Math.PI) / 180;
    const qL = 0.5 * Math.sin(th) ** 2;
    const qR = Math.sin(th / 2) ** 2;

    // ── oppsett ──
    // overskriften: «kilden delte ut N = 24 kort» og hintet, på én linje hvis det er plass
    const HEAD = "kilden delte ut ";
    const nSz = wide ? 13 : 12;
    const headW = tw(HEAD, xsPx) + mathLabels.width("N = 96", nSz) + tw(" kort", xsPx);
    const LONG = "dra prikkene opp og ned";
    const SHORT = "dra prikkene";

    let L; // bunkene
    let A; // aksene
    let M; // målerne
    let H;
    if (wide) {
      const lx0 = 6;
      const lx1 = Math.round(w * 0.6);
      const g = 11;
      const F = 84;
      const HO = 12;
      const yb = 50 + HO + F + NMAX * g;
      const pitch = (lx1 - lx0) / 8;
      const room = lx1 - lx0 - 4 - headW - 16;
      L = {
        lx0, lx1, g, F, HO, pitch, cw: Math.min(48, pitch - 10), rowH: 27, hatSize: 13, signSize: "var(--text-lg)",
        nSize: 15, nY: 17, tagSize: 12, tagY: 42, tagStep: 24, tagH: 19,
        headY: 14, hint: room >= tw(LONG, xsPx) ? LONG : SHORT, hintY: 14,
        pos: Array.from({ length: 8 }, (_, i) => ({ cx: lx0 + pitch * (i + 0.5), yb })),
        bases: [yb],
      };
      const rx0 = lx1 + 26;
      const rx1 = w - 12;
      A = { ox: rx0 + 42, oy: 100, R: 64, lab: 15, note: { x: rx0 + 124, y: 40, w: rx1 - rx0 - 124 } };
      M = { x0: rx0, x1: rx1, y: 214, lab: 15, gut: 22 };
      H = hProp;
    } else {
      const lx0 = 2;
      const lx1 = w - 2;
      const g = 4;
      const F = 56;
      const HO = 10;
      const pitch = (lx1 - lx0) / 4;
      const room = lx1 - lx0 - 4 - headW - 12;
      const oneLine = room >= tw(SHORT, xsPx);
      const topY = oneLine ? 28 : 40; // høyeste plass for håndtaket
      const stack = HO + F + NMAX * g;
      const below = 66; // N_i og merkene under bunken
      const yb1 = topY + stack;
      const yb2 = yb1 + below + 16 + stack;
      L = {
        lx0, lx1, g, F, HO, pitch, cw: Math.min(52, pitch - 20), rowH: 16.5, hatSize: 12, signSize: "var(--text-md)",
        nSize: 14, nY: 14, tagSize: 12, tagY: 35, tagStep: 21, tagH: 17,
        headY: 11, hint: room >= tw(LONG, xsPx) ? LONG : SHORT, hintY: oneLine ? 11 : 25,
        pos: Array.from({ length: 8 }, (_, i) => ({ cx: lx0 + pitch * ((i % 4) + 0.5), yb: i < 4 ? yb1 : yb2 })),
        bases: [yb1, yb2],
      };
      const R = 30;
      const oy = yb2 + 92; // rad 2 har bare ett merke (under N₇), så aksene kan stå tett under N₅ og N₆
      A = { ox: 42, oy, R, lab: 14, note: { x: 112, y: oy - 8, w: w - 118 } };
      M = { x0: 4, x1: w - 6, y: oy + R + 28, lab: 14, gut: 20 };
      H = Math.round(M.y + 176);
    }
    stage.style.height = stage.style.minHeight = H + "px";
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle", size = 15, halo = true) =>
      mathLabels.add(x, y, t, { color, anchor, size, halo });

    let s = "";
    const text = (x, y, t, color = "var(--muted)", anchor = "start", size = "var(--text-sm)", extra = "") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}${extra}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const poly = (pts, style, close = false) =>
      `<path d="${pts.map((p, i) => `${i ? "L" : "M"}${P(p[0])} ${P(p[1])}`).join("")}${close ? "Z" : ""}" style="${style}"/>`;
    const rect = (x, y, rw, rh, rx, style) =>
      `<rect x="${P(x)}" y="${P(y)}" width="${P(rw)}" height="${P(rh)}" rx="${rx}" style="${style}"/>`;
    const tri = (qx, tipY, size = 6) =>
      poly([[qx - size, tipY - 1.5 * size], [qx + size, tipY - 1.5 * size], [qx, tipY]], "fill:var(--fg);stroke:var(--fg);stroke-width:1;stroke-linejoin:round", true);

    // ── bunkene ──
    {
      const { g, F, HO, cw, rowH } = L;
      const ring = kbd && document.activeElement === stage;
      const x0h = L.lx0 + 2;
      const xN = x0h + tw(HEAD, xsPx);
      const nTex = `N = ${N}`;
      s += text(x0h, L.headY, HEAD, "var(--muted)", "start", "var(--text-xs)");
      math(xN, L.headY, nTex, "var(--muted)", "start", nSz);
      s += text(xN + mathLabels.width(nTex, nSz), L.headY, " kort", "var(--muted)", "start", "var(--text-xs)");
      s += text(L.lx1 - 2, L.hintY, L.hint, "var(--muted)", "end", "var(--text-xs)");

      for (const y of L.bases) s += line(L.lx0, y + 1, L.lx1, y + 1, "stroke:var(--border-strong);stroke-width:1.2");


      const piles = [];
      for (let i = 0; i < 8; i++) {
        const { cx, yb } = L.pos[i];
        const n = counts[i];
        const x0 = cx - cw / 2;
        // kortkantene
        for (let k = 0; k < n; k++) {
          if (g >= 8) s += rect(x0, yb - (k + 1) * g + 2, cw, g - 4, 1.5, "fill:var(--bg-elevated);stroke:var(--muted);stroke-width:1");
          else s += line(x0 + 1, yb - k * g - 2, x0 + cw - 1, yb - k * g - 2, "stroke:var(--muted);stroke-width:1.2;stroke-linecap:round");
        }
        const fBot = yb - n * g;
        const fTop = fBot - F;
        const hy = fTop - HO;
        piles.push({ cx, hy, hy0: yb - F - HO, top: fTop, bot: fBot, cw });
        if (ring && i === sel) s += rect(x0 - 4, fTop - 4, cw + 8, F + 8, 7, "fill:none;stroke:var(--accent);stroke-width:1.6");
        if (n === 0) {
          s += rect(x0, fTop, cw, F, 5, "fill:none;stroke:var(--muted);stroke-width:1.2;stroke-dasharray:4 3");
        } else {
          s += rect(x0, fTop, cw, F, 5, "fill:var(--bg-elevated);stroke:var(--muted);stroke-width:1.2");
          const card = CARDS[i];
          for (let r = 0; r < 3; r++) {
            const ry = fTop + (F - 3 * rowH) / 2 + rowH * (r + 0.5);
            math(cx - cw * 0.22, ry, AXES[r], "var(--muted)", "middle", L.hatSize, false);
            const plus = card[r] > 0;
            s += text(cx + cw * 0.2, ry + 1, plus ? "+" : "−", plus ? "var(--accent)" : "var(--muted)", "middle", L.signSize, ";font-weight:700");
          }
        }
        // håndtaket
        s += `<circle cx="${P(cx)}" cy="${P(hy)}" r="18" style="fill:transparent;touch-action:none"/>`;
        s += line(cx, hy + 6, cx, fTop, "stroke:var(--accent);stroke-width:1.4");
        if (ring && i === sel) s += `<circle cx="${P(cx)}" cy="${P(hy)}" r="10.5" style="fill:none;stroke:var(--accent);stroke-width:1.6;pointer-events:none"/>`;
        s += `<circle cx="${P(cx)}" cy="${P(hy)}" r="6.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5;pointer-events:none"/>`;
        // antallet ved håndtaket
        s += text(cx + 14, hy + 1, String(n), "var(--muted)", "start");

        // N_i og merkene
        math(cx, yb + L.nY, `N_${i + 1}`, "var(--fg)", "middle", L.nSize);
        tags(CARDS[i]).forEach((t, j) => {
          const src = TAG_TEX[t];
          const pw = mathLabels.width(src, L.tagSize) + 14;
          const ph = L.tagH;
          const py = yb + L.tagY + j * L.tagStep;
          if (t === "ab") {
            s += rect(cx - pw / 2, py - ph / 2, pw, ph, ph / 2, "fill:var(--accent);stroke:none");
            math(cx, py, src, "var(--accent-contrast)", "middle", L.tagSize, false);
          } else {
            s += rect(cx - pw / 2, py - ph / 2, pw, ph, ph / 2, "fill:none;stroke:var(--muted);stroke-width:1");
            math(cx, py, src, "var(--muted)", "middle", L.tagSize, false);
          }
        });
      }
      geo = { piles, g };
    }

    // ── aksene ──
    {
      const { ox, oy, R } = A;
      const dir = (a) => [Math.sin(a), -Math.cos(a)];
      const arrow = (a) => {
        const [dx, dy] = dir(a);
        const tip = [ox + R * dx, oy + R * dy];
        const back = [tip[0] - 10 * dx, tip[1] - 10 * dy];
        const nx = -dy;
        const ny = dx;
        let o = line(ox, oy, back[0], back[1], "stroke:var(--fg);stroke-width:2;stroke-linecap:round");
        o += poly([tip, [back[0] + 4.5 * nx, back[1] + 4.5 * ny], [back[0] - 4.5 * nx, back[1] - 4.5 * ny]], "fill:var(--fg);stroke:var(--fg);stroke-width:1;stroke-linejoin:round", true);
        return o;
      };
      const arc = (a0, a1, r) => {
        if (a1 - a0 < 1e-6) return "";
        const [x0, y0] = dir(a0);
        const [x1, y1] = dir(a1);
        return `<path d="M${P(ox + r * x0)} ${P(oy + r * y0)}A${r} ${r} 0 0 1 ${P(ox + r * x1)} ${P(oy + r * y1)}" style="fill:none;stroke:var(--muted);stroke-width:1.2"/>`;
      };
      const rArc = Math.round(R * 0.4);
      s += arc(0, th, rArc);
      s += arc(th, 2 * th, rArc + 5);
      s += arrow(2 * th) + arrow(th) + arrow(0);
      s += `<circle cx="${P(ox)}" cy="${P(oy)}" r="2.6" style="fill:var(--fg)"/>`;
      // θ ved buene, når det er plass mellom pilene
      const rT = rArc + 14;
      if (rT * (th / 2) >= 12) {
        for (const a of [th / 2, 1.5 * th]) {
          const [dx, dy] = dir(a);
          math(ox + (rT + (a > th ? 4 : 0)) * dx, oy + (rT + (a > th ? 4 : 0)) * dy, "\\theta", "var(--muted)", "middle", 13);
        }
      }
      // navnene ved spissene, spredd når aksene ligger tett
      const RL = R + 14;
      const d = 21 / RL;
      const pc = Math.max(th, d);
      const pb = Math.max(2 * th, pc + d);
      for (const [a, t] of [[0, "\\hat a"], [pc, "\\hat c"], [pb, "\\hat b"]]) {
        const [dx, dy] = dir(a);
        math(ox + RL * dx, oy + RL * dy, t, "var(--fg)", "middle", A.lab);
      }
      // merknaden
      const lines = [];
      let cur = "";
      for (const wd of "Alice og Bob velger blant disse aksene".split(" ")) {
        const nxt = cur ? `${cur} ${wd}` : wd;
        if (cur && tw(nxt, xsPx) > A.note.w) {
          lines.push(cur);
          cur = wd;
        } else cur = nxt;
      }
      if (cur) lines.push(cur);
      lines.forEach((ln, k) => {
        s += text(A.note.x, A.note.y + k * 15, ln, "var(--muted)", "start", "var(--text-xs)");
      });
    }

    // ── målerne ──
    {
      const { y } = M;
      const x0 = M.x0 + M.gut;
      const x1 = M.x1;
      const len = x1 - x0;
      const X = (p) => x0 + p * len;
      const TH = 18;
      const qText = (qx, ty, v) => {
        const t = pct(v);
        const half = tw(t, smPx) / 2;
        const cx = Math.max(x0 - 4 + half, Math.min(x1 - half, qx));
        s += text(cx, ty, t, "var(--fg)", "middle");
      };
      const track = (ty) =>
        rect(x0, ty, len, TH, 3, "fill:none;stroke:var(--border-strong);stroke-width:1.2") +
        line(X(0.5), ty + 2, X(0.5), ty + TH - 2, "stroke:var(--border-strong);stroke-width:1;stroke-dasharray:2 2");
      const valueAt = (end, ty, v) => {
        const t = pct(v);
        if (end + 6 + tw(t, smPx) <= x1 - 4) s += text(end + 6, ty + TH / 2 + 1, t, "var(--fg)", "start");
        else s += text(end - 6, ty + TH / 2 + 1, t, "var(--fg)", "end");
      };

      // forklaringen på trekanten
      const legT = "kvantemekanikk";
      const legX = x1 - tw(legT, xsPx);
      s += tri(legX - 12, y + 12, 5);
      s += text(x1, y + 8, legT, "var(--muted)", "end", "var(--text-xs)");

      // måler 1: P(a⁺, b⁺)
      const t1 = y + 35;
      math(x0, y + 8, "P(a^+, b^+)", "var(--fg)", "start", M.lab);
      s += track(t1);
      if (pr) {
        if (pr.ab > 0) s += rect(x0, t1, X(pr.ab) - x0, TH, 3, "fill:var(--accent);stroke:none");
        valueAt(X(pr.ab), t1, pr.ab);
      } else s += text(x0 + 8, t1 + TH / 2 + 1, "ingen kort", "var(--muted)", "start");
      s += tri(X(qL), t1 - 2);
      qText(X(qL), t1 + TH + 12, qL);

      // måler 2: P(a⁺, c⁺) + P(c⁺, b⁺), med ≤ foran
      const t2 = y + 117;
      math(M.x0 + M.gut / 2 - 2, y + 88, "\\le", "var(--fg)", "middle", M.lab + 3);
      math(x0, y + 88, "P(a^+, c^+) + P(c^+, b^+)", "var(--fg)", "start", M.lab);
      s += track(t2);
      if (pr) {
        const e1 = X(pr.ac);
        const e2 = X(pr.ac + pr.cb);
        if (pr.ac > 0) s += rect(x0, t2, e1 - x0, TH, 3, "fill:var(--accent);fill-opacity:0.5;stroke:none");
        if (pr.cb > 0) s += rect(e1, t2, e2 - e1, TH, 3, "fill:var(--accent);fill-opacity:0.5;stroke:none");
        if (pr.ac > 0 && pr.cb > 0) s += line(e1, t2, e1, t2 + TH, "stroke:var(--canvas-bg);stroke-width:2");
        valueAt(e2, t2, pr.ac + pr.cb);
      } else s += text(x0 + 8, t2 + TH / 2 + 1, "ingen kort", "var(--muted)", "start");
      s += tri(X(qR), t2 - 2);
      qText(X(qR), t2 + TH + 12, qR);

      // skalaen
      const sy = y + 166;
      s += text(x0, sy, "0", "var(--muted)", "middle", "var(--text-xs)");
      s += text(X(0.5), sy, "50 %", "var(--muted)", "middle", "var(--text-xs)");
      s += text(x1, sy, "100 %", "var(--muted)", "end", "var(--text-xs)");
    }

    // ── beskrivelse ──
    const plain = (v) => pct(v).replace(" ", " ");
    const cards = counts.map((n, i) => `N${i + 1} = ${n}`).join(", ");
    const aria = pr
      ? `Kortbunkene: ${cards}, i alt ${N} kort. Kortene gir P(a+, b+) = ${plain(pr.ab)} og ` +
        `P(a+, c+) + P(c+, b+) = ${plain(pr.ac)} + ${plain(pr.cb)} = ${plain(pr.ac + pr.cb)}.`
      : "Alle bunkene er tomme: ingen kort.";
    stage.setAttribute(
      "aria-label",
      `${aria} Kvantemekanikken med θ = ${deg}° gir ${plain(qL)} og ${plain(qR)}. Piltastene velger en bunke og endrer antallet.`,
    );
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(H)}" aria-hidden="true" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  onResize(render);
  render();
}
