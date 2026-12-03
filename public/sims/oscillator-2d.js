/**
 * Todimensjonal oscillator: en partikkel i brønnen V = ½mω²(x² + y²), sett ovenfra.
 * Energiene er E = ħω(n_x + n_y + 1), med egenfunksjonene ψ_{n_x n_y} = ψ_{n_x}(x)ψ_{n_y}(y).
 * Nivået 2ħω har to egenfunksjoner, ψ₁₀ og ψ₀₁; nivået 3ħω har tre.
 *
 * Tilstanden er halvt i ħω og halvt i 2ħω:
 *   Ψ = (1/√2)ψ₀₀e^(−iωt) + (1/√2)(aψ₁₀ + bψ₀₁)e^(−2iωt),
 * med (a, b) = (1, 0) «Langs x», (1, 1)/√2 «På skrå» og (1, i)/√2 «Rundt».
 * «Mål energien» gir ħω eller 2ħω med sannsynlighet ½ hver. Etter ħω er tilstanden
 * ψ₀₀; etter 2ħω er den aψ₁₀ + bψ₀₁, den samme kombinasjonen som før, normert.
 *
 * Venstre: |Ψ(x,y,t)|² som tetthetsbilde i aksentfargen, svake sirkler der V er
 * konstant. Høyre: nivåene ħω, 2ħω og 3ħω, hver med egenfunksjonene sine som små
 * tetthetsbilder; en egenfunksjon tilstanden ikke har noen del i, er svak, og 3ħω er
 * alltid svakt. Etter en måling er det målte nivået merket.
 * Enheter: ħ = m = ω = 1. Tida går så én periode 2π/ω tar tre sekunder.
 *
 * Kontrakt: default-eksportert init(api), api = { ctx, controls, getSize, onResize,
 * signal }. Fargene er sidens CSS-variabler, så figuren bytter tema.
 */
const SPEED = (2 * Math.PI) / 3; // ωt per sekund
const R = 3.4; // tegner x, y ∈ [−R, R]
const G = 110; // punkter per side i tetthetsbildet
const PI4 = Math.pow(Math.PI, -0.25);
const h0 = (x) => PI4 * Math.exp(-0.5 * x * x);
const h1 = (x) => PI4 * Math.SQRT2 * x * Math.exp(-0.5 * x * x);
const h2 = (x) => (PI4 * (2 * x * x - 1) * Math.exp(-0.5 * x * x)) / Math.SQRT2;
const H = [h0, h1, h2];

const PRESETS = {
  x: { label: "Langs x", a: [1, 0], b: [0, 0] },
  skra: { label: "På skrå", a: [Math.SQRT1_2, 0], b: [Math.SQRT1_2, 0] },
  rundt: { label: "Rundt", a: [Math.SQRT1_2, 0], b: [0, Math.SQRT1_2] },
};

export const usesMath = true;

export default function init({ ctx, controls, getSize, onResize, signal, mathLabels, tex }) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduced;
  let preset = "skra";
  let measured = 0; // 0: ikke målt, 1: ħω, 2: 2ħω
  let t = 0; // ωt

  // Tilstanden som koeffisienter [re, im] på ψ₀₀, ψ₁₀, ψ₀₁ ved t = 0
  function coeffs() {
    const p = PRESETS[preset];
    const s = Math.SQRT1_2;
    if (measured === 1) return { c00: [1, 0], a: [0, 0], b: [0, 0] };
    if (measured === 2) return { c00: [0, 0], a: p.a, b: p.b };
    return { c00: [s, 0], a: [s * p.a[0], s * p.a[1]], b: [s * p.b[0], s * p.b[1]] };
  }

  // tetthetsbilde på G × G punkter
  const gx = new Float64Array(G);
  for (let i = 0; i < G; i++) gx[i] = -R + (2 * R * (i + 0.5)) / G;
  const H0 = gx.map(h0);
  const H1 = gx.map(h1);
  const rho = new Float64Array(G * G);
  function density(tt) {
    const c = coeffs();
    // fasefaktorer e^(−iωt) og e^(−2iωt)
    const e1 = [Math.cos(tt), -Math.sin(tt)];
    const e2 = [Math.cos(2 * tt), -Math.sin(2 * tt)];
    const m = (u, v) => [u[0] * v[0] - u[1] * v[1], u[0] * v[1] + u[1] * v[0]];
    const C0 = m(c.c00, e1);
    const A = m(c.a, e2);
    const B = m(c.b, e2);
    let max = 0;
    for (let j = 0; j < G; j++) {
      for (let i = 0; i < G; i++) {
        const f00 = H0[i] * H0[j];
        const f10 = H1[i] * H0[j];
        const f01 = H0[i] * H1[j];
        const re = C0[0] * f00 + A[0] * f10 + B[0] * f01;
        const im = C0[1] * f00 + A[1] * f10 + B[1] * f01;
        const r = re * re + im * im;
        rho[j * G + i] = r;
        if (r > max) max = r;
      }
    }
    return max;
  }
  // fast fargeskala per tilstand: største tetthet over en periode
  let scale = 1;
  function rescale() {
    let mx = 0;
    for (let k = 0; k < 24; k++) mx = Math.max(mx, density((2 * Math.PI * k) / 24));
    scale = mx || 1;
  }

  // ── kontroller ──────────────────────────────────────────────────────────────
  function makeBtn(text, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.innerHTML = text;
    b.addEventListener("click", onClick, { signal });
    return b;
  }
  const presetBtns = {};
  for (const key of Object.keys(PRESETS)) {
    presetBtns[key] = makeBtn(PRESETS[key].label.replace(/ x$/, ` ${tex("x")}`), () => {
      preset = key;
      prepare();
    });
  }
  function syncPresets() {
    for (const key of Object.keys(PRESETS)) presetBtns[key].setAttribute("aria-pressed", String(key === preset));
  }
  function prepare() {
    measured = 0;
    t = 0;
    syncPresets();
    rescale();
    draw();
  }
  const measureBtn = makeBtn("Mål energien", () => {
    if (!measured) measured = Math.random() < 0.5 ? 1 : 2;
    rescale();
    draw();
  });
  const againBtn = makeBtn("Forbered på nytt", () => prepare());
  const playBtn = makeBtn(playing ? "Pause" : "Spill av", () => {
    playing = !playing;
    playBtn.textContent = playing ? "Pause" : "Spill av";
    if (playing) start();
  });
  controls.append(presetBtns.x, presetBtns.skra, presetBtns.rundt, measureBtn, againBtn, playBtn);

  // ── animasjon ───────────────────────────────────────────────────────────────
  let raf = 0;
  let last = 0;
  function start() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (playing) t += SPEED * dt;
    draw();
    if (playing) raf = requestAnimationFrame(frame);
  }
  signal.addEventListener("abort", () => cancelAnimationFrame(raf));

  // ── tegning ─────────────────────────────────────────────────────────────────
  const cssVar = (name, fallback) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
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
  function paintImage(rgb, values, max) {
    const d = idata.data;
    for (let j = 0; j < G; j++) {
      for (let i = 0; i < G; i++) {
        const k = ((G - 1 - j) * G + i) * 4; // y opp
        const a = Math.min(1, values[j * G + i] / max);
        d[k] = rgb[0];
        d[k + 1] = rgb[1];
        d[k + 2] = rgb[2];
        d[k + 3] = Math.round(255 * Math.pow(a, 0.8));
      }
    }
    ictx.putImageData(idata, 0, 0);
  }

  // små tetthetsbilder av egenfunksjonene på nivåene
  const T = 40;
  const thumbs = {};
  function thumb(nx, ny, rgb) {
    const key = `${nx}${ny}`;
    let c = thumbs[key];
    if (!c) {
      c = document.createElement("canvas");
      c.width = c.height = T;
      thumbs[key] = c;
    }
    const tc = c.getContext("2d");
    const id = tc.createImageData(T, T);
    let max = 0;
    const v = new Float64Array(T * T);
    for (let j = 0; j < T; j++) {
      for (let i = 0; i < T; i++) {
        const x = -R + (2 * R * (i + 0.5)) / T;
        const y = -R + (2 * R * (j + 0.5)) / T;
        const f = H[nx](x) * H[ny](y);
        v[j * T + i] = f * f;
        if (f * f > max) max = f * f;
      }
    }
    for (let j = 0; j < T; j++) {
      for (let i = 0; i < T; i++) {
        const k = ((T - 1 - j) * T + i) * 4;
        id.data[k] = rgb[0];
        id.data[k + 1] = rgb[1];
        id.data[k + 2] = rgb[2];
        id.data[k + 3] = Math.round(255 * Math.pow(v[j * T + i] / max, 0.8));
      }
    }
    tc.putImageData(id, 0, 0);
    return c;
  }

  function draw() {
    const { w, h } = getSize();
    if (w < 80 || h < 80) return;
    ctx.clearRect(0, 0, w, h);
    mathLabels.clear();
    const math = (x, y, s, color, anchor = "middle", size = 13) => mathLabels.add(x, y, s, { color, anchor, size, halo: true });
    // Gjennomsiktig farge for de svake nivåene og tilstandene, som linjene under dem.
    const faded = (color, a) => (a >= 1 ? color : `color-mix(in srgb, ${color} ${Math.round(a * 100)}%, transparent)`);
    const accent = cssVar("--accent", "#9b2d6f");
    const muted = cssVar("--muted", "#6b7280");
    const border = cssVar("--border", "#d0d5dc");
    const strong = cssVar("--border-strong", "#b0b7c1");
    const mono = cssVar("--font-mono", "ui-monospace, monospace");
    const rgb = rgbOf(accent);

    // Ovenfrabildet og nivåene side om side på brede lerreter, nivåene under på smale.
    const pad = 10;
    const stacked = w < 480;
    const ladW = stacked ? w - 2 * pad : Math.max(170, Math.min(240, 0.38 * w));
    const S = stacked
      ? Math.min(w - 2 * pad, h - 240)
      : Math.min(h - 2 * pad, w - ladW - 3 * pad); // sida i ovenfrabildet
    const sx0 = stacked ? (w - S) / 2 : pad;
    const sy0 = pad;
    const cx = sx0 + S / 2;
    const cy = sy0 + S / 2;
    const k = S / (2 * R);

    // sirkler der V er konstant, og aksene
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    for (const v of [0.5, 2, 4.5]) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.sqrt(2 * v) * k, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(sx0, cy);
    ctx.lineTo(sx0 + S, cy);
    ctx.moveTo(cx, sy0 + S);
    ctx.lineTo(cx, sy0);
    ctx.stroke();

    // |Ψ(x, y, t)|²
    density(t);
    paintImage(rgb, rho, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, sx0, sy0, S, S);

    math(sx0 + S - 2, cy + 11, "x", muted, "end");
    math(cx + 6, sy0 + 8, "y", muted, "start");

    // ── nivåene ──
    const lx0 = stacked ? pad : sx0 + S + 2 * pad;
    const lx1 = w - pad;
    const yTop = stacked ? sy0 + S + 26 : sy0 + 16;
    const yBot = stacked ? h - 18 : sy0 + S - 18;
    const ly = (e) => yBot - ((e - 1) / 2) * (yBot - yTop - 40);
    const tw = Math.max(22, Math.min(stacked ? 34 : 48, (lx1 - lx0 - 40) / 3.3));
    const c = coeffs();
    const present = {
      "00": Math.hypot(...c.c00) > 0,
      "10": Math.hypot(...c.a) > 0,
      "01": Math.hypot(...c.b) > 0,
    };
    const levels = [
      { e: 1, lab: "\\hbar\\omega", st: [[0, 0]] },
      { e: 2, lab: "2\\hbar\\omega", st: [[1, 0], [0, 1]] },
      { e: 3, lab: "3\\hbar\\omega", st: [[2, 0], [1, 1], [0, 2]] },
    ];
    for (const L of levels) {
      const y = ly(L.e);
      const hit = measured === L.e;
      ctx.strokeStyle = hit ? accent : strong;
      ctx.lineWidth = hit ? 2.5 : 1.5;
      ctx.globalAlpha = L.e === 3 ? 0.5 : 1;
      ctx.beginPath();
      ctx.moveTo(lx0, y);
      ctx.lineTo(lx1, y);
      ctx.stroke();
      const levelAlpha = L.e === 3 ? 0.5 : 1;
      math(lx0, y + 11, L.lab, faded(hit ? accent : muted, levelAlpha), "start");
      if (hit) {
        ctx.font = `12px ${mono}`;
        ctx.textBaseline = "middle";
        ctx.fillStyle = accent;
        ctx.textAlign = "right";
        ctx.fillText("målt", lx1, y + 11);
      }
      // egenfunksjonene på nivået
      L.st.forEach(([nx, ny], i) => {
        const tx = lx0 + 36 + i * (tw + 6);
        const key = `${nx}${ny}`;
        const on = L.e < 3 && present[key];
        ctx.globalAlpha = on ? 1 : 0.28;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.strokeRect(tx, y - tw - 3, tw, tw);
        ctx.drawImage(thumb(nx, ny, rgb), tx, y - tw - 3, tw, tw);
        math(tx + tw / 2, y + 11, `\\psi_{${nx}${ny}}`, faded(muted, on ? 1 : 0.28), "middle", 12);
      });
      ctx.globalAlpha = 1;
    }
    math(lx0, yTop - 10, "E", muted, "start");
  }

  syncPresets();
  rescale();
  onResize(draw);
  draw();
  if (playing) start();
}
