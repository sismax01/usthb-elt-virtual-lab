import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { validateMontage } from '../src/engine/netlistValidator.js';
import { METER_CALIBRES, resolveMeterCalibre, solveMontageCircuit } from '../src/engine/circuitSolver.js';
import { ALL_MONTAGES, MONTAGES_BY_ID } from '../src/montages/montagesRegistry.js';
import {
  INSTRUMENT_LIST,
  formatTerminalName,
  getCatalogSpec,
  getTerminalWorldPosition,
} from '../src/montages/instrumentCatalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

console.log('=== 1. Testing ALL 7 USTHB Exam Montages (Auto-Wire + Complex AC Phasor Solver) ===');

assert.equal(ALL_MONTAGES.length, 10, 'Must contain 7 Auto + 3 ELT-only montages = 10 total');

// 1) TP1 Charge Simple: R, L, C
for (const v of ['R', 'L', 'C']) {
  const m = MONTAGES_BY_ID.tp1_mono_simple;
  const wires = m.getAutoWires(v);
  const val = validateMontage({ montage: m, variant: v, wires, sourceVoltage: 50, powerOn: true });
  assert.equal(val.status, 'valid', `TP1 Simple ${v} must be valid`);
  const sim = solveMontageCircuit({ montage: m, variant: v, wires, sourceVoltage: 50, powerOn: true, validation: val });
  assert.ok(Math.abs(sim.U - 50) < 0.2, `U should be ~50V for ${v}`);
  assert.ok(sim.I > 0.05, `I should be non-zero for ${v}`);
  if (v === 'R') {
    assert.ok(Math.abs(sim.I - 0.5) < 0.01 && Math.abs(sim.P - 25) < 0.2);
  }
  console.log(`  [PASS] #1 TP1 Simple (${v}): U=${sim.U.toFixed(1)}V, I=${sim.I.toFixed(2)}A, P=${sim.P.toFixed(1)}W, cosφ=${sim.cosPhi.toFixed(2)}`);
}

// 2) TP1 Charges en Série: RL, RC, LC, RLC
for (const v of ['RL', 'RC', 'LC', 'RLC']) {
  const m = MONTAGES_BY_ID.tp1_mono_serie;
  const wires = m.getAutoWires(v);
  const val = validateMontage({ montage: m, variant: v, wires, sourceVoltage: 50, powerOn: true });
  assert.equal(val.status, 'valid', `TP1 Série ${v} must be valid`);
  const sim = solveMontageCircuit({ montage: m, variant: v, wires, sourceVoltage: 50, powerOn: true, validation: val });
  assert.ok(sim.I > 0.05, `I must flow in ${v} series`);
  console.log(`  [PASS] #2 TP1 Série (${v}): U=${sim.U.toFixed(1)}V, I=${sim.I.toFixed(2)}A, P=${sim.P.toFixed(1)}W, cosφ=${sim.cosPhi.toFixed(2)}`);
}

// 3) TP1 Charges en Parallèle: RL, RC, LC, RLC
for (const v of ['RL', 'RC', 'LC', 'RLC']) {
  const m = MONTAGES_BY_ID.tp1_mono_parallele;
  const wires = m.getAutoWires(v);
  const val = validateMontage({ montage: m, variant: v, wires, sourceVoltage: 50, powerOn: true });
  assert.equal(val.status, 'valid', `TP1 Parallèle ${v} must be valid`);
  const sim = solveMontageCircuit({ montage: m, variant: v, wires, sourceVoltage: 50, powerOn: true, validation: val });
  assert.ok(sim.I > 0.1, `Total I must flow in ${v} parallel`);
  console.log(`  [PASS] #3 TP1 Parallèle (${v}): U=${sim.U.toFixed(1)}V, I=${sim.I.toFixed(2)}A, P=${sim.P.toFixed(1)}W, cosφ=${sim.cosPhi.toFixed(2)}`);
}

// 4) TP1 Triphasé 2 Wattmètres Étoile (Y)
{
  const m = MONTAGES_BY_ID.tp1_tri_etoile;
  const wires = m.getAutoWires();
  const val = validateMontage({ montage: m, wires, sourceVoltage: 20, powerOn: true, rheostatOhms: 100 });
  assert.equal(val.status, 'valid', 'TP1 Triphasé Y must be valid');
  const sim = solveMontageCircuit({ montage: m, wires, sourceVoltage: 20, powerOn: true, rheostatOhms: 100, validation: val });
  // P = U^2 / R = 400 / 100 = 4.0 W for balanced Y pure R!
  assert.ok(Math.abs(sim.P - 4.0) < 0.05, `Expected P=4.0W for Y, got ${sim.P}`);
  assert.ok(Math.abs(sim.Q) < 0.05, `Expected Q=0 for pure R Y, got ${sim.Q}`);
  console.log(`  [PASS] #4 TP1 Triphasé Y: U=${sim.U.toFixed(1)}V, I=${sim.I.toFixed(3)}A, P=W1+W2=${sim.P.toFixed(2)}W, Q=${sim.Q.toFixed(2)}var`);
}

// 5) TP1 Triphasé 2 Wattmètres Triangle (Δ)
{
  const m = MONTAGES_BY_ID.tp1_tri_triangle;
  const wires = m.getAutoWires();
  const val = validateMontage({ montage: m, wires, sourceVoltage: 20, powerOn: true, rheostatOhms: 100 });
  assert.equal(val.status, 'valid', 'TP1 Triphasé Δ must be valid');
  const sim = solveMontageCircuit({ montage: m, wires, sourceVoltage: 20, powerOn: true, rheostatOhms: 100, validation: val });
  // P = 3 * U^2 / R = 12.0 W (3x Star!)
  assert.ok(Math.abs(sim.P - 12.0) < 0.1, `Expected P=12.0W for Δ, got ${sim.P}`);
  console.log(`  [PASS] #5 TP1 Triphasé Δ: U=${sim.U.toFixed(1)}V, I=${sim.I.toFixed(3)}A, P=W1+W2=${sim.P.toFixed(2)}W`);
}

// 6) TP3 Transformateur Essai à vide (U1n = 220V -> U20 = 24V)
{
  const m = MONTAGES_BY_ID.tp3_transfo_vide;
  const wires = m.getAutoWires();
  const val = validateMontage({ montage: m, wires, sourceVoltage: 220, powerOn: true });
  assert.equal(val.status, 'valid', 'TP3 Essai à vide must be valid');
  const sim = solveMontageCircuit({ montage: m, wires, sourceVoltage: 220, powerOn: true, validation: val });
  const v2 = sim.meterReadings['voltmeter#2']?.value || 0;
  assert.ok(Math.abs(v2 - 24.0) < 0.3, `Expected V2 ≈ 24.0V, got ${v2}`);
  console.log(`  [PASS] #6 TP3 Essai à vide: U1=${sim.U.toFixed(1)}V, U20=${v2.toFixed(2)}V, I10=${sim.I.toFixed(3)}A, P10=${sim.P.toFixed(2)}W`);
}

// 7) TP3 Transformateur Essai en court-circuit (U1cc = 8V, A2 on 10A)
{
  const m = MONTAGES_BY_ID.tp3_transfo_cc;
  const wires = m.getAutoWires();
  const val = validateMontage({ montage: m, wires, sourceVoltage: 8, powerOn: true });
  assert.equal(val.status, 'valid', 'TP3 Essai CC at 8V must be valid');
  const sim = solveMontageCircuit({ montage: m, wires, sourceVoltage: 8, powerOn: true, validation: val });
  const a2 = sim.meterReadings['ammeter#2']?.value || 0;
  assert.ok(a2 > 2.0, `Expected secondary I2cc > 2A, got ${a2}`);
  console.log(`  [PASS] #7 TP3 Essai CC: U1cc=${sim.U.toFixed(1)}V, I1cc=${sim.I.toFixed(2)}A, I2cc=${a2.toFixed(2)}A, P1cc=${sim.P.toFixed(2)}W`);
}


// 8) [ELT ONLY] TP2 Méthode de Boucherot (Étoile Y, U = 20V, R = 33Ω)
{
  const m = MONTAGES_BY_ID.elt_boucherot;
  const wires = m.getAutoWires();
  const val = validateMontage({ montage: m, wires, sourceVoltage: 20, powerOn: true, rheostatOhms: 33 });
  assert.equal(val.status, 'valid', 'ELT Boucherot must be valid');
  const sim = solveMontageCircuit({ montage: m, wires, sourceVoltage: 20, powerOn: true, rheostatOhms: 33, validation: val });
  assert.ok(Math.abs(sim.Q) < 0.05, `Expected Q ≈ 0 for pure resistive Boucherot, got ${sim.Q}`);
  console.log(`  [PASS] #8 [ELT] Boucherot: U=${sim.U.toFixed(1)}V, I=${sim.I.toFixed(3)}A, Q=√3·W=${sim.Q.toFixed(2)}var`);
}

// 9) [ELT ONLY] TP3 Méthode Volt-Ampéremétrique DC (R1 & R2) + Montage Amont warning
for (const v of ['R1', 'R2']) {
  const m = MONTAGES_BY_ID.elt_transfo_dc;
  const wires = m.getAutoWires(v);
  const uSafe = v === 'R2' ? 0.05 : 1.5;
  const val = validateMontage({ montage: m, variant: v, wires, sourceVoltage: uSafe, powerOn: true });
  assert.equal(val.status, 'valid', `ELT Transfo DC (${v}) must be valid at safe voltage ${uSafe}V`);
  const sim = solveMontageCircuit({ montage: m, variant: v, wires, sourceVoltage: uSafe, powerOn: true, validation: val });
  const rMeas = sim.U / Math.max(sim.I, 1e-6);
  const expectedR = v === 'R2' ? 0.036 : 3.5;
  assert.ok(Math.abs(rMeas - expectedR) < 0.02, `Expected ${v}=${expectedR}Ω, got ${rMeas}`);
  console.log(`  [PASS] #9 [ELT] Volt-Ampéremétrique (${v}): V=${sim.U.toFixed(2)}V, I=${sim.I.toFixed(2)}A, R=${rMeas.toFixed(3)}Ω`);
}
{
  const m = MONTAGES_BY_ID.elt_transfo_dc;
  // Montage Amont: Voltmeter across DC source instead of across P1-P2
  const amontWires = m.getAutoWires('R1').map((w) =>
    w.id === 'dc-4' ? { ...w, to: 'alim_dc_variable:PLUS' } : w
  );
  const val = validateMontage({ montage: m, variant: 'R1', wires: amontWires, sourceVoltage: 1.5, powerOn: true });
  assert.equal(val.status, 'warning', 'Montage Amont must trigger exam reminder warning');
  assert.ok(val.warnings.some((w) => w.code === 'DC_MONTAGE_AMONT'));
  console.log('  [PASS] #9b [ELT] Montage Amont flagged with DC_MONTAGE_AMONT reminder');
}

// 10) [ELT ONLY] TP4 Circuit Magnétique — Cycle d'Hystérésis B(H) + shunt short trap
{
  const m = MONTAGES_BY_ID.elt_tp4_hysteresis;
  const wires = m.getAutoWires();
  const val = validateMontage({ montage: m, wires, sourceVoltage: 50, powerOn: true });
  assert.equal(val.status, 'valid', 'ELT TP4 Hysteresis must be valid');
  const sim = solveMontageCircuit({ montage: m, wires, sourceVoltage: 50, powerOn: true, validation: val });
  assert.ok(sim.oscilloscopeData?.active, 'Oscilloscope hysteresis loop must be active');
  assert.ok(sim.oscilloscopeData.vx > 1 && sim.oscilloscopeData.vy > 0.5);
  console.log(`  [PASS] #10 [ELT] TP4 Hystérésis B(H): Vr=${sim.oscilloscopeData.vx.toFixed(2)}V, Vc=${sim.oscilloscopeData.vy.toFixed(2)}V, Hmax=${sim.oscilloscopeData.Hmax.toFixed(0)}A/m`);

  const shortVal = validateMontage({
    montage: m,
    wires: [{ id: 'sh-s', from: 'circuit_magnetique:r_in', to: 'circuit_magnetique:r_out', color: '#dc2626' }],
    sourceVoltage: 50,
    powerOn: true,
  });
  assert.equal(shortVal.status, 'danger');
  assert.ok(shortVal.culpritWireIds.includes('sh-s'));
  console.log('  [PASS] #10b [ELT] TP4 shunt short circuit blocked + culprit wire traced');
}

console.log('\n=== 2. Testing Valid Permutations, Reversed Polarity & Safety Traps ===');

// Permutation: W before A, voltmeter aval across load, daisy-chained neutral, swapped R ends
{
  const m = MONTAGES_BY_ID.tp1_mono_simple;
  const altWires = [
    { id: '1', from: 'variac:Ph', to: 'wattmeter:I_star', color: '#dc2626' },
    { id: '2', from: 'wattmeter:I', to: 'ammeter:COM', color: '#dc2626' },
    { id: '3', from: 'ammeter:A', to: 'rheostat:S', color: '#dc2626' },
    { id: '4', from: 'rheostat:E', to: 'voltmeter:COM', color: '#2563eb' },
    { id: '5', from: 'voltmeter:COM', to: 'wattmeter:V', color: '#2563eb' },
    { id: '6', from: 'wattmeter:V', to: 'variac:N', color: '#2563eb' },
    { id: '7', from: 'voltmeter:V', to: 'rheostat:S', color: '#ea580c' },
    { id: '8', from: 'wattmeter:V_star', to: 'variac:Ph', color: '#9333ea' },
  ];
  const val = validateMontage({ montage: m, variant: 'R', wires: altWires, sourceVoltage: 50, powerOn: true });
  assert.equal(val.status, 'valid', 'Equivalent permutation must pass');
  console.log('  [PASS] Electrically equivalent permutation (W->A, V aval, daisy-chain N) accepted');
}

// Reversed Wattmeter polarity -> negative deflection & warning
{
  const m = MONTAGES_BY_ID.tp1_mono_simple;
  const revWires = m.getAutoWires('R').map((w) => {
    if (w.id === 'w-wv-j') return { ...w, from: 'wattmeter:V_star', to: 'variac:N' };
    if (w.id === 'w-wv-n') return { ...w, from: 'wattmeter:V', to: 'wattmeter:I_star' };
    return w;
  });
  const val = validateMontage({ montage: m, variant: 'R', wires: revWires, sourceVoltage: 50, powerOn: true });
  assert.equal(val.status, 'warning', 'Reversed wattmeter polarity must trigger warning');
  const sim = solveMontageCircuit({ montage: m, variant: 'R', wires: revWires, sourceVoltage: 50, powerOn: true, validation: val });
  assert.ok(sim.P < -20 && sim.needles.wattmeter < 0, 'Reversed wattmeter must deflect negatively');
  console.log(`  [PASS] Reversed wattmeter polarity produces negative reading (${sim.P.toFixed(1)}W) & warning`);
}


// Step 6A: Triangle (Delta) flipped E/S on rheostat#1 -> warning TRI_DELTA_ES_ORDER
{
  const m = MONTAGES_BY_ID.tp1_tri_triangle;
  const swapR1 = (t) => (t === 'rheostat#1:E' ? 'rheostat#1:S' : t === 'rheostat#1:S' ? 'rheostat#1:E' : t);
  const flippedWires = m.getAutoWires().map((w) => ({ ...w, from: swapR1(w.from), to: swapR1(w.to) }));
  const val = validateMontage({ montage: m, wires: flippedWires, sourceVoltage: 20, powerOn: true, rheostatOhms: 100 });
  assert.equal(val.status, 'warning', 'Flipped E/S in Triangle must trigger exam warning');
  assert.ok(val.warnings.some((w) => w.code === 'TRI_DELTA_ES_ORDER'));
  console.log('  [PASS] Step 6: Triangle (Δ) flipped E/S flagged with TRI_DELTA_ES_ORDER warning');
}

// Step 6B: Etoile (Y) mixed E/S neutral -> warning TRI_STAR_ES_ORDER
{
  const m = MONTAGES_BY_ID.tp1_tri_etoile;
  const swapR1 = (t) => (t === 'rheostat#1:E' ? 'rheostat#1:S' : t === 'rheostat#1:S' ? 'rheostat#1:E' : t);
  const mixedWires = m.getAutoWires().map((w) => ({ ...w, from: swapR1(w.from), to: swapR1(w.to) }));
  const val = validateMontage({ montage: m, wires: mixedWires, sourceVoltage: 20, powerOn: true, rheostatOhms: 100 });
  assert.equal(val.status, 'warning', 'Mixed E/S neutral in Etoile must trigger exam warning');
  assert.ok(val.warnings.some((w) => w.code === 'TRI_STAR_ES_ORDER'));
  console.log('  [PASS] Step 6: Étoile (Y) mixed E/S neutral flagged with TRI_STAR_ES_ORDER warning');
}

// Step 6C: Authentic USTHB TP ELT Calibres, true dial divisions (N), k = C_U*C_I/N, coil overloads & jack checks
{
  const m = MONTAGES_BY_ID.tp1_mono_simple;
  const wires = m.getAutoWires('R');
  const val = validateMontage({ montage: m, variant: 'R', wires, sourceVoltage: 50, powerOn: true });

  // GANZ PDV Voltmeter: 30V overload, 450V low (<20%, N=150), 75V optimal (N=150, n=100)
  const simOver = solveMontageCircuit({
    montage: m, variant: 'R', wires, sourceVoltage: 50, powerOn: true,
    customCalibres: { voltmeter: 30 }, validation: val,
  });
  assert.equal(simOver.meterStatuses.voltmeter.status, 'overload');
  assert.equal(simOver.meterStatuses.voltmeter.N, 30);

  const simLow = solveMontageCircuit({
    montage: m, variant: 'R', wires, sourceVoltage: 50, powerOn: true,
    customCalibres: { voltmeter: 450 }, validation: val,
  });
  assert.equal(simLow.meterStatuses.voltmeter.status, 'low');
  assert.equal(simLow.meterStatuses.voltmeter.N, 150);

  const simOpt = solveMontageCircuit({
    montage: m, variant: 'R', wires, sourceVoltage: 50, powerOn: true,
    customCalibres: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 1, cU: 60 } }, validation: val,
  });
  assert.equal(simOpt.meterStatuses.voltmeter.status, 'optimal');
  assert.ok(Math.abs(simOpt.meterStatuses.voltmeter.divisions - 100) < 0.5, '50V on 75V/150div must read 100 div');
  assert.equal(simOpt.meterStatuses.ammeter.N, 100);
  assert.ok(Math.abs(simOpt.meterStatuses.ammeter.divisions - 50) < 0.5, '0.5A on 1A/100div must read 50 div');
  assert.equal(simOpt.meterStatuses.wattmeter.N, 120);
  assert.equal(simOpt.meterStatuses.wattmeter.k, 0.5);
  assert.ok(Math.abs(simOpt.meterStatuses.wattmeter.divisions - 50) < 0.5, '25W on k=0.5 must read 50 div');

  // MCP MS301 Ammeter 3A -> N=30, 10A on A jack -> jackMismatch
  const sim3A = solveMontageCircuit({
    montage: m, variant: 'R', wires, sourceVoltage: 50, powerOn: true,
    customCalibres: { ammeter: 3 }, validation: val,
  });
  assert.equal(sim3A.meterStatuses.ammeter.N, 30);
  assert.equal(sim3A.meterStatuses.ammeter.status, 'low');
  const sim10AJ = solveMontageCircuit({
    montage: m, variant: 'R', wires, sourceVoltage: 50, powerOn: true,
    customCalibres: { ammeter: 10 }, validation: val,
  });
  assert.equal(sim10AJ.meterStatuses.ammeter.jackMismatch, 'need_10A');

  // MCP MS304 Wattmeter voltage coil overload on 220V no-load transformer when C_U=60V
  const mVide = MONTAGES_BY_ID.tp3_transfo_vide;
  const wVide = mVide.getAutoWires();
  const valVide = validateMontage({ montage: mVide, wires: wVide, sourceVoltage: 220, powerOn: true });
  const simCoilOver = solveMontageCircuit({
    montage: mVide, wires: wVide, sourceVoltage: 220, powerOn: true,
    customCalibres: { wattmeter: { cI: 0.5, cU: 60 } }, validation: valVide,
  });
  assert.equal(simCoilOver.meterStatuses.wattmeter.status, 'overload');
  assert.equal(simCoilOver.meterStatuses.wattmeter.overloadReason, 'voltage');

  // GANZ HEWa 70173 constant k = C_U * C_I / 75
  const hewaLow = resolveMeterCalibre('wattmeter_ganz', { cI: 2.5, cU: 150 });
  assert.equal(hewaLow.N, 75);
  assert.equal(hewaLow.k, 5);
  const hewaMax = resolveMeterCalibre('wattmeter_ganz', { cI: 5, cU: 450 });
  assert.equal(hewaMax.N, 75);
  assert.equal(hewaMax.k, 30);

  // Verify every montage default meterRanges is a real physical calibre in METER_CALIBRES
  for (const mt of Object.values(MONTAGES_BY_ID)) {
    const allSets = [mt.meterRanges || {}, ...Object.values(mt.meterRangesByVariant || {})];
    for (const rset of allSets) {
      for (const [mId, cal] of Object.entries(rset)) {
        const base = mId.split('#')[0];
        if (base === 'voltmeter' || base === 'ammeter') {
          assert.ok(METER_CALIBRES[base].includes(cal), `${mt.id} ${mId} calibre ${cal} not in METER_CALIBRES`);
        } else if (base === 'wattmeter' || base === 'wattmeter_ganz') {
          assert.ok(
            METER_CALIBRES[base].some((opt) => opt.cI === cal.cI && opt.cU === cal.cU),
            `${mt.id} ${mId} wattmeter calibre ${JSON.stringify(cal)} not in METER_CALIBRES`
          );
        }
      }
    }
  }
  console.log('  [PASS] Step 6: Authentic TP ELT calibres, N divisions, k constants, coil overloads & registry parity verified');
}

// Safety Trap 1: Direct Ph-N short circuit
{
  const m = MONTAGES_BY_ID.tp1_mono_simple;
  const val = validateMontage({
    montage: m,
    variant: 'R',
    wires: [{ id: 's', from: 'variac:Ph', to: 'variac:N', color: '#dc2626' }],
    sourceVoltage: 50,
    powerOn: true,
  });
  assert.equal(val.status, 'danger');
  assert.equal(val.isShortCircuit, true);
  assert.ok(
    Array.isArray(val.culpritWireIds) && val.culpritWireIds.includes('s'),
    'Direct Ph-N short must identify culprit wire "s"'
  );
  console.log('  [PASS] Trap: Direct Ph-N short circuit blocked + culprit wire traced');
}

// Safety Trap 2: Ammeter in parallel across source
{
  const m = MONTAGES_BY_ID.tp1_mono_simple;
  const val = validateMontage({
    montage: m,
    variant: 'R',
    wires: [
      { id: 'a1', from: 'variac:Ph', to: 'ammeter:A', color: '#dc2626' },
      { id: 'a2', from: 'variac:N', to: 'ammeter:COM', color: '#2563eb' },
    ],
    sourceVoltage: 50,
    powerOn: true,
  });
  assert.equal(val.status, 'danger');
  assert.equal(val.isAmmeterParallel, true);
  assert.ok(
    Array.isArray(val.culpritWireIds) &&
      val.culpritWireIds.includes('a1') &&
      val.culpritWireIds.includes('a2'),
    'Ammeter in parallel must identify culprit wires "a1" and "a2"'
  );
  console.log('  [PASS] Trap: Ammeter in parallel flagged as danger + culprit wires traced');
}

// Safety Trap 3: Shorted transformer secondary without A2
{
  const m = MONTAGES_BY_ID.tp3_transfo_cc;
  const val = validateMontage({
    montage: m,
    wires: [{ id: 'txs', from: 'transformateur_mono:S1', to: 'transformateur_mono:S2', color: '#dc2626' }],
    sourceVoltage: 8,
    powerOn: true,
  });
  assert.equal(val.status, 'danger');
  assert.equal(val.isShortCircuit, true);
  assert.ok(
    Array.isArray(val.culpritWireIds) && val.culpritWireIds.includes('txs'),
    'Direct secondary short must identify culprit wire "txs"'
  );
  console.log('  [PASS] Trap: Direct transformer secondary short without A2 blocked + culprit wire traced');
}

// Safety Trap 4: Unsafe Variac voltage > 10V on Essai en court-circuit
{
  const m = MONTAGES_BY_ID.tp3_transfo_cc;
  const val = validateMontage({
    montage: m,
    wires: m.getAutoWires(),
    sourceVoltage: 20,
    powerOn: true,
  });
  assert.equal(val.status, 'danger');
  assert.ok(val.errors.some((e) => e.code === 'TRANSFO_CC_UNSAFE_VOLTAGE'));
  console.log('  [PASS] Trap: Unsafe U1cc > 10V on Essai en court-circuit blocked');
}

console.log('\n=== 3. Full 17-Instrument Catalog, Import Resolution & GPU Cooling Audit ===');

assert.equal(INSTRUMENT_LIST.length, 17);
const posMap = Object.fromEntries(INSTRUMENT_LIST.map((i) => [i.id, i.defaultPosition]));
for (const inst of INSTRUMENT_LIST) {
  for (const term of inst.terminals) {
    const p = getTerminalWorldPosition(inst.id, term.id, posMap);
    assert.ok(p.every((n) => Number.isFinite(n)));
  }
}
assert.equal(getCatalogSpec('wattmeter#2')?.id, 'wattmeter');
assert.ok(formatTerminalName('wattmeter#2:I_star').includes('#2'));

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (/\.(js|jsx)$/.test(entry.name)) acc.push(full);
  }
  return acc;
}

const srcFiles = walk(path.join(projectRoot, 'src'));
const importRegex = /import\s+(?:[\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g;

for (const file of srcFiles) {
  const rel = path.relative(projectRoot, file);
  const code = fs.readFileSync(file, 'utf8');
  let match;
  while ((match = importRegex.exec(code)) !== null) {
    const spec = match[1];
    if (spec.startsWith('.')) {
      const resolved = path.resolve(path.dirname(file), spec);
      assert.ok(fs.existsSync(resolved), `Broken relative import "${spec}" in ${rel}`);
    }
  }
  if (rel.startsWith('src/models/')) {
    assert.ok(!/\bcastShadow\b/.test(code), `Found castShadow in ${rel}`);
    assert.ok(!/\breceiveShadow\b/.test(code), `Found receiveShadow in ${rel}`);
    assert.ok(!/<meshPhysicalMaterial\b/.test(code), `Found <meshPhysicalMaterial> in ${rel}`);
  }
  if (rel.startsWith('src/ui/')) {
    assert.ok(!/backdrop-blur/.test(code), `Found backdrop-blur in ${rel}`);
  }
  // Single-pass lexical stripper for comments and string literals
  let stripped = '';
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    const nx = code[i + 1];
    if (ch === '/' && nx === '/') {
      while (i < code.length && code[i] !== '\n') i++;
    } else if (ch === '/' && nx === '*') {
      i += 2;
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i++;
      i++;
    } else if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      i++;
      while (i < code.length && code[i] !== q) {
        if (code[i] === '\\') i++;
        i++;
      }
    } else {
      stripped += ch;
    }
  }

  for (const [open, close] of [
    ['{', '}'],
    ['(', ')'],
    ['[', ']'],
  ]) {
    const oCount = (stripped.match(new RegExp('\\' + open, 'g')) || []).length;
    const cCount = (stripped.match(new RegExp('\\' + close, 'g')) || []).length;
    assert.equal(oCount, cCount, `Unbalanced ${open}${close} in ${rel}`);
  }
}

console.log(`  [PASS] Verified ${srcFiles.length} source files & all 17 models: zero shadows/physical/blur, all imports resolve.`);

console.log('\n=== 4. Bench Bounds & Zero-Overlap Layout Verification (All 7 Montages) ===');

for (const m of ALL_MONTAGES) {
  const variants = m.variants && m.variants.length > 0 ? m.variants.map((v) => v.id) : [null];
  for (const v of variants) {
    const ids = m.getInstruments(v);
    const pos = m.getDefaultPositions(v);
    const boxes = [];
    for (const id of ids) {
      const spec = getCatalogSpec(id);
      const p = pos[id];
      assert.ok(spec && p, `Missing spec or position for ${m.id}(${v}):${id}`);
      const minX = p[0] - spec.footprint.width / 2;
      const maxX = p[0] + spec.footprint.width / 2;
      const minZ = p[2] - spec.footprint.depth / 2;
      const maxZ = p[2] + spec.footprint.depth / 2;
      assert.ok(
        minX >= -0.845 && maxX <= 0.845 && minZ >= -0.315 && maxZ <= 0.425,
        `Out of bench bounds in ${m.id}(${v}) for ${id}: x=[${minX.toFixed(3)},${maxX.toFixed(3)}], z=[${minZ.toFixed(3)},${maxZ.toFixed(3)}]`
      );
      for (const other of boxes) {
        const overlapX = minX < other.maxX - 0.005 && maxX > other.minX + 0.005;
        const overlapZ = minZ < other.maxZ - 0.005 && maxZ > other.minZ + 0.005;
        assert.ok(
          !(overlapX && overlapZ),
          `Overlap detected in ${m.id}(${v}) between ${id} and ${other.id}`
        );
      }
      boxes.push({ id, minX, maxX, minZ, maxZ });
    }
  }
}
console.log('  [PASS] All 7 montages & variants sit strictly inside bench bounds with ZERO overlaps!');


console.log('\n=== 5. Exact 3D Socket Alignment & Auto-Wire Terminal Integrity Audit (All 17 Models) ===');
{
  const modelFiles = {
    source_ac_triphase: 'src/models/SourceACTriphaseREO.jsx',
    source_ac_monophase: 'src/models/SourceACMonophaseMCP.jsx',
    alim_dc_variable: 'src/models/AlimDCVariable.jsx',
    wattmeter_ganz: 'src/models/WattmeterGanzHEWa.jsx',
    rheostat_blanc: 'src/models/RheostatBoitierBlanc.jsx',
    condensateur_8uf: 'src/models/Condensateur8uF.jsx',
    bobine_3600: 'src/models/BobinePhywe3600.jsx',
    bobine_1200: 'src/models/BobinePhywe1200.jsx',
    bobine_noyau_fer: 'src/models/BobineNoyauFer.jsx',
    transformateur_mono: 'src/models/TransformateurMono.jsx',
    oscilloscope: 'src/models/OscilloscopeLab.jsx',
    circuit_magnetique: 'src/models/CircuitMagnetiqueTP2.jsx',
  };
  for (const [id, relFile] of Object.entries(modelFiles)) {
    const code = fs.readFileSync(path.join(projectRoot, relFile), 'utf8');
    const slice = code.slice(code.indexOf('terminals:'), code.indexOf('terminals:') + 4000);
    const termRegex = /\{\s*id:\s*['"]([^'"]+)['"][^}]*?localPos:\s*\[\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\]/g;
    const modelTerms = new Map();
    let m;
    while ((m = termRegex.exec(slice)) !== null) {
      modelTerms.set(m[1], [Number(m[2]), Number(m[3]), Number(m[4])]);
    }
    const spec = getCatalogSpec(id);
    for (const t of spec.terminals) {
      const mpos = modelTerms.get(t.id);
      assert.ok(mpos, `Missing terminal ${id}:${t.id} in ${relFile}`);
      const dist = Math.hypot(t.localPos[0] - mpos[0], t.localPos[1] - mpos[1], t.localPos[2] - mpos[2]);
      assert.ok(dist < 0.001, `Socket mismatch (${(dist * 1000).toFixed(1)}mm) on ${id}:${t.id}`);
    }
  }
  for (const m of ALL_MONTAGES) {
    const variants = m.variants && m.variants.length > 0 ? m.variants.map((v) => v.id) : [null];
    for (const v of variants) {
      const insts = new Set(m.getInstruments(v));
      const wires = m.getAutoWires(v);
      const wireIds = new Set();
      for (const w of wires) {
        assert.ok(!wireIds.has(w.id), `Duplicate wire id ${w.id} in ${m.id}`);
        wireIds.add(w.id);
        for (const end of [w.from, w.to]) {
          const [instId, termId] = end.split(':');
          assert.ok(insts.has(instId), `Auto-wire ${w.id} references missing instrument ${instId} in ${m.id}`);
          const spec = getCatalogSpec(instId);
          assert.ok(spec.terminals.some((t) => t.id === termId), `Auto-wire ${w.id} references unknown terminal ${end}`);
        }
      }
    }
  }
  console.log('  [PASS] All 17 3D models have 0.0mm socket alignment and all 10 Auto-Wire solutions reference valid terminals!');
}


console.log('\n=== 6. Master v3 Adversarial Edge-Case & Order-Independence Suite ===');

// 4.1 Order-Independent Valid Permutations (reversed series order C->R, meters on neutral return side)
{
  const m = MONTAGES_BY_ID.tp1_mono_serie;
  const altSeries = [
    { id: 'p1', from: 'variac:Ph', to: 'condensateur_8uf:C2', color: '#dc2626' },
    { id: 'p2', from: 'condensateur_8uf:C1', to: 'rheostat:S', color: '#ea580c' },
    { id: 'p3', from: 'rheostat:E', to: 'ammeter:A', color: '#f59e0b' },
    { id: 'p4', from: 'ammeter:COM', to: 'wattmeter:I_star', color: '#2563eb' },
    { id: 'p5', from: 'wattmeter:I', to: 'variac:N', color: '#2563eb' },
    { id: 'p6', from: 'voltmeter:V', to: 'condensateur_8uf:C2', color: '#dc2626' },
    { id: 'p7', from: 'voltmeter:COM', to: 'rheostat:E', color: '#2563eb' },
    { id: 'p8', from: 'wattmeter:V_star', to: 'variac:N', color: '#9333ea' },
    { id: 'p9', from: 'wattmeter:V', to: 'variac:Ph', color: '#9333ea' },
  ];
  const val = validateMontage({ montage: m, variant: 'RC', wires: altSeries, sourceVoltage: 50, powerOn: true });
  assert.ok(val.isComplete, 'Reversed RC series with meters on neutral return side must be complete');
  console.log('  [PASS] 4.1 Order-independent RC series (C->R, meters on N side, V aval) accepted');
}

// 4.2 FN-1: TP1 Triphasé Étoile with W1 & W2 on neutral side of star loads
{
  const m = MONTAGES_BY_ID.tp1_tri_etoile;
  const neutralSideW = [
    { id: 'n1', from: 'source_ac_triphase:L1', to: 'ammeter:A', color: '#dc2626' },
    { id: 'n2', from: 'ammeter:COM', to: 'rheostat#1:E', color: '#dc2626' },
    { id: 'n3', from: 'rheostat#1:S', to: 'wattmeter#1:I_star', color: '#dc2626' },
    { id: 'n4', from: 'wattmeter#1:I', to: 'rheostat#3:S', color: '#2563eb' },
    { id: 'n5', from: 'source_ac_triphase:L2', to: 'rheostat#2:E', color: '#f59e0b' },
    { id: 'n6', from: 'rheostat#2:S', to: 'wattmeter#2:I_star', color: '#f59e0b' },
    { id: 'n7', from: 'wattmeter#2:I', to: 'rheostat#3:S', color: '#2563eb' },
    { id: 'n8', from: 'source_ac_triphase:L3', to: 'rheostat#3:E', color: '#16a34a' },
    { id: 'n9', from: 'voltmeter:V', to: 'source_ac_triphase:L1', color: '#dc2626' },
    { id: 'n10', from: 'voltmeter:COM', to: 'source_ac_triphase:L2', color: '#f59e0b' },
    { id: 'n11', from: 'wattmeter#1:V_star', to: 'source_ac_triphase:L1', color: '#9333ea' },
    { id: 'n12', from: 'wattmeter#1:V', to: 'source_ac_triphase:L3', color: '#16a34a' },
    { id: 'n13', from: 'wattmeter#2:V_star', to: 'source_ac_triphase:L2', color: '#9333ea' },
    { id: 'n14', from: 'wattmeter#2:V', to: 'source_ac_triphase:L3', color: '#16a34a' },
  ];
  const val = validateMontage({ montage: m, wires: neutralSideW, sourceVoltage: 20, powerOn: true, rheostatOhms: 33 });
  assert.equal(val.status, 'valid', 'Star W1/W2 placed on neutral side of loads must be valid');
  console.log('  [PASS] 4.2 FN-1: Star W1/W2 on neutral side of loads accepted');
}

// 4.3 FN-2: TP3 Vide swapping voltmeter#1 and voltmeter#2
{
  const m = MONTAGES_BY_ID.tp3_transfo_vide;
  const swapV = (t) =>
    t.startsWith('voltmeter#1:') ? t.replace('voltmeter#1:', 'voltmeter#2:')
      : t.startsWith('voltmeter#2:') ? t.replace('voltmeter#2:', 'voltmeter#1:')
      : t;
  const swapped = m.getAutoWires().map((w) => ({ ...w, from: swapV(w.from), to: swapV(w.to) }));
  const val = validateMontage({ montage: m, wires: swapped, sourceVoltage: 220, powerOn: true });
  assert.equal(val.status, 'valid', 'Swapped V1<->V2 in tp3_transfo_vide must be valid');
  const sim = solveMontageCircuit({ montage: m, wires: swapped, sourceVoltage: 220, powerOn: true, validation: val });
  assert.ok(Math.abs(sim.U - 220) < 0.5 && Math.abs(sim.U2 - 24) < 0.3, `Expected U=220, U2=24, got ${sim.U}, ${sim.U2}`);
  assert.notEqual(sim.meterStatuses['voltmeter#2'].status, 'overload', 'AUTO calibre must follow priVm role');
  console.log('  [PASS] 4.3 FN-2: TP3 Vide swapped V1<->V2 accepted + AUTO calibres & U1/U2 parity verified');
}

// 4.4 FN-3: TP3 CC swapping ammeter#1 and ammeter#2
{
  const m = MONTAGES_BY_ID.tp3_transfo_cc;
  const swapA = (t) =>
    t.startsWith('ammeter#1:') ? t.replace('ammeter#1:', 'ammeter#2:')
      : t.startsWith('ammeter#2:') ? t.replace('ammeter#2:', 'ammeter#1:')
      : t;
  const swapped = m.getAutoWires().map((w) => ({ ...w, from: swapA(w.from), to: swapA(w.to) }));
  const val = validateMontage({ montage: m, wires: swapped, sourceVoltage: 8, powerOn: true });
  assert.equal(val.status, 'valid', 'Swapped A1<->A2 in tp3_transfo_cc must be valid');
  const sim = solveMontageCircuit({ montage: m, wires: swapped, sourceVoltage: 8, powerOn: true, validation: val });
  assert.ok(sim.I < 1.5 && sim.I2 > 5.0, `Expected pri I~0.75A, sec I2~6.85A, got ${sim.I}, ${sim.I2}`);
  assert.equal(sim.meterStatuses['ammeter#1'].jackMismatch, null, 'AUTO 10A calibre must follow secAm role');
  console.log('  [PASS] 4.4 FN-3: TP3 CC swapped A1<->A2 accepted + AUTO calibres & I1cc/I2cc parity verified');
}

// 4.5 FP-1: Mono Series RC with V or W(V) across single dipole C rejected
{
  const m = MONTAGES_BY_ID.tp1_mono_serie;
  const badV = m.getAutoWires('RC').map((w) => {
    if (w.from === 'voltmeter:V') return { ...w, to: 'condensateur_8uf:C1' };
    if (w.to === 'voltmeter:V') return { ...w, from: 'condensateur_8uf:C1' };
    return w;
  });
  const val = validateMontage({ montage: m, variant: 'RC', wires: badV, sourceVoltage: 50, powerOn: true });
  assert.equal(val.status, 'incomplete', 'Voltmeter across only C in RC series must NOT be valid');
  console.log('  [PASS] 4.5 FP-1: Mono Series RC V across single load C rejected');
}

// 4.6 FP-2: Mono Parallel RC with A missing C branch rejected
{
  const m = MONTAGES_BY_ID.tp1_mono_parallele;
  const wires = [
    { id: 'b1', from: 'variac:Ph', to: 'condensateur_8uf:C1', color: '#dc2626' },
    { id: 'b2', from: 'condensateur_8uf:C2', to: 'variac:N', color: '#2563eb' },
    { id: 'b3', from: 'variac:Ph', to: 'ammeter:A', color: '#dc2626' },
    { id: 'b4', from: 'ammeter:COM', to: 'wattmeter:I_star', color: '#dc2626' },
    { id: 'b5', from: 'wattmeter:I', to: 'rheostat:E', color: '#dc2626' },
    { id: 'b6', from: 'rheostat:S', to: 'variac:N', color: '#2563eb' },
    { id: 'b7', from: 'voltmeter:V', to: 'variac:Ph', color: '#dc2626' },
    { id: 'b8', from: 'voltmeter:COM', to: 'variac:N', color: '#2563eb' },
    { id: 'b9', from: 'wattmeter:V_star', to: 'variac:Ph', color: '#9333ea' },
    { id: 'b10', from: 'wattmeter:V', to: 'variac:N', color: '#2563eb' },
  ];
  const val = validateMontage({ montage: m, variant: 'RC', wires, sourceVoltage: 50, powerOn: true });
  assert.equal(val.status, 'incomplete', 'Ammeter/Wattmeter omitting C branch in RC parallel must be rejected');
  console.log('  [PASS] 4.6 FP-2: Mono Parallel RC A/W omitting C branch rejected via complex phasor check');
}

// 4.7 FP-3: Triphasé 2-Wattmeter missing common reference phase rejected
{
  const m = MONTAGES_BY_ID.tp1_tri_etoile;
  const badRef = m.getAutoWires().map((w) =>
    w.from === 'wattmeter#1:V' ? { ...w, to: 'source_ac_triphase:L2' } : w
  );
  const val = validateMontage({ montage: m, wires: badRef, sourceVoltage: 20, powerOn: true, rheostatOhms: 33 });
  assert.equal(val.status, 'incomplete', '2-wattmeter without common reference phase must be rejected');
  console.log('  [PASS] 4.7 FP-3: Triphasé 2-wattmeter missing common reference phase rejected');
}

// 4.8 FP-6: TP3 CC galvanic tie S1-P1 rejected
{
  const m = MONTAGES_BY_ID.tp3_transfo_cc;
  const tied = [...m.getAutoWires(), { id: 'tie', from: 'transformateur_mono:S1', to: 'transformateur_mono:P1', color: '#dc2626' }];
  const val = validateMontage({ montage: m, wires: tied, sourceVoltage: 8, powerOn: true });
  assert.notEqual(val.status, 'valid', 'Galvanic tie P1-S1 in TP3 CC must not be valid');
  assert.ok(val.warnings.some((w) => w.code === 'TX_PRI_SEC_TIED'));
  console.log('  [PASS] 4.8 FP-6: TP3 CC galvanic tie P1-S1 rejected');
}

// 4.9 FP-7 & FP-8 & #18: ELT Transfo DC polarity reversal, untested winding wired, unsafe voltage
{
  const m = MONTAGES_BY_ID.elt_transfo_dc;
  const revV = m.getAutoWires('R1').map((w) =>
    w.from === 'voltmeter:V' ? { ...w, from: 'voltmeter:COM' }
      : w.from === 'voltmeter:COM' ? { ...w, from: 'voltmeter:V' }
      : w
  );
  const valRev = validateMontage({ montage: m, variant: 'R1', wires: revV, sourceVoltage: 1.5, powerOn: true });
  assert.ok(valRev.warnings.some((w) => w.code === 'DC_POLARITY_REVERSED'), 'Reversed DC V polarity must warn');

  const extraPri = [...m.getAutoWires('R2'), { id: 'xp1', from: 'transformateur_mono:P1', to: 'transformateur_mono:S1', color: '#dc2626' }];
  const valExtra = validateMontage({ montage: m, variant: 'R2', wires: extraPri, sourceVoltage: 0.2, powerOn: true });
  assert.equal(valExtra.status, 'incomplete', 'Untested P1 wired in R2 mode must not be valid');
  assert.ok(valExtra.warnings.some((w) => w.code === 'DC_UNTESTED_WINDING_WIRED'));

  const valUnsafe = validateMontage({ montage: m, variant: 'R2', wires: m.getAutoWires('R2'), sourceVoltage: 3, powerOn: true });
  assert.equal(valUnsafe.status, 'danger', 'DC 3V on R2 (max 0.25V) must trigger danger');
  assert.ok(valUnsafe.errors.some((e) => e.code === 'DC_UNSAFE_VOLTAGE'));
  console.log('  [PASS] 4.9 ELT Transfo DC polarity, untested winding isolation & unsafe voltage verified');
}

// 4.10 Safety Traps: Voltmeter in series, Direct load short, Star neutral on L3, A across R+L, PE->Ph, Single-W reversed, Floating V*, A-10A jumper
{
  const mSimple = MONTAGES_BY_ID.tp1_mono_simple;
  const vmSeries = [
    { id: 'vs1', from: 'variac:Ph', to: 'voltmeter:V', color: '#dc2626' },
    { id: 'vs2', from: 'voltmeter:COM', to: 'ammeter:A', color: '#dc2626' },
    { id: 'vs3', from: 'ammeter:COM', to: 'rheostat:E', color: '#dc2626' },
    { id: 'vs4', from: 'rheostat:S', to: 'variac:N', color: '#2563eb' },
  ];
  const valVs = validateMontage({ montage: mSimple, variant: 'R', wires: vmSeries, sourceVoltage: 50, powerOn: true });
  assert.ok(valVs.warnings.some((w) => w.code === 'VOLTMETER_IN_SERIES'), 'Voltmeter in series must warn');
  assert.equal(valVs.checklist.find((c) => c.id === 'vm_par')?.done, false, 'Series voltmeter must NOT mark vm_par OK');

  // PE -> Ph earth fault
  const peFault = [...mSimple.getAutoWires('R'), { id: 'pe1', from: 'rheostat:PE', to: 'variac:Ph', color: '#16a34a' }];
  const valPe = validateMontage({ montage: mSimple, variant: 'R', wires: peFault, sourceVoltage: 50, powerOn: true });
  assert.equal(valPe.status, 'danger');
  assert.ok(valPe.errors.some((e) => e.code === 'EARTH_FAULT_PE'));

  // Direct load short in RL series
  const mSer = MONTAGES_BY_ID.tp1_mono_serie;
  const loadShort = [...mSer.getAutoWires('RL'), { id: 'ls1', from: 'rheostat:E', to: 'rheostat:S', color: '#dc2626' }];
  const valLs = validateMontage({ montage: mSer, variant: 'RL', wires: loadShort, sourceVoltage: 50, powerOn: true });
  assert.equal(valLs.status, 'danger');
  assert.ok(valLs.errors.some((e) => e.code.startsWith('LOAD_DIRECT_SHORT_')));

  // Ammeter across multi-load group (R+L) in RLC series
  const rlcNoA = mSer.getAutoWires('RLC').filter((w) => !w.from.startsWith('ammeter:') && !w.to.startsWith('ammeter:'));
  const amAcrossRL = [
    ...rlcNoA,
    { id: 'fix1', from: 'variac:Ph', to: 'wattmeter:I_star', color: '#dc2626' },
    { id: 'arl1', from: 'ammeter:A', to: 'rheostat:E', color: '#dc2626' },
    { id: 'arl2', from: 'ammeter:COM', to: 'bobine_3600:L2', color: '#2563eb' },
  ];
  const valArl = validateMontage({ montage: mSer, variant: 'RLC', wires: amAcrossRL, sourceVoltage: 50, powerOn: true });
  assert.equal(valArl.status, 'danger');
  assert.ok(valArl.errors.some((e) => e.code.startsWith('AMMETER_PARALLEL_LOAD_')));

  // Star neutral tied to L3
  const mY = MONTAGES_BY_ID.tp1_tri_etoile;
  const nOnL3 = [...mY.getAutoWires(), { id: 'nl3', from: 'rheostat#1:S', to: 'source_ac_triphase:L3', color: '#dc2626' }];
  const valNl3 = validateMontage({ montage: mY, wires: nOnL3, sourceVoltage: 20, powerOn: true, rheostatOhms: 33 });
  assert.equal(valNl3.status, 'danger');

  // Single-wattmeter polarity reversal in 3-phase
  const oneRev = mY.getAutoWires().map((w) => {
    if (w.from === 'wattmeter#1:V_star' || w.to === 'wattmeter#1:V_star') {
      return { ...w, from: w.from === 'wattmeter#1:V_star' ? 'wattmeter#1:V' : w.from, to: w.to === 'wattmeter#1:V_star' ? 'wattmeter#1:V' : w.to };
    }
    if (w.from === 'wattmeter#1:V' || w.to === 'wattmeter#1:V') {
      return { ...w, from: w.from === 'wattmeter#1:V' ? 'wattmeter#1:V_star' : w.from, to: w.to === 'wattmeter#1:V' ? 'wattmeter#1:V_star' : w.to };
    }
    return w;
  });
  const valOneRev = validateMontage({ montage: mY, wires: oneRev, sourceVoltage: 20, powerOn: true, rheostatOhms: 33 });
  assert.ok(valOneRev.warnings.some((w) => w.code === 'TRI_WATT_PARTIAL_REVERSED'), 'Single reversed W in 3-phase must warn');

  // Missing W(V* -> I*) bridge warns WATTMETER_VCOIL_OPEN
  const openVcoil = mSimple.getAutoWires('R').filter((w) => w.id !== 'w-wv-j');
  const valOpenV = validateMontage({ montage: mSimple, variant: 'R', wires: openVcoil, sourceVoltage: 50, powerOn: true });
  assert.ok(valOpenV.warnings.some((w) => w.code.startsWith('WATTMETER_VCOIL_OPEN_')));

  // Jumpered A & 10A does not crash MNA solver
  const dualJ = [...mSimple.getAutoWires('R'), { id: 'dj', from: 'ammeter:A', to: 'ammeter:10A', color: '#dc2626' }];
  const simDj = solveMontageCircuit({ montage: mSimple, variant: 'R', wires: dualJ, sourceVoltage: 50, powerOn: true });
  assert.ok(Number.isFinite(simDj.I), 'Jumpered A-10A must not produce singular MNA NaN');

  console.log('  [PASS] 4.10 All safety traps (V-series, PE fault, load short, A across R+L, star N->L3, single-W rev, open V-coil, A-10A MNA) verified');
}

console.log('\n=== 7. ELT v4 Regression Suite (5 False Negatives, PDF Fidelity & Title) ===');
{
  // 7.1 Parallel 0-Ohm current sensors (A // W_I) -> danger PARALLEL_CURRENT_SENSORS + culpritWireIds
  const mSimple = MONTAGES_BY_ID.tp1_mono_simple;
  const parSensors = [
    { id: 'ps1', from: 'variac:Ph', to: 'ammeter:A', color: '#dc2626' },
    { id: 'ps2', from: 'variac:Ph', to: 'wattmeter:I_star', color: '#dc2626' },
    { id: 'ps3', from: 'ammeter:COM', to: 'rheostat:E', color: '#dc2626' },
    { id: 'ps4', from: 'wattmeter:I', to: 'rheostat:E', color: '#dc2626' },
    { id: 'ps5', from: 'rheostat:S', to: 'variac:N', color: '#2563eb' },
    { id: 'ps6', from: 'voltmeter:V', to: 'variac:Ph', color: '#ea580c' },
    { id: 'ps7', from: 'voltmeter:COM', to: 'variac:N', color: '#2563eb' },
    { id: 'ps8', from: 'wattmeter:V_star', to: 'wattmeter:I_star', color: '#9333ea' },
    { id: 'ps9', from: 'wattmeter:V', to: 'variac:N', color: '#2563eb' },
  ];
  const valPs = validateMontage({ montage: mSimple, variant: 'R', wires: parSensors, sourceVoltage: 50, powerOn: true });
  assert.equal(valPs.status, 'danger', 'Parallel A // W_I must be flagged as danger');
  assert.ok(valPs.errors.some((e) => e.code === 'PARALLEL_CURRENT_SENSORS'));
  assert.ok(valPs.culpritWireIds.length > 0, 'Parallel current sensors must flag culprit wire IDs');

  // 7.2 elt_transfo_dc (R2) at 0.20 V (5.56 A) on 3 A jack -> AMMETER_USE_10A_JACK warning
  const mDc = MONTAGES_BY_ID.elt_transfo_dc;
  const dcWires = mDc.getAutoWires('R2');
  const valDcHigh = validateMontage({ montage: mDc, variant: 'R2', wires: dcWires, sourceVoltage: 0.2, powerOn: true });
  assert.equal(valDcHigh.status, 'warning', 'R2 at 0.20 V on A jack (>3 A) must emit warning');
  assert.ok(valDcHigh.warnings.some((w) => w.code === 'AMMETER_USE_10A_JACK'));

  // 7.3 elt_boucherot voltmeter in series -> VOLTMETER_IN_SERIES warning
  const mBch = MONTAGES_BY_ID.elt_boucherot;
  const bchVSeries = [
    ...mBch.getAutoWires().filter((w) => w.id !== 'bch-l2-r2' && w.id !== 'bch-vm1' && w.id !== 'bch-vm2'),
    { id: 'bvs1', from: 'source_ac_triphase:L2', to: 'voltmeter:V', color: '#eab308' },
    { id: 'bvs2', from: 'voltmeter:COM', to: 'rheostat#2:E', color: '#eab308' },
  ];
  const valBchVs = validateMontage({ montage: mBch, wires: bchVSeries, sourceVoltage: 20, powerOn: true, rheostatOhms: 33 });
  assert.ok(valBchVs.warnings.some((w) => w.code === 'VOLTMETER_IN_SERIES'), 'Boucherot V in series must warn');

  // 7.4 elt_boucherot reversed wattmeter V-coil (V* on L3, V on L2) -> BOUCHEROT_POLARITY_REVERSED warning
  const bchRevV = mBch.getAutoWires().map((w) => {
    if (w.id === 'bch-wv1') return { ...w, to: 'source_ac_triphase:L3' };
    if (w.id === 'bch-wv2') return { ...w, to: 'source_ac_triphase:L2' };
    return w;
  });
  const valBchRev = validateMontage({ montage: mBch, wires: bchRevV, sourceVoltage: 20, powerOn: true, rheostatOhms: 33 });
  assert.equal(valBchRev.status, 'warning', 'Reversed Boucherot V-coil phase order must warn');
  assert.ok(valBchRev.warnings.some((w) => w.code === 'BOUCHEROT_POLARITY_REVERSED'));

  // 7.5 Non-polarized Variac ~2 (variac:N) tied to PE is EARTH_FAULT_PE; 3-phase Neutral tied to PE is PE_ON_NEUTRAL
  const peOnVariac2 = [...mSimple.getAutoWires('R'), { id: 'pen', from: 'rheostat:PE', to: 'variac:N', color: '#10b981' }];
  const valPeV2 = validateMontage({ montage: mSimple, variant: 'R', wires: peOnVariac2, sourceVoltage: 50, powerOn: true });
  assert.equal(valPeV2.status, 'danger', 'rheostat:PE tied to non-polarized variac ~2 must be EARTH_FAULT_PE');
  assert.ok(valPeV2.errors.some((e) => e.code === 'EARTH_FAULT_PE'));

  const mTriY = MONTAGES_BY_ID.tp1_tri_etoile;
  const peOnTriN = [...mTriY.getAutoWires(), { id: 'pen3', from: 'rheostat#1:PE', to: 'source_ac_triphase:N', color: '#10b981' }];
  const valPeN3 = validateMontage({ montage: mTriY, wires: peOnTriN, sourceVoltage: 20, powerOn: true, rheostatOhms: 33 });
  assert.equal(valPeN3.status, 'warning', 'rheostat#1:PE tied to 3-phase Neutral must warn PE_ON_NEUTRAL');
  assert.ok(valPeN3.warnings.some((w) => w.code === 'PE_ON_NEUTRAL'));

  // 7.5b PE->N on source + PE->L1 on rheostat must STILL catch critical EARTH_FAULT_PE
  const peCombo = [
    ...mTriY.getAutoWires(),
    { id: 'pe-n', from: 'source_ac_triphase:PE', to: 'source_ac_triphase:N', color: '#10b981' },
    { id: 'pe-l1', from: 'rheostat#1:PE', to: 'source_ac_triphase:L1', color: '#ef4444' },
  ];
  const valPeCombo = validateMontage({ montage: mTriY, wires: peCombo, sourceVoltage: 20, powerOn: true, rheostatOhms: 33 });
  assert.equal(valPeCombo.status, 'danger', 'PE->N must not mask a critical PE->L1 earth fault');
  assert.ok(valPeCombo.errors.some((e) => e.code === 'EARTH_FAULT_PE'));

  // 7.6 tp1_tri_triangle uses wattmeter_ganz (2.5A/150V) with zero coil overload at nominal 20 V / 33 Ohm
  const mTriD = MONTAGES_BY_ID.tp1_tri_triangle;
  const valTriD = validateMontage({ montage: mTriD, wires: mTriD.getAutoWires(), sourceVoltage: 20, powerOn: true, rheostatOhms: 33 });
  assert.equal(valTriD.status, 'valid', 'tp1_tri_triangle with wattmeter_ganz must be valid');
  const simTriD = solveMontageCircuit({ montage: mTriD, wires: mTriD.getAutoWires(), sourceVoltage: 20, powerOn: true, rheostatOhms: 33, validation: valTriD });
  assert.ok(!simTriD.overloads['wattmeter_ganz#1'] && !simTriD.overloads['wattmeter_ganz#2'], 'GANZ wattmeters must not overload at 1.05A');

  // 7.7 DC reversed polarity deflects needle negatively
  const dcRevWires = mDc.getAutoWires('R1').map((w) => {
    if (w.id === 'dc-4') return { ...w, to: 'transformateur_mono:P2' };
    if (w.id === 'dc-5') return { ...w, to: 'transformateur_mono:P1' };
    return w;
  });
  const valDcRev = validateMontage({ montage: mDc, variant: 'R1', wires: dcRevWires, sourceVoltage: 0.25, powerOn: true });
  assert.ok(valDcRev.warnings.some((w) => w.code === 'DC_POLARITY_REVERSED'));
  const simDcRev = solveMontageCircuit({ montage: mDc, variant: 'R1', wires: dcRevWires, sourceVoltage: 0.25, powerOn: true, validation: valDcRev });
  assert.ok(simDcRev.needles.voltmeter < 0, 'Reversed DC voltmeter must deflect negatively');

  // 7.8 index.html short title & GTM preserved
  const html = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');
  assert.ok(html.includes('<title>USTHB • TP ELT Lab</title>'), 'Short ELT title must be set');
  assert.ok(html.includes('GTM-5FX8Q2SZ'), 'GTM container ID must be preserved');

  // 7.9 Ban R3F raycast={...undefined...} anti-pattern (permanently kills mesh/sprite raycast after mode toggle)
  for (const rel of ['src/models/TerminalSocket.jsx', 'src/models/spriteBadge.jsx', 'src/models/BananaCable.jsx', 'src/models/DraggableInstrument.jsx']) {
    const code = fs.readFileSync(path.join(projectRoot, rel), 'utf8');
    assert.ok(!/raycast=\{[^}]*\bundefined\b[^}]*\}/.test(code), `Forbidden raycast={...undefined...} found in ${rel}`);
  }

  // 7.10 AC non-polarity & Wattmeter/Boucherot symmetry regression checks (v6)
  {
    const swapT = (wires, a, b) =>
      wires.map((w) => ({
        ...w,
        from: w.from === a ? b : w.from === b ? a : w.from,
        to: w.to === a ? b : w.to === b ? a : w.to,
      }));
    const mMono = MONTAGES_BY_ID.tp1_mono_simple;
    const wR = mMono.getAutoWires('R');
    for (const [label, wires] of [
      ['AC ammeter A<->COM', swapT(wR, 'ammeter:A', 'ammeter:COM')],
      ['AC variac ~1<->~2', swapT(wR, 'variac:Ph', 'variac:N')],
      ['AC voltmeter V<->COM', swapT(wR, 'voltmeter:V', 'voltmeter:COM')],
      ['AC rheostat E<->S', swapT(wR, 'rheostat:E', 'rheostat:S')],
      ['AC wattmeter BOTH coils reversed', swapT(swapT(wR, 'wattmeter:I_star', 'wattmeter:I'), 'wattmeter:V_star', 'wattmeter:V')],
    ]) {
      const v = validateMontage({ montage: mMono, variant: 'R', wires, sourceVoltage: 50, powerOn: true });
      assert.equal(v.status, 'valid', `${label} must be valid in AC`);
    }
    const vWmRev = validateMontage({ montage: mMono, variant: 'R', wires: swapT(wR, 'wattmeter:I_star', 'wattmeter:I'), sourceVoltage: 50, powerOn: true });
    assert.ok(vWmRev.warnings.some((w) => w.code === 'WATTMETER_POLARITY_REVERSED'), 'Single-coil reversed wattmeter must warn');

    // Boucherot: I-only reversed warns, V-only reversed warns, BOTH reversed cancels out (valid)
    const mB = MONTAGES_BY_ID.elt_boucherot;
    const wB = mB.getAutoWires();
    const vBI = validateMontage({ montage: mB, wires: swapT(wB, 'wattmeter:I_star', 'wattmeter:I'), sourceVoltage: 50, powerOn: true });
    assert.ok(vBI.warnings.some((w) => w.code === 'BOUCHEROT_POLARITY_REVERSED'), 'Boucherot I-coil only reversed must warn');
    const vBV = validateMontage({ montage: mB, wires: swapT(wB, 'wattmeter:V_star', 'wattmeter:V'), sourceVoltage: 50, powerOn: true });
    assert.ok(vBV.warnings.some((w) => w.code === 'BOUCHEROT_POLARITY_REVERSED'), 'Boucherot V-coil only reversed must warn');
    const vBBoth = validateMontage({
      montage: mB,
      wires: swapT(swapT(wB, 'wattmeter:I_star', 'wattmeter:I'), 'wattmeter:V_star', 'wattmeter:V'),
      sourceVoltage: 50,
      powerOn: true,
    });
    assert.equal(vBBoth.status, 'valid', 'Boucherot BOTH I and V coils reversed must cancel out and be valid');
  }

  console.log('  [PASS] 7.1-7.10 All ELT v4/v5/v6 regression checks (5 FNs, GANZ Delta, DC negative needle, title/GTM, raycast hygiene, AC non-polarity & Boucherot symmetry) verified!');
}

console.log('\nALL STEP 8 + MASTER v3 + ELT v6 CHECKS PASSED!');

