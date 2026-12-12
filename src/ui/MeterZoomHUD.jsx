import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Gauge,
  Power,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import {
  METER_CALIBRES,
  WATTMETER_SWITCHES,
  formatAmmeterCalibre,
} from '../engine/circuitSolver.js';

function formatMeterTitle(meterId) {
  if (!meterId) return '';
  const [base, num] = meterId.split('#');
  const suffix = num ? ` ${num}` : '';
  if (base === 'voltmeter') return `Voltmètre GANZ PDV (V${suffix})`;
  if (base === 'ammeter') return `Ampèremètre MCP MS301 (A${suffix})`;
  if (base === 'wattmeter_ganz') return `Wattmètre GANZ HEWa 70173 (W${suffix})`;
  if (base === 'wattmeter') return `Wattmètre MCP MS304 (W${suffix})`;
  return meterId;
}

function getUnit(base) {
  if (base === 'voltmeter') return 'V';
  if (base === 'ammeter') return 'A';
  return 'W';
}

function formatK(k) {
  if (k == null) return '';
  if (Number.isInteger(k)) return String(k);
  return Number(k.toFixed(4)).toString();
}

/**
 * Top-left docked HUD shown when zoomed into a specific Voltmeter, Ammeter, or Wattmeter.
 * Keeps the 3D dial and selector knob 100% unobstructed while displaying real USTHB hardware
 * calibres, true dial divisions (N), live exam formula, coil-overload & jack-mismatch alerts.
 */
export default function MeterZoomHUD({
  meterId,
  meterStatus,
  powerOn = false,
  sourceVoltage = 0,
  onTogglePower,
  manualCalibre,
  onSelectCalibre,
  onEnableManualCalibre,
  hasSelectedTerminal = false,
  onExitZoom,
}) {
  if (!meterId) return null;

  const base = meterId.split('#')[0];
  const isWatt = base === 'wattmeter' || base === 'wattmeter_ganz';
  const unit = getUnit(base);

  const N = meterStatus?.N ?? 100;
  const maxScale = meterStatus?.maxScale ?? 100;
  const scaleLabel = meterStatus?.scaleLabel ?? `0–${N}`;
  const val = meterStatus?.value ?? 0;
  const rawDiv = meterStatus?.divisions ?? 0;
  const divisions = Math.max(-N * 0.1, Math.min(N * 1.08, rawDiv));
  const status = meterStatus?.status || 'idle';
  const overloadReason = meterStatus?.overloadReason || null;
  const jackMismatch = meterStatus?.jackMismatch || null;

  const isSmallCurrent = base === 'ammeter' && maxScale < 1;
  const readingText = isSmallCurrent
    ? `${(val * 1000).toFixed(1)} mA (${val.toFixed(3)} A)`
    : `${val.toFixed(base === 'ammeter' ? 3 : 2)} ${unit}`;

  const handlePick = (nextCal) => {
    if (!manualCalibre && onEnableManualCalibre) onEnableManualCalibre();
    onSelectCalibre(meterId, nextCal);
  };

  // Wattmeter switch options
  const wattSw = isWatt ? WATTMETER_SWITCHES[base] : null;
  const curCI = meterStatus?.cI ?? (base === 'wattmeter' ? 1 : 2.5);
  const curCU = meterStatus?.cU ?? (base === 'wattmeter' ? 60 : 150);
  const kVal = meterStatus?.k ?? maxScale / N;

  const isClampedHigh = rawDiv > N * 1.001;
  const isClampedLow = rawDiv < -0.05;

  // Live exam formula string (honest when needle hits mechanical stop)
  let formulaHeader = '';
  let formulaLive = '';
  if (isWatt) {
    formulaHeader = `P = k·n (k = C_U·C_I / ${N})`;
    if (isClampedHigh) {
      formulaLive = `k = (${curCU}×${curCI})/${N} = ${formatK(kVal)} W/div · Aiguille en butée (> ${N} div)`;
    } else if (isClampedLow) {
      formulaLive = `k = ${formatK(kVal)} W/div · Déviation négative (< 0 div — polarité inversée)`;
    } else {
      formulaLive = `k = (${curCU}×${curCI})/${N} = ${formatK(kVal)} W/div · P = ${formatK(kVal)} × ${rawDiv.toFixed(1)} = ${val.toFixed(2)} W`;
    }
  } else if (base === 'ammeter') {
    const cLabel = meterStatus?.displayLabel || formatAmmeterCalibre(maxScale);
    formulaHeader = `I = C·n / ${N} (Éch. ${scaleLabel})`;
    if (isClampedHigh) {
      formulaLive = `Aiguille en butée (> ${N} div) — augmentez le calibre au-dessus de ${cLabel}`;
    } else {
      formulaLive = isSmallCurrent
        ? `I = (${cLabel} × ${rawDiv.toFixed(1)}) / ${N} = ${(val * 1000).toFixed(1)} mA`
        : `I = (${cLabel} × ${rawDiv.toFixed(1)}) / ${N} = ${val.toFixed(3)} A`;
    }
  } else {
    formulaHeader = `U = C·n / ${N} (Éch. ${scaleLabel})`;
    if (isClampedHigh) {
      formulaLive = `Aiguille en butée (> ${N} div) — augmentez le calibre au-dessus de ${maxScale} V`;
    } else {
      formulaLive = `U = (${maxScale} V × ${rawDiv.toFixed(1)}) / ${N} = ${val.toFixed(2)} V`;
    }
  }

  return (
    <div className={`pointer-events-none absolute top-2 left-2 sm:top-3 sm:left-3 z-20 w-[264px] sm:w-[290px] max-w-[calc(100%-16px)] ${hasSelectedTerminal ? "max-h-[calc(100%-120px)]" : "max-h-[calc(100%-92px)]"} flex flex-col`}>
      <div className="pointer-events-auto w-full overflow-y-auto overscroll-contain rounded-2xl bg-slate-950/95 border border-sky-500/60 shadow-2xl p-2 sm:p-2.5 text-slate-100 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-1.5 min-w-0">
            <Gauge className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <h3 className="text-[11.5px] font-extrabold text-white tracking-wide leading-tight">
                {formatMeterTitle(meterId)}
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                Lecture : <strong className="font-mono text-amber-300">{readingText}</strong>
                <br />
                Graduation :{' '}
                <strong className="font-mono text-sky-300">
                  {divisions.toFixed(1)} / {N} div
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitZoom}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-[10.5px] font-semibold border border-slate-700 transition shrink-0"
            title="Retour paillasse"
          >
            <ArrowLeft className="w-3 h-3" />
            Retour
          </button>
        </div>

        {/* Live Exam Formula Strip */}
        <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-2 py-1.5 space-y-0.5">
          <div className="flex items-center justify-between gap-1 text-[9.5px]">
            <span className="font-semibold text-sky-300 shrink-0">Formule TP</span>
            <span className="font-mono text-slate-300 text-right">{formulaHeader}</span>
          </div>
          <p className="font-mono text-[10px] text-emerald-300 whitespace-normal leading-snug break-words">
            {formulaLive}
          </p>
        </div>

        {/* Calibre Range Selector */}
        {isWatt && wattSw ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[9.5px] text-slate-400">
              <span className="flex items-center gap-1 font-semibold uppercase tracking-wider">
                <Sliders className="w-3 h-3 text-amber-400" />
                Calibres (C_I × C_U)
              </span>
              <span className="font-mono text-amber-300">
                {maxScale} W (k={formatK(kVal)})
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {/* Current switch C_I */}
              <div className="space-y-1">
                <div className="text-[9.5px] font-semibold text-slate-400">Courant (C_I)</div>
                <div className="grid grid-cols-2 gap-1">
                  {wattSw.cI.map((ci) => {
                    const active = Number(curCI) === Number(ci);
                    return (
                      <button
                        key={ci}
                        type="button"
                        onClick={() => handlePick({ cI: ci, cU: curCU })}
                        className={`py-1 px-1 rounded-lg font-mono text-[11px] font-bold border transition ${
                          active
                            ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                            : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                        }`}
                      >
                        {ci}A
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Voltage switch C_U */}
              <div className="space-y-1">
                <div className="text-[9.5px] font-semibold text-slate-400">Tension (C_U)</div>
                <div
                  className={`grid gap-1 ${
                    wattSw.cU.length === 4 ? 'grid-cols-2' : 'grid-cols-3'
                  }`}
                >
                  {wattSw.cU.map((cu) => {
                    const active = Number(curCU) === Number(cu);
                    return (
                      <button
                        key={cu}
                        type="button"
                        onClick={() => handlePick({ cI: curCI, cU: cu })}
                        className={`py-1 px-1 rounded-lg font-mono text-[11px] font-bold border transition ${
                          active
                            ? 'bg-sky-400 text-slate-950 border-sky-200 shadow'
                            : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                        }`}
                      >
                        {cu}V
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[9.5px] text-slate-400">
              <span className="flex items-center gap-1 font-semibold uppercase tracking-wider">
                <Sliders className="w-3 h-3 text-amber-400" />
                Calibre (C)
              </span>
              <span className="font-mono text-slate-300">
                Éch. {scaleLabel} (N={N})
              </span>
            </div>

            <div
              className={`grid gap-1 ${
                base === 'ammeter' ? 'grid-cols-4' : 'grid-cols-3'
              }`}
            >
              {(METER_CALIBRES[base] || []).map((cal) => {
                const active = Number(meterStatus?.calibre) === Number(cal);
                const btnLabel =
                  base === 'ammeter' ? formatAmmeterCalibre(cal) : `${cal} V`;
                return (
                  <button
                    key={cal}
                    type="button"
                    onClick={() => handlePick(cal)}
                    className={`py-1 px-1 rounded-lg font-mono text-[11px] font-bold border transition ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    {btnLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Ammeter 10A vs A Jack Warning */}
        {jackMismatch === 'need_10A' && (
          <div className="flex items-start gap-2 rounded-lg bg-red-950 border border-red-400/80 px-2 py-1.5 text-[10.5px] text-red-100 font-semibold leading-snug">
            <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
            <span>
              Borne incorrecte : le calibre 10 A exige la borne 10A (actuellement sur A).
            </span>
          </div>
        )}
        {jackMismatch === 'use_A' && (
          <div className="flex items-start gap-2 rounded-lg bg-amber-950/95 border border-amber-400/75 px-2 py-1.5 text-[10.5px] text-amber-100 font-semibold leading-snug">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Calibre ≤ 3 A : privilégiez la borne A plutôt que 10A pour la précision.
            </span>
          </div>
        )}

        {/* Real-time Calibre Accuracy Feedback */}
        {status === 'overload' && (
          <div className="flex items-start gap-2 rounded-lg bg-red-950 border border-red-400/90 px-2.5 py-2 text-[10.5px] text-red-100 font-bold leading-snug shadow-lg shadow-red-950/60">
            <span className="relative flex h-2.5 w-2.5 shrink-0 mt-1">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
            </span>
            <span>
              {overloadReason === 'parallel_short'
                ? "COURT-CIRCUIT — Ampèremètre branché en parallèle ! Branchez-le toujours en SÉRIE."
                : isWatt && overloadReason === 'both'
                ? `SURCHARGE BOBINES (I = ${(meterStatus?.measuredI ?? 0).toFixed(2)} A > ${curCI} A et U = ${(meterStatus?.measuredV ?? 0).toFixed(1)} V > ${curCU} V) — augmentez C_I et C_U !`
                : isWatt && overloadReason === 'current'
                ? `SURCHARGE BOBINE COURANT (I = ${(meterStatus?.measuredI ?? 0).toFixed(2)} A > C_I = ${curCI} A) — augmentez C_I !`
                : isWatt && overloadReason === 'voltage'
                ? `SURCHARGE BOBINE TENSION (U = ${(meterStatus?.measuredV ?? 0).toFixed(1)} V > C_U = ${curCU} V) — augmentez C_U !`
                : "SURCHARGE — Calibre trop petit, l'aiguille bute ! Augmentez le calibre."}
            </span>
          </div>
        )}
        {status === 'low' && (
          <div className="flex items-start gap-2 rounded-lg bg-amber-950/95 border border-amber-400/85 px-2.5 py-1.5 text-[10.5px] text-amber-100 font-semibold leading-snug">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Calibre trop grand ({(meterStatus?.percent ?? 0).toFixed(0)} % &lt; 20 %) — descendez d&apos;un cran pour plus de précision.
            </span>
          </div>
        )}
        {status === 'optimal' && (
          <div className="flex items-start gap-2 rounded-lg bg-emerald-950/95 border border-emerald-400/75 px-2.5 py-1.5 text-[10.5px] text-emerald-100 font-semibold leading-snug">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Calibre optimal ({(meterStatus?.percent ?? 0).toFixed(0)} % de l&apos;échelle — zone 20 % – 100 %).
            </span>
          </div>
        )}
        {status === 'zero_active' && (
          <div className="flex items-start gap-2 rounded-lg bg-slate-900 border border-sky-600/70 px-2.5 py-1.5 text-[10.5px] text-sky-200 font-medium leading-snug">
            <span>Sous tension — déviation nulle (0,0 W : puissance active/réactive nulle sur ce circuit).</span>
          </div>
        )}
        {status === 'idle' && (
          <div className="rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-[10.5px] text-slate-200 font-medium leading-snug space-y-1.5">
            {!powerOn ? (
              <>
                <p>Hors tension — mettez sous tension pour lire la déviation.</p>
                {onTogglePower && (
                  <button
                    type="button"
                    onClick={onTogglePower}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold transition shadow"
                  >
                    <Power className="w-3.5 h-3.5" />
                    Mettre sous tension (ON)
                  </button>
                )}
              </>
            ) : sourceVoltage > 0 ? (
              <p>Circuit non câblé ou ouvert — vérifiez le câblage de cet appareil.</p>
            ) : (
              <p>Sous tension (0 V) — augmentez la tension du générateur.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
