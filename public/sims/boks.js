/**
 * Partikkel i en boks: et elektron i en boks som er 1 nm bred, med uendelig høye
 * vegger. Tilstanden er en blanding av de to laveste nivåene,
 *   Ψ(x,t) = c₁ψ₁(x)e^(−iE₁t/ħ) + c₂ψ₂(x)e^(−iE₂t/ħ),  ψ_n = √(2/L) sin(nπx/L),
 * med c₁ = √(1 − |c₂|²) og c₂ reelle og ikke-negative ved t = 0.
 *
 * Boksen: |Ψ(x,t)|² som fylt kurve, ⟨x⟩ som oransje trekant på gulvet og tida
 * øverst til høyre. Energistigen: nivåene E₁, E₂, E₃ (E_n = n²E₁, E₁ = 0,376 eV).
 * På E₁ og E₂ står en viser som er tallet c_n e^(−iE_n t/ħ) i det komplekse
 * planet (reell akse mot høyre, imaginær opp): lengden er |c_n|, og viseren går
 * med klokka med vinkelfarten E_n/ħ fra klokka tre. Ved siden av viseren er en
 * liten skisse av ψ_n, positiv over nivålinja og negativ under. E₃ er tegnet
 * svakt, uten viser: tilstanden har ingen del i den.
 * Tida går 1 fs per sekund: E₁-viseren bruker h/E₁ = 11,0 s på en runde,
 * E₂-viseren 2,75 s, og tettheten svinger fram og tilbake på h/(E₂ − E₁) = 3,67 s.
 *
 * Kontrakt: default-eksportert init(api), api = { ctx, controls, getSize,
 * onResize, signal }. Fargene er sidens CSS-variabler, så figuren bytter tema.
 */
const T1 = 10.998; // h/E₁ i fs for L = 1 nm
const ELEV = [0.376, 1.504, 3.384]; // E₁, E₂, E₃ i eV
const NS = 220; // punkter langs boksen

export default function init({ ctx, controls, getSize, onResize, signal }) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduced;
  let t = 0; // fs
  let w2 = 0.5; // |c₂|²
  const amps = () => [Math.sqrt(1 - w2), Math.sqrt(w2)];
  const phase = (k) => (2 * Math.PI * (k + 1) ** 2 * t) / T1; // E_n t/ħ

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
  sInput.setAttribute("aria-label", "Andelen av nivå 2 i tilstanden, |c₂|²");
  sLabel.append(sOut, sInput);
  sInput.addEventListener(
    "input",
    () => {
      w2 = Number(sInput.value);
      sOut.textContent = nb(w2);
      t = 0;
      draw();
    },
    { signal },
  );

  const playBtn = document.createElement("button");
  playBtn.type = "button";
  playBtn.className = "sim-btn";
  playBtn.textContent = playing ? "Pause" : "Spill av";
  playBtn.addEventListener(
    "click",
    () => {
      playing = !playing;
      playBtn.textContent = playing ? "Pause" : "Spill av";
      if (playing) start();
    },
    { signal },
  );
  controls.append(sLabel, playBtn);

  // ── animasjon ───────────────────────────────────────────────────────────────
  let raf = 0;
  let last = 0;
  function start() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(step);
  }
  function step(now) {
    raf = 0;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (playing) t += dt; // 1 fs per sekund
    draw();
    if (playing) raf = requestAnimationFrame(step);
  }
  signal.addEventListener("abort", () => cancelAnimationFrame(raf));

  // ── tegning ─────────────────────────────────────────────────────────────────
  const cssVar = (name, fallback) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

  // "E_1" tegnes som E med 1 senket i mindre skrift.
  const subFont = (i, size, family) => `${i % 2 ? Math.round(size * 0.75) : size}px ${family}`;
  function subWidth(text, size, family) {
    let width = 0;
    text.split(/_(\S)/).forEach((p, i) => {
      ctx.font = subFont(i, size, family);
      width += ctx.measureText(p).width;
    });
    ctx.font = subFont(0, size, family);
    return width;
  }
  function subText(text, x, y, size, family) {
    let cx = x;
    text.split(/_(\S)/).forEach((p, i) => {
      ctx.font = subFont(i, size, family);
      ctx.fillText(p, cx, i % 2 ? y + 0.3 * size : y);
      cx += ctx.measureText(p).width;
    });
    ctx.font = subFont(0, size, family);
  }

  const RHO_MAX = 3.15; // største |Ψ|² (i enheter 1/L) som får plass

  function draw() {
    const { w, h } = getSize();
    if (w < 80 || h < 80) return;
    ctx.clearRect(0, 0, w, h);
    const accent = cssVar("--accent", "#9b2d6f");
    const orange = cssVar("--orange", "#c2410c");
    const muted = cssVar("--muted", "#6b7280");
    const border = cssVar("--border", "#d0d5dc");
    const strong = cssVar("--border-strong", "#b0b7c1");
    const bg = cssVar("--canvas-bg", cssVar("--bg-elevated", "#ffffff"));
    const mono = cssVar("--font-mono", "ui-monospace, monospace");
    const a = amps();

    // Boksen og energistigen side om side på brede lerreter, boksen over stigen på
    // smale, så boksen får hele bredden på en telefon.
    const pad = 10;
    const hatch = 6;
    const stacked = w < 480;
    const ladW = stacked ? w - 2 * pad : Math.min(270, 0.4 * w);
    const bx0 = pad + hatch;
    const bx1 = stacked ? w - pad - hatch : w - pad - ladW - 24 - hatch;
    const yT = 26;
    const yF = stacked ? Math.round(0.5 * h) : h - 30;
    const lx0 = stacked ? pad + 6 : bx1 + hatch + 24; // energiaksen
    const lx1 = w - pad;
    const lyT = stacked ? yF + 44 : yT;
    const lyB = stacked ? h - 10 : yF;

    // ── boksen ──
    ctx.lineCap = "butt";
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    for (const [xa, xb] of [
      [bx0 - hatch, bx0],
      [bx1, bx1 + hatch],
    ]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(xa, yT, xb - xa, yF - yT + 4);
      ctx.clip();
      for (let y = yT - hatch; y < yF + 10; y += 7) {
        ctx.beginPath();
        ctx.moveTo(xa, y + hatch);
        ctx.lineTo(xb, y);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.strokeStyle = strong;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(bx0, yT);
    ctx.lineTo(bx0, yF);
    ctx.lineTo(bx1, yF);
    ctx.lineTo(bx1, yT);
    ctx.stroke();

    // |Ψ(x,t)|² og ⟨x⟩
    const ph = [phase(0), phase(1)];
    const pts = [];
    let sum = 0;
    let sumx = 0;
    for (let i = 0; i <= NS; i++) {
      const x = i / NS;
      let re = 0;
      let im = 0;
      for (let k = 0; k < 2; k++) {
        const s = a[k] * Math.SQRT2 * Math.sin((k + 1) * Math.PI * x);
        re += s * Math.cos(ph[k]);
        im -= s * Math.sin(ph[k]);
      }
      const rho = re * re + im * im;
      pts.push(rho);
      sum += rho;
      sumx += x * rho;
    }
    const meanX = sumx / sum;
    const px = (x) => bx0 + x * (bx1 - bx0);
    const py = (rho) => yF - (rho / RHO_MAX) * (yF - yT - 22);
    ctx.beginPath();
    ctx.moveTo(px(0), yF);
    pts.forEach((rho, i) => ctx.lineTo(px(i / NS), py(rho)));
    ctx.lineTo(px(1), yF);
    ctx.closePath();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.28;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach((rho, i) => (i ? ctx.lineTo(px(i / NS), py(rho)) : ctx.moveTo(px(0), py(rho))));
    ctx.stroke();

    const mx = px(meanX);
    ctx.fillStyle = orange;
    ctx.beginPath();
    ctx.moveTo(mx, yF - 9);
    ctx.lineTo(mx - 6, yF + 1);
    ctx.lineTo(mx + 6, yF + 1);
    ctx.closePath();
    ctx.fill();

    ctx.font = `12px ${mono}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText("⟨x⟩", mx, yF + 15);
    ctx.fillStyle = muted;
    ctx.textAlign = "left";
    ctx.fillText("0", bx0 - 3, yF + 15);
    ctx.textAlign = "right";
    ctx.fillText("L", bx1 + 3, yF + 15);
    ctx.textAlign = "left";
    ctx.fillStyle = accent;
    ctx.fillText("|Ψ(x,t)|²", bx0 + 7, yT + 9);
    ctx.fillStyle = muted;
    ctx.textAlign = "right";
    ctx.fillText(`t = ${nb(t, 1)} fs`, bx1 - 6, yT + 9);
    ctx.textAlign = "left";

    // ── energistigen ──
    const EMAX = 10.4; // i enheter av E₁
    const ly = (e) => lyB - (e / EMAX) * (lyB - lyT);
    ctx.strokeStyle = strong;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lx0, lyB);
    ctx.lineTo(lx0, lyT + 2);
    ctx.stroke();
    ctx.fillStyle = strong;
    ctx.beginPath();
    ctx.moveTo(lx0, lyT - 4);
    ctx.lineTo(lx0 - 4, lyT + 4);
    ctx.lineTo(lx0 + 4, lyT + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = muted;
    ctx.fillText("E", lx0 + 8, lyT + 2);

    // Viseren har radius R; skissen av ψ_n står mellom viseren og merkelappen.
    const R = Math.max(10, Math.min(16, (ly(1) - ly(4)) / 3.2));
    const cx = lx0 + 10 + R;
    const skX0 = cx + R + 12;
    const skW = Math.min(64, Math.max(40, (lx1 - skX0) * 0.32));
    const skA = Math.min(R * 0.9, 13);

    for (let k = 0; k < 3; k++) {
      const y = ly((k + 1) ** 2);
      const faint = k === 2;
      ctx.globalAlpha = faint ? 0.5 : 1;
      ctx.strokeStyle = strong;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx0, y);
      ctx.lineTo(lx1, y);
      ctx.stroke();

      // skissen av ψ_n: én kurve over nivålinja der ψ_n er positiv, under der den er negativ
      ctx.strokeStyle = muted;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const yy = y - skA * Math.sin((k + 1) * Math.PI * u);
        if (i) ctx.lineTo(skX0 + u * skW, yy);
        else ctx.moveTo(skX0, yy);
      }
      ctx.stroke();
      ctx.font = `11px ${mono}`;
      ctx.fillStyle = muted;
      ctx.textAlign = "left";
      subText(`ψ_${k + 1}`, skX0 + skW + 5, y + 8, 11, mono);

      // merkelapp over linja, høyrejustert
      const lab = `E_${k + 1} = ${nb(ELEV[k])} eV`;
      const lw = subWidth(lab, 12, mono);
      ctx.fillStyle = bg;
      ctx.fillRect(lx1 - lw - 3, y - 17, lw + 3, 15);
      ctx.fillStyle = muted;
      subText(lab, lx1 - lw, y - 9, 12, mono);

      // viseren c_n e^(−iE_n t/ħ)
      if (!faint) {
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(cx, y, R, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = border;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (a[k] > 0.01) {
          const ang = ph[k]; // med klokka fra klokka tre (y peker ned på lerretet)
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2.5;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(cx, y);
          ctx.lineTo(cx + a[k] * R * Math.cos(ang), y + a[k] * R * Math.sin(ang));
          ctx.stroke();
          ctx.lineCap = "butt";
        }
        ctx.fillStyle = a[k] > 0.01 ? accent : border;
        ctx.beginPath();
        ctx.arc(cx, y, 2, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  onResize(draw);
  draw();
  if (playing) start();
}
