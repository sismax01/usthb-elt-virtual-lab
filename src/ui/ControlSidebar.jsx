import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Cable,
  CheckCircle2,
  Circle,
  Eye,
  ExternalLink,
  EyeOff,
  Gauge,
  Github,
  GraduationCap,
  Power,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { formatTerminalName } from '../montages/instrumentCatalog.js';
import {
  FormulaCosPhi,
  FormulaOhmR,
  FormulaP,
  FormulaQ,
  FormulaS,
} from './MathFormula.jsx';
import SchemaCard2D from './SchemaCard2D.jsx';

export default function ControlSidebar({
  montage,
  variant,
  sourceVoltage,
  onChangeSourceVoltage,
  powerOn,
  onTogglePower,
  rheostatOhms,
  onChangeRheostatOhms,
  wires,
  hoveredWireId,
  onHoverWire,
  onUnplugWire,
  onAutoWire,
  onClearWires,
  onVerifyMontage,
  practiceMode = false,
  onTogglePracticeMode,
  manualCalibre = false,
  onToggleManualCalibre,
  focusedMeterId = null,
  onFocusMeter,
  validation,
  simulation,
}) {
  const [showSchema, setShowSchema] = useState(true);
  const [showMaterial, setShowMaterial] = useState(false);

  const statusStyles = {
    valid: 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200',
    danger: 'bg-red-950/95 border-red-500/70 text-red-200',
    warning: 'bg-amber-950/90 border-amber-500/60 text-amber-200',
    incomplete: 'bg-slate-900 border-slate-700/80 text-slate-300',
  };

  const materialList = montage.getMaterialList ? montage.getMaterialList(variant) : [];
  const wiringSteps = montage.getWiringSteps ? montage.getWiringSteps(variant) : [];
  const hasRheostat = montage
    .getInstruments(variant)
    .some((id) => id.startsWith('rheostat'));

  const meterEntries = Object.entries(simulation.meterReadings || {}).filter(([, m]) => m.type !== 'OSC');

  return (
    <aside className="w-full flex flex-col gap-2.5 p-3 text-slate-100">
      {/* 1. Primary Action Buttons: Auto-Wire / Clear / Vérifier / Mise sous tension */}
      <section className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 space-y-2">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onAutoWire}
            className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Auto-Wire (Solution)
          </button>
          <button
            type="button"
            onClick={onClearWires}
            className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-slate-950 hover:bg-red-950 text-slate-300 hover:text-red-300 border border-slate-800 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Wires
          </button>
        </div>

        <button
          type="button"
          onClick={onVerifyMontage}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-extrabold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-950/50 transition"
        >
          <ShieldCheck className="w-4 h-4" />
          Vérifier mon montage
        </button>

        <button
          type="button"
          onClick={onTogglePower}
          className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition ${
            powerOn
              ? 'bg-red-600 hover:bg-red-500 text-white shadow-md shadow-red-950/50'
              : 'bg-sky-600 hover:bg-sky-500 text-white'
          }`}
        >
          <Power className="w-4 h-4" />
          {powerOn ? 'Couper la tension (OFF)' : 'Mise sous tension (ON)'}
        </button>

        {/* Mode Entraînement toggle: hide live checkmarks while wiring from memory */}
        <button
          type="button"
          onClick={onTogglePracticeMode}
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition ${
            practiceMode
              ? 'bg-amber-950/70 border-amber-500/60 text-amber-200'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
          title="Masque les indices en direct pour t'entraîner comme en examen"
        >
          <span className="flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
            Mode Entraînement
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
              practiceMode ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-400'
            }`}
          >
            {practiceMode ? 'ACTIF' : 'OFF'}
          </span>
        </button>

        {/* Calibre Manuel toggle */}
        <button
          type="button"
          onClick={onToggleManualCalibre}
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition ${
            manualCalibre
              ? 'bg-sky-950/70 border-sky-500/60 text-sky-200'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
          title="Active la sélection manuelle du calibre (démarre sur le plus grand calibre comme en TP)"
        >
          <span className="flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-sky-400" />
            Calibre Manuel
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
              manualCalibre ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-400'
            }`}
          >
            {manualCalibre ? 'ACTIF' : 'AUTO'}
          </span>
        </button>

        {/* Source Voltage Slider */}
        <div className="pt-1">
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-[11px] text-slate-400">
              {montage.category === 'tp1_tri' || montage.category === 'elt_boucherot' ? 'Tension composée U (3~)' : montage.category === 'elt_transfo_dc' ? 'Tension Alim. DC (=)' : 'Tension Variac U (~)'}
            </span>
            <span className="font-mono text-sm font-bold text-amber-300">
              {montage.maxVoltage <= 25 && sourceVoltage % 1 !== 0 ? sourceVoltage.toFixed(1) : sourceVoltage.toFixed(0)} V
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={montage.maxVoltage || 250}
            step={montage.maxVoltage <= 25 ? 0.5 : 1}
            value={sourceVoltage}
            onChange={(e) => onChangeSourceVoltage(Number(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer"
          />
          <div className="flex items-center gap-1 mt-1">
            {(montage.voltagePresets || [0, 25, 50, 100]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onChangeSourceVoltage(v)}
                className={`flex-1 py-0.5 rounded text-[10px] font-mono font-semibold border transition ${
                  sourceVoltage === v
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {v === montage.targetVoltage ? `${v}V ★` : `${v}V`}
              </button>
            ))}
          </div>
        </div>

        {/* Rheostat slider only when a rheostat is on the bench */}
        {hasRheostat && (
          <div className="pt-1.5 border-t border-slate-800/80">
            <div className="flex items-baseline justify-between mb-0.5">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Sliders className="w-3 h-3 text-sky-400" />
                Rhéostat(s) R
              </span>
              <span className="font-mono text-xs font-bold text-sky-300">{rheostatOhms} Ω</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={rheostatOhms}
              onChange={(e) => onChangeRheostatOhms(Number(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>
        )}
      </section>

      {/* 2. Toggleable 2D Schéma de Principe + Material List + Step-by-Step Guide */}
      <section className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-sky-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Schéma & Guide ({montage.code})
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowSchema((s) => !s)}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-[10px] text-sky-300 hover:text-white"
            >
              {showSchema ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              2D
            </button>
            <button
              type="button"
              onClick={() => setShowMaterial((m) => !m)}
              className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-[10px] text-amber-300 hover:text-white"
            >
              Matériel
            </button>
          </div>
        </div>

        {showSchema && <SchemaCard2D montageId={montage.id} variant={variant} />}

        {showMaterial && (
          <ul className="rounded-lg bg-slate-950 border border-slate-800 p-2 space-y-1 text-[11px] text-slate-300">
            {materialList.map((item, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-amber-400">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}

        <ol className="space-y-1 text-[11px]">
          {wiringSteps.map((step, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 rounded bg-slate-950/75 px-2 py-1 border border-slate-800/80 text-slate-200 leading-snug"
            >
              <span className="w-4 h-4 rounded-full bg-sky-600/80 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. Safety Graph + Complex AC Validation Status (hidden in Mode Entraînement) */}
      {practiceMode ? (
        <section className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-2.5 space-y-1.5">
          <div className="flex items-center gap-2 text-amber-300">
            <GraduationCap className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wide">
              Mode Entraînement actif
            </span>
          </div>
          <p className="text-[11px] text-slate-300 leading-snug">
            Les indices en direct sont masqués. Réalise ton câblage puis clique sur{' '}
            <strong className="text-indigo-300">Vérifier mon montage</strong> pour tester le circuit.
          </p>
        </section>
      ) : (
        <section className={`rounded-xl border p-2.5 space-y-2 ${statusStyles[validation.status]}`}>
          <div className="flex items-center gap-2">
            {validation.status === 'danger' && <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />}
            {validation.status === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
            {validation.status === 'valid' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            {validation.status === 'incomplete' && <Circle className="w-4 h-4 text-slate-400 shrink-0" />}
            <span className="text-xs font-bold uppercase tracking-wide">
              {validation.status === 'danger' && 'Défaut Critique !'}
              {validation.status === 'warning' && 'Montage Valide (Attention)'}
              {validation.status === 'valid' && 'Montage Validé !'}
              {validation.status === 'incomplete' && 'Vérification du câblage'}
            </span>
          </div>

          {validation.errors.map((err) => (
            <div key={err.code} className="rounded-lg bg-red-950 border border-red-500/50 p-2 text-[11px]">
              <p className="font-bold text-red-300">{err.title}</p>
              <p className="text-red-200/90 mt-0.5 leading-snug">{err.message}</p>
            </div>
          ))}

          {validation.warnings.map((warn) => (
            <div key={warn.code} className="rounded-lg bg-amber-950 border border-amber-500/40 p-2 text-[11px]">
              <p className="font-bold text-amber-300">{warn.title}</p>
              <p className="text-amber-200/90 mt-0.5 leading-snug">{warn.message}</p>
            </div>
          ))}

          <ul className="space-y-1">
            {validation.checklist.map((item) => (
              <li key={item.id} className="flex items-start gap-2 text-[11px] leading-snug">
                {item.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                )}
                <span className={item.done ? 'text-slate-100' : 'text-slate-400'}>{item.label}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 4. Live Meter Readouts + Formulas */}
      <section className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Gauge className="w-4 h-4 text-sky-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Mesures en Direct
            </h2>
          </div>
          {simulation.breakerTripped && (
            <span className="px-1.5 py-0.5 rounded bg-red-600 text-[10px] font-bold text-white">
              DISJONCTÉ
            </span>
          )}
        </div>

        {/* Clickable per-meter cards: click to zoom & set Calibre */}
        <div className="grid grid-cols-2 gap-1.5">
          {meterEntries.map(([id, m]) => {
            const label = id
              .replace('voltmeter', 'V')
              .replace('ammeter', 'A')
              .replace('wattmeter_ganz', 'W')
              .replace('wattmeter', 'W')
              .replace('#', '');
            const unit = m.type === 'V' ? 'V' : m.type === 'A' ? 'A' : 'W';
            const dec = m.type === 'A' ? 2 : 1;
            const mStatus = simulation.meterStatuses?.[id];
            const cal = mStatus?.calibre;
            const isZoomed = focusedMeterId === id;
            const colorClass =
              simulation.overloads?.[id]
                ? 'text-red-400'
                : m.type === 'V'
                ? 'text-white'
                : m.type === 'A'
                ? 'text-amber-300'
                : m.value < -0.05
                ? 'text-red-300'
                : 'text-emerald-300';
            const borderClass = isZoomed
              ? 'border-sky-400 bg-sky-950/60'
              : mStatus?.status === 'overload'
              ? 'border-red-500/70 bg-red-950/40'
              : mStatus?.status === 'low'
              ? 'border-amber-500/50 bg-slate-950'
              : 'border-slate-800 bg-slate-950 hover:border-slate-600';
            return (
              <button
                key={id}
                type="button"
                onClick={() => onFocusMeter && onFocusMeter(isZoomed ? null : id)}
                title="Cliquer pour zoomer et régler le calibre"
                className={`rounded-lg border px-2 py-1.5 flex flex-col gap-0.5 text-left transition ${borderClass}`}
              >
                <div className="w-full flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                    {label}
                    <ZoomIn className="w-2.5 h-2.5 text-sky-400" />
                  </span>
                  <span className={`font-mono text-xs font-bold ${colorClass}`}>
                    {m.value.toFixed(dec)} {unit}
                  </span>
                </div>
                {cal && (
                  <span className="text-[9px] font-mono text-slate-400">
                    Cal. {cal} {unit}
                    {mStatus?.status === 'overload' && ' · SURCHARGE'}
                    {mStatus?.status === 'low' && ' · <20%'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Key Formulas rendered in native MathML */}
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2 space-y-1">
          {montage.formulaSet === 'tri' ? (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">P = W₁ + W₂</span>
                <span className="font-mono font-bold text-emerald-300">{simulation.P.toFixed(1)} W</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">Q = √3·(W₁ − W₂)</span>
                <span className="font-mono font-bold text-purple-300">{simulation.Q.toFixed(1)} var</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">S = √3·U·I</span>
                <span className="font-mono font-bold text-sky-300">{simulation.S.toFixed(1)} VA</span>
              </div>
            </>
          ) : montage.formulaSet === 'tx_vide' ? (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">m = U₂₀ / U₁ₙ</span>
                <span className="font-mono font-bold text-sky-300">
                  {simulation.U > 1
                    ? ((simulation.meterReadings['voltmeter#2']?.value || 0) / simulation.U).toFixed(4)
                    : '0.1091'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">P₁₀ (Pertes fer)</span>
                <span className="font-mono font-bold text-emerald-300">{simulation.P.toFixed(2)} W</span>
              </div>
            </>
          ) : montage.formulaSet === 'tx_cc' ? (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">P₁cc (Pertes cuivre)</span>
                <span className="font-mono font-bold text-emerald-300">{simulation.P.toFixed(2)} W</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">I₂cc / I₁cc ≈ 1/m</span>
                <span className="font-mono font-bold text-amber-300">
                  {simulation.I > 0.01
                    ? ((simulation.meterReadings['ammeter#2']?.value || 0) / simulation.I).toFixed(2)
                    : '—'}
                </span>
              </div>
            </>
          ) : montage.formulaSet === 'boucherot' ? (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">Q = √3 · W</span>
                <span className="font-mono font-bold text-purple-300">{simulation.Q.toFixed(2)} var</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">S = √3 · U · I</span>
                <span className="font-mono font-bold text-sky-300">{simulation.S.toFixed(2)} VA</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">P = √(S² − Q²)</span>
                <span className="font-mono font-bold text-emerald-300">{simulation.P.toFixed(2)} W</span>
              </div>
            </>
          ) : montage.formulaSet === 'tx_dc' ? (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">
                  {variant === 'R2' ? 'R₂ = V₂ / I₂ (Secondaire)' : 'R₁ = V₁ / I₁ (Primaire)'}
                </span>
                <span className="font-mono font-bold text-emerald-300">
                  {simulation.I > 0.01 ? `${(simulation.U / simulation.I).toFixed(2)} Ω` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">P_J = V · I</span>
                <span className="font-mono font-bold text-amber-300">
                  {(simulation.U * simulation.I).toFixed(2)} W
                </span>
              </div>
            </>
          ) : montage.formulaSet === 'tp4_bh' ? (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">Voie X : Vr (image de H)</span>
                <span className="font-mono font-bold text-amber-300">
                  {(simulation.oscilloscopeData?.vx || 0).toFixed(2)} V
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">Voie Y : Vc (image de B)</span>
                <span className="font-mono font-bold text-sky-300">
                  {(simulation.oscilloscopeData?.vy || 0).toFixed(2)} V
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">H_max = (n₁ / r·l)·Vr</span>
                <span className="font-mono font-bold text-emerald-300">
                  {(simulation.oscilloscopeData?.Hmax || 0).toFixed(0)} A/m
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">B_max = (RC / n₂·S)·Vc</span>
                <span className="font-mono font-bold text-purple-300">
                  {(simulation.oscilloscopeData?.Bmax || 0).toFixed(2)} T
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <FormulaS />
                <span className="font-mono text-xs font-semibold text-sky-300">{simulation.S.toFixed(1)} VA</span>
              </div>
              <div className="flex items-center justify-between">
                <FormulaP />
                <span className="font-mono text-xs font-semibold text-emerald-300">{simulation.P.toFixed(1)} W</span>
              </div>
              <div className="flex items-center justify-between">
                <FormulaCosPhi />
                <span className="font-mono text-xs font-semibold text-amber-300">
                  {simulation.energized && simulation.S > 0.01 ? simulation.cosPhi.toFixed(2) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <FormulaQ />
                <span className="font-mono text-xs font-semibold text-purple-300">{simulation.Q.toFixed(1)} var</span>
              </div>
              <div className="pt-1 border-t border-slate-800/80 text-center">
                <FormulaOhmR />
              </div>
            </>
          )}
        </div>
      </section>

      {/* 5. Connected Wires List (1-click unplug + 3D highlight) */}
      <section className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 space-y-1.5">
        <div className="flex items-center gap-1.5">
          <Cable className="w-4 h-4 text-amber-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Câbles Branchés ({wires.length})
          </h2>
        </div>

        {wires.length === 0 ? (
          <p className="text-[11px] text-slate-500 italic">
            Aucun câble branché. Cliquez sur une borne ou utilisez Auto-Wire.
          </p>
        ) : (
          <ul className="space-y-1 max-h-32 overflow-y-auto pr-0.5">
            {wires.map((w) => (
              <li
                key={w.id}
                onMouseEnter={() => onHoverWire && onHoverWire(w.id)}
                onMouseLeave={() => onHoverWire && onHoverWire(null)}
                className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg border text-[11px] ${
                  hoveredWireId === w.id
                    ? 'bg-slate-800 border-amber-400/70 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                    style={{ backgroundColor: w.color }}
                  />
                  <span className="truncate font-medium">
                    {formatTerminalName(w.from)} ⟷ {formatTerminalName(w.to)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onUnplugWire && onUnplugWire(w.id)}
                  className="p-0.5 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400 shrink-0"
                  title="Débrancher"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 6. Creator Footer (GitHub link) */}
      <footer className="pt-1 pb-2">
        <a
          href="https://github.com/sismax01"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-amber-400/60 text-[11px] text-slate-300 hover:text-white transition"
        >
          <span className="flex items-center gap-2 font-semibold">
            <Github className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Créé par <strong className="text-amber-300">SISMAX</strong> · @sismax01
            </span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </a>
      </footer>
    </aside>
  );
}
