import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Gauge,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { METER_CALIBRES } from '../engine/circuitSolver.js';

function formatMeterTitle(meterId) {
  if (!meterId) return '';
  const [base, num] = meterId.split('#');
  const suffix = num ? ` ${num}` : '';
  if (base === 'voltmeter') return `Voltmètre V${suffix}`;
  if (base === 'ammeter') return `Ampèremètre A${suffix}`;
  if (base === 'wattmeter' || base === 'wattmeter_ganz') return `Wattmètre W${suffix}`;
  return meterId;
}

function getUnit(base) {
  if (base === 'voltmeter') return 'V';
  if (base === 'ammeter') return 'A';
  return 'W';
}

/**
 * Compact floating HUD shown when zoomed into a specific Voltmeter, Ammeter, or Wattmeter.
 * Displays live reading, 100-division scale graduation (X = C * n / 100), and interactive Calibre selector.
 */
export default function MeterZoomHUD({
  meterId,
  meterStatus,
  manualCalibre,
  onSelectCalibre,
  onEnableManualCalibre,
  onExitZoom,
}) {
  if (!meterId) return null;

  const base = meterId.split('#')[0];
  const calibres = METER_CALIBRES[base] || [];
  const unit = getUnit(base);
  const currentCal = meterStatus?.calibre ?? calibres[calibres.length - 1] ?? 100;
  const val = meterStatus?.value ?? 0;
  const divisions = Math.max(-10, Math.min(108, meterStatus?.divisions ?? 0));
  const status = meterStatus?.status || 'idle';
  const dec = base === 'ammeter' ? 2 : 1;

  return (
    <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-center z-20">
      <div className="pointer-events-auto w-full max-w-md rounded-2xl bg-slate-950/95 border border-sky-500/60 shadow-2xl p-3 text-slate-100 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-sky-400 shrink-0" />
            <div>
              <h3 className="text-xs font-extrabold text-white tracking-wide">
                {formatMeterTitle(meterId)}
              </h3>
              <p className="text-[10px] text-slate-400">
                Lecture : <strong className="font-mono text-amber-300">{val.toFixed(dec)} {unit}</strong>
                {' · '}
                Graduation : <strong className="font-mono text-sky-300">{divisions.toFixed(1)} / 100 div</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitZoom}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-semibold border border-slate-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retour paillasse
          </button>
        </div>

        {/* Calibre Range Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="flex items-center gap-1 font-semibold uppercase tracking-wider">
              <Sliders className="w-3 h-3 text-amber-400" />
              Sélecteur de Calibre (C)
            </span>
            <span className="font-mono text-slate-300">
              X = C · n / 100
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {calibres.map((cal) => {
              const active = Number(currentCal) === Number(cal);
              return (
                <button
                  key={cal}
                  type="button"
                  onClick={() => {
                    if (!manualCalibre && onEnableManualCalibre) onEnableManualCalibre();
                    onSelectCalibre(meterId, cal);
                  }}
                  className={`py-1.5 px-2 rounded-lg font-mono text-xs font-bold border transition ${
                    active
                      ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  {cal} {unit}
                </button>
              );
            })}
          </div>
        </div>

        {/* Real-time Calibre Accuracy Feedback */}
        {status === 'overload' && (
          <div className="flex items-center gap-2 rounded-lg bg-red-950 border border-red-500/70 px-2.5 py-1.5 text-[11px] text-red-200 font-semibold">
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
            <span>SURCHARGE — l&apos;aiguille bute ! Augmentez le calibre.</span>
          </div>
        )}
        {status === 'low' && (
          <div className="flex items-center gap-2 rounded-lg bg-amber-950/90 border border-amber-500/60 px-2.5 py-1.5 text-[11px] text-amber-200 font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Calibre trop grand (&lt; 20 %) — descendez d&apos;un cran pour plus de précision.</span>
          </div>
        )}
        {status === 'optimal' && (
          <div className="flex items-center gap-2 rounded-lg bg-emerald-950/90 border border-emerald-500/50 px-2.5 py-1.5 text-[11px] text-emerald-200 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Calibre optimal (20 % – 100 % de l&apos;échelle).</span>
          </div>
        )}
        {status === 'idle' && (
          <div className="flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-300 font-medium">
            <span>Hors tension / 0 V — mettez sous tension pour lire la déviation.</span>
          </div>
        )}
      </div>
    </div>
  );
}
