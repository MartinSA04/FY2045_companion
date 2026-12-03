/**
 * Spinn i et skrått felt, for FY2045, modulen «Tidsuavhengig perturbasjonsteori».
 *
 * Et spinn ½ med Ĥ = −(2/ħ)(εS_z + κS_x). Ĥ₀ = −(2ε/ħ)S_z har nivåene −ε (spinn opp langs z) og +ε (spinn ned),
 * og perturbasjonen V̂ = −(2κ/ħ)S_x kopler dem med ⟨↓|V̂|↑⟩ = −κ. Eksakt er Ĥ = −(2ξ/ħ)S·n̂ med
 * ξ = √(ε² + κ²) og n̂ = (κ, 0, ε)/ξ, så nivåene er ∓ξ, og grunntilstanden har spinnet langs n̂.
 * Perturbasjonsteori: første orden gir 0, andre orden ∓(|ε| + κ²/2|ε|). Tilstanden til første orden for
 * grunntilstanden er |↑⟩ + (κ/2ε)|↓⟩ når ε > 0 og |↓⟩ + (κ/2|ε|)|↑⟩ når ε < 0.
 *
 * Venstre (eller øverst): xz-planet med feltet som to piler fra origo, ε langs z og κ langs x, og
 *   spinnretningen i grunntilstanden: eksakt (aksentfarge) og til første orden (stiplet), med vinkelen θ fra z.
 * Høyre (eller nederst): energien mot ε fra −1 til 1 med κ fast: eksakt ±ξ, første orden ±ε, andre orden
 *   ±(ε + κ²/2ε), den loddrette streken ved ε og avstanden 2κ ved ε = 0.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const WIDE_MIN = 600;
const PHONE_H = 620;
const EMAX = 1.3; // energiaksen går fra −EMAX til EMAX
const num = (x, d = 2) => x.toFixed(d).replace("-", "−").replace(".", "{,}");
const plain = (x, d = 2) => x.toFixed(d).replace("-", "−").replace(".", ",");

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { eps: 0.8, kap: 0.2 };

  function slider(texName, min, max, step, value, aria, onInput) {
    const label = document.createElement("label");
    const name = document.createElement("span");
    name.innerHTML = texName;
    const out = document.createElement("output");
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.setAttribute("aria-label", aria);
    label.append(name, " ", out, input);
    input.addEventListener("input", () => onInput(Number(input.value)), { signal });
    return { label, out, input };
  }
  const sE = slider(`Feltet langs ${tex("z")}, ${tex("\\varepsilon")}`, -1, 1, 0.02, state.eps, "Feltet langs z, epsilon", (v) => {
    state.eps = v;
    sync();
    render();
  });
  const sK = slider(`Feltet langs ${tex("x")}, ${tex("\\kappa")}`, 0, 0.5, 0.02, state.kap, "Feltet langs x, kappa", (v) => {
    state.kap = v;
    sync();
    render();
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center;width:100%";
  row.append(sE.label, sK.label);
  controls.append(row);
  function sync() {
    sE.out.textContent = plain(state.eps);
    sK.out.textContent = plain(state.kap);
  }
  sync();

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
    const head = (x1, y1, x2, y2, color, size = 10) => {
      const L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 1) return "";
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      return `<path d="M${P(x2)} ${P(y2)}L${P(x2 - ux * size - uy * size * 0.45)} ${P(y2 - uy * size + ux * size * 0.45)}L${P(x2 - ux * size + uy * size * 0.45)} ${P(y2 - uy * size - ux * size * 0.45)}Z" style="fill:${color}"/>`;
    };
    const arrow = (x1, y1, x2, y2, color, width = 3, dash = "") => {
      const L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 3) return "";
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const size = Math.min(11, L * 0.6);
      return (
        line(x1, y1, x2 - ux * size * 0.8, y2 - uy * size * 0.8, `stroke:${color};stroke-width:${width};stroke-linecap:round${dash ? `;stroke-dasharray:${dash}` : ""}`) +
        head(x1, y1, x2, y2, color, size)
      );
    };

    const { eps, kap } = state;
    const xi = Math.hypot(eps, kap);

    // ── paneler ──
    let L;
    let G;
    if (wide) {
      const lw = Math.round(w * 0.42);
      L = { cx: lw / 2 + 4, cy: H / 2 + 8, R: Math.min(lw / 2 - 46, H / 2 - 52), x0: 0 };
      G = { x0: lw + 52, x1: w - 16, top: 40, bot: H - 40 };
    } else {
      const top = 270;
      L = { cx: w / 2, cy: top / 2 + 10, R: Math.min(top / 2 - 46, w / 2 - 60), x0: 0 };
      G = { x0: 52, x1: w - 16, top: top + 62, bot: H - 40 };
    }

    // ── xz-planet ──
    {
      const { cx, cy, R } = L;
      s += text(8, 14, "Feltet og spinnet", "var(--muted)");
      s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(R)}" style="fill:none;stroke:var(--border-strong);stroke-width:1.2"/>`;
      s += line(cx - R - 14, cy, cx + R + 14, cy, "stroke:var(--border-strong);stroke-width:1");
      s += line(cx, cy + R + 14, cx, cy - R - 14, "stroke:var(--border-strong);stroke-width:1");
      s += head(cx, cy, cx + R + 22, cy, "var(--muted)", 7) + line(cx + R + 14, cy, cx + R + 22, cy, "stroke:var(--muted);stroke-width:1.2");
      s += head(cx, cy, cx, cy - R - 22, "var(--muted)", 7) + line(cx, cy - R - 14, cx, cy - R - 22, "stroke:var(--muted);stroke-width:1.2");
      math(cx + R + 30, cy, "x", "var(--muted)", "start");
      math(cx, cy - R - 32, "z", "var(--muted)");

      // feltet: ε langs z og κ langs x, tegnet med lengde ∝ verdien
      const fs = R * 0.85;
      const ez = [cx, cy - eps * fs];
      const kx = [cx + kap * fs, cy];
      s += arrow(cx, cy, ez[0], ez[1], "var(--fg)", 2.6);
      s += arrow(cx, cy, kx[0], kx[1], "var(--fg)", 2.6);
      // stiplede linjer som fullfører rektangelet til summen
      if (Math.abs(eps) > 0.02 && kap > 0.02) {
        s += line(ez[0], ez[1], kx[0], ez[1], "stroke:var(--fg);stroke-width:1;stroke-dasharray:3 3;opacity:0.6");
        s += line(kx[0], kx[1], kx[0], ez[1], "stroke:var(--fg);stroke-width:1;stroke-dasharray:3 3;opacity:0.6");
      }
      if (Math.abs(eps) > 0.06) math(cx - 12, (cy + ez[1]) / 2, "\\varepsilon", "var(--fg)", "end");
      if (kap > 0.06) math((cx + kx[0]) / 2, cy + (eps >= 0 ? 16 : -16), "\\kappa", "var(--fg)");

      // spinnet i grunntilstanden, eksakt og til første orden
      const th = Math.atan2(kap, eps); // fra +z mot +x
      const tip = (t, r) => [cx + r * Math.sin(t), cy - r * Math.cos(t)];
      let thPT = null;
      if (Math.abs(eps) > 0.004) {
        const c = kap / (2 * Math.abs(eps));
        thPT = eps > 0 ? 2 * Math.atan(c) : Math.PI - 2 * Math.atan(c);
      }
      if (thPT !== null && Math.abs(thPT - th) > 0.03) {
        const [px, py] = tip(thPT, R);
        s += arrow(cx, cy, px, py, "var(--cyan)", 2.4, "6 4");
      }
      const field = xi > 0.005;
      if (field) {
        const [sx, sy] = tip(th, R);
        s += arrow(cx, cy, sx, sy, "var(--accent)", 4);
      } else {
        s += text(cx, cy - R * 0.55, "uten felt har alle", "var(--muted)", "middle", "var(--text-xs)");
        s += text(cx, cy - R * 0.55 + 16, "retninger samme energi", "var(--muted)", "middle", "var(--text-xs)");
      }
      // vinkelen θ fra z-aksen; for små θ står etiketten utenfor spinnpilen (r1-sim 6)
      if (field && th > 0.04) {
        const r = R * 0.42;
        const pts = [];
        for (let i = 0; i <= 24; i++) pts.push(tip((i / 24) * th, r));
        s += poly(pts, "fill:none;stroke:var(--accent);stroke-width:1.6");
        const [lx, ly] = th < 0.6 ? tip(th + 0.22, r + 4) : tip(th / 2, r + 14);
        math(lx, ly, "\\theta", "var(--accent)");
      }
      // forklaring
      const lyy = wide ? H - 20 : 270 - 28;
      s += line(8, lyy, 30, lyy, "stroke:var(--accent);stroke-width:4;stroke-linecap:round");
      s += text(36, lyy, "spinnet, eksakt", "var(--accent)", "start", "var(--text-xs)");
      s += line(170, lyy, 192, lyy, "stroke:var(--cyan);stroke-width:2.4;stroke-dasharray:6 4");
      s += text(198, lyy, "1. orden", "var(--cyan)", "start", "var(--text-xs)");
    }

    // ── grafen E mot ε ──
    {
      const gx = (e) => G.x0 + ((e + 1) / 2) * (G.x1 - G.x0);
      const gy = (E) => (G.top + G.bot) / 2 - (E / EMAX) * ((G.bot - G.top) / 2);
      s += `<defs><clipPath id="sf-clip"><rect x="${P(G.x0)}" y="${P(G.top)}" width="${P(G.x1 - G.x0)}" height="${P(G.bot - G.top)}"/></clipPath></defs>`;
      // akser
      const y0 = gy(0);
      s += line(G.x0, y0, G.x1, y0, "stroke:var(--border-strong);stroke-width:1");
      s += line(gx(0), G.bot, gx(0), G.top - 8, "stroke:var(--border-strong);stroke-width:1");
      s += head(gx(0), G.bot, gx(0), G.top - 12, "var(--border-strong)", 7);
      math(gx(0) + 10, G.top - 10, "E", "var(--muted)", "start");
      for (const e of [-1, -0.5, 0.5, 1]) {
        s += line(gx(e), y0 - 4, gx(e), y0 + 4, "stroke:var(--border-strong);stroke-width:1");
        s += text(gx(e), y0 + 15, plain(e, e % 1 ? 1 : 0), "var(--muted)", "middle", "var(--text-xs)");
      }
      math(G.x1, y0 - 14, "\\varepsilon", "var(--muted)", "end");
      for (const E of [-1, 1]) {
        s += line(gx(0) - 4, gy(E), gx(0) + 4, gy(E), "stroke:var(--border-strong);stroke-width:1");
        s += text(gx(0) + 8, gy(E), plain(E, 0), "var(--muted)", "start", "var(--text-xs)");
      }

      let g = "";
      // første orden: ±ε (rette linjer)
      g += poly([[gx(-1), gy(1)], [gx(1), gy(-1)]], "fill:none;stroke:var(--cyan);stroke-width:1.8;stroke-dasharray:6 4");
      g += poly([[gx(-1), gy(-1)], [gx(1), gy(1)]], "fill:none;stroke:var(--cyan);stroke-width:1.8;stroke-dasharray:6 4");
      // andre orden: −ε − κ²/2ε for |↑⟩ og ε + κ²/2ε for |↓⟩, på hver side av ε = 0
      const second = (sign) => {
        let d = "";
        for (const side of [-1, 1]) {
          const pts = [];
          for (let i = 0; i <= 120; i++) {
            const e = side * (0.003 + (i / 120) * 0.997);
            const E = sign * (e + (kap * kap) / (2 * e));
            if (Math.abs(E) < EMAX * 1.6) pts.push([gx(e), gy(E)]);
          }
          if (pts.length > 1) d += poly(pts, "fill:none;stroke:var(--orange);stroke-width:2.4;stroke-dasharray:1.5 4;stroke-linecap:round");
        }
        return d;
      };
      if (kap > 0) g += second(-1) + second(1);
      // eksakt: ±√(ε² + κ²)
      for (const sign of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 160; i++) {
          const e = -1 + (2 * i) / 160;
          pts.push([gx(e), gy(sign * Math.hypot(e, kap))]);
        }
        g += poly(pts, "fill:none;stroke:var(--accent);stroke-width:2.8;stroke-linejoin:round");
      }
      s += `<g clip-path="url(#sf-clip)">${g}</g>`;

      // avstanden 2κ ved ε = 0
      if (kap > 0.05) {
        const xg = gx(0) - 16;
        s += line(xg, gy(kap) + 1, xg, gy(-kap) - 1, "stroke:var(--fg);stroke-width:1.2");
        s += head(xg, gy(0), xg, gy(kap), "var(--fg)", 6) + head(xg, gy(0), xg, gy(-kap), "var(--fg)", 6);
        math(xg - 6, gy(0) - 0, "2\\kappa", "var(--fg)", "end", 14);
      }
      // markøren ved ε
      s += line(gx(eps), G.bot, gx(eps), G.top, "stroke:var(--fg);stroke-width:1;stroke-dasharray:2 3;opacity:0.7");
      const dot = (E, color) => {
        if (Math.abs(E) > EMAX) return;
        s += `<circle cx="${P(gx(eps))}" cy="${P(gy(E))}" r="4.2" style="fill:${color};stroke:var(--canvas-bg);stroke-width:1.5"/>`;
      };
      if (Math.abs(eps) > 0.004 && kap > 0) {
        const e2 = Math.abs(eps) + (kap * kap) / (2 * Math.abs(eps));
        dot(-e2, "var(--orange)");
        dot(e2, "var(--orange)");
      }
      dot(-Math.abs(eps), "var(--cyan)");
      dot(Math.abs(eps), "var(--cyan)");
      dot(-xi, "var(--accent)");
      dot(xi, "var(--accent)");

      // forklaring
      let lx = G.x0 + 4;
      let ly = G.top - (wide ? 24 : 42);
      let col = 0;
      const key = (style, label, color) => {
        if (!wide && col === 2) {
          ly += 18;
          lx = G.x0 + 4;
        }
        s += line(lx, ly, lx + 22, ly, style);
        s += text(lx + 28, ly, label, color, "start", "var(--text-xs)");
        lx += 28 + label.length * 7.4 + 16;
        col++;
      };
      key("stroke:var(--accent);stroke-width:2.8", "eksakt", "var(--accent)");
      key("stroke:var(--cyan);stroke-width:1.8;stroke-dasharray:6 4", "1. orden", "var(--cyan)");
      key("stroke:var(--orange);stroke-width:2.4;stroke-dasharray:1.5 4;stroke-linecap:round", "2. orden", "var(--orange)");
    }

    const deg = Math.round((Math.atan2(kap, eps) * 180) / Math.PI);
    stage.setAttribute(
      "aria-label",
      `Feltet langs z er ${num(eps).replace("{,}", ",")} og langs x ${num(kap).replace("{,}", ",")}. ` +
        `Nivåene er minus og pluss ${num(xi).replace("{,}", ",")}, og spinnet i grunntilstanden danner ${deg} grader med z-aksen.`,
    );
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(H)}" aria-hidden="true" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  onResize(render);
  render();
}
