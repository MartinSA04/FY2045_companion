/**
 * Fra celler til posisjoner, for FY2045, modulen «Diracnotasjon og representasjoner».
 *
 * Elektronet i boksen, i tilstanden |+⟩ = (|1⟩ + |2⟩)/√2, med
 *   ψ(x) = (ψ₁ + ψ₂)/√2,  ψ_n = √(2/L) sin(nπx/L).
 * Boksen er delt i N like celler med bredde Δx = L/N. Basisvektoren |k⟩ er
 * elektronet jevnt fordelt i celle k, normert: ⟨x|k⟩ = 1/√Δx inni cellen, 0 ellers.
 * Komponenten er den eksakte projeksjonen
 *   c_k = ⟨k|Ψ⟩ = (1/√Δx) ∫_celle ψ dx ≈ ψ(x_k)√Δx.
 *
 * Øverst: én søyle per celle med høyde c_k (dimensjonsløs, fast skala), og summen av
 * c_k². Nederst: én søyle per celle med høyde c_k/√Δx, med kurven ψ(x) over
 * (enhet 1/√L). Glideren «Celler» velger N = 1, 2, 4, …, 64.
 * Summen av c_k² er 0,41 ved N = 1, 0,81 ved 2, 0,88 ved 4, 0,97 ved 8 og 0,99 ved 16:
 * med få celler ser ikke basisen formen på ψ inni hver celle.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const NS = [1, 2, 4, 8, 16, 32, 64];

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  let idx = 2; // N = 4

  // ── kontroll ────────────────────────────────────────────────────────────────
  const label = document.createElement("label");
  label.append("Celler ");
  const out = document.createElement("output");
  out.textContent = String(NS[idx]);
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = String(NS.length - 1);
  input.step = "1";
  input.value = String(idx);
  input.setAttribute("aria-label", "Antall celler boksen er delt i");
  label.append(out, input);
  input.addEventListener("input", () => {
    idx = Number(input.value);
    out.textContent = String(NS[idx]);
    render();
  }, { signal });
  controls.append(label);

  // ── fysikken (L = 1) ────────────────────────────────────────────────────────
  const psi = (x) => Math.sin(Math.PI * x) + Math.sin(2 * Math.PI * x); // = (ψ₁ + ψ₂)/√2 når L = 1
  // ∫ψ dx på [a, b], eksakt: ψ = sin πx + sin 2πx (med √(2/L)/√2 = 1 for L = 1).
  const F = (x) => -Math.cos(Math.PI * x) / Math.PI - Math.cos(2 * Math.PI * x) / (2 * Math.PI);
  const comps = (N) => {
    const dx = 1 / N;
    const c = [];
    for (let k = 0; k < N; k++) c.push((F((k + 1) * dx) - F(k * dx)) / Math.sqrt(dx));
    return c;
  };
  const nb = (v, d = 2) => v.toFixed(d).replace(".", ",");

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const N = NS[idx];
    const dx = 1 / N;
    const c = comps(N);
    const sum2 = c.reduce((a, b) => a + b * b, 0);
    const x0 = 16;
    const x1 = w - 16;
    const xPx = (x) => x0 + x * (x1 - x0);
    let s = "";
    const text = (x, y, t, color, anchor = "middle", extra = "") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);fill:${color};${HALO};${extra}">${t}</text>`;
    const line = (a, b, c2, d, style) => `<line x1="${P(a)}" y1="${P(b)}" x2="${P(c2)}" y2="${P(d)}" style="${style}"/>`;

    // To felt: øverst komponentene c_k, nederst c_k/√Δx med ψ(x).
    const gap = 26;
    const topH = (h - gap) * 0.42;
    const t0 = 26; // plass til tittel
    const tB = topH; // bunnen av øverste felt
    const tZero = t0 + (tB - t0) * (1 / 1.25); // c = 0 her; skala −0,25 … 1
    const tScale = (tB - t0) / 1.25;
    const b0 = topH + gap + 22;
    const bB = h - 16;
    const bScale = (bB - b0) / 2.2; // ψ fra −0,4 til 1,8
    const bZero = b0 + 1.8 * bScale;

    // Celleskiller i begge felt.
    for (const [ya, yb] of [[t0, tB], [b0, bB]]) {
      s += line(xPx(0), ya, xPx(0), yb, "stroke:var(--fg);stroke-width:2.4");
      s += line(xPx(1), ya, xPx(1), yb, "stroke:var(--fg);stroke-width:2.4");
      if (N <= 32) {
        for (let k = 1; k < N; k++) s += line(xPx(k * dx), ya, xPx(k * dx), yb, "stroke:var(--border);stroke-width:1");
      }
    }
    s += line(xPx(0), tZero, xPx(1), tZero, "stroke:var(--border-strong);stroke-width:1.2");
    s += line(xPx(0), bZero, xPx(1), bZero, "stroke:var(--border-strong);stroke-width:1.2");

    // Søylene.
    const barPad = N <= 16 ? 0.12 : 0.04;
    c.forEach((ck, k) => {
      const xa = xPx(k * dx + barPad * dx);
      const xb = xPx((k + 1) * dx - barPad * dx);
      const wBar = Math.max(1, xb - xa);
      // øverst: c_k
      const yt = tZero - ck * tScale;
      s += `<rect x="${P(xa)}" y="${P(Math.min(yt, tZero))}" width="${P(wBar)}" height="${P(Math.abs(yt - tZero))}" style="fill:var(--green);fill-opacity:0.8"/>`;
      // nederst: c_k/√Δx
      const v = ck / Math.sqrt(dx);
      const yb2 = bZero - v * bScale;
      s += `<rect x="${P(xa)}" y="${P(Math.min(yb2, bZero))}" width="${P(wBar)}" height="${P(Math.abs(yb2 - bZero))}" style="fill:var(--green);fill-opacity:0.55"/>`;
    });
    // ψ(x) over de nederste søylene.
    let d = "";
    for (let i = 0; i <= 200; i++) {
      const x = i / 200;
      d += `${i ? "L" : "M"}${P(xPx(x))} ${P(bZero - psi(x) * bScale)}`;
    }
    s += `<path d="${d}" style="fill:none;stroke:var(--accent);stroke-width:3"/>`;

    // Merker, satt med KaTeX.
    const math = (x, y, t, color, anchor = "middle") => mathLabels.add(x, y, t, { color, anchor, size: 14, halo: true });
    const sumTex = `\\textstyle\\sum_k c_k^2 = ${nb(Math.floor(sum2 * 1000) / 1000, 3).replace(",", "{,}")}`;
    math(xPx(0) + 8, 12, "c_k = \\langle k|\\Psi\\rangle", "var(--green)", "start");
    math(xPx(1) - 8, 12, sumTex, "var(--muted)", "end");
    const lowY = topH + gap + 6;
    const ckTex = "c_k/\\sqrt{\\Delta x}";
    math(xPx(0) + 8, lowY, ckTex, "var(--green)", "start");
    math(xPx(0) + 8 + mathLabels.width(ckTex, 14) + 18, lowY, "\\Psi(x)", "var(--accent)", "start");
    math(xPx(0), h - 4, "0", "var(--muted)");
    math(xPx(1), h - 4, "L", "var(--muted)");

    const aria = `Boksen delt i ${N} celler. Hver komponent er omtrent ψ ganger kvadratroten av cellebredden; summen av kvadratene er ${nb(sum2)}.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${s}</svg>`;
  }

  onResize(render);
  render();
}
