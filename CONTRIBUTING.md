# Contributing to USTHB Virtual Lab 3D

Contributions from USTHB students, teachers, and electrical engineering enthusiasts are welcome!

## Development Workflow

1. Fork the repository and create a feature branch:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Install dependencies and run the dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Before opening a Pull Request, run the full electrical solver, GPU-cooling, and bench-layout verification suite:
   ```bash
   npm run test:engine
   ```
   All 10 montages, safety traps, import checks, and zero-overlap bench bounds must pass.

## Design Constraints (Please Respect)
- **Topology-agnostic validation:** Never hardcode exact wire-pair lists. Validate circuits electrically through the Union-Find Safety Graph (`src/engine/netlistValidator.js`) and Complex MNA solver (`src/engine/complexMna.js`).
- **Laptop-friendly 3D performance:** Keep `frameloop="demand"`, `shadows={false}`, zero `castShadow`/`receiveShadow`, zero `<meshPhysicalMaterial>`, and zero `backdrop-blur` in `src/ui/`.
