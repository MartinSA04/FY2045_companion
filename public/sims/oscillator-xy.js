/**
 * Todimensjonal oscillator med et xy-ledd, for FY2045, modulen «Tidsuavhengig perturbasjonsteori».
 *
 * Ĥ₀ = (p_x² + p_y²)/2m + ½mω²(x² + y²) har nivået 2ħω med de to tilstandene |10⟩ og |01⟩.
 * Perturbasjonen er V̂ = εmω²xy. En tilstand i nivået er |φ⟩ = cos φ |10⟩ + sin φ |01⟩, med
 *   ψ_φ(x, y) ∝ (x cos φ + y sin φ) e^{−(x² + y²)/2} (lengder i √(ħ/mω)): to lober langs retningen φ.
 * ⟨φ|V̂|φ⟩ = 2 cos φ sin φ ⟨10|V̂|01⟩ = ½ħωε sin 2φ, størst langs x = y (φ = 45°) og minst langs x = −y (φ = 135°)
 * når ε > 0.
 *
 * Venstre (eller øverst): brønnen sett ovenfra, med linjene der ½(x² + y²) + εxy er 0,5, 1,5, 2,5 og 3,5 ħω,
 *   tettheten |ψ_φ|² i aksentfargen og et håndtak på loben som dreier tilstanden.
 * Høyre (eller nederst): ⟨V̂⟩ mot φ fra 0° til 180°, med |10⟩, |01⟩, |+⟩ og |−⟩ merket, og de to
 *   ytterpunktene ±½ħωε som stiplede linjer.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const WIDE_MIN = 600;
const PHONE_H = 640;
const R = 3.1; // tegner x, y ∈ [−R, R]
const G = 120; // punkter per side i tetthetsbildet
const VMAX = 0.25; // ⟨V⟩-aksen i enheter av ħω
const D2R = Math.PI / 180;
const num = (x, d = 2) => x.toFixed(d).replace("-", "−").replace(".", "{,}");
const plain = (x, d = 2) => x.toFixed(d).replace("-", "−").replace(".", ",");

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { eps: 0.3, phi: 20, psi: 20 }; // ψ: håndtakets retning, 0–360°
  let geo = null;
  let drag = false;

  function slider(nameHtml, min, max, step, value, aria, onInput) {
    const label = document.createElement("label");
    const name = document.createElement("span");
    name.innerHTML = nameHtml;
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
  const sE = slider(`Perturbasjonen ${tex("\\varepsilon")}`, -0.4, 0.4, 0.05, state.eps, "Styrken epsilon på perturbasjonen", (v) => {
    state.eps = Math.round(v * 100) / 100;
    sync();
    render();
  });
  const sP = slider(`Retningen ${tex("\\varphi")}`, 0, 180, 1, state.phi, "Retningen phi til tilstanden", (v) => {
    state.phi = v;
    state.psi = v;
    sync();
    render();
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center;width:100%";
  row.append(sE.label, sP.label);
  controls.append(row);
  function sync() {
    sE.out.textContent = plain(state.eps);
    sP.out.textContent = `${Math.round(state.phi)}°`;
    sE.input.value = String(state.eps);
    sP.input.value = String(Math.round(state.phi));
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
  img.width = img.height = G;
  const ictx = img.getContext("2d");
  const idata = ictx.createImageData(G, G);
  function densityURL(phi) {
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || getComputedStyle(stage).color;
    const [r, g, b] = rgbOf(accent);
    const c = Math.cos(phi);
    const sn = Math.sin(phi);
    const d = idata.data;
    // største verdi av (x cos φ + y sin φ)² e^{−r²} er e^{−1} (ved r = 1 langs φ)
    const max = Math.exp(-1);
    for (let j = 0; j < G; j++) {
      const y = R - (2 * R * (j + 0.5)) / G;
      for (let i = 0; i < G; i++) {
        const x = -R + (2 * R * (i + 0.5)) / G;
        const u = x * c + y * sn;
        const v = (u * u * Math.exp(-(x * x + y * y))) / max;
        const k = (j * G + i) * 4;
        d[k] = r;
        d[k + 1] = g;
        d[k + 2] = b;
        d[k + 3] = Math.round(235 * Math.pow(Math.min(1, v), 0.8));
      }
    }
    ictx.putImageData(idata, 0, 0);
    return img.toDataURL();
  }

  // ── dra håndtaket ──
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const setPhiFrom = (px, py) => {
    const { cx, cy } = geo;
    let a = Math.atan2(-(py - cy), px - cx) / D2R;
    if (a < 0) a += 360;
    state.psi = Math.round(a) % 360;
    state.phi = state.psi % 180;
    sync();
    render();
  };
  // Bare håndtaket starter et drag, så et sveip over brønnen ruller siden som vanlig (r1-sim 2).
  const onHandle = (x, y) => geo && Math.hypot(x - geo.hx, y - geo.hy) < 22;
  stage.addEventListener("pointerdown", (e) => {
    if (!geo) return;
    const [x, y] = local(e);
    if (onHandle(x, y)) {
      drag = true;
      stage.setPointerCapture(e.pointerId);
      e.preventDefault();
    }
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (!geo) return;
    const [x, y] = local(e);
    if (drag) {
      setPhiFrom(x, y);
      return;
    }
    stage.style.cursor = onHandle(x, y) ? "grab" : "";
  }, { signal });
  const end = (e) => {
    if (!drag) return;
    drag = false;
    if (stage.hasPointerCapture?.(e.pointerId)) stage.releasePointerCapture(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });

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
    const poly = (pts, style, close = false) =>
      `<path d="${pts.map((p, i) => `${i ? "L" : "M"}${P(p[0])} ${P(p[1])}`).join("")}${close ? "Z" : ""}" style="${style}"/>`;

    const { eps } = state;
    const phi = state.phi * D2R;

    // ── paneler ──
    let cx;
    let cy;
    let S;
    let Gp;
    if (wide) {
      const lw = Math.round(w * 0.44);
      S = Math.min((lw - 40) / (2 * R), (H - 70) / (2 * R));
      cx = 18 + S * R;
      cy = 36 + S * R;
      Gp = { x0: lw + 66, x1: w - 18, top: 46, bot: H - 52 };
    } else {
      S = Math.min((w - 40) / (2 * R), 300 / (2 * R));
      cx = w / 2;
      cy = 36 + S * R;
      const top = cy + S * R + 40;
      Gp = { x0: 74, x1: w - 18, top: top + 30, bot: H - 52 };
    }
    geo = { cx, cy, S };
    const X = (x) => cx + S * x;
    const Y = (y) => cy - S * y;

    // ── brønnen ovenfra ──
    {
      s += text(4, 14, "Brønnen ovenfra", "var(--muted)");
      s += `<image href="${densityURL(phi)}" x="${P(X(-R))}" y="${P(Y(R))}" width="${P(2 * R * S)}" height="${P(2 * R * S)}" preserveAspectRatio="none"/>`;
      // linjer med konstant potensial, klippet til kvadratet
      s += `<defs><clipPath id="ox-clip"><rect x="${P(X(-R))}" y="${P(Y(R))}" width="${P(2 * R * S)}" height="${P(2 * R * S)}"/></clipPath></defs><g clip-path="url(#ox-clip)">`;
      for (const U of [0.5, 1.5, 2.5, 3.5]) {
        const a = Math.sqrt((2 * U) / (1 + eps));
        const b = Math.sqrt((2 * U) / (1 - eps));
        const pts = [];
        for (let i = 0; i < 96; i++) {
          const t = (i / 96) * 2 * Math.PI;
          const u = a * Math.cos(t);
          const v = b * Math.sin(t);
          const x = (u + v) / Math.SQRT2;
          const y = (u - v) / Math.SQRT2;
          pts.push([X(x), Y(y)]);
        }
        s += poly(pts, "fill:none;stroke:var(--muted);stroke-width:1.1;opacity:0.75", true);
      }
      s += "</g>";
      // aksene og diagonalene
      s += line(X(-R), Y(0), X(R), Y(0), "stroke:var(--border-strong);stroke-width:1");
      s += line(X(0), Y(-R), X(0), Y(R), "stroke:var(--border-strong);stroke-width:1");
      s += line(X(-R), Y(-R), X(R), Y(R), "stroke:var(--muted);stroke-width:1;stroke-dasharray:3 5;opacity:0.8");
      s += line(X(-R), Y(R), X(R), Y(-R), "stroke:var(--muted);stroke-width:1;stroke-dasharray:3 5;opacity:0.8");
      math(X(R) + 4, Y(0) - 12, "x", "var(--muted)", "end");
      math(X(0) + 10, Y(R) + 10, "y", "var(--muted)", "start");
      math(X(R) - 4, Y(R) + 12, "x = y", "var(--muted)", "end", 13);
      math(X(R) - 4, Y(-R) - 12, "x = -y", "var(--muted)", "end", 13);
      // håndtaket på loben
      const rh = 2.15;
      const psi = state.psi * D2R;
      const hx = X(rh * Math.cos(psi));
      const hy = Y(rh * Math.sin(psi));
      geo.hx = hx;
      geo.hy = hy;
      s += line(X(0), Y(0), hx, hy, "stroke:var(--accent);stroke-width:1.4;stroke-dasharray:4 3");
      s += `<circle cx="${P(hx)}" cy="${P(hy)}" r="9" style="fill:var(--canvas-bg);stroke:var(--accent);stroke-width:2.5"/>`;
      s += `<circle cx="${P(hx)}" cy="${P(hy)}" r="3.5" style="fill:var(--accent)"/>`;
      s += `<circle cx="${P(hx)}" cy="${P(hy)}" r="22" style="fill:transparent;touch-action:none;cursor:grab"/>`;
      // vinkelen φ fra x-aksen
      if (state.phi > 3) {
        const r = 0.75;
        const pts = [];
        for (let i = 0; i <= 30; i++) pts.push([X(r * Math.cos((i / 30) * phi)), Y(r * Math.sin((i / 30) * phi))]);
        s += poly(pts, "fill:none;stroke:var(--accent);stroke-width:1.6");
        math(X((r + 0.3) * Math.cos(phi / 2)), Y((r + 0.3) * Math.sin(phi / 2)), "\\varphi", "var(--accent)");
      }
      s += text(X(-R) + 2, Y(-R) + 14, "dra håndtaket rundt", "var(--muted)", "start", "var(--text-xs)");
    }

    // ── grafen ⟨V⟩ mot φ ──
    {
      const gx = (deg) => Gp.x0 + (deg / 180) * (Gp.x1 - Gp.x0);
      const gy = (v) => (Gp.top + Gp.bot) / 2 - (v / VMAX) * ((Gp.bot - Gp.top) / 2);
      const y0 = gy(0);
      s += line(Gp.x0, y0, Gp.x1, y0, "stroke:var(--border-strong);stroke-width:1");
      s += line(Gp.x0, Gp.bot, Gp.x0, Gp.top - 10, "stroke:var(--border-strong);stroke-width:1");
      math(Gp.x0 + 8, Gp.top - 22, "\\langle \\hat V\\rangle", "var(--muted)", "start", 15);
      for (const d of [0, 45, 90, 135, 180]) {
        s += line(gx(d), y0 - 4, gx(d), y0 + 4, "stroke:var(--border-strong);stroke-width:1");
      }
      math(Gp.x1 + 4, y0 - 14, "\\varphi", "var(--muted)", "end");
      // ytterpunktene ±½ħωε
      if (Math.abs(eps) > 0.01) {
        for (const sg of [1, -1]) {
          const v = (sg * eps) / 2;
          s += line(Gp.x0, gy(v), Gp.x1, gy(v), "stroke:var(--fg);stroke-width:1;stroke-dasharray:4 4;opacity:0.55");
          math(Gp.x0 - 6, gy(v), sg > 0 ? "\\tfrac12\\hbar\\omega\\varepsilon" : "-\\tfrac12\\hbar\\omega\\varepsilon", "var(--fg)", "end", 13);
        }
      }
      s += text(Gp.x0 - 6, y0, "0", "var(--muted)", "end", "var(--text-xs)");
      // kurven
      const pts = [];
      for (let i = 0; i <= 180; i += 2) pts.push([gx(i), gy((eps / 2) * Math.sin(2 * i * D2R))]);
      s += poly(pts, "fill:none;stroke:var(--accent);stroke-width:2.8;stroke-linejoin:round");
      // merkene
      const mark = (d, label, extreme) => {
        const v = (eps / 2) * Math.sin(2 * d * D2R);
        s += `<circle cx="${P(gx(d))}" cy="${P(gy(v))}" r="3.4" style="fill:var(--fg)"/>`;
        if (extreme && Math.abs(eps) >= 0.12) math(gx(d) + 10, gy(v) + (v >= 0 ? -12 : 12), label, "var(--fg)", "start", 14);
        else math(gx(d), y0 + 16, label, "var(--fg)", "middle", 14);
      };
      mark(0, "\\lvert 10\\rangle", false);
      mark(90, "\\lvert 01\\rangle", false);
      mark(180, "\\lvert 10\\rangle", false);
      mark(45, "\\lvert +\\rangle", true);
      mark(135, "\\lvert -\\rangle", true);
      // markøren ved φ
      const v = (eps / 2) * Math.sin(2 * phi);
      s += line(gx(state.phi), Gp.bot, gx(state.phi), Gp.top, "stroke:var(--fg);stroke-width:1;stroke-dasharray:2 3;opacity:0.6");
      s += `<circle cx="${P(gx(state.phi))}" cy="${P(gy(v))}" r="6" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:2"/>`;
      for (const [d, t] of [[0, "0°"], [45, "45°"], [90, "90°"], [135, "135°"], [180, "180°"]]) {
        s += text(gx(d), y0 + 36, t, "var(--muted)", "middle", "var(--text-xs)");
      }
    }

    stage.setAttribute(
      "aria-label",
      `Tilstanden peker i retningen ${Math.round(state.phi)} grader fra x-aksen. Middelverdien av perturbasjonen er ` +
        `${num((eps / 2) * Math.sin(2 * phi)).replace("{,}", ",")} ħω.`,
    );
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(H)}" aria-hidden="true" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  onResize(render);
  render();
}
