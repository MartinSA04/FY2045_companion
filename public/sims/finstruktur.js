/**
 * Finstrukturen i hydrogen, for FY2045, modulen «Finstruktur og hyperfinstruktur».
 *
 * Nivået n (1, 2 eller 3) i hydrogen med de tre korreksjonene til første orden, hver slått av eller på:
 *   relativistisk:  E_r  = −(E_n²/2m_ec²)[4n/(l + ½) − 3]
 *   Darwin (l = 0): E_D  = (E_n²/2m_ec²)·4n
 *   spinn–bane:     E_SO = (E_n²/2m_ec²)·4n[j(j + 1) − l(l + 1) − ¾]/[l(2l + 1)(l + 1)],  l > 0
 * Summen er (E_n²/2m_ec²)[3 − 4n/(j + ½)], som bare avhenger av j.
 *
 * Én kolonne per l. Øverst elektronskyen: tettheten midlet over retningene, |R_nl(r)|², som en radiell
 * gradient med sammenpresset fargeskala (samme skala for alle l i nivået), kjernen som en prikk.
 * Under: nivåene, med E_n som stiplet linje, én strek per l (uten spinn–bane) eller per j (med), én prikk per
 * tilstand (2(2l + 1) eller 2j + 1), og pilene fra E_n som viser bidraget fra hvert ledd. Aksen er E − E_n i μeV,
 * fast for hver n. Med alle tre leddene på er streker med samme energi forbundet med en stiplet linje.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const WIDE_MIN = 600;
const PHONE_H = 580;
const RY = 13.6057; // eV
const MC2 = 510998.95; // eV
const LETTER = ["s", "p", "d"];
const COL = { r: "var(--cyan)", d: "var(--orange)", so: "var(--violet)" };
const RMAX = { 1: 3, 2: 7.5, 3: 14 }; // a₀, skyens radius
const R = {
  "1,0": (r) => 2 * Math.exp(-r),
  "2,0": (r) => (1 / Math.SQRT2) * (1 - r / 2) * Math.exp(-r / 2),
  "2,1": (r) => (1 / (2 * Math.sqrt(6))) * r * Math.exp(-r / 2),
  "3,0": (r) => (2 / (3 * Math.sqrt(3))) * (1 - (2 * r) / 3 + (2 * r * r) / 27) * Math.exp(-r / 3),
  "3,1": (r) => (8 / (27 * Math.sqrt(6))) * r * (1 - r / 6) * Math.exp(-r / 3),
  "3,2": (r) => (4 / (81 * Math.sqrt(30))) * r * r * Math.exp(-r / 3),
};
const nb = (v, d = 0) => v.toFixed(d).replace(".", ",").replace("-", "−");

// Korreksjonene i μeV.
function terms(n, l, j) {
  const u = ((RY / (n * n)) ** 2 / (2 * MC2)) * 1e6;
  const rel = -u * ((4 * n) / (l + 0.5) - 3);
  const dar = l === 0 ? 4 * n * u : 0;
  const so = l === 0 ? 0 : (u * 4 * n * (j * (j + 1) - l * (l + 1) - 0.75)) / (l * (2 * l + 1) * (l + 1));
  return { rel, dar, so };
}
const jFrac = (j) => `${Math.round(2 * j)}/2`;

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { n: 2, on: { r: true, d: false, so: false } };

  function makeBtn(html, onClick, label) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = html;
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", onClick, { signal });
    return b;
  }
  const nBtns = [1, 2, 3].map((n) =>
    makeBtn(tex(`n = ${n}`), () => { state.n = n; sync(); render(); }, `Nivået n lik ${n}`),
  );
  const tBtns = [
    ["r", "Relativistisk", "Den relativistiske korreksjonen"],
    ["d", "Darwin", "Darwin-leddet"],
    ["so", "Spinn–bane", "Spinn–bane-koblingen"],
  ].map(([k, text, label]) => {
    const icon =
      `<svg width="20" height="10" viewBox="0 0 20 10" aria-hidden="true" style="vertical-align:middle;margin-right:6px;overflow:visible">` +
      `<line x1="1" y1="5" x2="13" y2="5" style="stroke:${COL[k]};stroke-width:2.6;stroke-linecap:round"/>` +
      `<path d="M19 5L12 1.2L12 8.8Z" style="fill:${COL[k]}"/></svg>`;
    const b = makeBtn(icon + text, () => { state.on[k] = !state.on[k]; sync(); render(); }, label);
    b.dataset.k = k;
    return b;
  });
  const row1 = document.createElement("div");
  row1.setAttribute("role", "group");
  row1.setAttribute("aria-label", "Nivå");
  row1.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center";
  row1.append(...nBtns);
  const row2 = document.createElement("div");
  row2.setAttribute("role", "group");
  row2.setAttribute("aria-label", "Leddene");
  row2.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center";
  row2.append(...tBtns);
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:8px 28px;align-items:center;width:100%";
  row.append(row1, row2);
  controls.append(row);
  function sync() {
    nBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === state.n)));
    tBtns.forEach((b) => b.setAttribute("aria-pressed", String(state.on[b.dataset.k])));
  }
  sync();

  let gid = 0;
  const uid = `fs${Math.random().toString(36).slice(2, 7)}`;

  function render() {
    const { w, h: hProp } = getSize();
    if (w < 60) return;
    const wide = w >= WIDE_MIN;
    const H = wide ? hProp : PHONE_H;
    stage.style.height = stage.style.minHeight = H + "px";
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle", size = 15) => mathLabels.add(x, y, t, { color, anchor, size, halo: true });
    gid = 0;

    let s = "";
    const text = (x, y, t, color = "var(--muted)", anchor = "start", size = "var(--text-sm)") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const arrow = (x, y1, y2, color) => {
      const L = Math.abs(y2 - y1);
      if (L < 2.5) return "";
      const dir = Math.sign(y2 - y1);
      const hs = Math.min(8, L * 0.7);
      return (
        line(x, y1, x, y2 - dir * hs * 0.8, `stroke:${color};stroke-width:2.6;stroke-linecap:round`) +
        `<path d="M${P(x)} ${P(y2)}L${P(x - hs * 0.55)} ${P(y2 - dir * hs)}L${P(x + hs * 0.55)} ${P(y2 - dir * hs)}Z" style="fill:${color}"/>`
      );
    };

    const { n, on } = state;
    const ls = Array.from({ length: n }, (_, l) => l);

    // ── skalaen: alle punkter som en kombinasjon av leddene kan gi, så aksen står fast for hver n ──
    let lo = 0;
    let hi = 0;
    for (const l of ls) {
      for (const j of l === 0 ? [0.5] : [l - 0.5, l + 0.5]) {
        const t = terms(n, l, j);
        for (const v of [t.rel, t.dar, t.so, t.rel + t.dar, t.rel + t.so, t.rel + t.dar + t.so]) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      }
    }
    const pad = (hi - lo) * 0.08;
    lo -= pad;
    hi += pad;

    // ── geometri ──
    const ax = wide ? 64 : 44; // aksen
    const cloudR = wide ? 56 : 30;
    const cloudY = wide ? 12 + cloudR : 30 + cloudR;
    const top = cloudY + cloudR + (wide ? 34 : 30);
    const bot = H - (wide ? 22 : 24);
    const Y = (v) => top + ((hi - v) / (hi - lo)) * (bot - top);
    const slotW = Math.min(wide ? 330 : 200, (w - ax - 8) / n);
    const span = slotW * n;
    const x0 = ax + 8 + ((w - ax - 8) - span) / 2; // kolonnene står midt i plassen
    const colX = (l) => x0 + slotW * (l + 0.5);

    // akse
    const step = (() => {
      const raw = (hi - lo) / 5;
      const p = 10 ** Math.floor(Math.log10(raw));
      const m = raw / p;
      return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
    })();
    s += line(ax, bot + 4, ax, top - 8, "stroke:var(--border-strong);stroke-width:1");
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) {
      const y = Y(v);
      s += line(ax - 4, y, ax, y, "stroke:var(--border-strong);stroke-width:1");
      s += text(ax - 7, y, nb(Math.abs(v) < 1e-9 ? 0 : v, step < 1 ? 1 : 0), "var(--muted)", "end", "var(--text-xs)");
    }
    math(ax - 2, top - 22, "E - E_n", "var(--muted)", "start", 14);
    s += text(ax + (wide ? 62 : 58), top - 21, "i μeV", "var(--muted)", "start", "var(--text-xs)");
    // E_n, det uperturberte nivået
    s += line(ax, Y(0), w - 8, Y(0), "stroke:var(--muted);stroke-width:1.2;stroke-dasharray:5 4;opacity:0.8");
    if (wide) math(ax + 6, Y(0) - 12, "E_n", "var(--muted)", "start", 14);

    // ── kolonnene ──
    const bars = []; // { l, j, v, x1, x2 }
    for (const l of ls) {
      const cx = colX(l);
      const key = `${n},${l}`;
      // skyen
      const rm = RMAX[n];
      let mx = 0;
      for (const l2 of ls) mx = Math.max(mx, R[`${n},${l2}`](0) ** 2, ...Array.from({ length: 200 }, (_, i) => R[`${n},${l2}`]((i / 199) * rm) ** 2));
      const id = `${uid}-g${gid++}`;
      let stops = "";
      for (let i = 0; i <= 48; i++) {
        const t = i / 48;
        const d = R[key](t * rm) ** 2 / mx;
        const op = Math.min(1, 0.95 * Math.pow(Math.max(d, 0), 0.5));
        stops += `<stop offset="${(t * 100).toFixed(1)}%" style="stop-color:var(--accent);stop-opacity:${op.toFixed(3)}"/>`;
      }
      s += `<defs><radialGradient id="${id}" cx="50%" cy="50%" r="50%">${stops}</radialGradient></defs>`;
      s += `<circle cx="${P(cx)}" cy="${P(cloudY)}" r="${P(cloudR)}" style="fill:url(#${id})"/>`;
      s += `<circle cx="${P(cx)}" cy="${P(cloudY)}" r="${P(cloudR)}" style="fill:none;stroke:var(--border);stroke-width:1"/>`;
      s += `<circle cx="${P(cx)}" cy="${P(cloudY)}" r="${wide ? 2.2 : 1.6}" style="fill:var(--fg);stroke:var(--canvas-bg);stroke-width:0.8"/>`;
      if (wide) math(cx - cloudR - 10, cloudY, `${n}\\mathrm{${LETTER[l]}}`, "var(--fg)", "end", 17);
      else math(cx, cloudY - cloudR - 13, `${n}\\mathrm{${LETTER[l]}}`, "var(--fg)", "middle", 15);

      // nivåene og pilene
      const t0 = terms(n, l, l + 0.5);
      const rel = on.r ? t0.rel : 0;
      const dar = on.d ? t0.dar : 0;
      const base = rel + dar;
      const aGap = wide ? 12 : 6;
      const aX = cx - (wide ? Math.min(60, slotW * 0.32) : slotW / 2 - 8);
      const bx1 = aX + aGap * 3 + (wide ? 6 : 2);
      const labW = mathLabels.width(`${n}\\mathrm{${LETTER[l]}}_{5/2}`, 16);
      const bx2 = wide ? Math.min(bx1 + Math.min(150, 0.5 * slotW), w - 16 - labW) : cx + slotW / 2 - 6;
      const guide = (xa, xb, v) => line(xa, Y(v), xb, Y(v), "stroke:var(--muted);stroke-width:1;stroke-dasharray:1.5 3;opacity:0.7");
      // relativistisk
      if (on.r) s += arrow(aX, Y(0), Y(rel), COL.r);
      // Darwin
      if (on.d && l === 0) {
        if (on.r) s += guide(aX, aX + aGap, rel);
        s += arrow(aX + aGap, Y(rel), Y(base), COL.d);
      }
      const js = on.so ? (l > 0 ? [l - 0.5, l + 0.5] : [0.5]) : [null];
      for (const j of js) {
        const v = j === null ? base : base + terms(n, l, j).so;
        if (j !== null && l > 0) {
          s += guide(aX, aX + 2 * aGap, base);
          s += arrow(aX + 2 * aGap, Y(base), Y(v), COL.so);
        }
        s += guide(j === null || l === 0 ? aX : aX + 2 * aGap, bx1, v);
        bars.push({ l, j, v, x1: bx1, x2: bx2 });
      }
    }

    const joinLater = () => {
    if (on.r && on.so) {
      for (let a = 0; a < bars.length; a++)
        for (let b = a + 1; b < bars.length; b++) {
          const A = bars[a];
          const B = bars[b];
          if (A.l !== B.l && Math.abs(A.v - B.v) < 1e-6 * (Math.abs(A.v) + 1)) {
            const [L, Rb] = A.x1 < B.x1 ? [A, B] : [B, A];
            const xa = wide ? L.x2 + 16 + (L.labelW || 0) : L.x2 + 4;
            s += line(xa, Y(L.v), Rb.x1 - 4, Y(Rb.v), "stroke:var(--fg);stroke-width:1.2;stroke-dasharray:6 5;opacity:0.55");
          }
        }
    }
    };

    // strekene, prikkene og navnene
    const labels = [];
    for (const b of bars) {
      const y = Y(b.v);
      s += line(b.x1, y, b.x2, y, "stroke:var(--fg);stroke-width:2.6;stroke-linecap:round");
      const k = b.j === null ? 2 * (2 * b.l + 1) : Math.round(2 * b.j + 1);
      const gap = (b.x2 - b.x1) / (k + 1);
      const r = gap < 6 ? 1.6 : gap < 9 ? 2.4 : 3.1;
      for (let i = 1; i <= k; i++) s += `<circle cx="${P(b.x1 + i * gap)}" cy="${P(y)}" r="${r}" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1"/>`;
      const name = b.j === null ? `${n}\\mathrm{${LETTER[b.l]}}` : `${n}\\mathrm{${LETTER[b.l]}}_{${jFrac(b.j)}}`;
      labels.push({ l: b.l, y, name, x: b.x2, bar: b });
    }
    // navnene: til høyre for streken på en datamaskin, over streken på en telefon; skjøvet fra hverandre
    for (const l of ls) {
      const col = labels.filter((q) => q.l === l).sort((a, b) => a.y - b.y);
      const minGap = 19;
      const pos = col.map((q) => q.y + (wide ? 0 : -12));
      for (let i = 1; i < pos.length; i++) if (pos[i] - pos[i - 1] < minGap) pos[i] = pos[i - 1] + minGap;
      col.forEach((q, i) => {
        math(wide ? q.x + 10 : q.x, pos[i], q.name, "var(--fg)", wide ? "start" : "end", wide ? 16 : 14);
        q.bar.labelW = mathLabels.width(q.name, 16);
      });
    }
    joinLater();

    const desc = bars
      .map((b) => `${n}${LETTER[b.l]}${b.j === null ? "" : ` j ${jFrac(b.j)}`}: ${nb(b.v, Math.abs(b.v) < 10 ? 1 : 0)} mikroelektronvolt`)
      .join(", ");
    stage.setAttribute("aria-label", `Nivået n lik ${n} i hydrogen, skift fra Bohr-energien: ${desc}.`);
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(H)}" aria-hidden="true" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  onResize(render);
  render();
}
