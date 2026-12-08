<div align="center">

<img src="docs/images/hero-banner.png" alt="USTHB Labo Virtuel 3D — Électrotechnique" width="100%" />

# ⚡ USTHB Virtual Lab 3D — Électrotechnique (TP ELT)

**Interactive 3D Electrical Engineering Virtual Lab for USTHB L2 Automatique & L2 Électrotechnique**  
*Practice all official TP1, TP2 & TP3 wiring exams safely in your browser — real AC/DC circuit physics, hover-to-glow 3D checklist, live 3-mode CRT, zero blown fuses.*

[![Live Demo](https://img.shields.io/badge/Live_Demo-usthb--virtual--lab.vercel.app-10b981?style=for-the-badge&logo=vercel&logoColor=white)](https://usthb-virtual-lab.vercel.app)
[![Sister Lab: TP ELN](https://img.shields.io/badge/Sister_Lab-TP_Électronique_3D-06b6d4?style=for-the-badge&logo=github&logoColor=white)](https://github.com/sismax01/usthb-eln-virtual-lab)
[![Illustrated Guide FR](https://img.shields.io/badge/Guide_PDF_(FR)-8_Pages_Illustrées-f59e0b?style=for-the-badge&logo=adobeacrobatreader&logoColor=white)](docs/Guide_Labo_3D_USTHB_FR.pdf)
[![License: MIT](https://img.shields.io/badge/License-MIT-3b82f6?style=for-the-badge)](LICENSE)

![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-R3F_%2B_Drei-000000?logo=threedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Engine Tests](https://img.shields.io/badge/Engine_Tests-10%2F10_Montages_Passing-22c55e)

</div>

---

## 🎯 The Problem It Solves

Every semester at **USTHB (Université des Sciences et de la Technologie Houari Boumediene)**, L2 Automatique and L2 Électrotechnique students prepare for practical wiring exams (**TP Électrotechnique**) with limited physical bench hours:
- You only touch the real instruments (Langlois Variac, MCP MS301/MS304, GANZ PDV, 3-phase REO source, 220V/24V transformer) a handful of times before exam day.
- One wrong cable (like wiring an ammeter in parallel or exceeding `10 V` on a short-circuit transformer test) trips the bench breaker or blows a fuse.
- Static 2D PDF diagrams don't build muscle memory for where physical terminals (`I*`, `V*`, `COM`, `10A`, `E/S`, `~1/~2`) sit on real lab equipment.

**USTHB Virtual Lab 3D — TP ELT** puts the exact USTHB lab bench directly in any PC or smartphone browser — **100% free, zero installation, smooth 60 FPS WebGL, and powered by a real Complex AC/DC Modified Nodal Analysis (MNA) solver** so *any* electrically equivalent wiring passes just like on a real bench.

---

## ✨ Key Features

- **17 Faithful 3D USTHB Lab Instruments:** Modeled directly from real lab hardware — Langlois ALT5A Variac, REO 3-Phase AC Source, MCP MS301 Ammeter (`A` & `10A` jacks), GANZ PDV Voltmeter, MCP MS304 & GANZ HEWa Wattmeters, `100 Ω` / `33 Ω` Rheostats, `3000 spires` Coil, `8 µF` Capacitor, `160 VA` `220V/24V` Transformer, Precision DC Variable Supply, TP2 Magnetic Core (`n1 = n2 = 300`, shunt `r = 10 Ω`, integrator `R = 10 kΩ`), and Dual-Trace Oscilloscope.
- **Hover-to-Glow 3D Checklist:** Hover any step in the sidebar checklist to pulse both target 3D sockets and draw an elevated glowing guide arc right on the bench.
- **Live 3-Mode TP2 Oscilloscope CRT:** Switch between **`vc(t)`**, **`vr(t)`**, and **`X-Y B(H)`** hysteresis loop modes with live voltage scaling and hysteresis loss calculation ($P_h = W_T \cdot f$).
- **Topology-Agnostic Validation (`Vérifier mon montage`):** Zero hardcoded wire pairs. Combines a **Union-Find Safety Graph** with a **Complex AC/DC Phasor MNA Solver** — any electrically equivalent wiring passes, while critical faults highlight the exact offending 3D cable(s) in bright red with **1-click `"Retirer ce câble"`** buttons.
- **Exam-Specific Traps & Official USTHB PDF Parity:** Catches direct short circuits, ammeters/wattmeter I-coils in parallel, unsafe Variac voltage (`> 10 V`) on transformer short-circuit tests, `10A` jack requirement on `A2`, reversed Wattmeter polarity (even on pure `C`), `Sortie → Entrée` ring convention in Triangle ($\Delta$), `Montage Aval` vs `Montage Amont` in DC resistance tests, and TP2 ground-loop shorts.
- **60 FPS Laptop-Cool 3D Engine:** Demand-driven rendering (`frameloop="demand"`), native WebGL `<BadgeSprite>` port labels (zero DOM reflows), lightweight `meshLambertMaterial` shading, zero `backdrop-blur`, framed `SISMAX` lab wall banner, and anti-clipping 2D A\* tabletop cable routing.

---

## 📚 Covered Curriculum (10 Official Montages · 19 Variants + Sandbox)

### 🔵 L2 Automatique & Tronc Commun (7 Core Exam Montages)
| # | Code | Montage | Variants / Key Formulas |
| :-: | :--- | :--- | :--- |
| 1 | `TP1-1` | **Monophasé : Charge simple** | `R (100 Ω)`, `L (3000 sp)`, `C (8 µF)` · $S = U I$, $P = U I \cos\varphi$, signed $Q$ |
| 2 | `TP1-2` | **Monophasé : Charges en série** | `RL`, `RC`, `LC (Bonus)`, `RLC` (same current $I$, $U = 50\text{ V}\sim$) |
| 3 | `TP1-3 • Bonus` | **Monophasé : Charges en parallèle** | `RL`, `RC`, `LC`, `RLC` (same voltage $U = 50\text{ V}\sim$) |
| 4 | `TP1-4` | **Triphasé : 2 Wattmètres — Étoile (Y)** | $3 \times R = 33\ \Omega$, $U = 20\text{ V}\sim$ · $P = W_1 + W_2$, $Q = \sqrt{3}(W_1 - W_2)$, $\cos\varphi = P/S$ |
| 5 | `TP1-5` | **Triphasé : 2 Wattmètres — Triangle ($\Delta$)** | $3 \times R = 33\ \Omega$, strict `Sortie → Entrée` ring ($S_1 \to E_2 \to S_2 \to E_3 \to S_3 \to E_1$) |
| 6 | `TP3-1` | **Transformateur : Essai à vide** | $160\text{ VA}$ · $U_{1n} = 220\text{ V} \to U_{20} = 24\text{ V}$, $m = U_{20}/U_{1n}$, $P_{10}$, $R_f$, $X_m$ |
| 7 | `TP3-2` | **Transformateur : Essai en court-circuit** | $U_{1cc} \approx 7.8\text{ V} \le 10\text{ V}$ ($I_{2n} = 6.67\text{ A}$ on `10A`), $P_{1cc}$, $m$, $Z_1$, $R_1 + R_2/m^2$, $X_1 + X_2/m^2$ |

### 🔴 Spécialité Électrotechnique Uniquement (Dedicated Red Tab — Clearly Separated)
| # | Code | Montage | Details / Key Formulas |
| :-: | :--- | :--- | :--- |
| 8 | `ELT • TP1` | **Méthode de Boucherot (Étoile Y)** | 1 Wattmeter ($I_1$ & $U_{23}$), $3 \times R = 33\ \Omega$, $U = 20\text{ V}\sim$, $Q = \sqrt{3} \cdot W$ |
| 9 | `ELT • TP2` | **Circuit Magnétique — Hystérésis $B(H)$** | $50\text{ V}\sim$, $n_1 = n_2 = 300$, $r = 10\ \Omega$, $R = 10\text{ k}\Omega$, $C = 8\ \mu\text{F}$, live `vc(t)` / `vr(t)` / `X-Y` CRT & $P_h$ |
| 10 | `ELT • TP3` | **Méthode Volt-Ampéremétrique (DC)** | `R1` (`P1–P2`) & `R2` (`S1–S2`) at $\sim 10\%\,I_n$, Montage Aval ($R = V/I$) |

> **Sandbox Mode (`Mode Libre`):** Freely spawn, move, and wire all **17 3D USTHB instruments** on the bench.

---

## 📸 Screenshots

| 1. TP & Montage Selector | 2. 2-Click 3D Wiring & Tool Dock |
| :---: | :---: |
| <img src="docs/images/01-menu-montages.jpg" alt="Menu des TPs" width="100%" /> | <img src="docs/images/02-cablage-outils.jpg" alt="Câblage 3D" width="100%" /> |
| **3. 2D Schematic, Steps & Live Checklist** | **4. Intelligent Green Validation** |
| <img src="docs/images/03-schema-guide.jpg" alt="Schéma 2D et guide" width="100%" /> | <img src="docs/images/04-validation-verte.jpg" alt="Validation verte" width="100%" /> |
| **5. Red Fault Detector & 1-Click Unplug** | **6. Live Analog Needles & Formulas** |
| <img src="docs/images/05-erreur-rouge.jpg" alt="Détecteur de fautes" width="100%" /> | <img src="docs/images/06-mesures-formules.jpg" alt="Mesures et formules" width="100%" /> |

<div align="center">
  <b>7. HD Meter Zoom & Manual Calibre Selector</b><br/>
  <img src="docs/images/07-zoom-calibre.jpg" alt="Zoom appareil et Calibre Manuel" width="72%" />
</div>

> 📄 **French User Guide:** Download or browse the full 8-page illustrated walkthrough in [`docs/Guide_Labo_3D_USTHB_FR.pdf`](docs/Guide_Labo_3D_USTHB_FR.pdf).

---

## 🏗️ Architecture & Tech Stack

```text
usthb-elt-virtual-lab/
├── public/
│   └── sismax-banner.jpg        # Framed gold/black SISMAX lab wall banner
├── src/
│   ├── engine/
│   │   ├── complexMna.js        # Complex AC/DC Modified Nodal Analysis (MNA) linear solver
│   │   ├── circuitSolver.js     # 50 Hz phasor + DC solver, transformer & magnetic-core models, calibre physics
│   │   ├── netlistValidator.js  # Union-Find safety graph, BFS culprit wire tracer, hover-to-glow guided steps
│   │   └── unionFind.js         # Disjoint-set equipotential node builder
│   ├── montages/
│   │   ├── instrumentCatalog.js # Exact 3D footprints, terminal coordinates & exit normals for all 17 instruments
│   │   └── montagesRegistry.js  # All 10 montages (19 variants), safety steps, and Auto-Wire solutions
│   ├── models/                  # 17 R3F 3D models + WebGL BadgeSprite + anti-clipping A* BananaCable + live CRT
│   └── ui/                      # EntrySelector, TopBar, ControlSidebar, BottomToolDock, VerificationOverlay, MeterZoomHUD, SchemaCard2D
├── tests/
│   └── verify_engine.mjs        # Automated test suite (10 montages, permutations, safety traps, GPU audit, bench bounds)
└── docs/
    ├── Guide_Labo_3D_USTHB_FR.pdf
    └── images/
```

---

## 🚀 Quick Start (Run Locally)

```bash
# 1. Clone the repository
git clone https://github.com/sismax01/usthb-elt-virtual-lab.git
cd usthb-elt-virtual-lab

# 2. Install dependencies
npm install

# 3. Start local dev server
npm run dev
```

### Run the Automated Engine Verification Suite
```bash
npm run test:engine
```

### Deploy to Vercel
```bash
npx vercel --prod
```

---

## 🤝 Sister Project

- **🔌 [USTHB Virtual Lab 3D — Électronique (TP ELN)](https://github.com/sismax01/usthb-eln-virtual-lab)** — Live at [usthb-eln-virtual-lab.vercel.app](https://usthb-eln-virtual-lab.vercel.app)

---

## 👨‍💻 Author & License

Built with ⚡ by **Zouaoui Omar Yacine ([SISMAX](https://github.com/sismax01))** — L2 Automation & Control Systems Engineering at USTHB, Algiers.

- **Live App:** [https://usthb-virtual-lab.vercel.app](https://usthb-virtual-lab.vercel.app)
- **GitHub:** [@sismax01](https://github.com/sismax01)
- **License:** Released under the [MIT License](LICENSE).
