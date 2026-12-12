import React from 'react';
import {
  Cable,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Move,
  RotateCcw,
  ShieldCheck,
  Tag,
  Trash2,
  Unplug,
  X,
} from 'lucide-react';
import { formatTerminalName } from '../montages/instrumentCatalog.js';

export const WIRE_COLORS = [
  { id: 'red', hex: '#ef4444', label: 'Rouge' },
  { id: 'blue', hex: '#3b82f6', label: 'Bleu' },
  { id: 'orange', hex: '#f97316', label: 'Orange' },
  { id: 'purple', hex: '#a855f7', label: 'Violet' },
  { id: 'emerald', hex: '#10b981', label: 'Vert' },
  { id: 'cyan', hex: '#06b6d4', label: 'Cyan' },
  { id: 'yellow', hex: '#eab308', label: 'Jaune' },
  { id: 'pink', hex: '#ec4899', label: 'Rose' },
];

/**
 * Floating bottom pill tool dock centered under the 3D bench.
 * Includes mobile-friendly Gauche / Centre / Droite camera pan pills and quick Vérifier pill.
 */
export default function BottomToolDock({
  interactionMode,
  onChangeInteractionMode,
  activeWireColor,
  onChangeWireColor,
  cameraFocus,
  onChangeCameraFocus,
  showLabels,
  onToggleLabels,
  onClearWires,
  onResetPositions,
  onVerifyMontage,
  wireCount,
  selectedTerminal,
  onCancelSelection,
  showNavPad = false,
  onToggleNavPad,
}) {
  return (
    <div className="pointer-events-none absolute bottom-3 left-0 right-0 flex flex-col items-center gap-1.5 px-2 z-20">
      {/* Contextual wiring status pill */}
      {selectedTerminal && (
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-[11px] sm:text-xs font-semibold shadow-lg max-w-[94vw]">
          <Cable className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            Départ : <strong className="font-mono">{formatTerminalName(selectedTerminal)}</strong> →
            Borne cible
          </span>
          <button
            type="button"
            onClick={onCancelSelection}
            className="p-0.5 rounded-full hover:bg-amber-600/40 shrink-0"
            title="Annuler (Échap)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Floating Tool Dock */}
      <div className="pointer-events-auto flex flex-nowrap min-[900px]:flex-wrap items-center min-[900px]:justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-2xl min-[900px]:rounded-full bg-slate-950/95 border border-slate-700/90 shadow-2xl text-slate-100 max-w-full overflow-x-auto">
        {/* Wire / Move / Unplug mode switcher */}
        <div className="flex items-center rounded-full bg-slate-900 p-0.5 border border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => onChangeInteractionMode('wire')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition ${
              interactionMode === 'wire'
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Cable className="w-3.5 h-3.5" />
            Câbler
          </button>
          <button
            type="button"
            onClick={() => onChangeInteractionMode('move')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition ${
              interactionMode === 'move'
                ? 'bg-sky-500 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Move className="w-3.5 h-3.5" />
            Déplacer
          </button>
          <button
            type="button"
            onClick={() => onChangeInteractionMode('unplug')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition ${
              interactionMode === 'unplug'
                ? 'bg-red-500 text-white font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Unplug className="w-3.5 h-3.5" />
            Débrancher
          </button>
        </div>

        {/* Compact Vérifier pill for Trainer mode (especially handy on mobile) */}
        {onVerifyMontage && (
          <button
            type="button"
            onClick={onVerifyMontage}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow transition shrink-0"
            title="Vérifier mon montage"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Vérifier
          </button>
        )}

        {/* Mobile / Quick Bench Pan: Gauche | Centre | Droite */}
        <div
          className="flex items-center rounded-full bg-slate-900 p-0.5 border border-slate-800 shrink-0"
          title="Déplacer la vue sur la paillasse (pratique sur téléphone)"
        >
          <button
            type="button"
            onClick={() => onChangeCameraFocus('left')}
            className={`flex items-center px-2 py-1 rounded-full text-[11px] font-semibold transition ${
              cameraFocus === 'left'
                ? 'bg-sky-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
            title="Voir le côté gauche"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            G
          </button>
          <button
            type="button"
            onClick={() => onChangeCameraFocus('center')}
            className={`px-2 py-1 rounded-full text-[11px] font-semibold transition ${
              cameraFocus === 'center'
                ? 'bg-sky-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
            title="Centrer la vue"
          >
            Centre
          </button>
          <button
            type="button"
            onClick={() => onChangeCameraFocus('right')}
            className={`flex items-center px-2 py-1 rounded-full text-[11px] font-semibold transition ${
              cameraFocus === 'right'
                ? 'bg-sky-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
            title="Voir le côté droit"
          >
            D
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Compact single color-cycle dot on mobile (<640px) */}
        <button
          type="button"
          onClick={() => {
            const idx = WIRE_COLORS.findIndex((c) => c.hex === activeWireColor);
            onChangeWireColor(WIRE_COLORS[(idx + 1) % WIRE_COLORS.length].hex);
          }}
          className="sm:hidden flex items-center justify-center p-1.5 rounded-full bg-slate-900 border border-slate-800 shrink-0"
          title="Changer la couleur du câble"
          aria-label="Changer la couleur du câble"
        >
          <span
            className="w-3.5 h-3.5 rounded-full ring-2 ring-white/80"
            style={{ backgroundColor: activeWireColor }}
          />
        </button>

        {/* 8 Distinct High-Contrast Wire Color Dots (desktop) */}
        <div className="hidden sm:flex items-center gap-1 px-1 shrink-0" title="Couleur du prochain câble (rotation auto)">
          {WIRE_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              title={c.label}
              onClick={() => onChangeWireColor(c.hex)}
              className={`w-3.5 h-3.5 rounded-full transition-transform ${
                activeWireColor === c.hex
                  ? 'scale-125 ring-2 ring-white ring-offset-1 ring-offset-slate-950'
                  : 'opacity-75 hover:opacity-100'
              }`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>

        {/* 4-Way Camera Nav Pad Toggle */}
        {onToggleNavPad && (
          <button
            type="button"
            onClick={onToggleNavPad}
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border transition shrink-0 ${
              showNavPad
                ? 'bg-sky-600/25 text-sky-300 border-sky-400/60'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
            }`}
            title="Afficher / masquer le pavé de déplacement caméra"
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Pavé</span>
          </button>
        )}

        {/* Labels Toggle */}
        <button
          type="button"
          onClick={onToggleLabels}
          className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border transition shrink-0 ${
            showLabels
              ? 'bg-slate-800 text-amber-300 border-amber-400/50'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          Bornes
        </button>

        {/* Clear Wires */}
        <button
          type="button"
          onClick={onClearWires}
          disabled={wireCount === 0}
          className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-slate-900 hover:bg-red-950 text-slate-300 hover:text-red-300 border border-slate-800 disabled:opacity-40 transition shrink-0"
          title="Effacer tous les câbles"
        >
          <Trash2 className="w-3.5 h-3.5" />
          ({wireCount})
        </button>

        {/* Reset Instrument Positions */}
        <button
          type="button"
          onClick={onResetPositions}
          className="p-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition shrink-0"
          title="Réinitialiser la position des appareils"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
