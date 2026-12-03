/**
 * Prøvefunksjoner i en boks, for FY2045, modulen «Variasjonsmetoden».
 *
 * Boksen 0 ≤ x ≤ L. Prøvefunksjonen ψ er en knekt linje (rette stykker) gjennom ψ(0) = 0, sju punkter ved
 * x_i = iL/8 (i = 1 … 7) med høydene h_i (begge fortegn) og ψ(L) = 0. Punktene dras loddrett, |h_i| ≤ 1,15
 * (forhåndsvalgene har toppen 1), og fester seg ved 0.
 *
 * Enheter: L = 1 og E₁ = π²ħ²/2mL² = 1, så E_n = n². Eksakt for en knekt linje, med Δx = 1/8 og h₀ = h₈ = 0:
 *   ∫|ψ′|² dx = Σ (h_{i+1} − h_i)²/Δx,   ∫ψ² dx = Σ Δx (h_i² + h_i h_{i+1} + h_{i+1}²)/3,
 *   ⟨H⟩/E₁ = (1/π²) ∫|ψ′|² / ∫ψ².
 * Vektene |c_n|² = c_n²/∫ψ², med c_n = √2 ∫ψ sin(nπx) dx = −√2/(nπ)² · Σ_i Δs_i sin(nπx_i), der
 *   Δs_i = (h_{i+1} − h_i)/Δx − (h_i − h_{i−1})/Δx er knekken i punkt i. Σ|c_n|² = 1 og Σ|c_n|² n² = ⟨H⟩/E₁.
 * Kontrolltall: Trekant ⟨H⟩ = 12/π² = 1,216 E₁ (n = 1: 98,55 %, n = 3: 1,22 %, n = 5: 0,16 %);
 *   Sinus h_i = sin(πi/8): 1,0129 E₁, det laveste sju punkter kan gi (n = 1: 99,997 %);
 *   Antisymmetrisk: 4,863 E₁ (n = 2: 98,55 %, n = 6: 1,22 %, null på alle odde n).
 *
 * Venstre (eller øverst): boksen med veggene, aksen ψ = 0 midt i høyden, ψ med en svak fyll mot aksen, de sju
 *   punktene og en stiplet ψ₁ ∝ sin(πx/L) med samme ∫ψ² og fortegnet som gir c₁ ≥ 0 (klippet ved kanten av
 *   boksen når den blir høyere enn 1,15). Er alle punktene på aksen, er ψ = 0, og nivåsiden sier at det ikke er
 *   noen tilstand.
 * Høyre (eller nederst): energinivåene n = 1 … 8. Nedre del av aksen er lineær fra 0 til 10E₁ (n = 1, 2, 3);
 *   over et aksebrudd ved 10E₁ står n = 4 … 8 med like store sprang, ikke i skala. Under hver nivålinje henger
 *   en stolpe med lengden |c_n|² (synlig minst 2 px når vekten er minst 0,05 %), så plassen over nivået er fri.
 *   ⟨H⟩ er en linje i aksentfargen; over bruddet står den lineært mellom de tegnede nivåene (10E₁ ved bruddet,
 *   16E₁, 25E₁, …, 64E₁), så den alltid ligger mellom de riktige nivåene. Over 64E₁ står linjen ved 64E₁ med en
 *   pil oppover, og merket har den sanne verdien.
 *   Vekten på n > 8 har ingen stolpe; er den minst 1 %, står den som et tall ved overskriften.
 *   Tallet ved en stolpe har én desimal, men en vekt under 1 vises aldri som 100,0 % (Sinus: 99,99 %).
 *
 * Laget for skjermen på en datamaskin: boksen og nivåene side om side i høyden fra propen `height`.
 * Er scenen smalere enn WIDE_MIN, står boksen over nivåene, og scenen setter sin egen høyde (PHONE_H).
 * Punktene dras bare fra selve punktet (treffradius 14 px med mus, 18 px med finger), så et sveip ellers på
 * scenen ruller siden. Med scenen i fokus velger ←/→ et punkt og ↑/↓ flytter det 0,05.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const WIDE_MIN = 600;
const PHONE_H = 640;
const DX = 1 / 8;
const XS = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => i * DX);
const HMAX = 1.15; // største |h_i|
const KEY_STEP = 0.05;
const SNAP0 = 0.025; // et punkt nærmere 0 enn dette fester seg på aksen
const NLEV = 8; // nivåene som tegnes
const ELIN = 10; // toppen av den lineære delen av energiaksen, i E₁
const LIN_FRAC = 0.68; // andelen av høyden den lineære delen tar
const W_MIN = 0.0005; // 0,05 %: minste vekt som får stolpe og tall
const MONO_CH = 0.6; // bredden av et tegn i monospace, i em

const PRESETS = [
  { name: "Trekant", h: [1, 2, 3, 4, 3, 2, 1].map((v) => v / 4) },
  { name: "Sinus", h: [1, 2, 3, 4, 5, 6, 7].map((i) => Math.sin((Math.PI * i) / 8)) },
  { name: "Antisymmetrisk", h: [1, 2, 1, 0, -1, -2, -1].map((v) => v / 2) },
];

const num = (x, d = 2) => x.toFixed(d).replace(".", "{,}");
const plain = (x, d = 2) => x.toFixed(d).replace(".", ",").replace("-", "−");
/** En vekt som prosent med én desimal; en vekt under 1 vises aldri som 100,0 %. */
function pct(wt) {
  const v = wt * 100;
  let s = v.toFixed(1);
  if (s === "100.0" && wt < 1 - 1e-12) s = (Math.floor(v * 100) / 100).toFixed(2);
  return s.replace(".", ",") + " %";
}

// ── fysikken ──────────────────────────────────────────────────────────────
/** ⟨H⟩/E₁, ∫ψ², vektene |c_n|² for n = 1 … NLEV og c₁, eller null når ψ = 0. */
function analyse(h7) {
  const h = [0, ...h7, 0];
  let K = 0;
  let N = 0;
  for (let i = 0; i < 8; i++) {
    K += (h[i + 1] - h[i]) ** 2 / DX;
    N += (DX * (h[i] * h[i] + h[i] * h[i + 1] + h[i + 1] * h[i + 1])) / 3;
  }
  if (N < 1e-9) return null;
  const ds = [];
  for (let i = 1; i <= 7; i++) ds.push((h[i + 1] - h[i]) / DX - (h[i] - h[i - 1]) / DX);
  const c = [];
  for (let n = 1; n <= NLEV; n++) {
    let s = 0;
    for (let i = 1; i <= 7; i++) s += ds[i - 1] * Math.sin(n * Math.PI * XS[i]);
    c.push((-Math.SQRT2 / (n * Math.PI) ** 2) * s);
  }
  return { H: K / N / (Math.PI * Math.PI), N, w: c.map((v) => (v * v) / N), c1: c[0] };
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const hs = PRESETS[0].h.slice();
  let sel = 3; // punktet piltastene flytter
  let drag = null;
  let geo = null;
  let kbd = false;

  // ── kontroller ──
  const row = document.createElement("div");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Prøvefunksjon");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center;width:100%";
  const btns = PRESETS.map((p) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.textContent = p.name;
    b.addEventListener("click", () => {
      p.h.forEach((v, i) => (hs[i] = v));
      render();
    }, { signal });
    return b;
  });
  row.append(...btns);
  controls.append(row);

  // ── dra punktene ──
  stage.tabIndex = 0;
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const hit = (x, y, rad) => {
    if (!geo) return -1;
    let best = -1;
    let bd = rad;
    for (let i = 0; i < 7; i++) {
      const d = Math.hypot(x - geo.X(XS[i + 1]), y - geo.Y(hs[i]));
      if (d <= bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  };
  const setH = (i, v) => {
    let u = Math.max(-HMAX, Math.min(HMAX, v));
    if (Math.abs(u) < SNAP0) u = 0;
    u = Math.round(u * 1000) / 1000;
    if (u !== hs[i]) {
      hs[i] = u;
      render();
    }
  };
  stage.addEventListener("pointerdown", (e) => {
    kbd = false;
    const [x, y] = local(e);
    const i = hit(x, y, e.pointerType === "mouse" ? 14 : 18);
    if (i < 0) return;
    drag = { i, dy: y - geo.Y(hs[i]) };
    sel = i;
    stage.setPointerCapture(e.pointerId);
    e.preventDefault();
    render();
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (!geo) return;
    const [x, y] = local(e);
    if (drag) {
      setH(drag.i, geo.inv(y - drag.dy));
      return;
    }
    stage.style.cursor = hit(x, y, 14) >= 0 ? "ns-resize" : "";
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
    else if (k === "ArrowRight") sel = Math.min(6, sel + 1);
    else {
      setH(sel, hs[sel] + (k === "ArrowUp" ? KEY_STEP : -KEY_STEP));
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
    const H = wide ? hProp : PHONE_H;
    stage.style.height = stage.style.minHeight = H + "px";
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle", size = 15, valign = "middle") =>
      mathLabels.add(x, y, t, { color, anchor, size, valign, halo: true });

    const res = analyse(hs);
    const preset = PRESETS.findIndex((p) => p.h.every((v, i) => Math.abs(v - hs[i]) < 1e-9));
    btns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === preset)));

    let s = "";
    const text = (x, y, t, color = "var(--muted)", anchor = "start", size = "var(--text-sm)") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const poly = (pts, style, close = false) =>
      `<path d="${pts.map((p, i) => `${i ? "L" : "M"}${P(p[0])} ${P(p[1])}`).join("")}${close ? "Z" : ""}" style="${style}"/>`;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const smPx = 0.84 * rem; // --text-sm

    // ── paneler ──
    let box;
    let en;
    if (wide) {
      const lw = Math.round(w * 0.56);
      box = { x0: 26, x1: lw - 26, top: 32, bot: H - 32, hintY: 16 };
      en = { ax: lw + 50, x1: w - 10, top: 46, bot: H - 24, headY: 16 };
    } else {
      box = { x0: 24, x1: w - 24, top: 30, bot: 256, hintY: 13 };
      en = { ax: 54, x1: w - 10, top: 334, bot: H - 22, headY: 298 };
    }

    // ── boksen ──
    const X = (x) => box.x0 + x * (box.x1 - box.x0);
    const mid = (box.top + box.bot) / 2;
    const sc = ((box.bot - box.top) / 2 - 10) / HMAX;
    const Y = (v) => mid - v * sc;
    const inv = (py) => (mid - py) / sc;
    geo = { X, Y, inv };
    {
      s += text(box.x1, box.hintY, "dra punktene", "var(--muted)", "end", "var(--text-xs)");
      // midten av boksen
      s += line(X(0.5), box.top, X(0.5), box.bot, "stroke:var(--border);stroke-width:1;stroke-dasharray:4 4");
      // aksen ψ = 0
      s += line(X(0), mid, X(1), mid, "stroke:var(--border-strong);stroke-width:1.2");

      const pts = [0, ...hs, 0].map((v, i) => [X(XS[i]), Y(v)]);
      if (res) s += poly([...pts], "fill:var(--accent);fill-opacity:0.14;stroke:none", true);

      // ψ₁ med samme ∫ψ², stiplet, klippet til boksen
      let psi1 = null;
      if (res) {
        const A = Math.sqrt(2 * res.N) * (res.c1 < -1e-9 ? -1 : 1);
        psi1 = A;
        const q = [];
        for (let k = 0; k <= 96; k++) q.push([X(k / 96), Y(A * Math.sin((Math.PI * k) / 96))]);
        s += `<defs><clipPath id="pb-clip"><rect x="${P(X(0))}" y="${P(box.top)}" width="${P(X(1) - X(0))}" height="${P(box.bot - box.top)}"/></clipPath></defs>`;
        s += `<g clip-path="url(#pb-clip)">${poly(q, "fill:none;stroke:var(--muted);stroke-width:1.2;stroke-dasharray:4 4")}</g>`;
      }

      // prøvefunksjonen
      s += poly(pts, "fill:none;stroke:var(--fg);stroke-width:2.2;stroke-linejoin:round");

      // veggene
      s += line(X(0), box.bot, X(0), box.top, "stroke:var(--fg);stroke-width:3");
      s += line(X(1), box.bot, X(1), box.top, "stroke:var(--fg);stroke-width:3");
      for (const [x, t] of [[0, "0"], [0.5, "L/2"], [1, "L"]]) math(X(x), box.bot + 14, t, "var(--muted)", "middle", 14);

      // punktene
      const ring = kbd && document.activeElement === stage;
      for (let i = 0; i < 7; i++) {
        const cx = X(XS[i + 1]);
        const cy = Y(hs[i]);
        s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="14" style="fill:transparent;touch-action:none;cursor:ns-resize"/>`;
        if (ring && i === sel) s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="10.5" style="fill:none;stroke:var(--accent);stroke-width:1.6;pointer-events:none"/>`;
        s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="6" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5;pointer-events:none"/>`;
      }

      // merket ψ₁: der det står lengst fra den knekte linjen og punktene
      if (psi1 !== null) {
        const sg = psi1 >= 0 ? 1 : -1;
        const segDist = (px, py) => {
          let d = Infinity;
          for (let i = 0; i < 8; i++) {
            const [ax, ay] = pts[i];
            const [bx, by] = pts[i + 1];
            const vx = bx - ax;
            const vy = by - ay;
            const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
            d = Math.min(d, Math.hypot(px - ax - t * vx, py - ay - t * vy));
          }
          for (let i = 1; i <= 7; i++) d = Math.min(d, Math.hypot(px - pts[i][0], py - pts[i][1]) - 6);
          return d;
        };
        let best = null;
        for (const xf of [0.5, 0.4, 0.6, 0.32, 0.68, 0.24, 0.76]) {
          for (const side of [1, -1]) {
            const yc = Y(psi1 * Math.sin(Math.PI * xf));
            const py = yc + side * sg * 17;
            if (py < box.top + 12 || py > box.bot - 12) continue;
            const cand = { x: X(xf) + 4, y: py, d: segDist(X(xf) + 4, py) };
            if (!best || cand.d > best.d + 0.5) best = cand;
            if (cand.d >= 22) {
              best = cand;
              break;
            }
          }
          if (best && best.d >= 22) break;
        }
        if (best) math(best.x, best.y, "\\psi_1", "var(--muted)", "middle", 15);
      }
    }

    // ── nivåene ──
    {
      const { ax, x1, top, bot } = en;
      const linH = LIN_FRAC * (bot - top);
      const yLinTop = bot - linH; // 10E₁, ved aksebruddet
      const step = (yLinTop - top) / 5;
      const yE = (e) => bot - (e / ELIN) * linH; // den lineære delen
      const yN = (n) => (n <= 3 ? yE(n * n) : yLinTop - step * (n - 3));
      // over bruddet: lineært mellom de tegnede nivåene (10E₁ ved bruddet, så 16E₁, 25E₁, …, 64E₁)
      const knots = [[ELIN, yLinTop], ...[4, 5, 6, 7, 8].map((n) => [n * n, yN(n)])];
      const yOf = (e) => {
        if (e <= ELIN) return yE(e);
        for (let k = 1; k < knots.length; k++) {
          const [e0, y0] = knots[k - 1];
          const [e1, y1] = knots[k];
          if (e <= e1) return y0 + ((e - e0) / (e1 - e0)) * (y1 - y0);
        }
        return knots[knots.length - 1][1];
      };
      const yBreak = yLinTop;
      const boxes = []; // tekst og stolper som merket ⟨H⟩ må unngå

      const xsPx = 0.72 * rem; // --text-xs
      const head = "vekt på hvert nivå";
      const headW = head.length * MONO_CH * xsPx;
      s += text(ax + 2, en.headY, head, "var(--muted)", "start", "var(--text-xs)");
      boxes.push([ax, en.headY - 8, ax + 4 + headW, en.headY + 8]);
      // vekten over n = 8 har ingen stolpe; er den minst 1 %, står den ved overskriften
      const rest = res ? Math.max(0, 1 - res.w.reduce((a, b) => a + b, 0)) : 0;
      if (rest >= 0.01) {
        const t = `: ${pct(rest)}`;
        const tw = t.length * MONO_CH * xsPx;
        const wm = mathLabels.width("n > 8", 12);
        const x0r = x1 - tw - wm;
        const ny = x0r < ax + 2 + headW + 10 ? en.headY + 15 : en.headY;
        math(x0r, ny, "n > 8", "var(--muted)", "start", 12);
        s += text(x0r + wm, ny, t.replace(" ", "&#160;").replace(" ", "&#160;"), "var(--muted)", "start", "var(--text-xs)");
        boxes.push([x0r - 2, ny - 8, x1, ny + 8]);
      }

      // aksen med et brudd ved 10E₁
      s += line(ax, bot, ax, yBreak + 4, "stroke:var(--border-strong);stroke-width:1.2");
      s += line(ax, yBreak - 4, ax, top - 12, "stroke:var(--border-strong);stroke-width:1.2");
      for (const yy of [yBreak + 4, yBreak - 4]) s += line(ax - 6, yy + 3, ax + 6, yy - 3, "stroke:var(--border-strong);stroke-width:1.2");
      s += line(ax - 5, bot, ax, bot, "stroke:var(--border-strong);stroke-width:1.2");
      s += text(ax - 8, bot, "0", "var(--muted)", "end", "var(--text-xs)");

      // stolpene henger under nivålinjen, så plassen over et nivå er fri for ⟨H⟩
      const BAR = 7;
      const full = x1 - ax - 2 - Math.ceil(8 * MONO_CH * smPx) - 6; // stolpen for vekten 1
      const labels = [];
      for (let n = 1; n <= NLEV; n++) {
        const y = yN(n);
        s += line(ax - 5, y, ax, y, "stroke:var(--border-strong);stroke-width:1.2");
        math(ax - 8, y, n === 1 ? "E_1" : `${n * n}E_1`, "var(--muted)", "end", 13);
        const wt = res ? res.w[n - 1] : 0;
        if (wt < W_MIN) {
          s += line(ax, y, x1, y, "stroke:var(--border);stroke-width:1");
          continue;
        }
        const len = Math.max(2, wt * full);
        s += `<rect x="${P(ax + 1)}" y="${P(y)}" width="${P(len)}" height="${BAR}" style="fill:var(--accent);fill-opacity:0.7"/>`;
        boxes.push([ax, y - 0.5, ax + 1 + len, y + BAR + 0.5]);
        const t = pct(wt);
        const lx = ax + 1 + len + 6;
        const ly = y + BAR / 2;
        const tw = t.length * MONO_CH * smPx;
        // hjelpelinjen går over stolpen og fortsetter etter tallet
        s += line(ax, y, ax + 1 + len, y, "stroke:var(--border);stroke-width:1");
        if (lx + tw + 4 < x1) s += line(lx + tw + 4, y, x1, y, "stroke:var(--border);stroke-width:1");
        labels.push([lx, ly, t, tw]);
        boxes.push([lx - 3, ly - smPx * 0.62, lx + tw + 3, ly + smPx * 0.62]);
      }

      if (!res) {
        const cx = (ax + x1) / 2;
        const cy = yE(5);
        const t = " er ingen tilstand";
        const wm = mathLabels.width("\\psi = 0", 15);
        const wt = t.length * MONO_CH * smPx;
        const x0 = cx - (wm + wt) / 2;
        math(x0, cy, "\\psi = 0", "var(--fg)", "start", 15);
        s += text(x0 + wm, cy, t.replace(/ /g, "&#160;"), "var(--fg)", "start");
      } else {
        const EMAX = NLEV * NLEV;
        const over = res.H > EMAX;
        const yH = over ? yN(NLEV) : yOf(res.H);
        const xEnd = ax + 1 + full;

        // merket ⟨H⟩: over, under eller i enden av linjen, der det ikke dekker tekst eller en stolpe
        const lab = `\\langle H\\rangle = ${num(res.H)}\\,E_1`;
        const lw = mathLabels.width(lab, 16);
        const lh = 20;
        const overlap = (l, t, r, b) =>
          boxes.reduce((a, [bl, bt, br, bb]) => a + Math.max(0, Math.min(r, br) - Math.max(l, bl)) * Math.max(0, Math.min(b, bb) - Math.max(t, bt)), 0);
        const xrsSide = [xEnd, x1];
        for (let xr = xEnd - 16; xr - lw >= ax + 4; xr -= 16) xrsSide.push(xr);
        const xrsMid = [];
        for (let xr = x1; xr - lw >= ax + 48; xr -= 16) xrsMid.push(xr);
        const order = res.H <= ELIN ? ["over", "under", "midt"] : ["midt", "over", "under"];
        let pos = null;
        let fallback = null;
        for (const side of order) {
          const yc = side === "over" ? yH - (lh / 2 + 5) : side === "under" ? yH + lh / 2 + 5 : yH;
          if (yc - lh / 2 < 2 || yc + lh / 2 > H - 2) continue;
          for (const xr of side === "midt" ? xrsMid : xrsSide) {
            const o = overlap(xr - lw, yc - lh / 2, xr, yc + lh / 2);
            if (o === 0) {
              pos = { xr, yc, side };
              break;
            }
            if (!fallback || o < fallback.o) fallback = { xr, yc, side, o };
          }
          if (pos) break;
        }
        pos = pos || fallback;

        // linjen, med glipe der den krysser et tall, og kortere når merket står i enden av den
        const xLine = pos.side === "midt" ? Math.min(xEnd, pos.xr - lw - 8) : xEnd;
        const gaps = labels
          .filter(([, ly]) => Math.abs(ly - yH) < smPx * 0.62 + 1.5)
          .map(([lx, , , tw]) => [lx - 4, lx + tw + 4])
          .sort((a, b) => a[0] - b[0]);
        let xa = ax;
        for (const [g0, g1] of gaps) {
          if (g0 > xa) s += line(xa, yH, Math.min(g0, xLine), yH, "stroke:var(--accent);stroke-width:2.4");
          xa = Math.max(xa, g1);
        }
        if (xa < xLine) s += line(xa, yH, xLine, yH, "stroke:var(--accent);stroke-width:2.4");
        if (over) s += poly([[xLine - 6, yH + 1], [xLine, yH - 9], [xLine + 6, yH + 1]], "fill:var(--accent);stroke:var(--accent);stroke-width:1;stroke-linejoin:round", true);
        math(pos.xr, pos.yc, lab, "var(--accent)", "end", 16);
      }
      for (const [lx, ly, t] of labels) s += text(lx, ly, t.replace(" ", "&#160;"), "var(--muted)", "start");
    }

    // ── beskrivelse ──
    let aria;
    if (!res) aria = "Alle punktene ligger på aksen, så ψ = 0, og det er ingen tilstand.";
    else {
      const name = preset >= 0 ? `Prøvefunksjonen «${PRESETS[preset].name}».` : "En prøvefunksjon du har dratt.";
      const ws = res.w
        .map((wt, i) => [wt, i + 1])
        .filter(([wt]) => wt >= 0.01)
        .map(([wt, n]) => `n = ${n}: ${pct(wt)}`)
        .join(", ");
      const rest = 1 - res.w.reduce((a, b) => a + b, 0);
      aria =
        `${name} Forventningsverdien av H er ${plain(res.H)} E1. Vekt på nivåene: ${ws || "under 1 % på hvert av nivåene 1 til 8"}` +
        (rest >= 0.01 ? `, over n = 8: ${pct(rest)}.` : ".");
    }
    stage.setAttribute("aria-label", aria + " Piltastene velger et punkt og flytter det.");
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(H)}" aria-hidden="true" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  onResize(render);
  render();
}
