import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Eye,
  Power,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { formatTerminalName } from '../montages/instrumentCatalog.js';

const CONFETTI_PIECES = [
  { left: '12%', delay: '0s', color: '#10b981' },
  { left: '22%', delay: '0.1s', color: '#facc15' },
  { left: '34%', delay: '0.05s', color: '#38bdf8' },
  { left: '46%', delay: '0.18s', color: '#34d399' },
  { left: '58%', delay: '0.08s', color: '#fbbf24' },
  { left: '70%', delay: '0.15s', color: '#22c55e' },
  { left: '82%', delay: '0.04s', color: '#38bdf8' },
  { left: '90%', delay: '0.12s', color: '#facc15' },
];

/**
 * Pure-CSS Screen-Edge Celebration & Fault Feedback Overlay.
 * - Valid: Emerald green glowing screen edges + confetti burst + quick "Mise sous tension" CTA.
 * - Warning: Amber edge glow + exact 1-line fix.
 * - Danger: Red pulsing edge glow + exact culprit wire(s) with 1-click "Retirer ce câble" buttons!
 * - Incomplete: Sky/amber edge glow + plain-French list of what is still missing.
 */
export default function VerificationOverlay({
  variant = null,
  sourceVoltage = 0,
  result,
  montage,
  wires,
  powerOn,
  onUnplugWire,
  onLocateWire,
  onShowStep,
  practiceMode = false,
  hasSelectedTerminal = false,
  onTurnPowerOn,
  onDismiss,
}) {
  if (!result) return null;

  const { status, errors = [], warnings = [], checklist = [], guidedSteps = [], culpritWireIds = [] } = result;
  const missingGuided = guidedSteps.filter((g) => !g.done);
  const displayTargetU = sourceVoltage > 0 ? sourceVoltage : montage.category === 'elt_transfo_dc' ? (variant === 'R2' ? 0.05 : 0.25) : montage.targetVoltage;

  const edgeShadow =
    status === 'valid'
      ? 'inset 0 0 85px 14px rgba(16, 185, 129, 0.62)'
      : status === 'danger'
      ? 'inset 0 0 95px 16px rgba(239, 68, 68, 0.68)'
      : status === 'warning'
      ? 'inset 0 0 80px 12px rgba(245, 158, 11, 0.58)'
      : 'inset 0 0 70px 10px rgba(56, 189, 248, 0.45)';

  const culpritWires = wires.filter((w) => culpritWireIds.includes(w.id));
  const missingItems = checklist.filter((c) => !c.done);

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {/* Screen-edge glowing vignette */}
      <div
        className="absolute inset-0 animate-edge-glow"
        style={{ boxShadow: edgeShadow }}
      />

      {/* Lightweight CSS confetti burst on valid celebration */}
      {status === 'valid' && (
        <div className="absolute top-0 left-0 right-0 h-32 overflow-hidden">
          {CONFETTI_PIECES.map((c, idx) => (
            <span
              key={idx}
              className="animate-confetti absolute top-2 w-2.5 h-2.5 rounded-sm"
              style={{
                left: c.left,
                backgroundColor: c.color,
                animationDelay: c.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Top-center floating feedback card */}
      <div className={`absolute top-3 left-1/2 -translate-x-1/2 w-[94%] max-w-lg ${hasSelectedTerminal ? "max-h-[calc(100%-120px)]" : "max-h-[calc(100%-92px)]"} overflow-y-auto pointer-events-auto`}>
        {status === 'valid' && (
          <div className="rounded-2xl bg-emerald-950/95 border-2 border-emerald-400 p-3.5 shadow-2xl text-emerald-50">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-extrabold text-emerald-200">
                    Bravo ! Montage électriquement valide !
                  </h3>
                  <p className="text-xs text-emerald-100/90 mt-0.5">
                    {powerOn
                      ? `Le circuit est sous tension : observe les aiguilles et les mesures dans le panneau (cible : ${displayTargetU} V).`
                      : `Ton câblage est correct ! Tu peux maintenant mettre sous tension (cible : ${displayTargetU} V).`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismiss}
                className="p-1 rounded-lg hover:bg-emerald-900 text-emerald-300"
                title="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {!powerOn && (
              <div className="mt-2.5 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onTurnPowerOn();
                    onDismiss();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition"
                >
                  <Power className="w-3.5 h-3.5" />
                  Mise sous tension ({displayTargetU} V)
                </button>
              </div>
            )}
          </div>
        )}

        {status === 'warning' && (
          <div className="rounded-2xl bg-amber-950/95 border-2 border-amber-400 p-3.5 shadow-2xl text-amber-50">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-amber-200">
                    Montage presque parfait ({warnings.length} point{warnings.length > 1 ? 's' : ''} à corriger)
                  </h3>
                  {warnings.map((w) => (
                    <p key={w.code} className="text-xs text-amber-100/95 leading-snug">
                      <strong className="text-amber-300">{w.title} :</strong> {w.message}
                    </p>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={onDismiss}
                className="p-1 rounded-lg hover:bg-amber-900 text-amber-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {status === 'danger' && (
          <div className="rounded-2xl bg-red-950/95 border-2 border-red-500 p-3.5 shadow-2xl text-red-50 space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-red-200">
                    Attention — Défaut critique détecté !
                  </h3>
                  {errors.map((err) => (
                    <p key={err.code} className="text-xs text-red-100/95 leading-snug">
                      <strong className="text-red-300">{err.title}</strong> — {err.message}
                    </p>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={onDismiss}
                className="p-1 rounded-lg hover:bg-red-900 text-red-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!practiceMode && culpritWires.length > 0 && (
              <div className="rounded-xl bg-red-900/60 border border-red-500/50 p-2 space-y-1.5">
                <div className="text-[11px] font-bold text-red-200">
                  Câble(s) en cause (en rouge sur la paillasse) — clique pour retirer :
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {culpritWires.map((w) => (
                    <div key={w.id} className="flex flex-wrap items-center gap-1.5">
                      {onLocateWire && (
                        <button
                          type="button"
                          onClick={() => {
                            onLocateWire(w);
                            onDismiss();
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-red-400/60 text-red-100 text-[11px] font-semibold transition"
                        >
                          <Crosshair className="w-3 h-3 text-red-300" />
                          Localiser
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onUnplugWire(w.id)}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold transition"
                      >
                        <Trash2 className="w-3 h-3" />
                        Retirer : {formatTerminalName(w.from)} ⟷ {formatTerminalName(w.to)}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {status === 'incomplete' && (
          <div className="rounded-2xl bg-slate-950/95 border-2 border-sky-400 p-3.5 shadow-2xl text-slate-100 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-sky-200">
                    Câblage incomplet — voici ce qu&apos;il manque :
                  </h3>
                  {!practiceMode && missingGuided.length > 0 && onShowStep ? (
                    <ul className="mt-1.5 space-y-1.5 text-xs text-slate-200">
                      {missingGuided.slice(0, 5).map((step) => (
                        <li
                          key={step.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/80 border border-slate-700/70 px-2 py-1.5"
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: step.color }}
                            />
                            <span className="leading-snug">{step.label}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onShowStep(step);
                              onDismiss();
                            }}
                            className="flex items-center gap-1 px-2 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold shrink-0 transition"
                          >
                            <Eye className="w-3 h-3" />
                            Voir
                          </button>
                        </li>
                      ))}
                      {missingGuided.length > 5 && (
                        <li className="text-[11px] text-slate-400 pl-1">
                          + {missingGuided.length - 5} autre(s) étape(s) restante(s)
                        </li>
                      )}
                    </ul>
                  ) : (
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-200">
                      {missingItems.map((item) => (
                        <li key={item.id} className="flex items-start gap-1.5">
                          <span className="text-amber-400 font-bold">•</span>
                          <span>{item.label}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {warnings.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {warnings.map((w) => (
                        <div key={w.code} className="rounded bg-amber-950/80 border border-amber-500/40 px-2 py-1 text-[11px] text-amber-200">
                          <strong>{w.title} :</strong> {w.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onDismiss}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
