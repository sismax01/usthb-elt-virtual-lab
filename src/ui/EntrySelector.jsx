import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, Boxes, FlaskConical, X, Zap } from 'lucide-react';
import { MONTAGES_BY_ID, TP_GROUPS } from '../montages/montagesRegistry.js';

/**
 * Clean 2-Step Entry Flow:
 *  Step 1: Choose TP (TP 1 Monophasé & Triphasé | TP 3 Transformateur Monophasé | Sandbox)
 *  Step 2: Choose Montage (+ optional R/L/C variant) -> auto-loads exact bench!
 */
export default function EntrySelector({
  currentMontageId,
  currentVariant,
  onSelectMontage,
  onOpenSandbox,
  onClose,
  canClose = false,
}) {
  const initialTp = MONTAGES_BY_ID[currentMontageId]?.tpId || 'tp1';
  const [selectedTp, setSelectedTp] = useState(initialTp);
  const [variantChoices, setVariantChoices] = useState({
    tp1_mono_simple: currentMontageId === 'tp1_mono_simple' ? currentVariant || 'R' : 'R',
    tp1_mono_serie: currentMontageId === 'tp1_mono_serie' ? currentVariant || 'RL' : 'RL',
    tp1_mono_parallele: currentMontageId === 'tp1_mono_parallele' ? currentVariant || 'RL' : 'RL',
    elt_transfo_dc: currentMontageId === 'elt_transfo_dc' ? currentVariant || 'R1' : 'R1',
  });

  const activeGroup = TP_GROUPS.find((g) => g.id === selectedTp) || TP_GROUPS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                USTHB L2 Automatique — TP Montage Trainer (3D)
              </h2>
              <p className="text-xs text-slate-400">
                Étape 1 : Choisissez le TP • Étape 2 : Choisissez le montage à câbler
              </p>
            </div>
          </div>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              title="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Step 1: TP Selector Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-4 bg-slate-900/80 border-b border-slate-800">
          {TP_GROUPS.map((group) => {
            const active = selectedTp === group.id;
            const isElt = Boolean(group.isEltOnly);
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setSelectedTp(group.id)}
                className={`text-left p-3 rounded-xl border transition ${
                  isElt
                    ? active
                      ? 'bg-red-950/85 border-red-400 text-red-50 shadow-md'
                      : 'bg-red-950/35 border-red-800/80 text-red-200 hover:border-red-500'
                    : active
                    ? 'bg-sky-600/20 border-sky-400 text-white shadow-md'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {isElt ? (
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  ) : (
                    <FlaskConical className={`w-4 h-4 shrink-0 ${active ? 'text-sky-400' : 'text-slate-500'}`} />
                  )}
                  <span className={`text-xs font-bold uppercase tracking-wider ${isElt ? 'text-red-300' : ''}`}>
                    {group.code}
                  </span>
                </div>
                <div className="text-xs font-semibold mt-1">{group.title.replace(/^TP \d — /, '')}</div>
                <div className={`text-[10px] mt-0.5 line-clamp-2 ${isElt ? 'text-red-200/80' : 'text-slate-400'}`}>
                  {group.subtitle}
                </div>
              </button>
            );
          })}

          {/* Optional Sandbox free-build card */}
          <button
            type="button"
            onClick={onOpenSandbox}
            className="text-left p-3 rounded-xl border bg-slate-950 border-slate-800 hover:border-amber-400/70 text-slate-200 transition"
          >
            <div className="flex items-center gap-2">
              <Boxes className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Mode Libre
              </span>
            </div>
            <div className="text-xs font-semibold mt-1">Sandbox / 17 Modèles</div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Posez, déplacez et câblez librement les 17 appareils USTHB
            </div>
          </button>
        </div>

        {/* Step 2: Montage List */}
        <div className="p-4 space-y-2.5 max-h-[55vh] overflow-y-auto">
          {activeGroup.isEltOnly && (
            <div className="flex items-center gap-2 rounded-xl bg-red-950/80 border border-red-500/70 px-3 py-2 text-xs text-red-100">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>
                <strong className="text-red-300">Spécialité Électrotechnique uniquement :</strong> ces 3 montages ne sont pas au programme de <strong className="text-white">L2 Automatique</strong>.
              </span>
            </div>
          )}

          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
            Étape 2 — Montages disponibles ({activeGroup.montageIds.length})
          </div>

          {activeGroup.montageIds.map((mId) => {
            const m = MONTAGES_BY_ID[mId];
            const chosenVar = variantChoices[mId] || m.defaultVariant;
            return (
              <div
                key={m.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-sky-500/60 transition"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold ${
                        m.eltOnly
                          ? 'bg-red-500/20 border-red-400/50 text-red-300'
                          : 'bg-sky-500/20 border-sky-400/30 text-sky-300'
                      }`}
                    >
                      #{m.number} • {m.code}
                    </span>
                    <h3 className="text-sm font-bold text-white">{m.title}</h3>
                  </div>
                  <p className="text-xs text-slate-400">{m.subtitle}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {m.variants && m.variants.length > 0 && (
                    <select
                      value={chosenVar}
                      onChange={(e) =>
                        setVariantChoices((prev) => ({ ...prev, [mId]: e.target.value }))
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-amber-300 focus:outline-none focus:border-amber-400"
                    >
                      {m.variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectMontage(m.id, chosenVar)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition shadow-sm"
                  >
                    Ouvrir
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
