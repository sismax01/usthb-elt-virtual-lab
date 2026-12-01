import React from 'react';
import { Cable, Move, Unplug, X } from 'lucide-react';
import { formatTerminalName } from '../montages/instrumentCatalog.js';

export default function WiringHintToast({
  interactionMode,
  selectedTerminal,
  onCancelSelection,
}) {
  return (
    <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-slate-950/95 border border-slate-700 shadow-xl text-xs text-slate-200">
      {selectedTerminal ? (
        <>
          <Cable className="w-4 h-4 text-amber-400 animate-pulse" />
          <span>
            Départ :{' '}
            <strong className="font-mono text-amber-300">
              {formatTerminalName(selectedTerminal)}
            </strong>{' '}
            → Cliquez sur la borne de destination (ou son étiquette)
          </span>
          <button
            type="button"
            onClick={onCancelSelection}
            className="ml-1 p-0.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white"
            title="Annuler (Échap)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </>
      ) : interactionMode === 'unplug' ? (
        <>
          <Unplug className="w-4 h-4 text-red-400" />
          <span>Mode Débrancher : cliquez sur un câble (ou sur × dans la liste à droite)</span>
        </>
      ) : interactionMode === 'move' ? (
        <>
          <Move className="w-4 h-4 text-sky-400" />
          <span>Mode Déplacement : glissez les appareils sur la paillasse blanche</span>
        </>
      ) : (
        <>
          <Cable className="w-4 h-4 text-slate-400" />
          <span>
            Cliquez sur une borne ou son étiquette pour câbler • Clic droit sur un câble (ou × à droite) pour débrancher
          </span>
        </>
      )}
    </div>
  );
}
