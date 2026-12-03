/**
 * Tilstanden som en pil, for FY2045, modulen «Diracnotasjon og representasjoner».
 *
 * Et elektron i en boks. De to laveste nivåene |1⟩ og |2⟩ spenner ut et plan, og
 * en tilstand med reelle komponenter i det planet er en pil med lengde 1:
 *   |Ψ⟩ = cos θ |1⟩ + sin θ |2⟩.
 * Leseren drar spissen av pila rundt sirkelen (eller bruker piltastene når
 * tegningen har fokus). Pila smetter inn på hver 45°, så aksene treffes eksakt.
 *
 * Basisen leseren velger, tegnes som to akser (grønn og fiolett), med stiplede
 * normaler fra spissen og komponentene som tykke stykker langs aksene, merket med
 * verdien. «|1⟩ og |2⟩» er energibasisen; «|+⟩ og |−⟩» er
 *   |±⟩ = (|1⟩ ± |2⟩)/√2,
 * aksene på skrå. Ved siden av planet (under på smale skjermer) står boksen med
 * bølgefunksjonen Ψ(x) (tykk, aksentfarge) og de to vektede
 * basisfunksjonene i aksefargene (tynne, stiplet), som legges sammen til Ψ(x).
 * ψ_n = √(2/L) sin(nπx/L); ψ± = (ψ₁ ± ψ₂)/√2. Kurvene er positive over gulvlinja.
 *
 * «Vis Ĥ|Ψ⟩» tegner Ĥ|Ψ⟩ = E₁c₁|1⟩ + E₂c₂|2⟩ med E₂ = 4E₁ som en oransje pil,
 * skalert med 1/E₂ (E₂ når sirkelen).
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const R2 = Math.SQRT1_2;

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { th: Math.PI / 4, basis: "e", showH: false };

  // ── kontroller ──────────────────────────────────────────────────────────────
  function makeBtn(text, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = text;
    b.addEventListener("click", onClick, { signal });
    return b;
  }
  const eBtn = makeBtn(`${tex("|1\\rangle")} og ${tex("|2\\rangle")}`, () => {
    state.basis = "e";
    sync();
    render();
  });
  const pBtn = makeBtn(`${tex("|{+}\\rangle")} og ${tex("|{-}\\rangle")}`, () => {
    state.basis = "pm";
    sync();
    render();
  });
  const hBtn = makeBtn(`Vis ${tex("\\hat H|\\Psi\\rangle")}`, () => {
    state.showH = !state.showH;
    sync();
    render();
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
  row.append(eBtn, pBtn, hBtn);
  controls.append(row);
  function sync() {
    eBtn.setAttribute("aria-pressed", String(state.basis === "e"));
    pBtn.setAttribute("aria-pressed", String(state.basis === "pm"));
    hBtn.setAttribute("aria-pressed", String(state.showH));
  }
  sync();

  // ── fysikken ────────────────────────────────────────────────────────────────
  const psiN = (n, x) => Math.SQRT2 * Math.sin(n * Math.PI * x); // L = 1
  const fmt = (v) => {
    if (Math.abs(v) < 0.005) return "0";
    if (Math.abs(Math.abs(v) - 1) < 0.005) return v > 0 ? "1" : "−1";
    return (v < 0 ? "−" : "") + Math.abs(v).toFixed(2).replace(".", ",");
  };
  /** Basisen som to enhetsvektorer i (|1⟩, |2⟩)-planet, med navn og bølgefunksjoner. */
  function basisVectors() {
    if (state.basis === "e") {
      return [
        { v: [1, 0], name: "|1⟩", tn: "|1\\rangle", fn: (x) => psiN(1, x), cname: "c_1\\psi_1", color: "var(--green)" },
        { v: [0, 1], name: "|2⟩", tn: "|2\\rangle", fn: (x) => psiN(2, x), cname: "c_2\\psi_2", color: "var(--violet)" },
      ];
    }
    return [
      { v: [R2, R2], name: "|+⟩", tn: "|{+}\\rangle", fn: (x) => R2 * (psiN(1, x) + psiN(2, x)), cname: "c_+\\psi_+", color: "var(--green)" },
      { v: [R2, -R2], name: "|−⟩", tn: "|{-}\\rangle", fn: (x) => R2 * (psiN(1, x) - psiN(2, x)), cname: "c_-\\psi_-", color: "var(--violet)" },
    ];
  }

  let geo = null;

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle", size = 14) => mathLabels.add(x, y, t, { color, anchor, size, halo: true });
    const fmtTex = (v) => fmt(v).replace("−", "-").replace(",", "{,}");
    const wide = w >= 560;
    // Planet: kvadrat til venstre (bredt) eller øverst (smalt).
    let pw, ph, bx0, by0, bw, bh;
    if (wide) {
      pw = Math.min(h, w * 0.48);
      ph = h;
      bx0 = pw + 24;
      by0 = 14;
      bw = w - bx0 - 14;
      bh = h - 28;
    } else {
      pw = w;
      ph = Math.round(h * 0.58);
      bx0 = 14;
      by0 = ph + 6;
      bw = w - 28;
      bh = h - ph - 12;
    }
    const ox = pw / 2;
    const oy = ph / 2;
    const R = Math.max(30, Math.min(pw, ph) / 2 - 40);
    geo = { ox, oy, R };
    const toPx = (v) => [ox + v[0] * R, oy - v[1] * R];
    const c = [Math.cos(state.th), Math.sin(state.th)];
    const B = basisVectors();
    const comps = B.map((b) => b.v[0] * c[0] + b.v[1] * c[1]);
    let s = "";

    const text = (x, y, t, color, anchor = "middle", extra = "") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);fill:${color};${HALO};${extra}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) =>
      `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const arrow = (v, color, width) => {
      const [x2, y2] = toPx(v);
      const L = Math.hypot(x2 - ox, y2 - oy);
      if (L < 10) return "";
      const ux = (x2 - ox) / L;
      const uy = (y2 - oy) / L;
      const bx = x2 - ux * 12;
      const by = y2 - uy * 12;
      return (
        line(ox, oy, bx, by, `stroke:${color};stroke-width:${width};stroke-linecap:round`) +
        `<path d="M${P(x2)} ${P(y2)}L${P(bx - uy * 6)} ${P(by + ux * 6)}L${P(bx + uy * 6)} ${P(by - ux * 6)}Z" style="fill:${color}"/>`
      );
    };

    // ── planet ──
    s += `<circle cx="${P(ox)}" cy="${P(oy)}" r="${P(R)}" style="fill:none;stroke:var(--border-strong);stroke-width:1;stroke-dasharray:3 4"/>`;
    // Energiaksene, alltid svakt.
    const ext = R + 18;
    s += line(ox - ext, oy, ox + ext, oy, "stroke:var(--border-strong);stroke-width:1");
    s += line(ox, oy + ext, ox, oy - ext, "stroke:var(--border-strong);stroke-width:1");
    if (state.basis !== "e") {
      math(ox + ext + 4, oy, "|1\\rangle", "var(--muted)", "start");
      math(ox, oy - ext - 11, "|2\\rangle", "var(--muted)");
    }
    // Den valgte basisen: aksene i farge.
    B.forEach((b) => {
      const a = [ox - b.v[0] * ext, oy + b.v[1] * ext];
      const z = [ox + b.v[0] * ext, oy - b.v[1] * ext];
      s += line(a[0], a[1], z[0], z[1], `stroke:${b.color};stroke-width:1.4;stroke-opacity:0.7`);
      // Navnet ved den positive enden; skyves til siden når |Ψ⟩ peker samme vei.
      let nx = b.v[0] >= 0.99 ? z[0] + 6 : z[0] + b.v[0] * 12;
      let ny = b.v[1] >= 0.99 ? z[1] - 9 : z[1] - b.v[1] * 12;
      const cosA = b.v[0] * Math.cos(state.th) + b.v[1] * Math.sin(state.th);
      if (cosA > 0.9) {
        const n = [Math.sin(state.th), Math.cos(state.th)]; // med klokka, i skjermkoordinater
        nx = ox + b.v[0] * (ext + 4) + n[0] * 20;
        ny = oy - b.v[1] * (ext + 4) + n[1] * 20;
      }
      math(nx, ny, b.tn, b.color, b.v[0] >= 0.99 && cosA <= 0.9 ? "start" : "middle");
    });
    // Projeksjonene: stiplet normal fra spissen, komponenten som tykt stykke.
    const tip = toPx(c);
    B.forEach((b, i) => {
      const foot = toPx([b.v[0] * comps[i], b.v[1] * comps[i]]);
      s += line(tip[0], tip[1], foot[0], foot[1], `stroke:${b.color};stroke-width:1.2;stroke-dasharray:4 3`);
      if (Math.abs(comps[i]) > 0.004) s += line(ox, oy, foot[0], foot[1], `stroke:${b.color};stroke-width:6;stroke-linecap:round;stroke-opacity:0.85`);
      // Verdien: på motsatt side av aksen fra spissen.
      const perp = [-b.v[1], b.v[0]]; // normal i planet
      const dTip = c[0] * perp[0] + c[1] * perp[1];
      const nCcw = [-c[1], c[0]];
      let side = dTip >= 0 ? -1 : 1;
      if (Math.abs(dTip) < 0.05) side = perp[0] * nCcw[0] + perp[1] * nCcw[1] > 0 ? -1 : 1;
      // Merket midt på komponentstykket, på siden bort fra spissen.
      const mx = (ox + foot[0]) / 2;
      const my = (oy + foot[1]) / 2;
      const off = 17 + 12 * Math.abs(perp[0]); // breiere tall trenger mer plass ved siden av en loddrett akse
      const lx = mx + side * perp[0] * off;
      const ly = my - side * perp[1] * off;
      math(lx, ly, fmtTex(comps[i]), b.color);
    });
    // |Ψ⟩ med håndtak.
    s += arrow(c, "var(--accent)", 3.2);
    s += `<circle cx="${P(tip[0])}" cy="${P(tip[1])}" r="10" style="fill:none;stroke:var(--accent);stroke-width:2"/>`;
    // Ĥ|Ψ⟩ / E₂, oppå |Ψ⟩ så den synes også når de er parallelle.
    if (state.showH) {
      const hv = [c[0] / 4, c[1]];
      s += arrow(hv, "var(--orange)", 2.2);
      const [hx, hy] = toPx(hv);
      const Lh = Math.hypot(hx - ox, hy - oy);
      if (Lh > 14) {
        const u = [(hx - ox) / Lh, (hy - oy) / Lh];
        // Like forbi spissen, litt mot klokka (i skjermkoordinater).
        const n = [u[1], -u[0]];
        // Når Ĥ|Ψ⟩ og |Ψ⟩ er like lange og parallelle, står navnet med klokka, høyt oppe på pila.
        const near = Math.hypot(hx - tip[0], hy - tip[1]) < 40;
        const [lx, ly] = near
          ? [ox + u[0] * 0.8 * Lh - n[0] * 28, oy + u[1] * 0.8 * Lh - n[1] * 28]
          : [hx + u[0] * 14 + n[0] * 16, hy + u[1] * 14 + n[1] * 16];
        math(lx, ly, "\\hat H|\\Psi\\rangle", "var(--orange)");
      }
    }
    {
      const lx = ox + c[0] * (R + 8) - c[1] * 24;
      const ly = oy - c[1] * (R + 8) - c[0] * 24;
      math(lx, ly, "|\\Psi\\rangle", "var(--accent)");
    }
    s += `<circle data-handle="tip" cx="${P(tip[0])}" cy="${P(tip[1])}" r="22" style="fill:transparent;cursor:grab;touch-action:none"/>`;

    // ── boksen ──
    const pTop = by0 + 40; // plass til navnene
    const pBot = by0 + bh - 8;
    const yMid = (pTop + pBot) / 2;
    const amp = (pBot - pTop) / 3.6; // ψ fra −1,8 til 1,8 (i 1/√L)
    const xPx = (x) => bx0 + x * bw;
    const yPx = (v) => yMid - v * amp;
    s += line(xPx(0), by0 + 16, xPx(0), by0 + bh - 6, "stroke:var(--fg);stroke-width:2.4");
    s += line(xPx(1), by0 + 16, xPx(1), by0 + bh - 6, "stroke:var(--fg);stroke-width:2.4");
    s += line(xPx(0), yMid, xPx(1), yMid, "stroke:var(--border-strong);stroke-width:1.2");
    const curve = (f, style) => {
      let d = "";
      const n = 160;
      for (let i = 0; i <= n; i++) {
        const x = i / n;
        d += `${i ? "L" : "M"}${P(xPx(x))} ${P(yPx(f(x)))}`;
      }
      return `<path d="${d}" style="fill:none;${style}"/>`;
    };
    B.forEach((b, i) => {
      if (Math.abs(comps[i]) > 0.004) s += curve((x) => comps[i] * b.fn(x), `stroke:${b.color};stroke-width:1.8;stroke-dasharray:5 4`);
    });
    const psi = (x) => c[0] * psiN(1, x) + c[1] * psiN(2, x);
    s += curve(psi, "stroke:var(--accent);stroke-width:3");
    math(xPx(0) + 8, by0 + 8, "\\Psi(x)", "var(--accent)", "start");
    // Navnene på de vektede basisfunksjonene, under tittelen.
    let lx = xPx(0) + 8;
    B.forEach((b, i) => {
      if (Math.abs(comps[i]) <= 0.004) return;
      math(lx, by0 + 30, b.cname, b.color, "start");
      lx += mathLabels.width(b.cname, 14) + 18;
    });
    math(xPx(0), by0 + bh + 2, "0", "var(--muted)");
    math(xPx(1), by0 + bh + 2, "L", "var(--muted)");

    const aria = `Tilstanden er en pil med komponentene ${fmt(comps[0])} langs ${B[0].name} og ${fmt(comps[1])} langs ${B[1].name}.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  // ── dra spissen ─────────────────────────────────────────────────────────────
  let drag = null;
  function setFrom(clientX, clientY) {
    const r = stage.getBoundingClientRect();
    const dx = clientX - r.left - geo.ox;
    const dy = geo.oy - (clientY - r.top);
    if (Math.hypot(dx, dy) < 6) return;
    let th = Math.atan2(dy, dx);
    const q = Math.PI / 4;
    const snap = Math.round(th / q) * q;
    if (Math.abs(th - snap) < 0.07) th = snap;
    state.th = th;
    render();
  }
  stage.addEventListener("pointerdown", (e) => {
    if (e.target?.dataset?.handle !== "tip" || !geo) return;
    drag = { id: e.pointerId };
    stage.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    setFrom(e.clientX, e.clientY);
  }, { signal });
  const end = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  // Piltastene dreier pila 5° om gangen.
  stage.tabIndex = 0;
  stage.addEventListener("keydown", (e) => {
    const step = (5 * Math.PI) / 180;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") state.th += step;
    else if (e.key === "ArrowRight" || e.key === "ArrowDown") state.th -= step;
    else return;
    e.preventDefault();
    render();
  }, { signal });

  onResize(render);
  render();
}
