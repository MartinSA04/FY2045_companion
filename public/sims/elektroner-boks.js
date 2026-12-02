/**
 * Elektroner i en boks, for FY2045, modulen «Tredimensjonal boks».
 *
 * En boks med kvadratisk bunn, L_x = L_y = L, og et lokk i høyden L_z. Énpartikkelenergiene er
 *   E = K (n_x² + n_y² + n_z² L²/L_z²),  K = π²ħ²/2mL²,  n_i = 1, 2, 3, …
 * Venstre (eller øverst): boksen i skråprojeksjon. Lokket kan dras opp og ned, eller settes med
 * glidebryteren «Høyde», og stopper på pene brøker av L fra 0,1L til 2L.
 * Høyre (eller nederst): nivåene som en stige med jevn avstand, nederst lavest. Hvert nivå har energien
 * skrevet ved seg og én rute per romtilstand (n_x, n_y, n_z). Glidebryteren «Elektroner» fyller
 * rutene nedenfra med to elektroner hver, ↑ og ↓ (Pauliprinsippet), og E_tot er summen av energiene.
 * Stigen viser alltid nok nivåer til 20 elektroner, pluss ett.
 *
 * Laget for skjermen på en datamaskin: boksen og stigen side om side i høyden fra propen `height`.
 * Er scenen smalere enn WIDE_MIN, står boksen over stigen, og scenen setter sin egen høyde.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const TXT = (color = "var(--fg)", size = "var(--text-sm)") =>
  `font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}`;
const WIDE_MIN = 600;
const NMAX = 8;
const MAXE = 20; // flest elektroner
const RATIOS = [
  { r: 0.1, label: "0,1L" },
  { r: 0.2, label: "0,2L" },
  { r: 0.25, label: "L/4" },
  { r: 1 / 3, label: "L/3" },
  { r: 0.5, label: "L/2" },
  { r: 2 / 3, label: "2L/3" },
  { r: 0.75, label: "3L/4" },
  { r: 1, label: "L" },
  { r: 1.25, label: "1,25L" },
  { r: 1.5, label: "1,5L" },
  { r: 2, label: "2L" },
];
const RMAX = 2;
const DEPTH = 0.55; // skråprojeksjonen: dybden tegnes forkortet
const ANG = (35 * Math.PI) / 180;

/** Tall med desimalkomma og høyst to desimaler. */
const num = (x) => {
  const s = (Math.round(x * 100) / 100).toString().replace(".", ",");
  return s;
};

/** Nivåene for L_z = rL: [{ e, states: [[nx,ny,nz], …] }], sortert etter energi. */
function levels(r) {
  const all = [];
  for (let nx = 1; nx <= NMAX; nx++)
    for (let ny = 1; ny <= NMAX; ny++)
      for (let nz = 1; nz <= NMAX * 2; nz++) all.push({ e: nx * nx + ny * ny + (nz * nz) / (r * r), n: [nx, ny, nz] });
  all.sort((a, b) => a.e - b.e || a.n[2] - b.n[2] || b.n[0] - a.n[0]);
  const out = [];
  for (const s of all) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.e - s.e) < 1e-9) last.states.push(s.n);
    else out.push({ e: s.e, states: [s.n] });
  }
  // Nok nivåer til MAXE elektroner, pluss ett.
  let cum = 0;
  let i = 0;
  while (cum < MAXE / 2) cum += out[i++].states.length;
  return out.slice(0, i + 1);
}

export default function init({ stage, controls, getSize, onResize, signal }) {
  const state = { ri: 7, N: 0 };
  let geo = null;
  let drag = false;

  // ── kontroller ──
  function slider(name, min, max, value, aria, onInput) {
    const label = document.createElement("label");
    const out = document.createElement("output");
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = "1";
    input.value = String(value);
    input.setAttribute("aria-label", aria);
    label.append(`${name} `, out, input);
    input.addEventListener("input", () => onInput(Number(input.value)), { signal });
    return { label, out, input };
  }
  const lz = slider("Høyde", 0, RATIOS.length - 1, state.ri, "Høyden L_z på boksen", (v) => {
    state.ri = v;
    sync();
    render();
  });
  const ne = slider("Elektroner", 0, MAXE, state.N, "Antall elektroner i boksen", (v) => {
    state.N = v;
    sync();
    render();
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;width:100%";
  row.append(lz.label, ne.label);
  controls.append(row);
  function sync() {
    lz.out.textContent = RATIOS[state.ri].label;
    lz.input.value = String(state.ri);
    ne.out.textContent = String(state.N);
    ne.input.value = String(state.N);
  }
  sync();

  function render() {
    const { w, h: hProp } = getSize();
    if (w < 60) return;
    const wide = w >= WIDE_MIN;
    const r = RATIOS[state.ri].r;
    const lv = levels(r);
    const rowH = wide ? Math.min(50, (hProp - 64) / lv.length) : 46;
    const boxPanelH = wide ? hProp : 250;
    const h = wide ? hProp : boxPanelH + lv.length * rowH + 64;
    stage.style.height = stage.style.minHeight = h + "px";

    let svg = "";
    const text = (x, y, t, style, anchor = "middle") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="${style}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) =>
      `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;

    // ── boksen ──
    const bw = wide ? Math.min(300, w * 0.36) : w;
    const u = Math.min(wide ? 118 : 78, (boxPanelH - 96) / (RMAX + DEPTH * Math.sin(ANG)), (bw - 70) / (1 + DEPTH * Math.cos(ANG)));
    const ox = wide ? 30 : (w - u * (1 + DEPTH * Math.cos(ANG))) / 2;
    const oy = boxPanelH - 34;
    const pt = (x, y, z) => [ox + u * x + u * DEPTH * y * Math.cos(ANG), oy - u * z - u * DEPTH * y * Math.sin(ANG)];
    svg += text(wide ? 8 : 8, 16, "Boksen", TXT("var(--muted)"), "start");
    svg += text(wide ? 8 : 8, 36, "dra lokket opp og ned", TXT("var(--muted)", "var(--text-xs)"), "start");
    const C = {};
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, r]) C[`${x}${y}${z ? 1 : 0}`] = pt(x, y, z);
    const seg = (a, b, style) => line(C[a][0], C[a][1], C[b][0], C[b][1], style);
    const solid = "stroke:var(--fg);stroke-width:1.8";
    const back = "stroke:var(--muted);stroke-width:1.2;stroke-dasharray:4 4";
    // Bakre kanter stiplet: de som går ut fra hjørnet (0, 1, 0).
    svg += seg("010", "110", back) + seg("010", "000", back) + seg("010", "011", back);
    // Lokket, fylt og dragbart.
    const lid = ["001", "101", "111", "011"].map((k) => C[k]);
    svg += `<path data-lid="1" d="M${lid.map((p) => `${P(p[0])} ${P(p[1])}`).join("L")}Z" style="fill:var(--accent);fill-opacity:0.18;stroke:var(--accent);stroke-width:2.2;cursor:ns-resize"/>`;
    // Fremre kanter.
    svg += seg("000", "100", solid) + seg("100", "110", solid) + seg("000", "001", solid) + seg("100", "101", solid) + seg("110", "111", solid);
    // Grep på lokket: en tykk strek langs forkanten.
    svg += `<line data-lid="1" x1="${P(C["001"][0])}" y1="${P(C["001"][1])}" x2="${P(C["101"][0])}" y2="${P(C["101"][1])}" style="stroke:var(--accent);stroke-width:6;stroke-linecap:round;cursor:ns-resize"/>`;
    // Mål.
    svg += text((C["000"][0] + C["100"][0]) / 2, C["000"][1] + 16, "L", TXT("var(--fg)") + ";font-style:italic");
    svg += text((C["100"][0] + C["110"][0]) / 2 + 12, (C["100"][1] + C["110"][1]) / 2 + 8, "L", TXT("var(--fg)") + ";font-style:italic", "start");
    svg += text(C["000"][0] - 8, (C["000"][1] + C["001"][1]) / 2, "L_z".replace("_z", "<tspan baseline-shift=\"sub\" font-size=\"75%\">z</tspan>"), TXT("var(--accent)") + ";font-style:italic;font-weight:700", "end");

    // ── stigen ──
    const lx0 = wide ? bw + 24 : 8;
    const ly0 = wide ? 0 : boxPanelH;
    const lw = w - lx0 - 4;
    const top = ly0 + 54;
    svg += text(lx0, ly0 + 16, "Nivåene", TXT("var(--muted)"), "start");
    // Fyll elektronene.
    const fill = new Map(); // "i,j" -> antall (0–2)
    let left = state.N;
    let etot = 0;
    for (let i = 0; i < lv.length && left > 0; i++) {
      for (let j = 0; j < lv[i].states.length && left > 0; j++) {
        const k = Math.min(2, left);
        fill.set(`${i},${j}`, k);
        left -= k;
        etot += k * lv[i].e;
      }
    }
    svg += text(lx0 + lw, ly0 + 16, `E<tspan baseline-shift="sub" font-size="75%">tot</tspan> = ${num(etot)}K`, TXT("var(--fg)") + ";font-weight:700", "end");
    const labW = 74;
    const cellW = Math.min(58, (lw - labW) / Math.max(...lv.map((l) => l.states.length)) - 6);
    const cellH = Math.min(24, rowH - 22);
    for (let i = 0; i < lv.length; i++) {
      const yRow = top + (lv.length - 1 - i) * rowH; // nederst lavest
      const yc = yRow + cellH / 2;
      svg += text(lx0 + labW - 10, yc, `${num(lv[i].e)}K`, TXT("var(--fg)", "var(--text-xs)"), "end");
      lv[i].states.forEach((n, j) => {
        const x = lx0 + labW + j * (cellW + 6);
        const k = fill.get(`${i},${j}`) || 0;
        svg += `<rect x="${P(x)}" y="${P(yRow)}" width="${P(cellW)}" height="${P(cellH)}" rx="3" style="fill:${k ? "var(--accent)" : "none"};fill-opacity:${k ? 0.14 : 0};stroke:var(--border-strong);stroke-width:1.2"/>`;
        svg += line(x + cellW / 2, yRow + 3, x + cellW / 2, yRow + cellH - 3, "stroke:var(--border);stroke-width:1");
        const arrow = (cx, up) => {
          const y1 = up ? yRow + cellH - 5 : yRow + 5;
          const y2 = up ? yRow + 5 : yRow + cellH - 5;
          const d = up ? 1 : -1;
          return line(cx, y1, cx, y2, "stroke:var(--accent);stroke-width:2.2") +
            `<path d="M${P(cx)} ${P(y2 - d * 1)}L${P(cx - 4)} ${P(y2 + d * 5)}L${P(cx + 4)} ${P(y2 + d * 5)}Z" style="fill:var(--accent)"/>`;
        };
        if (k >= 1) svg += arrow(x + cellW / 4, true);
        if (k >= 2) svg += arrow(x + (3 * cellW) / 4, false);
        svg += text(x + cellW / 2, yRow + cellH + 10, `(${n.join(",")})`, TXT("var(--muted)", "var(--text-xs)"));
      });
    }

    geo = { pt, r, u, oy };
    const aria = `Boks med L_z lik ${RATIOS[state.ri].label}. ${state.N} elektroner. Det laveste nivået har energien ${num(lv[0].e)} K.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${svg}</svg>`;
    stage.querySelectorAll("[data-lid]").forEach((el) => (el.style.touchAction = "none"));
  }

  // ── dra lokket ──
  const svgPoint = (ev) => {
    const el = stage.querySelector("svg");
    const rc = el.getBoundingClientRect();
    const vb = el.viewBox.baseVal;
    return { x: ((ev.clientX - rc.left) / rc.width) * vb.width, y: ((ev.clientY - rc.top) / rc.height) * vb.height };
  };
  stage.addEventListener("pointerdown", (ev) => {
    if (!ev.target.closest?.("[data-lid]") || !geo) return;
    drag = true;
    stage.setPointerCapture?.(ev.pointerId);
    ev.preventDefault();
  }, { signal });
  stage.addEventListener("pointermove", (ev) => {
    if (!drag || !geo) return;
    // Forkanten av lokket står i høyden oy − u·r over gulvets forkant.
    const rr = Math.max(0.05, (geo.oy - svgPoint(ev).y) / geo.u);
    let best = 0;
    for (let i = 1; i < RATIOS.length; i++) if (Math.abs(RATIOS[i].r - rr) < Math.abs(RATIOS[best].r - rr)) best = i;
    if (best !== state.ri) {
      state.ri = best;
      sync();
      render();
    }
  }, { signal });
  const end = () => { drag = false; };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });

  onResize(render);
  render();
}
