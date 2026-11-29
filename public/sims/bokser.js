/**
 * Tjue like bokser: tjue kopier av boksen fra «Partikkel i en boks» (elektron,
 * L = 1 nm), alle preparert i Ψ = c₁ψ₁ + c₂ψ₂ med c₁ = √(1 − |c₂|²) og c₂ reelle
 * ved t = 0. Hver kopi har sin egen tilstand Ψ = Σ c_n ψ_n e^(−iE_n t/ħ),
 * n = 1 … N, og alle deler den samme klokka.
 *
 * «Mål energien»: hver kopi får et nivå n trukket med sannsynlighet |c_n|² fra
 * sin egen tilstand, og tilstanden blir ψ_n. Et nytt trykk trekker fra den nye
 * tilstanden og gir derfor det samme nivået. Kopien viser måleverdien som E_n i
 * hjørnet. Under kopiene står måleverdiene fra den siste energimålingen, én kloss
 * per kopi på nivået sitt. Nivåene står like langt fra hverandre (aksen er ikke
 * lineær i energi). Den oransje trekanten under aksen er snittet av ⟨E⟩ over
 * kopiene slik de var før målingen (samme merke som ⟨x⟩ i «Partikkel i en boks»),
 * og den stiplede linja i aksentfargen er snittet av måleverdiene. Begge plasseres
 * med den samme aksen, n = √(E/E₁). Måleverdier over n = 24 står ytterst, merket «>24».
 *
 * «Mål posisjonen»: hver kopi får en posisjon x′ trukket fra sin |Ψ(x,t)|², og
 * tilstanden blir en smal normert gaussisk spiss med bredde σ = L/30 rundt x′,
 * minus speilbildene i veggene så den er null der, skrevet som Σ c_n ψ_n med c_n
 * fra numerisk integrasjon (N = 64 nivåer). En
 * prikk på gulvet merker x′. Mens noen kopi har mer enn de tre laveste nivåene i
 * seg, går tida 0,03 fs per sekund i stedet for 1 fs per sekund, ellers ville
 * spissen flyte ut på et brøkdels sekund.
 *
 * Kontrakt: default-eksportert init(api), api = { ctx, controls, getSize,
 * onResize, signal }. Fargene er sidens CSS-variabler.
 */
const T1 = 10.998; // h/E₁ i fs for L = 1 nm
const NC = 20; // antall kopier
const N = 64; // nivåer i hver kopi
const NQ = 400; // punkter for integrasjon og trekking av x′
const SIGMA = 1 / 30; // spissens bredde, i enheter av L
const NAX_SMALL = 4;
const NAX_BIG = 24;

export default function init({ ctx, controls, getSize, onResize, signal }) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduced;
  let t = 0; // fs, felles klokke
  let w2 = 0.5;

  // ψ_n(x_i)·√L på integrasjonsnettet
  const xq = Array.from({ length: NQ + 1 }, (_, i) => i / NQ);
  const SQ = Array.from({ length: N }, (_, k) => xq.map((x) => Math.SQRT2 * Math.sin((k + 1) * Math.PI * x)));
  const omega = Array.from({ length: N }, (_, k) => (2 * Math.PI * (k + 1) ** 2) / T1); // E_n/ħ i rad/fs

  // En kopi: c_n(t) = re[k] + i im[k] referert til t = 0, så c_n(t) = c_n(0)e^(−iω_n t).
  // nz holder indeksene med vekt, mark er siste måleverdi ({ kind: "E", n } eller { kind: "x", x }).
  const copies = Array.from({ length: NC }, () => ({ re: new Float64Array(N), im: new Float64Array(N), nz: [], mark: null }));

  function setState(cp, coef, tNow) {
    // coef = reelle koeffisienter ved tiden tNow; lagres referert til t = 0.
    cp.re.fill(0);
    cp.im.fill(0);
    cp.nz = [];
    for (let k = 0; k < N; k++) {
      if (!coef[k]) continue;
      const a = omega[k] * tNow;
      cp.re[k] = coef[k] * Math.cos(a);
      cp.im[k] = coef[k] * Math.sin(a);
      cp.nz.push(k);
    }
  }
  function weight(cp, k) {
    return cp.re[k] ** 2 + cp.im[k] ** 2;
  }
  function meanE(cp) {
    let s = 0;
    for (const k of cp.nz) s += weight(cp, k) * (k + 1) ** 2;
    return s; // i enheter av E₁
  }

  let round = null; // { out: [n…], before: ⟨E⟩ før målingen }
  let nAx = NAX_SMALL;
  let nAxShown = NAX_SMALL;

  function prepare() {
    t = 0;
    const coef = new Array(N).fill(0);
    coef[0] = Math.sqrt(1 - w2);
    coef[1] = Math.sqrt(w2);
    for (const cp of copies) {
      setState(cp, coef, 0);
      cp.mark = null;
    }
    round = null;
    nAx = NAX_SMALL;
  }
  prepare();
  nAxShown = nAx;

  function wide() {
    return copies.some((cp) => cp.nz.some((k) => k >= 3));
  }

  function measureEnergy() {
    const before = copies.reduce((s, cp) => s + meanE(cp), 0) / NC;
    const out = [];
    for (const cp of copies) {
      let r = Math.random();
      let n = cp.nz[cp.nz.length - 1];
      for (const k of cp.nz) {
        r -= weight(cp, k);
        if (r < 0) {
          n = k;
          break;
        }
      }
      const coef = new Array(N).fill(0);
      coef[n] = 1;
      setState(cp, coef, t);
      cp.mark = { kind: "E", n: n + 1 };
      out.push(n + 1);
    }
    round = { out, before };
    nAx = out.some((n) => n > NAX_SMALL) || before > NAX_SMALL ** 2 ? NAX_BIG : NAX_SMALL;
    flash = 1;
    start();
    draw();
  }

  function densityOn(cp, grid) {
    // |Ψ(x,t)|²·L på et nett av punkter (grid = array av x i [0, 1])
    const re = new Float64Array(grid.length);
    const im = new Float64Array(grid.length);
    for (const k of cp.nz) {
      const a = omega[k] * t;
      const cr = cp.re[k] * Math.cos(a) + cp.im[k] * Math.sin(a);
      const ci = cp.im[k] * Math.cos(a) - cp.re[k] * Math.sin(a);
      for (let i = 0; i < grid.length; i++) {
        const s = Math.SQRT2 * Math.sin((k + 1) * Math.PI * grid[i]);
        re[i] += cr * s;
        im[i] += ci * s;
      }
    }
    return Array.from(re, (r, i) => r * r + im[i] * im[i]);
  }

  function measurePosition() {
    for (const cp of copies) {
      const rho = densityOn(cp, xq);
      const tot = rho.reduce((s, v) => s + v, 0);
      let r = Math.random() * tot;
      let i = 0;
      while (i < NQ && (r -= rho[i]) > 0) i++;
      const x0 = Math.min(1, Math.max(0, (i + Math.random() - 0.5) / NQ));
      // spissen: gaussisk rundt x0, skrevet med ψ_1 … ψ_N
      // Amplituden er en gaussisk kurve (tettheten har bredde σ) minus speilbildene i begge veggene,
      // så spissen går til null ved veggene også når x0 ligger nær en av dem.
      const gauss = (u) => Math.exp(-(u * u) / (4 * SIGMA * SIGMA));
      const g = xq.map((x) => gauss(x - x0) - gauss(x + x0) - gauss(x - (2 - x0)));
      const coef = SQ.map((row) => row.reduce((s, v, j) => s + v * g[j], 0) / NQ);
      const norm = Math.sqrt(coef.reduce((s, c) => s + c * c, 0));
      setState(
        cp,
        coef.map((c) => (Math.abs(c / norm) < 1e-6 ? 0 : c / norm)),
        t,
      );
      cp.mark = { kind: "x", x: x0 };
    }
    round = null;
    nAx = NAX_BIG;
    start();
    draw();
  }

  // ── kontroller ──────────────────────────────────────────────────────────────
  const nb = (v, d = 2) => v.toFixed(d).replace(".", ",");
  const sLabel = document.createElement("label");
  sLabel.append("|c₂|² ");
  const sOut = document.createElement("output");
  sOut.textContent = nb(w2);
  const sInput = document.createElement("input");
  sInput.type = "range";
  sInput.min = "0";
  sInput.max = "1";
  sInput.step = "0.05";
  sInput.value = String(w2);
  sInput.setAttribute("aria-label", "Andelen av nivå 2 i tilstanden kopiene prepareres i, |c₂|²");
  sLabel.append(sOut, sInput);
  sInput.addEventListener(
    "input",
    () => {
      w2 = Number(sInput.value);
      sOut.textContent = nb(w2);
      prepare();
      start();
      draw();
    },
    { signal },
  );
  function button(text, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.textContent = text;
    b.addEventListener("click", onClick, { signal });
    return b;
  }
  const playBtn = button(playing ? "Pause" : "Spill av", () => {
    playing = !playing;
    playBtn.textContent = playing ? "Pause" : "Spill av";
    if (playing) start();
  });
  controls.append(
    sLabel,
    button("Mål energien", measureEnergy),
    button("Mål posisjonen", measurePosition),
    button("Forbered på nytt", () => {
      prepare();
      start();
      draw();
    }),
    playBtn,
  );

  // ── animasjon ───────────────────────────────────────────────────────────────
  let raf = 0;
  let last = 0;
  let flash = 0;
  function start() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(step);
  }
  function step(now) {
    raf = 0;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (playing) t += dt * (wide() ? 0.03 : 1);
    if (flash > 0) flash = Math.max(0, flash - dt / 0.6);
    if (nAxShown !== nAx) {
      const d = nAx - nAxShown;
      nAxShown = Math.abs(d) < 0.05 ? nAx : nAxShown + d * Math.min(1, dt * 8);
    }
    draw();
    if (playing || flash > 0 || nAxShown !== nAx) raf = requestAnimationFrame(step);
  }
  signal.addEventListener("abort", () => cancelAnimationFrame(raf));

  // ── tegning ─────────────────────────────────────────────────────────────────
  const cssVar = (name, fallback) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  const subFont = (i, size, family) => `${i % 2 ? Math.round(size * 0.75) : size}px ${family}`;
  function subWidth(text, size, family) {
    let width = 0;
    text.split(/_(\S+)/).forEach((p, i) => {
      ctx.font = subFont(i, size, family);
      width += ctx.measureText(p).width;
    });
    ctx.font = subFont(0, size, family);
    return width;
  }
  function subText(text, x, y, size, family) {
    let cx = x;
    text.split(/_(\S+)/).forEach((p, i) => {
      ctx.font = subFont(i, size, family);
      ctx.fillText(p, cx, i % 2 ? y + 0.3 * size : y);
      cx += ctx.measureText(p).width;
    });
    ctx.font = subFont(0, size, family);
  }

  const RHO_MAX = 3.3; // |Ψ|²·L som når taket i hver boks; spissene kuttes der

  function draw() {
    const { w, h } = getSize();
    if (w < 80 || h < 80) return;
    ctx.clearRect(0, 0, w, h);
    const accent = cssVar("--accent", "#9b2d6f");
    const orange = cssVar("--orange", "#c2410c");
    const muted = cssVar("--muted", "#6b7280");
    const fg = cssVar("--fg", "#111827");
    const strong = cssVar("--border-strong", "#b0b7c1");
    const border = cssVar("--border", "#d0d5dc");
    const mono = cssVar("--font-mono", "ui-monospace, monospace");

    const narrow = w < 480;
    const cols = narrow ? 4 : 5;
    const rows = NC / cols;
    const pad = 8;
    const gapX = narrow ? 8 : 14;
    const gapY = narrow ? 10 : 12;
    const histH = narrow ? 112 : 118;
    const gridH = h - histH - pad;
    const bw = (w - 2 * pad - (cols - 1) * gapX) / cols;
    const bh = (gridH - pad - (rows - 1) * gapY) / rows;
    const nsamp = Math.max(60, Math.round(bw * 2.5));
    const grid = Array.from({ length: nsamp + 1 }, (_, i) => i / nsamp);

    ctx.textBaseline = "middle";
    copies.forEach((cp, idx) => {
      const c = idx % cols;
      const r = Math.floor(idx / cols);
      const x0 = pad + c * (bw + gapX);
      const yT = pad + r * (bh + gapY);
      const yF = yT + bh;
      const px = (u) => x0 + 3 + u * (bw - 6);
      const py = (rho) => yF - (Math.min(rho, RHO_MAX) / RHO_MAX) * (bh - 4);

      // tettheten
      const rho = densityOn(cp, grid);
      ctx.beginPath();
      ctx.moveTo(px(0), yF);
      rho.forEach((v, i) => ctx.lineTo(px(i / nsamp), py(v)));
      ctx.lineTo(px(1), yF);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.3;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      rho.forEach((v, i) => (i ? ctx.lineTo(px(i / nsamp), py(v)) : ctx.moveTo(px(0), py(v))));
      ctx.stroke();

      // veggene og gulvet
      ctx.strokeStyle = strong;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(x0 + 1, yT);
      ctx.lineTo(x0 + 1, yF);
      ctx.lineTo(x0 + bw - 1, yF);
      ctx.lineTo(x0 + bw - 1, yT);
      ctx.stroke();

      // siste måleverdi
      if (cp.mark?.kind === "E") {
        const lab = `E_${cp.mark.n}`;
        const size = narrow ? 12 : 13;
        const lw = subWidth(lab, size, mono);
        ctx.fillStyle = flash > 0 ? accent : fg;
        ctx.textAlign = "left";
        subText(lab, x0 + bw - lw - 5, yT + 8, size, mono);
      } else if (cp.mark?.kind === "x") {
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(px(cp.mark.x), yF, 3.2, 0, 2 * Math.PI);
        ctx.fill();
      }
    });

    // ── måleverdiene fra siste energimåling ──
    const hx0 = pad + 16;
    const hx1 = w - pad - 6;
    const hyB = h - 30; // aksen
    const hyT = h - histH + 14;
    const nA = nAxShown;
    // nivå n står midt i sin kolonne; kolonnene er like brede
    const colW = (hx1 - hx0) / nA;
    const xn = (n) => hx0 + (n - 0.5) * colW; // n kan være et desimaltall (√(E/E₁))
    ctx.strokeStyle = strong;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hx0, hyB);
    ctx.lineTo(hx1, hyB);
    ctx.stroke();

    ctx.font = `11px ${mono}`;
    ctx.fillStyle = muted;
    ctx.textAlign = "center";
    const ticks = nAx === NAX_SMALL ? [1, 2, 3, 4] : narrow ? [1, 2, 3, 4, 8, 12, 16, 20, 24] : [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24];
    for (const n of ticks) {
      if (n > nA + 0.01) continue;
      const x = xn(n);
      ctx.strokeStyle = strong;
      ctx.beginPath();
      ctx.moveTo(x, hyB);
      ctx.lineTo(x, hyB + 4);
      ctx.stroke();
      ctx.fillStyle = muted;
      ctx.fillText(String(n), x, hyB + 21);
    }
    ctx.textAlign = "left";
    ctx.fillText("n", pad, hyB + 21);

    if (round) {
      const counts = new Array(NAX_BIG + 2).fill(0);
      for (const n of round.out) counts[Math.min(n, NAX_BIG + 1)] += 1;
      const blockH = Math.min(7, (hyB - hyT - 4) / NC);
      const blockW = Math.max(3, Math.min(30, colW - 4));
      ctx.fillStyle = accent;
      for (let n = 1; n <= NAX_BIG + 1; n++) {
        if (!counts[n]) continue;
        const x = n > NAX_BIG ? hx1 - blockW / 2 : xn(n);
        for (let j = 0; j < counts[n]; j++) {
          ctx.globalAlpha = 0.85;
          ctx.fillRect(x - blockW / 2, hyB - 2 - (j + 1) * blockH + 1, blockW, blockH - 1);
        }
      }
      ctx.globalAlpha = 1;
      // måleverdier over n = NAX_BIG står samlet ytterst, merket med «>24»
      if (counts[NAX_BIG + 1]) {
        ctx.font = `11px ${mono}`;
        ctx.fillStyle = muted;
        ctx.textAlign = "right";
        ctx.fillText(`>${NAX_BIG}`, hx1, hyB - 2 - counts[NAX_BIG + 1] * blockH - 8);
      }
      // snittet av måleverdiene: stiplet linje i aksentfargen
      const mean = round.out.reduce((s, n) => s + n * n, 0) / NC;
      const xs = xn(Math.min(nA + 0.5, Math.sqrt(mean)));
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.75;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(xs, hyB);
      ctx.lineTo(xs, hyT - 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = accent;
      ctx.font = `12px ${mono}`;
      ctx.textAlign = "left";
      ctx.fillText("snitt", xs + 5, hyT + 4);
    }

    // ⟨E⟩ for kopiene før målingen (eller nå, før første måling): oransje trekant under aksen,
    // det samme merket som ⟨x⟩ har i «Partikkel i en boks»
    const before = round ? round.before : copies.reduce((s, cp) => s + meanE(cp), 0) / NC;
    const xe = xn(Math.min(nA + 0.5, Math.sqrt(before)));
    ctx.fillStyle = orange;
    ctx.beginPath();
    ctx.moveTo(xe, hyB + 1);
    ctx.lineTo(xe - 6, hyB + 11);
    ctx.lineTo(xe + 6, hyB + 11);
    ctx.closePath();
    ctx.fill();
    ctx.font = `12px ${mono}`;
    ctx.textAlign = "left";
    ctx.fillText("⟨E⟩", xe + 8, hyB + 8);
  }

  onResize(draw);
  draw();
  if (playing) start();
}
