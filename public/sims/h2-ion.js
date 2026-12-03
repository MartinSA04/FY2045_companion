/**
 * Hydrogenmolekylionet H₂⁺, for FY2045, modulen «Variasjonsmetoden».
 *
 * To protoner A og B ligger i ro i avstanden R fra hverandre, på en vannrett linje med midtpunktet i origo.
 * Prøvefunksjonen er summen av en 1s-tilstand på hvert proton:
 *   ψ₀(r) = e^{−r/a₀}/√(πa₀³),  ψ = [ψ₀(r_A) + ψ₀(r_B)]/√(2(1 + I)),
 * med overlappet I = e^{−x}(1 + x + x²/3) og x = R/a₀ (a₀ = 0,529 Å). Energien er ⟨H⟩ for elektronet pluss
 * frastøtningen e²/4πε₀R mellom protonene:
 *   E(R) = F(x) · 13,6057 eV,
 *   F(x) = −1 + (2/x)·[(1 − (2/3)x²)e^{−x} + (1 + x)e^{−2x}] / [1 + (1 + x + x²/3)e^{−x}],
 * som går mot −1 (ett hydrogenatom og et fritt proton, «H + p») når x → ∞.
 * Kontrollverdier: minimum ved x = 2,493 (R = 1,32 Å), F = −1,1297, E = −15,37 eV, 1,76 eV under −13,61 eV.
 * Kurven krysser −13,6 eV igjen ved R = 0,81 Å på siden med små R. Målt: R = 1,06 Å, E = −16,4 eV.
 *
 * Venstre (eller øverst): ionet i fast lengdeskala (vinduet er WIN Å bredt, samme skala på tvers og opp, så
 *   leseren ser R endre seg). Tettheten |ψ|² i planet gjennom begge protonene er et bilde i aksentfargen med
 *   alfa = min(1, (ρ/ρ_ref)^0,5), der ρ_ref = 1,3 · 1/(2πa₀³) er den samme for alle R (tettheten ved et proton
 *   når ett fritt hydrogenatom deles likt på to). Ved R nær 4 Å når den svake halen (alfa under 0,05) kanten
 *   av feltet; der tones den ut over de ytterste FADE pikslene, så bildet ikke får en synlig kant. Protonene
 *   dras sideveis og flytter seg symmetrisk om midtpunktet, 0,4 Å ≤ R ≤ 4,0 Å. En målestrek under protonene
 *   viser R, og en skalastrek viser 1 Å. Protonene er tegnet mye større enn de er.
 * Høyre (eller nederst): E mot R, R-aksen fra 0 til 4 Å (kurven fra 0,4 Å) og E fra −16,8 til −11,0 eV.
 *   «H + p» (−13,6 eV) er en tynn heltrukket linje. Det målte ionet er en stiplet linje ved −16,4 eV, merket
 *   «målt, −16,4 eV», med et lite loddrett merke ved R = 1,06 Å; i modulen er en stiplet vannrett linje alltid
 *   den sanne energien. Den valgte R er en prikket loddrett strek med en prikk på kurven og verdien
 *   E = … eV ved prikken. Ligger E over grafen (R under omtrent 0,66 Å), står en pil opp over toppen av grafen
 *   i stedet for prikken, med den sanne verdien ved pila. Merkene plasseres der de ikke treffer kurver,
 *   linjer eller hverandre.
 *
 * Laget for skjermen på en datamaskin: ionet og grafen side om side i høyden fra propen `height`. Er scenen
 * smalere enn WIDE_MIN, står ionet over grafen, og scenen setter sin egen høyde.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const WIDE_MIN = 600;
const PHONE_H = 620;
const PHONE_ION_H = 250;
const A0 = 0.529177; // Å
const RY = 13.6057; // eV
const RMIN = 0.4;
const RAX = 0; // grafens R-akse starter her, så den loddrette aksen står ved R = 0
const RMAX = 4.0;
const R_START = 3.0;
const KEY_STEP = 0.05;
const EMIN = -16.8;
const EMAX = -11.0;
const E_H = -RY; // H + p
const MEAS = { R: 1.06, E: -16.4 };
const WIN = 7.6; // Å over ionets bredde
const GX = 160; // piksler på tvers i tetthetsbildet
const RHO_REF = 1.3 * 0.5; // i enheter av 1/(πa₀³)
const FADE = 28; // px: den svake halen tones ut mot sidekantene av ionets felt

const plain = (x, d = 2) => x.toFixed(d).replace("-", "−").replace(".", ",");
const num = (x, d = 2) => x.toFixed(d).replace(".", "{,}"); // for KaTeX
const clampR = (r) => Math.round(Math.min(RMAX, Math.max(RMIN, r)) * 100) / 100;

// ── fysikken ──────────────────────────────────────────────────────────────
function F(x) {
  const e1 = Math.exp(-x);
  const e2 = Math.exp(-2 * x);
  return -1 + (2 / x) * (((1 - (2 / 3) * x * x) * e1 + (1 + x) * e2) / (1 + (1 + x + (x * x) / 3) * e1));
}
const energy = (R) => F(R / A0) * RY;
const overlap = (x) => Math.exp(-x) * (1 + x + (x * x) / 3);

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { R: R_START };
  let geo = null;
  let drag = null; // { side: −1 (A) | 1 (B), dx: pekeren minus protonets x }

  // ── kontroller ──
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;width:100%";
  const label = document.createElement("label");
  const name = document.createElement("span");
  name.innerHTML = `Avstand ${tex("R")} `;
  const out = document.createElement("output");
  name.append(out);
  const input = document.createElement("input");
  input.type = "range";
  input.min = String(RMIN);
  input.max = String(RMAX);
  input.step = "0.01";
  input.value = String(state.R);
  input.setAttribute("aria-label", "Avstanden R mellom protonene, i ångström");
  label.append(name, input);
  input.addEventListener("input", () => {
    state.R = clampR(Number(input.value));
    sync();
    render();
  }, { signal });
  row.append(label);
  controls.append(row);

  function sync() {
    out.textContent = `${plain(state.R)} Å`;
    input.value = String(state.R);
  }
  sync();

  // ── tetthetsbildet ──
  const probe = document.createElement("canvas");
  probe.width = probe.height = 1;
  const pctx = probe.getContext("2d", { willReadFrequently: true });
  function rgbOf(color) {
    pctx.clearRect(0, 0, 1, 1);
    pctx.fillStyle = color;
    pctx.fillRect(0, 0, 1, 1);
    const d = pctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  }
  const img = document.createElement("canvas");
  const ictx = img.getContext("2d");
  /** Tettheten over rektangelet (x0, y0, bredde, høyde i Å, y opp), GX × gy piksler, wPx piksler bredt på scenen. */
  function densityURL(R, x0, y0, wA, hA, gy, wPx) {
    if (img.width !== GX || img.height !== gy) {
      img.width = GX;
      img.height = gy;
    }
    const accent = getComputedStyle(stage).getPropertyValue("--accent").trim() || getComputedStyle(stage).color;
    const [r, g, b] = rgbOf(accent);
    const idata = ictx.createImageData(GX, gy);
    const d = idata.data;
    const norm = 1 / (2 * (1 + overlap(R / A0)));
    const xa = -R / 2;
    const xb = R / 2;
    for (let j = 0; j < gy; j++) {
      const y = y0 - (hA * (j + 0.5)) / gy;
      const y2 = y * y;
      for (let i = 0; i < GX; i++) {
        const x = x0 + (wA * (i + 0.5)) / GX;
        const edge = (Math.min(i + 0.5, GX - i - 0.5) * wPx) / GX;
        const t = Math.min(1, edge / FADE);
        const fade = t * t * (3 - 2 * t);
        const ra = Math.sqrt((x - xa) ** 2 + y2) / A0;
        const rb = Math.sqrt((x - xb) ** 2 + y2) / A0;
        const psi = Math.exp(-ra) + Math.exp(-rb);
        const rho = psi * psi * norm; // i enheter av 1/(πa₀³)
        const k = (j * GX + i) * 4;
        d[k] = r;
        d[k + 1] = g;
        d[k + 2] = b;
        d[k + 3] = Math.round(255 * fade * Math.min(1, Math.sqrt(rho / RHO_REF)));
      }
    }
    ictx.putImageData(idata, 0, 0);
    return img.toDataURL();
  }

  // ── bredden av en SVG-tekst, målt i et skjult span i scenen (tømmes ved onResize, når fontene kan ha endret seg) ──
  const widths = new Map();
  function textWidth(t, size) {
    const key = size + "|" + t;
    if (!widths.has(key)) {
      const sp = document.createElement("span");
      sp.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;white-space:pre;font-family:var(--font-mono);font-size:${size}`;
      sp.textContent = t;
      stage.append(sp);
      widths.set(key, sp.getBoundingClientRect().width);
      sp.remove();
    }
    return widths.get(key);
  }

  // ── dra protonene ──
  stage.tabIndex = 0;
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  /** Protonet under pekeren: −1 (A, venstre), 1 (B, høyre) eller 0. */
  const hit = (x, y) => {
    if (!geo) return 0;
    const { cx, cy, S } = geo;
    const da = Math.hypot(x - (cx - (state.R / 2) * S), y - cy);
    const db = Math.hypot(x - (cx + (state.R / 2) * S), y - cy);
    if (Math.min(da, db) > 16) return 0;
    if (Math.abs(da - db) < 0.5) return x < cx ? -1 : 1;
    return da < db ? -1 : 1;
  };
  stage.addEventListener("pointerdown", (e) => {
    const [x, y] = local(e);
    const side = hit(x, y);
    if (!side) return;
    drag = { side, dx: x - (geo.cx + (side * state.R * geo.S) / 2) };
    stage.setPointerCapture(e.pointerId);
    e.preventDefault();
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (!geo) return;
    const [x, y] = local(e);
    if (drag) {
      const R = clampR((2 * drag.side * (x - drag.dx - geo.cx)) / geo.S);
      if (R !== state.R) {
        state.R = R;
        sync();
        render();
      }
      return;
    }
    stage.style.cursor = hit(x, y) ? "ew-resize" : "";
  }, { signal });
  const end = (e) => {
    if (!drag) return;
    drag = null;
    if (stage.hasPointerCapture?.(e.pointerId)) stage.releasePointerCapture(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const R = clampR(state.R + (e.key === "ArrowRight" ? KEY_STEP : -KEY_STEP));
    if (R !== state.R) {
      state.R = R;
      sync();
      render();
    }
  }, { signal });

  function render() {
    const { w, h: hProp } = getSize();
    if (w < 60) return;
    const wide = w >= WIDE_MIN;
    const H = wide ? hProp : PHONE_H;
    stage.style.height = stage.style.minHeight = H + "px";
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle", size = 15) =>
      mathLabels.add(x, y, t, { color, anchor, size, halo: true });

    let s = "";
    const text = (x, y, t, color = "var(--muted)", anchor = "start", size = "var(--text-sm)") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const poly = (pts, style) => `<path d="${pts.map((p, i) => `${i ? "L" : "M"}${P(p[0])} ${P(p[1])}`).join("")}" style="${style}"/>`;

    const { R } = state;
    const E = energy(R);

    // ── paneler ──
    let ion;
    let gr;
    if (wide) {
      const lw = Math.round(w * 0.5);
      ion = { x0: 0, x1: lw, top: 0, bot: H, img1: lw + 20 }; // bildet går litt inn i mellomrommet foran grafen
      gr = { x0: lw + 58, x1: w - 18, top: 40, bot: H - 46 };
    } else {
      ion = { x0: 0, x1: w, top: 0, bot: PHONE_ION_H, img1: w };
      gr = { x0: 56, x1: w - 16, top: PHONE_ION_H + 44, bot: H - 46 };
    }

    // ── ionet ──
    {
      const iw = ion.x1 - ion.x0;
      const ih = ion.bot - ion.top;
      const S = (iw - 16) / WIN; // px per Å
      const cx = (ion.x0 + ion.x1) / 2;
      const cy = ion.top + ih * (wide ? 0.45 : 0.46);
      geo = { cx, cy, S };
      const X = (xA) => cx + xA * S;

      // tettheten
      const mw = ion.img1 - ion.x0;
      const gy = Math.max(2, Math.round((GX * ih) / mw));
      const url = densityURL(R, (ion.x0 - cx) / S, (cy - ion.top) / S, mw / S, ih / S, gy, mw);
      s += `<image href="${url}" x="${P(ion.x0)}" y="${P(ion.top)}" width="${P(mw)}" height="${P(ih)}" preserveAspectRatio="none"/>`;

      s += text(cx, 14, "dra protonene", "var(--muted)", "middle", "var(--text-xs)");

      // målestreken for R under protonene
      const xa = X(-R / 2);
      const xb = X(R / 2);
      const yd = cy + Math.max(46, 1.25 * S);
      const dim = "stroke:var(--muted);stroke-width:1";
      s += line(xa, cy + 10, xa, yd + 5, dim + ";stroke-dasharray:2 3;opacity:0.8");
      s += line(xb, cy + 10, xb, yd + 5, dim + ";stroke-dasharray:2 3;opacity:0.8");
      s += line(xa, yd, xb, yd, dim);
      s += line(xa, yd - 4, xa, yd + 4, dim);
      s += line(xb, yd - 4, xb, yd + 4, dim);
      math((xa + xb) / 2, yd + 15, "R", "var(--muted)");

      // skalastreken
      const sx = ion.x0 + 14;
      const sy = ion.bot - (wide ? 22 : 18);
      s += line(sx, sy, sx + S, sy, "stroke:var(--muted);stroke-width:1.4");
      s += line(sx, sy - 4, sx, sy + 4, "stroke:var(--muted);stroke-width:1.4");
      s += line(sx + S, sy - 4, sx + S, sy + 4, "stroke:var(--muted);stroke-width:1.4");
      s += text(sx + S + 7, sy, "1 Å", "var(--muted)", "start", "var(--text-xs)");

      // protonene
      for (const px of [xa, xb]) {
        s += `<circle cx="${P(px)}" cy="${P(cy)}" r="7" style="fill:var(--bg-elevated);stroke:var(--border-strong);stroke-width:1.4"/>`;
        s += line(px - 3.6, cy, px + 3.6, cy, "stroke:var(--fg);stroke-width:1.4");
        s += line(px, cy - 3.6, px, cy + 3.6, "stroke:var(--fg);stroke-width:1.4");
      }
      for (const px of [xa, xb]) {
        s += `<circle cx="${P(px)}" cy="${P(cy)}" r="16" style="fill:transparent;touch-action:none;cursor:ew-resize"/>`;
      }
    }

    // ── grafen E mot R ──
    {
      const gx = (r) => gr.x0 + ((r - RAX) / (RMAX - RAX)) * (gr.x1 - gr.x0);
      const gyE = (e) => gr.bot - ((e - EMIN) / (EMAX - EMIN)) * (gr.bot - gr.top);
      s += `<defs><clipPath id="h2-clip"><rect x="${P(gr.x0)}" y="${P(gr.top)}" width="${P(gr.x1 - gr.x0 + 4)}" height="${P(gr.bot - gr.top)}"/></clipPath></defs>`;

      // hinder for merkene: punkter langs alt som er tegnet, og bokser for merker som er satt
      const obs = [];
      const cur = []; // den prikkede streken ved valgt R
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
      const boxOf = (x, y, wl, hh, anchor) => {
        const x0 = anchor === "start" ? x : anchor === "end" ? x - wl : x - wl / 2;
        return { x0, x1: x0 + wl, y0: y - hh, y1: y + hh };
      };
      const bounds = { x0: gr.x0 + 3, x1: w - 4, y0: gr.top - 26, y1: gr.bot - 3 };
      /** Hvor mye et merke i boksen b treffer: 0 er fritt. */
      const cost = (b) => {
        if (b.x0 < bounds.x0 || b.x1 > bounds.x1 || b.y0 < bounds.y0 || b.y1 > bounds.y1) return 1e6;
        const pad = 4;
        const hit = ([px, py]) => px > b.x0 - pad && px < b.x1 + pad && py > b.y0 - pad && py < b.y1 + pad;
        let c = obs.filter(hit).length + cur.filter(hit).length;
        for (const o of boxes) if (b.x0 < o.x1 + 3 && b.x1 > o.x0 - 3 && b.y0 < o.y1 + 2 && b.y1 > o.y0 - 2) c += 100;
        return c;
      };
      /** Det første frie stedet blant kandidatene [x, y, anker], ellers det som treffer minst: [kandidat, kostnad]. */
      const best = (cands0, wl, hh) => {
        // en kandidat som stikker ut på siden, skyves inn i grafen
        const cands = cands0.map((c) => {
          const b = boxOf(c[0], c[1], wl, hh, c[2]);
          return [c[0] + Math.max(0, bounds.x0 - b.x0) - Math.max(0, b.x1 - bounds.x1), c[1], c[2]];
        });
        let pick = cands[0];
        let bestC = Infinity;
        for (const c of cands) {
          const k = cost(boxOf(c[0], c[1], wl, hh, c[2]));
          if (k < bestC) {
            bestC = k;
            pick = c;
          }
          if (k === 0) break;
        }
        return [pick, bestC];
      };
      const SM = "var(--text-sm)";
      /** Et SVG-merke; finnes ingen fri plass for den lange teksten, prøves den korte (bare på telefonen). */
      const placeText = (cands, t, color, short = null) => {
        let [c, k] = best(cands, textWidth(t, SM), 9);
        if (k > 0 && short) {
          const [c2, k2] = best(cands, textWidth(short, SM), 9);
          if (k2 < k) {
            [c, k] = [c2, k2];
            t = short;
          }
        }
        boxes.push(boxOf(c[0], c[1], textWidth(t, SM), 9, c[2]));
        s += text(c[0], c[1], t, color, c[2]);
      };
      const placeMath = (cands, src, color, size) => {
        const wl = mathLabels.width(src, size);
        const [c] = best(cands, wl, size * 0.68);
        boxes.push(boxOf(c[0], c[1], wl, size * 0.68, c[2]));
        math(c[0], c[1], src, color, c[2], size);
      };

      // aksene
      const ax = "stroke:var(--border-strong);stroke-width:1.2";
      s += line(gr.x0, gr.bot, gr.x1, gr.bot, ax);
      s += line(gr.x0, gr.bot, gr.x0, gr.top - 8, ax);
      addPts([[gr.x0, gr.bot], [gr.x0, gr.top - 8]]);
      for (const r of [0, 1, 2, 3, 4]) {
        s += line(gx(r), gr.bot, gx(r), gr.bot + 5, ax);
        s += text(gx(r), gr.bot + 15, String(r), "var(--muted)", "middle", "var(--text-xs)");
      }
      for (const e of [-16, -15, -14, -13, -12]) {
        s += line(gr.x0 - 5, gyE(e), gr.x0, gyE(e), ax);
        s += text(gr.x0 - 8, gyE(e), plain(e, 0), "var(--muted)", "end", "var(--text-xs)");
      }
      // aksetitlene
      math(gr.x1 - 34, gr.bot + 32, "R", "var(--muted)", "end");
      s += text(gr.x1 - 34 + 4, gr.bot + 32, "(Å)", "var(--muted)", "start", "var(--text-xs)");
      const wE = mathLabels.width("E", 15);
      const eAx = gr.x0 - 32;
      math(eAx, gr.top - 24, "E", "var(--muted)", "start");
      s += text(eAx + wE + 4, gr.top - 24, "(eV)", "var(--muted)", "start", "var(--text-xs)");
      boxes.push(boxOf(eAx, gr.top - 24, wE + 4 + textWidth("(eV)", "var(--text-xs)"), 10, "start"));

      // H + p: et hydrogenatom og et fritt proton langt fra hverandre
      const yH = gyE(E_H);
      s += line(gr.x0, yH, gr.x1, yH, "stroke:var(--border-strong);stroke-width:1");
      addPts([[gr.x0, yH], [gr.x1, yH]]);

      // den målte grunntilstanden: stiplet linje med et merke ved målt R
      const yM = gyE(MEAS.E);
      const xM = gx(MEAS.R);
      s += line(gr.x0, yM, gr.x1, yM, "stroke:var(--muted);stroke-width:1.4;stroke-dasharray:4 4");
      s += line(xM, yM - 3.5, xM, yM + 3.5, "stroke:var(--muted);stroke-width:1.4");
      addPts([[gr.x0, yM], [gr.x1, yM]]);
      addPts([[xM, yM - 3.5], [xM, yM + 3.5]]);

      // kurven
      const pts = [];
      for (let k = 0; k <= 360; k++) {
        const r = RMIN + ((RMAX - RMIN) * k) / 360;
        pts.push([gx(r), gyE(Math.min(energy(r), EMAX + 1))]);
      }
      s += `<g clip-path="url(#h2-clip)">${poly(pts, "fill:none;stroke:var(--accent);stroke-width:2.6;stroke-linejoin:round")}</g>`;
      addPts(pts.filter(([, y]) => y >= gr.top));

      // den valgte R: streken under merkelappene, så glorien deres skjuler den
      const xr = gx(R);
      const over = E > EMAX;
      s += line(xr, gr.bot, xr, gr.top, "stroke:var(--fg);stroke-width:1;stroke-dasharray:2 3;opacity:0.6");
      addPts([[xr, gr.bot], [xr, gr.top]], cur);
      const yr = over ? gr.top : gyE(E);
      if (over) {
        // E ligger over grafen: en pil opp over toppen av grafen
        const yt = gr.top - 1;
        s += `<path d="M${P(xr - 5.5)} ${P(yt)}L${P(xr)} ${P(yt - 9)}L${P(xr + 5.5)} ${P(yt)}Z" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5;stroke-linejoin:round"/>`;
        addPts([[xr - 6, yt - 10], [xr + 6, yt - 10], [xr - 6, yt + 1], [xr + 6, yt + 1]]);
      } else {
        s += `<circle cx="${P(xr)}" cy="${P(yr)}" r="5.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5"/>`;
        addPts([[xr - 6, yr - 6], [xr + 6, yr - 6], [xr - 6, yr + 6], [xr + 6, yr + 6]]);
      }

      // energien ved valgt R, ved prikken (eller pila); den settes først, så merkene på linjene viker for den
      const valSrc = `E = ${num(E)}\\ \\text{eV}`;
      const vC = [];
      if (over) {
        for (const dx of [10, 30, 60, 100]) vC.push([xr + dx, gr.top - 14, "start"]);
        vC.push([xr - 10, gr.top - 14, "end"]);
        for (const dy of [14, 30, 48]) for (const dx of [10, 40, 80]) vC.push([xr + dx, gr.top + dy, "start"]);
      }
      for (const dy of [-15, 15, -22, 22, -30, 30, -40, 40, -52, 52, -66, 66, -80, 80]) {
        for (const dx of [10, 24, 40]) {
          vC.push([xr + dx, yr + dy, "start"]);
          vC.push([xr - dx, yr + dy, "end"]);
        }
      }
      placeMath(vC, valSrc, "var(--accent)", wide ? 15 : 14);

      // merkene på linjene, unna streken ved valgt R
      const hC = [];
      for (const x of [gr.x1 - 4, gx(3.5), gx(3.0)]) hC.push([x, yH - 14, "end"]);
      for (const r of [2.4, 2.0, 1.6]) hC.push([gx(r), yH + 14, "middle"]);
      for (const r of [1.4, 1.9]) hC.push([gx(r), yH - 14, "middle"]);
      placeText(hC, "H + p", "var(--muted)");
      const mC = [
        [xM + 10, yM - 14, "start"],
        [gr.x1 - 4, yM - 14, "end"],
        [gr.x0 + 6, yM - 14, "start"],
        [xM + 60, yM - 14, "start"],
        [xM - 10, yM - 14, "end"],
        [gr.x0 + 6, yM - 17, "start"],
        [gr.x1 - 4, yM - 17, "end"],
      ];
      placeText(mC, `målt, ${plain(MEAS.E, 1)} eV`, "var(--muted)", wide ? null : "målt");
    }

    const dE = E - E_H;
    const rel =
      Math.abs(dE) < 0.005
        ? "like høy som energien til H + p, −13,6 eV"
        : `${plain(Math.abs(dE))} eV ${dE < 0 ? "under" : "over"} energien til H + p, −13,6 eV`;
    stage.setAttribute(
      "aria-label",
      `Hydrogenmolekylionet. Protonene er ${plain(R)} Å fra hverandre. Energien er ${plain(E)} eV, ${rel}. ` +
        "Piltastene endrer avstanden.",
    );
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(H)}" aria-hidden="true" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  onResize(() => {
    widths.clear();
    render();
  });
  render();
}
