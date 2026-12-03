/**
 * Fire små dreininger, for FY2045, modulen «Dreieimpuls».
 *
 * En bok dreies vinkelen α om x, så α om y, så α tilbake om x og til slutt α
 * tilbake om y. Hadde rekkefølgen ikke betydd noe, ville boka ligget som før.
 * Den gjør ikke det: for små α står den igjen dreid omtrent α² om z-aksen, med
 * klokka sett ovenfra (R_y(−α)R_x(−α)R_y(α)R_x(α) ≈ R_z(−α²)). Det er
 * kommutatoren [L_x, L_y] = iħL_z sett på en bok.
 *
 * Boka er massiv og skyggelagt fra ett lys (_solid.js), og aksene deles og
 * sorteres mot den (_painter.js). Den stiplede omrisset er startstillingen.
 * Etter de fire dreiningene tegnes aksen og vinkelen for den samlede dreiningen.
 *
 * Koordinater: x mot høyre, y innover, z opp. Positiv dreining om en akse går
 * mot klokka sett fra aksens spiss.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { face, lightFor, shade, tone, dot, norm } from "./_solid.js";
import { boxHit, painter } from "./_painter.js";

const P1 = (x) => x.toFixed(1);
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const HALF = [0.78, 0.56, 0.14]; // halve sider langs bokas akser 1, 2, 3
const ALPHA = 0.42; // kameraets hevning
const BETA = 0.55; // kameraets dreining om z
const TURN = 0.95; // sekunder per dreining
const GAP = 0.3; // pause mellom dreiningene
const COVER = "color-mix(in oklab, var(--accent) 62%, var(--solid-paper))";
const SPINE = "color-mix(in oklab, var(--accent) 80%, var(--solid-shade))";
const LABEL_STRIP = "color-mix(in oklab, var(--accent) 22%, var(--solid-paper))";
const NET = "var(--orange)";
const STEPS = [
  { axis: 0, sign: 1, name: "om x" },
  { axis: 1, sign: 1, name: "om y" },
  { axis: 0, sign: -1, name: "tilbake om x" },
  { axis: 1, sign: -1, name: "tilbake om y" },
];
const nb = (v, d = 1) => v.toFixed(d).replace(".", ",");

const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const I3 = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
function rot(axis, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  if (axis === 0) return [[1, 0, 0], [0, c, -s], [0, s, c]];
  if (axis === 1) return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
  return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
}
const apply = (M, v) => [0, 1, 2].map((i) => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);
const cols = (M) => [0, 1, 2].map((j) => [M[0][j], M[1][j], M[2][j]]);

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, tex }) {
  const state = { deg: 20, t: 0, playing: false, done: false };
  const total = () => 4 * TURN + 3 * GAP;

  // Kameraet: høyre R, opp U og blikkretning V (inn i skjermen).
  const ca = Math.cos(ALPHA);
  const sa = Math.sin(ALPHA);
  const cb = Math.cos(BETA);
  const sb = Math.sin(BETA);
  const VIEW = [sb * ca, cb * ca, -sa];
  const RIGHT = [cb, -sb, 0];
  const UP = [sa * sb, sa * cb, ca];
  // Lyset oppe til venstre foran, i kameraets akser.
  const LIGHT = norm([
    -0.5 * RIGHT[0] + 0.67 * UP[0] - 0.55 * VIEW[0],
    -0.5 * RIGHT[1] + 0.67 * UP[1] - 0.55 * VIEW[1],
    -0.5 * RIGHT[2] + 0.67 * UP[2] - 0.55 * VIEW[2],
  ]);
  void lightFor;

  // Kontrollene.
  const sLabel = document.createElement("label");
  const sOut = document.createElement("output");
  const sInput = document.createElement("input");
  sInput.type = "range";
  sInput.min = "5";
  sInput.max = "90";
  sInput.step = "5";
  sInput.value = String(state.deg);
  sInput.setAttribute("aria-label", "Vinkelen alfa i grader");
  // The label is a flex column: the name is one row, so keep its words and
  // symbol in one span.
  const sName = document.createElement("span");
  sName.innerHTML = `Vinkel ${tex("\\alpha")}`;
  sLabel.append(sName, " ", sOut, sInput);
  sInput.addEventListener("input", () => {
    state.deg = Number(sInput.value);
    state.t = 0;
    state.playing = false;
    state.done = false;
    sync();
    render();
  }, { signal });
  const playBtn = document.createElement("button");
  playBtn.type = "button";
  playBtn.className = "sim-btn";
  playBtn.addEventListener("click", () => {
    if (state.playing) state.playing = false;
    else {
      if (state.done) {
        state.t = 0;
        state.done = false;
      }
      state.playing = true;
      loop();
    }
    sync();
    render();
  }, { signal });
  function sync() {
    sOut.textContent = `${state.deg}°`;
    playBtn.textContent = state.playing ? "Pause" : "Spill av";
  }
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center";
  row.append(playBtn, sLabel);
  controls.append(row);
  sync();

  /** Stillingen ved tida t: matrisen og hvilken dreining som pågår (−1 = ingen). */
  function pose(t) {
    const eps = (state.deg * Math.PI) / 180;
    let M = I3();
    let active = -1;
    let frac = 0;
    for (let k = 0; k < 4; k++) {
      const t0 = k * (TURN + GAP);
      if (t <= t0) break;
      const f = Math.min(1, (t - t0) / TURN);
      const st = STEPS[k];
      // Jevn start og stopp.
      const g = f < 1 ? 0.5 - 0.5 * Math.cos(Math.PI * f) : 1;
      M = mul(rot(st.axis, st.sign * eps * g), M);
      if (f < 1 - 1e-6 && !state.done) {
        active = k;
        frac = f;
      }
    }
    return { M, active, frac };
  }

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    const narrow = w < 480;
    const s = Math.min((w - 16) / (narrow ? 2.7 : 3.3), (h - 50) / 2.55);
    const cx = w / 2;
    const cy = 40 + (h - 40) / 2 + 2;
    const P = (p) => [cx + s * dot(p, RIGHT), cy - s * dot(p, UP)];
    const { M, active, frac } = pose(state.t);
    const e = cols(M); // bokas akser i rommet
    const pen = painter({ P, view: VIEW, hit: boxHit(e, HALF) });

    // Startstillingen, stiplet bak alt.
    let ghost = "";
    {
      const corners = [];
      for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) corners.push([a * HALF[0], b * HALF[1], c * HALF[2]]);
      const edges = [];
      for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
        const d = [0, 1, 2].filter((k) => corners[i][k] !== corners[j][k]);
        if (d.length === 1) edges.push([i, j]);
      }
      for (const [i, j] of edges) {
        const [x1, y1] = P(corners[i]);
        const [x2, y2] = P(corners[j]);
        ghost += `<line x1="${P1(x1)}" y1="${P1(y1)}" x2="${P1(x2)}" y2="${P1(y2)}" style="stroke:var(--muted);stroke-width:1.3;stroke-dasharray:4 3;opacity:0.85"/>`;
      }
    }

    // Aksene i rommet.
    const AX = 1.32;
    const names = ["x", "y", "z"];
    let labels = "";
    for (let a = 0; a < 3; a++) {
      const tip = [0, 0, 0];
      tip[a] = AX;
      const on = active >= 0 && STEPS[active].axis === a;
      pen.arrow([0, 0, 0], tip, on ? "var(--accent)" : "var(--muted)", on ? 3 : 1.6);
      const [lx, ly] = P(tip.map((c) => c * 1.12));
      labels += `<text x="${P1(lx)}" y="${P1(ly)}" text-anchor="middle" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);font-style:italic;fill:${on ? "var(--accent)" : "var(--muted)"};font-weight:${on ? 700 : 400};${HALO}">${names[a]}</text>`;
    }

    // Buepil rundt aksen som dreies nå, i dreieretningen.
    if (active >= 0) {
      const st = STEPS[active];
      const a = st.axis;
      const b = (a + 1) % 3;
      const c = (a + 2) % 3;
      const r = 0.2;
      const pts = [];
      const N = 24;
      for (let i = 0; i <= N; i++) {
        const th = st.sign * (-0.2 + (1.6 * Math.PI * i) / N);
        const p = [0, 0, 0];
        p[a] = 1.0;
        p[b] = r * Math.cos(th);
        p[c] = r * Math.sin(th);
        pts.push(p);
      }
      pen.polyline(pts.slice(0, -2), { color: "var(--accent)", width: 2 });
      pen.arrow(pts[N - 3], pts[N], "var(--accent)", 2);
    }

    // Den samlede dreiningen etter fire steg: aksen og vinkelen.
    let netLabel = "";
    if (state.done) {
      const tr = M[0][0] + M[1][1] + M[2][2];
      const ang = Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)));
      let ax = [M[2][1] - M[1][2], M[0][2] - M[2][0], M[1][0] - M[0][1]];
      ax = norm(ax);
      // Vis aksen med spissen opp, og vinkelen med fortegn deretter.
      let sgn = 1;
      if (ax[2] < 0) {
        ax = ax.map((x) => -x);
        sgn = -1;
      }
      const L = 1.18;
      pen.polyline([ax.map((x) => -1.15 * x), ax.map((x) => L * x)], { color: NET, width: 2.6 });
      // Buepil om aksen nær toppen, i den retningen boka er dreid.
      const u = norm(Math.abs(ax[0]) < 0.9 ? [1 - ax[0] * ax[0], -ax[0] * ax[1], -ax[0] * ax[2]] : [-ax[1] * ax[0], 1 - ax[1] * ax[1], -ax[1] * ax[2]]);
      const v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
      const pts = [];
      const N = 24;
      const r = 0.22;
      for (let i = 0; i <= N; i++) {
        const th = sgn * (0.3 + (1.5 * Math.PI * i) / N);
        pts.push([0, 1, 2].map((k) => -0.95 * ax[k] + r * (Math.cos(th) * u[k] + Math.sin(th) * v[k])));
      }
      pen.polyline(pts.slice(0, -2), { color: NET, width: 2 });
      pen.arrow(pts[N - 3], pts[N], NET, 2);
    }

    // Boka.
    let book = "";
    for (let a = 0; a < 3; a++) {
      for (const sg of [1, -1]) {
        const nrm = e[a].map((c) => sg * c);
        if (dot(nrm, VIEW) >= 0) continue;
        const corner = (pb, pc, scl = [1, 1, 1], off = [0, 0, 0]) => {
          const bb = (a + 1) % 3;
          const cc = (a + 2) % 3;
          const v = [0, 0, 0];
          v[a] = sg * HALF[a];
          v[bb] = pb * HALF[bb] * scl[bb] + off[bb];
          v[cc] = pc * HALF[cc] * scl[cc] + off[cc];
          return P(apply(M, v));
        };
        const t = tone(nrm, LIGHT);
        let base = "var(--solid-paper)";
        if (a === 2) base = COVER; // omslaget, foran og bak
        if (a === 0 && sg < 0) base = SPINE; // ryggen
        book += face([corner(1, 1), corner(-1, 1), corner(-1, -1), corner(1, -1)], shade(base, t), shade(base, 3), 0.8);
        if (a === 2 && sg > 0) {
          // Tittelfeltet på forsida, nær den øvre kanten (+akse 2).
          const sc = [0.62, 0.2, 1];
          const off = [0.08, 0.3, 0];
          book += face([corner(1, 1, sc, off), corner(-1, 1, sc, off), corner(-1, -1, sc, off), corner(1, -1, sc, off)], shade(LABEL_STRIP, t), shade(LABEL_STRIP, 3), 0.6);
        }
      }
    }

    // Steget øverst til venstre.
    let head = "";
    const eps = state.deg;
    if (state.done) {
      const tr = M[0][0] + M[1][1] + M[2][2];
      const ang = (Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2))) * 180) / Math.PI;
      head = `Fire dreininger på ${eps}°: igjen ${nb(ang)}°`;
    } else if (active >= 0) {
      const st = STEPS[active];
      head = `${active + 1}: ${st.name}, ${st.sign > 0 ? "+" : "−"}${eps}°`;
    } else if (state.t > 0) {
      const k = Math.min(3, Math.floor(state.t / (TURN + GAP)));
      head = `${k + 1}: ${STEPS[k].name}, ${STEPS[k].sign > 0 ? "+" : "−"}${eps}°`;
    } else {
      head = "Startstillingen";
    }
    void frac;
    const headSvg = `<text x="10" y="18" dominant-baseline="middle" style="font-family:var(--font-mono);font-size:var(--text-sm);font-weight:700;fill:${state.done ? NET : "var(--fg)"};${HALO}">${head}</text>`;

    const aria = state.done
      ? `Etter fire dreininger på ${eps} grader ligger boka dreid ${nb(
          (Math.acos(Math.max(-1, Math.min(1, (M[0][0] + M[1][1] + M[2][2] - 1) / 2))) * 180) / Math.PI,
        )} grader i forhold til startstillingen.`
      : "En bok som dreies om x-aksen og y-aksen.";
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P1(w)} ${P1(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;overflow:visible">${ghost}${pen.svg(book)}${labels}${netLabel}${headSvg}</svg>`;
  }

  let last = null;
  let raf = 0;
  function loop() {
    cancelAnimationFrame(raf);
    last = null;
    const tick = (now) => {
      if (signal.aborted || !state.playing) return;
      if (last !== null) {
        const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
        state.t += dt;
      }
      last = now;
      if (state.t >= total()) {
        state.t = total();
        state.playing = false;
        state.done = true;
        sync();
        render();
        return;
      }
      render();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  signal.addEventListener("abort", () => cancelAnimationFrame(raf));

  onResize(render);
  render();
}
