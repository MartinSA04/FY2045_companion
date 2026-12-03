/**
 * Alice og Bob: to spinn i singletten, for FY2045, modulen «Sammenfiltring».
 *
 * En kilde i midten sender ut elektronpar i singlett-tilstanden. Det ene elektronet flyr mot venstre til Alice,
 * det andre mot høyre til Bob, og hver av dem måler spinnet med en Stern–Gerlach-magnet langs en akse hun eller
 * han velger. Aksene ligger i planet på tvers av strålen (xz-planet; strålen går langs y): Alices akse â står
 * vinkelen α fra z, Bobs akse b̂ vinkelen β fra z, begge i grader i (−180°, 180°], i steg på 5°. Vinkelen mellom
 * aksene er θ_ab = |α − β| brettet inn i [0°, 180°].
 *
 * Hvert par trekkes slik: Alices svar A = ±1 med sannsynlighet ½ hver. Bobs svar B = A med sannsynlighet
 * sin²(θ_ab/2) og B = −A med sannsynlighet cos²(θ_ab/2). Det er singlettens fordeling:
 *   P(+, +) = P(−, −) = ½ sin²(θ_ab/2),   P(+, −) = P(−, +) = ½ cos²(θ_ab/2).
 * Kontrolltall for andelen med samme svar: 0 % ved 0°, 25 % ved 60°, 50 % ved 90°, 75 % ved 120°, 100 % ved
 * 180°. P(a⁺, b⁺) = ½ sin²(θ_ab/2): 0, 12,5 %, 25 %, 37,5 %, 50 %.
 *
 * Øverst: forsøket sett fra siden, skjematisk og ikke i skala. Kilden i midten, Alices magnet til venstre og
 *   Bobs til høyre. Ut av hver magnet går en øvre utgang «+» og en nedre «−» til en detektor ved kanten, som
 *   lyser (aksentfarge for +, dempet for −) når et elektron kommer fram. Over hver magnet står aksen den måler
 *   langs, sett langs strålen med z opp og x mot høyre, i en stor sirkel: en linje gjennom sentrum med
 *   aksentpila på +-enden og et håndtak der som dras rundt sirkelen. I Bobs sirkel står også Alices akse
 *   stiplet, med en bue og θ_ab mellom de to +-retningene (ingen bue når θ_ab = 0).
 * Nederst: listene, de siste 16 parene (10 på telefon), en pil opp (aksent) for + og ned (dempet) for − langs
 *   aksen til den som målte; en prikk under et par med samme svar. Til høyre en 2 × 2-rute med andelen av alle
 *   par i hvert utfall: rader er Alices svar, kolonner Bobs. En full rute er 50 %, det største en celle kan bli
 *   i det lange løp; med få par kan en celle gå over 50 %, og da er ruta full og tallet viser den sanne andelen.
 *   Tallene i rutene og andelen med samme svar står der fra 20 par.
 *
 * Avspilling: et par forlater kilden hvert 0,4 s (2,5 par per sekund), og flyturen tar 0,8 s. Med redusert
 * bevegelse flyr ingen prikker; et nytt par logges og blinker hvert 0,5 s. Startverdier: α = 0°, β = 60°, på
 * pause, med 40 par allerede målt. Å dreie en akse tømmer listene og ruta (statistikken endrer seg); avspillingen
 * fortsetter om den gikk. Forhåndsvalgene «Samme akse», «60°», «90°», «120°» og «180°» dreier Bobs akse til den
 * vinkelen fra Alices (med klokka) og lar Alices stå.
 *
 * Laget for skjermen på en datamaskin: forsøket over hele bredden, listene og ruta side om side under, i høyden
 * fra propen `height`. Er scenen smalere enn WIDE_MIN, står forsøket, listene og ruta under hverandre, og
 * scenen setter sin egen høyde (PHONE_H). Håndtakene dras bare fra håndtaket og en ring rundt sirkelen, så et
 * sveip ellers på scenen ruller siden. Med scenen i fokus dreier ←/→ Bobs akse og ↑/↓ Alices akse 5°, og
 * mellomrom starter og stopper.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const WIDE_MIN = 600;
const PHONE_H = 610;
const STEP = 5; // grader
const RATE = 2.5; // par per sekund
const FLIGHT = 0.8; // sekunder fra kilden til detektorene
const FLASH = 0.4; // sekunder en detektor lyser
const REDUCED_DT = 0.5; // sekunder mellom parene med redusert bevegelse
const PRELOG = 40; // par som er målt før leseren starter
const SHOW_PCT = 20; // tallene vises fra så mange par
const KEEP = 64; // par som huskes for listene
const MONO_CH = 0.6; // bredden av et tegn i monospace, i em
const RAD = Math.PI / 180;

/** En vinkel i grader brettet inn i (−180, 180]. */
const wrap = (d) => {
  let v = (((d % 360) + 360) % 360);
  if (v > 180) v -= 360;
  return v;
};
const snap = (d) => Math.round(d / STEP) * STEP;
const deg = (d) => `${d < 0 ? "−" : ""}${Math.abs(d)}°`;
const pct = (f) => `${Math.round(f * 100)} %`;

/** Ett par: [A, B] med A, B = ±1, for vinkelen th (grader) mellom aksene. */
function sample(th) {
  const A = Math.random() < 0.5 ? 1 : -1;
  const same = Math.random() < Math.sin((th * RAD) / 2) ** 2;
  return [A, same ? A : -A];
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = {
    alpha: 0,
    beta: 60,
    playing: false,
    rec: [],
    cnt: [[0, 0], [0, 0]], // [Alice + / −][Bob + / −]
    n: 0,
    dots: [], // { p: [A, B], f: 0 … 1 }
    acc: 0,
    flash: { Ap: 0, Am: 0, Bp: 0, Bm: 0 },
  };
  const theta = () => Math.abs(wrap(state.beta - state.alpha));

  function log(p, flash) {
    state.rec.push(p);
    if (state.rec.length > KEEP) state.rec.splice(0, state.rec.length - KEEP);
    state.cnt[p[0] > 0 ? 0 : 1][p[1] > 0 ? 0 : 1]++;
    state.n++;
    if (flash) {
      state.flash[p[0] > 0 ? "Ap" : "Am"] = 1;
      state.flash[p[1] > 0 ? "Bp" : "Bm"] = 1;
    }
  }
  function clearStats() {
    state.rec = [];
    state.cnt = [[0, 0], [0, 0]];
    state.n = 0;
    state.dots = [];
    for (const k of Object.keys(state.flash)) state.flash[k] = 0;
  }
  for (let i = 0; i < PRELOG; i++) log(sample(theta()), false);

  // ── kontroller ──
  const mkBtn = (html, onClick, aria) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = html;
    if (aria) b.setAttribute("aria-label", aria);
    b.addEventListener("click", onClick, { signal });
    return b;
  };
  const playBtn = mkBtn("Spill av", () => setPlaying(!state.playing));
  const resetBtn = mkBtn("Nullstill", () => {
    clearStats();
    updateDynamic();
    drawDots();
    drawFlash();
    describe();
  });
  const PRESETS = [
    [0, "Samme akse", "Bobs akse langs Alices akse"],
    [60, "60°", "Bobs akse 60 grader fra Alices akse"],
    [90, "90°", "Bobs akse 90 grader fra Alices akse"],
    [120, "120°", "Bobs akse 120 grader fra Alices akse"],
    [180, "180°", "Bobs akse motsatt av Alices akse"],
  ];
  const presetBtns = PRESETS.map(([d, t, a]) => mkBtn(t, () => setAxes(state.alpha, state.alpha + d), a));
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;width:100%";
  const g1 = document.createElement("div");
  g1.style.cssText = "display:flex;gap:6px;align-items:center";
  g1.append(playBtn, resetBtn);
  const g2 = document.createElement("div");
  g2.setAttribute("role", "group");
  g2.setAttribute("aria-label", "Vinkelen mellom aksene");
  g2.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center";
  const gLab = document.createElement("span");
  gLab.style.cssText = "color:var(--muted);margin-right:2px";
  gLab.innerHTML = tex("\\theta_{ab}");
  // vinkelknappene holder sammen, så en smal scene bryter linjen etter «Samme akse»
  const g3 = document.createElement("div");
  g3.style.cssText = "display:flex;gap:6px;align-items:center";
  g3.append(...presetBtns.slice(1));
  g2.append(gLab, presetBtns[0], g3);
  row.append(g1, g2);
  controls.append(row);

  function syncControls() {
    playBtn.textContent = state.playing ? "Pause" : "Spill av";
    playBtn.setAttribute("aria-pressed", String(state.playing));
    const th = theta();
    presetBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(th === PRESETS[i][0])));
  }

  function setPlaying(on) {
    state.playing = on;
    if (on) state.acc = reduce ? REDUCED_DT : 1 / RATE; // det første paret går med en gang
    syncControls();
    describe();
    start();
  }
  function setAxes(a, b) {
    const na = wrap(snap(a));
    const nb = wrap(snap(b));
    if (na === state.alpha && nb === state.beta) return;
    state.alpha = na;
    state.beta = nb;
    clearStats();
    render();
  }

  // ── dra aksene ──
  stage.tabIndex = 0;
  let G = null;
  let drag = null;
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left - stage.clientLeft, e.clientY - r.top - stage.clientTop];
  };
  /** "A" eller "B" når punktet treffer håndtaket eller ringen rundt en sirkel, ellers null. */
  function hit(x, y) {
    if (!G) return null;
    for (const who of ["A", "B"]) {
      const { cx, cy } = G.glyph[who];
      const d = Math.hypot(x - cx, y - cy);
      const a = (who === "A" ? state.alpha : state.beta) * RAD;
      const tip = Math.hypot(x - (cx + G.r * Math.sin(a)), y - (cy - G.r * Math.cos(a)));
      if (tip <= 14 || (d >= G.r * 0.35 && d <= G.r + 12)) return who;
    }
    return null;
  }
  function turnTo(who, x, y) {
    const { cx, cy } = G.glyph[who];
    const d = Math.atan2(x - cx, cy - y) / RAD;
    if (who === "A") setAxes(d, state.beta);
    else setAxes(state.alpha, d);
  }
  stage.addEventListener("pointerdown", (e) => {
    const [x, y] = local(e);
    const who = hit(x, y);
    if (!who) return;
    drag = who;
    stage.setPointerCapture(e.pointerId);
    e.preventDefault();
    turnTo(who, x, y);
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    const [x, y] = local(e);
    if (drag) {
      turnTo(drag, x, y);
      return;
    }
    stage.style.cursor = hit(x, y) ? "grab" : "";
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
      setAxes(state.alpha, state.beta + (k === "ArrowRight" ? STEP : -STEP));
    } else if (k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault();
      setAxes(state.alpha + (k === "ArrowUp" ? STEP : -STEP), state.beta);
    } else if (k === " " || k === "Spacebar") {
      e.preventDefault();
      setPlaying(!state.playing);
    }
  }, { signal });

  // ── geometrien ──
  function geometry(w, H, wide) {
    if (wide) {
      const r = 38;
      const bw = 84;
      const xA0 = Math.round(w * 0.19);
      const split = Math.round(w * 0.62);
      return {
        wide, w, H, r, bw, bh: 40, gy: 76, by: 170, sdx: 26, sdy: 28,
        xA0, xA1: xA0 + bw, xB0: w - xA0 - bw, xB1: w - xA0, detA: 14, detB: w - 14,
        noteY: 15, yL: 236,
        rec: { x0: 12, c0: 80, c1: split - 14, cols: 16, yHead: 246, yA: 290, yB: 342, yDot: 378, half: 16 },
        tal: { x0: split, x1: w - 8, S: 58, gap: 4, yHead: 242, yTop: 270 },
      };
    }
    const r = 28;
    const bw = 56;
    const xA0 = Math.round(w * 0.19);
    return {
      wide, w, H, r, bw, bh: 32, gy: 64, by: 152, sdx: 18, sdy: 22,
      xA0, xA1: xA0 + bw, xB0: w - xA0 - bw, xB1: w - xA0, detA: 10, detB: w - 10,
      noteY: 200, yL: 230,
      rec: { x0: 8, c0: 58, c1: w - 8, cols: 10, yHead: 240, yA: 280, yB: 328, yDot: 362, half: 15 },
      tal: { x0: 0, x1: w, S: 70, gap: 4, yHead: 398, yTop: 428 },
    };
  }

  function render() {
    const { w, h: hProp } = getSize();
    if (w < 60) return;
    const wide = w >= WIDE_MIN;
    const H = wide ? hProp : PHONE_H;
    stage.style.height = stage.style.minHeight = H + "px";
    mathLabels.clear();
    const g = geometry(w, H, wide);
    const { r, bw, bh, gy, by, sdx, sdy, xA0, xA1, xB0, xB1, detA, detB } = g;
    const sx = w / 2;
    g.glyph = { A: { cx: (xA0 + xA1) / 2, cy: gy }, B: { cx: (xB0 + xB1) / 2, cy: gy } };

    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const smPx = 0.84 * rem;
    const xsPx = 0.72 * rem;
    let s = "";
    const text = (x, y, t, color = "var(--muted)", anchor = "start", size = "var(--text-sm)", extra = "") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:${size};fill:${color};${HALO};${extra}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const poly = (pts, style) => `<polyline points="${pts.map(([x, y]) => `${P(x)},${P(y)}`).join(" ")}" style="fill:none;${style}"/>`;
    const math = (x, y, t, color, anchor = "middle", size = 15) => mathLabels.add(x, y, t, { color, anchor, size, halo: true });
    /** Tekst og KaTeX etter hverandre på én linje; returnerer bredden. parts = [["t" | "m", innhold], …]. */
    const rich = (x, y, parts, { anchor = "start", color = "var(--muted)", xs = false, msize } = {}) => {
      const px = xs ? xsPx : smPx;
      const ms = msize ?? (xs ? 13 : 15);
      const ws = parts.map(([k, t]) => (k === "m" ? mathLabels.width(t, ms) : t.length * MONO_CH * px));
      const W = ws.reduce((a, b) => a + b, 0);
      let x0 = anchor === "start" ? x : anchor === "end" ? x - W : x - W / 2;
      parts.forEach(([k, t], i) => {
        if (k === "m") math(x0, y, t, color, "start", ms);
        else s += text(x0, y, t.replace(/ /g, "&#160;"), color, "start", xs ? "var(--text-xs)" : "var(--text-sm)");
        x0 += ws[i];
      });
      return W;
    };
    const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

    // ── strålene ──
    const beam = "stroke:var(--muted);stroke-width:1.6;opacity:0.55";
    s += line(xA1, by, sx - 9, by, beam);
    s += line(sx + 9, by, xB0, by, beam);
    const outA = (sg) => [[xA0, by + sg * 6], [xA0 - sdx, by + sg * sdy], [detA + 4, by + sg * sdy]];
    const outB = (sg) => [[xB1, by + sg * 6], [xB1 + sdx, by + sg * sdy], [detB - 4, by + sg * sdy]];
    for (const sg of [-1, 1]) {
      s += poly(outA(sg), beam + ";stroke-linejoin:round");
      s += poly(outB(sg), beam + ";stroke-linejoin:round");
    }
    // rutene prikkene flyr: kilden → magneten → utgangen → detektoren
    g.routes = {
      Ap: [[sx, by], [xA1, by], ...outA(-1)],
      Am: [[sx, by], [xA1, by], ...outA(1)],
      Bp: [[sx, by], [xB0, by], ...outB(-1)],
      Bm: [[sx, by], [xB0, by], ...outB(1)],
    };
    for (const k of Object.keys(g.routes)) {
      const pts = g.routes[k];
      const seg = [];
      let L = 0;
      for (let i = 1; i < pts.length; i++) {
        const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        seg.push(l);
        L += l;
      }
      const inner = seg[0] + seg[1]; // til utgangen av magneten
      g.routes[k] = { pts, seg, L, inner };
    }
    // prikkene, under magnetene så de forsvinner inne i dem
    s += `<path class="sp-d0" d="" style="fill:none;stroke:var(--fg);stroke-width:8;stroke-linecap:round"/>`;
    s += `<path class="sp-dp" d="" style="fill:none;stroke:var(--accent);stroke-width:8;stroke-linecap:round"/>`;
    s += `<path class="sp-dm" d="" style="fill:none;stroke:var(--muted);stroke-width:8;stroke-linecap:round"/>`;

    // ── kilden ──
    s += `<circle cx="${P(sx)}" cy="${P(by)}" r="8" style="fill:var(--border);stroke:var(--muted);stroke-width:1.2"/>`;
    s += text(sx, by + 22, "kilde", "var(--muted)", "middle", "var(--text-xs)");

    // ── magnetene ──
    const magnet = (x0, name) => {
      s += `<rect x="${P(x0)}" y="${P(by - bh / 2)}" width="${bw}" height="${bh}" rx="3" style="fill:var(--border-strong);stroke:var(--muted);stroke-width:1"/>`;
      s += text(x0 + bw / 2, by + 0.5, name, "var(--fg)", "middle", "var(--text-sm)", "font-weight:700");
    };
    magnet(xA0, "Alice");
    magnet(xB0, "Bob");

    // ── utgangene og detektorene ──
    const ports = (xFrom, xTo) => {
      const xm = (xFrom + xTo) / 2;
      s += text(xm, by - sdy - 12, "+", "var(--accent)", "middle", "var(--text-sm)", "font-weight:700");
      s += text(xm, by + sdy + 13, "−", "var(--muted)", "middle", "var(--text-sm)", "font-weight:700");
    };
    ports(xA0 - sdx, detA);
    ports(xB1 + sdx, detB);
    const det = (x, k, sg, color) => {
      const y = by + sg * sdy;
      s += `<rect x="${P(x - 4)}" y="${P(y - 11)}" width="8" height="22" rx="2" style="fill:var(--bg);stroke:var(--muted);stroke-width:1.2"/>`;
      s += `<rect class="sp-f" data-k="${k}" x="${P(x - 4)}" y="${P(y - 11)}" width="8" height="22" rx="2" style="fill:${color};fill-opacity:0;stroke:none"/>`;
    };
    det(detA, "Ap", -1, "var(--accent)");
    det(detA, "Am", 1, "var(--muted)");
    det(detB, "Bp", -1, "var(--accent)");
    det(detB, "Bm", 1, "var(--muted)");

    // ── merknaden om aksene ──
    const axesParts = [["m", "z"], ["t", " opp, "], ["m", "x"], ["t", " mot høyre"]];
    let noteBox;
    if (wide) {
      const nw = rich(sx, g.noteY, [["t", "aksene sett langs strålen: "], ...axesParts], { anchor: "middle", xs: true, msize: 13 });
      noteBox = [sx - nw / 2 - 4, g.noteY - 10, sx + nw / 2 + 4, g.noteY + 10];
    } else {
      // på telefon i to linjer under forsøket
      const n1 = rich(sx, g.noteY, [["t", "aksene sett langs strålen:"]], { anchor: "middle", xs: true });
      const n2 = rich(sx, g.noteY + 16, axesParts, { anchor: "middle", xs: true, msize: 13 });
      const nw = Math.max(n1, n2);
      noteBox = [sx - nw / 2 - 4, g.noteY - 10, sx + nw / 2 + 4, g.noteY + 26];
    }

    // ── sirklene med aksene ──
    const arrowHead = (tx, ty, ux, uy, len, half, color) => {
      const bx = tx - ux * len;
      const byy = ty - uy * len;
      return `<path d="M${P(tx)} ${P(ty)}L${P(bx - uy * half)} ${P(byy + ux * half)}L${P(bx + uy * half)} ${P(byy - ux * half)}Z" style="fill:${color}"/>`;
    };
    const glyph = (who) => {
      const { cx, cy } = g.glyph[who];
      const d = who === "A" ? state.alpha : state.beta;
      const ux = Math.sin(d * RAD);
      const uy = -Math.cos(d * RAD);
      s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${r + 12}" style="fill:transparent;touch-action:none;cursor:grab"/>`;
      s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${r}" style="fill:var(--canvas-bg);stroke:var(--muted);stroke-width:1.2;pointer-events:none"/>`;
      if (who === "B") {
        // Alices akse, stiplet, med en liten pil på +-enden
        const ax = Math.sin(state.alpha * RAD);
        const ay = -Math.cos(state.alpha * RAD);
        s += line(cx - ax * (r - 3), cy - ay * (r - 3), cx + ax * (r - 3), cy + ay * (r - 3), "stroke:var(--muted);stroke-width:1.4;stroke-dasharray:4 3;pointer-events:none");
        const tx = cx + ax * (r - 3);
        const ty = cy + ay * (r - 3);
        s += `<path d="M${P(tx - ax * 7 - ay * 4.5)} ${P(ty - ay * 7 + ax * 4.5)}L${P(tx)} ${P(ty)}L${P(tx - ax * 7 + ay * 4.5)} ${P(ty - ay * 7 - ax * 4.5)}" style="fill:none;stroke:var(--muted);stroke-width:1.4;stroke-linejoin:round;pointer-events:none"/>`;
        // buen fra Alices +-retning til Bobs
        const del = wrap(state.beta - state.alpha);
        if (del !== 0) {
          const ra = r * 0.6;
          const p0 = [cx + ra * ax, cy + ra * ay];
          const p1 = [cx + ra * ux, cy + ra * uy];
          s += `<path d="M${P(p0[0])} ${P(p0[1])}A${P(ra)} ${P(ra)} 0 0 ${del > 0 ? 1 : 0} ${P(p1[0])} ${P(p1[1])}" style="fill:none;stroke:var(--fg);stroke-width:1.4;pointer-events:none"/>`;
        }
      }
      // −-enden, dempet
      const ml = r - 4;
      s += line(cx, cy, cx - ux * (ml - 6), cy - uy * (ml - 6), "stroke:var(--muted);stroke-width:2;pointer-events:none");
      s += arrowHead(cx - ux * ml, cy - uy * ml, -ux, -uy, 8, 4, "var(--muted)");
      // +-enden, aksent, med håndtaket på spissen
      const pl = r - 6;
      s += line(cx, cy, cx + ux * (pl - 8), cy + uy * (pl - 8), "stroke:var(--accent);stroke-width:2.6;pointer-events:none");
      s += arrowHead(cx + ux * pl, cy + uy * pl, ux, uy, 12, 6, "var(--accent)");
      s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="2.2" style="fill:var(--fg);pointer-events:none"/>`;
      const hx = cx + ux * r;
      const hy = cy + uy * r;
      s += `<circle cx="${P(hx)}" cy="${P(hy)}" r="14" style="fill:transparent;touch-action:none;cursor:grab"/>`;
      s += `<circle cx="${P(hx)}" cy="${P(hy)}" r="6.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5;pointer-events:none"/>`;
      // navnet på aksen og vinkelen fra z, på yttersiden av sirkelen
      const side = who === "A" ? -1 : 1;
      const xl = cx + side * (r + 13);
      const anchor = who === "A" ? "end" : "start";
      const ms = wide ? 19 : 17;
      math(xl, cy - 11, who === "A" ? "\\hat a" : "\\hat b", "var(--fg)", anchor, ms);
      const parts = wide ? [["t", `${deg(d)} fra `], ["m", "z"]] : [["t", deg(d)]];
      const wl = rich(xl, cy + 13, parts, { anchor, xs: true, msize: 13 });
      const wb = Math.max(wl, 14);
      return who === "A" ? [xl - wb - 3, cy - 24, xl + 3, cy + 23] : [xl - 3, cy - 24, xl + wb + 3, cy + 23];
    };
    const blockA = glyph("A");
    const blockB = glyph("B");

    // θ_ab ved buen, utenfor sirkelen, der det ikke treffer annen tekst, magneten eller utgangene
    {
      const th = theta();
      const del = wrap(state.beta - state.alpha);
      const base = th === 0 ? state.beta : state.alpha + del / 2;
      const { cx, cy } = g.glyph.B;
      const lab = [["m", "\\theta_{ab} ="], ["t", ` ${th}°`]];
      const W = mathLabels.width("\\theta_{ab} =", 15) + lab[1][1].length * MONO_CH * smPx;
      const Hh = 22;
      const xm = (xB1 + sdx + detB) / 2;
      const obst = [
        noteBox,
        blockA,
        blockB,
        [g.glyph.A.cx - r - 4, gy - r - 4, g.glyph.A.cx + r + 4, gy + r + 4], // Alices sirkel
        [xB0 - 4, by - bh / 2 - 3, xB1 + 4, by + bh / 2 + 4], // magneten
        [xB1, by - sdy - 3, w, by - 4], // utgang +
        [xm - 9, by - sdy - 22, xm + 9, by - sdy - 3], // «+»
        [w - 20, 0, w, H], // detektorene
        [sx - 20, by - 12, xB0, by + 30], // strålen og «kilde»
      ];
      let pos = null;
      for (let k = 0; k <= 28 && !pos; k++) {
        const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 10;
        const ph = (base + off) * RAD;
        const vx = Math.sin(ph);
        const vy = -Math.cos(ph);
        // så nær sirkelen som boksen kommer uten å gå innenfor r + 7 fra sentrum
        let dd = r;
        for (; dd < r + 90; dd += 1) {
          const qx = Math.max(Math.abs(dd * vx) - W / 2, 0);
          const qy = Math.max(Math.abs(dd * vy) - Hh / 2, 0);
          if (Math.hypot(qx, qy) >= r + 7) break;
        }
        const lx = cx + dd * vx;
        const ly = cy + dd * vy;
        const box = [lx - W / 2, ly - Hh / 2, lx + W / 2, ly + Hh / 2];
        if (box[0] < 4 || box[2] > w - 4 || box[1] < 2 || box[3] > g.yL - 6) continue;
        if (obst.some((o) => overlap(o, box))) continue;
        pos = [lx, ly];
      }
      if (pos) rich(pos[0], pos[1], lab, { anchor: "middle", color: "var(--fg)" });
    }

    // ── listene og ruta: overskrifter og rammer ──
    const R = g.rec;
    s += text(R.x0, R.yHead, "de siste parene", "var(--muted)", "start", "var(--text-xs)");
    s += text(R.x0, R.yA, "Alice", "var(--fg)", "start");
    s += text(R.x0, R.yB, "Bob", "var(--fg)", "start");
    s += `<g class="sp-rec"></g>`;

    const T = g.tal;
    const GW = 2 * T.S + T.gap;
    const alW = 5 * MONO_CH * smPx;
    const blockW = alW + 26 + GW;
    let gx0;
    if (wide) gx0 = T.x0 + (T.x1 - T.x0 - blockW) / 2 + alW + 26;
    else gx0 = (w - GW) / 2 + (alW + 26) / 2;
    T.gx0 = gx0;
    s += text(gx0 + GW / 2, T.yHead, "Bob", "var(--fg)", "middle");
    s += text(gx0 + T.S / 2, T.yTop - 13, "+", "var(--accent)", "middle", "var(--text-sm)", "font-weight:700");
    s += text(gx0 + T.S + T.gap + T.S / 2, T.yTop - 13, "−", "var(--muted)", "middle", "var(--text-sm)", "font-weight:700");
    s += text(gx0 - 12, T.yTop + T.S / 2, "+", "var(--accent)", "middle", "var(--text-sm)", "font-weight:700");
    s += text(gx0 - 12, T.yTop + T.S + T.gap + T.S / 2, "−", "var(--muted)", "middle", "var(--text-sm)", "font-weight:700");
    s += text(gx0 - 26, T.yTop + T.S + T.gap / 2, "Alice", "var(--fg)", "end");
    s += `<g class="sp-tal"></g>`;

    G = g;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(H)}" aria-hidden="true" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
    G.el = {
      d0: stage.querySelector("path.sp-d0"),
      dp: stage.querySelector("path.sp-dp"),
      dm: stage.querySelector("path.sp-dm"),
      rec: stage.querySelector("g.sp-rec"),
      tal: stage.querySelector("g.sp-tal"),
      flash: Object.fromEntries([...stage.querySelectorAll("rect.sp-f")].map((e) => [e.dataset.k, e])),
    };
    updateDynamic();
    drawDots();
    drawFlash();
    syncControls();
    describe();
  }

  // ── det som endrer seg med hvert par ──
  function updateDynamic() {
    if (!G?.el) return;
    const R = G.rec;
    const sp = (R.c1 - R.c0) / R.cols;
    const list = state.rec.slice(-R.cols);
    const off = R.cols - list.length;
    const arrow = (x, y, up) => {
      const sg = up ? -1 : 1;
      const tip = y + sg * R.half;
      const tail = y - sg * R.half;
      const hb = tip - sg * 10;
      const col = up ? "var(--accent)" : "var(--muted)";
      return (
        `<path d="M${P(x)} ${P(tail)}L${P(x)} ${P(hb - sg)}" style="stroke:${col};stroke-width:2.6;stroke-linecap:round"/>` +
        `<path d="M${P(x)} ${P(tip)}L${P(x - 5.5)} ${P(hb)}L${P(x + 5.5)} ${P(hb)}Z" style="fill:${col}"/>`
      );
    };
    let r = "";
    list.forEach(([A, B], i) => {
      const x = R.c0 + (off + i + 0.5) * sp;
      r += arrow(x, R.yA, A > 0);
      r += arrow(x, R.yB, B > 0);
      if (A === B) r += `<circle cx="${P(x)}" cy="${P(R.yDot)}" r="3.8" style="fill:var(--accent)"/>`;
    });
    G.el.rec.innerHTML = r;

    const T = G.tal;
    const n = state.n;
    let t = "";
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        const x = T.gx0 + j * (T.S + T.gap);
        const y = T.yTop + i * (T.S + T.gap);
        const f = n ? state.cnt[i][j] / n : 0;
        const hh = Math.min(1, f / 0.5) * T.S;
        if (hh > 0) t += `<rect x="${P(x)}" y="${P(y + T.S - hh)}" width="${T.S}" height="${P(hh)}" style="fill:var(--accent);fill-opacity:0.35"/>`;
        t += `<rect x="${P(x)}" y="${P(y)}" width="${T.S}" height="${T.S}" style="fill:none;stroke:var(--border-strong);stroke-width:1.2"/>`;
        if (n >= SHOW_PCT) {
          t += `<text x="${P(x + T.S / 2)}" y="${P(y + T.S / 2)}" text-anchor="middle" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);fill:var(--fg)">${pct(f).replace(" ", "&#160;")}</text>`;
        }
      }
    }
    const same = state.cnt[0][0] + state.cnt[1][1];
    let foot = `${n} par`;
    if (n >= SHOW_PCT) foot += ` · samme svar: ${pct(same / n)}`;
    // under ruta, men aldri utenfor scenen
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fw = foot.length * MONO_CH * 0.72 * rem;
    const fx = Math.max(fw / 2 + 6, Math.min(G.w - fw / 2 - 6, T.gx0 + T.S + T.gap / 2));
    t += `<text x="${P(fx)}" y="${P(T.yTop + 2 * T.S + T.gap + 18)}" text-anchor="middle" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-xs);fill:var(--muted)">${foot.replace(/ /g, "&#160;")}</text>`;
    G.el.tal.innerHTML = t;
  }

  function posOn(rt, f) {
    let s = f * rt.L;
    for (let i = 0; i < rt.seg.length; i++) {
      if (s <= rt.seg[i] || i === rt.seg.length - 1) {
        const t = rt.seg[i] ? Math.min(1, s / rt.seg[i]) : 0;
        const [x0, y0] = rt.pts[i];
        const [x1, y1] = rt.pts[i + 1];
        return [x0 + t * (x1 - x0), y0 + t * (y1 - y0)];
      }
      s -= rt.seg[i];
    }
    return rt.pts[rt.pts.length - 1];
  }
  function drawDots() {
    if (!G?.el) return;
    const d = { d0: "", dp: "", dm: "" };
    for (const dot of state.dots) {
      for (const [side, res] of [["A", dot.p[0]], ["B", dot.p[1]]]) {
        const rt = G.routes[side + (res > 0 ? "p" : "m")];
        const [x, y] = posOn(rt, dot.f);
        const k = dot.f * rt.L < rt.inner ? "d0" : res > 0 ? "dp" : "dm";
        d[k] += `M${P(x)} ${P(y)}h0`;
      }
    }
    for (const k of Object.keys(d)) G.el[k].setAttribute("d", d[k]);
  }
  function drawFlash() {
    if (!G?.el) return;
    for (const [k, el] of Object.entries(G.el.flash)) el.style.fillOpacity = String(Math.max(0, state.flash[k]));
  }

  function describe() {
    const th = theta();
    let a =
      `Alice måler spinnet langs en akse ${deg(state.alpha)} fra z, Bob langs en akse ${deg(state.beta)} fra z, ` +
      `så vinkelen mellom aksene er ${th}°.`;
    if (state.n) {
      const same = state.cnt[0][0] + state.cnt[1][1];
      a += ` ${state.n} par er målt, og ${pct(same / state.n)} av dem ga samme svar hos Alice og Bob.`;
    } else a += " Ingen par er målt ennå.";
    a += state.playing ? " Avspillingen går." : "";
    stage.setAttribute("aria-label", a + " Piltastene dreier aksene, og mellomrom starter og stopper.");
  }

  // ── avspillingen ──
  let visible = true;
  let raf = 0;
  let last = null;
  let lastDescribe = 0; // aria-label oppdateres høyst én gang i sekundet under avspilling
  const anyFlash = () => Object.values(state.flash).some((v) => v > 0);
  function tick(now) {
    if (signal.aborted) return;
    if (!visible || (!state.playing && !anyFlash())) {
      raf = 0;
      return;
    }
    const dt = last === null ? 0 : Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    let logged = false;
    if (state.playing) {
      const th = theta();
      state.acc += dt;
      const iv = reduce ? REDUCED_DT : 1 / RATE;
      while (state.acc >= iv) {
        state.acc -= iv;
        if (reduce) {
          log(sample(th), true);
          logged = true;
        } else state.dots.push({ p: sample(th), f: 0 });
      }
      const keep = [];
      for (const dot of state.dots) {
        dot.f += dt / FLIGHT;
        if (dot.f >= 1) {
          log(dot.p, true);
          logged = true;
        } else keep.push(dot);
      }
      state.dots = keep;
    }
    for (const k of Object.keys(state.flash)) {
      if (logged && state.flash[k] === 1) continue; // nettopp tent
      state.flash[k] = Math.max(0, state.flash[k] - dt / FLASH);
    }
    if (logged) {
      updateDynamic();
      if (now - lastDescribe >= 1000) {
        lastDescribe = now;
        describe();
      }
    }
    drawDots();
    drawFlash();
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (raf) return;
    last = null;
    raf = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver((es) => {
    visible = es.some((e) => e.isIntersecting);
    if (visible) start();
  });
  io.observe(stage);
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(raf);
    io.disconnect();
  });

  onResize(render);
  render();
}
