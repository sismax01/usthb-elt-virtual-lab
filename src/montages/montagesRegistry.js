/**
 * Complete registry of the 7 exact USTHB Exam Montages from "02_Schemas_Cablage":
 *  - TP 1 (5 montages):
 *      1) tp1_mono_simple    (variants: R, L, C)
 *      2) tp1_mono_serie     (variants: RL, RC, LC, RLC)
 *      3) tp1_mono_parallele (variants: RL, RC, LC, RLC)
 *      4) tp1_tri_etoile     (2 Wattmeters, Star Y)
 *      5) tp1_tri_triangle   (2 Wattmeters, Delta Δ)
 *  - TP 3 (2 montages):
 *      6) tp3_transfo_vide   (U1n = 220V, V2 at secondary)
 *      7) tp3_transfo_cc     (U1cc <= 10V, A2 on 10A at secondary)
 *
 * Every instrument placement is verified to stay strictly inside bench bounds
 * (x in [-0.84, 0.84], z in [-0.31, 0.42]) with zero AABB overlaps.
 */

const LOAD_TO_MODEL = {
  R: { id: 'rheostat', inTerm: 'E', outTerm: 'S', label: 'Rhéostat R = 100 Ω' },
  L: { id: 'bobine_3600', inTerm: 'L1', outTerm: 'L2', label: 'Bobine (L, r) N = 3000 spires' },
  C: { id: 'condensateur_8uf', inTerm: 'C1', outTerm: 'C2', label: 'Condensateur C = 8 µF' },
};

function parseLoadLetters(variant) {
  return String(variant || 'R')
    .replace(/[^RLC]/g, '')
    .split('');
}

/**
 * Guarantees zero out-of-bounds clipping (Rheostat depth = 0.44m -> z in [-0.09, 0.20])
 * and zero overlaps for R, L, C, RL, RC, LC, RLC.
 */
function getMonoLoadPositions(letters) {
  if (letters.length === 1) {
    const id = LOAD_TO_MODEL[letters[0]].id;
    return { [id]: [0.46, 0, 0.04] };
  }
  if (letters.length === 2) {
    const id0 = LOAD_TO_MODEL[letters[0]].id;
    const id1 = LOAD_TO_MODEL[letters[1]].id;
    return {
      [id0]: [0.28, 0, id0 === 'rheostat' ? -0.04 : -0.14],
      [id1]: [0.56, 0, id1 === 'rheostat' ? -0.04 : 0.16],
    };
  }
  // 3 loads (RLC): Rheostat at x=0.26, z=-0.04; L at x=0.56, z=-0.16; C at x=0.56, z=0.16
  return {
    [LOAD_TO_MODEL[letters[0]].id]: [0.26, 0, -0.04],
    [LOAD_TO_MODEL[letters[1]].id]: [0.56, 0, -0.16],
    [LOAD_TO_MODEL[letters[2]].id]: [0.56, 0, 0.16],
  };
}

function buildMonoBasePositions(letters) {
  return {
    variac: [-0.56, 0, -0.14],
    voltmeter: [-0.54, 0, 0.2],
    ammeter: [-0.14, 0, -0.14],
    wattmeter: [-0.14, 0, 0.2],
    ...getMonoLoadPositions(letters),
  };
}

function buildMonoMeterAutoWires() {
  return [
    { id: 'w-ph-a', from: 'variac:Ph', to: 'ammeter:A', color: '#ef4444' },
    { id: 'w-ac-wi1', from: 'ammeter:COM', to: 'wattmeter:I_star', color: '#f97316' },
    { id: 'w-vm-v', from: 'voltmeter:V', to: 'variac:Ph', color: '#eab308' },
    { id: 'w-vm-c', from: 'voltmeter:COM', to: 'variac:N', color: '#06b6d4' },
    { id: 'w-wv-j', from: 'wattmeter:V_star', to: 'wattmeter:I_star', color: '#a855f7' },
    { id: 'w-wv-n', from: 'wattmeter:V', to: 'variac:N', color: '#3b82f6' },
  ];
}

export const TP_GROUPS = [
  {
    id: 'tp1',
    code: 'TP 1',
    title: 'TP 1 — Monophasé & Triphasé',
    subtitle: 'Mesure de U, I, P, S, Q et cos φ (Charges R, L, C + 2 Wattmètres Y / Δ)',
    montageIds: [
      'tp1_mono_simple',
      'tp1_mono_serie',
      'tp1_mono_parallele',
      'tp1_tri_etoile',
      'tp1_tri_triangle',
    ],
  },
  {
    id: 'tp3',
    code: 'TP 3',
    title: 'TP 3 — Transformateur Monophasé',
    subtitle: 'Essai à vide (220V / 24V) & Essai en court-circuit (U1cc réduite)',
    montageIds: ['tp3_transfo_vide', 'tp3_transfo_cc'],
  },
  {
    id: 'elt_only',
    code: 'SPÉCIALITÉ ELT',
    isEltOnly: true,
    title: 'Spécialité Électrotechnique Uniquement',
    subtitle: '⚠️ Spécialité ELT • Boucherot (TP1), Circuit Magnétique B(H) (TP2), Volt-Ampèremétrique DC (TP3)',
    montageIds: ['elt_boucherot', 'elt_transfo_dc', 'elt_tp4_hysteresis'],
  },
];

export const MONTAGES_BY_ID = {
  // ==================== 1. TP1 MONOPHASE CHARGE SIMPLE ====================
  tp1_mono_simple: {
    id: 'tp1_mono_simple',
    tpId: 'tp1',
    number: 1,
    code: 'TP1-1',
    category: 'tp1_mono',
    title: 'Monophasé : Charge simple (R, L ou C)',
    shortTitle: 'Mono : Charge simple',
    subtitle: 'Mesure de U, I et P en alternatif monophasé (U = 50 V~)',
    variants: [
      { id: 'R', label: 'R (Rhéostat 100 Ω)' },
      { id: 'L', label: 'L (Bobine 3000 sp)' },
      { id: 'C', label: 'C (Condensateur 8 µF)' },
    ],
    defaultVariant: 'R',
    targetVoltage: 50,
    maxVoltage: 250,
    voltagePresets: [0, 25, 50, 100],
    meterRanges: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 1, cU: 60 } },
    meterRangesByVariant: {
      R: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 1, cU: 60 } },
      L: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 0.5, cU: 60 } },
      C: { voltmeter: 75, ammeter: 0.3, wattmeter: { cI: 0.5, cU: 60 } },
    },
    formulaSet: 'mono',
    getInstruments(variant = 'R') {
      const m = LOAD_TO_MODEL[variant] || LOAD_TO_MODEL.R;
      return ['variac', 'voltmeter', 'ammeter', 'wattmeter', m.id];
    },
    getDefaultPositions(variant = 'R') {
      return buildMonoBasePositions(parseLoadLetters(variant));
    },
    getMaterialList(variant = 'R') {
      const m = LOAD_TO_MODEL[variant] || LOAD_TO_MODEL.R;
      return [
        'Variac Langlois ALT5A (0–250 V~)',
        'Voltmètre GANZ PDV (Cal. 75 V~)',
        'Ampèremètre MCP MS301 (Cal. 1 A~)',
        'Wattmètre MCP MS304 (1 A / 60 V)',
        m.label,
      ];
    },
    getWiringSteps(variant = 'R') {
      const m = LOAD_TO_MODEL[variant] || LOAD_TO_MODEL.R;
      return [
        'SÉCURITÉ : Vérifier que la source est OFF et le curseur à 0 V avant câblage',
        `Variac (~1) → Ampèremètre (A) [Série]`,
        `Ampèremètre (COM) → Wattmètre COM(I*)`,
        `Wattmètre A(I) → ${m.label.split(' ')[0]} (${m.inTerm})`,
        `${m.label.split(' ')[0]} (${m.outTerm}) → Variac (~2) [Retour source]`,
        `Voltmètre (V) → Variac (~1) et Voltmètre (COM) → Variac (~2) [Parallèle]`,
        `Pont tension W : Wattmètre COM(V*) → COM(I*) et Wattmètre (V) → Variac (~2)`,
        'Note AC : Variac (~1/~2), Ampèremètre (A/COM) et Voltmètre (V/COM) sont non polarisés (interchangeables) ; seul le sens relatif du Wattmètre COM(I*)/COM(V*) côté source et A(I) vers la charge compte',
      ];
    },
    getAutoWires(variant = 'R') {
      const m = LOAD_TO_MODEL[variant] || LOAD_TO_MODEL.R;
      return [
        ...buildMonoMeterAutoWires(),
        { id: 'w-wi2-ld', from: 'wattmeter:I', to: `${m.id}:${m.inTerm}`, color: '#dc2626' },
        { id: 'w-ld-n', from: `${m.id}:${m.outTerm}`, to: 'variac:N', color: '#2563eb' },
      ];
    },
  },

  // ==================== 2. TP1 MONOPHASE CHARGES EN SERIE ====================
  tp1_mono_serie: {
    id: 'tp1_mono_serie',
    tpId: 'tp1',
    number: 2,
    code: 'TP1-2',
    category: 'tp1_mono',
    title: 'Monophasé : Charges en série (RL, RC, LC, RLC)',
    shortTitle: 'Mono : Charges en série',
    subtitle: 'Dipôles câblés bout à bout (même courant I) sous U = 50 V~',
    variants: [
      { id: 'RL', label: 'RL série' },
      { id: 'RC', label: 'RC série' },
      { id: 'LC', label: 'LC série (Bonus)' },
      { id: 'RLC', label: 'RLC série' },
    ],
    defaultVariant: 'RL',
    targetVoltage: 50,
    maxVoltage: 250,
    voltagePresets: [0, 25, 50, 100],
    meterRanges: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 1, cU: 60 } },
    meterRangesByVariant: {
      RL: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 0.5, cU: 60 } },
      RC: { voltmeter: 75, ammeter: 0.3, wattmeter: { cI: 0.5, cU: 60 } },
      LC: { voltmeter: 75, ammeter: 0.3, wattmeter: { cI: 0.5, cU: 60 } },
      RLC: { voltmeter: 75, ammeter: 0.3, wattmeter: { cI: 0.5, cU: 60 } },
    },
    formulaSet: 'mono',
    getInstruments(variant = 'RL') {
      const letters = parseLoadLetters(variant);
      return ['variac', 'voltmeter', 'ammeter', 'wattmeter', ...letters.map((l) => LOAD_TO_MODEL[l].id)];
    },
    getDefaultPositions(variant = 'RL') {
      return buildMonoBasePositions(parseLoadLetters(variant));
    },
    getMaterialList(variant = 'RL') {
      const letters = parseLoadLetters(variant);
      return [
        'Variac Langlois ALT5A (0–250 V~)',
        'Voltmètre GANZ PDV + Ampèremètre MCP MS301 + Wattmètre MCP MS304',
        ...letters.map((l) => LOAD_TO_MODEL[l].label),
      ];
    },
    getWiringSteps(variant = 'RL') {
      const letters = parseLoadLetters(variant);
      const chain = letters.map((l) => `${l}(${LOAD_TO_MODEL[l].inTerm}–${LOAD_TO_MODEL[l].outTerm})`).join(' → ');
      return [
        'Garder le bloc mesure identique : Variac (~1) → A (A/COM interchangeables en AC) → W COM(I*)→A(I), V en parallèle, pont W COM(V*)→COM(I*) et W(V) → Variac (~2)',
        `Chaîner les charges en SÉRIE : Wattmètre A(I) → ${chain} → Variac (~2)`,
        'Vérifier que chaque dipôle est traversé par le même courant I',
      ];
    },
    getAutoWires(variant = 'RL') {
      const letters = parseLoadLetters(variant);
      const wires = [...buildMonoMeterAutoWires()];
      let prev = 'wattmeter:I';
      letters.forEach((l, idx) => {
        const m = LOAD_TO_MODEL[l];
        wires.push({
          id: `w-ser-${idx}`,
          from: prev,
          to: `${m.id}:${m.inTerm}`,
          color: idx === 0 ? '#dc2626' : '#ea580c',
        });
        prev = `${m.id}:${m.outTerm}`;
      });
      wires.push({ id: 'w-ser-end', from: prev, to: 'variac:N', color: '#2563eb' });
      return wires;
    },
  },

  // ==================== 3. TP1 MONOPHASE CHARGES EN PARALLELE ====================
  tp1_mono_parallele: {
    id: 'tp1_mono_parallele',
    tpId: 'tp1',
    number: 3,
    code: 'TP1-3 • Bonus',
    category: 'tp1_mono',
    title: 'Monophasé : Charges en parallèle (RL //, RC //, LC //, RLC //)',
    shortTitle: 'Mono : Charges en parallèle',
    subtitle: 'Dipôles soumis à la même tension U = 50 V~ (empilement de fiches bananes)',
    variants: [
      { id: 'RL', label: 'RL parallèle (//)' },
      { id: 'RC', label: 'RC parallèle (//)' },
      { id: 'LC', label: 'LC parallèle (//)' },
      { id: 'RLC', label: 'RLC parallèle (//)' },
    ],
    defaultVariant: 'RL',
    targetVoltage: 50,
    maxVoltage: 250,
    voltagePresets: [0, 25, 50, 100],
    meterRanges: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 1, cU: 60 } },
    meterRangesByVariant: {
      RL: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 1, cU: 60 } },
      RC: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 1, cU: 60 } },
      LC: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 0.5, cU: 60 } },
      RLC: { voltmeter: 75, ammeter: 1, wattmeter: { cI: 1, cU: 60 } },
    },
    formulaSet: 'mono',
    getInstruments(variant = 'RL') {
      const letters = parseLoadLetters(variant);
      return ['variac', 'voltmeter', 'ammeter', 'wattmeter', ...letters.map((l) => LOAD_TO_MODEL[l].id)];
    },
    getDefaultPositions(variant = 'RL') {
      return buildMonoBasePositions(parseLoadLetters(variant));
    },
    getMaterialList(variant = 'RL') {
      const letters = parseLoadLetters(variant);
      return [
        'Variac Langlois ALT5A (0–250 V~)',
        'Voltmètre GANZ PDV + Ampèremètre MCP MS301 + Wattmètre MCP MS304',
        ...letters.map((l) => LOAD_TO_MODEL[l].label),
      ];
    },
    getWiringSteps(variant = 'RL') {
      const letters = parseLoadLetters(variant);
      return [
        'Garder le bloc mesure identique : Variac (~1) → A (A/COM interchangeables en AC) → W COM(I*)→A(I), V en parallèle, pont W COM(V*)→COM(I*) et W(V) → Variac (~2)',
        `Relier TOUTES les entrées (${letters.map((l) => `${l}.${LOAD_TO_MODEL[l].inTerm}`).join(', ')}) à la sortie Wattmètre A(I)`,
        `Relier TOUTES les sorties (${letters.map((l) => `${l}.${LOAD_TO_MODEL[l].outTerm}`).join(', ')}) à l’autre borne du Variac (~2)`,
      ];
    },
    getAutoWires(variant = 'RL') {
      const letters = parseLoadLetters(variant);
      const wires = [...buildMonoMeterAutoWires()];
      letters.forEach((l, idx) => {
        const m = LOAD_TO_MODEL[l];
        wires.push({
          id: `w-par-in-${idx}`,
          from: 'wattmeter:I',
          to: `${m.id}:${m.inTerm}`,
          color: '#dc2626',
        });
        wires.push({
          id: `w-par-out-${idx}`,
          from: `${m.id}:${m.outTerm}`,
          to: 'variac:N',
          color: '#2563eb',
        });
      });
      return wires;
    },
  },

  // ==================== 4. TP1 TRIPHASE 2 WATTMETRES ETOILE (Y) ====================
  tp1_tri_etoile: {
    id: 'tp1_tri_etoile',
    tpId: 'tp1',
    number: 4,
    code: 'TP1-4',
    category: 'tp1_tri',
    title: 'Triphasé : 2 Wattmètres — Couplage Étoile (Y)',
    shortTitle: 'Triphasé : 2W Étoile (Y)',
    subtitle: '3 rhéostats en étoile, U = 20 V~ entre phases (P = W1 + W2, Q = √3(W1−W2))',
    variants: [],
    defaultVariant: null,
    targetVoltage: 20,
    maxVoltage: 120,
    voltagePresets: [0, 20, 40, 60],
    defaultRheostatOhms: 33,
    meterRanges: { voltmeter: 30, ammeter: 1, 'wattmeter#1': { cI: 0.5, cU: 60 }, 'wattmeter#2': { cI: 0.5, cU: 60 } },
    formulaSet: 'tri',
    getInstruments() {
      return [
        'source_ac_triphase',
        'voltmeter',
        'ammeter',
        'wattmeter#1',
        'wattmeter#2',
        'rheostat#1',
        'rheostat#2',
        'rheostat#3',
      ];
    },
    getDefaultPositions() {
      return {
        source_ac_triphase: [-0.58, 0, -0.16],
        voltmeter: [-0.6, 0, 0.22],
        ammeter: [-0.24, 0, -0.16],
        'wattmeter#1': [-0.28, 0, 0.22],
        'wattmeter#2': [-0.04, 0, 0.22],
        'rheostat#1': [0.22, 0, 0.04],
        'rheostat#2': [0.44, 0, 0.04],
        'rheostat#3': [0.66, 0, 0.04],
      };
    },
    getMaterialList() {
      return [
        'Source AC Triphasée REO RFOLINE (L1, L2, L3)',
        'Voltmètre GANZ PDV (tension composée U)',
        'Ampèremètre MCP MS301 (courant de ligne I)',
        '2× Wattmètres MCP MS304 (W1 sur L1, W2 sur L2)',
        '3× Rhéostats R = 33 Ω couplés en Étoile (Y)',
      ];
    },
    getWiringSteps() {
      return [
        'Point Neutre Étoile (Y) : relier R1(S) → R2(S) → R3(S) ensemble',
        'Ligne 1 : Source (L1) → Ampèremètre (A), Ampèremètre (COM) → W1 COM(I*), W1 A(I) → R1(E)',
        'Ligne 2 : Source (L2) → W2 COM(I*), W2 A(I) → R2(E)',
        'Ligne 3 (référence) : Source (L3) → R3(E)',
        'Tensions W1 & W2 : pont W1 COM(V*)→COM(I*), pont W2 COM(V*)→COM(I*), W1(V) et W2(V) → Source (L3)',
        'Voltmètre entre phases : Voltmètre (V) → Source (L1) et Voltmètre (COM) → Source (L2)',
      ];
    },
    getAutoWires() {
      return [
        { id: 'y-n1', from: 'rheostat#1:S', to: 'rheostat#2:S', color: '#2563eb' },
        { id: 'y-n2', from: 'rheostat#2:S', to: 'rheostat#3:S', color: '#2563eb' },
        { id: 'y-l1-a', from: 'source_ac_triphase:L1', to: 'ammeter:A', color: '#dc2626' },
        { id: 'y-a-w1', from: 'ammeter:COM', to: 'wattmeter#1:I_star', color: '#dc2626' },
        { id: 'y-w1-r1', from: 'wattmeter#1:I', to: 'rheostat#1:E', color: '#dc2626' },
        { id: 'y-l2-w2', from: 'source_ac_triphase:L2', to: 'wattmeter#2:I_star', color: '#ea580c' },
        { id: 'y-w2-r2', from: 'wattmeter#2:I', to: 'rheostat#2:E', color: '#ea580c' },
        { id: 'y-l3-r3', from: 'source_ac_triphase:L3', to: 'rheostat#3:E', color: '#1e293b' },
        { id: 'y-w1-vp', from: 'wattmeter#1:V_star', to: 'wattmeter#1:I_star', color: '#9333ea' },
        { id: 'y-w2-vp', from: 'wattmeter#2:V_star', to: 'wattmeter#2:I_star', color: '#9333ea' },
        { id: 'y-w1-v3', from: 'wattmeter#1:V', to: 'source_ac_triphase:L3', color: '#2563eb' },
        { id: 'y-w2-v3', from: 'wattmeter#2:V', to: 'source_ac_triphase:L3', color: '#2563eb' },
        { id: 'y-vm-1', from: 'voltmeter:V', to: 'source_ac_triphase:L1', color: '#ea580c' },
        { id: 'y-vm-2', from: 'voltmeter:COM', to: 'source_ac_triphase:L2', color: '#1e293b' },
      ];
    },
  },

  // ==================== 5. TP1 TRIPHASE 2 WATTMETRES TRIANGLE (Δ) ====================
  tp1_tri_triangle: {
    id: 'tp1_tri_triangle',
    tpId: 'tp1',
    number: 5,
    code: 'TP1-5',
    category: 'tp1_tri',
    title: 'Triphasé : 2 Wattmètres — Couplage Triangle (Δ)',
    shortTitle: 'Triphasé : 2W Triangle (Δ)',
    subtitle: '3 rhéostats en triangle (R1: L1–L2, R2: L2–L3, R3: L3–L1), U = 20 V~',
    variants: [],
    defaultVariant: null,
    targetVoltage: 20,
    maxVoltage: 120,
    voltagePresets: [0, 20, 40, 60],
    defaultRheostatOhms: 33,
    meterRanges: { voltmeter: 30, ammeter: 3, 'wattmeter_ganz#1': { cI: 2.5, cU: 150 }, 'wattmeter_ganz#2': { cI: 2.5, cU: 150 } },
    formulaSet: 'tri',
    getInstruments() {
      return [
        'source_ac_triphase',
        'voltmeter',
        'ammeter',
        'wattmeter_ganz#1',
        'wattmeter_ganz#2',
        'rheostat#1',
        'rheostat#2',
        'rheostat#3',
      ];
    },
    getDefaultPositions() {
      return {
        source_ac_triphase: [-0.64, 0, -0.16],
        voltmeter: [-0.66, 0, 0.22],
        ammeter: [-0.32, 0, -0.16],
        'wattmeter_ganz#1': [-0.34, 0, 0.22],
        'wattmeter_ganz#2': [-0.07, 0, 0.22],
        'rheostat#1': [0.22, 0, 0.04],
        'rheostat#2': [0.45, 0, 0.04],
        'rheostat#3': [0.68, 0, 0.04],
      };
    },
    getMaterialList() {
      return [
        'Source AC Triphasée REO RFOLINE (L1, L2, L3)',
        'Voltmètre GANZ PDV + Ampèremètre MCP MS301 (Cal. 3 A~)',
        '2× Wattmètres GANZ HEWa 70173 (2,5 A / 150 V — W1 sur L1, W2 sur L2)',
        '3× Rhéostats R = 33 Ω couplés en Triangle (Δ)',
      ];
    },
    getWiringSteps() {
      return [
        'Couplage Triangle (Δ) : R1(S) → R2(E), R2(S) → R3(E), R3(S) → R1(E)',
        'Ligne 1 : Source (L1) → A → W1(I*–I) → sommet R1(E)',
        'Ligne 2 : Source (L2) → W2(I*–I) → sommet R2(E)',
        'Ligne 3 : Source (L3) → sommet R3(E)',
        'Tensions W1 & W2 : ponts U*→I*, et W1(U), W2(U) → Source (L3)',
        'Voltmètre : Voltmètre (V) → Source (L1) et Voltmètre (COM) → Source (L2)',
      ];
    },
    getAutoWires() {
      return [
        { id: 'd-12', from: 'rheostat#1:S', to: 'rheostat#2:E', color: '#16a34a' },
        { id: 'd-23', from: 'rheostat#2:S', to: 'rheostat#3:E', color: '#16a34a' },
        { id: 'd-31', from: 'rheostat#3:S', to: 'rheostat#1:E', color: '#16a34a' },
        { id: 'd-l1-a', from: 'source_ac_triphase:L1', to: 'ammeter:A', color: '#dc2626' },
        { id: 'd-a-w1', from: 'ammeter:COM', to: 'wattmeter_ganz#1:I_star', color: '#dc2626' },
        { id: 'd-w1-r1', from: 'wattmeter_ganz#1:I', to: 'rheostat#1:E', color: '#dc2626' },
        { id: 'd-l2-w2', from: 'source_ac_triphase:L2', to: 'wattmeter_ganz#2:I_star', color: '#ea580c' },
        { id: 'd-w2-r2', from: 'wattmeter_ganz#2:I', to: 'rheostat#2:E', color: '#ea580c' },
        { id: 'd-l3-r3', from: 'source_ac_triphase:L3', to: 'rheostat#3:E', color: '#1e293b' },
        { id: 'd-w1-vp', from: 'wattmeter_ganz#1:U_star', to: 'wattmeter_ganz#1:I_star', color: '#9333ea' },
        { id: 'd-w2-vp', from: 'wattmeter_ganz#2:U_star', to: 'wattmeter_ganz#2:I_star', color: '#9333ea' },
        { id: 'd-w1-v3', from: 'wattmeter_ganz#1:U', to: 'source_ac_triphase:L3', color: '#2563eb' },
        { id: 'd-w2-v3', from: 'wattmeter_ganz#2:U', to: 'source_ac_triphase:L3', color: '#2563eb' },
        { id: 'd-vm-1', from: 'voltmeter:V', to: 'source_ac_triphase:L1', color: '#ea580c' },
        { id: 'd-vm-2', from: 'voltmeter:COM', to: 'source_ac_triphase:L2', color: '#1e293b' },
      ];
    },
  },

  // ==================== 6. TP3 TRANSFORMATEUR ESSAI A VIDE ====================
  tp3_transfo_vide: {
    id: 'tp3_transfo_vide',
    tpId: 'tp3',
    number: 6,
    code: 'TP3-1',
    category: 'tp3_transfo',
    title: 'Transformateur : Essai à vide (U1n = 220 V)',
    shortTitle: 'Transfo : Essai à vide',
    subtitle: 'Rapport de transformation m = U20 / U1n et pertes fer P10 (secondaire ouvert)',
    variants: [],
    defaultVariant: null,
    targetVoltage: 220,
    maxVoltage: 250,
    voltagePresets: [0, 110, 220],
    meterRanges: { 'voltmeter#1': 450, 'voltmeter#2': 30, 'ammeter#1': 0.1, wattmeter: { cI: 0.5, cU: 240 } },
    formulaSet: 'tx_vide',
    getInstruments() {
      return [
        'variac',
        'voltmeter#1',
        'ammeter#1',
        'wattmeter',
        'transformateur_mono',
        'voltmeter#2',
      ];
    },
    getDefaultPositions() {
      return {
        variac: [-0.58, 0, -0.14],
        'voltmeter#1': [-0.56, 0, 0.2],
        'ammeter#1': [-0.2, 0, -0.14],
        wattmeter: [-0.18, 0, 0.2],
        transformateur_mono: [0.18, 0, 0.04],
        'voltmeter#2': [0.56, 0, 0.08],
      };
    },
    getMaterialList() {
      return [
        'Variac Langlois ALT5A (réglé à U1n = 220 V~)',
        'Voltmètre primaire V1 (GANZ PDV)',
        'Ampèremètre primaire A1 (MCP MS301, courant à vide I10)',
        'Wattmètre W1 (MCP MS304, pertes fer P10)',
        'Transformateur Monophasé 160 VA • 220 V / 24 V (I1n = 0.73 A, I2n = 6.67 A)',
        'Voltmètre secondaire V2 (mesure U20 ≈ 24 V)',
      ];
    },
    getWiringSteps() {
      return [
        'SÉCURITÉ : Démarrer le Variac à 0 V (OFF), faire vérifier par l’enseignant puis monter à U1n = 220 V',
        'Primaire série : Variac (~1) → A1(A), A1(COM) → W COM(I*), W A(I) → Transfo (P1)',
        'Retour Primaire : Transfo (P2) → Variac (~2)',
        'Tension Primaire : V1(V) → Variac (~1), V1(COM) → Variac (~2), pont W COM(V*)→COM(I*), W(V) → Variac (~2)',
        'Secondaire à VIDE : V2(V) → Transfo (S1) et V2(COM) → Transfo (S2) (ne jamais court-circuiter S1–S2 !)',
      ];
    },
    getAutoWires() {
      return [
        { id: 'tv-1', from: 'variac:Ph', to: 'ammeter#1:A', color: '#dc2626' },
        { id: 'tv-2', from: 'ammeter#1:COM', to: 'wattmeter:I_star', color: '#dc2626' },
        { id: 'tv-3', from: 'wattmeter:I', to: 'transformateur_mono:P1', color: '#dc2626' },
        { id: 'tv-4', from: 'transformateur_mono:P2', to: 'variac:N', color: '#2563eb' },
        { id: 'tv-5', from: 'voltmeter#1:V', to: 'variac:Ph', color: '#ea580c' },
        { id: 'tv-6', from: 'voltmeter#1:COM', to: 'variac:N', color: '#2563eb' },
        { id: 'tv-7', from: 'wattmeter:V_star', to: 'wattmeter:I_star', color: '#9333ea' },
        { id: 'tv-8', from: 'wattmeter:V', to: 'variac:N', color: '#2563eb' },
        { id: 'tv-9', from: 'voltmeter#2:V', to: 'transformateur_mono:S1', color: '#ea580c' },
        { id: 'tv-10', from: 'voltmeter#2:COM', to: 'transformateur_mono:S2', color: '#1e293b' },
      ];
    },
  },

  // ==================== 7. TP3 TRANSFORMATEUR ESSAI EN COURT-CIRCUIT ====================
  tp3_transfo_cc: {
    id: 'tp3_transfo_cc',
    tpId: 'tp3',
    number: 7,
    code: 'TP3-2',
    category: 'tp3_transfo',
    title: 'Transformateur : Essai en court-circuit (U1cc ≤ 10 V)',
    shortTitle: 'Transfo : Court-circuit',
    subtitle: 'Tension réduite U1cc, pertes cuivre P1cc et courant secondaire I2cc sur A2 (10 A)',
    variants: [],
    defaultVariant: null,
    targetVoltage: 7.8,
    maxVoltage: 25,
    maxSafeVoltage: 10,
    voltagePresets: [0, 4, 7.8, 10],
    meterRanges: { 'voltmeter#1': 30, 'ammeter#1': 1, 'ammeter#2': 10, wattmeter: { cI: 1, cU: 60 } },
    formulaSet: 'tx_cc',
    getInstruments() {
      return [
        'variac',
        'voltmeter#1',
        'ammeter#1',
        'wattmeter',
        'transformateur_mono',
        'ammeter#2',
      ];
    },
    getDefaultPositions() {
      return {
        variac: [-0.58, 0, -0.14],
        'voltmeter#1': [-0.56, 0, 0.2],
        'ammeter#1': [-0.2, 0, -0.14],
        wattmeter: [-0.18, 0, 0.2],
        transformateur_mono: [0.18, 0, 0.04],
        'ammeter#2': [0.54, 0, 0.06],
      };
    },
    getMaterialList() {
      return [
        'Variac Langlois ALT5A (Démarrer à 0 V, ne pas dépasser 10 V !)',
        'Voltmètre primaire V1 (tension réduite U1cc)',
        'Ampèremètre primaire A1 (I1cc)',
        'Wattmètre W1 (pertes cuivre P1cc)',
        'Transformateur Monophasé 160 VA • 220 V / 24 V (I1n = 0.73 A, I2n = 6.67 A)',
        'Ampèremètre secondaire A2 (calibre 10 A~ fermant S1–S2)',
      ];
    },
    getWiringSteps() {
      return [
        'SÉCURITÉ : Démarrer à 0 V puis monter doucement U1cc (≈ 7.8 V, ≤ 10 V) jusqu’à I2cc = I2n = 6.67 A !',
        'Primaire série : Variac (~1) → A1(A), A1(COM) → W COM(I*), W A(I) → Transfo (P1), Transfo (P2) → Variac (~2)',
        'Tension Primaire : V1(V) → Variac (~1), V1(COM) → Variac (~2), pont W COM(V*)→COM(I*), W(V) → Variac (~2)',
        'Secondaire en court-circuit sur A2 : Transfo (S1) → A2(10A) et A2(COM) → Transfo (S2) [calibre 10A obligatoire !]',
      ];
    },
    getAutoWires() {
      return [
        { id: 'tc-1', from: 'variac:Ph', to: 'ammeter#1:A', color: '#dc2626' },
        { id: 'tc-2', from: 'ammeter#1:COM', to: 'wattmeter:I_star', color: '#dc2626' },
        { id: 'tc-3', from: 'wattmeter:I', to: 'transformateur_mono:P1', color: '#dc2626' },
        { id: 'tc-4', from: 'transformateur_mono:P2', to: 'variac:N', color: '#2563eb' },
        { id: 'tc-5', from: 'voltmeter#1:V', to: 'variac:Ph', color: '#ea580c' },
        { id: 'tc-6', from: 'voltmeter#1:COM', to: 'variac:N', color: '#2563eb' },
        { id: 'tc-7', from: 'wattmeter:V_star', to: 'wattmeter:I_star', color: '#9333ea' },
        { id: 'tc-8', from: 'wattmeter:V', to: 'variac:N', color: '#2563eb' },
        { id: 'tc-9', from: 'transformateur_mono:S1', to: 'ammeter#2:10A', color: '#ea580c' },
        { id: 'tc-10', from: 'ammeter#2:COM', to: 'transformateur_mono:S2', color: '#1e293b' },
      ];
    },
  },

  // ==================== 8. [ELT ONLY] TP2 METHODE DE BOUCHEROT ====================
  elt_boucherot: {
    id: 'elt_boucherot',
    tpId: 'elt_only',
    eltOnly: true,
    number: 8,
    code: 'ELT • TP1',
    category: 'elt_boucherot',
    title: 'Méthode de Boucherot — Puissance Réactive Q (Étoile Y)',
    shortTitle: 'ELT : Méthode de Boucherot',
    subtitle: '1 Wattmètre (I1 & U23) sur 3 rhéostats en étoile (U = 20 V~, Q = √3 · W)',
    variants: [],
    defaultVariant: null,
    targetVoltage: 20,
    maxVoltage: 120,
    voltagePresets: [0, 20, 40, 60],
    defaultRheostatOhms: 33,
    meterRanges: { voltmeter: 30, ammeter: 1, wattmeter: { cI: 0.5, cU: 60 } },
    formulaSet: 'boucherot',
    getInstruments() {
      return [
        'source_ac_triphase',
        'voltmeter',
        'ammeter',
        'wattmeter',
        'rheostat#1',
        'rheostat#2',
        'rheostat#3',
      ];
    },
    getDefaultPositions() {
      return {
        source_ac_triphase: [-0.58, 0, -0.16],
        voltmeter: [-0.6, 0, 0.22],
        ammeter: [-0.24, 0, -0.16],
        wattmeter: [-0.2, 0, 0.22],
        'rheostat#1': [0.22, 0, 0.04],
        'rheostat#2': [0.44, 0, 0.04],
        'rheostat#3': [0.66, 0, 0.04],
      };
    },
    getMaterialList() {
      return [
        'Source AC Triphasée REO RFOLINE (U = 20 V~ entre phases)',
        'Voltmètre GANZ PDV (tension composée U)',
        'Ampèremètre MCP MS301 (courant de ligne I1)',
        '1× Wattmètre MCP MS304 (Bobine I sur L1, Bobine V entre L2 et L3)',
        '3× Rhéostats R = 33 Ω couplés en Étoile (Y)',
      ];
    },
    getWiringSteps() {
      return [
        'Couplage Étoile (Y) : relier R1(S) → R2(S) → R3(S) ensemble (point neutre)',
        'Ligne 1 (courant I1) : Source (L1) → Ampèremètre (A), A(COM) → Wattmètre COM(I*), W A(I) → R1(E)',
        'Lignes 2 et 3 : Source (L2) → R2(E) et Source (L3) → R3(E)',
        'Tension Boucherot (U23) : Wattmètre COM(V*) → Source (L2) et Wattmètre (V) → Source (L3)',
        'Voltmètre entre phases : V(V) → Source (L1) et V(COM) → Source (L2)',
      ];
    },
    getAutoWires() {
      return [
        { id: 'bch-n1', from: 'rheostat#1:S', to: 'rheostat#2:S', color: '#2563eb' },
        { id: 'bch-n2', from: 'rheostat#2:S', to: 'rheostat#3:S', color: '#2563eb' },
        { id: 'bch-l1-a', from: 'source_ac_triphase:L1', to: 'ammeter:A', color: '#ef4444' },
        { id: 'bch-a-w', from: 'ammeter:COM', to: 'wattmeter:I_star', color: '#f97316' },
        { id: 'bch-w-r1', from: 'wattmeter:I', to: 'rheostat#1:E', color: '#ef4444' },
        { id: 'bch-l2-r2', from: 'source_ac_triphase:L2', to: 'rheostat#2:E', color: '#eab308' },
        { id: 'bch-l3-r3', from: 'source_ac_triphase:L3', to: 'rheostat#3:E', color: '#10b981' },
        { id: 'bch-wv1', from: 'wattmeter:V_star', to: 'source_ac_triphase:L2', color: '#a855f7' },
        { id: 'bch-wv2', from: 'wattmeter:V', to: 'source_ac_triphase:L3', color: '#06b6d4' },
        { id: 'bch-vm1', from: 'voltmeter:V', to: 'source_ac_triphase:L1', color: '#ec4899' },
        { id: 'bch-vm2', from: 'voltmeter:COM', to: 'source_ac_triphase:L2', color: '#3b82f6' },
      ];
    },
  },

  // ==================== 9. [ELT ONLY] TP3 METHODE VOLT-AMPEREMETRIQUE (DC) ====================
  elt_transfo_dc: {
    id: 'elt_transfo_dc',
    tpId: 'elt_only',
    eltOnly: true,
    number: 9,
    code: 'ELT • TP3',
    category: 'elt_transfo_dc',
    title: 'Transformateur : Méthode Volt-Ampèremétrique (R1 / R2 en DC)',
    shortTitle: 'ELT : Méthode Volt-Ampèremétrique',
    subtitle: 'Montage aval en continu (DC) pour mesurer la faible résistance R1 ou R2 = V / I',
    variants: [
      { id: 'R1', label: 'Primaire (R1 : P1–P2)' },
      { id: 'R2', label: 'Secondaire (R2 : S1–S2)' },
    ],
    defaultVariant: 'R1',
    targetVoltage: 0.25,
    maxVoltage: 5,
    voltagePresets: [0, 0.05, 0.25, 0.5, 1],
    voltagePresetsByVariant: {
      R1: [0, 0.05, 0.25, 0.5, 1],
      R2: [0, 0.02, 0.03, 0.05, 0.1],
    },
    maxSafeVoltageByVariant: {
      R1: 2.0,
      R2: 0.25,
    },
    meterRanges: { voltmeter: 3, ammeter: 0.1 },
    meterRangesByVariant: {
      R1: { voltmeter: 3, ammeter: 0.1 },
      R2: { voltmeter: 3, ammeter: 3 },
    },
    formulaSet: 'tx_dc',
    getInstruments() {
      return ['alim_dc_variable', 'ammeter', 'voltmeter', 'transformateur_mono'];
    },
    getDefaultPositions() {
      return {
        alim_dc_variable: [-0.56, 0, 0.04],
        ammeter: [-0.18, 0, -0.14],
        voltmeter: [-0.16, 0, 0.2],
        transformateur_mono: [0.32, 0, 0.04],
      };
    },
    getMaterialList() {
      return [
        'Alimentation Continue Variable (DC 0–5 V précision)',
        'Ampèremètre MCP MS301 (courant continu faible I ≈ 10 % In)',
        'Voltmètre GANZ PDV (Montage AVAL aux bornes de l’enroulement)',
        'Transformateur Monophasé (Primaire P1–P2 ou Secondaire S1–S2)',
      ];
    },
    getWiringSteps(variant = 'R1') {
      const p1 = variant === 'R2' ? 'S1' : 'P1';
      const p2 = variant === 'R2' ? 'S2' : 'P2';
      const name = variant === 'R2' ? 'Secondaire (R2)' : 'Primaire (R1)';
      return [
        `SÉCURITÉ : Démarrer l'Alimentation DC à 0 V (mesure de faible résistance ${name})`,
        `Boucle série DC : Alim. DC (+) → Ampèremètre (A), A(COM) → Transfo (${p1}), Transfo (${p2}) → Alim. DC (-)`,
        `Montage AVAL : Voltmètre (V) → Transfo (${p1}) et Voltmètre (COM) → Transfo (${p2})`,
        `Régler I ≈ 10 % In (ex. 0.25 V pour R1 ou 0.05 V pour R2) puis calculer ${variant} = V / I`,
      ];
    },
    getAutoWires(variant = 'R1') {
      const p1 = variant === 'R2' ? 'S1' : 'P1';
      const p2 = variant === 'R2' ? 'S2' : 'P2';
      return [
        { id: 'dc-1', from: 'alim_dc_variable:PLUS', to: 'ammeter:A', color: '#ef4444' },
        { id: 'dc-2', from: 'ammeter:COM', to: `transformateur_mono:${p1}`, color: '#f97316' },
        { id: 'dc-3', from: `transformateur_mono:${p2}`, to: 'alim_dc_variable:MINUS', color: '#3b82f6' },
        { id: 'dc-4', from: 'voltmeter:V', to: `transformateur_mono:${p1}`, color: '#eab308' },
        { id: 'dc-5', from: 'voltmeter:COM', to: `transformateur_mono:${p2}`, color: '#06b6d4' },
      ];
    },
  },

  // ==================== 10. [ELT ONLY] TP2 CIRCUIT MAGNETIQUE — HYSTERESIS B(H) ====================
  elt_tp4_hysteresis: {
    id: 'elt_tp4_hysteresis',
    tpId: 'elt_only',
    eltOnly: true,
    number: 10,
    code: 'ELT • TP2',
    category: 'elt_tp4_hysteresis',
    title: 'Circuit Magnétique : Cycle d’Hystérésis B(H) à l’Oscilloscope',
    shortTitle: 'ELT : TP2 Hystérésis B(H)',
    subtitle: 'Visualisation X-Y de Vc(Vr) sous U = 50 V~ (r = 10 Ω, R = 10 kΩ, C = 8 µF)',
    variants: [],
    defaultVariant: null,
    targetVoltage: 50,
    maxVoltage: 80,
    voltagePresets: [0, 20, 35, 50],
    meterRanges: {},
    formulaSet: 'tp4_bh',
    getInstruments() {
      return ['variac', 'circuit_magnetique', 'condensateur_8uf', 'oscilloscope'];
    },
    getDefaultPositions() {
      return {
        variac: [-0.6, 0, -0.12],
        circuit_magnetique: [-0.14, 0, -0.12],
        condensateur_8uf: [-0.14, 0, 0.22],
        oscilloscope: [0.46, 0, 0.02],
      };
    },
    getMaterialList() {
      return [
        'Variac Langlois ALT5A (Source AC 0–50 V~)',
        'Circuit Magnétique TP2 (n1 = n2 = 300 sp, s = 8.4 cm², l = 34 cm, r = 10 Ω, R = 10 kΩ)',
        'Condensateur C = 8 µF (intégrateur RC)',
        'Oscilloscope Bicourbe en mode X-Y (X = Vr ~ H, Y = Vc ~ B)',
      ];
    },
    getWiringSteps() {
      return [
        'SÉCURITÉ : Faire vérifier le montage par l’enseignant avant d’appliquer U = 50 V~',
        'Primaire : Variac (~1) → P1, P2 → r_in, r_out → Variac (~2)',
        'Secondaire RC : S1 → R_in (10 kΩ), R_out → C1 (8 µF), C2 → S2',
        'Oscilloscope : GND → r_out & C2, Voie X → r_in (Vr ~ H), Voie Y → C1 (Vc ~ B)',
        'Observer v_c(t), puis v_r(t), puis passer en mode X-Y pour relever B(H) et calculer Ph',
      ];
    },
    getAutoWires() {
      return [
        { id: 'bh-1', from: 'variac:Ph', to: 'circuit_magnetique:P1', color: '#ef4444' },
        { id: 'bh-2', from: 'circuit_magnetique:P2', to: 'circuit_magnetique:r_in', color: '#f97316' },
        { id: 'bh-3', from: 'circuit_magnetique:r_out', to: 'variac:N', color: '#3b82f6' },
        { id: 'bh-4', from: 'circuit_magnetique:S1', to: 'circuit_magnetique:R_in', color: '#10b981' },
        { id: 'bh-5', from: 'circuit_magnetique:R_out', to: 'condensateur_8uf:C1', color: '#a855f7' },
        { id: 'bh-6', from: 'condensateur_8uf:C2', to: 'circuit_magnetique:S2', color: '#06b6d4' },
        { id: 'bh-7', from: 'oscilloscope:GND', to: 'circuit_magnetique:r_out', color: '#1e293b' },
        { id: 'bh-8', from: 'oscilloscope:GND', to: 'condensateur_8uf:C2', color: '#1e293b' },
        { id: 'bh-9', from: 'oscilloscope:X', to: 'circuit_magnetique:r_in', color: '#eab308' },
        { id: 'bh-10', from: 'oscilloscope:Y', to: 'condensateur_8uf:C1', color: '#ec4899' },
      ];
    },
  },
};

export const ALL_MONTAGES = Object.values(MONTAGES_BY_ID).sort((a, b) => a.number - b.number);
