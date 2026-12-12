/**
 * Complete modular catalog of ALL 17 USTHB Électrotechnique Lab instruments.
 * Pure JS (no JSX imports) so Node engine tests can import it directly.
 * Terminal localPos coordinates strictly match the 3D models in src/models/.
 * Optional `labelOffset` staggers adjacent HTML badges so labels NEVER overlap.
 */
export const INSTRUMENT_CATALOG = {
  // ==================== SOURCES (01–04) ====================
  source_ac_triphase: {
    id: 'source_ac_triphase',
    modelCode: '01',
    name: 'Source AC Triphasée REO RFOLINE',
    shortName: 'Source 3~ REO',
    category: 'source',
    specs: 'Triphasé 3×0–400 V~ • L1, L2, L3, N, PE',
    footprint: { width: 0.38, depth: 0.26 },
    defaultPosition: [-0.52, 0, -0.14],
    terminals: [
      { id: 'L1', label: 'Phase L1', shortLabel: 'L1', color: '#dc2626', socketColor: '#1f2937', localPos: [0.036, 0.056, 0.135], labelOffset: [0, 0.026, 0] },
      { id: 'L2', label: 'Phase L2', shortLabel: 'L2', color: '#ea580c', socketColor: '#1f2937', localPos: [0.064, 0.056, 0.135], labelOffset: [0, 0.048, 0] },
      { id: 'L3', label: 'Phase L3', shortLabel: 'L3', color: '#eab308', socketColor: '#1f2937', localPos: [0.092, 0.056, 0.135], labelOffset: [0, 0.026, 0] },
      { id: 'N', label: 'Neutre N', shortLabel: 'N', color: '#2563eb', socketColor: '#2563eb', localPos: [0.12, 0.056, 0.135], labelOffset: [0, 0.048, 0] },
      { id: 'PE', label: 'Terre PE', shortLabel: 'PE', color: '#16a34a', socketColor: '#84cc16', localPos: [0.148, 0.056, 0.135], labelOffset: [0, 0.026, 0] },
    ],
  },

  source_ac_monophase: {
    id: 'source_ac_monophase',
    modelCode: '02',
    name: 'Source AC Monophasée MCP M10-530-10',
    shortName: 'Source 1~ MCP',
    category: 'source',
    specs: 'Monophasé variable 0–250 V~ • 4.5 A • Pôles AC (~1 / ~2) interchangeables',
    footprint: { width: 0.24, depth: 0.21 },
    defaultPosition: [-0.52, 0, -0.14],
    terminals: [
      { id: 'Ph', label: 'Sortie AC (~1)', shortLabel: '~1', color: '#dc2626', socketColor: '#0f766e', localPos: [-0.076, 0.032, 0.111] },
      { id: 'N', label: 'Sortie AC (~2)', shortLabel: '~2', color: '#2563eb', socketColor: '#0f766e', localPos: [-0.044, 0.032, 0.111] },
    ],
  },

  variac: {
    id: 'variac',
    modelCode: '03',
    name: 'Variac Langlois ALT5A',
    shortName: 'Variac',
    category: 'source',
    specs: '0 à 250 V~ • 5 A • Pôles AC (~1 / ~2) interchangeables',
    footprint: { width: 0.24, depth: 0.28 },
    defaultPosition: [-0.54, 0, -0.14],
    terminals: [
      { id: 'Ph', label: 'Variac Sortie ~1 (AC)', shortLabel: '~1', color: '#dc2626', socketColor: '#1f2937', localPos: [-0.038, 0.044, 0.148], labelOffset: [-0.012, 0.028, 0.012] },
      { id: 'N', label: 'Variac Sortie ~2 (AC)', shortLabel: '~2', color: '#2563eb', socketColor: '#2563eb', localPos: [0.038, 0.044, 0.148], labelOffset: [0.012, 0.028, 0.012] },
    ],
  },

  alim_dc_variable: {
    id: 'alim_dc_variable',
    modelCode: '04',
    name: 'Alimentation Continue DC Variable',
    shortName: 'Alim DC (+/−)',
    category: 'source',
    specs: 'Continu 0–30 V DC • Bornes +, −, GND',
    footprint: { width: 0.22, depth: 0.24 },
    defaultPosition: [-0.52, 0, 0.18],
    terminals: [
      { id: 'MINUS', label: 'Borne Négative (−)', shortLabel: '−', color: '#2563eb', socketColor: '#2563eb', localPos: [0.028, 0.032, 0.129], labelOffset: [0, 0.026, 0] },
      { id: 'GND', label: 'Masse (GND)', shortLabel: 'GND', color: '#eab308', socketColor: '#eab308', localPos: [0.056, 0.032, 0.129], labelOffset: [0, 0.048, 0] },
      { id: 'PLUS', label: 'Borne Positive (+)', shortLabel: '+', color: '#dc2626', socketColor: '#dc2626', localPos: [0.084, 0.032, 0.129], labelOffset: [0, 0.026, 0] },
    ],
  },

  // ==================== APPAREILS DE MESURE & TP2 (05–08, 16–17) ====================
  ammeter: {
    id: 'ammeter',
    modelCode: '05',
    name: 'Ampèremètre MCP MS301',
    shortName: 'Ampèremètre',
    category: 'meter',
    specs: 'AC/DC • Calibres : 10mA à 10A • Échelles 0–100 & 0–30 • Bornes COM / 10A / A',
    footprint: { width: 0.16, depth: 0.22 },
    defaultPosition: [-0.14, 0, -0.14],
    terminals: [
      { id: 'COM', label: 'Ampèremètre COM (Commun)', shortLabel: 'COM', color: '#1e293b', socketColor: '#111827', localPos: [-0.048, 0.048, -0.098], labelOffset: [-0.01, 0.026, -0.01] },
      { id: '10A', label: 'Ampèremètre 10A (Calibre fort courant)', shortLabel: '10A', color: '#ea580c', socketColor: '#dc2626', localPos: [0.0, 0.048, -0.098], labelOffset: [0, 0.052, -0.014] },
      { id: 'A', label: 'Ampèremètre A (Calibre ≤ 3A)', shortLabel: 'A', color: '#dc2626', socketColor: '#b91c1c', localPos: [0.048, 0.048, -0.098], labelOffset: [0.01, 0.026, -0.01] },
    ],
  },

  voltmeter: {
    id: 'voltmeter',
    modelCode: '06',
    name: 'Voltmètre GANZ PDV',
    shortName: 'Voltmètre',
    category: 'meter',
    specs: 'AC/DC • Calibres : 3, 7.5, 30, 75, 150, 450 V • Échelles 0–150 & 0–30',
    footprint: { width: 0.26, depth: 0.22 },
    defaultPosition: [-0.52, 0, 0.2],
    terminals: [
      { id: 'V', label: 'Voltmètre V (Tension)', shortLabel: 'V', color: '#dc2626', socketColor: '#b91c1c', localPos: [0.088, 0.068, -0.016], labelOffset: [0.014, 0.026, 0.01] },
      { id: 'COM', label: 'Voltmètre COM (Commun)', shortLabel: 'COM', color: '#1e293b', socketColor: '#111827', localPos: [0.088, 0.068, -0.076], labelOffset: [0.014, 0.026, -0.01] },
    ],
  },

  wattmeter_ganz: {
    id: 'wattmeter_ganz',
    modelCode: '07',
    name: 'Wattmètre Monophasé GANZ HEWa 70173',
    shortName: 'Wattmètre GANZ',
    category: 'meter',
    specs: '2,5A/5A × 150V/300V/450V • Échelle 0–75 (k = 5 à 30 W/div)',
    footprint: { width: 0.24, depth: 0.26 },
    defaultPosition: [0.16, 0, -0.12],
    terminals: [
      { id: 'I_star', label: 'Entrée courant (I*)', shortLabel: 'I*', color: '#dc2626', socketColor: '#b91c1c', localPos: [-0.078, 0.062, -0.104], labelOffset: [0, 0.024, 0] },
      { id: 'I', label: 'Sortie courant (I)', shortLabel: 'I', color: '#1e293b', socketColor: '#111827', localPos: [-0.078, 0.062, -0.074], labelOffset: [0, 0.048, 0] },
      { id: 'U_star', label: 'Entrée tension (U*)', shortLabel: 'U*', color: '#9333ea', socketColor: '#b91c1c', localPos: [-0.014, 0.062, -0.102], labelOffset: [0, 0.024, 0] },
      { id: 'U', label: 'Sortie tension (U)', shortLabel: 'U', color: '#2563eb', socketColor: '#111827', localPos: [0.018, 0.062, -0.102], labelOffset: [0, 0.048, 0] },
    ],
  },

  wattmeter: {
    id: 'wattmeter',
    modelCode: '08',
    name: 'Wattmètre MCP MS304',
    shortName: 'Wattmètre',
    category: 'meter',
    specs: '0,5A/1A × 60/120/240/480V • Échelle 0–120 (k = 0,25 à 4 W/div)',
    footprint: { width: 0.17, depth: 0.23 },
    defaultPosition: [-0.12, 0, 0.2],
    terminals: [
      { id: 'I_star', label: 'Wattmètre COM Courant (I*)', shortLabel: 'I*', color: '#dc2626', socketColor: '#111827', localPos: [-0.056, 0.05, -0.104], labelOffset: [-0.01, 0.026, -0.008] },
      { id: 'I', label: 'Wattmètre A Courant (I)', shortLabel: 'I', color: '#1e293b', socketColor: '#111827', localPos: [-0.019, 0.05, -0.104], labelOffset: [0, 0.052, -0.016] },
      { id: 'V_star', label: 'Wattmètre COM Tension (V*)', shortLabel: 'V*', color: '#9333ea', socketColor: '#b91c1c', localPos: [0.019, 0.05, -0.104], labelOffset: [0, 0.026, -0.008] },
      { id: 'V', label: 'Wattmètre V Tension (V)', shortLabel: 'V', color: '#2563eb', socketColor: '#b91c1c', localPos: [0.056, 0.05, -0.104], labelOffset: [0.01, 0.052, -0.016] },
    ],
  },

  oscilloscope: {
    id: 'oscilloscope',
    modelCode: '16',
    name: 'Oscilloscope Labo (Mode X-Y B(H))',
    shortName: 'Oscilloscope',
    category: 'meter',
    specs: 'Double trace CH1(X), CH2(Y), Masse • Cycle Hystérésis',
    footprint: { width: 0.34, depth: 0.28 },
    defaultPosition: [0.0, 0, -0.14],
    terminals: [
      { id: 'X', label: 'CH1 / Voie X', shortLabel: 'X', color: '#eab308', socketColor: '#d97706', localPos: [0.022, 0.036, 0.138] },
      { id: 'Y', label: 'CH2 / Voie Y', shortLabel: 'Y', color: '#2563eb', socketColor: '#2563eb', localPos: [0.072, 0.036, 0.138] },
      { id: 'GND', label: 'Masse (GND)', shortLabel: 'GND', color: '#1e293b', socketColor: '#111827', localPos: [0.122, 0.036, 0.138] },
    ],
  },

  circuit_magnetique: {
    id: 'circuit_magnetique',
    modelCode: '17',
    name: 'Circuit Magnétique TP2 (n₁/n₂=300 + r, R)',
    shortName: 'Circuit Mag. TP2',
    category: 'tp2',
    specs: 'Noyau U-I, n₁=n₂=300 sp, Shunt r=10 Ω, Intégrateur R=10 kΩ',
    footprint: { width: 0.38, depth: 0.24 },
    defaultPosition: [0.38, 0, 0.16],
    terminals: [
      { id: 'P1', label: 'Primaire n₁ (P1)', shortLabel: 'P1', color: '#dc2626', socketColor: '#dc2626', localPos: [-0.135, 0.022, 0.082], labelOffset: [0, 0.024, 0] },
      { id: 'P2', label: 'Primaire n₁ (P2)', shortLabel: 'P2', color: '#1e293b', socketColor: '#111827', localPos: [-0.095, 0.022, 0.082], labelOffset: [0, 0.048, 0] },
      { id: 'S1', label: 'Secondaire n₂ (S1)', shortLabel: 'S1', color: '#2563eb', socketColor: '#2563eb', localPos: [-0.042, 0.022, 0.082], labelOffset: [0, 0.024, 0] },
      { id: 'S2', label: 'Secondaire n₂ (S2)', shortLabel: 'S2', color: '#1e293b', socketColor: '#111827', localPos: [-0.002, 0.022, 0.082], labelOffset: [0, 0.048, 0] },
      { id: 'r_in', label: 'Shunt r=10Ω (Entrée)', shortLabel: 'r_in', color: '#ea580c', socketColor: '#ea580c', localPos: [0.068, 0.062, 0.048], labelOffset: [0, 0.024, 0] },
      { id: 'r_out', label: 'Shunt r=10Ω (Sortie)', shortLabel: 'r_out', color: '#1e293b', socketColor: '#111827', localPos: [0.132, 0.062, 0.048], labelOffset: [0, 0.048, 0] },
      { id: 'R_in', label: 'Intégrateur R=10kΩ (Entrée)', shortLabel: 'R_in', color: '#16a34a', socketColor: '#16a34a', localPos: [0.068, 0.062, -0.048], labelOffset: [0, 0.024, 0] },
      { id: 'R_out', label: 'Intégrateur R=10kΩ (Sortie)', shortLabel: 'R_out', color: '#1e293b', socketColor: '#111827', localPos: [0.132, 0.062, -0.048], labelOffset: [0, 0.048, 0] },
    ],
  },

  // ==================== CHARGES & TRANSFORMATEUR (09–15) ====================
  rheostat: {
    id: 'rheostat',
    modelCode: '09',
    name: 'Rhéostat 100 Ω / 1,8 A (Métallique)',
    shortName: 'Rhéostat R',
    category: 'load',
    specs: 'Résistance bobinée à curseur • 100 Ω • Pôles E (avant) & S (arrière)',
    footprint: { width: 0.16, depth: 0.44 },
    defaultPosition: [0.46, 0, 0.04],
    terminals: [
      { id: 'E', label: 'Rhéostat E (Curseur — Avant)', shortLabel: 'E', color: '#dc2626', socketColor: '#dc2626', localPos: [0.0, 0.112, 0.228], labelOffset: [0, 0.032, 0.015] },
      { id: 'S', label: 'Rhéostat S (Fixe — Arrière)', shortLabel: 'S', color: '#1e293b', socketColor: '#111827', localPos: [0.0, 0.056, -0.228], labelOffset: [0, 0.032, -0.015] },
      { id: 'PE', label: 'Rhéostat PE (Terre)', shortLabel: 'PE', color: '#16a34a', socketColor: '#16a34a', localPos: [0.046, 0.038, 0.228], labelOffset: [0.02, 0.024, 0.01] },
    ],
  },

  rheostat_blanc: {
    id: 'rheostat_blanc',
    modelCode: '10',
    name: 'Rhéostat 100 Ω / 1,8 A (Boîtier Blanc)',
    shortName: 'Rhéostat Blanc',
    category: 'load',
    specs: 'Résistance 100 Ω • 1,8 A • Boîtier blanc perforé',
    footprint: { width: 0.14, depth: 0.36 },
    defaultPosition: [0.22, 0, 0.14],
    terminals: [
      { id: 'E', label: 'Entrée Curseur (E)', shortLabel: 'E', color: '#dc2626', socketColor: '#dc2626', localPos: [0, 0.102, 0.183] },
      { id: 'S', label: 'Sortie Fixe (S)', shortLabel: 'S', color: '#1e293b', socketColor: '#111827', localPos: [0, 0.064, 0.183] },
      { id: 'PE', label: 'Terre (PE)', shortLabel: 'PE', color: '#16a34a', socketColor: '#16a34a', localPos: [0, 0.026, 0.183] },
    ],
  },

  condensateur_8uf: {
    id: 'condensateur_8uf',
    modelCode: '11',
    name: 'Condensateur 8 µF (Boîtier Labo)',
    shortName: 'Condensateur 8µF',
    category: 'load',
    specs: 'Capacité C = 8 µF • 450 V~',
    footprint: { width: 0.16, depth: 0.12 },
    defaultPosition: [0.18, 0, 0.22],
    terminals: [
      { id: 'C1', label: 'Condensateur C1', shortLabel: 'C1', color: '#dc2626', socketColor: '#dc2626', localPos: [-0.056, 0.062, 0.044], labelOffset: [-0.01, 0.028, 0] },
      { id: 'C2', label: 'Condensateur C2', shortLabel: 'C2', color: '#2563eb', socketColor: '#111827', localPos: [0.022, 0.062, 0.036], labelOffset: [0.01, 0.028, 0] },
    ],
  },

  bobine_3600: {
    id: 'bobine_3600',
    modelCode: '12',
    name: 'Bobine Inductance (L, r) — 3000 spires',
    shortName: 'Bobine 3000sp',
    category: 'load',
    specs: 'Inductance TP1 • N = 3000 spires • (L, r)',
    footprint: { width: 0.14, depth: 0.12 },
    defaultPosition: [0.36, 0, -0.14],
    terminals: [
      { id: 'L1', label: 'Bobine 3000sp (L1)', shortLabel: 'L1', color: '#dc2626', socketColor: '#dc2626', localPos: [-0.036, 0.047, 0.05], labelOffset: [-0.01, 0.028, 0] },
      { id: 'L2', label: 'Bobine 3000sp (L2)', shortLabel: 'L2', color: '#1e293b', socketColor: '#111827', localPos: [0.036, 0.047, 0.05], labelOffset: [0.01, 0.028, 0] },
    ],
  },

  bobine_1200: {
    id: 'bobine_1200',
    modelCode: '13',
    name: 'Bobine PHYWE 1200 spires (06515)',
    shortName: 'Bobine 1200sp',
    category: 'load',
    specs: 'Inductance PHYWE • N = 1200 spires • (L, r)',
    footprint: { width: 0.12, depth: 0.12 },
    defaultPosition: [0.54, 0, -0.14],
    terminals: [
      { id: 'L1', label: 'Bobine 1200sp (L1)', shortLabel: 'L1', color: '#dc2626', socketColor: '#dc2626', localPos: [-0.019, 0.048, 0.052] },
      { id: 'L2', label: 'Bobine 1200sp (L2)', shortLabel: 'L2', color: '#1e293b', socketColor: '#111827', localPos: [0.019, 0.048, 0.052] },
    ],
  },

  bobine_noyau_fer: {
    id: 'bobine_noyau_fer',
    modelCode: '14',
    name: 'Bobine à Noyau de Fer (Inductance)',
    shortName: 'Bobine Noyau Fer',
    category: 'load',
    specs: 'Inductance noyau fer feuilleté • Forte self L',
    footprint: { width: 0.15, depth: 0.15 },
    defaultPosition: [0.58, 0, 0.18],
    terminals: [
      { id: 'L1', label: 'Bobine Fer (L1)', shortLabel: 'L1', color: '#dc2626', socketColor: '#dc2626', localPos: [-0.017, 0.13, 0.072] },
      { id: 'L2', label: 'Bobine Fer (L2)', shortLabel: 'L2', color: '#1e293b', socketColor: '#111827', localPos: [0.017, 0.13, 0.072] },
    ],
  },

  transformateur_mono: {
    id: 'transformateur_mono',
    modelCode: '15',
    name: 'Transformateur Monophasé 220V / 24V',
    shortName: 'Transfo 220/24V',
    category: 'load',
    specs: 'TP3 • Primaire 220 V~ (P1, P2) / Secondaire 24 V~ (S1, S2)',
    footprint: { width: 0.2, depth: 0.19 },
    defaultPosition: [0.04, 0, 0.18],
    terminals: [
      { id: 'S1', label: 'Secondaire 24V (S1)', shortLabel: 'S1', color: '#2563eb', socketColor: '#2563eb', localPos: [-0.056, 0.094, 0.094], labelOffset: [-0.01, 0.024, 0] },
      { id: 'S2', label: 'Secondaire 24V (S2)', shortLabel: 'S2', color: '#1e293b', socketColor: '#111827', localPos: [-0.028, 0.094, 0.094], labelOffset: [0, 0.048, 0] },
      { id: 'P1', label: 'Primaire 220V (P1)', shortLabel: 'P1', color: '#dc2626', socketColor: '#dc2626', localPos: [0.012, 0.094, 0.094], labelOffset: [0, 0.024, 0] },
      { id: 'P2', label: 'Primaire 220V (P2)', shortLabel: 'P2', color: '#1e293b', socketColor: '#111827', localPos: [0.04, 0.094, 0.094], labelOffset: [0.01, 0.048, 0] },
    ],
  },
};

export const INSTRUMENT_LIST = Object.values(INSTRUMENT_CATALOG).sort(
  (a, b) => Number(a.modelCode) - Number(b.modelCode)
);

export function getCatalogSpec(instanceId) {
  if (!instanceId) return null;
  const baseType = instanceId.split('#')[0];
  return INSTRUMENT_CATALOG[baseType] || null;
}

export function getTerminalWorldPosition(instanceId, terminalId, instrumentPositions) {
  const spec = getCatalogSpec(instanceId);
  if (!spec) return [0, 0.05, 0];
  const term = spec.terminals.find((t) => t.id === terminalId);
  if (!term) return [0, 0.05, 0];
  const base = instrumentPositions[instanceId] || spec.defaultPosition;
  return [
    base[0] + term.localPos[0],
    base[1] + term.localPos[1],
    base[2] + term.localPos[2],
  ];
}

export function formatTerminalName(fullId) {
  if (!fullId) return '';
  const [instId, termId] = fullId.split(':');
  const spec = getCatalogSpec(instId);
  if (!spec) return fullId;
  const term = spec.terminals.find((t) => t.id === termId);
  const suffix = instId.includes('#') ? ` #${instId.split('#')[1]}` : '';
  return `${spec.shortName}${suffix} (${term ? term.shortLabel : termId})`;
}

const FRONT_PANEL_MODELS = new Set([
  'alim_dc_variable',
  'bobine_1200',
  'bobine_3600',
  'oscilloscope',
  'rheostat_blanc',
  'source_ac_monophase',
  'source_ac_triphase',
  'transformateur_mono',
  'variac',
]);

export function getTerminalExitNormal(instanceId) {
  if (!instanceId) return [0, 1, 0];
  const baseType = instanceId.split('#')[0];
  return FRONT_PANEL_MODELS.has(baseType) ? [0, 0, 1] : [0, 1, 0];
}
