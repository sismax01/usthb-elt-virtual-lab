<div align="center">

<img src="docs/images/hero-banner.png" alt="USTHB Labo Virtuel 3D — Électrotechnique" width="100%" />

# ⚡ USTHB Virtual Lab 3D — Électrotechnique

**Interactive 3D Electrical Engineering Virtual Lab for USTHB L2 Automatique & L2 Électrotechnique**  
*Practice all official TP wiring exams safely in your browser — real AC/DC circuit physics, zero blown fuses.*

[![Live Demo](https://img.shields.io/badge/Live_Demo-usthb--virtual--lab.vercel.app-10b981?style=for-the-badge&logo=vercel&logoColor=white)](https://usthb-virtual-lab.vercel.app)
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

**USTHB Virtual Lab 3D** solves this by putting the exact USTHB lab bench directly in any PC or smartphone browser — **100% free, zero installation, and powered by a real Complex AC/DC Modified Nodal Analysis (MNA) solver** so *any* electrically equivalent wiring passes just like on a real bench.

---

## ✨ Key Features

- **17 Faithful 3D USTHB Lab Instruments:** Modeled directly from real lab hardware (Langlois ALT5A Variac, REO 3-Phase AC Source, MCP MS301 Ammeter with `A` & `10A` jacks, GANZ PDV Voltmeter, MCP MS304 & GANZ HEWa Wattmeters, 100 Ω / 33 Ω Rheostats, PHYWE 3600sp Coil, 8 µF Capacitor, 220V/24V Transformer, DC Variable Supply, TP4 Magnetic Core + Shunt `r = 10 Ω` & Integrator `R = 10 kΩ`, and Dual-Trace X-Y Oscilloscope).
- **Topology-Agnostic Validation (`Vérifier mon montage`):** Zero hardcoded wire pairs. Combines a **Union-Find Safety Graph** with a **Complex AC/DC Phasor MNA Solver** — any electrically equivalent wiring triggers the emerald green celebration, while critical faults highlight the exact offending 3D cable(s) in bright red with **1-click `"Retirer ce câble"`** buttons.
- **Exam-Specific Traps & Reminders:** Catches direct short circuits, ammeters in parallel, unsafe Variac voltage (`> 10 V`) on transformer short-circuit tests, `10A` jack requirement on `A2`, reversed Wattmeter polarity (negative needle deflection), `Sortie → Entrée` ring convention in Triangle ($\Delta$), `Montage Aval` vs `Montage Amont` in DC resistance tests, and TP4 ground-loop shorts.
- **Interactive Meter Zoom & Manual Calibre (`X = C · n / 100`):** Click any meter readout card (or double-click a 3D meter) to zoom onto its HD dial, read `n / 100 div`, and practice selecting the optimal range (`SURCHARGE`, `< 20 %`, `Calibre optimal`).
- **Mode Entraînement & Auto-Wire:** Hide all live hints and start on max calibre to simulate real exam conditions — or click **Auto-Wire (Solution)** when stuck to watch the full clean wiring appear on the bench.
- **Laptop-Cool 3D Performance:** Demand-driven rendering (`frameloop="demand"`), zero real-time shadow maps, 2D orthogonal A* tabletop cable routing with 10-lane parallel separation, and `G / Centre / D` quick-pan controls for mobile screens.

---

## 📚 Covered Curriculum (10 Official Montages + Sandbox)

### 🔵 L2 Automatique & Tronc Commun (7 Core Exam Montages)
| # | Code | Montage | Variants / Key Formulas |
| :-: | :--- | :--- | :--- |
| 1 | `TP1-1` | **Monophasé : Charge simple** | `R`, `L`, `C` · $S = U I$, $P = U I \cosarphi$, $Q = \sqrt{S^2 - P^2}$ |
| 2 | `TP1-2` | **Monophasé : Charges en série** | `RL`, `RC`, `LC`, `RLC` (same current $I$) |
| 3 | `TP1-3` | **Monophasé : Charges en parallèle** | `RL`, `RC`, `LC`, `RLC` (same voltage $U$) |
| 4 | `TP1-4` | **Triphasé : 2 Wattmètres — Étoile (Y)** | $P = W_1 + W_2$, $Q = \sqrt{3}(W_1 - W_2)$, $S = \sqrt{3} U I$ |
| 5 | `TP1-5` | **Triphasé : 2 Wattmètres — Triangle ($\Delta$)** | Strict `Sortie → Entrée` ring check ($S_1	o E_2	o S_2	o E_3	o S_3	o E_1$) |
| 6 | `TP3-1` | **Transformateur : Essai à vide** | $U_{1n} = 220	ext{ V} 	o U_{20} = 24	ext{ V}$, $m = U_{20}/U_{1n}$, iron losses $P_{10}$ |
| 7 | `TP3-2` | **Transformateur : Essai en court-circuit** | $U_{1cc} \le 10	ext{ V}$, copper losses $P_{1cc}$, `A2` on `10A` jack |

### 🔴 Spécialité Électrotechnique Uniquement (Dedicated Red Tab — Clearly Separated)
| # | Code | Montage | Details / Key Formulas |
| :-: | :--- | :--- | :--- |
| 8 | `ELT • TP2` | **Méthode de Boucherot (Étoile Y)** | 1 Wattmeter ($I_1$ & $U_{23}$), $R = 33\ \Omega$, $Q = \sqrt{3} \cdot W$ |
| 9 | `ELT • TP3` | **Méthode Volt-Ampéremétrique (DC)** | `R1` (Primary `P1–P2`) & `R2` (Secondary `S1–S2`), Montage Aval ($R = V/I$) |
| 10 | `ELT • TP4` | **Circuit Magnétique — Hystérésis $B(H)$** | $50	ext{ V}\sim$, shunt $r = 10\ \Omega$, integrator $R = 10	ext{ k}\Omega$, $C = 8\ \mu	ext{F}$, X-Y Oscilloscope |

> **Sandbox Mode (`Mode Libre`):** Freely spawn, move, and wire all **17 3D USTHB instruments** on the bench.

---

## 📸 Screenshots

| 1. TP & Montage Selector | 2. 2-Click 3D Wiring & Tool Dock |
| :---: | :---: |
| <img src="docs/images/01-menu-montages.jpg" alt="Menu des 7 TPs" width="100%" /> | <img src="docs/images/02-cablage-outils.jpg" alt="Câblage 3D" width="100%" /> |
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
├── src/
│   ├── engine/
│   │   ├── complexMna.js        # Complex AC/DC Modified Nodal Analysis (MNA) linear solver
│   │   ├── circuitSolver.js     # 50 Hz phasor + DC solver, transformer & magnetic-core models, calibre physics
│   │   ├── netlistValidator.js  # Union-Find safety graph, BFS culprit wire tracer, exam convention checks
│   │   └── unionFind.js         # Disjoint-set equipotential node builder
│   ├── montages/
│   │   ├── instrumentCatalog.js # Exact 3D footprints & terminal coordinates for all 17 instruments
│   │   └── montagesRegistry.js  # All 10 montages (7 Auto + 3 ELT-only), guides, and Auto-Wire solutions
│   ├── models/                  # 17 procedural R3F 3D models + 2D A* 10-lane BananaCable router + HD dial textures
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

## 👨‍💻 Author & License

Built with ⚡ by **Zouaoui Omar Yacine ([SISMAX](https://github.com/sismax01))** — L2 Automation & Control Systems Engineering at USTHB, Algiers.

- **Live App:** [https://usthb-virtual-lab.vercel.app](https://usthb-virtual-lab.vercel.app)
- **GitHub:** [@sismax01](https://github.com/sismax01)
- **License:** Released under the [MIT License](LICENSE).
