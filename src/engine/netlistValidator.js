import { UnionFind } from './unionFind.js';
import { runComplexPhasorSolve } from './circuitSolver.js';
import { getCatalogSpec } from '../montages/instrumentCatalog.js';

function samePair(a1, a2, b1, b2) {
  return (a1 === b1 && a2 === b2) || (a1 === b2 && a2 === b1);
}

/**
 * Finds the exact physical wire IDs forming a fault path between startTerm and endTerm
 * (optionally traversing 0-Ohm internal bridges like ammeters or wattmeter current coils).
 */
function findFaultWireIds(startTerm, endTerm, wires, bridges = []) {
  const adj = new Map();
  const addEdge = (u, v, wireId) => {
    if (!adj.has(u)) adj.set(u, []);
    if (!adj.has(v)) adj.set(v, []);
    adj.get(u).push({ to: v, wireId });
    adj.get(v).push({ to: u, wireId });
  };
  for (const w of wires) {
    if (w.from && w.to) addEdge(w.from, w.to, w.id);
  }
  for (const [b1, b2] of bridges) {
    addEdge(b1, b2, null);
  }

  const visited = new Set([startTerm]);
  const parent = new Map(); // node -> { prev, wireId }
  const queue = [startTerm];
  let found = false;

  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur === endTerm) {
      found = true;
      break;
    }
    for (const edge of adj.get(cur) || []) {
      if (!visited.has(edge.to)) {
        visited.add(edge.to);
        parent.set(edge.to, { prev: cur, wireId: edge.wireId });
        queue.push(edge.to);
      }
    }
  }
  if (!found) return [];
  const ids = [];
  let node = endTerm;
  while (node !== startTerm) {
    const step = parent.get(node);
    if (!step) break;
    if (step.wireId) ids.push(step.wireId);
    node = step.prev;
  }
  return ids;
}

/**
 * Generalized Electrical Validator for ALL 7 USTHB Exam Montages.
 * Uses TWO real electrical layers (ZERO hardcoded wire-pair checks!):
 *  1. Safety Graph (Union-Find): treats Ammeters & Wattmeter current coils as 0 Ohm links
 *     to catch short circuits (Ph-N, L1-L2/L2-L3/L1-L3, shorted transformer secondary without A2),
 *     ammeter-in-parallel traps, and unsafe Variac voltage (>10V on Essai en court-circuit).
 *  2. Complex AC Phasor Probe: injects a safe test excitation (e.g. 50V / 20V / 220V / 10V)
 *     into the Complex MNA solver and checks real electrical invariants (currents, voltages,
 *     power balance, series vs parallel topology, star vs delta symmetry, transformer coupling).
 */
export function validateMontage({
  montage,
  variant = null,
  wires = [],
  sourceVoltage = 0,
  powerOn = false,
  rheostatOhms = 100,
}) {
  const instruments = montage.getInstruments ? montage.getInstruments(variant) : montage.instruments;
  const allTerms = [];
  for (const instId of instruments) {
    const spec = getCatalogSpec(instId);
    if (!spec) continue;
    for (const t of spec.terminals) {
      allTerms.push(`${instId}:${t.id}`);
    }
  }

  // Layer 1A: Wire-only Union-Find (equipotential nodes)
  const uf = new UnionFind(allTerms);
  const wiredTerms = new Set();
  for (const w of wires) {
    if (w.from && w.to) {
      uf.union(w.from, w.to);
      wiredTerms.add(w.from);
      wiredTerms.add(w.to);
    }
  }
  const hasWire = (t) => wiredTerms.has(t);

  // Layer 1B: Low-Z Safety Union-Find (adds 0 Ohm bridges for every Ammeter & Wattmeter I-coil)
  const ufLowZ = new UnionFind(allTerms);
  for (const w of wires) {
    if (w.from && w.to) ufLowZ.union(w.from, w.to);
  }
  const ammeters = instruments.filter((id) => id.split('#')[0] === 'ammeter');
  const voltmeters = instruments.filter((id) => id.split('#')[0] === 'voltmeter');
  const wattmeters = instruments.filter((id) => {
    const b = id.split('#')[0];
    return b === 'wattmeter' || b === 'wattmeter_ganz';
  });

  for (const am of ammeters) {
    if (hasWire(`${am}:A`)) ufLowZ.union(`${am}:A`, `${am}:COM`);
    if (hasWire(`${am}:10A`)) ufLowZ.union(`${am}:10A`, `${am}:COM`);
  }
  for (const wm of wattmeters) ufLowZ.union(`${wm}:I_star`, `${wm}:I`);

  const errors = [];
  const warnings = [];
  const culpritSet = new Set();
  let isShortCircuit = false;
  let isAmmeterParallel = false;

  // Identify source terminal pairs to guard against short circuits
  const sourcePairs = [];
  for (const instId of instruments) {
    const base = instId.split('#')[0];
    if (base === 'variac' || base === 'source_ac_monophase') {
      sourcePairs.push([`${instId}:Ph`, `${instId}:N`, 'Ph et N']);
    } else if (base === 'source_ac_triphase') {
      sourcePairs.push([`${instId}:L1`, `${instId}:L2`, 'L1 et L2']);
      sourcePairs.push([`${instId}:L2`, `${instId}:L3`, 'L2 et L3']);
      sourcePairs.push([`${instId}:L1`, `${instId}:L3`, 'L1 et L3']);
      sourcePairs.push([`${instId}:L1`, `${instId}:N`, 'L1 et N']);
      sourcePairs.push([`${instId}:L2`, `${instId}:N`, 'L2 et N']);
      sourcePairs.push([`${instId}:L3`, `${instId}:N`, 'L3 et N']);
    } else if (base === 'alim_dc_variable') {
      sourcePairs.push([`${instId}:PLUS`, `${instId}:MINUS`, '+ et - (DC)']);
    }
  }

  // SAFETY CHECK 1: Direct source short circuit (wire-only)
  for (const [t1, t2, label] of sourcePairs) {
    if (uf.connected(t1, t2)) {
      isShortCircuit = true;
      for (const wid of findFaultWireIds(t1, t2, wires)) culpritSet.add(wid);
      errors.push({
        code: `SHORT_DIRECT_${label}`,
        severity: 'critical',
        title: `Court-circuit direct entre ${label} !`,
        message: `Les bornes ${label} de la source sont reliées au même nœud électrique. Retirez le câble en défaut.`,
      });
      break;
    }
  }

  // SAFETY CHECK 2: Ammeter in parallel across source or across a passive load
  for (const am of ammeters) {
    const tA = hasWire(`${am}:10A`) ? `${am}:10A` : `${am}:A`;
    const tC = `${am}:COM`;
    if (!hasWire(tA) || !hasWire(tC)) continue;

    // Test if adding ONLY this ammeter shorts any source pair
    const ufAm = new UnionFind(allTerms);
    for (const w of wires) ufAm.union(w.from, w.to);
    ufAm.union(tA, tC);

    let shortsSource = false;
    for (const [s1, s2] of sourcePairs) {
      if (!uf.connected(s1, s2) && ufAm.connected(s1, s2)) {
        shortsSource = true;
        break;
      }
    }

    // Check if ammeter is wired directly across any passive load
    let acrossLoad = false;
    for (const instId of instruments) {
      const b = instId.split('#')[0];
      let p1 = null;
      let p2 = null;
      if (b === 'rheostat' || b === 'rheostat_blanc') {
        p1 = `${instId}:E`;
        p2 = `${instId}:S`;
      } else if (b.startsWith('bobine_')) {
        p1 = `${instId}:L1`;
        p2 = `${instId}:L2`;
      } else if (b === 'condensateur_8uf') {
        p1 = `${instId}:C1`;
        p2 = `${instId}:C2`;
      }
      if (p1 && hasWire(p1) && hasWire(p2) && uf.find(p1) !== uf.find(p2)) {
        if (samePair(uf.find(tA), uf.find(tC), uf.find(p1), uf.find(p2))) {
          acrossLoad = true;
          break;
        }
      }
    }

    if (shortsSource) {
      isShortCircuit = true;
      isAmmeterParallel = true;
      for (const [s1, s2] of sourcePairs) {
        for (const wid of findFaultWireIds(s1, s2, wires, [[tA, tC]])) culpritSet.add(wid);
      }
      errors.push({
        code: `AMMETER_PARALLEL_SOURCE_${am}`,
        severity: 'critical',
        title: `Ampèremètre (${am}) en parallèle sur la source !`,
        message:
          'Un ampèremètre a une résistance interne quasi nulle (0 Ω). Branché entre deux pôles de la source, il provoque un court-circuit destructeur.',
      });
    } else if (acrossLoad) {
      isAmmeterParallel = true;
      for (const w of wires) {
        if (w.from === tA || w.to === tA || w.from === tC || w.to === tC) culpritSet.add(w.id);
      }
      errors.push({
        code: `AMMETER_PARALLEL_LOAD_${am}`,
        severity: 'critical',
        title: `Ampèremètre (${am}) en parallèle sur une charge !`,
        message:
          'L’ampèremètre court-circuite la charge. Il doit toujours être inséré en SÉRIE dans la branche de courant.',
      });
    }
  }

  // SAFETY CHECK 3: Low-Z short through Wattmeter current coils or series meters without load
  if (!isShortCircuit) {
    for (const [s1, s2, label] of sourcePairs) {
      if (ufLowZ.connected(s1, s2)) {
        isShortCircuit = true;
        const lowZBridges = [
          ...ammeters.flatMap((a) => [[`${a}:A`, `${a}:COM`], [`${a}:10A`, `${a}:COM`]]),
          ...wattmeters.map((w) => [`${w}:I_star`, `${w}:I`]),
        ];
        for (const wid of findFaultWireIds(s1, s2, wires, lowZBridges)) culpritSet.add(wid);
        errors.push({
          code: `SHORT_LOWZ_${label}`,
          severity: 'critical',
          title: `Court-circuit à travers les bobines courant (${label}) !`,
          message:
            'Le courant relie deux pôles de la source uniquement par les appareils de mesure (0 Ω) sans traverser la charge.',
        });
        break;
      }
    }
  }

  // SAFETY CHECK 4: Transformer secondary safety (TP3 Essai à vide & Essai en court-circuit)
  const txId = instruments.find((id) => id.split('#')[0] === 'transformateur_mono');
  if (txId && montage.category === 'tp3_transfo') {
    const s1 = `${txId}:S1`;
    const s2 = `${txId}:S2`;
    if (uf.connected(s1, s2)) {
      isShortCircuit = true;
      for (const wid of findFaultWireIds(s1, s2, wires)) culpritSet.add(wid);
      errors.push({
        code: 'TRANSFO_SECONDARY_DIRECT_SHORT',
        severity: 'critical',
        title:
          montage.id === 'tp3_transfo_cc'
            ? 'Secondaire court-circuité directement sans A2 !'
            : 'Court-circuit interdit au secondaire en essai à vide !',
        message:
          montage.id === 'tp3_transfo_cc'
            ? 'En essai en court-circuit, le secondaire (S1–S2) doit être fermé à travers l’ampèremètre A2 (calibre 10 A), pas par un fil direct.'
            : 'En essai à vide, le secondaire (S1–S2) doit rester OUVERT (seul le voltmètre V2 est branché dessus).',
      });
    }
    if (montage.id === 'tp3_transfo_cc' && powerOn && sourceVoltage > 10) {
      errors.push({
        code: 'TRANSFO_CC_UNSAFE_VOLTAGE',
        severity: 'critical',
        title: 'Tension Variac dangereuse (> 10 V) en court-circuit !',
        message:
          'En essai en court-circuit, ne dépassez jamais U1cc ≤ 10 V au démarrage (risque de surintensité destructrice au secondaire). Ramenez le Variac à ≤ 10 V.',
      });
    }
  }

  // SAFETY CHECK 5: TP4 Circuit Magnetique shunt / capacitor / secondary direct short
  if (montage.category === 'elt_tp4_hysteresis') {
    const mcId = 'circuit_magnetique';
    if (uf.connected(`${mcId}:r_in`, `${mcId}:r_out`)) {
      isShortCircuit = true;
      for (const wid of findFaultWireIds(`${mcId}:r_in`, `${mcId}:r_out`, wires)) culpritSet.add(wid);
      errors.push({
        code: 'TP4_SHUNT_SHORT',
        severity: 'critical',
        title: 'Résistance shunt r (10 Ω) court-circuitée !',
        message: 'Les bornes r_in et r_out sont reliées ensemble (souvent à cause d’une boucle de masse GND). Retirez le câble en défaut.',
      });
    }
    if (uf.connected('condensateur_8uf:C1', 'condensateur_8uf:C2')) {
      isShortCircuit = true;
      for (const wid of findFaultWireIds('condensateur_8uf:C1', 'condensateur_8uf:C2', wires)) culpritSet.add(wid);
      errors.push({
        code: 'TP4_CAP_SHORT',
        severity: 'critical',
        title: 'Condensateur C (8 µF) court-circuité !',
        message: 'Les bornes C1 et C2 sont reliées au même nœud (vérifiez le branchement de la masse GND).',
      });
    }
  }

  // ==================== LAYER 2: COMPLEX AC PHASOR TOPOLOGY PROBE ====================
  // Run a safe nominal excitation through the Complex MNA solver to verify real electrical behavior!
  const probeU = montage.targetVoltage || 50;
  const probe =
    errors.length === 0
      ? runComplexPhasorSolve({
          instruments,
          wires,
          sourceVoltage: probeU,
          rheostatOhms,
        })
      : { ok: false, meterReadings: {}, loadMetrics: [] };

  let checklist = [];
  let isComplete = false;

  if (montage.category === 'tp1_mono') {
    const loads = probe.loadMetrics || [];
    const expectedLoads = instruments.filter((id) => {
      const b = id.split('#')[0];
      return b === 'rheostat' || b === 'rheostat_blanc' || b.startsWith('bobine_') || b === 'condensateur_8uf';
    });
    const allLoadsPowered =
      probe.ok &&
      loads.length === expectedLoads.length &&
      loads.every((l) => l.I > 0.01 && l.V > 0.5);

    // Distinguish series (all loads share the exact same current) vs parallel (all loads share the exact same voltage)
    let topologyMatches = allLoadsPowered;
    if (allLoadsPowered && loads.length >= 2) {
      if (montage.id === 'tp1_mono_serie') {
        const i0 = loads[0].I;
        topologyMatches = loads.every((l) => Math.abs(l.I - i0) / Math.max(i0, 1e-4) < 0.05);
      } else if (montage.id === 'tp1_mono_parallele') {
        const v0 = loads[0].V;
        topologyMatches = loads.every((l) => Math.abs(l.V - v0) / Math.max(v0, 1e-4) < 0.05);
      }
    }

    const amReading = ammeters[0] ? probe.meterReadings[ammeters[0]]?.value || 0 : 0;
    const vmReading = voltmeters[0] ? probe.meterReadings[voltmeters[0]]?.value || 0 : 0;
    const wmObj = wattmeters[0] ? probe.meterReadings[wattmeters[0]] : null;

    const amOk = topologyMatches && amReading > 0.01;
    const vmOk = probe.ok && Math.abs(vmReading - probeU) / probeU < 0.08;
    const wmCurrentOk = topologyMatches && wmObj && wmObj.I > 0.01;
    const wmVoltageOk = probe.ok && wmObj && Math.abs(wmObj.V - probeU) / probeU < 0.08;
    const wmOk = Boolean(wmCurrentOk && wmVoltageOk);

    // Check reversed wattmeter polarity (negative active power when real P > 0.2 W)
    if (wmOk && wmObj.value < -0.15) {
      warnings.push({
        code: 'WATTMETER_POLARITY_REVERSED',
        title: 'Polarité du Wattmètre inversée (P < 0)',
        message:
          'L’aiguille du wattmètre dévie en sens négatif : vérifiez que COM(I*) et COM(V*) sont reliés du même côté de la source.',
      });
    }

    const loadLabel =
      montage.id === 'tp1_mono_serie'
        ? 'Charges branchées en SÉRIE (même courant I dans chaque dipôle)'
        : montage.id === 'tp1_mono_parallele'
        ? 'Charges branchées en PARALLÈLE (même tension U sur chaque dipôle)'
        : 'Charge Z alimentée en série avec Ampèremètre (A) et Wattmètre (I*–I)';

    checklist = [
      { id: 'loads_series_par', label: loadLabel, done: Boolean(topologyMatches && amOk) },
      { id: 'vm_par', label: 'Voltmètre (V) en parallèle mesurant la tension U', done: vmOk },
      { id: 'wm_full', label: 'Wattmètre (W) : bobine courant en série + bobine tension en parallèle', done: wmOk },
    ];
    isComplete = errors.length === 0 && topologyMatches && amOk && vmOk && wmOk;
  } else if (montage.category === 'tp1_tri') {
    const loads = probe.loadMetrics || [];
    const expectedVphase = probeU / Math.sqrt(3);
    const expectedI =
      montage.id === 'tp1_tri_etoile' ? expectedVphase / rheostatOhms : probeU / rheostatOhms;

    // In Y: each load sees V = U/sqrt(3). In Delta: each load sees U!
    const targetLoadV = montage.id === 'tp1_tri_etoile' ? expectedVphase : probeU;
    const loadsBalanced =
      probe.ok &&
      loads.length === 3 &&
      loads.every(
        (l) =>
          Math.abs(l.V - targetLoadV) / Math.max(targetLoadV, 1) < 0.08 &&
          Math.abs(l.I - expectedI) / Math.max(expectedI, 0.01) < 0.08
      );

    const expectedLineI =
      montage.id === 'tp1_tri_etoile' ? expectedI : expectedI * Math.sqrt(3);
    const amReading = ammeters[0] ? probe.meterReadings[ammeters[0]]?.value || 0 : 0;
    const vmReading = voltmeters[0] ? probe.meterReadings[voltmeters[0]]?.value || 0 : 0;
    const w1 = wattmeters[0] ? probe.meterReadings[wattmeters[0]] : null;
    const w2 = wattmeters[1] ? probe.meterReadings[wattmeters[1]] : null;

    const amOk = loadsBalanced && Math.abs(amReading - expectedLineI) / expectedLineI < 0.1;
    const vmOk = probe.ok && Math.abs(vmReading - probeU) / probeU < 0.08;

    const expectedTotalP =
      montage.id === 'tp1_tri_etoile'
        ? (probeU * probeU) / rheostatOhms
        : (3 * probeU * probeU) / rheostatOhms;
    const sumW = (w1?.value || 0) + (w2?.value || 0);
    const twoWattOk =
      loadsBalanced &&
      w1 &&
      w2 &&
      w1.I > 0.01 &&
      w2.I > 0.01 &&
      Math.abs(Math.abs(sumW) - expectedTotalP) / expectedTotalP < 0.12;

    if (twoWattOk && sumW < 0) {
      warnings.push({
        code: 'TRI_WATT_REVERSED',
        title: 'Polarité inversée sur les Wattmètres triphasés',
        message: 'La somme W1 + W2 est négative : vérifiez le sens des bornes I*/V* sur W1 et W2.',
      });
    }

    // USTHB Exam Convention check:
    // - Triangle (Delta): strict ring Sortie -> Entree (S1->E2, S2->E3, S3->E1) without E-E or S-S
    // - Etoile (Y): neutral star point connects all 3 Sorties (S-S-S) or all 3 Entrees (E-E-E) without mixing
    if (loadsBalanced) {
      const triLoads = instruments.filter((id) => id.split('#')[0] === 'rheostat');
      if (triLoads.length === 3) {
        if (montage.id === 'tp1_tri_triangle') {
          const eRoots = triLoads.map((id) => uf.find(`${id}:E`));
          const sRoots = triLoads.map((id) => uf.find(`${id}:S`));
          let sameSideMix = false;
          for (let i = 0; i < 3; i++) {
            for (let j = i + 1; j < 3; j++) {
              if (eRoots[i] === eRoots[j] || sRoots[i] === sRoots[j]) {
                sameSideMix = true;
              }
            }
          }
          if (sameSideMix) {
            warnings.push({
              code: 'TRI_DELTA_ES_ORDER',
              title: 'Convention Sortie → Entrée non respectée en Triangle (Δ)',
              message:
                'Le montage fonctionne électriquement, mais en TP le prof demande la boucle stricte Sortie → Entrée (S1→E2, S2→E3, S3→E1) sans relier E–E ou S–S.',
            });
          }
        } else if (montage.id === 'tp1_tri_etoile') {
          const rootCounts = new Map();
          for (const id of triLoads) {
            for (const term of ['E', 'S']) {
              const r = uf.find(`${id}:${term}`);
              if (!rootCounts.has(r)) rootCounts.set(r, []);
              rootCounts.get(r).push(term);
            }
          }
          const starNode = Array.from(rootCounts.values()).find((arr) => arr.length === 3);
          if (starNode && new Set(starNode).size > 1) {
            warnings.push({
              code: 'TRI_STAR_ES_ORDER',
              title: 'Point neutre Étoile (Y) : mélange Entrée / Sortie',
              message:
                'En TP, le point neutre relie les trois Sorties ensemble (S1–S2–S3) et les phases arrivent sur E1, E2, E3.',
            });
          }
        }
      }
    }

    checklist = [
      {
        id: 'tri_coupling',
        label:
          montage.id === 'tp1_tri_etoile'
            ? '3 Rhéostats couplés en ÉTOILE (Y) avec point neutre commun'
            : '3 Rhéostats couplés en TRIANGLE (Δ) entre L1–L2, L2–L3 et L3–L1',
        done: loadsBalanced,
      },
      {
        id: 'tri_meters',
        label: 'Ampèremètre en ligne (I) et Voltmètre entre deux phases (U)',
        done: Boolean(amOk && vmOk),
      },
      {
        id: 'tri_2w',
        label: 'Méthode des 2 Wattmètres (W1 sur L1–L3, W2 sur L2–L3 → P = W1 + W2)',
        done: Boolean(twoWattOk),
      },
    ];
    isComplete = errors.length === 0 && loadsBalanced && amOk && vmOk && twoWattOk;
  } else if (montage.category === 'tp3_transfo') {
    const v1 = voltmeters[0] ? probe.meterReadings[voltmeters[0]]?.value || 0 : 0;
    const a1 = ammeters[0] ? probe.meterReadings[ammeters[0]]?.value || 0 : 0;
    const w1 = wattmeters[0] ? probe.meterReadings[wattmeters[0]] : null;

    const priOk =
      probe.ok &&
      Math.abs(v1 - probeU) / Math.max(probeU, 1) < 0.08 &&
      a1 > 0.01 &&
      w1 &&
      w1.I > 0.01 &&
      Math.abs(w1.V - probeU) / Math.max(probeU, 1) < 0.08;

    let secOk = false;
    if (montage.id === 'tp3_transfo_vide') {
      const v2 = voltmeters[1] ? probe.meterReadings[voltmeters[1]]?.value || 0 : 0;
      const expectedV2 = probeU * (24 / 220);
      secOk = probe.ok && Math.abs(v2 - expectedV2) / Math.max(expectedV2, 0.5) < 0.1;
    } else if (montage.id === 'tp3_transfo_cc') {
      const a2Obj = ammeters[1] ? probe.meterReadings[ammeters[1]] : null;
      const a2 = a2Obj?.value || 0;
      secOk = probe.ok && a2 > 0.5;
      if (secOk && a2 > 3.0 && !a2Obj?.used10A) {
        warnings.push({
          code: 'AMMETER_USE_10A_JACK',
          title: 'Utilisez la borne 10A sur A2 !',
          message: `Le courant secondaire en court-circuit (~${a2.toFixed(2)} A) dépasse 3 A : sur le MCP MS301, branchez le fil sur la borne 10A (au centre) et COM.`,
        });
      }
    }

    if (priOk && w1.value < -0.1) {
      warnings.push({
        code: 'TX_WATT_REVERSED',
        title: 'Polarité du Wattmètre primaire inversée',
        message: 'Vérifiez que COM(I*) et COM(V*) sont du côté source Variac.',
      });
    }

    checklist = [
      {
        id: 'tx_primary',
        label: 'Primaire (P1–P2) alimenté par Variac avec V1, A1 et W1',
        done: Boolean(priOk),
      },
      {
        id: 'tx_secondary',
        label:
          montage.id === 'tp3_transfo_vide'
            ? 'Secondaire (S1–S2) à vide avec Voltmètre V2 mesurant U20 ≈ 24 V'
            : 'Secondaire (S1–S2) fermé sur Ampèremètre A2 (calibre 10 A)',
        done: Boolean(secOk),
      },
    ];
    isComplete = errors.length === 0 && priOk && secOk;
  } else if (montage.category === 'elt_boucherot') {
    const loads = probe.loadMetrics || [];
    const expectedVphase = probeU / Math.sqrt(3);
    const expectedI = expectedVphase / rheostatOhms;

    const loadsBalanced =
      probe.ok &&
      loads.length === 3 &&
      loads.every(
        (l) =>
          Math.abs(l.V - expectedVphase) / Math.max(expectedVphase, 1) < 0.08 &&
          Math.abs(l.I - expectedI) / Math.max(expectedI, 0.01) < 0.08
      );

    const amReading = ammeters[0] ? probe.meterReadings[ammeters[0]]?.value || 0 : 0;
    const vmReading = voltmeters[0] ? probe.meterReadings[voltmeters[0]]?.value || 0 : 0;
    const wmObj = wattmeters[0] ? probe.meterReadings[wattmeters[0]] : null;

    const amOk = loadsBalanced && Math.abs(amReading - expectedI) / Math.max(expectedI, 0.01) < 0.1;
    const vmOk = probe.ok && Math.abs(vmReading - probeU) / Math.max(probeU, 1) < 0.08;

    // Boucherot check: Wattmeter I-coil carries line current I, V-coil measures line-to-line U,
    // AND for pure R load the phase angle between I_k and U_mn is 90 deg -> |W| ≈ 0 (< 0.12 * U * I)!
    const wCurrentOk = wmObj && Math.abs(wmObj.I - expectedI) / Math.max(expectedI, 0.01) < 0.12;
    const wVoltageOk = wmObj && Math.abs(wmObj.V - probeU) / Math.max(probeU, 1) < 0.08;
    const wQuadratureOk = wmObj && Math.abs(wmObj.value) < 0.15 * probeU * expectedI;
    const boucherotOk = Boolean(loadsBalanced && wCurrentOk && wVoltageOk && wQuadratureOk);

    // Same USTHB Star (Y) neutral E/S convention check
    if (loadsBalanced) {
      const triLoads = instruments.filter((id) => id.split('#')[0] === 'rheostat');
      if (triLoads.length === 3) {
        const rootCounts = new Map();
        for (const id of triLoads) {
          for (const term of ['E', 'S']) {
            const r = uf.find(`${id}:${term}`);
            if (!rootCounts.has(r)) rootCounts.set(r, []);
            rootCounts.get(r).push(term);
          }
        }
        const starNode = Array.from(rootCounts.values()).find((arr) => arr.length === 3);
        if (starNode && new Set(starNode).size > 1) {
          warnings.push({
            code: 'TRI_STAR_ES_ORDER',
            title: 'Point neutre Étoile (Y) : mélange Entrée / Sortie',
            message:
              'En TP, le point neutre relie les trois Sorties ensemble (S1–S2–S3) et les phases arrivent sur E1, E2, E3.',
          });
        }
      }
    }

    checklist = [
      {
        id: 'bch_star',
        label: '3 Rhéostats couplés en ÉTOILE (Y) avec point neutre commun',
        done: loadsBalanced,
      },
      {
        id: 'bch_av',
        label: 'Ampèremètre en ligne (I) et Voltmètre entre deux phases (U)',
        done: Boolean(amOk && vmOk),
      },
      {
        id: 'bch_w',
        label: 'Wattmètre Boucherot : bobine courant sur 1 phase (ex. L1) + tension entre les 2 autres phases (ex. L2–L3)',
        done: boucherotOk,
      },
    ];
    isComplete = errors.length === 0 && loadsBalanced && amOk && vmOk && boucherotOk;
  } else if (montage.category === 'elt_transfo_dc') {
    const isSec = variant === 'R2';
    const t1 = isSec ? 'transformateur_mono:S1' : 'transformateur_mono:P1';
    const t2 = isSec ? 'transformateur_mono:S2' : 'transformateur_mono:P2';
    const expectedR = isSec ? 1.2 : 6.5;
    const expectedI = probeU / expectedR;

    const amReading = ammeters[0] ? probe.meterReadings[ammeters[0]]?.value || 0 : 0;
    const vmReading = voltmeters[0] ? probe.meterReadings[voltmeters[0]]?.value || 0 : 0;

    const windingPowered =
      probe.ok &&
      amReading > 0.05 &&
      Math.abs(amReading - expectedI) / Math.max(expectedI, 0.05) < 0.12;
    const vmReadsVoltage = probe.ok && Math.abs(vmReading - probeU) / Math.max(probeU, 0.5) < 0.1;

    // Check Montage Aval vs Montage Amont (V directly across tested winding vs across DC source)
    const vmAcrossWinding =
      hasWire('voltmeter:V') &&
      hasWire('voltmeter:COM') &&
      samePair(uf.find('voltmeter:V'), uf.find('voltmeter:COM'), uf.find(t1), uf.find(t2));
    const vmAcrossSource =
      hasWire('voltmeter:V') &&
      hasWire('voltmeter:COM') &&
      samePair(
        uf.find('voltmeter:V'),
        uf.find('voltmeter:COM'),
        uf.find('alim_dc_variable:PLUS'),
        uf.find('alim_dc_variable:MINUS')
      );

    if (windingPowered && vmReadsVoltage && !vmAcrossWinding && vmAcrossSource) {
      warnings.push({
        code: 'DC_MONTAGE_AMONT',
        title: 'Montage AMONT détecté (le TP demande le montage AVAL)',
        message:
          'Pour mesurer une faible résistance d’enroulement, branchez le Voltmètre directement aux bornes de la bobine (montage aval) et non avant l’ampèremètre.',
      });
    }

    checklist = [
      {
        id: 'dc_loop',
        label: `Enroulement ${isSec ? 'Secondaire (S1–S2)' : 'Primaire (P1–P2)'} alimenté en série avec l’Ampèremètre (A) par l’Alim. DC`,
        done: Boolean(windingPowered),
      },
      {
        id: 'dc_vm',
        label: `Voltmètre (V) en parallèle (montage aval) aux bornes de ${isSec ? 'S1–S2' : 'P1–P2'}`,
        done: Boolean(vmReadsVoltage),
      },
    ];
    isComplete = errors.length === 0 && windingPowered && vmReadsVoltage;
  } else if (montage.category === 'elt_tp4_hysteresis') {
    const loads = probe.loadMetrics || [];
    const shuntM = loads.find((l) => l.kind === 'shunt_r');
    const priM = loads.find((l) => l.kind === 'mc_pri');
    const intRM = loads.find((l) => l.kind === 'int_R');
    const capM = loads.find((l) => l.kind === 'C');

    // Primary loop: Variac -> P1-P2 & r=10 Ohm in series (same current!)
    const priOk = Boolean(
      probe.ok &&
        shuntM &&
        priM &&
        shuntM.I > 0.05 &&
        Math.abs(shuntM.I - priM.I) / Math.max(priM.I, 0.01) < 0.08
    );

    // Secondary RC integrator loop: S1-S2 -> R(10k) & C(8uF) in series (same current!)
    const secOk = Boolean(
      probe.ok &&
        intRM &&
        capM &&
        intRM.I > 0.001 &&
        Math.abs(intRM.I - capM.I) / Math.max(intRM.I, 1e-4) < 0.08
    );

    // Oscilloscope X measures Vr (across r) and Y measures Vc (across C)
    const osc = probe.meterReadings.oscilloscope;
    const xOk = Boolean(
      priOk &&
        osc &&
        shuntM &&
        osc.vx > 0.2 &&
        Math.abs(osc.vx - shuntM.V) / Math.max(shuntM.V, 0.1) < 0.1
    );
    const yOk = Boolean(
      secOk &&
        osc &&
        capM &&
        osc.vy > 0.05 &&
        Math.abs(osc.vy - capM.V) / Math.max(capM.V, 0.05) < 0.12
    );

    checklist = [
      {
        id: 'tp4_pri',
        label: 'Primaire : Variac (50 V~) en série avec bobine primaire (P1–P2) et shunt r = 10 Ω',
        done: priOk,
      },
      {
        id: 'tp4_sec',
        label: 'Secondaire : bobine secondaire (S1–S2) en série avec intégrateur R = 10 kΩ et C = 8 µF',
        done: secOk,
      },
      {
        id: 'tp4_osc',
        label: 'Oscilloscope X-Y : Voie X mesure Vr (sur r), Voie Y mesure Vc (sur C), avec masse GND commune',
        done: Boolean(xOk && yOk),
      },
    ];
    isComplete = errors.length === 0 && priOk && secOk && xOk && yOk;
  }

  let status = 'incomplete';
  if (errors.length > 0) status = 'danger';
  else if (isComplete && warnings.length > 0) status = 'warning';
  else if (isComplete) status = 'valid';

  return {
    status,
    isComplete,
    isShortCircuit,
    isAmmeterParallel,
    isEnergizable: errors.length === 0,
    errors,
    warnings,
    culpritWireIds: Array.from(culpritSet),
    checklist,
    nets: uf.getNets(),
  };
}

/**
 * Backward-compatible wrapper for TP1 Monophasé Circuit R.
 */
export function validateTP1MonophaseR(wires = []) {
  return validateMontage({
    montage: {
      id: 'tp1_mono_simple',
      category: 'tp1_mono',
      targetVoltage: 50,
      instruments: ['variac', 'voltmeter', 'ammeter', 'wattmeter', 'rheostat'],
    },
    wires,
    sourceVoltage: 50,
    powerOn: true,
    rheostatOhms: 100,
  });
}
