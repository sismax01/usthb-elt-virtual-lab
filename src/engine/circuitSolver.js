import { UnionFind } from './unionFind.js';
import {
  C0,
  ComplexMNA,
  c,
  cAbs,
  cAdd,
  cConj,
  cMul,
  cPolar,
  cSub,
} from './complexMna.js';
import { getCatalogSpec } from '../montages/instrumentCatalog.js';

const OMEGA = 2 * Math.PI * 50; // 50 Hz Algerian USTHB grid

/**
 * Authentic USTHB TP ELT physical instrument calibres & dial scales
 * transcribed directly from lab hardware photos:
 * - MCP MS301 Ammeter: AC/DC 10mA, 30mA, 100mA, 300mA, 1A, 3A, 10A (dual scales 0-100 & 0-30)
 * - GANZ PDV Voltmeter: AC/DC 3V, 7.5V, 30V, 75V, 150V, 450V (dual scales 0-150, 0-30 & 0-3 AC)
 * - MCP MS304 Wattmeter: 0.5A/1A x 60V/120V/240V/480V (scale 0-120, k = C_U*C_I/120)
 * - GANZ HEWa 70173 Wattmeter: 2.5A/5A x 150V/300V/450V (scale 0-75, k = C_U*C_I/75)
 */
export const METER_CALIBRES = {
  voltmeter: [3, 7.5, 30, 75, 150, 450],
  ammeter: [0.01, 0.03, 0.1, 0.3, 1, 3, 10],
  wattmeter: [
    { cI: 0.5, cU: 60 },
    { cI: 0.5, cU: 120 },
    { cI: 0.5, cU: 240 },
    { cI: 0.5, cU: 480 },
    { cI: 1, cU: 60 },
    { cI: 1, cU: 120 },
    { cI: 1, cU: 240 },
    { cI: 1, cU: 480 },
  ],
  wattmeter_ganz: [
    { cI: 2.5, cU: 150 },
    { cI: 2.5, cU: 300 },
    { cI: 2.5, cU: 450 },
    { cI: 5, cU: 150 },
    { cI: 5, cU: 300 },
    { cI: 5, cU: 450 },
  ],
};

export const WATTMETER_SWITCHES = {
  wattmeter: { cI: [0.5, 1], cU: [60, 120, 240, 480], N: 120 },
  wattmeter_ganz: { cI: [2.5, 5], cU: [150, 300, 450], N: 75 },
};

export function isAnalogMeterBase(baseType) {
  return (
    baseType === 'voltmeter' ||
    baseType === 'ammeter' ||
    baseType === 'wattmeter' ||
    baseType === 'wattmeter_ganz'
  );
}

export function getMeterMaxCalibre(baseType) {
  const list = METER_CALIBRES[baseType];
  if (!list || list.length === 0) return 100;
  const last = list[list.length - 1];
  return typeof last === 'object' ? { ...last } : last;
}

export function formatAmmeterCalibre(valA) {
  const num = Number(valA);
  if (num < 1) return `${Math.round(num * 1000)} mA`;
  return `${num} A`;
}

export function resolveMeterCalibre(baseType, rawCal, { isDC = false } = {}) {
  if (baseType === 'ammeter') {
    const allowed = METER_CALIBRES.ammeter;
    const rawNum = Number(rawCal);
    const val = allowed.includes(rawNum) ? rawNum : 1;
    const isScale30 = val === 0.03 || val === 0.3 || val === 3;
    const N = isScale30 ? 30 : 100;
    const displayC = val < 1 ? Math.round(val * 1000) : val;
    const displayUnit = val < 1 ? 'mA' : 'A';
    return {
      calibre: val,
      maxScale: val,
      N,
      scaleLabel: isScale30 ? '0–30' : '0–100',
      k: val / N,
      displayC,
      displayUnit,
      displayLabel: formatAmmeterCalibre(val),
      requires10A: val === 10,
    };
  }

  if (baseType === 'voltmeter') {
    const allowed = METER_CALIBRES.voltmeter;
    const rawNum = Number(rawCal);
    const val = allowed.includes(rawNum) ? rawNum : 75;
    let N = 150;
    let scaleLabel = '0–150';
    if (val === 30) {
      N = 30;
      scaleLabel = '0–30';
    } else if (val === 3) {
      N = isDC ? 30 : 3;
      scaleLabel = isDC ? '0–30 (DC)' : '0–3 (AC)';
    }
    return {
      calibre: val,
      maxScale: val,
      N,
      scaleLabel,
      k: val / N,
      displayC: val,
      displayUnit: 'V',
      displayLabel: `${val} V`,
    };
  }

  if (baseType === 'wattmeter' || baseType === 'wattmeter_ganz') {
    const sw = WATTMETER_SWITCHES[baseType];
    let cI = baseType === 'wattmeter' ? 1 : 2.5;
    let cU = baseType === 'wattmeter' ? 60 : 150;

    if (rawCal && typeof rawCal === 'object' && rawCal.cI != null && rawCal.cU != null) {
      if (sw.cI.includes(Number(rawCal.cI))) cI = Number(rawCal.cI);
      if (sw.cU.includes(Number(rawCal.cU))) cU = Number(rawCal.cU);
    } else if (typeof rawCal === 'number') {
      // Backward compatibility for legacy numeric power range
      const match = METER_CALIBRES[baseType].find((opt) => opt.cI * opt.cU >= rawCal);
      if (match) {
        cI = match.cI;
        cU = match.cU;
      } else {
        const last = METER_CALIBRES[baseType][METER_CALIBRES[baseType].length - 1];
        cI = last.cI;
        cU = last.cU;
      }
    }

    const maxScale = cI * cU;
    const N = sw.N;
    const k = maxScale / N;
    return {
      calibre: { cI, cU },
      cI,
      cU,
      maxScale,
      N,
      scaleLabel: `0–${N}`,
      k,
      displayC: maxScale,
      displayUnit: 'W',
      displayLabel: `${cI}A × ${cU}V`,
    };
  }

  return {
    calibre: Number(rawCal) || 100,
    maxScale: Number(rawCal) || 100,
    N: 100,
    scaleLabel: '0–100',
    k: 1,
    displayC: Number(rawCal) || 100,
    displayUnit: '',
    displayLabel: String(rawCal || 100),
  };
}

/**
 * Physical USTHB electrical component parameters (50 Hz).
 */
export const LAB_COMPONENT_PARAMS = {
  R_mono: 100, // 100 Ohm rheostat (TP1 Monophase)
  R_tri: 33, // 33 Ohm 3-phase rheostat (TP1-ELT1.pdf II-2 & II-4)
  L_coil: { r: 45, L: 0.35 }, // Bobine (L, r) N = 3000 spires: Z = 45 + j*110 Ohm
  C_cap: 8e-6, // 8 uF capacitor: Xc = -397.9 Ohm
  transformer: {
    Sn: 160, // 160 VA nameplate
    U1n: 220, // 220 V~ primary
    U2n: 24, // 24 V~ secondary
    I1n: 160 / 220, // 0.727 A primary nominal
    I2n: 160 / 24, // 6.667 A secondary nominal
    m: 24 / 220, // 220V / 24V step-down (0.1091)
    Rf: 12000, // Core iron-loss resistance (Ohm) -> P10 ~ 4.03 W at 220V
    Xm: 4500, // Magnetizing reactance (Ohm) -> I10 ~ 0.052 A at 220V
    Req: 6.5, // Primary-referred short-circuit resistance (R1 + R2/m^2 = 3.5 + 3.025 ≈ 6.5 Ohm)
    Xeq: 8.5, // Primary-referred short-circuit reactance (Z1 = 10.70 Ohm -> I2n = 6.67 A at U1cc = 7.8 V)
    R1_dc: 3.5, // Primary winding DC resistance (Ohm)
    R2_dc: 0.036, // Secondary winding DC resistance (Ohm) -> R2/m^2 = 3.025 Ohm
  },
  magneticCore: {
    n1: 300,
    n2: 300,
    r_shunt: 10, // 10 Ohm primary shunt
    R_int: 10000, // 10 kOhm secondary integrator resistor
    s_cm2: 8.4, // 8.4 cm^2 core cross section
    l_cm: 34, // 34 cm mean magnetic path length
    Z_pri_r: 22, // Core loss + copper R
    Z_pri_x: 95, // Magnetizing reactance at 50 Hz
  },
};

/**
 * Runs a Complex AC Phasor MNA solve for ANY montage & wire list.
 * Supports:
 * - Single-phase Variac (`variac`, `source_ac_monophase`)
 * - 3-phase REO source (`source_ac_triphase`) with 0°, -120°, +120° phasors
 * - Passive loads: `rheostat`, `rheostat_blanc`, `bobine_3600`, `bobine_1200`, `bobine_noyau_fer`, `condensateur_8uf`
 * - Meters: `ammeter` (0V current sensor), `voltmeter` (high-Z), `wattmeter` & `wattmeter_ganz` (0V I-coil + high-Z V-coil -> exact signed Re(V·conj(I)))
 * - Transformer: `transformateur_mono` (220V/24V with iron-loss + magnetizing + short-circuit impedance)
 */
export function runComplexPhasorSolve({
  instruments = [],
  wires = [],
  sourceVoltage = 50,
  rheostatOhms = 100,
}) {
  // 1. Collect all physical terminals of active instruments
  const allTerms = [];
  for (const instId of instruments) {
    const spec = getCatalogSpec(instId);
    if (!spec) continue;
    for (const t of spec.terminals) {
      allTerms.push(`${instId}:${t.id}`);
    }
  }

  // 2. Collapse wired terminals into equipotential nodes via Union-Find
  const uf = new UnionFind(allTerms);
  for (const w of wires) {
    if (w.from && w.to) {
      uf.union(w.from, w.to);
    }
  }

  // Determine reference ground node (Neutral N of source, or first terminal)
  let gndRoot = null;
  for (const instId of instruments) {
    const base = instId.split('#')[0];
    if (base === 'variac' || base === 'source_ac_monophase' || base === 'source_ac_triphase') {
      gndRoot = uf.find(`${instId}:N`);
      break;
    } else if (base === 'alim_dc_variable') {
      gndRoot = uf.find(`${instId}:MINUS`);
      break;
    }
  }
  if (!gndRoot && allTerms.length > 0) gndRoot = uf.find(allTerms[0]);

  const rootToNode = new Map();
  let nextNodeId = 1;
  const getNode = (termFullId) => {
    const root = uf.find(termFullId);
    if (root === gndRoot) return 0;
    if (!rootToNode.has(root)) {
      rootToNode.set(root, nextNodeId++);
    }
    return rootToNode.get(root);
  };

  // Pre-allocate nodes for all terminals
  for (const t of allTerms) getNode(t);

  // Reserve extra internal nodes for each transformer (for primary series Z_eq)
  const isDcMode = instruments.some((id) => id.split('#')[0] === 'alim_dc_variable');
  const txInternalNodes = new Map();
  for (const instId of instruments) {
    const b = instId.split('#')[0];
    if (b === 'transformateur_mono' || b === 'circuit_magnetique') {
      txInternalNodes.set(instId, nextNodeId++);
    }
  }

  const mna = new ComplexMNA(nextNodeId);
  const safeR = Math.max(5, Number(rheostatOhms) || 100);
  const U = Math.max(0, Number(sourceVoltage) || 0);

  // Track passive load impedance definitions so we can compute per-load current/voltage afterward
  const loadRecords = [];

  for (const instId of instruments) {
    const base = instId.split('#')[0];

    if (base === 'variac' || base === 'source_ac_monophase') {
      const nPh = getNode(`${instId}:Ph`);
      const nN = getNode(`${instId}:N`);
      if (nPh !== nN) {
        mna.addVoltageSource(`src:${instId}`, nPh, nN, cPolar(U, 0));
      }
    } else if (base === 'source_ac_triphase') {
      const Vphase = U / Math.sqrt(3);
      const nL1 = getNode(`${instId}:L1`);
      const nL2 = getNode(`${instId}:L2`);
      const nL3 = getNode(`${instId}:L3`);
      const nN = getNode(`${instId}:N`);
      if (nL1 !== nN) mna.addVoltageSource(`src:${instId}:L1`, nL1, nN, cPolar(Vphase, 0));
      if (nL2 !== nN) mna.addVoltageSource(`src:${instId}:L2`, nL2, nN, cPolar(Vphase, -120));
      if (nL3 !== nN) mna.addVoltageSource(`src:${instId}:L3`, nL3, nN, cPolar(Vphase, 120));
    } else if (base === 'rheostat' || base === 'rheostat_blanc') {
      const n1 = getNode(`${instId}:E`);
      const n2 = getNode(`${instId}:S`);
      const Z = c(safeR, 0);
      mna.addImpedance(n1, n2, Z);
      loadRecords.push({ id: instId, kind: 'R', n1, n2, Z });
    } else if (base === 'bobine_3600' || base === 'bobine_1200' || base === 'bobine_noyau_fer') {
      const n1 = getNode(`${instId}:L1`);
      const n2 = getNode(`${instId}:L2`);
      const Z = c(LAB_COMPONENT_PARAMS.L_coil.r, OMEGA * LAB_COMPONENT_PARAMS.L_coil.L);
      mna.addImpedance(n1, n2, Z);
      loadRecords.push({ id: instId, kind: 'L', n1, n2, Z });
    } else if (base === 'condensateur_8uf') {
      const n1 = getNode(`${instId}:C1`);
      const n2 = getNode(`${instId}:C2`);
      const Xc = -1 / (OMEGA * LAB_COMPONENT_PARAMS.C_cap);
      const Z = c(0.5, Xc); // 0.5 Ohm ESR for numerical cleanliness
      mna.addImpedance(n1, n2, Z);
      loadRecords.push({ id: instId, kind: 'C', n1, n2, Z });
    } else if (base === 'ammeter') {
      const nA = getNode(`${instId}:A`);
      const n10 = getNode(`${instId}:10A`);
      const nC = getNode(`${instId}:COM`);
      const aWired = wires.some((w) => w.from === `${instId}:A` || w.to === `${instId}:A`);
      const tenWired = wires.some((w) => w.from === `${instId}:10A` || w.to === `${instId}:10A`);
      if (aWired && nA !== nC) {
        mna.addVoltageSource(`am:${instId}:A`, nA, nC, C0);
      }
      if (tenWired && n10 !== nC && !(aWired && n10 === nA)) {
        mna.addVoltageSource(`am:${instId}:10A`, n10, nC, C0);
      }
    } else if (base === 'voltmeter') {
      const nV = getNode(`${instId}:V`);
      const nC = getNode(`${instId}:COM`);
      mna.addImpedance(nV, nC, c(1e7, 0));
    } else if (base === 'wattmeter') {
      const nI1 = getNode(`${instId}:I_star`);
      const nI2 = getNode(`${instId}:I`);
      const nV1 = getNode(`${instId}:V_star`);
      const nV2 = getNode(`${instId}:V`);
      const vPlusWired = wires.some((w) => w.from === `${instId}:V_star` || w.to === `${instId}:V_star`);
      const vMinusWired = wires.some((w) => w.from === `${instId}:V` || w.to === `${instId}:V`);
      if (nI1 !== nI2) {
        mna.addVoltageSource(`wm:${instId}`, nI1, nI2, C0);
      }
      if (vPlusWired && vMinusWired) {
        mna.addImpedance(nV1, nV2, c(1e7, 0));
      }
    } else if (base === 'wattmeter_ganz') {
      const nI1 = getNode(`${instId}:I_star`);
      const nI2 = getNode(`${instId}:I`);
      const nV1 = getNode(`${instId}:U_star`);
      const nV2 = getNode(`${instId}:U`);
      const vPlusWired = wires.some((w) => w.from === `${instId}:U_star` || w.to === `${instId}:U_star`);
      const vMinusWired = wires.some((w) => w.from === `${instId}:U` || w.to === `${instId}:U`);
      if (nI1 !== nI2) {
        mna.addVoltageSource(`wm:${instId}`, nI1, nI2, C0);
      }
      if (vPlusWired && vMinusWired) {
        mna.addImpedance(nV1, nV2, c(1e7, 0));
      }
    } else if (base === 'alim_dc_variable') {
      const nPlus = getNode(`${instId}:PLUS`);
      const nMinus = getNode(`${instId}:MINUS`);
      if (nPlus !== nMinus) {
        mna.addVoltageSource(`src:${instId}`, nPlus, nMinus, c(U, 0));
      }
    } else if (base === 'transformateur_mono') {
      const { m, Rf, Xm, Req, Xeq, R1_dc, R2_dc } = LAB_COMPONENT_PARAMS.transformer;
      const nP1 = getNode(`${instId}:P1`);
      const nP2 = getNode(`${instId}:P2`);
      const nS1 = getNode(`${instId}:S1`);
      const nS2 = getNode(`${instId}:S2`);
      if (isDcMode) {
        // Pure DC resistance of primary & secondary windings (zero magnetic AC coupling in DC)
        mna.addImpedance(nP1, nP2, c(R1_dc, 0));
        mna.addImpedance(nS1, nS2, c(R2_dc, 0));
        loadRecords.push({ id: `${instId}:P`, kind: 'R_dc', n1: nP1, n2: nP2, Z: c(R1_dc, 0) });
        loadRecords.push({ id: `${instId}:S`, kind: 'R_dc', n1: nS1, n2: nS2, Z: c(R2_dc, 0) });
      } else {
        const nP1Int = txInternalNodes.get(instId);
        // Magnetizing & core loss branch across primary terminals
        mna.addImpedance(nP1, nP2, c(Rf, 0));
        mna.addImpedance(nP1, nP2, c(0, Xm));
        // Series short-circuit impedance between P1 and ideal core P1_int
        mna.addImpedance(nP1, nP1Int, c(Req, Xeq));
        // Ideal step-down coupling 220V -> 24V
        mna.addIdealTransformer(`tx:${instId}`, nP1Int, nP2, nS1, nS2, m);
      }
    } else if (base === 'circuit_magnetique') {
      const mc = LAB_COMPONENT_PARAMS.magneticCore;
      const nP1 = getNode(`${instId}:P1`);
      const nP2 = getNode(`${instId}:P2`);
      const nS1 = getNode(`${instId}:S1`);
      const nS2 = getNode(`${instId}:S2`);
      const nRin = getNode(`${instId}:r_in`);
      const nRout = getNode(`${instId}:r_out`);
      const nBigRin = getNode(`${instId}:R_in`);
      const nBigRout = getNode(`${instId}:R_out`);
      const nP1Int = txInternalNodes.get(instId);

      // Shunt resistor r = 10 Ohm and integrator resistor R = 10 kOhm
      mna.addImpedance(nRin, nRout, c(mc.r_shunt, 0));
      mna.addImpedance(nBigRin, nBigRout, c(mc.R_int, 0));
      loadRecords.push({ id: `${instId}:r`, kind: 'shunt_r', n1: nRin, n2: nRout, Z: c(mc.r_shunt, 0) });
      loadRecords.push({ id: `${instId}:R`, kind: 'int_R', n1: nBigRin, n2: nBigRout, Z: c(mc.R_int, 0) });

      // Magnetic core primary/secondary coupling (n1 = n2 = 300 -> m = 1)
      mna.addImpedance(nP1, nP2, c(mc.Z_pri_r, mc.Z_pri_x));
      mna.addImpedance(nP1, nP1Int, c(1.5, 2.0));
      mna.addIdealTransformer(`mc:${instId}`, nP1Int, nP2, nS1, nS2, mc.n2 / mc.n1);
      loadRecords.push({ id: `${instId}:P`, kind: 'mc_pri', n1: nP1, n2: nP2, Z: c(mc.Z_pri_r, mc.Z_pri_x) });
    } else if (base === 'oscilloscope') {
      const nX = getNode(`${instId}:X`);
      const nY = getNode(`${instId}:Y`);
      const nG = getNode(`${instId}:GND`);
      mna.addImpedance(nX, nG, c(1e7, 0));
      mna.addImpedance(nY, nG, c(1e7, 0));
    }
  }

  const solved = mna.solve();

  // Extract meter readings & per-load phasors
  const meterReadings = {};
  const loadMetrics = [];

  if (solved.ok) {
    const Vnode = (termId) => solved.nodeVoltages[getNode(termId)] || C0;

    for (const instId of instruments) {
      const base = instId.split('#')[0];

      if (base === 'voltmeter') {
        const dV = cSub(Vnode(`${instId}:V`), Vnode(`${instId}:COM`));
        meterReadings[instId] = { type: 'V', value: cAbs(dV), phasor: dV };
      } else if (base === 'ammeter') {
        const IA = solved.branchCurrents.get(`am:${instId}:A`) || C0;
        const I10 = solved.branchCurrents.get(`am:${instId}:10A`) || C0;
        const I = { re: IA.re + I10.re, im: IA.im + I10.im };
        meterReadings[instId] = {
          type: 'A',
          value: cAbs(I),
          phasor: I,
          used10A: cAbs(I10) > 1e-4,
          usedA: cAbs(IA) > 1e-4,
        };
      } else if (base === 'wattmeter' || base === 'wattmeter_ganz') {
        const vPlus = base === 'wattmeter' ? `${instId}:V_star` : `${instId}:U_star`;
        const vMinus = base === 'wattmeter' ? `${instId}:V` : `${instId}:U`;
        const vWired =
          wires.some((w) => w.from === vPlus || w.to === vPlus) &&
          wires.some((w) => w.from === vMinus || w.to === vMinus);
        const Vcoil = vWired ? cSub(Vnode(vPlus), Vnode(vMinus)) : C0;
        const Icoil = solved.branchCurrents.get(`wm:${instId}`) || C0;
        // Exact signed active power: P = Re(V_coil * conj(I_coil))
        // Automatically negative if I*/V* polarity is reversed!
        const S_complex = cMul(Vcoil, cConj(Icoil));
        meterReadings[instId] = {
          type: 'W',
          value: S_complex.re,
          Q: S_complex.im,
          I: cAbs(Icoil),
          V: cAbs(Vcoil),
          Iphasor: Icoil,
          Vphasor: Vcoil,
          vWired,
        };
      } else if (base === 'oscilloscope') {
        const dVx = cSub(Vnode(`${instId}:X`), Vnode(`${instId}:GND`));
        const dVy = cSub(Vnode(`${instId}:Y`), Vnode(`${instId}:GND`));
        meterReadings[instId] = {
          type: 'OSC',
          value: cAbs(dVx),
          vx: cAbs(dVx),
          vy: cAbs(dVy),
        };
      }
    }

    for (const ld of loadRecords) {
      const dV = cSub(solved.nodeVoltages[ld.n1] || C0, solved.nodeVoltages[ld.n2] || C0);
      const vMag = cAbs(dV);
      const zMag = cAbs(ld.Z);
      const iMag = zMag > 1e-9 ? vMag / zMag : 0;
      loadMetrics.push({ id: ld.id, kind: ld.kind, V: vMag, I: iMag });
    }
  }

  let sourceCurrent = 0;
  const sourceCurrentPhasors = {};
  if (solved.ok) {
    for (const [k, val] of solved.branchCurrents.entries()) {
      if (k.startsWith('src:')) {
        sourceCurrent = Math.max(sourceCurrent, cAbs(val));
        sourceCurrentPhasors[k] = val;
      }
    }
  }

  return {
    ok: solved.ok,
    meterReadings,
    loadMetrics,
    sourceCurrent,
    sourceCurrentPhasors,
    getNode,
    uf,
  };
}

/**
 * Compares two complex phasors up to sign (p1 ≈ +p2 or p1 ≈ -p2).
 */
export function phasorMatchesUpToSign(p1, p2, tol = 0.03) {
  if (!p1 || !p2) return false;
  const mag2 = cAbs(p2);
  if (mag2 < 1e-6) return false;
  const diffPos = cAbs(cSub(p1, p2));
  const diffNeg = cAbs(cAdd(p1, p2));
  return Math.min(diffPos, diffNeg) / mag2 < tol;
}

/**
 * Resolves physical meter roles by electrical topology rather than hardcoded #1/#2 IDs:
 * - tp3_transfo_vide: priVm (across P1-P2 / Ph-N) vs secVm (across S1-S2)
 * - tp3_transfo_cc: priAm (primary series) vs secAm (bridging S1-S2)
 * - tp1_tri: cyclic (triW1, triW2) ordered relative to the 3rd reference phase
 */
export function resolveInstrumentRoles({ montage, instruments = [], wires = [], solved = null }) {
  const vmIds = instruments.filter((id) => id.split('#')[0] === 'voltmeter');
  const amIds = instruments.filter((id) => id.split('#')[0] === 'ammeter');
  const wmIds = instruments.filter((id) => {
    const b = id.split('#')[0];
    return b === 'wattmeter' || b === 'wattmeter_ganz';
  });

  const allTerms = [];
  for (const instId of instruments) {
    const spec = getCatalogSpec(instId);
    if (!spec) continue;
    for (const t of spec.terminals) allTerms.push(`${instId}:${t.id}`);
  }
  const wiredTerms = new Set();
  const uf = new UnionFind(allTerms);
  const ufLowZ = new UnionFind(allTerms);
  for (const w of wires) {
    if (w.from && w.to) {
      uf.union(w.from, w.to);
      ufLowZ.union(w.from, w.to);
      wiredTerms.add(w.from);
      wiredTerms.add(w.to);
    }
  }
  const hasWire = (t) => wiredTerms.has(t);
  for (const am of amIds) {
    if (hasWire(`${am}:A`)) ufLowZ.union(`${am}:A`, `${am}:COM`);
    if (hasWire(`${am}:10A`)) ufLowZ.union(`${am}:10A`, `${am}:COM`);
  }
  for (const wm of wmIds) ufLowZ.union(`${wm}:I_star`, `${wm}:I`);

  const sameP = (a1, a2, b1, b2) =>
    (a1 === b1 && a2 === b2) || (a1 === b2 && a2 === b1);

  let priVm = vmIds[0] || null;
  let secVm = vmIds[1] || null;
  let priAm = amIds[0] || null;
  let secAm = amIds[1] || null;
  let triW1 = wmIds[0] || null;
  let triW2 = wmIds[1] || null;
  let triRefLine = null;
  const wmLines = {};

  const txId = instruments.find((id) => id.split('#')[0] === 'transformateur_mono');
  if (txId && montage?.id === 'tp3_transfo_vide' && vmIds.length >= 2) {
    const s1r = ufLowZ.find(`${txId}:S1`);
    const s2r = ufLowZ.find(`${txId}:S2`);
    const p1r = ufLowZ.find(`${txId}:P1`);
    const p2r = ufLowZ.find(`${txId}:P2`);
    const srcId = instruments.find((id) => {
      const b = id.split('#')[0];
      return b === 'variac' || b === 'source_ac_monophase';
    });
    const phR = srcId ? ufLowZ.find(`${srcId}:Ph`) : null;
    const nR = srcId ? ufLowZ.find(`${srcId}:N`) : null;

    let detectedSec = null;
    let detectedPri = null;
    for (const vm of vmIds) {
      if (!hasWire(`${vm}:V`) || !hasWire(`${vm}:COM`)) continue;
      const vr = ufLowZ.find(`${vm}:V`);
      const cr = ufLowZ.find(`${vm}:COM`);
      if (vr === cr) continue;
      if (s1r !== s2r && sameP(vr, cr, s1r, s2r)) {
        detectedSec = vm;
      } else if (
        (p1r !== p2r && sameP(vr, cr, p1r, p2r)) ||
        (phR && nR && phR !== nR && sameP(vr, cr, phR, nR))
      ) {
        detectedPri = vm;
      }
    }
    if (detectedSec && !detectedPri) detectedPri = vmIds.find((v) => v !== detectedSec) || vmIds[0];
    if (detectedPri && !detectedSec) detectedSec = vmIds.find((v) => v !== detectedPri) || vmIds[1];
    if (detectedPri && detectedSec && detectedPri !== detectedSec) {
      priVm = detectedPri;
      secVm = detectedSec;
    }
  }

  if (txId && montage?.id === 'tp3_transfo_cc' && amIds.length >= 2) {
    const s1 = `${txId}:S1`;
    const s2 = `${txId}:S2`;
    let detectedSec = null;
    for (const am of amIds) {
      const tIn = hasWire(`${am}:10A`) ? `${am}:10A` : hasWire(`${am}:A`) ? `${am}:A` : null;
      const tC = `${am}:COM`;
      if (!tIn || !hasWire(tC)) continue;
      if (sameP(uf.find(tIn), uf.find(tC), uf.find(s1), uf.find(s2))) {
        detectedSec = am;
        break;
      }
      // Also handle indirect secondary bridge via single ammeter
      const ufTest = new UnionFind(allTerms);
      for (const w of wires) if (w.from && w.to) ufTest.union(w.from, w.to);
      if (!ufTest.connected(s1, s2)) {
        ufTest.union(tIn, tC);
        if (ufTest.connected(s1, s2)) {
          detectedSec = am;
          break;
        }
      }
    }
    if (detectedSec) {
      secAm = detectedSec;
      priAm = amIds.find((a) => a !== detectedSec) || amIds[0];
    }
  }

  if (montage?.category === 'tp1_tri' && wmIds.length >= 2) {
    for (const wmId of wmIds) {
      let line = null;
      for (const ln of ['L1', 'L2', 'L3']) {
        if (ufLowZ.connected(`source_ac_triphase:${ln}`, `${wmId}:I_star`)) {
          line = ln;
          break;
        }
      }
      if (!line && solved?.ok && solved.meterReadings?.[wmId]?.Iphasor) {
        const wPhasor = solved.meterReadings[wmId].Iphasor;
        if (cAbs(wPhasor) > 0.01) {
          for (const ln of ['L1', 'L2', 'L3']) {
            const srcP = solved.sourceCurrentPhasors?.[`src:source_ac_triphase:${ln}`];
            if (phasorMatchesUpToSign(wPhasor, srcP, 0.04)) {
              line = ln;
              break;
            }
          }
        }
      }
      wmLines[wmId] = line;
    }
    const l0 = wmLines[wmIds[0]];
    const l1 = wmLines[wmIds[1]];
    if (l0 && l1 && l0 !== l1) {
      triRefLine = ['L1', 'L2', 'L3'].find((ln) => ln !== l0 && ln !== l1) || null;
      // Cyclic 3-phase ordering relative to refLine so Q = sqrt(3)*(W1 - W2) has consistent sign
      const cyclicFirst = triRefLine === 'L3' ? 'L1' : triRefLine === 'L1' ? 'L2' : 'L3';
      if (l0 === cyclicFirst) {
        triW1 = wmIds[0];
        triW2 = wmIds[1];
      } else {
        triW1 = wmIds[1];
        triW2 = wmIds[0];
      }
    }
  }

  return { priVm, secVm, priAm, secAm, triW1, triW2, triRefLine, wmLines };
}

/**
 * High-level live simulation wrapper for the UI & 3D analog needles.
 */
export function solveMontageCircuit({
  montage,
  variant = null,
  wires = [],
  sourceVoltage = 0,
  powerOn = false,
  rheostatOhms = 100,
  customCalibres = {},
  validation,
}) {
  const instruments = montage.getInstruments ? montage.getInstruments(variant) : montage.instruments;
  const rawU = powerOn ? Math.max(0, Math.min(250, Number(sourceVoltage) || 0)) : 0;

  const isDC = montage.category === 'elt_transfo_dc';
  const variantRanges =
    (variant && montage.meterRangesByVariant && montage.meterRangesByVariant[variant]) || null;
  const ranges = { ...(montage.meterRanges || {}), ...(variantRanges || {}) };

  // Trip breaker on critical fault when energized
  if (powerOn && validation && !validation.isEnergizable) {
    const needles = {};
    const meterStatuses = {};
    for (const id of instruments) {
      const base = id.split('#')[0];
      if (base === 'ammeter' && validation.isAmmeterParallel && rawU > 0) {
        needles[id] = 1.08;
      } else {
        needles[id] = 0;
      }
      if (isAnalogMeterBase(base)) {
        const calSpec = resolveMeterCalibre(base, customCalibres[id] ?? ranges[id], { isDC });
        const isParallelTrip = base === 'ammeter' && validation.isAmmeterParallel && rawU > 0;
        meterStatuses[id] = {
          ...calSpec,
          value: 0,
          divisions: isParallelTrip ? calSpec.N * 1.08 : 0,
          percent: isParallelTrip ? 108 : 0,
          status: isParallelTrip ? 'overload' : 'idle',
          overloadReason: isParallelTrip ? 'parallel_short' : null,
          jackMismatch: null,
        };
      }
    }
    return {
      energized: false,
      breakerTripped: rawU > 0,
      U: 0,
      I: 0,
      P: 0,
      S: 0,
      Q: 0,
      cosPhi: 0,
      meterReadings: {},
      needles,
      overloads: { rheostat: false },
      meterStatuses,
    };
  }

  const solved = runComplexPhasorSolve({
    instruments,
    wires,
    sourceVoltage: rawU,
    rheostatOhms,
  });

  const resolvedRoles = resolveInstrumentRoles({ montage, instruments, wires, solved });
  const roleRanges = { ...ranges };
  if (
    montage.id === 'tp3_transfo_vide' &&
    resolvedRoles.priVm &&
    resolvedRoles.secVm &&
    resolvedRoles.priVm !== 'voltmeter#1'
  ) {
    roleRanges[resolvedRoles.priVm] = ranges['voltmeter#1'];
    roleRanges[resolvedRoles.secVm] = ranges['voltmeter#2'];
  }
  if (
    montage.id === 'tp3_transfo_cc' &&
    resolvedRoles.priAm &&
    resolvedRoles.secAm &&
    resolvedRoles.priAm !== 'ammeter#1'
  ) {
    roleRanges[resolvedRoles.priAm] = ranges['ammeter#1'];
    roleRanges[resolvedRoles.secAm] = ranges['ammeter#2'];
  }

  const clampNeedle = (val) => Math.max(-0.12, Math.min(1.06, val));
  const needles = {};
  const overloads = { rheostat: false };
  const meterStatuses = {};

  // Compute per-instrument normalized needle deflections & authentic calibre status
  for (const id of instruments) {
    const base = id.split('#')[0];
    if (!isAnalogMeterBase(base)) continue;

    const r = solved.meterReadings[id];
    const calSpec = resolveMeterCalibre(base, customCalibres[id] ?? roleRanges[id], { isDC });
    const { maxScale, N } = calSpec;

    if (!r) {
      meterStatuses[id] = {
        ...calSpec,
        value: 0,
        divisions: 0,
        percent: 0,
        status: 'idle',
        overloadReason: null,
        jackMismatch: null,
      };
      continue;
    }

    const signedVal =
      isDC && (base === 'voltmeter' || base === 'ammeter') && r.phasor
        ? r.phasor.re
        : r.value;
    const ratio = maxScale > 0 ? signedVal / maxScale : 0;
    needles[id] = clampNeedle(ratio);
    const absVal = Math.abs(r.value);
    const isPowerOrScaleOver = absVal > maxScale * 1.001;

    // Wattmeter independent coil overload checks (IEC 10% continuous tolerance)
    let currentOver = false;
    let voltageOver = false;
    if (base === 'wattmeter' || base === 'wattmeter_ganz') {
      currentOver = (r.I || 0) > calSpec.cI * 1.1;
      voltageOver = (r.V || 0) > calSpec.cU * 1.1;
    }

    const isOver = isPowerOrScaleOver || currentOver || voltageOver;
    if (isOver) overloads[id] = true;

    let overloadReason = null;
    if (currentOver && voltageOver) overloadReason = 'both';
    else if (currentOver) overloadReason = 'current';
    else if (voltageOver) overloadReason = 'voltage';
    else if (isPowerOrScaleOver) overloadReason = 'scale';

    // Ammeter 10A vs A jack mismatch check
    let jackMismatch = null;
    if (base === 'ammeter' && powerOn && rawU > 0) {
      if (calSpec.requires10A && r.usedA && !r.used10A) {
        jackMismatch = 'need_10A';
      } else if (!calSpec.requires10A && r.used10A && !r.usedA) {
        jackMismatch = 'use_A';
      }
    }

    const isActiveReading =
      powerOn &&
      rawU > 0 &&
      (absVal > 1e-4 || (r.I && r.I > 1e-4) || (r.V && r.V > 1e-3));

    const zeroFloor = base === 'wattmeter' || base === 'wattmeter_ganz' ? 0.02 : 1e-4;
    let calStatus = 'idle';
    if (isActiveReading) {
      if (isOver) calStatus = 'overload';
      else if (absVal >= zeroFloor && absVal < 0.2 * maxScale) calStatus = 'low';
      else if (absVal >= zeroFloor) calStatus = 'optimal';
      else calStatus = 'zero_active';
    }

    meterStatuses[id] = {
      ...calSpec,
      value: r.value,
      divisions: ratio * N,
      percent: Math.abs(ratio) * 100,
      status: calStatus,
      overloadReason,
      jackMismatch,
      measuredI: r.I ?? null,
      measuredV: r.V ?? null,
    };
  }

  for (const ld of solved.loadMetrics) {
    if (ld.kind === 'R' && ld.I > 1.8) {
      overloads.rheostat = true;
    }
  }

  // Aggregate summary quantities U, I, P, S, Q, cos(phi)
  const vmIds = instruments.filter((id) => id.split('#')[0] === 'voltmeter');
  const amIds = instruments.filter((id) => id.split('#')[0] === 'ammeter');
  const wmIds = instruments.filter((id) => {
    const b = id.split('#')[0];
    return b === 'wattmeter' || b === 'wattmeter_ganz';
  });

  const primaryVmId = resolvedRoles.priVm || vmIds[0];
  const secondaryVmId = resolvedRoles.secVm || vmIds[1];
  const primaryAmId = resolvedRoles.priAm || amIds[0];
  const secondaryAmId = resolvedRoles.secAm || amIds[1];

  const U_meas = primaryVmId ? solved.meterReadings[primaryVmId]?.value || 0 : rawU;
  const U2_meas = secondaryVmId ? solved.meterReadings[secondaryVmId]?.value || 0 : 0;
  const I_meas = primaryAmId ? solved.meterReadings[primaryAmId]?.value || 0 : 0;
  const I2_meas = secondaryAmId ? solved.meterReadings[secondaryAmId]?.value || 0 : 0;

  let P_meas = 0;
  let S_meas = 0;
  let Q_meas = 0;

  if (montage.category === 'tp1_tri') {
    const w1Id = resolvedRoles.triW1 || wmIds[0];
    const w2Id = resolvedRoles.triW2 || wmIds[1];
    const w1 = w1Id ? solved.meterReadings[w1Id]?.value || 0 : 0;
    const w2 = w2Id ? solved.meterReadings[w2Id]?.value || 0 : 0;
    P_meas = w1 + w2;
    const rawQ = Math.sqrt(3) * (w1 - w2);
    Q_meas = Math.abs(rawQ) < 0.02 ? 0 : rawQ;
    S_meas = Math.sqrt(3) * U_meas * I_meas;
  } else if (montage.category === 'elt_boucherot') {
    const wB = wmIds[0] ? solved.meterReadings[wmIds[0]]?.value || 0 : 0;
    Q_meas = Math.sqrt(3) * wB;
    S_meas = Math.sqrt(3) * U_meas * I_meas;
    P_meas = Math.sqrt(Math.max(0, S_meas * S_meas - Q_meas * Q_meas));
  } else if (montage.category === 'elt_transfo_dc') {
    // Pure DC measurement: P = U * I, Q = 0, cos(phi) = 1
    P_meas = U_meas * I_meas;
    S_meas = P_meas;
    Q_meas = 0;
  } else {
    P_meas = wmIds[0] ? solved.meterReadings[wmIds[0]]?.value || 0 : 0;
    S_meas = U_meas * I_meas;
    // Signed reactive power Q = Im(V * conj(I)): Q > 0 inductive (L), Q < 0 capacitive (C)
    const rawQ = wmIds[0] ? (solved.meterReadings[wmIds[0]]?.Q || 0) : 0;
    Q_meas = Math.abs(rawQ) < 0.02 ? 0 : rawQ;
  }

  const oscReading = solved.meterReadings.oscilloscope || null;
  const mc = LAB_COMPONENT_PARAMS.magneticCore;
  let oscGndConnectedToCap = true;
  if (montage.category === 'elt_tp4_hysteresis') {
    const gndUf = new Map();
    const findN = (x) => {
      if (!gndUf.has(x)) gndUf.set(x, x);
      let r = x;
      while (gndUf.get(r) !== r) r = gndUf.get(r);
      return r;
    };
    for (const w of wires) {
      const ra = findN(w.from);
      const rb = findN(w.to);
      if (ra !== rb) gndUf.set(ra, rb);
    }
    const gRoot = findN('oscilloscope:GND');
    const gndOnCap =
      gRoot === findN('condensateur_8uf:C1') || gRoot === findN('condensateur_8uf:C2');
    const gndOnShunt =
      gRoot === findN('circuit_magnetique:r_in') || gRoot === findN('circuit_magnetique:r_out');
    oscGndConnectedToCap = gndOnCap && gndOnShunt;
  }
  const oscActive = Boolean(
    powerOn && rawU > 0 && oscReading && oscGndConnectedToCap && oscReading.vx > 0.05 && oscReading.vy > 0.02
  );
  const vxPeak = oscReading ? oscReading.vx * Math.SQRT2 : 0;
  const vyPeak = oscReading ? oscReading.vy * Math.SQRT2 : 0;
  const Hmax = oscReading ? (mc.n1 / (mc.r_shunt * (mc.l_cm / 100))) * vxPeak : 0;
  const Bmax = oscReading ? ((mc.R_int * LAB_COMPONENT_PARAMS.C_cap) / (mc.n2 * (mc.s_cm2 * 1e-4))) * vyPeak : 0;
  const volumeCm3 = mc.s_cm2 * mc.l_cm; // 285.6 cm^3
  // Hysteresis loss Ph = W_T * f = (W_spec * V_m3) * 50 Hz (typical silicon-steel loop area factor ~0.42 * 4 * Hc_rel)
  const Ph = oscActive ? (0.42 * Hmax * Bmax * (volumeCm3 * 1e-6) * 50) : 0;
  const oscilloscopeData = oscReading
    ? {
        active: oscActive,
        vx: oscReading.vx,
        vy: oscReading.vy,
        vxPeak,
        vyPeak,
        Hmax,
        Bmax,
        volumeCm3,
        Ph,
      }
    : null;

  const cosPhi = S_meas > 1e-4 ? Math.max(-1, Math.min(1, P_meas / S_meas)) : 0;

  return {
    energized: powerOn && rawU > 0,
    breakerTripped: false,
    U: U_meas,
    U2: U2_meas,
    I: I_meas,
    I2: I2_meas,
    P: P_meas,
    S: S_meas,
    Q: Q_meas,
    cosPhi,
    resolvedRoles,
    meterReadings: solved.meterReadings,
    loadMetrics: solved.loadMetrics,
    needles,
    overloads,
    meterStatuses,
    oscilloscopeData,
  };
}

/**
 * Backward-compatible export for Step 1 tests.
 */
export function solveTP1MonophaseR({
  variacVoltage = 0,
  variacPowerOn = false,
  rheostatOhms = 100,
  validation,
  wires = [],
}) {
  const sim = solveMontageCircuit({
    montage: {
      id: 'tp1_mono_simple',
      category: 'tp1_mono',
      instruments: ['variac', 'voltmeter', 'ammeter', 'wattmeter', 'rheostat'],
      meterRanges: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 1, cU: 60 } },
    },
    wires,
    sourceVoltage: variacVoltage,
    powerOn: variacPowerOn,
    rheostatOhms,
    validation,
  });
  return {
    ...sim,
    readings: {
      voltmeterV: sim.meterReadings.voltmeter?.value || 0,
      ammeterA: sim.meterReadings.ammeter?.value || 0,
      wattmeterW: sim.meterReadings.wattmeter?.value || 0,
    },
    needles: {
      voltmeter: sim.needles.voltmeter || 0,
      ammeter: sim.needles.ammeter || 0,
      wattmeter: sim.needles.wattmeter || 0,
    },
  };
}
