/**
 * Stigen må lukke seg, for FY2045, modulen «Dreieimpuls».
 *
 * Vektormodellen sett fra siden: J_z oppover og den vinkelrette delen (J_x, J_y)
 * på tvers, i enheter av ħ. Sirkelen har radius |J| = √a, der a = ⟨J²⟩/ħ² er
 * valgt med glidebryteren. Normkravet ‖J±|a,b⟩‖² = a − b(b ± 1) ≥ 0 gir en topp
 * b_max med a = b_max(b_max + 1), der J₊ gir null, og en bunn −b_max, der J₋ må
 * gi null. Trinnene går ned fra toppen med 1 (ħ). Lander det siste trinnet på
 * −b_max, lukker stigen seg (j = b_max, 2j + 1 tilstander). Ellers havner neste
 * trinn under bunnen, der normkvadratet til J₋ er negativt: rødt og krysset.
 *
 * Hvert trinn er en korde med halv lengde √(a − b²), den vinkelrette delen av J.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const AMAX = 9;
const YTOP = 3.35;
const YBOT = -3.75;
const HALVES = { 1: "½", 3: "3/2", 5: "5/2" };
const jName = (j) => {
  const twice = Math.round(2 * j);
  return twice % 2 === 0 ? String(twice / 2) : HALVES[twice] ?? `${twice}/2`;
};
const COUNT = ["en", "to", "tre", "fire", "fem", "seks"];
/** The same in TeX: \\tfrac{3}{2}, -\\tfrac{1}{2}, 2, and a decimal with a TeX comma. */
const jTex = (j) => {
  const twice = Math.round(2 * j);
  return twice % 2 === 0 ? String(twice / 2) : `\\tfrac{${twice}}{2}`;
};
const mTex = (b) => {
  const twice = Math.round(2 * b);
  if (twice === 0) return "0";
  return (twice < 0 ? "-" : "") + jTex(Math.abs(twice) / 2);
};
const nbTex = (v, d = 2) => v.toFixed(d).replace(".", "{,}");

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { a: 3 };

  const sLabel = document.createElement("label");
  const sOut = document.createElement("output");
  const sInput = document.createElement("input");
  sInput.type = "range";
  sInput.min = "0";
  sInput.max = String(AMAX);
  sInput.step = "0.05";
  sInput.value = String(state.a);
  sInput.setAttribute("aria-label", "Egenverdien a til J i andre, i enheter av h-strek i andre");
  const aName = document.createElement("span");
  aName.innerHTML = tex("a");
  sLabel.append(aName, " ", sOut, sInput);
  sInput.addEventListener("input", () => {
    state.a = Math.round(Number(sInput.value) * 20) / 20;
    sync();
    render();
  }, { signal });
  function sync() {
    sOut.innerHTML = tex(`${nbTex(state.a)}\\,\\hbar^2`);
  }
  controls.append(sLabel);
  sync();

  function ladder(a) {
    const top = (-1 + Math.sqrt(1 + 4 * a)) / 2;
    const rungs = [];
    let b = top;
    while (b >= -top - 1e-7) {
      rungs.push(b);
      b -= 1;
    }
    const lastB = rungs[rungs.length - 1];
    const closed = Math.abs(lastB + top) < 1e-6;
    return { top, rungs, closed, next: closed ? null : lastB - 1 };
  }

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const math = (x, y, t, color, anchor = "middle", size = 14) => mathLabels.add(x, y, t, { color, anchor, size, halo: true });
    const a = state.a;
    const R = Math.sqrt(a);
    const { top, rungs, closed, next } = ladder(a);
    const narrow = w < 480;
    const topPx = 40;
    const botPx = h - 12;
    const RMAX = Math.sqrt(AMAX);
    const unit = Math.min((botPx - topPx) / (YTOP - YBOT), (w - 92) / (2 * RMAX));
    const cx = narrow ? 8 + 50 + RMAX * unit : w / 2;
    const X = (u) => cx + u * unit;
    const Y = (v) => topPx + (YTOP - v) * unit;
    let s = "";
    const text = (x, y, t, color, anchor = "middle", extra = "") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);fill:${color};${HALO};${extra}">${t}</text>`;
    const line = (x1, y1, x2, y2, style) => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="${style}"/>`;

    // Aksene: J_z opp, den vinkelrette delen på tvers.
    const half = Math.min((w / 2 - 16) / unit, 3.4);
    s += line(X(-half), Y(0), X(half), Y(0), "stroke:var(--border-strong);stroke-width:1");
    s += line(X(0), Y(YBOT + 0.05), X(0), Y(YTOP - 0.05), "stroke:var(--border-strong);stroke-width:1");
    math(X(0) + 6, Y(YTOP) + 2, "J_z", "var(--muted)", "start");

    // Sirkelen |J|.
    if (R > 0.01) {
      s += `<circle cx="${P(X(0))}" cy="${P(Y(0))}" r="${P(R * unit)}" style="fill:none;stroke:var(--muted);stroke-width:1.4"/>`;
    }

    // Toppen og bunnen. Etikettene står over linja, til venstre for pilene (J₋).
    const arrowX = X(Math.max(R, 0.6)) + 16;
    const band = (v, lab) => {
      s += line(X(-half), Y(v), X(half), Y(v), "stroke:var(--muted);stroke-width:1;stroke-dasharray:5 4");
      // Etiketten får plass til høyre for pilene på en bred skjerm; på en smal dropper den.
      if (arrowX + 14 + 80 <= w - 4) math(arrowX + 14, Y(v), lab, "var(--muted)", "start");
    };
    if (top > 0.02) {
      band(top, "J_+\\text{ gir }0");
      band(-top, "J_-\\text{ gir }0");
    }

    // Kjeglene når stigen lukker seg.
    if (closed && R > 0.01) {
      for (const b of rungs) {
        const r = Math.sqrt(Math.max(0, a - b * b));
        s += line(X(0), Y(0), X(-r), Y(b), "stroke:var(--accent);stroke-width:1;opacity:0.35");
        s += line(X(0), Y(0), X(r), Y(b), "stroke:var(--accent);stroke-width:1;opacity:0.35");
      }
    }

    // Trinnene.
    const labX = X(-Math.max(R, 0.6)) - 10;
    for (const b of rungs) {
      const r = Math.sqrt(Math.max(0, a - b * b));
      s += line(X(-r), Y(b), X(r), Y(b), "stroke:var(--accent);stroke-width:3;stroke-linecap:round");
      s += `<circle cx="${P(X(-r))}" cy="${P(Y(b))}" r="3.5" style="fill:var(--accent)"/><circle cx="${P(X(r))}" cy="${P(Y(b))}" r="3.5" style="fill:var(--accent)"/>`;
      math(labX, Y(b), closed ? mTex(b) : nbTex(b), "var(--accent)", "end");
    }
    // Pilene mellom trinnene (J₋ nedover).
    const arrowDown = (b0, b1, color, dash = "") => {
      const y0 = Y(b0) + 5;
      const y1 = Y(b1) - 7;
      if (y1 - y0 < 8) return;
      s += line(arrowX, y0, arrowX, y1, `stroke:${color};stroke-width:1.6${dash ? `;stroke-dasharray:${dash}` : ""}`);
      s += `<path d="M${P(arrowX)} ${P(y1 + 6)}L${P(arrowX - 4.5)} ${P(y1 - 2)}L${P(arrowX + 4.5)} ${P(y1 - 2)}Z" style="fill:${color}"/>`;
    };
    for (let i = 0; i + 1 < rungs.length; i++) arrowDown(rungs[i], rungs[i + 1], "var(--muted)");
    if (rungs.length > 1 && !narrow) math(arrowX + 8, Y((rungs[0] + rungs[1]) / 2), "J_-", "var(--muted)", "start");

    // Trinnet under bunnen.
    if (next !== null) {
      arrowDown(rungs[rungs.length - 1], next, "var(--red)");
      const r = Math.sqrt(Math.max(0, a - next * next));
      const xl = X(-Math.max(r, 0.35));
      const xr = X(Math.max(r, 0.35));
      s += line(xl, Y(next), xr, Y(next), "stroke:var(--red);stroke-width:3;stroke-dasharray:6 4;stroke-linecap:round");
      const yc = Y(next);
      s += line(X(0) - 9, yc - 9, X(0) + 9, yc + 9, "stroke:var(--red);stroke-width:2.5");
      s += line(X(0) - 9, yc + 9, X(0) + 9, yc - 9, "stroke:var(--red);stroke-width:2.5");
      math(labX, Y(next), nbTex(next), "var(--red)", "end");
      math(X(0) + 16, yc + (narrow ? 20 : 0), "\\text{normkvadrat} < 0", "var(--red)", narrow ? "middle" : "start");
    }

    // Overskrift.
    let head;
    if (closed) {
      const n = rungs.length;
      head = `j = ${jTex(top)}\\text{: ${COUNT[n - 1] ?? n} ${n === 1 ? "tilstand" : "tilstander"}}`;
      math(10, 16, head, "var(--accent)", "start", 15);
    } else s += text(10, 16, "Stigen lukker seg ikke", "var(--red)", "start", "font-weight:700");

    const aria = closed
      ? `Stigen lukker seg med j lik ${jName(top)} og ${rungs.length} trinn.`
      : `Stigen lukker seg ikke: trinnet under bunnen har negativt normkvadrat.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}</svg>`;
  }

  onResize(render);
  render();
}
