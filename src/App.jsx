import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import LabScene from './models/LabScene.jsx';
import TopBar from './ui/TopBar.jsx';
import BottomToolDock, { WIRE_COLORS } from './ui/BottomToolDock.jsx';
import ControlSidebar from './ui/ControlSidebar.jsx';
import SandboxSidebar from './ui/SandboxSidebar.jsx';
import EntrySelector from './ui/EntrySelector.jsx';
import VerificationOverlay from './ui/VerificationOverlay.jsx';
import MeterZoomHUD from './ui/MeterZoomHUD.jsx';
import MobileNavPad from './ui/MobileNavPad.jsx';
import { AlertTriangle, Crosshair, Eye, ShieldAlert, X } from 'lucide-react';

import { INSTRUMENT_LIST, getTerminalWorldPosition } from './montages/instrumentCatalog.js';
import { MONTAGES_BY_ID } from './montages/montagesRegistry.js';
import { validateMontage } from './engine/netlistValidator.js';
import { getMeterMaxCalibre, isAnalogMeterBase, solveMontageCircuit } from './engine/circuitSolver.js';

function buildShowcaseLayout() {
  const ids = INSTRUMENT_LIST.map((item) => item.id);
  const positions = {};
  const cols = 6;
  ids.forEach((id, idx) => {
    const row = Math.floor(idx / cols);
    const col = idx % cols;
    positions[id] = [-0.68 + col * 0.27, 0, -0.18 + row * 0.24];
  });
  return { ids, positions };
}

export default function App() {
  const [showEntrySelector, setShowEntrySelector] = useState(true);
  const [hasPickedOnce, setHasPickedOnce] = useState(false);
  const [activeTab, setActiveTab] = useState('trainer');
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );
  const [showNavPad, setShowNavPad] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 900 : false
  );
  const [panTargetPoint, setPanTargetPoint] = useState(null);
  const [cameraResetNonce, setCameraResetNonce] = useState(0);
  const navVelocityRef = useRef({ vx: 0, vz: 0, vZoom: 0 });
  const wakeNavRef = useRef(null);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const [montageId, setMontageId] = useState('tp1_mono_simple');
  const [variant, setVariant] = useState('R');
  const montage = MONTAGES_BY_ID[montageId] || MONTAGES_BY_ID.tp1_mono_simple;

  const [cameraMode, setCameraMode] = useState('orbit');
  const [cameraFocus, setCameraFocus] = useState('center');
  const [interactionMode, setInteractionMode] = useState('wire');
  const [activeWireColor, setActiveWireColor] = useState(WIRE_COLORS[0].hex);
  const [showLabels, setShowLabels] = useState(true);

  const [trainerPositions, setTrainerPositions] = useState(() =>
    MONTAGES_BY_ID.tp1_mono_simple.getDefaultPositions('R')
  );
  const [trainerWires, setTrainerWires] = useState([]);
  const [sourceVoltage, setSourceVoltage] = useState(0);
  const [powerOn, setPowerOn] = useState(false);
  const [rheostatOhms, setRheostatOhms] = useState(100);
  const [practiceMode, setPracticeMode] = useState(false);
  const [manualCalibre, setManualCalibre] = useState(false);
  const [customCalibres, setCustomCalibres] = useState({});
  const [focusedMeterId, setFocusedMeterId] = useState(null);
  const [verificationResult, setVerificationResult] = useState(null);

  const [sandboxIds, setSandboxIds] = useState(() => [
    'source_ac_triphase',
    'wattmeter_ganz',
    'oscilloscope',
    'circuit_magnetique',
    'transformateur_mono',
    'condensateur_8uf',
  ]);
  const [sandboxPositions, setSandboxPositions] = useState(() => ({
    source_ac_triphase: [-0.55, 0, -0.14],
    wattmeter_ganz: [-0.14, 0, -0.14],
    oscilloscope: [0.3, 0, -0.14],
    circuit_magnetique: [-0.46, 0, 0.2],
    transformateur_mono: [0.06, 0, 0.2],
    condensateur_8uf: [0.44, 0, 0.2],
  }));
  const [sandboxWires, setSandboxWires] = useState([]);
  const spawnCounterRef = useRef(2);

  const [selectedTerminal, setSelectedTerminal] = useState(null);
  const [hoveredWireId, setHoveredWireId] = useState(null);
  const [hoveredStep, setHoveredStep] = useState(null);
  const [oscMode, setOscMode] = useState('xy');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedTerminal(null);
        setHoveredWireId(null);
        setPanTargetPoint(null);
        setVerificationResult(null);
        setFocusedMeterId(null);
        setHoveredStep(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auto-dismiss verification banner whenever the user edits wires, controls, or exam mode
  useEffect(() => {
    setVerificationResult(null);
  }, [trainerWires, montageId, variant, activeTab, sourceVoltage, powerOn, rheostatOhms, practiceMode]);

  const loadMontage = useCallback((nextId, nextVar = null) => {
    const nextM = MONTAGES_BY_ID[nextId] || MONTAGES_BY_ID.tp1_mono_simple;
    const resolvedVar = nextVar || nextM.defaultVariant;
    setMontageId(nextM.id);
    setVariant(resolvedVar);
    setTrainerPositions(nextM.getDefaultPositions(resolvedVar));
    setTrainerWires([]);
    setSourceVoltage(0);
    setRheostatOhms(nextM.defaultRheostatOhms || 100);
    setPowerOn(false);
    setSelectedTerminal(null);
    setHoveredWireId(null);
    setHoveredStep(null);
    setVerificationResult(null);
    setFocusedMeterId(null);
    setCustomCalibres(() => {
      if (!manualCalibre) return {};
      const nextInsts = nextM.getInstruments(resolvedVar);
      const seeded = {};
      for (const id of nextInsts) {
        const base = id.split('#')[0];
        if (isAnalogMeterBase(base)) seeded[id] = getMeterMaxCalibre(base);
      }
      return seeded;
    });
    setPanTargetPoint(null);
    setCameraFocus('center');
    setCameraResetNonce((n) => n + 1);
    setActiveTab('trainer');
    setShowEntrySelector(false);
    setHasPickedOnce(true);
  }, [manualCalibre]);

  const handleChangeVariant = useCallback(
    (nextVar) => {
      loadMontage(montageId, nextVar);
    },
    [montageId, loadMontage]
  );

  const handleOpenSandbox = useCallback(() => {
    setActiveTab('sandbox');
    setShowEntrySelector(false);
    setHasPickedOnce(true);
    setSelectedTerminal(null);
    setHoveredWireId(null);
    setPanTargetPoint(null);
    setVerificationResult(null);
    setFocusedMeterId(null);
  }, []);

  const activeInstrumentIds =
    activeTab === 'trainer' ? montage.getInstruments(variant) : sandboxIds;
  const activePositions = activeTab === 'trainer' ? trainerPositions : sandboxPositions;
  const activeWires = activeTab === 'trainer' ? trainerWires : sandboxWires;
  const setActiveWires = activeTab === 'trainer' ? setTrainerWires : setSandboxWires;

  const handleChangeInteractionMode = useCallback((mode) => {
    setInteractionMode(mode);
    setHoveredWireId(null);
    if (mode !== 'wire') setSelectedTerminal(null);
  }, []);

  const handleMoveInstrument = useCallback(
    (id, nextPos) => {
      if (activeTab === 'trainer') {
        setTrainerPositions((prev) => ({ ...prev, [id]: nextPos }));
      } else {
        setSandboxPositions((prev) => ({ ...prev, [id]: nextPos }));
      }
    },
    [activeTab]
  );

  const handleSelectTerminal = useCallback(
    (terminalFullId) => {
      if (!terminalFullId) {
        setSelectedTerminal(null);
        return;
      }
      if (interactionMode !== 'wire') return;
      setHoveredWireId(null);
      if (!selectedTerminal) {
        setSelectedTerminal(terminalFullId);
        return;
      }
      if (selectedTerminal === terminalFullId) {
        setSelectedTerminal(null);
        return;
      }

      const colorToUse = activeWireColor;
      setActiveWires((prev) => {
        const dup = prev.some(
          (w) =>
            (w.from === selectedTerminal && w.to === terminalFullId) ||
            (w.from === terminalFullId && w.to === selectedTerminal)
        );
        if (dup) return prev;
        return [
          ...prev,
          {
            id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            from: selectedTerminal,
            to: terminalFullId,
            color: colorToUse,
          },
        ];
      });
      // Auto-cycle to the next distinct wire color so cables are never all the same color!
      const curIdx = WIRE_COLORS.findIndex((c) => c.hex === colorToUse);
      const nextColor = WIRE_COLORS[(curIdx + 1) % WIRE_COLORS.length].hex;
      setActiveWireColor(nextColor);
      setSelectedTerminal(null);
      setHoveredStep(null);
    },
    [interactionMode, selectedTerminal, activeWireColor, setActiveWires]
  );

  const handleUnplugWire = useCallback(
    (wireId) => {
      setActiveWires((prev) => prev.filter((w) => w.id !== wireId));
      setHoveredWireId((prev) => (prev === wireId ? null : prev));
    },
    [setActiveWires]
  );

  const handleAutoWire = useCallback(() => {
    setTrainerWires(montage.getAutoWires(variant).map((w) => ({ ...w })));
    const autoU =
      montage.category === 'elt_transfo_dc'
        ? variant === 'R2'
          ? 0.05
          : 0.25
        : montage.targetVoltage;
    setSourceVoltage(autoU);
    setRheostatOhms(montage.defaultRheostatOhms || 100);
    setManualCalibre(false);
    setCustomCalibres({});
    setPowerOn(true);
    setSelectedTerminal(null);
    setHoveredWireId(null);
    setHoveredStep(null);
  }, [montage, variant]);

  const handleClearWires = useCallback(() => {
    setActiveWires([]);
    setSelectedTerminal(null);
    setHoveredWireId(null);
    setHoveredStep(null);
  }, [setActiveWires]);

  const handleResetPositions = useCallback(() => {
    setPanTargetPoint(null);
    setCameraFocus('center');
    setCameraResetNonce((n) => n + 1);
    if (activeTab === 'trainer') {
      setTrainerPositions(montage.getDefaultPositions(variant));
    } else {
      const { ids, positions } = buildShowcaseLayout();
      setSandboxIds(ids);
      setSandboxPositions(positions);
      setSandboxWires([]);
      setSelectedTerminal(null);
      setHoveredWireId(null);
    }
  }, [activeTab, montage, variant]);

  const handleSpawnInstrument = useCallback((baseType) => {
    const instanceId = sandboxIds.includes(baseType)
      ? `${baseType}#${spawnCounterRef.current++}`
      : baseType;
    const offset = (sandboxIds.length % 5) * 0.09 - 0.18;
    const nextPos = [offset, 0, sandboxIds.length % 2 === 0 ? 0.04 : -0.1];
    setSandboxIds((prev) => (prev.includes(instanceId) ? prev : [...prev, instanceId]));
    setSandboxPositions((p) => ({
      ...p,
      [instanceId]: nextPos,
    }));
  }, [sandboxIds]);

  const handleRemoveInstrument = useCallback((instanceId) => {
    setSandboxIds((prev) => prev.filter((id) => id !== instanceId));
    setSandboxWires((prev) =>
      prev.filter(
        (w) => !w.from.startsWith(`${instanceId}:`) && !w.to.startsWith(`${instanceId}:`)
      )
    );
    setSelectedTerminal((prev) => (prev && prev.startsWith(`${instanceId}:`) ? null : prev));
    setHoveredWireId(null);
  }, []);

  const handleLoadAllShowcase = useCallback(() => {
    const { ids, positions } = buildShowcaseLayout();
    setSandboxIds(ids);
    setSandboxPositions(positions);
    setSandboxWires([]);
    setSelectedTerminal(null);
    setHoveredWireId(null);
    if (!isDesktop) setSidebarOpen(false);
  }, [isDesktop]);

  const handleClearBench = useCallback(() => {
    setSandboxIds([]);
    setSandboxWires([]);
    setSelectedTerminal(null);
    setHoveredWireId(null);
  }, []);

  const validation = useMemo(
    () =>
      validateMontage({
        montage,
        variant,
        wires: trainerWires,
        sourceVoltage,
        powerOn,
        rheostatOhms,
      }),
    [montage, variant, trainerWires, sourceVoltage, powerOn, rheostatOhms]
  );

  const simulation = useMemo(
    () =>
      solveMontageCircuit({
        montage,
        variant,
        wires: trainerWires,
        sourceVoltage,
        powerOn,
        rheostatOhms,
        customCalibres: manualCalibre ? customCalibres : {},
        validation,
      }),
    [montage, variant, trainerWires, sourceVoltage, powerOn, rheostatOhms, manualCalibre, customCalibres, validation]
  );

  const enableManualCalibreWithMaxDefaults = useCallback(() => {
    const insts = montage.getInstruments(variant);
    setCustomCalibres((prev) => {
      const next = { ...prev };
      for (const id of insts) {
        const base = id.split('#')[0];
        if (
          isAnalogMeterBase(base) &&
          !next[id]
        ) {
          next[id] = getMeterMaxCalibre(base);
        }
      }
      return next;
    });
    setManualCalibre(true);
  }, [montage, variant]);

  const handleToggleManualCalibre = useCallback(() => {
    if (manualCalibre) {
      setManualCalibre(false);
    } else {
      enableManualCalibreWithMaxDefaults();
    }
  }, [manualCalibre, enableManualCalibreWithMaxDefaults]);

  const handleTogglePracticeMode = useCallback(() => {
    const next = !practiceMode;
    setPracticeMode(next);
    if (next) {
      setHoveredStep(null);
      if (!manualCalibre) {
        enableManualCalibreWithMaxDefaults();
      }
    }
  }, [practiceMode, manualCalibre, enableManualCalibreWithMaxDefaults]);

  const handleSelectCalibre = useCallback((meterId, cal) => {
    setCustomCalibres((prev) => ({ ...prev, [meterId]: cal }));
  }, []);

  const handleVerifyMontage = useCallback(() => {
    setFocusedMeterId(null);
    setVerificationResult({ ...validation, checkedAt: Date.now() });
    if (!isDesktop) setSidebarOpen(false);
  }, [validation, isDesktop]);

  const panToTerminalPair = useCallback(
    (fromId, toId) => {
      const parsePos = (fullId) => {
        if (!fullId || !fullId.includes(':')) return null;
        const [instId, termId] = fullId.split(':');
        return getTerminalWorldPosition(instId, termId, activePositions);
      };
      const p1 = parsePos(fromId);
      const p2 = parsePos(toId);
      if (p1 && p2) {
        setPanTargetPoint({ x: (p1[0] + p2[0]) * 0.5, z: (p1[2] + p2[2]) * 0.5, ts: Date.now() });
      } else if (p1) {
        setPanTargetPoint({ x: p1[0], z: p1[2], ts: Date.now() });
      } else if (p2) {
        setPanTargetPoint({ x: p2[0], z: p2[2], ts: Date.now() });
      }
    },
    [activePositions]
  );

  const handleFocusStep = useCallback(
    (step) => {
      if (!step) {
        setHoveredStep(null);
        return;
      }
      setFocusedMeterId(null);
      setHoveredStep((prev) => (prev?.id === step.id ? null : step));
      panToTerminalPair(step.from, step.to);
      if (!isDesktop) setSidebarOpen(false);
    },
    [panToTerminalPair, isDesktop]
  );

  const handleLocateWire = useCallback(
    (wire) => {
      if (!wire) return;
      setFocusedMeterId(null);
      setHoveredWireId(wire.id);
      panToTerminalPair(wire.from, wire.to);
      if (!isDesktop) setSidebarOpen(false);
    },
    [panToTerminalPair, isDesktop]
  );

  const handleTogglePower = useCallback(() => {
    setPowerOn((prev) => {
      if (!prev && validation.status === 'danger') {
        setVerificationResult({ ...validation, checkedAt: Date.now() });
        return false;
      }
      return !prev;
    });
  }, [validation]);

  const handleTurnPowerOnFromOverlay = useCallback(() => {
    const ccMaxSafe = montage.maxSafeVoltage ?? 10;
    if (montage.id === 'tp3_transfo_cc' && sourceVoltage > ccMaxSafe) {
      setSourceVoltage(montage.targetVoltage);
    } else if (sourceVoltage <= 0 && montage.targetVoltage > 0) {
      const targetU =
        montage.category === 'elt_transfo_dc'
          ? variant === 'R2'
            ? 0.05
            : 0.25
          : montage.targetVoltage;
      setSourceVoltage(targetU);
    }
    setPowerOn(true);
  }, [sourceVoltage, montage.id, montage.maxSafeVoltage, montage.targetVoltage, montage.category, variant]);

  const activeCulpritWireIds =
    activeTab === 'trainer' &&
    !practiceMode &&
    (verificationResult?.status === 'danger' || validation.status === 'danger')
      ? verificationResult?.culpritWireIds || validation.culpritWireIds || []
      : [];

  return (
    <div className="flex flex-col w-screen h-dvh overflow-hidden bg-slate-900">
      <TopBar
        activeTab={activeTab}
        onChangeTab={(t) => {
          setActiveTab(t);
          setSelectedTerminal(null);
          setHoveredWireId(null);
          setPanTargetPoint(null);
          setFocusedMeterId(null);
        }}
        montage={montage}
        variant={variant}
        onChangeVariant={handleChangeVariant}
        onOpenSelector={() => setShowEntrySelector(true)}
        cameraMode={cameraMode}
        onChangeCameraMode={(m) => { setFocusedMeterId(null); setPanTargetPoint(null); setCameraMode(m); }}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <main className="relative flex-1 min-w-0 h-full overflow-hidden">
          <LabScene
            cameraMode={cameraMode}
            cameraFocus={cameraFocus}
            cameraResetNonce={cameraResetNonce}
            focusedMeterId={activeTab === 'trainer' ? focusedMeterId : null}
            panTargetPoint={panTargetPoint}
            navVelocityRef={navVelocityRef}
            wakeNavRef={wakeNavRef}
            onZoomInstrument={(id) => { if (activeTab !== 'trainer') return; setPanTargetPoint(null); setFocusedMeterId((prev) => (prev === id ? null : id)); }}
            interactionMode={interactionMode}
            activeWireColor={activeWireColor}
            showLabels={showLabels}
            activeInstrumentIds={activeInstrumentIds}
            instrumentPositions={activePositions}
            onMoveInstrument={handleMoveInstrument}
            wires={activeWires}
            culpritWireIds={activeCulpritWireIds}
            selectedTerminal={selectedTerminal}
            onSelectTerminal={handleSelectTerminal}
            hoveredWireId={hoveredWireId}
            onHoverWire={setHoveredWireId}
            hoveredStep={activeTab === 'trainer' && !practiceMode ? hoveredStep : null}
            oscMode={oscMode}
            onUnplugWire={handleUnplugWire}
            variacVoltage={sourceVoltage}
            maxVoltage={montage.maxVoltage || 250}
            variacPowerOn={powerOn}
            onToggleVariacPower={handleTogglePower}
            rheostatOhms={rheostatOhms}
            simulation={
              activeTab === 'trainer'
                ? simulation
                : { breakerTripped: false, needles: {}, overloads: {} }
            }
          />

          {activeTab === 'trainer' &&
            !verificationResult &&
            !focusedMeterId &&
            (!sidebarOpen || !isDesktop) &&
            !practiceMode && (() => {
              const culpritWires = trainerWires.filter((w) =>
                (validation.culpritWireIds || []).includes(w.id)
              );
              const guided = validation.guidedSteps || [];
              const doneCount = guided.filter((g) => g.done).length;
              const nextStep = guided.find((g) => !g.done) || null;

              if (validation.status === 'danger' && validation.errors?.length > 0) {
                const err = validation.errors[0];
                return (
                  <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 w-[94%] max-w-md flex justify-center">
                    <div className="pointer-events-auto flex items-center gap-2 px-2.5 py-1.5 rounded-2xl bg-red-950/95 border border-red-500/80 shadow-xl text-red-50 text-[11px]">
                      <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                      <span className="truncate font-semibold">{err.title}</span>
                      {culpritWires[0] && (
                        <button
                          type="button"
                          onClick={() => handleLocateWire(culpritWires[0])}
                          className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold shrink-0"
                        >
                          <Crosshair className="w-3 h-3" />
                          Voir
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleVerifyMontage}
                        className="px-2 py-0.5 rounded-lg bg-slate-900/90 border border-red-400/50 text-red-200 font-semibold shrink-0"
                      >
                        Détails
                      </button>
                    </div>
                  </div>
                );
              }

              if (validation.status === 'warning' && validation.warnings?.length > 0) {
                const warn = validation.warnings[0];
                return (
                  <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 w-[94%] max-w-md flex justify-center">
                    <div className="pointer-events-auto flex items-center gap-2 px-2.5 py-1.5 rounded-2xl bg-amber-950/95 border border-amber-400/70 shadow-xl text-amber-50 text-[11px]">
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="truncate font-semibold">{warn.title}</span>
                      <button
                        type="button"
                        onClick={handleVerifyMontage}
                        className="px-2 py-0.5 rounded-lg bg-amber-500 text-slate-950 font-bold shrink-0"
                      >
                        Détails
                      </button>
                    </div>
                  </div>
                );
              }

              if (!validation.isComplete && nextStep) {
                const isShowing = hoveredStep?.id === nextStep.id;
                return (
                  <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 w-[94%] max-w-md flex justify-center">
                    <div className="pointer-events-auto flex items-center gap-2 px-2.5 py-1.5 rounded-2xl bg-slate-950/95 border border-sky-400/50 shadow-xl text-slate-100 text-[11px]">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/50"
                        style={{ backgroundColor: nextStep.color }}
                      />
                      <span className="text-[10px] font-mono font-bold text-sky-300 shrink-0">
                        {doneCount + 1}/{guided.length}
                      </span>
                      <span className="truncate font-medium">{nextStep.label}</span>
                      <button
                        type="button"
                        onClick={() => handleFocusStep(nextStep)}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded-lg font-bold shrink-0 transition ${
                          isShowing
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-sky-600 hover:bg-sky-500 text-white'
                        }`}
                      >
                        {isShowing ? <X className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        {isShowing ? 'Masquer' : 'Voir'}
                      </button>
                    </div>
                  </div>
                );
              }

              return null;
            })()}

          {activeTab === 'trainer' && (
            <VerificationOverlay
              result={verificationResult}
              montage={montage}
              variant={variant}
              sourceVoltage={sourceVoltage}
              wires={trainerWires}
              powerOn={powerOn}
              practiceMode={practiceMode}
              hasSelectedTerminal={Boolean(selectedTerminal)}
              onUnplugWire={handleUnplugWire}
              onLocateWire={handleLocateWire}
              onShowStep={handleFocusStep}
              onTurnPowerOn={handleTurnPowerOnFromOverlay}
              onDismiss={() => setVerificationResult(null)}
            />
          )}

          {showNavPad && !focusedMeterId && !verificationResult && (
            <MobileNavPad
              navVelocityRef={navVelocityRef}
              hasSelectedTerminal={Boolean(selectedTerminal)}
              onWakeNav={() => wakeNavRef.current && wakeNavRef.current()}
              onResetCenter={() => {
                setFocusedMeterId(null);
                setPanTargetPoint(null);
                setCameraFocus('center');
                setCameraResetNonce((n) => n + 1);
              }}
            />
          )}

          {activeTab === 'trainer' && focusedMeterId && !verificationResult && (
            <MeterZoomHUD
              meterId={focusedMeterId}
              meterStatus={simulation.meterStatuses?.[focusedMeterId]}
              powerOn={powerOn}
              sourceVoltage={sourceVoltage}
              onTogglePower={handleTogglePower}
              manualCalibre={manualCalibre}
              onSelectCalibre={handleSelectCalibre}
              onEnableManualCalibre={enableManualCalibreWithMaxDefaults}
              hasSelectedTerminal={Boolean(selectedTerminal)}
              onExitZoom={() => { setFocusedMeterId(null); setPanTargetPoint(null); }}
            />
          )}

          <BottomToolDock
            interactionMode={interactionMode}
            onChangeInteractionMode={handleChangeInteractionMode}
            activeWireColor={activeWireColor}
            onChangeWireColor={setActiveWireColor}
            cameraFocus={cameraFocus}
            onChangeCameraFocus={(f) => { setFocusedMeterId(null); setPanTargetPoint(null); setCameraFocus(f); setCameraResetNonce((n) => n + 1); }}
            showLabels={showLabels}
            onToggleLabels={() => setShowLabels((s) => !s)}
            onClearWires={handleClearWires}
            onResetPositions={handleResetPositions}
            onVerifyMontage={activeTab === 'trainer' ? handleVerifyMontage : null}
            wireCount={activeWires.length}
            selectedTerminal={selectedTerminal}
            onCancelSelection={() => setSelectedTerminal(null)}
            showNavPad={showNavPad}
            onToggleNavPad={() => setShowNavPad((v) => !v)}
          />
        </main>

        {sidebarOpen && !isDesktop && (
          <div
            className="fixed inset-0 z-[35] bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {sidebarOpen && (
          <div
            className={
              isDesktop
                ? 'w-80 shrink-0 h-full border-l border-slate-800 bg-slate-950 overflow-y-auto'
                : 'fixed top-0 right-0 bottom-0 z-40 w-[86vw] max-w-80 border-l border-slate-700 bg-slate-950/95 shadow-2xl overflow-y-auto'
            }
          >
            {!isDesktop && (
              <div className="sticky top-0 z-10 flex items-center justify-between px-3 py-2 bg-slate-950/95 border-b border-slate-800">
                <span className="text-xs font-bold text-sky-300">{activeTab === 'sandbox' ? 'Catalogue Sandbox' : 'Panneau TP ELT'}</span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-semibold text-slate-200"
                >
                  Fermer ✕
                </button>
              </div>
            )}
            {activeTab === 'trainer' ? (
              <ControlSidebar
                montage={montage}
                variant={variant}
                sourceVoltage={sourceVoltage}
                onChangeSourceVoltage={setSourceVoltage}
                powerOn={powerOn}
                onTogglePower={handleTogglePower}
                rheostatOhms={rheostatOhms}
                onChangeRheostatOhms={setRheostatOhms}
                wires={trainerWires}
                hoveredWireId={hoveredWireId}
                onHoverWire={setHoveredWireId}
                onUnplugWire={handleUnplugWire}
                onAutoWire={handleAutoWire}
                onClearWires={handleClearWires}
                onVerifyMontage={handleVerifyMontage}
                practiceMode={practiceMode}
                onTogglePracticeMode={handleTogglePracticeMode}
                manualCalibre={manualCalibre}
                onToggleManualCalibre={handleToggleManualCalibre}
                focusedMeterId={focusedMeterId}
                onFocusMeter={(id) => {
                  setPanTargetPoint(null);
                  setFocusedMeterId(id);
                  if (!isDesktop && id) setSidebarOpen(false);
                }}
                hoveredStep={hoveredStep}
                onHoverStep={setHoveredStep}
                onFocusStep={handleFocusStep}
                oscMode={oscMode}
                onChangeOscMode={setOscMode}
                validation={validation}
                simulation={simulation}
              />
            ) : (
              <SandboxSidebar
                activeInstrumentIds={sandboxIds}
                onSpawnInstrument={handleSpawnInstrument}
                onRemoveInstrument={handleRemoveInstrument}
                onLoadAllShowcase={handleLoadAllShowcase}
                onClearBench={handleClearBench}
                wires={sandboxWires}
                hoveredWireId={hoveredWireId}
                onHoverWire={setHoveredWireId}
                onUnplugWire={handleUnplugWire}
              />
            )}
          </div>
        )}
      </div>

      {showEntrySelector && (
        <EntrySelector
          currentMontageId={montageId}
          currentVariant={variant}
          onSelectMontage={loadMontage}
          onOpenSandbox={handleOpenSandbox}
          onClose={() => setShowEntrySelector(false)}
          canClose={hasPickedOnce}
        />
      )}
    </div>
  );
}
