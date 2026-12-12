import { UnionFind } from './unionFind.js';
import {
  LAB_COMPONENT_PARAMS,
  phasorMatchesUpToSign,
  resolveInstrumentRoles,
  runComplexPhasorSolve,
} from './circuitSolver.js';
import { formatTerminalName, getCatalogSpec } from '../montages/instrumentCatalog.js';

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
      sourcePairs.push([`${instId}:Ph`, `${instId}:N`, '~1 et ~2']);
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

  // SAFETY CHECK 1B: PE / Earth-fault to live phase terminals (Ph, L1, L2, L3), Neutral (N), & DC GND->PLUS
  const liveSourceTerms = [];
  const neutralSourceTerms = [];
  const peTerms = [];
  const allSourceTermRootsLowZ = new Set();
  for (const instId of instruments) {
    const base = instId.split('#')[0];
    if (base === 'variac' || base === 'source_ac_monophase') {
      liveSourceTerms.push(`${instId}:Ph`, `${instId}:N`);
      allSourceTermRootsLowZ.add(ufLowZ.find(`${instId}:Ph`));
      allSourceTermRootsLowZ.add(ufLowZ.find(`${instId}:N`));
    } else if (base === 'source_ac_triphase') {
      liveSourceTerms.push(`${instId}:L1`, `${instId}:L2`, `${instId}:L3`);
      neutralSourceTerms.push(`${instId}:N`);
      peTerms.push(`${instId}:PE`);
      for (const t of ['L1', 'L2', 'L3', 'N']) allSourceTermRootsLowZ.add(ufLowZ.find(`${instId}:${t}`));
    } else if (base === 'alim_dc_variable') {
      allSourceTermRootsLowZ.add(ufLowZ.find(`${instId}:PLUS`));
      allSourceTermRootsLowZ.add(ufLowZ.find(`${instId}:MINUS`));
      if (hasWire(`${instId}:GND`) && ufLowZ.connected(`${instId}:GND`, `${instId}:PLUS`)) {
        warnings.push({
          code: 'DC_GND_ON_PLUS',
          title: 'Borne GND reliée au pôle + (DC) !',
          message:
            'La borne de terre (GND) de l’alimentation DC ne doit pas être reliée à la sortie positive (+).',
        });
      }
    } else if (base === 'rheostat' || base === 'rheostat_blanc') {
      peTerms.push(`${instId}:PE`);
    }
  }
  const allLowZBridges = [
    ...ammeters.flatMap((a) => [[`${a}:A`, `${a}:COM`], [`${a}:10A`, `${a}:COM`]]),
    ...wattmeters.map((w) => [`${w}:I_star`, `${w}:I`]),
  ];
  let peNeutralWarned = false;
  for (const peTerm of peTerms) {
    if (!hasWire(peTerm)) continue;
    let faultLive = null;
    for (const liveTerm of liveSourceTerms) {
      if (ufLowZ.connected(peTerm, liveTerm)) {
        faultLive = liveTerm;
        break;
      }
    }
    if (faultLive) {
      isShortCircuit = true;
      for (const wid of findFaultWireIds(peTerm, faultLive, wires, allLowZBridges)) culpritSet.add(wid);
      errors.push({
        code: 'EARTH_FAULT_PE',
        severity: 'critical',
        title: `Défaut à la terre (PE relié à ${formatTerminalName(faultLive)}) !`,
        message:
          'Une borne de protection terre (PE) est reliée à une phase sous tension. Retirez immédiatement ce câble pour éviter un déclenchement différentiel.',
      });
      break;
    }
    if (!peNeutralWarned) {
      const faultNeutral = neutralSourceTerms.find((nTerm) => ufLowZ.connected(peTerm, nTerm));
      if (faultNeutral) {
        peNeutralWarned = true;
        warnings.push({
          code: 'PE_ON_NEUTRAL',
          title: `Borne de terre (PE) reliée au Neutre (${formatTerminalName(faultNeutral)}) !`,
          message:
            'La borne de protection terre (PE) ne doit pas être reliée au neutre du circuit de puissance. Retirez ce câble.',
        });
      }
    }
  }

  // Collect all passive load terminal pairs for low-Z parallel & direct-short guards
  const passiveLoadPairs = [];
  for (const instId of instruments) {
    const b = instId.split('#')[0];
    if (b === 'rheostat' || b === 'rheostat_blanc') {
      passiveLoadPairs.push([`${instId}:E`, `${instId}:S`, instId]);
    } else if (b.startsWith('bobine_')) {
      passiveLoadPairs.push([`${instId}:L1`, `${instId}:L2`, instId]);
    } else if (b === 'condensateur_8uf') {
      passiveLoadPairs.push([`${instId}:C1`, `${instId}:C2`, instId]);
    } else if (b === 'transformateur_mono') {
      passiveLoadPairs.push([`${instId}:P1`, `${instId}:P2`, `${instId}:P`]);
      if (montage.id !== 'tp3_transfo_cc') {
        passiveLoadPairs.push([`${instId}:S1`, `${instId}:S2`, `${instId}:S`]);
      }
    } else if (b === 'circuit_magnetique') {
      passiveLoadPairs.push([`${instId}:P1`, `${instId}:P2`, `${instId}:P`]);
      passiveLoadPairs.push([`${instId}:S1`, `${instId}:S2`, `${instId}:S`]);
      passiveLoadPairs.push([`${instId}:r_in`, `${instId}:r_out`, `${instId}:r`]);
      passiveLoadPairs.push([`${instId}:R_in`, `${instId}:R_out`, `${instId}:R`]);
    }
  }

  // SAFETY CHECK 1C: Direct wire short across any passive load (e.g. R:E-R:S, C1-C2, or Star neutral tied to L1/L2/L3)
  if (montage.category !== 'elt_tp4_hysteresis') {
    for (const [p1, p2, loadId] of passiveLoadPairs) {
      if (hasWire(p1) && hasWire(p2) && uf.connected(p1, p2)) {
        isShortCircuit = true;
        for (const wid of findFaultWireIds(p1, p2, wires)) culpritSet.add(wid);
        errors.push({
          code: `LOAD_DIRECT_SHORT_${loadId}`,
          severity: 'critical',
          title: `Charge court-circuitée (${formatTerminalName(p1)} – ${formatTerminalName(p2)}) !`,
          message:
            'Les deux bornes de cette charge sont reliées au même nœud électrique (court-circuit direct). Retirez le câble en défaut.',
        });
      }
    }
    if (montage.id === 'tp1_tri_etoile' || montage.category === 'elt_boucherot') {
      const triLoads = instruments.filter((id) => id.split('#')[0] === 'rheostat');
      const starRootCounts = new Map();
      for (const id of triLoads) {
        for (const term of ['E', 'S']) {
          const full = `${id}:${term}`;
          if (!hasWire(full)) continue;
          const r = uf.find(full);
          if (!starRootCounts.has(r)) starRootCounts.set(r, []);
          starRootCounts.get(r).push(full);
        }
      }
      for (const [, termsAtNode] of starRootCounts.entries()) {
        if (termsAtNode.length >= 2) {
          for (const ln of ['L1', 'L2', 'L3']) {
            const phaseTerm = `source_ac_triphase:${ln}`;
            if (ufLowZ.connected(termsAtNode[0], phaseTerm)) {
              isShortCircuit = true;
              for (const wid of findFaultWireIds(termsAtNode[0], phaseTerm, wires, allLowZBridges)) {
                culpritSet.add(wid);
              }
              errors.push({
                code: 'TRI_NEUTRAL_ON_PHASE',
                severity: 'critical',
                title: `Point neutre Étoile (Y) relié à la phase ${ln} !`,
                message: `Le point neutre commun des charges ne doit jamais être relié à une phase (${ln}) : cela court-circuite une branche et surcharge les deux autres.`,
              });
              break;
            }
          }
        }
      }
    }
  }

  // Build passive-load adjacency graph over wire-only roots to detect meters shunting 1+ series loads (e.g. R+L)
  const passiveAdj = new Map();
  const addPassiveEdge = (r1, r2) => {
    if (!passiveAdj.has(r1)) passiveAdj.set(r1, new Set());
    if (!passiveAdj.has(r2)) passiveAdj.set(r2, new Set());
    passiveAdj.get(r1).add(r2);
    passiveAdj.get(r2).add(r1);
  };
  for (const [p1, p2] of passiveLoadPairs) {
    if (hasWire(p1) && hasWire(p2)) {
      const r1 = uf.find(p1);
      const r2 = uf.find(p2);
      if (r1 !== r2) addPassiveEdge(r1, r2);
    }
  }
  const spansPassiveGroup = (rootA, rootB) => {
    if (!rootA || !rootB || rootA === rootB) return false;
    if (!passiveAdj.has(rootA) || !passiveAdj.has(rootB)) return false;
    // Direct single-load parallel
    if (passiveAdj.get(rootA).has(rootB)) return true;
    // Multi-load series group (intermediate nodes must NOT be source terminals, avoiding 3-phase Delta loops)
    const visited = new Set([rootA]);
    const queue = [rootA];
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const nxt of passiveAdj.get(cur) || []) {
        if (nxt === rootB) return true;
        if (!visited.has(nxt)) {
          visited.add(nxt);
          // Only traverse through internal series junctions that are not connected to any source pole
          if (!allSourceTermRootsLowZ.has(ufLowZ.find(nxt))) {
            queue.push(nxt);
          }
        }
      }
    }
    return false;
  };

  // SAFETY CHECK 2: Ammeter dual-jack or in parallel across source / passive load(s)
  for (const am of ammeters) {
    const hasA = hasWire(`${am}:A`);
    const has10A = hasWire(`${am}:10A`);
    const tC = `${am}:COM`;
    if (hasA && has10A) {
      for (const w of wires) {
        if (w.from === `${am}:A` || w.to === `${am}:A` || w.from === `${am}:10A` || w.to === `${am}:10A`) {
          culpritSet.add(w.id);
        }
      }
      errors.push({
        code: `AMMETER_DUAL_JACK_${am}`,
        severity: 'critical',
        title: `Double branchement interdit sur l’Ampèremètre (${am}) !`,
        message:
          'Les bornes A et 10A sont branchées simultanément. Utilisez une seule borne d’entrée courant (A ou 10A) avec COM.',
      });
      continue;
    }
    const tA = has10A ? `${am}:10A` : `${am}:A`;
    if (!hasWire(tA) || !hasWire(tC)) continue;

    // Test if adding this ammeter (with existing wattmeter I-coils) shorts any source pair
    const ufAm = new UnionFind(allTerms);
    for (const w of wires) if (w.from && w.to) ufAm.union(w.from, w.to);
    for (const wm of wattmeters) ufAm.union(`${wm}:I_star`, `${wm}:I`);
    const ufNoThisAm = new UnionFind(allTerms);
    for (const w of wires) if (w.from && w.to) ufNoThisAm.union(w.from, w.to);
    for (const wm of wattmeters) ufNoThisAm.union(`${wm}:I_star`, `${wm}:I`);
    ufAm.union(tA, tC);

    let shortsSource = false;
    for (const [s1, s2] of sourcePairs) {
      if (!ufNoThisAm.connected(s1, s2) && ufAm.connected(s1, s2)) {
        shortsSource = true;
        break;
      }
    }

    // Check if ammeter is wired in parallel across 1+ passive loads / series group
    const acrossLoad = spansPassiveGroup(uf.find(tA), uf.find(tC));

    if (shortsSource) {
      isShortCircuit = true;
      isAmmeterParallel = true;
      const bridgesAm = [[tA, tC], ...wattmeters.map((w) => [`${w}:I_star`, `${w}:I`])];
      for (const [s1, s2] of sourcePairs) {
        for (const wid of findFaultWireIds(s1, s2, wires, bridgesAm)) culpritSet.add(wid);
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

  // SAFETY CHECK 2B: Wattmeter current coil (I*–I) in parallel across 1+ passive loads
  for (const wm of wattmeters) {
    const tI1 = `${wm}:I_star`;
    const tI2 = `${wm}:I`;
    if (!hasWire(tI1) || !hasWire(tI2)) continue;
    const vStar = `${wm}:V_star`;
    const uStar = `${wm}:U_star`;
    if (spansPassiveGroup(uf.find(tI1), uf.find(tI2))) {
      for (const w of wires) {
        const touchesI = w.from === tI1 || w.to === tI1 || w.from === tI2 || w.to === tI2;
        const isVStarJumper =
          (w.from === tI1 && (w.to === vStar || w.to === uStar)) ||
          (w.to === tI1 && (w.from === vStar || w.from === uStar));
        if (touchesI && !isVStarJumper) culpritSet.add(w.id);
      }
      errors.push({
        code: `WATTMETER_ICOIL_PARALLEL_LOAD_${wm}`,
        severity: 'critical',
        title: `Bobine courant du Wattmètre (${wm}) en parallèle sur une charge !`,
        message:
          'La bobine courant (I*–I) du wattmètre a une impédance quasi nulle (0 Ω) et doit être câblée en SÉRIE, jamais en parallèle sur une charge.',
      });
    }
  }

  // SAFETY CHECK 2C: Parallel 0-Ohm current sensors (A // W_I, A1 // A2, W1_I // W2_I) causing singular MNA
  {
    const currentBranches = [];
    for (const am of ammeters) {
      const hasA = hasWire(`${am}:A`);
      const has10A = hasWire(`${am}:10A`);
      const tIn = has10A ? `${am}:10A` : hasA ? `${am}:A` : null;
      const tC = `${am}:COM`;
      if (tIn && hasWire(tC)) {
        const r1 = uf.find(tIn);
        const r2 = uf.find(tC);
        if (r1 !== r2) currentBranches.push({ id: am, t1: tIn, t2: tC, r1, r2 });
      }
    }
    for (const wm of wattmeters) {
      const t1 = `${wm}:I_star`;
      const t2 = `${wm}:I`;
      if (hasWire(t1) && hasWire(t2)) {
        const r1 = uf.find(t1);
        const r2 = uf.find(t2);
        if (r1 !== r2) currentBranches.push({ id: wm, t1, t2, r1, r2 });
      }
    }
    const seenPairs = new Map();
    for (const br of currentBranches) {
      const key = br.r1 < br.r2 ? `${br.r1}|${br.r2}` : `${br.r2}|${br.r1}`;
      if (seenPairs.has(key)) {
        const first = seenPairs.get(key);
        for (const w of wires) {
          if (
            w.from === br.t1 || w.to === br.t1 || w.from === br.t2 || w.to === br.t2 ||
            w.from === first.t1 || w.to === first.t1 || w.from === first.t2 || w.to === first.t2
          ) {
            culpritSet.add(w.id);
          }
        }
        errors.push({
          code: 'PARALLEL_CURRENT_SENSORS',
          severity: 'critical',
          title: 'Capteurs de courant (0 Ω) branchés en parallèle !',
          message:
            'Deux bobines courant (ex. Ampèremètre // Wattmètre I*–I ou A1 // A2) partagent exactement les mêmes deux nœuds. Branchez-les en SÉRIE l’une après l’autre.',
        });
        break;
      }
      seenPairs.set(key, br);
    }
  }

  // SAFETY CHECK 3: Low-Z short through Wattmeter current coils or series meters without load
  const hasLowZParallelError = errors.some(
    (e) => e.code.startsWith('AMMETER_PARALLEL_') || e.code.startsWith('WATTMETER_ICOIL_PARALLEL_')
  );
  if (!isShortCircuit && !hasLowZParallelError) {
    for (const [s1, s2, label] of sourcePairs) {
      if (ufLowZ.connected(s1, s2)) {
        isShortCircuit = true;
        for (const wid of findFaultWireIds(s1, s2, wires, allLowZBridges)) culpritSet.add(wid);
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
    let secShorted = false;
    let secLowZBridges = [];
    if (montage.id === 'tp3_transfo_vide') {
      secShorted = ufLowZ.connected(s1, s2);
      secLowZBridges = allLowZBridges;
    } else if (montage.id === 'tp3_transfo_cc') {
      // In TP3 CC, S1-S2 may be closed through ANY single ammeter (A1 or A2), NEVER by a direct wire or wattmeter I-coil
      const ufNoAm = new UnionFind(allTerms);
      for (const w of wires) if (w.from && w.to) ufNoAm.union(w.from, w.to);
      for (const w of wattmeters) {
        ufNoAm.union(`${w}:I_star`, `${w}:I`);
        secLowZBridges.push([`${w}:I_star`, `${w}:I`]);
      }
      secShorted = ufNoAm.connected(s1, s2);
    } else {
      secShorted = uf.connected(s1, s2);
    }
    if (secShorted) {
      isShortCircuit = true;
      for (const wid of findFaultWireIds(s1, s2, wires, secLowZBridges)) culpritSet.add(wid);
      errors.push({
        code: 'TRANSFO_SECONDARY_DIRECT_SHORT',
        severity: 'critical',
        title:
          montage.id === 'tp3_transfo_cc'
            ? 'Secondaire court-circuité directement sans ampèremètre !'
            : 'Court-circuit interdit au secondaire en essai à vide !',
        message:
          montage.id === 'tp3_transfo_cc'
            ? 'En essai en court-circuit, le secondaire (S1–S2) doit être fermé à travers un ampèremètre (borne 10 A), pas par un fil direct.'
            : 'En essai à vide, le secondaire (S1–S2) doit rester OUVERT (seul le voltmètre V2 est branché dessus, jamais un fil ou un ampèremètre).',
      });
    }
    const ccMaxSafe = montage.maxSafeVoltage ?? 10;
    if (montage.id === 'tp3_transfo_cc' && powerOn && sourceVoltage > ccMaxSafe) {
      errors.push({
        code: 'TRANSFO_CC_UNSAFE_VOLTAGE',
        severity: 'critical',
        title: 'Tension Variac dangereuse (> 10 V) en court-circuit !',
        message:
          'En essai en court-circuit, ne dépassez jamais U1cc ≤ 10 V au démarrage (risque de surintensité destructrice au secondaire). Ramenez le Variac à ≤ 10 V.',
      });
    }
  }

  // SAFETY CHECK 4B: DC winding resistance unsafe voltage (elt_transfo_dc)
  if (montage.category === 'elt_transfo_dc') {
    const dcMaxSafe = montage.maxSafeVoltageByVariant?.[variant];
    if (powerOn && dcMaxSafe != null && sourceVoltage > dcMaxSafe + 1e-6) {
      errors.push({
        code: 'DC_UNSAFE_VOLTAGE',
        severity: 'critical',
        title: `Tension DC dangereuse (> ${dcMaxSafe} V) sur l’enroulement ${variant === 'R2' ? 'secondaire' : 'primaire'} !`,
        message: `La résistance DC de l’enroulement est très faible : limitez l’alimentation DC à ≤ ${dcMaxSafe} V pour éviter une surintensité destructrice.`,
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
    if (uf.connected(`${mcId}:P1`, `${mcId}:P2`)) {
      isShortCircuit = true;
      for (const wid of findFaultWireIds(`${mcId}:P1`, `${mcId}:P2`, wires)) culpritSet.add(wid);
      errors.push({
        code: 'TP2_PRI_SHORT',
        severity: 'critical',
        title: 'Enroulement primaire (P1–P2) court-circuité !',
        message: 'Les bornes P1 et P2 du circuit magnétique sont reliées au même nœud.',
      });
    }
    if (uf.connected(`${mcId}:S1`, `${mcId}:S2`)) {
      isShortCircuit = true;
      for (const wid of findFaultWireIds(`${mcId}:S1`, `${mcId}:S2`, wires)) culpritSet.add(wid);
      errors.push({
        code: 'TP2_SEC_SHORT',
        severity: 'critical',
        title: 'Enroulement secondaire (S1–S2) court-circuité !',
        message: 'Les bornes S1 et S2 sont reliées ensemble : le circuit intégrateur RC est court-circuité.',
      });
    }
    if (uf.connected(`${mcId}:R_in`, `${mcId}:R_out`)) {
      isShortCircuit = true;
      for (const wid of findFaultWireIds(`${mcId}:R_in`, `${mcId}:R_out`, wires)) culpritSet.add(wid);
      errors.push({
        code: 'TP2_INT_R_SHORT',
        severity: 'critical',
        title: 'Résistance intégrateur R (10 kΩ) court-circuitée !',
        message: 'Les bornes R_in et R_out sont reliées au même nœud : R est court-circuitée.',
      });
    }
  }

  // ==================== LAYER 2: COMPLEX AC PHASOR TOPOLOGY PROBE ====================
  // Run a safe nominal excitation through the Complex MNA solver to verify real electrical behavior!
  const safeR = Math.max(5, Number(rheostatOhms) || 100);
  const probeU =
    montage.category === 'elt_transfo_dc'
      ? variant === 'R2'
        ? 0.05
        : 0.25
      : montage.targetVoltage || 50;
  const hasWiringError = errors.some(
    (e) => e.code !== 'TRANSFO_CC_UNSAFE_VOLTAGE' && e.code !== 'DC_UNSAFE_VOLTAGE'
  );
  const probe =
    !hasWiringError
      ? runComplexPhasorSolve({
          instruments,
          wires,
          sourceVoltage: probeU,
          rheostatOhms,
        })
      : { ok: false, meterReadings: {}, loadMetrics: [], sourceCurrentPhasors: {} };

  const resolvedRoles = resolveInstrumentRoles({ montage, instruments, wires, solved: probe });

  // Helper: detect voltmeter wired in series (blocks circuit current while reading ~probeU across 10 MOhm)
  const isVoltmeterInSeries = (vmId) => {
    if (!vmId || !probe.ok || isShortCircuit) return false;
    const tV = `${vmId}:V`;
    const tC = `${vmId}:COM`;
    if (!hasWire(tV) || !hasWire(tC)) return false;
    // A voltmeter connected directly across a source pair (even before loads are wired) is parallel, not series
    const directlyAcrossSource = sourcePairs.some(([s1, s2]) =>
      samePair(ufLowZ.find(tV), ufLowZ.find(tC), ufLowZ.find(s1), ufLowZ.find(s2))
    );
    if (directlyAcrossSource) return false;
    const ufWithoutV = new UnionFind(allTerms);
    for (const w of wires) if (w.from && w.to) ufWithoutV.union(w.from, w.to);
    for (const am of ammeters) {
      if (hasWire(`${am}:A`)) ufWithoutV.union(`${am}:A`, `${am}:COM`);
      if (hasWire(`${am}:10A`)) ufWithoutV.union(`${am}:10A`, `${am}:COM`);
    }
    for (const wm of wattmeters) ufWithoutV.union(`${wm}:I_star`, `${wm}:I`);
    for (const [p1, p2] of passiveLoadPairs) {
      if (hasWire(p1) && hasWire(p2)) ufWithoutV.union(p1, p2);
    }
    const ufWithV = new UnionFind(allTerms);
    for (const w of wires) if (w.from && w.to) ufWithV.union(w.from, w.to);
    for (const am of ammeters) {
      if (hasWire(`${am}:A`)) ufWithV.union(`${am}:A`, `${am}:COM`);
      if (hasWire(`${am}:10A`)) ufWithV.union(`${am}:10A`, `${am}:COM`);
    }
    for (const wm of wattmeters) ufWithV.union(`${wm}:I_star`, `${wm}:I`);
    for (const [p1, p2] of passiveLoadPairs) {
      if (hasWire(p1) && hasWire(p2)) ufWithV.union(p1, p2);
    }
    ufWithV.union(tV, tC);
    return sourcePairs.some(([s1, s2]) => !ufWithoutV.connected(s1, s2) && ufWithV.connected(s1, s2));
  };

  // Emit targeted warning when a wattmeter carries current but its voltage coil is left open/unwired
  if (probe.ok) {
    for (const wmId of wattmeters) {
      const wmObj = probe.meterReadings[wmId];
      if (wmObj && wmObj.I > 0.01 && !wmObj.vWired) {
        warnings.push({
          code: `WATTMETER_VCOIL_OPEN_${wmId}`,
          title: `Bobine tension du Wattmètre (${wmId}) non branchée`,
          message:
            'La bobine courant mesure un courant, mais la bobine tension (V*–V) est ouverte. Reliez V* (pont vers I* ou phase) et V (autre borne source ~2 ou phase de référence).',
        });
      }
    }
  }

  let checklist = [];
  let isComplete = false;

  if (montage.category === 'tp1_mono') {
    const srcId = instruments.find((id) => {
      const b = id.split('#')[0];
      return b === 'variac' || b === 'source_ac_monophase';
    });
    const srcPh = srcId ? `${srcId}:Ph` : 'variac:Ph';
    const srcN = srcId ? `${srcId}:N` : 'variac:N';
    const srcPhR = ufLowZ.find(srcPh);
    const srcNR = ufLowZ.find(srcN);

    const loads = probe.loadMetrics || [];
    const expectedLoads = instruments.filter((id) => {
      const b = id.split('#')[0];
      return b === 'rheostat' || b === 'rheostat_blanc' || b.startsWith('bobine_') || b === 'condensateur_8uf';
    });
    const getLoadTerms = (id) => {
      const b = id.split('#')[0];
      if (b === 'rheostat' || b === 'rheostat_blanc') return [`${id}:E`, `${id}:S`];
      if (b.startsWith('bobine_')) return [`${id}:L1`, `${id}:L2`];
      if (b === 'condensateur_8uf') return [`${id}:C1`, `${id}:C2`];
      return null;
    };

    const allLoadsPowered =
      probe.ok &&
      loads.length === expectedLoads.length &&
      loads.every((l) => l.I > 0.01 && l.V > 0.5);

    const srcI = probe.sourceCurrent || 0;
    const srcPhasor = probe.sourceCurrentPhasors?.[`src:${srcId || 'variac'}`] || null;

    // Distinguish series vs parallel strictly (handles |Z_R| ≈ |Z_L| edge case while allowing any component order)
    let topologyMatches = allLoadsPowered;
    if (allLoadsPowered && loads.length >= 2) {
      if (montage.id === 'tp1_mono_serie') {
        const allSameI = loads.every((l) => Math.abs(l.I - srcI) / Math.max(srcI, 1e-4) < 0.03);
        const noneDirectlyAcrossSource = expectedLoads.every((id) => {
          const pair = getLoadTerms(id);
          return !pair || !samePair(ufLowZ.find(pair[0]), ufLowZ.find(pair[1]), srcPhR, srcNR);
        });
        topologyMatches = allSameI && noneDirectlyAcrossSource;
      } else if (montage.id === 'tp1_mono_parallele') {
        const allAtSourceV = loads.every((l) => Math.abs(l.V - probeU) / Math.max(probeU, 1) < 0.03);
        const allAcrossSource = expectedLoads.every((id) => {
          const pair = getLoadTerms(id);
          return pair && samePair(ufLowZ.find(pair[0]), ufLowZ.find(pair[1]), srcPhR, srcNR);
        });
        topologyMatches = allAtSourceV && allAcrossSource;
      }
    }

    const amObj = ammeters[0] ? probe.meterReadings[ammeters[0]] : null;
    const vmId = voltmeters[0];
    const vmReading = vmId ? probe.meterReadings[vmId]?.value || 0 : 0;
    const wmId = wattmeters[0];
    const wmObj = wmId ? probe.meterReadings[wmId] : null;

    // Complex phasor match (catches omitted capacitive branch in parallel while accepting any series order/polarity)
    const fullCurrentInA =
      srcI > 0.01 &&
      amObj &&
      (srcPhasor
        ? phasorMatchesUpToSign(amObj.phasor, srcPhasor, 0.02)
        : Math.abs(amObj.value - srcI) / Math.max(srcI, 0.01) < 0.02);
    const fullCurrentInW =
      srcI > 0.01 &&
      wmObj &&
      (srcPhasor
        ? phasorMatchesUpToSign(wmObj.Iphasor, srcPhasor, 0.02)
        : Math.abs(wmObj.I - srcI) / Math.max(srcI, 0.01) < 0.02);

    const vmInSeries = isVoltmeterInSeries(vmId);
    if (vmInSeries) {
      warnings.push({
        code: 'VOLTMETER_IN_SERIES',
        title: 'Voltmètre branché en SÉRIE !',
        message:
          'Un voltmètre a une résistance interne très élevée (10 MΩ) : branché en série, il bloque le courant dans le circuit. Branchez-le en PARALLÈLE.',
      });
    }

    // Both Amont (across Ph-N) and Aval (across total load) satisfy samePair on ufLowZ,
    // while measuring only a single dipole in a multi-load series circuit is rejected.
    const vmOnSourcePair =
      vmId &&
      hasWire(`${vmId}:V`) &&
      hasWire(`${vmId}:COM`) &&
      samePair(ufLowZ.find(`${vmId}:V`), ufLowZ.find(`${vmId}:COM`), srcPhR, srcNR);

    const wmVPlus = wmId?.split('#')[0] === 'wattmeter_ganz' ? `${wmId}:U_star` : `${wmId}:V_star`;
    const wmVMinus = wmId?.split('#')[0] === 'wattmeter_ganz' ? `${wmId}:U` : `${wmId}:V`;
    const wmVOnSourcePair =
      wmId &&
      wmObj?.vWired &&
      samePair(ufLowZ.find(wmVPlus), ufLowZ.find(wmVMinus), srcPhR, srcNR);

    const amOk = Boolean(topologyMatches && fullCurrentInA);
    const vmOk = Boolean(
      probe.ok && !vmInSeries && vmOnSourcePair && Math.abs(vmReading - probeU) / probeU < 0.08
    );
    const wmCurrentOk = Boolean(topologyMatches && fullCurrentInW);
    const wmVoltageOk = Boolean(
      probe.ok && wmObj && wmVOnSourcePair && Math.abs(wmObj.V - probeU) / probeU < 0.08
    );
    const wmOk = Boolean(wmCurrentOk && wmVoltageOk);

    // Check reversed wattmeter polarity (catches even pure C ESR ~ -0.008 W)
    if (wmOk && wmObj.value < -0.002) {
      warnings.push({
        code: 'WATTMETER_POLARITY_REVERSED',
        title: 'Polarité du Wattmètre inversée (P < 0)',
        message:
          'L’aiguille du wattmètre dévie en sens négatif : reliez la sortie de l’ampèremètre vers COM(I*) (ponté avec COM(V*)) et A(I) vers la charge (ou inversez une seule bobine).',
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
      montage.id === 'tp1_tri_etoile' ? expectedVphase / safeR : probeU / safeR;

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
    const vmId = voltmeters[0];
    const vmReading = vmId ? probe.meterReadings[vmId]?.value || 0 : 0;
    const w1Id = wattmeters[0];
    const w2Id = wattmeters[1];
    const w1 = w1Id ? probe.meterReadings[w1Id] : null;
    const w2 = w2Id ? probe.meterReadings[w2Id] : null;

    const vmInSeries = isVoltmeterInSeries(vmId);
    if (vmInSeries) {
      warnings.push({
        code: 'VOLTMETER_IN_SERIES',
        title: 'Voltmètre branché en SÉRIE !',
        message: 'Le voltmètre doit être branché en PARALLÈLE entre deux phases (L1–L2, L2–L3 ou L1–L3).',
      });
    }

    const amOk = loadsBalanced && Math.abs(amReading - expectedLineI) / expectedLineI < 0.1;
    const vmOk = Boolean(probe.ok && !vmInSeries && Math.abs(vmReading - probeU) / probeU < 0.08);

    const expectedTotalP =
      montage.id === 'tp1_tri_etoile'
        ? (probeU * probeU) / safeR
        : (3 * probeU * probeU) / safeR;
    const sumW = (w1?.value || 0) + (w2?.value || 0);

    // Resolve each wattmeter's phase (works on source side OR neutral side in Star!)
    const w1Line = resolvedRoles.wmLines[w1Id] || null;
    const w2Line = resolvedRoles.wmLines[w2Id] || null;
    const distinctPhases = Boolean(w1Line && w2Line && w1Line !== w2Line);
    const refLine = resolvedRoles.triRefLine;

    // Enforce true 2-wattmeter common reference phase: W1 V-coil on (w1Line, refLine) and W2 V-coil on (w2Line, refLine)
    const getWmVTerms = (wmId) =>
      wmId?.split('#')[0] === 'wattmeter_ganz' ? [`${wmId}:U_star`, `${wmId}:U`] : [`${wmId}:V_star`, `${wmId}:V`];
    const [w1Vp, w1Vm] = getWmVTerms(w1Id);
    const [w2Vp, w2Vm] = getWmVTerms(w2Id);
    const commonRefOk = Boolean(
      distinctPhases &&
        refLine &&
        w1?.vWired &&
        w2?.vWired &&
        samePair(
          ufLowZ.find(w1Vp),
          ufLowZ.find(w1Vm),
          ufLowZ.find(`source_ac_triphase:${w1Line}`),
          ufLowZ.find(`source_ac_triphase:${refLine}`)
        ) &&
        samePair(
          ufLowZ.find(w2Vp),
          ufLowZ.find(w2Vm),
          ufLowZ.find(`source_ac_triphase:${w2Line}`),
          ufLowZ.find(`source_ac_triphase:${refLine}`)
        )
    );

    const twoWattOk =
      loadsBalanced &&
      distinctPhases &&
      commonRefOk &&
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
    } else if (
      loadsBalanced &&
      distinctPhases &&
      commonRefOk &&
      w1 &&
      w2 &&
      w1.I > 0.01 &&
      w2.I > 0.01 &&
      w1.value * w2.value < 0 &&
      Math.abs(Math.abs(w1.value) + Math.abs(w2.value) - expectedTotalP) / expectedTotalP < 0.12
    ) {
      const revName = w1.value < 0 ? 'W1' : 'W2';
      warnings.push({
        code: 'TRI_WATT_PARTIAL_REVERSED',
        title: `Polarité inversée sur ${revName} (W1 et W2 s’annulent)`,
        message: `${revName} lit une puissance négative : inversez ses bornes I*/I ou V*/V pour obtenir P = W1 + W2 > 0.`,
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
              const r = ufLowZ.find(`${id}:${term}`);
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
    const priVmId = resolvedRoles.priVm || voltmeters[0];
    const secVmId = resolvedRoles.secVm || voltmeters[1];
    const priAmId = resolvedRoles.priAm || ammeters[0];
    const secAmId = resolvedRoles.secAm || ammeters[1];
    const wId = wattmeters[0];

    const v1 = priVmId ? probe.meterReadings[priVmId]?.value || 0 : 0;
    const a1Obj = priAmId ? probe.meterReadings[priAmId] : null;
    const a1 = a1Obj?.value || 0;
    const w1 = wId ? probe.meterReadings[wId] : null;

    const srcId = instruments.find((id) => {
      const b = id.split('#')[0];
      return b === 'variac' || b === 'source_ac_monophase';
    });
    const srcPh = srcId ? `${srcId}:Ph` : 'variac:Ph';
    const srcN = srcId ? `${srcId}:N` : 'variac:N';
    const srcPhasor = probe.sourceCurrentPhasors?.[`src:${srcId || 'variac'}`] || null;
    const srcI = probe.sourceCurrent || 0;

    // Reject galvanic tie between secondary (S1/S2) and primary/source (P1/P2/Ph/N)
    const priSecTied =
      txId &&
      [`${txId}:S1`, `${txId}:S2`].some((st) =>
        [`${txId}:P1`, `${txId}:P2`, srcPh, srcN].some((pt) => ufLowZ.connected(st, pt))
      );
    if (priSecTied) {
      warnings.push({
        code: 'TX_PRI_SEC_TIED',
        title: 'Liaison galvanique primaire–secondaire détectée',
        message:
          'Le primaire (P1–P2) et le secondaire (S1–S2) du transformateur doivent rester isolés électriquement.',
      });
    }

    const vmInSeries = isVoltmeterInSeries(priVmId);
    if (vmInSeries) {
      warnings.push({
        code: 'VOLTMETER_IN_SERIES',
        title: 'Voltmètre primaire branché en SÉRIE !',
        message: 'Le voltmètre V1 doit être branché en PARALLÈLE sur le primaire / Variac, jamais en série.',
      });
    }

    const txP = LAB_COMPONENT_PARAMS.transformer;
    let priOk = false;
    let secOk = false;

    if (montage.id === 'tp3_transfo_vide') {
      const a1MatchesSrc =
        srcI > 0.01 &&
        a1Obj &&
        (srcPhasor
          ? phasorMatchesUpToSign(a1Obj.phasor, srcPhasor, 0.05)
          : Math.abs(a1 - srcI) / Math.max(srcI, 0.01) < 0.05);
      const w1MatchesSrc =
        srcI > 0.01 &&
        w1 &&
        (srcPhasor
          ? phasorMatchesUpToSign(w1.Iphasor, srcPhasor, 0.05)
          : Math.abs(w1.I - srcI) / Math.max(srcI, 0.01) < 0.05);

      priOk = Boolean(
        probe.ok &&
          !priSecTied &&
          !vmInSeries &&
          Math.abs(v1 - probeU) / Math.max(probeU, 1) < 0.08 &&
          a1MatchesSrc &&
          w1MatchesSrc &&
          w1?.vWired &&
          Math.abs(w1.V - probeU) / Math.max(probeU, 1) < 0.08
      );

      const v2 = secVmId ? probe.meterReadings[secVmId]?.value || 0 : 0;
      const expectedV2 = probeU * txP.m;
      const v2OnSec =
        secVmId &&
        txId &&
        hasWire(`${secVmId}:V`) &&
        hasWire(`${secVmId}:COM`) &&
        samePair(
          ufLowZ.find(`${secVmId}:V`),
          ufLowZ.find(`${secVmId}:COM`),
          ufLowZ.find(`${txId}:S1`),
          ufLowZ.find(`${txId}:S2`)
        );
      secOk = Boolean(
        probe.ok &&
          !priSecTied &&
          v2OnSec &&
          Math.abs(v2 - expectedV2) / Math.max(expectedV2, 0.5) < 0.1
      );
    } else if (montage.id === 'tp3_transfo_cc') {
      const zEqMag = Math.hypot(txP.Req, txP.Xeq);
      const expectedI1cc = probeU / zEqMag;
      const expectedI2cc = expectedI1cc / txP.m;

      const a1MatchesPri =
        srcI > 0.05 &&
        a1Obj &&
        (srcPhasor
          ? phasorMatchesUpToSign(a1Obj.phasor, srcPhasor, 0.05)
          : Math.abs(a1 - srcI) / Math.max(srcI, 0.01) < 0.05) &&
        Math.abs(a1 - expectedI1cc) / Math.max(expectedI1cc, 0.05) < 0.12;
      const w1MatchesPri =
        srcI > 0.05 &&
        w1 &&
        (srcPhasor
          ? phasorMatchesUpToSign(w1.Iphasor, srcPhasor, 0.05)
          : Math.abs(w1.I - srcI) / Math.max(srcI, 0.01) < 0.05) &&
        Math.abs(w1.I - expectedI1cc) / Math.max(expectedI1cc, 0.05) < 0.12;

      priOk = Boolean(
        probe.ok &&
          !priSecTied &&
          !vmInSeries &&
          Math.abs(v1 - probeU) / Math.max(probeU, 1) < 0.08 &&
          a1MatchesPri &&
          w1MatchesPri &&
          w1?.vWired &&
          Math.abs(w1.V - probeU) / Math.max(probeU, 1) < 0.08
      );

      const a2Obj = secAmId ? probe.meterReadings[secAmId] : null;
      const a2 = a2Obj?.value || 0;
      const secAmBridgesS = (() => {
        if (!secAmId || !txId) return false;
        const tIn = hasWire(`${secAmId}:10A`) ? `${secAmId}:10A` : hasWire(`${secAmId}:A`) ? `${secAmId}:A` : null;
        const tC = `${secAmId}:COM`;
        if (!tIn || !hasWire(tC)) return false;
        const ufOnlySecAm = new UnionFind(allTerms);
        for (const w of wires) if (w.from && w.to) ufOnlySecAm.union(w.from, w.to);
        ufOnlySecAm.union(tIn, tC);
        return !uf.connected(`${txId}:S1`, `${txId}:S2`) && ufOnlySecAm.connected(`${txId}:S1`, `${txId}:S2`);
      })();

      secOk = Boolean(
        probe.ok &&
          !priSecTied &&
          secAmBridgesS &&
          a2 > 0.5 &&
          Math.abs(a2 - expectedI2cc) / Math.max(expectedI2cc, 0.5) < 0.12
      );
      if (secOk && a2 > 3.0 && !a2Obj?.used10A) {
        warnings.push({
          code: 'AMMETER_USE_10A_JACK',
          title: `Utilisez la borne 10A sur l’ampèremètre secondaire (${secAmId}) !`,
          message: `Le courant secondaire en court-circuit (~${a2.toFixed(2)} A) dépasse 3 A : sur le MCP MS301, branchez le fil sur la borne 10A (au centre) et COM.`,
        });
      }
    }

    if (priOk && w1.value < -0.1) {
      warnings.push({
        code: 'TX_WATT_REVERSED',
        title: 'Polarité du Wattmètre primaire inversée',
        message: 'Reliez la sortie de A1 vers COM(I*) (ponté avec COM(V*)) et A(I) vers le primaire du transformateur.',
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
    const expectedI = expectedVphase / safeR;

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

    const vmInSeries = isVoltmeterInSeries(voltmeters[0]);
    if (vmInSeries) {
      warnings.push({
        code: 'VOLTMETER_IN_SERIES',
        title: 'Voltmètre branché en SÉRIE !',
        message:
          'Un voltmètre (10 MΩ) branché en série ouvre la ligne. Branchez-le en PARALLÈLE entre deux phases (ex. L1–L2).',
      });
    }

    const amOk = loadsBalanced && Math.abs(amReading - expectedI) / Math.max(expectedI, 0.01) < 0.1;
    const vmOk = probe.ok && !vmInSeries && Math.abs(vmReading - probeU) / Math.max(probeU, 1) < 0.08;

    // Boucherot check: Wattmeter I-coil carries line current I, V-coil measures line-to-line U,
    // AND for pure R load the phase angle between I_k and U_mn is 90 deg -> |W| ≈ 0 (< 0.15 * U * I)!
    const wCurrentOk = wmObj && Math.abs(wmObj.I - expectedI) / Math.max(expectedI, 0.01) < 0.12;
    const wVoltageOk = wmObj && Math.abs(wmObj.V - probeU) / Math.max(probeU, 1) < 0.08;
    const wQuadratureOk = wmObj && Math.abs(wmObj.value) < 0.15 * probeU * expectedI;
    const boucherotOk = Boolean(loadsBalanced && wCurrentOk && wVoltageOk && wQuadratureOk);

    // Check Boucherot net polarity (I-coil orientation XOR V-coil cyclic phase sequence):
    // If I-coil is on L_k, normal polarity has I_star toward source (dot(Iphasor, srcP) < 0)
    // and V* on L_{k+1}, V on L_{k+2}. Reversing ONLY I or ONLY V flips Q = √3·W; reversing BOTH cancels out.
    if (boucherotOk && wattmeters[0]) {
      const wmId = wattmeters[0];
      const vPlusTerm = wmId.split('#')[0] === 'wattmeter_ganz' ? `${wmId}:U_star` : `${wmId}:V_star`;
      const vMinusTerm = wmId.split('#')[0] === 'wattmeter_ganz' ? `${wmId}:U` : `${wmId}:V`;
      let iLine = null;
      for (const ln of ['L1', 'L2', 'L3']) {
        if (
          ufLowZ.connected(`${wmId}:I_star`, `source_ac_triphase:${ln}`) ||
          ufLowZ.connected(`${wmId}:I`, `source_ac_triphase:${ln}`)
        ) {
          iLine = ln;
          break;
        }
      }
      // Fallback for neutral-side wattmeter: identify phase from current phasor
      if (!iLine && wmObj?.Iphasor) {
        for (const ln of ['L1', 'L2', 'L3']) {
          const srcP = probe.sourceCurrentPhasors?.[`src:source_ac_triphase:${ln}`];
          if (srcP && phasorMatchesUpToSign(wmObj.Iphasor, srcP, 0.04)) {
            iLine = ln;
            break;
          }
        }
      }
      if (iLine) {
        const expectedVPlus = iLine === 'L1' ? 'L2' : iLine === 'L2' ? 'L3' : 'L1';
        const expectedVMinus = iLine === 'L1' ? 'L3' : iLine === 'L2' ? 'L1' : 'L2';
        const vSwapped =
          ufLowZ.connected(vPlusTerm, `source_ac_triphase:${expectedVMinus}`) &&
          ufLowZ.connected(vMinusTerm, `source_ac_triphase:${expectedVPlus}`);
        const srcP = probe.sourceCurrentPhasors?.[`src:source_ac_triphase:${iLine}`];
        const iP = wmObj?.Iphasor;
        const iReversed = Boolean(srcP && iP && iP.re * srcP.re + iP.im * srcP.im > 0);
        if (iReversed !== vSwapped) {
          warnings.push({
            code: 'BOUCHEROT_POLARITY_REVERSED',
            title: iReversed
              ? 'Polarité courant Boucherot inversée (bobine I*–I)'
              : 'Polarité tension Boucherot inversée (ordre des phases)',
            message: iReversed
              ? `Sur la ligne ${iLine}, entrez par COM(I*) côté source et sortez par A(I) vers la charge pour respecter le signe de Q = √3 · W.`
              : `Avec le courant sur ${iLine}, reliez la borne tension (*) à ${expectedVPlus} et l’autre borne tension à ${expectedVMinus} pour respecter le signe de Q = √3 · W.`,
          });
        }
      }
    }

    // Same USTHB Star (Y) neutral E/S convention check
    if (loadsBalanced) {
      const triLoads = instruments.filter((id) => id.split('#')[0] === 'rheostat');
      if (triLoads.length === 3) {
        const rootCounts = new Map();
        for (const id of triLoads) {
          for (const term of ['E', 'S']) {
            const r = ufLowZ.find(`${id}:${term}`);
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
    const untested1 = isSec ? 'transformateur_mono:P1' : 'transformateur_mono:S1';
    const untested2 = isSec ? 'transformateur_mono:P2' : 'transformateur_mono:S2';
    const expectedR = isSec
      ? LAB_COMPONENT_PARAMS.transformer.R2_dc
      : LAB_COMPONENT_PARAMS.transformer.R1_dc;
    const expectedI = probeU / expectedR;

    const amObj = ammeters[0] ? probe.meterReadings[ammeters[0]] : null;
    const vmObj = voltmeters[0] ? probe.meterReadings[voltmeters[0]] : null;
    const amReading = amObj?.value || 0;
    const vmReading = vmObj?.value || 0;

    const untestedWired = hasWire(untested1) || hasWire(untested2);
    if (untestedWired) {
      warnings.push({
        code: 'DC_UNTESTED_WINDING_WIRED',
        title: `Enroulement non testé (${isSec ? 'P1–P2' : 'S1–S2'}) branché !`,
        message: `Pour mesurer ${isSec ? 'R2 (secondaire)' : 'R1 (primaire)'}, laissez l’autre enroulement (${isSec ? 'P1–P2' : 'S1–S2'}) complètement débranché.`,
      });
    }

    const vmInSeries = isVoltmeterInSeries(voltmeters[0]);
    if (vmInSeries) {
      warnings.push({
        code: 'VOLTMETER_IN_SERIES',
        title: 'Voltmètre branché en SÉRIE !',
        message:
          'Un voltmètre (10 MΩ) branché en série bloque le courant continu. Branchez-le en PARALLÈLE aux bornes de l’enroulement.',
      });
    }

    const windingPowered =
      probe.ok &&
      !untestedWired &&
      amReading > 0.01 &&
      Math.abs(amReading - expectedI) / Math.max(expectedI, 0.01) < 0.12;
    const vmReadsVoltage =
      probe.ok && !vmInSeries && Math.abs(vmReading - probeU) / Math.max(probeU, 0.01) < 0.1;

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

    // Check 10A jack requirement when live DC current exceeds 3.0 A on the standard A jack
    const liveDcI = sourceVoltage > 0 ? sourceVoltage / expectedR : 0;
    if (windingPowered && liveDcI > 3.0 && !amObj?.used10A) {
      warnings.push({
        code: 'AMMETER_USE_10A_JACK',
        title: 'Utilisez la borne 10A sur l’Ampèremètre (I > 3 A) !',
        message: `Le courant continu mesuré (~${liveDcI.toFixed(2)} A) dépasse 3 A : réduisez la tension DC (I ≈ 10 % In) ou branchez sur la borne 10A et COM.`,
      });
    }

    // Check reversed DC polarity on Ammeter or Voltmeter (needle deflects negatively in DC)
    if (
      windingPowered &&
      vmReadsVoltage &&
      ((amObj?.phasor?.re ?? 0) < -1e-4 || (vmObj?.phasor?.re ?? 0) < -1e-4)
    ) {
      warnings.push({
        code: 'DC_POLARITY_REVERSED',
        title: 'Polarité DC inversée sur A ou V',
        message:
          'En courant continu, reliez le pôle (+) de l’alimentation vers les bornes d’entrée (A/10A et V) et le pôle (-) vers COM.',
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

  const autoWires = montage.getAutoWires ? montage.getAutoWires(variant) : [];
  const guidedSteps = autoWires.map((w, idx) => ({
    id: w.id || `step-${idx}`,
    from: w.from,
    to: w.to,
    color: w.color || '#38bdf8',
    label: `${formatTerminalName(w.from)} → ${formatTerminalName(w.to)}`,
    done: isComplete ? true : errors.length > 0 ? false : uf.connected(w.from, w.to),
  }));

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
    guidedSteps,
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
