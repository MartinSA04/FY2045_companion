/**
 * Spinoren og spinnretningen, for FY2045, modulen «Spinn».
 *
 * Venstre: de to komponentene a₊ = cos(θ/2) e^{iγ} og a₋ = sin(θ/2) e^{i(γ+φ)}
 * som visere i det komplekse planet. Lengdene gir sannsynlighetene, og
 * vinkelen fra a₊ til a₋ er den relative fasen φ.
 * Høyre: spinnretningen ⟨S⟩/(ħ/2) = (sin θ cos φ, sin θ sin φ, cos θ) som en
 * pil i en enhetskule, med skyggen i xy-planet og vinkelen φ fra x-aksen.
 *
 * Feltet B₀ẑ: Ĥ = ω_L S_z, så a₊ får fasen −ω_L t/2 og a₋ fasen +ω_L t/2.
 * Den relative fasen vokser med ω_L t, og pilen går rundt z-aksen mot klokka
 * sett ovenfra, med fast vinkel θ. Uten felt er Ĥ = 0 for spinnet, og
 * tilstanden står stille.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const OMEGA = (2 * Math.PI) / 6; // ω_L i simuleringen: én omdreining på 6 s
const D2R = Math.PI / 180;
// Kameraet: asimut 30° og høyde 18°.
const AZ = 30 * D2R;
const EL = 18 * D2R;
function proj([x, y, z]) {
  const X = -x * Math.sin(AZ) + y * Math.cos(AZ);
  const Y = z * Math.cos(EL) - (x * Math.cos(AZ) + y * Math.sin(AZ)) * Math.sin(EL);
  const depth = (x * Math.cos(AZ) + y * Math.sin(AZ)) * Math.cos(EL) + z * Math.sin(EL);
  return [X, Y, depth];
}
const wrap = (a) => ((a % 360) + 360) % 360;

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { theta: 90, phi: 0, gamma: 0, field: false };

  function slider(name, min, max, step, value, aria, onInput) {
    const label = document.createElement("label");
    const out = document.createElement("output");
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.setAttribute("aria-label", aria);
    const nameEl = document.createElement("span");
    nameEl.innerHTML = tex(name);
    label.append(nameEl, " ", out, input);
    input.addEventListener("input", () => onInput(Number(input.value)), { signal });
    return { label, out, input };
  }
  const th = slider("\\theta", 0, 180, 5, state.theta, "Vinkelen theta mellom spinnretningen og z-aksen", (v) => {
    state.theta = v;
    sync();
    render();
  });
  const ph = slider("\\varphi", 0, 355, 5, state.phi, "Den relative fasen phi mellom a pluss og a minus", (v) => {
    state.phi = v;
    sync();
    render();
  });
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sim-btn";
  btn.addEventListener("click", () => {
    state.field = !state.field;
    if (state.field) loop();
    sync();
    render();
  }, { signal });
  const row1 = document.createElement("div");
  row1.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center";
  row1.append(btn, th.label, ph.label);
  controls.append(row1);
  function sync() {
    th.out.textContent = `${state.theta}°`;
    ph.out.textContent = `${Math.round(wrap(state.phi))}°`;
    ph.input.value = String(Math.round(wrap(state.phi) / 5) * 5 % 360);
    btn.textContent = state.field ? "Slå av feltet" : "Slå på feltet";
    btn.setAttribute("aria-pressed", String(state.field));
  }
  sync();

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle", size = 15) => mathLabels.add(x, y, t, { color, anchor, size, halo: true });
    // En overskrift med ord i SVG og symboler i KaTeX etter hverandre. IBM Plex Mono går 0,6 em per tegn.
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const seq = (x, y, parts, color) => {
      let xx = x;
      for (const p of parts) {
        if (p.m) {
          math(xx, y, p.m, color, "start", 14);
          xx += mathLabels.width(p.m, 14);
        } else {
          s += text(xx, y, p.t.replace(/ /g, "\u00a0"), color, "start");
          xx += p.t.length * 0.6 * 0.84 * rem;
        }
      }
    };
    const side = w >= 470;
    const t = state.theta * D2R;
    const f = wrap(state.phi) * D2R;
    const g = state.gamma;
    const ap = [Math.cos(t / 2) * Math.cos(g), Math.cos(t / 2) * Math.sin(g)];
    const am = [Math.sin(t / 2) * Math.cos(g + f), Math.sin(t / 2) * Math.sin(g + f)];
    const n = [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)];

    let s = "";
    const text = (x, y, txt, color, anchor = "middle", extra = "") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);fill:${color};${HALO};${extra}">${txt}</text>`;
    const line = (x1, y1, x2, y2, style) => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;
    const arrowHead = (x1, y1, x2, y2, color, size = 9) => {
      const L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 1) return "";
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      return `<path d="M${P(x2)} ${P(y2)}L${P(x2 - ux * size - uy * size * 0.45)} ${P(y2 - uy * size + ux * size * 0.45)}L${P(x2 - ux * size + uy * size * 0.45)} ${P(y2 - uy * size - ux * size * 0.45)}Z" style="fill:${color}"/>`;
    };
    const arrow = (x1, y1, x2, y2, color, width = 3) => {
      const L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 2) return "";
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const back = Math.min(7, L * 0.6);
      return line(x1, y1, x2 - ux * back, y2 - uy * back, `stroke:${color};stroke-width:${width};stroke-linecap:round`) + arrowHead(x1, y1, x2, y2, color, Math.min(10, L * 0.7));
    };
    const PHI = "var(--yellow)";

    // ---- Panelene ----
    let dial;
    let ball;
    if (side) {
      const lw = Math.min(w * 0.42, 260);
      dial = { cx: lw / 2 + 4, cy: h / 2 + 10, R: Math.min(lw / 2 - 30, h / 2 - 40) };
      const rx0 = lw + 10;
      ball = { cx: rx0 + (w - rx0) / 2, cy: h / 2 + 12, R: Math.min((w - rx0) / 2 - 40, h / 2 - 46) };
      seq(8, 12, [{ m: "a_+" }, { t: " og " }, { m: "a_-" }, { t: " i det komplekse planet" }], "var(--muted)");
      s += text(rx0 + 4, 12, "Spinnretningen", "var(--muted)", "start");
    } else {
      const top = Math.round(h * 0.4);
      dial = { cx: w / 2, cy: top / 2 + 8, R: Math.min(top / 2 - 22, w / 2 - 40) };
      ball = { cx: w / 2, cy: top + (h - top) / 2 + 8, R: Math.min((h - top) / 2 - 30, w / 2 - 50) };
      seq(8, 12, [{ m: "a_+" }, { t: " og " }, { m: "a_-" }, { t: " i det komplekse planet" }], "var(--muted)");
      s += text(8, top + 6, "Spinnretningen", "var(--muted)", "start");
    }

    // ---- Det komplekse planet ----
    {
      const { cx, cy, R } = dial;
      s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(R)}" style="fill:none;stroke:var(--border-strong);stroke-width:1"/>`;
      s += line(cx - R - 8, cy, cx + R + 8, cy, "stroke:var(--border-strong);stroke-width:1");
      s += line(cx, cy - R - 8, cx, cy + R + 8, "stroke:var(--border-strong);stroke-width:1");
      const tipP = [cx + R * ap[0], cy - R * ap[1]];
      const tipM = [cx + R * am[0], cy - R * am[1]];
      // Vinkelen φ fra a₊ til a₋.
      const lenP = Math.hypot(ap[0], ap[1]);
      const lenM = Math.hypot(am[0], am[1]);
      if (lenP > 0.08 && lenM > 0.08 && wrap(state.phi) > 2) {
        const r = R * Math.min(0.32, lenP * 0.6, lenM * 0.6);
        const a0 = g;
        const a1 = g + f;
        const big = f > Math.PI ? 1 : 0;
        s += `<path d="M${P(cx + r * Math.cos(a0))} ${P(cy - r * Math.sin(a0))}A${P(r)} ${P(r)} 0 ${big} 0 ${P(cx + r * Math.cos(a1))} ${P(cy - r * Math.sin(a1))}" style="fill:none;stroke:${PHI};stroke-width:2"/>`;
        const am2 = g + f / 2;
        math(cx + (r + 11) * Math.cos(am2), cy - (r + 11) * Math.sin(am2), "\\varphi", PHI);
      }
      s += arrow(cx, cy, tipP[0], tipP[1], "var(--accent)", 5);
      s += arrow(cx, cy, tipM[0], tipM[1], "var(--cyan)", 2.6);
      // Etiketten står ved spissen, til siden: a₊ på siden med klokka, a₋ på siden mot klokka.
      const labAt = (len, ang, side, txt, color) => {
        if (len < 0.08) return;
        const r = R * len - 6;
        const x = cx + r * Math.cos(ang) + side * 13 * Math.cos(ang + Math.PI / 2);
        const y = cy - r * Math.sin(ang) - side * 13 * Math.sin(ang + Math.PI / 2);
        math(x, y, txt, color);
      };
      const side = wrap(state.phi) > 180 ? -1 : 1;
      labAt(lenP, g, -side, "a_+", "var(--accent)");
      labAt(lenM, g + f, side, "a_-", "var(--cyan)");
    }

    // ---- Kula ----
    {
      const { cx, cy, R } = ball;
      const S = (p) => {
        const [X, Y, d] = proj(p);
        return [cx + R * X, cy - R * Y, d];
      };
      // Bakre halvdel av ekvator stiplet, fremre heltrukket.
      let back = "";
      let front = "";
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * 2 * Math.PI;
        const b = ((i + 1) / 72) * 2 * Math.PI;
        const [x1, y1, d1] = S([Math.cos(a), Math.sin(a), 0]);
        const [x2, y2] = S([Math.cos(b), Math.sin(b), 0]);
        const seg = `M${P(x1)} ${P(y1)}L${P(x2)} ${P(y2)}`;
        if (d1 < 0) back += seg;
        else front += seg;
      }
      s += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(R)}" style="fill:var(--bg);fill-opacity:0.45;stroke:var(--muted);stroke-width:1.2"/>`;
      s += `<path d="${back}" style="fill:none;stroke:var(--muted);stroke-width:1;stroke-dasharray:3 4"/>`;
      s += `<path d="${front}" style="fill:none;stroke:var(--muted);stroke-width:1"/>`;
      // Aksene.
      const axis = (p, lab) => {
        const [x0, y0] = S([0, 0, 0]);
        const [x1, y1] = S(p.map((v) => v * 1.0));
        const [x2, y2] = S(p.map((v) => v * 1.22));
        s += line(x0, y0, x1, y1, "stroke:var(--border-strong);stroke-width:1");
        s += line(x1, y1, x2, y2, "stroke:var(--muted);stroke-width:1.2");
        s += arrowHead(x1, y1, x2, y2, "var(--muted)", 7);
        const [x3, y3] = S(p.map((v) => v * 1.38));
        math(x3, y3, lab, "var(--muted)");
      };
      axis([1, 0, 0], "x");
      axis([0, 1, 0], "y");
      if (!state.field) axis([0, 0, 1], "z");
      // Feltet langs z.
      if (state.field) {
        const [x0, y0] = S([0, 0, 0]);
        const [x2, y2] = S([0, 0, 1.36]);
        s += line(x0, y0, x2, y2, "stroke:var(--fg);stroke-width:2");
        s += arrowHead(x0, y0, x2, y2, "var(--fg)", 9);
        math(x2 + 10, y2 + 4, "B_0", "var(--fg)", "start");
        // Breddesirkelen pilspissen går på.
        let lat = "";
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * 2 * Math.PI;
          const [x, y] = S([Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)]);
          lat += `${i ? "L" : "M"}${P(x)} ${P(y)}`;
        }
        s += `<path d="${lat}" style="fill:none;stroke:var(--accent);stroke-width:1;stroke-dasharray:4 4;opacity:0.7"/>`;
      }
      // Skyggen i xy-planet og vinkelen φ fra x-aksen.
      const foot = [n[0], n[1], 0];
      const [fx, fy] = S(foot);
      const [ox, oy] = S([0, 0, 0]);
      const [tx, ty] = S(n);
      if (Math.sin(t) > 0.05) {
        s += line(ox, oy, fx, fy, `stroke:${PHI};stroke-width:1.6;opacity:0.9`);
        s += line(fx, fy, tx, ty, "stroke:var(--muted);stroke-width:1;stroke-dasharray:3 3");
        if (wrap(state.phi) > 2) {
          const r = Math.min(0.42, Math.sin(t) * 0.8);
          let arc = "";
          const N = Math.max(2, Math.round(wrap(state.phi) / 6));
          for (let i = 0; i <= N; i++) {
            const a = (i / N) * f;
            const [x, y] = S([r * Math.cos(a), r * Math.sin(a), 0]);
            arc += `${i ? "L" : "M"}${P(x)} ${P(y)}`;
          }
          s += `<path d="${arc}" style="fill:none;stroke:${PHI};stroke-width:2"/>`;
          const [lx, ly] = S([(r + 0.16) * Math.cos(f / 2), (r + 0.16) * Math.sin(f / 2), 0]);
          math(lx, ly, "\\varphi", PHI);
        }
      }
      // Vinkelen θ fra z-aksen.
      if (t > 0.05 && Math.sin(t) > 0.02) {
        let arc = "";
        const r = 0.3;
        for (let i = 0; i <= 16; i++) {
          const a = (i / 16) * t;
          const [x, y] = S([r * Math.sin(a) * Math.cos(f), r * Math.sin(a) * Math.sin(f), r * Math.cos(a)]);
          arc += `${i ? "L" : "M"}${P(x)} ${P(y)}`;
        }
        s += `<path d="${arc}" style="fill:none;stroke:var(--muted);stroke-width:1.4"/>`;
        const [lx, ly] = S([0.48 * Math.sin(t / 2) * Math.cos(f), 0.48 * Math.sin(t / 2) * Math.sin(f), 0.48 * Math.cos(t / 2)]);
        math(lx, ly, "\\theta", "var(--muted)");
      }
      // Pilen.
      s += arrow(ox, oy, tx, ty, "var(--accent)", 3.6);
    }

    const aria = `Spinnretningen danner vinkelen ${state.theta} grader med z-aksen, og den relative fasen er ${Math.round(wrap(state.phi))} grader.${state.field ? " Feltet er slått på, og spinnretningen går rundt z-aksen." : ""}`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  let raf = 0;
  let last = null;
  function loop() {
    cancelAnimationFrame(raf);
    last = null;
    const tick = (now) => {
      if (signal.aborted || !state.field) return;
      if (last !== null) {
        const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
        state.phi = wrap(state.phi + (OMEGA * dt) / D2R);
        state.gamma -= (OMEGA * dt) / 2;
      }
      last = now;
      sync();
      render();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  signal.addEventListener("abort", () => cancelAnimationFrame(raf));

  onResize(render);
  render();
}
