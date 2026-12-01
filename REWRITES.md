# Module rewrites

Every module in this guide is to be rewritten from a blank page, the way TFE4146 module 01
«Energibånd og ladningsbærere» was rewritten in October 2026. The old modules read like
encyclopedia articles: they went straight through the topic and stated things instead of
explaining them. Editing them sentence by sentence did not fix that. This file tracks which
modules have been rewritten and which remain.

## How a rewrite is done

Follow `WRITING.md` §9 in the framework repo (with §2, how a module teaches): start from a blank
page, build intuition before the math with sims and figures designed alongside the text, have an
independent agent review the draft, and show the maintainer the new module side by side with the
current one. Nothing is committed until the maintainer approves it.

Statuses: **to rewrite**, **in review** (a draft exists outside this repo and is with the
maintainer), **rewritten** (approved and committed).

## Status

| Module | Status | Notes |
|---|---|---|
| 01 Repetisjon og postulater | rewritten | Approved after round 2 (2026-11-29). Opens on an electron in a 1 nm box; two sims («Partikkel i en boks», «Tjue like bokser»); the history (blackbody radiation, the photoelectric effect, Compton, Bohr) is cut as prerequisite from TFY4215, with its course.yaml entries, and the Bohr entries moved to «Dreieimpuls». Exam text in every section. |
| 02 Tidsutvikling, måling og impulsrommet | rewritten | Approved after round 1 (2026-11-29). Opens on a wave packet and a classical ball in a harmonic and an x⁴ well; three sims («Bølgepakke og kule», «Todimensjonal oscillator», «Posisjon og impuls»). Ehrenfest and δ-normalisation are taught here, since TFY4215 is now «Modern Physics». Compatible observables are left out (not in the week-2 notes); the glossary entry moved to «Dreieimpuls», «Egenrom» to «Diracnotasjon og representasjoner». The 2022-des 1g key is derived (no published solution). Exam text in every section. |
| 03 Diracnotasjon og representasjoner | rewritten | Approved after round 1 (2026-11-29). Opens on the box state (ψ₁ + ψ₂)/√2 written three ways (c₁ = c₂ = 1/√2, Ψ(x), Φ(p)); two sims («Tilstanden som en pil», «Fra celler til posisjoner»). Matrix mechanics (Ø10.4) is left out: the week-3 notes stop at the momentum representation. «Matrisemekanikk» left the glossary; «Egenrom» moved to «Tidsutvikling, måling og impulsrommet». The state is written \|Ψ⟩ with Ψ(x) = ⟨x\|Ψ⟩. Exam text in every section. |
| 04 Harmonisk oscillator | rewritten | Approved after round 1 (2026-11-30). Opens on a 100 g weight on a spring and answers it with a coherent state at the end (about 5·10²⁹ quanta, width 7·10⁻¹⁸ m). The ladder operators come from the classical phase plane, mωx + ip (figure, not in the notes); two sims («Stigeoperatorene», «Oscillatoren i tid») and a figure of the ladder ending at a\|0⟩ = 0. The Schrödinger and Heisenberg pictures are taught here (the week-4 notes hold them). The narrow packet in the time sim is from set 4. Exam tasks 2024-des 2 a, d and 2025-aug-kont 3 a–d; the official 3d key has the wrong sign, and the solution says so. 2022-des 5 a–b is dropped (overlaps 3 b). Exam text in every section. |
| 05 Dreieimpuls | rewritten | Approved after round 1 (2026-12-01). Opens on an electron in a 2p state: \|L\| = √2ħ, yet L_z is only −ħ, 0 or ħ, and spin gives ±ħ/2. The commutator [L_x, L_y] = iħL_z comes from four small turns of a book (sim «Fire små dreininger», not in the notes, which only say «try it with a book»); two more sims («Stigen må lukke seg», «Radiallikningen for hydrogen») and a figure of e^{imφ} round a ring (m = 2 joins, m = 3/2 does not). l ≤ n − 1 is shown as the level lying above the bottom of the l-well; the series solution is one sentence (the notes skip it). The old J_x measurement histogram (Wigner d) is dropped. Exam tasks 2025-des 1 a, 1 p, 2 d and 2023-des 5 b–d; 2025-des 1 r is left out, since its official key has the wrong sign. The turning angle is α (ε_ijk follows). TFY4345's solid-body helpers _solid.js and _painter.js are copied in unchanged. Exam text in every section. |
| 06 Spinn | to rewrite |  |
| 07 Identiske partikler og tredimensjonal boks | to rewrite | Approved restructure, on hold until the writing review is finished: split into 07 «Identiske partikler» and 08 «Tredimensjonal boks», which the syllabus lists as separate topics. An incremental rewrite from round 3 (not committed) is superseded; rewrite from scratch. |

When they are written: syllabus topics 9–13 get one module each.
