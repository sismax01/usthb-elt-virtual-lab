/**
 * TP1 Monophasé — Charge Simple (Circuit R = 100 Ω)
 * Matches "01_TP1_Monophase_Charge_Simple_R_L_C.jpg" from USTHB L2 Automatique.
 */
export const TP1_MONOPHASE_R = {
  id: 'tp1_monophase_r',
  code: 'TP1-R',
  title: 'TP1 Monophasé — Charge Résistive (Circuit R)',
  subtitle: 'Mesure de U, I et P en alternatif monophasé (U = 50 V~, R = 100 Ω)',
  targetVoltage: 50,
  defaultResistance: 100,
  instruments: ['variac', 'voltmeter', 'ammeter', 'wattmeter', 'rheostat'],
  formulas: [
    'S = U · I',
    'cos φ = P / S',
    'Q = √(S² − P²)',
  ],
  wiringSteps: [
    'Relier Variac (Ph) → Ampèremètre (A) [câble Rouge]',
    'Relier Ampèremètre (COM) → Wattmètre (I*) [câble Rouge]',
    'Relier Wattmètre (I) → Rhéostat (E) [câble Rouge]',
    'Relier Rhéostat (S) → Variac (N) [câble Bleu]',
    'Relier Voltmètre (V) → Variac (Ph) et Voltmètre (COM) → Variac (N) [câbles Orange/Bleu]',
    'Pont tension Wattmètre : relier Wattmètre (V*) → Wattmètre (I*) et Wattmètre (V) → Variac (N) [câbles Violet/Bleu]',
  ],
  /**
   * Canonical TP1 wiring matching the USTHB reference diagram.
   * Used by the "Câblage Auto (Démo)" button so students can immediately inspect & test.
   */
  canonicalWires: [
    { id: 'w-ph-a', from: 'variac:Ph', to: 'ammeter:A', color: '#dc2626' },
    { id: 'w-acom-wi1', from: 'ammeter:COM', to: 'wattmeter:I_star', color: '#dc2626' },
    { id: 'w-wi2-re', from: 'wattmeter:I', to: 'rheostat:E', color: '#dc2626' },
    { id: 'w-rs-n', from: 'rheostat:S', to: 'variac:N', color: '#2563eb' },
    { id: 'w-vm-v', from: 'voltmeter:V', to: 'variac:Ph', color: '#ea580c' },
    { id: 'w-vm-com', from: 'voltmeter:COM', to: 'variac:N', color: '#2563eb' },
    { id: 'w-wv-jumper', from: 'wattmeter:V_star', to: 'wattmeter:I_star', color: '#9333ea' },
    { id: 'w-wv-n', from: 'wattmeter:V', to: 'variac:N', color: '#2563eb' },
  ],
};

export const MONTAGES_REGISTRY = [TP1_MONOPHASE_R];
