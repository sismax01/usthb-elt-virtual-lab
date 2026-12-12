import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, Boxes, FlaskConical, X } from 'lucide-react';
import { MONTAGES_BY_ID, TP_GROUPS } from '../montages/montagesRegistry.js';

/**
 * Clean 2-Step Entry Flow (Mobile-First):
 *  Step 1: Choose TP (TP 1 Monophasé & Triphasé | TP 3 Transformateur Monophasé | Spé. ELT | Sandbox)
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-2 sm:p-4"
      onClick={(e) => {
        if (canClose && e.target === e.currentTarget && onClose) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-3xl max-h-[94dvh] sm:max-h-[90dvh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden text-slate-100">
        {/* Compact Header with transparent golden logo */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 py-2.5 sm:px-5 sm:py-3.5 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="USTHB Labo 3D"
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white leading-tight truncate">
                USTHB L2 — TP ELT 3D
              </h2>
              <p className="hidden sm:block text-xs text-slate-400">
                Étape 1 : Choisissez le TP • Étape 2 : Choisissez le montage à câbler
              </p>
              <p className="sm:hidden text-[11px] text-slate-400 truncate">
                Choisissez le TP puis le montage
              </p>
            </div>
          </div>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center min-w-[36px] min-h-[36px] rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 shrink-0 transition"
              title="Fermer"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable body (Step 1 + Step 2) so landscape phones never clip */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {/* Step 1: Compact 2x2 TP Grid on Mobile, 4-col on Desktop */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5 p-2.5 sm:p-4 bg-slate-900/90 border-b border-slate-800">
            {TP_GROUPS.map((group) => {
              const active = selectedTp === group.id;
              const isElt = Boolean(group.isEltOnly);
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setSelectedTp(group.id)}
                  className={`text-left p-2.5 sm:p-3 rounded-xl border transition min-h-[56px] ${
                    isElt
                      ? active
                        ? 'bg-red-950/85 border-red-400 text-red-50 shadow-md ring-1 ring-red-400/40'
                        : 'bg-red-950/35 border-red-800/80 text-red-200 hover:border-red-500'
                      : active
                      ? 'bg-sky-600/20 border-sky-400 text-white shadow-md ring-1 ring-sky-400/40'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {isElt ? (
                      <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-400 shrink-0" />
                    ) : (
                      <FlaskConical
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                          active ? 'text-sky-400' : 'text-slate-500'
                        }`}
                      />
                    )}
                    <span
                      className={`text-[11px] sm:text-xs font-bold uppercase tracking-wider truncate ${
                        isElt ? 'text-red-300' : ''
                      }`}
                    >
                      {group.code}
                    </span>
                  </div>
                  <div className="text-[11px] sm:text-xs font-semibold mt-1 leading-snug line-clamp-2 sm:line-clamp-none">
                    {group.title.replace(/^TP \d — /, '')}
                  </div>
                  <div
                    className={`hidden sm:block text-[10px] mt-0.5 line-clamp-2 ${
                      isElt ? 'text-red-200/80' : 'text-slate-400'
                    }`}
                  >
                    {group.subtitle}
                  </div>
                </button>
              );
            })}

            {/* Optional Sandbox free-build card */}
            <button
              type="button"
              onClick={onOpenSandbox}
              className="text-left p-2.5 sm:p-3 rounded-xl border bg-slate-950 border-slate-800 hover:border-amber-400/70 text-slate-200 transition min-h-[56px]"
            >
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Boxes className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-300 truncate">
                  Mode Libre
                </span>
              </div>
              <div className="text-[11px] sm:text-xs font-semibold mt-1 leading-snug">
                Sandbox (17 modèles)
              </div>
              <div className="hidden sm:block text-[10px] text-slate-400 mt-0.5">
                Posez, déplacez et câblez librement les 17 appareils USTHB
              </div>
            </button>
          </div>

          {/* Step 2: Montage List */}
          <div className="p-2.5 sm:p-4 space-y-2 sm:space-y-2.5">
            {activeGroup.isEltOnly && (
              <div className="flex items-start gap-2 rounded-xl bg-red-950/80 border border-red-500/70 px-3 py-2 text-[11px] sm:text-xs text-red-100">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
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
              const isCurrent = canClose && currentMontageId === m.id;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 p-3 sm:p-3.5 rounded-xl bg-slate-950 border transition ${
                    isCurrent
                      ? 'border-sky-500/80 ring-1 ring-sky-500/30'
                      : 'border-slate-800 hover:border-sky-500/60'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold shrink-0 ${
                          m.eltOnly
                            ? 'bg-red-500/20 border-red-400/50 text-red-300'
                            : 'bg-sky-500/20 border-sky-400/30 text-sky-300'
                        }`}
                      >
                        #{m.number} • {m.code}
                      </span>
                      {isCurrent && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-300 shrink-0">
                          Actuel
                        </span>
                      )}
                      <h3 className="text-[13px] sm:text-sm font-bold text-white leading-snug">
                        {m.title}
                      </h3>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-400 leading-snug line-clamp-2 sm:line-clamp-none">
                      {m.subtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 pt-0.5 sm:pt-0">
                    {m.variants && m.variants.length > 0 && (
                      <select
                        value={chosenVar}
                        onChange={(e) =>
                          setVariantChoices((prev) => ({ ...prev, [mId]: e.target.value }))
                        }
                        className="flex-1 sm:flex-initial min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-amber-300 focus:outline-none focus:border-amber-400"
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
                      className={`flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-0 px-4 sm:px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 active:bg-sky-400 text-white text-xs font-bold transition shadow-sm ${
                        m.variants && m.variants.length > 0 ? 'shrink-0' : 'w-full sm:w-auto'
                      }`}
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
    </div>
  );
}
