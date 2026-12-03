/**
 * To partikler i en boks, for FY2045, modulen «Identiske partikler».
 *
 * To partikler uten vekselvirkning i en boks med bredde L (uendelig høye vegger). Énpartikkel-
 * tilstandene er ψ_n(x) = √(2/L) sin(nπx/L) med energiene Kn², K = π²ħ²/2mL².
 *
 * Venstre (eller øverst): boksen med nivåene n = 1–4 i høyde ∝ n², en svak skisse av ψ_n på hvert
 * nivå og de to partiklene som prikker på nivåene sine. Leseren drar prikkene mellom nivåene
 * (eller bruker piltastene). Skjelnbare partikler er «1» og «2» i oransje og indigo, farger kvadratet
 * ikke bruker; identiske
 * partikler er like og uten nummer.
 * Høyre (eller nederst): bølgefunksjonen ψ(x₁, x₂) over kvadratet 0 ≤ x₁, x₂ ≤ L. Fargen er
 * fortegnet (aksentfarge for ψ > 0, cyan for ψ < 0), og hvor sterk fargen er, er |ψ|², på samme
 * skala for alle tre partikkeltypene med de samme nivåene. Diagonalen x₁ = x₂ er stiplet.
 *
 *   Skjelnbare: ψ = ψ_{n₁}(x₁) ψ_{n₂}(x₂)
 *   Bosoner:    ψ = [ψ_a(x₁)ψ_b(x₂) + ψ_b(x₁)ψ_a(x₂)]/√2, eller ψ_a(x₁)ψ_a(x₂) når a = b
 *   Fermioner:  ψ = [ψ_a(x₁)ψ_b(x₂) − ψ_b(x₁)ψ_a(x₂)]/√2, og ingen tilstand når a = b
 * med a < b, så fortegnet ikke snur når to like partikler bytter nivå.
 *
 * Laget for skjermen på en datamaskin: boksen og kvadratet side om side i høyden fra propen
 * `height`. Er scenen smalere enn WIDE_MIN, står boksen over kvadratet, og scenen setter sin egen
 * høyde.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const TXT = (color = "var(--fg)", size = "var(--text-sm)") =>
  `font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}`;
const NLEV = 4;
const GRID = 72; // punkter langs hver akse når den største |ψ|² letes opp
const IMG = 180; // piksler langs hver side i bildet av ψ
const WIDE_MIN = 600;
const KINDS = [
  { key: "skjelnbare", label: "Skjelnbare" },
  { key: "bosoner", label: "Bosoner" },
  { key: "fermioner", label: "Fermioner" },
];
const SUB = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];
const POS = "var(--accent)";
const NEG = "var(--cyan)";
const ONE = "var(--orange)"; // ikke fortegnsfargene i kvadratet
const TWO = "var(--indigo)";
const SAME = "var(--fg)";

const psi = (n, x) => Math.SQRT2 * Math.sin(n * Math.PI * x);

/** ψ(x₁, x₂) for partikkeltypen og nivåene, L = 1. Gir null når tilstanden ikke finnes. */
function wave(kind, n1, n2) {
  if (kind === "skjelnbare") return (x1, x2) => psi(n1, x1) * psi(n2, x2);
  const a = Math.min(n1, n2);
  const b = Math.max(n1, n2);
  if (a === b) return kind === "bosoner" ? (x1, x2) => psi(a, x1) * psi(a, x2) : null;
  const s = kind === "bosoner" ? 1 : -1;
  return (x1, x2) => (psi(a, x1) * psi(b, x2) + s * psi(b, x1) * psi(a, x2)) / Math.SQRT2;
}

/** Formelen for ψ som tekst. */
function formula(kind, n1, n2) {
  if (kind === "skjelnbare") return `ψ = ψ${SUB[n1]}(x₁) ψ${SUB[n2]}(x₂)`;
  const a = Math.min(n1, n2);
  const b = Math.max(n1, n2);
  if (a === b) return kind === "bosoner" ? `ψ = ψ${SUB[a]}(x₁) ψ${SUB[a]}(x₂)` : "ψ = 0";
  const s = kind === "bosoner" ? "+" : "−";
  return `ψ = [ψ${SUB[a]}(x₁)ψ${SUB[b]}(x₂) ${s} ψ${SUB[b]}(x₁)ψ${SUB[a]}(x₂)]/√2`;
}

/** Formelen for ψ i TeX, til etiketten over kvadratet. */
function formulaTex(kind, n1, n2) {
  const p = (n, x) => `\\psi_{${n}}(x_${x})`;
  if (kind === "skjelnbare") return `\\psi = ${p(n1, 1)}\\,${p(n2, 2)}`;
  const a = Math.min(n1, n2);
  const b = Math.max(n1, n2);
  if (a === b) return kind === "bosoner" ? `\\psi = ${p(a, 1)}\\,${p(a, 2)}` : "\\psi = 0";
  const sg = kind === "bosoner" ? "+" : "-";
  return `\\psi = \\bigl[${p(a, 1)}${p(b, 2)} ${sg} ${p(b, 1)}${p(a, 2)}\\bigr]/\\sqrt2`;
}

/** Den største |ψ|² for de tre typene med de samme nivåene, så fargestyrken kan sammenlignes. */
function peak(n1, n2) {
  let m = 0;
  for (const k of KINDS) {
    const f = wave(k.key, n1, n2);
    if (!f) continue;
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const v = f((i + 0.5) / GRID, (j + 0.5) / GRID);
        m = Math.max(m, v * v);
      }
    }
  }
  return m || 1;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = { kind: "skjelnbare", n1: 1, n2: 2 };
  let geo = null; // nivåenes y-koordinater og prikkenes plass, fra siste tegning
  let drag = null; // "1" eller "2" mens en prikk dras

  // ── kontroller ──
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Partiklene");
  const btns = KINDS.map((k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.textContent = k.label;
    b.addEventListener("click", () => {
      state.kind = k.key;
      sync();
      render();
    }, { signal });
    row.append(b);
    return b;
  });
  controls.append(row);
  function sync() {
    btns.forEach((b, i) => b.setAttribute("aria-pressed", String(KINDS[i].key === state.kind)));
  }
  sync();

  function setLevel(which, n) {
    n = Math.max(1, Math.min(NLEV, n));
    if (state["n" + which] === n) return;
    state["n" + which] = n;
    render();
  }

  // ── bildet av ψ ──
  // Fargene hentes fra temaets variabler: en 1 × 1-canvas leser hvilken RGB de gir.
  const probe = document.createElement("canvas");
  probe.width = probe.height = 1;
  const pctx = probe.getContext("2d", { willReadFrequently: true });
  function rgb(token) {
    const el = document.createElement("span");
    el.style.color = `var(${token})`;
    stage.append(el);
    const css = getComputedStyle(el).color;
    el.remove();
    pctx.clearRect(0, 0, 1, 1);
    pctx.fillStyle = css;
    pctx.fillRect(0, 0, 1, 1);
    return pctx.getImageData(0, 0, 1, 1).data;
  }
  const img = document.createElement("canvas");
  img.width = img.height = IMG;
  const ictx = img.getContext("2d");
  function mapImage(f, m) {
    const pos = rgb("--accent");
    const neg = rgb("--cyan");
    const data = ictx.createImageData(IMG, IMG);
    for (let j = 0; j < IMG; j++) {
      const x2 = 1 - (j + 0.5) / IMG;
      for (let i = 0; i < IMG; i++) {
        const v = f((i + 0.5) / IMG, x2);
        const c = v > 0 ? pos : neg;
        const k = 4 * (j * IMG + i);
        data.data[k] = c[0];
        data.data[k + 1] = c[1];
        data.data[k + 2] = c[2];
        data.data[k + 3] = Math.round(235 * Math.min(1, (v * v) / m));
      }
    }
    ictx.putImageData(data, 0, 0);
    return img.toDataURL();
  }

  // ── tegning ──
  function render() {
    const { w, h: hProp } = getSize();
    if (w < 60) return;
    mathLabels.clear();
    const math = (x, y, t, color = "var(--fg)", anchor = "middle", size = 14) => mathLabels.add(x, y, t, { color, anchor, size, halo: true });
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const wide = w >= WIDE_MIN;
    let h;
    let box; // { x0, x1, yTop, yFloor }
    let sq; // { x0, y0, s }
    if (wide) {
      h = hProp;
      const bw = Math.min(300, Math.round(w * 0.36));
      box = { x0: 44, x1: bw - 34, yTop: 64, yFloor: h - 34 };
      const s = Math.min(h - 108, w - bw - 110);
      const sx0 = bw + Math.max(56, (w - bw - s) / 2 + 14);
      sq = { x0: sx0, y0: 54, s };
    } else {
      const s = Math.min(w - 76, 330);
      const boxH = 250;
      h = boxH + s + 150;
      box = { x0: 44, x1: Math.min(w - 70, 300), yTop: 58, yFloor: boxH };
      sq = { x0: Math.round((w - s) / 2) + 14, y0: boxH + 86, s };
    }
    stage.style.height = stage.style.minHeight = h + "px";

    const { kind, n1, n2 } = state;
    const same = kind !== "skjelnbare";
    const f = wave(kind, n1, n2);
    let svg = "";
    const text = (x, y, t, style, anchor = "middle") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="${style}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) =>
      `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;

    // ── boksen ──
    const { x0, x1, yTop, yFloor } = box;
    const H = yFloor - yTop;
    const levelY = (n) => yFloor - (n * n / (NLEV * NLEV + 1)) * H;
    svg += text(x0 - 30, 16, "Boksen", TXT("var(--muted)"), "start");
    svg += text(x0 - 30, 36, "dra partiklene mellom nivåene", TXT("var(--muted)", "var(--text-xs)"), "start");
    // Veggene og gulvet.
    svg += `<path d="M${P(x0)} ${P(yTop - 8)}V${P(yFloor)}H${P(x1)}V${P(yTop - 8)}" style="fill:none;stroke:var(--fg);stroke-width:2.2"/>`;
    math(x0, yFloor + 16, "0", "var(--muted)", "middle", 12);
    math(x1, yFloor + 16, "L", "var(--muted)", "middle", 12);
    // Nivåene med ψ_n.
    const amp = Math.min(13, H * 0.045);
    for (let n = 1; n <= NLEV; n++) {
      const y = levelY(n);
      svg += line(x0, y, x1, y, "stroke:var(--border-strong);stroke-width:1.2");
      let d = "";
      for (let i = 0; i <= 60; i++) {
        const u = i / 60;
        d += `${i ? "L" : "M"}${P(x0 + u * (x1 - x0))} ${P(y - amp * Math.sin(n * Math.PI * u))}`;
      }
      svg += `<path d="${d}" style="fill:none;stroke:var(--muted);stroke-width:1;opacity:0.55"/>`;
      math(x1 + 8, y, `n = ${n}`, "var(--muted)", "start", 12);
    }
    // Energien.
    const E = n1 * n1 + n2 * n2;
    const noState = !f;
    if (noState) svg += text(x1 + 6, 16, "ingen tilstand", TXT("var(--red)") + ";font-weight:700", "end");
    else math(x1 + 6, 16, `E = ${E}K`, "var(--fg)", "end", 15);
    // Prikkene.
    const dotR = 10;
    const dots = [];
    const xs = (x1 - x0);
    const place = (which) => {
      const n = state["n" + which];
      const other = state["n" + (which === 1 ? 2 : 1)];
      let u = which === 1 ? 0.36 : 0.64;
      if (n !== other) u = 0.5;
      return { x: x0 + u * xs, y: levelY(n) };
    };
    for (const which of [1, 2]) {
      const { x, y } = place(which);
      const color = same ? SAME : which === 1 ? ONE : TWO;
      const n = state["n" + which];
      dots.push({ which, x, y });
      const label = same ? "" : String(which);
      const aria = same
        ? `En av partiklene, på nivå ${n}. Piltastene flytter den.`
        : `Partikkel ${which}, på nivå ${n}. Piltastene flytter den.`;
      svg +=
        `<g data-dot="${which}" tabindex="0" role="slider" aria-valuemin="1" aria-valuemax="${NLEV}" aria-valuenow="${n}" aria-label="${aria}" style="cursor:grab;outline:none;touch-action:none">` +
        `<circle cx="${P(x)}" cy="${P(y)}" r="${dotR + 8}" style="fill:transparent"/>` +
        `<circle cx="${P(x)}" cy="${P(y)}" r="${dotR + 4}" style="fill:none;stroke:${color};stroke-width:1;stroke-dasharray:2 3;opacity:0.8"/>` +
        `<circle cx="${P(x)}" cy="${P(y)}" r="${dotR}" style="fill:${color};stroke:var(--canvas-bg);stroke-width:2"/>` +
        (label ? `<text x="${P(x)}" y="${P(y + 0.5)}" text-anchor="middle" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-xs);font-weight:700;fill:var(--canvas-bg)">${label}</text>` : "") +
        `</g>`;
    }
    geo = { levelY, dots };

    // ── kvadratet ──
    const { x0: qx, y0: qy, s } = sq;
    // Ordet i SVG (IBM Plex Mono går 0,6 em per tegn), funksjonen i KaTeX rett etter.
    svg += text(qx - 40, qy - 42, "Bølgefunksjonen", TXT("var(--muted)"), "start");
    math(qx - 40 + 15 * 0.6 * 0.84 * rem + 6, qy - 42, "\\psi(x_1, x_2)", "var(--muted)", "start");
    math(qx + s / 2, qy - 18, formulaTex(kind, n1, n2), "var(--fg)", "middle", 13);
    if (f) {
      svg += `<image href="${mapImage(f, peak(n1, n2))}" x="${P(qx)}" y="${P(qy)}" width="${P(s)}" height="${P(s)}" preserveAspectRatio="none"/>`;
    } else {
      math(qx + s / 2, qy + s / 2 - 12, "\\psi = 0\\text{ overalt:}", "var(--red)", "middle", 15);
      svg += text(qx + s / 2, qy + s / 2 + 12, "tilstanden finnes ikke", TXT("var(--red)") + ";font-weight:700");
    }
    svg += `<rect x="${P(qx)}" y="${P(qy)}" width="${P(s)}" height="${P(s)}" style="fill:none;stroke:var(--fg);stroke-width:1.4"/>`;
    // Diagonalen.
    svg += line(qx, qy + s, qx + s, qy, "stroke:var(--fg);stroke-width:1.3;stroke-dasharray:5 5;opacity:0.75");
    // Etiketten står vannrett like over diagonalen, et stykke fra hjørnet (KaTeX kan ikke dreies).
    math(qx + 0.85 * s - 8, qy + 0.15 * s - 2, "x_1 = x_2", "var(--fg)", "end", 12);
    // Aksene.
    math(qx, qy + s + 14, "0", "var(--muted)", "middle", 12);
    math(qx + s, qy + s + 14, "L", "var(--muted)", "middle", 12);
    math(qx + s / 2, qy + s + 16, "x_1");
    math(qx - 12, qy + s, "0", "var(--muted)", "middle", 12);
    math(qx - 12, qy, "L", "var(--muted)", "middle", 12);
    math(qx - 18, qy + s / 2, "x_2");
    // Fortegnet.
    const ly = qy + s + 38;
    svg += `<rect x="${P(qx)}" y="${P(ly - 6)}" width="12" height="12" style="fill:${POS};opacity:0.85"/>`;
    math(qx + 18, ly, "\\psi > 0", "var(--fg)", "start", 12);
    svg += `<rect x="${P(qx + 82)}" y="${P(ly - 6)}" width="12" height="12" style="fill:${NEG};opacity:0.85"/>`;
    math(qx + 100, ly, "\\psi < 0", "var(--fg)", "start", 12);

    const focused = stage.querySelector("[data-dot]:focus")?.getAttribute("data-dot");
    const kindName = KINDS.find((k) => k.key === kind).label.toLowerCase();
    const aria = noState
      ? `To ${kindName} på nivå ${n1}: tilstanden finnes ikke, ψ er null overalt.`
      : `To ${kindName} på nivåene ${n1} og ${n2}, energien ${E}K. Kartet viser ${formula(kind, n1, n2)}.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="group" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${svg}</svg>`;
    if (focused) stage.querySelector(`[data-dot="${focused}"]`)?.focus();
  }

  // ── dra og piltaster ──
  const svgPoint = (ev) => {
    const el = stage.querySelector("svg");
    const r = el.getBoundingClientRect();
    const vb = el.viewBox.baseVal;
    return { x: ((ev.clientX - r.left) / r.width) * vb.width, y: ((ev.clientY - r.top) / r.height) * vb.height };
  };
  const nearestLevel = (y) => {
    let best = 1;
    let d = Infinity;
    for (let n = 1; n <= NLEV; n++) {
      const dd = Math.abs(geo.levelY(n) - y);
      if (dd < d) { d = dd; best = n; }
    }
    return best;
  };
  stage.addEventListener("pointerdown", (ev) => {
    const g = ev.target.closest?.("[data-dot]");
    if (!g || !geo) return;
    drag = Number(g.getAttribute("data-dot"));
    stage.setPointerCapture?.(ev.pointerId);
    ev.preventDefault();
  }, { signal });
  stage.addEventListener("pointermove", (ev) => {
    if (!drag || !geo) return;
    setLevel(drag, nearestLevel(svgPoint(ev).y));
  }, { signal });
  const end = () => { drag = null; };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.addEventListener("keydown", (ev) => {
    const g = ev.target.closest?.("[data-dot]");
    if (!g) return;
    const which = Number(g.getAttribute("data-dot"));
    const n = state["n" + which];
    if (ev.key === "ArrowUp" || ev.key === "ArrowRight") { setLevel(which, n + 1); ev.preventDefault(); }
    else if (ev.key === "ArrowDown" || ev.key === "ArrowLeft") { setLevel(which, n - 1); ev.preventDefault(); }
    else if (ev.key === "Home") { setLevel(which, 1); ev.preventDefault(); }
    else if (ev.key === "End") { setLevel(which, NLEV); ev.preventDefault(); }
  }, { signal });

  onResize(render);
  render();
}
