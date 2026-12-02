/**
 * Tre magneter etter hverandre, for FY2045, modulen «Spinn».
 *
 * Skjematisk sett fra siden. Atomene kommer fra ovnen med spinnet i alle
 * retninger. Magnet A måler S_z: utgang + (spinn opp) går videre, utgang −
 * stoppes. Magnet B måler spinnet langs n̂ = (sin θ, 0, cos θ), en akse dreid
 * vinkelen θ fra z mot x om stråleretningen. Utgang + fra B går inn i magnet
 * C, som måler S_z igjen. Hver magnet setter atomet i egentilstanden for
 * verdien den målte.
 *
 * Sannsynlighetene: inn i A er spinnet tilfeldig, ½ og ½. Spinn opp langs z
 * inn i B gir + med cos²(θ/2). Spinn opp langs n̂ inn i C gir + med cos²(θ/2).
 * Bredden på hver stråle er intensiteten, og tallet ved hver utgang er
 * andelen av det som gikk inn i magneten.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const P = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const RATE = 9; // atomer per sekund
const SPEED = 0.16; // brøkdel av bredden per sekund
const pct = (p) => `${Math.round(p * 100)} %`;

export default function init({ stage, controls, getSize, onResize, signal }) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { deg: 90, dots: [], acc: 0, flash: {} };

  const sLabel = document.createElement("label");
  const sOut = document.createElement("output");
  const sInput = document.createElement("input");
  sInput.type = "range";
  sInput.min = "0";
  sInput.max = "180";
  sInput.step = "5";
  sInput.value = String(state.deg);
  sInput.setAttribute("aria-label", "Vinkelen mellom aksen til magnet B og z-aksen");
  sLabel.append("Vinkel for B ", sOut, sInput);
  sInput.addEventListener("input", () => {
    state.deg = Number(sInput.value);
    state.dots = [];
    sync();
    build();
  }, { signal });
  function sync() {
    sOut.textContent = `${state.deg}°`;
  }
  controls.append(sLabel);
  sync();

  const c2 = () => Math.cos((state.deg * Math.PI) / 360) ** 2;

  let G = null;
  let dotPath = null;

  function build() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    const narrow = w < 520;
    const X = (u) => 8 + u * (w - 16);
    const boxW = narrow ? 46 : 66;
    const boxH = 34;
    const d = Math.min(56, (h - 92) / 3.4);
    const yA = h - 34 - d;
    const yB = yA - d;
    const yC = yA - 2 * d;
    const xs = narrow
      ? { ovn: 0.0, A: 0.1, B: 0.36, C: 0.62, end: 0.985 }
      : { ovn: 0.0, A: 0.12, B: 0.4, C: 0.66, end: 0.985 };
    const node = {
      O: [X(xs.ovn) + 22, yA],
      Ai: [X(xs.A), yA],
      Ap: [X(xs.A) + boxW, yA - 5],
      Am: [X(xs.A) + boxW, yA + 5],
      Bi: [X(xs.B), yB],
      S: [X(xs.B) - 14, yA + d],
      Bp: [X(xs.B) + boxW, yB - 5],
      Bm: [X(xs.B) + boxW, yB + 5],
      Ci: [X(xs.C), yC],
      D1: [X(xs.end), yA],
      Cp: [X(xs.C) + boxW, yC - 5],
      Cm: [X(xs.C) + boxW, yC + 5],
      D2: [X(xs.end), yC - d],
      D3: [X(xs.end), yC + d],
    };
    // Utgangsstrålene: fra utgangen skrått ut og så vannrett fram.
    const leg = (a, b, yOut) => {
      const [x0, y0] = node[a];
      const [x1, y1] = node[b];
      const xm = Math.min(x0 + 26, (x0 + x1) / 2);
      return [[x0, y0], [xm, yOut ?? y1], [x1, y1]];
    };
    const routes = {
      in: [node.O, node.Ai],
      A: [node.Ai, [node.Ap[0], yA]],
      Ap: leg("Ap", "Bi"),
      Am: leg("Am", "S"),
      B: [node.Bi, [node.Bp[0], yB]],
      Bp: leg("Bp", "Ci"),
      Bm: leg("Bm", "D1"),
      C: [node.Ci, [node.Cp[0], yC]],
      Cp: leg("Cp", "D2"),
      Cm: leg("Cm", "D3"),
    };
    G = { w, h, narrow, X, boxW, boxH, d, yA, yB, yC, xs, node, routes };

    const c = c2();
    const s2 = 1 - c;
    const I = { in: 1, A: 1, Ap: 0.5, Am: 0.5, B: 0.5, Bp: 0.5 * c, Bm: 0.5 * s2, C: 0.5 * c, Cp: 0.5 * c * c, Cm: 0.5 * c * s2 };

    let s = "";
    const text = (x, y, t, color, anchor = "middle", extra = "") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);fill:${color};${HALO};${extra}">${t}</text>`;
    const poly = (pts, style) => `<polyline points="${pts.map(([x, y]) => `${P(x)},${P(y)}`).join(" ")}" style="fill:none;${style}"/>`;

    // Strålene, bredde etter intensiteten.
    for (const k of Object.keys(routes)) {
      if (k === "A" || k === "B" || k === "C") continue;
      if (I[k] < 0.004) continue;
      s += poly(routes[k], `stroke:var(--accent);stroke-width:${P(1 + 16 * I[k])};stroke-linejoin:round;opacity:0.3`);
    }

    s += `<path class="dots" d="" style="fill:none;stroke:var(--accent);stroke-width:5;stroke-linecap:round"/>`;

    // Ovnen.
    s += `<rect x="${P(X(xs.ovn))}" y="${P(yA - 13)}" width="22" height="26" rx="3" style="fill:var(--border);stroke:var(--muted);stroke-width:1.2"/>`;
    s += text(X(xs.ovn) + 11, yA + 26, "ovn", "var(--muted)");

    // Magnetene, med aksen sett langs strålen i en sirkel over.
    const magnet = (name, xi, y, deg) => {
      s += `<rect x="${P(xi)}" y="${P(y - boxH / 2)}" width="${P(boxW)}" height="${boxH}" rx="3" style="fill:var(--border-strong);stroke:var(--muted);stroke-width:1"/>`;
      s += text(xi + boxW / 2, y, name, "var(--fg)", "middle", "font-weight:700");
      const gx = xi + boxW / 2;
      const gy = y - boxH / 2 - 17;
      const r = 12;
      s += `<circle cx="${P(gx)}" cy="${P(gy)}" r="${r}" style="fill:var(--canvas-bg);stroke:var(--muted);stroke-width:1"/>`;
      const a = (deg * Math.PI) / 180;
      const ux = Math.sin(a);
      const uy = -Math.cos(a);
      const tx = gx + ux * (r - 2);
      const ty = gy + uy * (r - 2);
      s += `<line x1="${P(gx - ux * (r - 4))}" y1="${P(gy - uy * (r - 4))}" x2="${P(tx)}" y2="${P(ty)}" style="stroke:var(--accent);stroke-width:2"/>`;
      const px = -uy;
      const py = ux;
      s += `<path d="M${P(tx + ux * 2)} ${P(ty + uy * 2)}L${P(tx - ux * 5 + px * 3.5)} ${P(ty - uy * 5 + py * 3.5)}L${P(tx - ux * 5 - px * 3.5)} ${P(ty - uy * 5 - py * 3.5)}Z" style="fill:var(--accent)"/>`;
    };
    magnet("A", X(xs.A), yA, 0);
    magnet("B", X(xs.B), yB, state.deg);
    magnet("C", X(xs.C), yC, 0);
    // Aksenes navn ved sirklene.
    const glyphLab = (xi, y, t) => s += text(xi + boxW / 2 + 17, y - boxH / 2 - 17, t, "var(--muted)", "start");
    glyphLab(X(xs.A), yA, "z");
    glyphLab(X(xs.B), yB, `${state.deg}°`);
    glyphLab(X(xs.C), yC, "z");

    // Stoppen etter A, og detektorene.
    const [sx, sy] = node.S;
    s += `<rect x="${P(sx)}" y="${P(sy - 11)}" width="7" height="22" style="fill:var(--muted)"/>`;
    const det = (k) => {
      const [x, y] = node[k];
      s += `<rect data-det="${k}" x="${P(x - 9)}" y="${P(y - 12)}" width="10" height="24" rx="2" style="fill:var(--bg);stroke:var(--muted);stroke-width:1.2"/>`;
    };
    det("D1");
    det("D2");
    det("D3");

    // Utgangene + og −, med andelen av det som gikk inn i magneten, i kilen mellom de to strålene.
    const ports = (xi, y, pPlus, show) => {
      const x = xi + boxW + 7;
      s += text(x, y - 11, show ? `+ ${pct(pPlus)}` : "+", "var(--accent)", "start", "font-weight:700");
      s += text(x, y + 12, show ? `− ${pct(1 - pPlus)}` : "−", "var(--accent)", "start", "font-weight:700");
    };
    ports(X(xs.A), yA, 0.5, true);
    ports(X(xs.B), yB, c, true);
    ports(X(xs.C), yC, c, c > 0.004);
    if (!narrow) s += text(sx + 3, sy + 24, "stopp", "var(--muted)");

    const aria = `Magnet B er dreid ${state.deg} grader fra z-aksen. Av atomene som går inn i B, kommer ${pct(c)} ut i utgang pluss, og av dem som går inn i C, kommer ${pct(c)} ut i utgang pluss.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${s}` +
      `</svg>`;
    dotPath = stage.querySelector("path.dots");
    drawDots();
  }

  // Et atom følger en rute av strekninger. Valget i hver magnet trekkes når atomet går inn.
  function spawn() {
    const c = c2();
    const legs = ["in", "A"];
    if (Math.random() < 0.5) {
      legs.push("Ap", "B");
      if (Math.random() < c) {
        legs.push("Bp", "C");
        legs.push(Math.random() < c ? "Cp" : "Cm");
      } else legs.push("Bm");
    } else legs.push("Am");
    state.dots.push({ legs, i: 0, s: 0 });
  }
  const segLen = (pts) => {
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return L;
  };
  function posOn(pts, s) {
    for (let i = 1; i < pts.length; i++) {
      const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (s <= L) {
        const t = L ? s / L : 0;
        return [pts[i - 1][0] + t * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1])];
      }
      s -= L;
    }
    return pts[pts.length - 1];
  }
  function drawDots() {
    if (!G || !dotPath) return;
    let e = "";
    for (const a of state.dots) {
      const pts = G.routes[a.legs[a.i]];
      if (!pts) continue;
      const [x, y] = posOn(pts, a.s);
      e += `M${P(x)} ${P(y)}h0`;
    }
    dotPath.setAttribute("d", e);
  }

  let visible = true;
  let raf = 0;
  let last = null;
  function tick(now) {
    if (signal.aborted) return;
    if (!visible || reduce) {
      raf = 0;
      return;
    }
    const dt = last === null ? 0 : Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    if (G) {
      state.acc += dt * RATE;
      while (state.acc >= 1) {
        state.acc -= 1;
        spawn();
      }
      const v = SPEED * G.w;
      const keep = [];
      for (const a of state.dots) {
        a.s += v * dt;
        let alive = true;
        while (alive) {
          const L = segLen(G.routes[a.legs[a.i]]);
          if (a.s < L) break;
          a.s -= L;
          a.i += 1;
          if (a.i >= a.legs.length) alive = false;
        }
        if (alive) keep.push(a);
      }
      state.dots = keep;
      drawDots();
    }
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (raf || reduce) return;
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

  onResize(build);
  build();
  start();
}
