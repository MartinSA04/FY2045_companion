/**
 * En boks med en perturbasjon, for FY2045, modulen «Tidsuavhengig perturbasjonsteori».
 *
 * Boksen 0 ≤ x ≤ L har en rektangulær barriere med høyden V₀ på intervallet [a, a + L/2], der 0 ≤ a ≤ L/2.
 * Venstre (eller øverst): boksen med barrieren. Sannsynlighetstettheten |ψ_n⁰|² til nivå n uten barrieren er
 *   fylt; delen under barrieren er i aksentfargen, og P er sannsynligheten for å være der. Den eksakte
 *   tettheten |ψ_n|² med barrieren er en aksentlinje. Barrieren dras sideveis og fester seg ved a = 0, L/4 og L/2.
 * Høyre (eller nederst): energien mot V₀ fra 0 til 5E₁⁰. De eksakte nivåene 1–3 er svake linjer, det valgte
 *   nivået er heltrukket, første orden E_n⁰ + PV₀ er stiplet og andre orden E_n⁰ + PV₀ + E_n⁽²⁾ prikket.
 *   Den loddrette streken står ved V₀.
 *
 * Enheter: L = 1 og E₁⁰ = π²ħ²/2mL² = 1, så Ĥ = −(1/π²) d²/dx² + V(x) og E_n⁰ = n².
 * Eksakt: endelige differanser med N punkter, egenverdier ved Sturm-bisekson og egenvektoren ved
 * invers iterasjon. Diskretiseringsfeilen trekkes fra: E_n(V₀) = λ_n(V₀) − λ_n(0) + n².
 * Andre orden: E_n⁽²⁾ = Σ_{m≠n} |V_mn|²/(n² − m²) med m opp til 400 og
 *   V_mn/V₀ = 2∫_a^{a+1/2} sin(mπx) sin(nπx) dx (analytisk).
 *
 * Laget for skjermen på en datamaskin: boksen og grafen side om side i høyden fra propen `height`.
 * Er scenen smalere enn WIDE_MIN, står boksen over grafen, og scenen setter sin egen høyde.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const WIDE_MIN = 600;
const PHONE_H = 560;
const N = 300; // gitterpunkter inne i boksen
const VMAX = 5; // høyeste V₀ i enheter av E₁⁰
const NV = 51; // punkter på de eksakte kurvene
const EMAX = 12.5; // toppen av energiaksen
const RHOMAX = 3.5; // toppen av tetthetsaksen, i enheter av 1/L
const SNAPS = [0, 0.25, 0.5];

const num = (x, d = 2) => x.toFixed(d).replace(".", "{,}");

// ── fysikken ──────────────────────────────────────────────────────────────
const h = 1 / (N + 1);
const OFF = 1 / (Math.PI * Math.PI * h * h); // −off-diagonalen
const xs = Float64Array.from({ length: N }, (_, i) => (i + 1) * h);

function diag(V0, a) {
  const d = new Float64Array(N);
  for (let i = 0; i < N; i++) d[i] = 2 * OFF + (xs[i] >= a && xs[i] <= a + 0.5 ? V0 : 0);
  return d;
}
/** Antall egenverdier under lam (Sturm-følgen for den tridiagonale matrisen). */
function count(d, lam) {
  let c = 0;
  let q = d[0] - lam;
  if (q < 0) c++;
  for (let i = 1; i < N; i++) {
    q = d[i] - lam - (OFF * OFF) / (q === 0 ? 1e-300 : q);
    if (q < 0) c++;
  }
  return c;
}
/** De k laveste egenverdiene. */
function eigs(d, k) {
  const out = [];
  for (let j = 0; j < k; j++) {
    let lo = 0;
    let hi = 30;
    for (let it = 0; it < 46; it++) {
      const m = (lo + hi) / 2;
      if (count(d, m) > j) hi = m;
      else lo = m;
    }
    out.push((lo + hi) / 2);
  }
  return out;
}
/** Egenvektoren til egenverdien lam ved invers iterasjon (Thomas-algoritmen), normert så Σ|ψ|²h = 1. */
function vec(d, lam) {
  const s = lam + 1e-7;
  let y = new Float64Array(N).fill(1);
  const c = new Float64Array(N);
  const z = new Float64Array(N);
  for (let it = 0; it < 4; it++) {
    // (T − s)z = y, T har −OFF over og under diagonalen
    c[0] = -OFF / (d[0] - s);
    z[0] = y[0] / (d[0] - s);
    for (let i = 1; i < N; i++) {
      const m = d[i] - s + OFF * c[i - 1];
      c[i] = -OFF / m;
      z[i] = (y[i] + OFF * z[i - 1]) / m;
    }
    for (let i = N - 2; i >= 0; i--) z[i] -= c[i] * z[i + 1];
    let nrm = 0;
    for (let i = 0; i < N; i++) nrm += z[i] * z[i];
    nrm = Math.sqrt(nrm * h);
    y = Float64Array.from(z, (v) => v / nrm);
  }
  return y;
}
const BASE = eigs(diag(0, 0), 3);

/** V_mn/V₀ = 2∫_a^{a+1/2} sin(mπx) sin(nπx) dx. */
function vmn(m, n, a) {
  const f = (x) =>
    m === n
      ? x - Math.sin(2 * n * Math.PI * x) / (2 * n * Math.PI)
      : Math.sin((m - n) * Math.PI * x) / ((m - n) * Math.PI) - Math.sin((m + n) * Math.PI * x) / ((m + n) * Math.PI);
  return f(a + 0.5) - f(a);
}
function second(n, a) {
  let s = 0;
  for (let m = 1; m <= 400; m++) if (m !== n) s += vmn(m, n, a) ** 2 / (n * n - m * m);
  return s;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { n: 1, V0: 1, a: 0 };
  let curves = null; // { a, E: [[…NV]×3] }
  let geo = null;
  let drag = null;

  // ── kontroller ──
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;width:100%";
  const levelBtns = [1, 2, 3].map((n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = tex(`n = ${n}`);
    b.setAttribute("aria-label", `Nivå ${n}`);
    b.addEventListener("click", () => {
      state.n = n;
      sync();
      render();
    }, { signal });
    return b;
  });
  const group = document.createElement("div");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Nivå");
  group.style.cssText = "display:flex;gap:6px;align-items:center";
  group.append(...levelBtns);

  const label = document.createElement("label");
  const name = document.createElement("span");
  name.innerHTML = `Høyden ${tex("V_0")}`;
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = String(VMAX);
  input.step = "0.1";
  input.value = String(state.V0);
  input.setAttribute("aria-label", "Høyden V0 på barrieren, i enheter av grunnenergien E1");
  label.append(name, " ", out, input);
  input.addEventListener("input", () => {
    state.V0 = Number(input.value);
    sync();
    render();
  }, { signal });
  row.append(group, label);
  controls.append(row);

  function sync() {
    levelBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(state.n === i + 1)));
    out.innerHTML = tex(`${num(state.V0, 1)}\\,E_1^0`);
    input.value = String(state.V0);
  }
  sync();

  function ensureCurves() {
    if (curves && curves.a === state.a) return;
    const E = [[], [], []];
    for (let k = 0; k < NV; k++) {
      const V0 = (VMAX * k) / (NV - 1);
      const ev = eigs(diag(V0, state.a), 3);
      for (let j = 0; j < 3; j++) E[j].push(ev[j] - BASE[j] + (j + 1) * (j + 1));
    }
    const P1 = [1, 2, 3].map((n) => vmn(n, n, state.a));
    const S2 = [1, 2, 3].map((n) => second(n, state.a));
    curves = { a: state.a, E, P1, S2 };
  }

  // ── dra barrieren ──
  stage.tabIndex = 0;
  stage.setAttribute("aria-label", "Boksen med barrieren. Piltastene flytter barrieren.");
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const setA = (a) => {
    let v = Math.max(0, Math.min(0.5, a));
    for (const s of SNAPS) if (Math.abs(v - s) < 0.025) v = s;
    if (v !== state.a) {
      state.a = Math.round(v * 1000) / 1000;
      render();
    }
  };
  stage.addEventListener("pointerdown", (e) => {
    if (!geo) return;
    const [x, y] = local(e);
    const { X, yFloor, yTop } = geo.box;
    const x0 = X(state.a);
    const x1 = X(state.a + 0.5);
    if (x >= x0 - 6 && x <= x1 + 6 && y >= yTop - 10 && y <= yFloor + 6) {
      drag = { dx: x - x0 };
      stage.setPointerCapture(e.pointerId);
      e.preventDefault();
    }
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (!geo) return;
    const [x, y] = local(e);
    if (drag) {
      setA(geo.box.inv(x - drag.dx));
      return;
    }
    const { X, yFloor, yTop } = geo.box;
    const over = x >= X(state.a) - 6 && x <= X(state.a + 0.5) + 6 && y >= yTop - 10 && y <= yFloor + 6;
    stage.style.cursor = over ? "ew-resize" : "";
  }, { signal });
  const end = (e) => {
    if (!drag) return;
    drag = null;
    if (stage.hasPointerCapture?.(e.pointerId)) stage.releasePointerCapture(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const step = 0.025;
      const raw = state.a + (e.key === "ArrowRight" ? step : -step);
      state.a = Math.round(Math.max(0, Math.min(0.5, raw)) * 1000) / 1000;
      render();
    }
  }, { signal });

  function render() {
    const { w, h: hProp } = getSize();
    if (w < 60) return;
    const wide = w >= WIDE_MIN;
    const H = wide ? hProp : PHONE_H;
    stage.style.height = stage.style.minHeight = H + "px";
    ensureCurves();
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle", size = 15) =>
      mathLabels.add(x, y, t, { color, anchor, size, halo: true });

    let s = "";
    const text = (x, y, t, color = "var(--muted)", anchor = "start", size = "var(--text-sm)") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const poly = (pts, style) => `<path d="${pts.map((p, i) => `${i ? "L" : "M"}${P(p[0])} ${P(p[1])}`).join("")}" style="${style}"/>`;

    const n = state.n;
    const { a, V0 } = state;

    // ── paneler ──
    let box;
    let gr;
    if (wide) {
      const lw = Math.round(w * 0.47);
      box = { x0: 34, x1: lw - 22, top: 34, bot: H - 34 };
      gr = { x0: lw + 50, x1: w - 14, top: 34, bot: H - 40 };
    } else {
      const top = 250;
      box = { x0: 30, x1: w - 30, top: 34, bot: top - 30 };
      gr = { x0: 48, x1: w - 14, top: top + 46, bot: H - 40 };
    }

    // ── boksen ──
    {
      const X = (x) => box.x0 + x * (box.x1 - box.x0);
      const inv = (px) => (px - box.x0) / (box.x1 - box.x0);
      const yFloor = box.bot;
      const hAvail = yFloor - box.top - 26;
      const R = (rho) => yFloor - (rho / RHOMAX) * hAvail; // tettheten
      const bumpH = (V0 / VMAX) * hAvail * 0.42;
      const yTop = yFloor - Math.max(bumpH, 4);
      geo = { box: { X, inv, yFloor, yTop: Math.min(yTop, yFloor - 30) } };

      s += text(box.x0 - 26, 14, "Boksen", "var(--muted)");
      s += text(box.x1 + 18, 14, "dra barrieren sideveis", "var(--muted)", "end", "var(--text-xs)");

      // barrieren (perturbasjonen)
      const xa = X(a);
      const xb = X(a + 0.5);
      s += `<rect x="${P(xa)}" y="${P(geo.box.yTop - 10)}" width="${P(xb - xa)}" height="${P(yFloor - geo.box.yTop + 10)}" style="fill:transparent;touch-action:none;cursor:ew-resize"/>`;
      s += `<rect x="${P(xa)}" y="${P(yTop)}" width="${P(xb - xa)}" height="${P(yFloor - yTop)}" style="fill:var(--muted);fill-opacity:0.16;pointer-events:none"/>`;
      s += poly([[xa, yFloor], [xa, yTop], [xb, yTop], [xb, yFloor]], "fill:none;stroke:var(--fg);stroke-width:1.6;stroke-linejoin:round");
      // grep: tre små streker midt på barrieren
      const low = yFloor - yTop < 22;
      const gy = low ? yTop - 9 : yTop + Math.min(14, (yFloor - yTop) / 2);
      for (const dx of [-5, 0, 5]) s += line((xa + xb) / 2 + dx, gy - 4, (xa + xb) / 2 + dx, gy + 4, "stroke:var(--fg);stroke-width:1.2;opacity:0.7");
      math((xa + xb) / 2, low ? yTop - 26 : yTop - 12, "V_0", "var(--fg)");

      // tettheten uten barrieren, fylt; delen under barrieren i aksentfargen
      const K = 240;
      const pts = [];
      for (let i = 0; i <= K; i++) {
        const x = i / K;
        pts.push([x, 2 * Math.sin(n * Math.PI * x) ** 2]);
      }
      const area = (sel, style) => {
        const q = pts.filter(([x]) => sel(x));
        if (q.length < 2) return "";
        const path = [[X(q[0][0]), yFloor], ...q.map(([x, r]) => [X(x), R(r)]), [X(q[q.length - 1][0]), yFloor]];
        return poly(path, style);
      };
      s += area(() => true, "fill:var(--muted);fill-opacity:0.18;stroke:var(--muted);stroke-width:1.2;stroke-dasharray:4 3");
      s += area((x) => x >= a - 1e-9 && x <= a + 0.5 + 1e-9, "fill:var(--accent);fill-opacity:0.34;stroke:none");

      // den eksakte tettheten
      const d = diag(V0, a);
      const lam = eigs(d, n)[n - 1];
      const psi = vec(d, lam);
      const ex = [[X(0), R(0)]];
      for (let i = 0; i < N; i += 2) ex.push([X(xs[i]), R(psi[i] * psi[i])]);
      ex.push([X(1), R(0)]);
      s += poly(ex, "fill:none;stroke:var(--accent);stroke-width:2.6;stroke-linejoin:round");

      // veggene og gulvet
      s += line(X(0), yFloor, X(1), yFloor, "stroke:var(--fg);stroke-width:1.6");
      s += line(X(0), yFloor + 1, X(0), box.top + 6, "stroke:var(--fg);stroke-width:3");
      s += line(X(1), yFloor + 1, X(1), box.top + 6, "stroke:var(--fg);stroke-width:3");
      for (const [x, t] of [[0, "0"], [0.5, "L/2"], [1, "L"]]) {
        s += line(X(x), yFloor, X(x), yFloor + 5, "stroke:var(--fg);stroke-width:1.2");
        math(X(x), yFloor + 16, t, "var(--muted)", "middle", 14);
      }
      // P over den aksentfargede delen
      const Pn = curves.P1[n - 1];
      math((xa + xb) / 2, box.top + 4, `P = ${num(Pn)}`, "var(--accent)", "middle", 15);
      // forklaring på linjene
      const lx = box.x0 + 10;
      s += line(lx, box.top + 30, lx + 18, box.top + 30, "stroke:var(--accent);stroke-width:2.6");
      math(lx + 24, box.top + 30, `\\lvert\\psi_${n}\\rvert^2`, "var(--accent)", "start", 14);
      s += line(lx, box.top + 52, lx + 18, box.top + 52, "stroke:var(--muted);stroke-width:1.2;stroke-dasharray:4 3");
      math(lx + 24, box.top + 52, `\\lvert\\psi_${n}^0\\rvert^2`, "var(--muted)", "start", 14);
    }

    // ── grafen E mot V₀ ──
    {
      const gx = (v) => gr.x0 + (v / VMAX) * (gr.x1 - gr.x0);
      const gy = (e) => gr.bot - (e / EMAX) * (gr.bot - gr.top);
      const clipTop = gr.top - 6;
      s += `<defs><clipPath id="bp-clip"><rect x="${P(gr.x0)}" y="${P(clipTop)}" width="${P(gr.x1 - gr.x0 + 2)}" height="${P(gr.bot - clipTop)}"/></clipPath></defs>`;
      // aksene
      s += line(gr.x0, gr.bot, gr.x1, gr.bot, "stroke:var(--border-strong);stroke-width:1.2");
      s += line(gr.x0, gr.bot, gr.x0, gr.top - 10, "stroke:var(--border-strong);stroke-width:1.2");
      for (let v = 0; v <= VMAX; v++) {
        s += line(gx(v), gr.bot, gx(v), gr.bot + 5, "stroke:var(--border-strong);stroke-width:1.2");
        s += text(gx(v), gr.bot + 15, String(v), "var(--muted)", "middle", "var(--text-xs)");
      }
      math(gr.x1, gr.bot + 30, "V_0/E_1^0", "var(--muted)", "end", 14);
      for (const e of [1, 4, 9]) {
        s += line(gr.x0 - 5, gy(e), gr.x0, gy(e), "stroke:var(--border-strong);stroke-width:1.2");
        math(gr.x0 - 8, gy(e), e === 1 ? "E_1^0" : `${e}E_1^0`, "var(--muted)", "end", 13);
      }
      // forklaring
      let ly = gr.top - (wide ? 18 : 36);
      let lx = gr.x0 + 8;
      let col = 0;
      const key = (style, label, color) => {
        if (!wide && col === 2) {
          ly += 18;
          lx = gr.x0 + 8;
        }
        s += line(lx, ly, lx + 22, ly, style);
        s += text(lx + 28, ly, label, color, "start", "var(--text-xs)");
        lx += 28 + label.length * 7.4 + 16;
        col++;
      };
      key("stroke:var(--accent);stroke-width:2.6", "eksakt", "var(--accent)");
      key("stroke:var(--cyan);stroke-width:2;stroke-dasharray:6 4", "1. orden", "var(--cyan)");
      key("stroke:var(--orange);stroke-width:2.4;stroke-dasharray:1.5 4;stroke-linecap:round", "2. orden", "var(--orange)");

      // de eksakte nivåene
      let g = "";
      for (let j = 0; j < 3; j++) {
        const pts = curves.E[j].map((e, k) => [gx((VMAX * k) / (NV - 1)), gy(e)]);
        g += poly(pts, j === n - 1 ? "fill:none;stroke:var(--accent);stroke-width:2.6;stroke-linejoin:round" : "fill:none;stroke:var(--muted);stroke-width:1.2;opacity:0.7");
      }
      // første og andre orden for det valgte nivået
      const E0 = n * n;
      const P1 = curves.P1[n - 1];
      const S2 = curves.S2[n - 1];
      g += poly([[gx(0), gy(E0)], [gx(VMAX), gy(E0 + P1 * VMAX)]], "fill:none;stroke:var(--cyan);stroke-width:2;stroke-dasharray:6 4");
      const p2 = [];
      for (let k = 0; k <= 60; k++) {
        const v = (VMAX * k) / 60;
        p2.push([gx(v), gy(E0 + P1 * v + S2 * v * v)]);
      }
      g += poly(p2, "fill:none;stroke:var(--orange);stroke-width:2.4;stroke-dasharray:1.5 4;stroke-linecap:round");
      s += `<g clip-path="url(#bp-clip)">${g}</g>`;
      for (let j = 0; j < 3; j++) {
        if (j === n - 1) continue;
        const e = curves.E[j][NV - 1];
        math(gx(VMAX) + 2, gy(e) - 11, `n = ${j + 1}`, "var(--muted)", "end", 13);
      }

      // markøren ved V₀
      s += line(gx(V0), gr.bot, gx(V0), gr.top - 4, "stroke:var(--fg);stroke-width:1;stroke-dasharray:2 3;opacity:0.7");
      const k = (V0 / VMAX) * (NV - 1);
      const k0 = Math.min(NV - 2, Math.floor(k));
      const f = k - k0;
      const eEx = curves.E[n - 1][k0] * (1 - f) + curves.E[n - 1][k0 + 1] * f;
      const dot = (e, color) => {
        if (gy(e) < clipTop) return;
        s += `<circle cx="${P(gx(V0))}" cy="${P(gy(e))}" r="4.2" style="fill:${color};stroke:var(--canvas-bg);stroke-width:1.5"/>`;
      };
      dot(E0 + P1 * V0 + S2 * V0 * V0, "var(--orange)");
      dot(E0 + P1 * V0, "var(--cyan)");
      dot(eEx, "var(--accent)");
    }

    const aria =
      `Nivå ${n}. Barrieren har høyden ${num(V0, 1).replace("{,}", ",")} E1 og dekker x fra ${num(a, 2).replace("{,}", ",")}L til ` +
      `${num(a + 0.5, 2).replace("{,}", ",")}L. Sannsynligheten for å være under barrieren er ${num(curves.P1[n - 1]).replace("{,}", ",")}.`;
    stage.setAttribute("aria-label", aria + " Piltastene flytter barrieren.");
    const svg =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(H)}" aria-hidden="true" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
    stage.innerHTML = svg;
  }

  onResize(render);
  render();
}
