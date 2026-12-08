import React from 'react';

/**
 * Clean toggleable 2D Schéma de Principe SVG reference card for all 7 USTHB exam montages.
 * Shows all 4 Wattmeter poles explicitly (I*, I, V* et COM_V, V) with the I* <-> V* jumper!
 */
export default function SchemaCard2D({ montageId, variant }) {
  const isMono =
    montageId === 'tp1_mono_simple' ||
    montageId === 'tp1_mono_serie' ||
    montageId === 'tp1_mono_parallele';
  const isTri = montageId === 'tp1_tri_etoile' || montageId === 'tp1_tri_triangle';
  const isTx = montageId === 'tp3_transfo_vide' || montageId === 'tp3_transfo_cc';
  const isBoucherot = montageId === 'elt_boucherot';
  const isTxDc = montageId === 'elt_transfo_dc';
  const isTp4 = montageId === 'elt_tp4_hysteresis';

  return (
    <div className="rounded-lg bg-white p-2 border border-slate-700 shadow-inner">
      {isMono && (
        <svg viewBox="0 0 290 134" className="w-full h-auto text-slate-900">
          {/* Source AC (~1 / ~2) */}
          <circle cx="30" cy="68" r="15" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2" />
          <text x="30" y="73" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#1d4ed8">~</text>
          <text x="18" y="45" fontSize="8" fontWeight="bold" fill="#dc2626">~1</text>
          <text x="18" y="102" fontSize="8" fontWeight="bold" fill="#2563eb">~2</text>

          {/* Top line */}
          <line x1="30" y1="53" x2="30" y2="26" stroke="#dc2626" strokeWidth="2" />
          <line x1="30" y1="26" x2="94" y2="26" stroke="#dc2626" strokeWidth="2" />
          {/* Ammeter A */}
          <circle cx="106" cy="26" r="12" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
          <text x="106" y="30" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#92400e">A</text>
          <line x1="118" y1="26" x2="146" y2="26" stroke="#dc2626" strokeWidth="2" />

          {/* Wattmeter W — explicit 4-pole box: I*, I, V*(COM), V */}
          <rect x="146" y="12" width="52" height="44" rx="4" fill="#fef9c3" stroke="#ca8a04" strokeWidth="2" />
          <text x="172" y="37" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#854d0e">W</text>
          {/* Pole dots */}
          <circle cx="146" cy="26" r="2.8" fill="#dc2626" />
          <text x="150" y="22" fontSize="7.5" fontWeight="bold" fill="#dc2626">I*</text>
          <circle cx="198" cy="26" r="2.8" fill="#1e293b" />
          <text x="190" y="22" fontSize="7.5" fontWeight="bold" fill="#1e293b">I</text>
          <circle cx="158" cy="56" r="2.8" fill="#9333ea" />
          <text x="150" y="51" fontSize="7.5" fontWeight="bold" fill="#7e22ce">V*</text>
          <circle cx="186" cy="56" r="2.8" fill="#2563eb" />
          <text x="184" y="51" fontSize="7.5" fontWeight="bold" fill="#2563eb">V</text>
          {/* Explicit I* <-> V* purple jumper */}
          <polyline points="146,26 138,26 138,66 158,66 158,56" fill="none" stroke="#9333ea" strokeWidth="1.8" />
          {/* V to ~2 line */}
          <line x1="186" y1="56" x2="186" y2="112" stroke="#2563eb" strokeWidth="1.8" strokeDasharray="3 2" />

          <line x1="198" y1="26" x2="246" y2="26" stroke="#dc2626" strokeWidth="2" />

          {/* Voltmeter V in parallel */}
          <line x1="68" y1="26" x2="68" y2="55" stroke="#ea580c" strokeWidth="1.8" />
          <circle cx="68" cy="68" r="12" fill="#ffedd5" stroke="#ea580c" strokeWidth="2" />
          <text x="68" y="72" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#c2410c">V</text>
          <line x1="68" y1="80" x2="68" y2="112" stroke="#2563eb" strokeWidth="1.8" />

          {/* Load Z box */}
          <line x1="246" y1="26" x2="246" y2="44" stroke="#dc2626" strokeWidth="2" />
          <rect x="226" y="44" width="40" height="44" rx="4" fill="#ecfdf5" stroke="#047857" strokeWidth="2" />
          <text x="246" y="64" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#065f46">
            {variant || 'Z'}
          </text>
          <text x="246" y="78" textAnchor="middle" fontSize="8" fill="#047857">
            {montageId === 'tp1_mono_serie'
              ? 'Série'
              : montageId === 'tp1_mono_parallele'
              ? 'Parallèle'
              : 'Simple'}
          </text>
          <line x1="246" y1="88" x2="246" y2="112" stroke="#2563eb" strokeWidth="2" />

          {/* Bottom ~2 line */}
          <line x1="30" y1="83" x2="30" y2="112" stroke="#2563eb" strokeWidth="2" />
          <line x1="30" y1="112" x2="246" y2="112" stroke="#2563eb" strokeWidth="2" />
        </svg>
      )}

      {isTri && (
        <svg viewBox="0 0 290 136" className="w-full h-auto">
          <text x="10" y="28" fontSize="10" fontWeight="bold" fill="#dc2626">L1</text>
          <text x="10" y="70" fontSize="10" fontWeight="bold" fill="#ea580c">L2</text>
          <text x="10" y="112" fontSize="10" fontWeight="bold" fill="#1e293b">L3</text>

          <line x1="28" y1="24" x2="212" y2="24" stroke="#dc2626" strokeWidth="2" />
          <line x1="28" y1="66" x2="212" y2="66" stroke="#ea580c" strokeWidth="2" />
          <line x1="28" y1="108" x2="212" y2="108" stroke="#1e293b" strokeWidth="2" />

          {/* Voltmeter across L1-L2 */}
          <line x1="50" y1="24" x2="50" y2="66" stroke="#ea580c" strokeWidth="1.5" />
          <circle cx="50" cy="45" r="9" fill="#ffedd5" stroke="#ea580c" strokeWidth="1.8" />
          <text x="50" y="49" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#c2410c">V</text>

          {/* Ammeter on L1 */}
          <circle cx="82" cy="24" r="10" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" />
          <text x="82" y="28" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#92400e">A</text>

          {/* W1 4-pole box on L1 -> L3 */}
          <rect x="110" y="12" width="34" height="28" rx="3" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.8" />
          <text x="127" y="29" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#854d0e">W1</text>
          <polyline points="110,24 104,24 104,45 118,45 118,40" fill="none" stroke="#9333ea" strokeWidth="1.4" />
          <line x1="136" y1="40" x2="136" y2="108" stroke="#9333ea" strokeWidth="1.4" strokeDasharray="3 2" />

          {/* W2 4-pole box on L2 -> L3 */}
          <rect x="156" y="54" width="34" height="28" rx="3" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.8" />
          <text x="173" y="71" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#854d0e">W2</text>
          <polyline points="156,66 150,66 150,87 164,87 164,82" fill="none" stroke="#9333ea" strokeWidth="1.4" />
          <line x1="182" y1="82" x2="182" y2="108" stroke="#9333ea" strokeWidth="1.4" strokeDasharray="3 2" />

          {/* Load block: Star Y or Delta */}
          <rect x="212" y="16" width="66" height="100" rx="6" fill="#ecfdf5" stroke="#047857" strokeWidth="2" />
          <text x="245" y="60" textAnchor="middle" fontSize="16" fontWeight="bold" fill="#065f46">
            {montageId === 'tp1_tri_etoile' ? 'Y' : 'Δ'}
          </text>
          <text x="245" y="78" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#047857">
            3× R (33Ω)
          </text>
          <text x="245" y="92" textAnchor="middle" fontSize="8" fill="#047857">
            {montageId === 'tp1_tri_etoile' ? 'Étoile' : 'Triangle'}
          </text>
        </svg>
      )}

      {isTx && (
        <svg viewBox="0 0 290 134" className="w-full h-auto">
          <circle cx="24" cy="68" r="13" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2" />
          <text x="24" y="73" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#1d4ed8">~</text>
          <text x="24" y="96" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#1e293b">
            {montageId === 'tp3_transfo_vide' ? '220V' : '≤10V'}
          </text>

          <line x1="24" y1="55" x2="24" y2="26" stroke="#dc2626" strokeWidth="2" />
          <line x1="24" y1="26" x2="162" y2="26" stroke="#dc2626" strokeWidth="2" />
          <line x1="24" y1="81" x2="24" y2="112" stroke="#2563eb" strokeWidth="2" />
          <line x1="24" y1="112" x2="162" y2="112" stroke="#2563eb" strokeWidth="2" />

          {/* V1 */}
          <line x1="50" y1="26" x2="50" y2="112" stroke="#ea580c" strokeWidth="1.5" />
          <circle cx="50" cy="68" r="10" fill="#ffedd5" stroke="#ea580c" strokeWidth="1.8" />
          <text x="50" y="72" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#c2410c">V1</text>

          {/* A1 */}
          <circle cx="80" cy="26" r="10" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" />
          <text x="80" y="30" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#92400e">A1</text>

          {/* W1 4-pole box */}
          <rect x="108" y="13" width="38" height="32" rx="3" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.8" />
          <text x="127" y="32" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#854d0e">W1</text>
          <text x="111" y="22" fontSize="6.5" fontWeight="bold" fill="#dc2626">I*</text>
          <text x="139" y="22" fontSize="6.5" fontWeight="bold" fill="#1e293b">I</text>
          <text x="111" y="42" fontSize="6.5" fontWeight="bold" fill="#7e22ce">V*</text>
          <text x="137" y="42" fontSize="6.5" fontWeight="bold" fill="#2563eb">V</text>
          <polyline points="108,26 101,26 101,52 118,52 118,45" fill="none" stroke="#9333ea" strokeWidth="1.5" />
          <line x1="136" y1="45" x2="136" y2="112" stroke="#2563eb" strokeWidth="1.5" strokeDasharray="3 2" />

          {/* Transformer Core */}
          <rect x="162" y="22" width="44" height="92" rx="4" fill="#f1f5f9" stroke="#334155" strokeWidth="2" />
          <line x1="181" y1="32" x2="181" y2="104" stroke="#334155" strokeWidth="2" />
          <line x1="187" y1="32" x2="187" y2="104" stroke="#334155" strokeWidth="2" />
          <text x="171" y="70" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#dc2626">P</text>
          <text x="197" y="70" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#2563eb">S</text>

          {/* Secondary loop (V2 or A2 10A) */}
          <line x1="206" y1="26" x2="254" y2="26" stroke="#2563eb" strokeWidth="2" />
          <line x1="206" y1="112" x2="254" y2="112" stroke="#1e293b" strokeWidth="2" />
          <line x1="254" y1="26" x2="254" y2="112" stroke="#1e293b" strokeWidth="2" />
          <circle
            cx="254"
            cy="68"
            r="14"
            fill={montageId === 'tp3_transfo_vide' ? '#ffedd5' : '#fef3c7'}
            stroke={montageId === 'tp3_transfo_vide' ? '#ea580c' : '#b45309'}
            strokeWidth="2"
          />
          <text
            x="254"
            y="72"
            textAnchor="middle"
            fontSize="10"
            fontWeight="bold"
            fill={montageId === 'tp3_transfo_vide' ? '#c2410c' : '#92400e'}
          >
            {montageId === 'tp3_transfo_vide' ? 'V2' : 'A2'}
          </text>
          <text x="254" y="125" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#334155">
            {montageId === 'tp3_transfo_vide' ? 'À vide (24V)' : 'Borne 10A'}
          </text>
        </svg>
      )}
      {isBoucherot && (
        <svg viewBox="0 0 290 134" className="w-full h-auto">
          <rect x="8" y="18" width="44" height="96" rx="4" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2" />
          <text x="30" y="64" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#1d4ed8">3~</text>
          <text x="30" y="76" textAnchor="middle" fontSize="7" fill="#1d4ed8">20 V</text>
          <line x1="52" y1="30" x2="215" y2="30" stroke="#dc2626" strokeWidth="2" />
          <line x1="52" y1="68" x2="215" y2="68" stroke="#ea580c" strokeWidth="2" />
          <line x1="52" y1="104" x2="215" y2="104" stroke="#1e293b" strokeWidth="2" />
          <circle cx="72" cy="49" r="9" fill="#ffedd5" stroke="#ea580c" strokeWidth="1.5" />
          <text x="72" y="52" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#c2410c">V</text>
          <line x1="72" y1="30" x2="72" y2="40" stroke="#ea580c" strokeWidth="1.5" />
          <line x1="72" y1="58" x2="72" y2="68" stroke="#ea580c" strokeWidth="1.5" />
          <circle cx="102" cy="30" r="10" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
          <text x="102" y="33" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#92400e">A</text>
          <rect x="128" y="18" width="38" height="24" rx="3" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.8" />
          <text x="147" y="33" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#854d0e">W</text>
          <line x1="136" y1="42" x2="136" y2="68" stroke="#9333ea" strokeWidth="1.6" strokeDasharray="3 2" />
          <line x1="158" y1="42" x2="158" y2="104" stroke="#2563eb" strokeWidth="1.6" strokeDasharray="3 2" />
          <rect x="215" y="22" width="36" height="16" rx="2" fill="#f0fdf4" stroke="#15803d" strokeWidth="1.6" />
          <rect x="215" y="60" width="36" height="16" rx="2" fill="#f0fdf4" stroke="#15803d" strokeWidth="1.6" />
          <rect x="215" y="96" width="36" height="16" rx="2" fill="#f0fdf4" stroke="#15803d" strokeWidth="1.6" />
          <text x="233" y="33" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#166534">R1 33Ω</text>
          <text x="233" y="71" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#166534">R2 33Ω</text>
          <text x="233" y="107" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#166534">R3 33Ω</text>
          <line x1="251" y1="30" x2="268" y2="30" stroke="#2563eb" strokeWidth="2" />
          <line x1="251" y1="68" x2="268" y2="68" stroke="#2563eb" strokeWidth="2" />
          <line x1="251" y1="104" x2="268" y2="104" stroke="#2563eb" strokeWidth="2" />
          <line x1="268" y1="30" x2="268" y2="104" stroke="#2563eb" strokeWidth="2" />
          <text x="276" y="71" fontSize="8" fontWeight="bold" fill="#2563eb">Y</text>
        </svg>
      )}

      {isTxDc && (
        <svg viewBox="0 0 290 134" className="w-full h-auto">
          <rect x="14" y="42" width="38" height="48" rx="4" fill="#fef2f2" stroke="#dc2626" strokeWidth="2" />
          <text x="33" y="64" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#b91c1c">DC</text>
          <text x="33" y="77" textAnchor="middle" fontSize="7" fill="#b91c1c">+ / -</text>
          <line x1="52" y1="52" x2="52" y2="28" stroke="#dc2626" strokeWidth="2" />
          <line x1="52" y1="28" x2="205" y2="28" stroke="#dc2626" strokeWidth="2" />
          <line x1="52" y1="80" x2="52" y2="108" stroke="#2563eb" strokeWidth="2" />
          <line x1="52" y1="108" x2="205" y2="108" stroke="#2563eb" strokeWidth="2" />
          <circle cx="102" cy="28" r="12" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
          <text x="102" y="32" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#92400e">A</text>
          <line x1="158" y1="28" x2="158" y2="108" stroke="#ea580c" strokeWidth="1.8" />
          <circle cx="158" cy="68" r="13" fill="#ffedd5" stroke="#ea580c" strokeWidth="2" />
          <text x="158" y="72" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#c2410c">V</text>
          <rect x="205" y="24" width="60" height="88" rx="4" fill="#f1f5f9" stroke="#334155" strokeWidth="2" />
          <text x="235" y="64" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#0f172a">
            {variant === 'R2' ? 'Secondaire' : 'Primaire'}
          </text>
          <text x="235" y="78" textAnchor="middle" fontSize="8" fill="#475569">
            {variant === 'R2' ? 'S1 – S2 (R2)' : 'P1 – P2 (R1)'}
          </text>
          <text x="158" y="124" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#0f766e">
            Montage AVAL : R = V / I
          </text>
        </svg>
      )}

      {isTp4 && (
        <svg viewBox="0 0 290 134" className="w-full h-auto">
          <circle cx="24" cy="64" r="13" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2" />
          <text x="24" y="68" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1d4ed8">~</text>
          <text x="24" y="88" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#1d4ed8">50V~</text>
          <line x1="24" y1="51" x2="24" y2="26" stroke="#dc2626" strokeWidth="2" />
          <line x1="24" y1="26" x2="78" y2="26" stroke="#dc2626" strokeWidth="2" />
          <line x1="24" y1="77" x2="24" y2="104" stroke="#2563eb" strokeWidth="2" />
          <line x1="24" y1="104" x2="78" y2="104" stroke="#2563eb" strokeWidth="2" />
          <rect x="38" y="96" width="26" height="14" rx="2" fill="#ffedd5" stroke="#ea580c" strokeWidth="1.5" />
          <text x="51" y="106" textAnchor="middle" fontSize="7.5" fontWeight="bold" fill="#c2410c">r 10Ω</text>
          <rect x="78" y="20" width="46" height="90" rx="4" fill="#f1f5f9" stroke="#334155" strokeWidth="2" />
          <line x1="98" y1="30" x2="98" y2="100" stroke="#334155" strokeWidth="2" />
          <line x1="104" y1="30" x2="104" y2="100" stroke="#334155" strokeWidth="2" />
          <text x="88" y="68" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#dc2626">n1</text>
          <text x="114" y="68" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#2563eb">n2</text>
          <line x1="124" y1="26" x2="176" y2="26" stroke="#16a34a" strokeWidth="2" />
          <rect x="142" y="19" width="28" height="14" rx="2" fill="#f0fdf4" stroke="#15803d" strokeWidth="1.5" />
          <text x="156" y="29" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#166534">R 10k</text>
          <line x1="176" y1="26" x2="176" y2="104" stroke="#7c3aed" strokeWidth="2" />
          <rect x="166" y="54" width="20" height="22" rx="2" fill="#faf5ff" stroke="#7c3aed" strokeWidth="1.5" />
          <text x="176" y="66" textAnchor="middle" fontSize="7.5" fontWeight="bold" fill="#6b21a8">C</text>
          <text x="176" y="74" textAnchor="middle" fontSize="6" fontWeight="bold" fill="#6b21a8">8µF</text>
          <line x1="124" y1="104" x2="176" y2="104" stroke="#1e293b" strokeWidth="2" />
          {/* Dashed oscilloscope probes: X (Vr), Y (Vc), shared GND */}
          <polyline points="64,104 64,122 216,122 216,110" fill="none" stroke="#ca8a04" strokeWidth="1.4" strokeDasharray="3 2" />
          <line x1="176" y1="36" x2="208" y2="36" stroke="#ec4899" strokeWidth="1.4" strokeDasharray="3 2" />
          <polyline points="38,104 38,128 244,128 244,110" fill="none" stroke="#0f172a" strokeWidth="1.3" strokeDasharray="2 2" />
          <line x1="176" y1="104" x2="176" y2="128" stroke="#0f172a" strokeWidth="1.3" strokeDasharray="2 2" />
          <rect x="208" y="22" width="72" height="88" rx="5" fill="#0f172a" stroke="#334155" strokeWidth="2" />
          <rect x="216" y="30" width="56" height="44" rx="3" fill="#064e3b" stroke="#10b981" strokeWidth="1.5" />
          <path d="M 224 66 Q 244 62 252 46 Q 260 36 264 36 Q 246 42 238 56 Q 230 66 224 66 Z" fill="none" stroke="#4ade80" strokeWidth="1.8" />
          <text x="244" y="90" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#fde047">X=Vr  Y=Vc</text>
          <text x="244" y="102" textAnchor="middle" fontSize="7" fill="#94a3b8">Cycle B(H)</text>
        </svg>
      )}
    </div>
  );
}
