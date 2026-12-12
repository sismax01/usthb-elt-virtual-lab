import React from 'react';
import {
  Boxes,
  Camera,
  ChevronDown,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';

/**
 * Clean single-row TopBar:
 * Brand (Golden Logo) | Montage Picker + Variant dropdown | Sandbox tab | Camera 3D/Vue Haut | Sidebar Toggle
 */
export default function TopBar({
  activeTab,
  onChangeTab,
  montage,
  variant,
  onChangeVariant,
  onOpenSelector,
  cameraMode,
  onChangeCameraMode,
  sidebarOpen,
  onToggleSidebar,
}) {
  return (
    <header className="shrink-0 flex items-center justify-between gap-1 sm:gap-2 px-1.5 sm:px-4 py-1.5 sm:py-2 bg-slate-950 border-b border-slate-800 text-slate-100 z-20">
      {/* Left: Brand + Montage Picker + Variant Dropdown */}
      <div className="flex items-center gap-1 sm:gap-2.5 min-w-0">
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <img
            src="/logo.png"
            alt="USTHB Labo 3D"
            className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
          />
          <div className="hidden sm:block">
            <h1 className="text-sm font-bold tracking-tight text-white leading-tight">
              USTHB Labo 3D
            </h1>
            <p className="text-[10px] text-slate-400 leading-tight">TP Montage Trainer</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSelector}
          className={`flex items-center gap-1 sm:gap-2 px-1.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold border transition min-w-0 ${
            activeTab === 'trainer'
              ? montage.eltOnly
                ? 'bg-red-950/70 border-red-400/70 text-red-50 hover:bg-red-900/70'
                : 'bg-sky-600/25 border-sky-400/60 text-white hover:bg-sky-600/35'
              : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
          }`}
          title="Changer de TP ou de montage"
        >
          <span
            className={`px-1 sm:px-1.5 py-0.5 rounded text-[10px] font-mono shrink-0 ${
              montage.eltOnly
                ? 'bg-red-600 text-white font-bold'
                : 'bg-sky-500/30 text-sky-200'
            }`}
          >
            {montage.code}
          </span>
          <span className="hidden min-[380px]:inline truncate max-w-[64px] min-[420px]:max-w-[92px] sm:max-w-[160px] md:max-w-[220px]">
            {montage.shortTitle}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-300 shrink-0" />
        </button>

        {activeTab === 'trainer' && montage.variants && montage.variants.length > 0 && (
          <select
            value={variant || montage.defaultVariant}
            onChange={(e) => onChangeVariant(e.target.value)}
            className="px-1 sm:px-2.5 py-1.5 rounded-lg bg-slate-900 border border-amber-400/50 text-[11px] sm:text-xs font-semibold text-amber-300 focus:outline-none shrink-0 max-w-[52px] min-[400px]:max-w-[76px] sm:max-w-none truncate"
            title="Choisir la variante de charge"
          >
            {montage.variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Right: Sandbox Tab | Camera Toggle | Sidebar Toggle */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onChangeTab(activeTab === 'sandbox' ? 'trainer' : 'sandbox')}
          className={`flex items-center gap-1.5 px-1.5 sm:px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
            activeTab === 'sandbox'
              ? 'bg-amber-500 text-slate-950 border-amber-300'
              : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
          }`}
          title="Mode libre (17 modèles USTHB)"
        >
          <Boxes className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Sandbox</span>
        </button>

        <div className="flex items-center rounded-lg bg-slate-900 p-0.5 border border-slate-800">
          <button
            type="button"
            onClick={() => onChangeCameraMode('orbit')}
            className={`flex items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-md text-xs font-medium transition ${
              cameraMode === 'orbit'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Camera className="hidden sm:block w-3.5 h-3.5" />
            3D
          </button>
          <button
            type="button"
            onClick={() => onChangeCameraMode('top')}
            className={`px-1.5 sm:px-2.5 py-1 rounded-md text-xs font-medium transition ${
              cameraMode === 'top'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="sm:hidden">Haut</span>
            <span className="hidden sm:inline">Vue Haut</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleSidebar}
          className="flex items-center gap-1.5 px-1.5 sm:px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition"
          title={sidebarOpen ? 'Masquer le panneau latéral' : 'Afficher le panneau latéral'}
        >
          {sidebarOpen ? (
            <>
              <PanelRightClose className="w-4 h-4 text-sky-400" />
              <span className="hidden lg:inline">Masquer panneau</span>
            </>
          ) : (
            <>
              <PanelRightOpen className="w-4 h-4 text-amber-400" />
              <span className="hidden lg:inline">Afficher panneau</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
