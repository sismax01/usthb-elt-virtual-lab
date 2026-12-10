import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import LabScene from './models/LabScene.jsx';
import TopBar from './ui/TopBar.jsx';
import BottomToolDock, { WIRE_COLORS } from './ui/BottomToolDock.jsx';
import ControlSidebar from './ui/ControlSidebar.jsx';
import SandboxSidebar from './ui/SandboxSidebar.jsx';
import EntrySelector from './ui/EntrySelector.jsx';
import VerificationOverlay from './ui/VerificationOverlay.jsx';
import MeterZoomHUD from './ui/MeterZoomHUD.jsx';

import { INSTRUMENT_LIST } from './montages/instrumentCatalog.js';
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
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );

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
        setVerificationResult(null);
        setFocusedMeterId(null);
        setHoveredStep(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auto-dismiss verification banner whenever the user edits wires or switches montage/tab
  useEffect(() => {
    setVerificationResult(null);
  }, [trainerWires, montageId, variant, activeTab, sourceVoltage]);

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
    setCameraFocus('center');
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
    },
    [selectedTerminal, activeWireColor, setActiveWires]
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
    setCameraFocus('center');
    if (activeTab === 'trainer') {
      setTrainerPositions(montage.getDefaultPositions(variant));
    } else {
      const { ids, positions } = buildShowcaseLayout();
      setSandboxIds(ids);
      setSandboxPositions(positions);
    }
  }, [activeTab, montage, variant]);

  const handleSpawnInstrument = useCallback((baseType) => {
    setSandboxIds((prev) => {
      const instanceId = prev.includes(baseType)
        ? `${baseType}#${spawnCounterRef.current++}`
        : baseType;
      const offset = (prev.length % 5) * 0.09 - 0.18;
      setSandboxPositions((p) => ({
        ...p,
        [instanceId]: [offset, 0, prev.length % 2 === 0 ? 0.04 : -0.1],
      }));
      return [...prev, instanceId];
    });
  }, []);

  const handleRemoveInstrument = useCallback((instanceId) => {
    setSandboxIds((prev) => prev.filter((id) => id !== instanceId));
    setSandboxWires((prev) =>
      prev.filter(
        (w) => !w.from.startsWith(`${instanceId}:`) && !w.to.startsWith(`${instanceId}:`)
      )
    );
    setSelectedTerminal((prev) => (prev && prev.startsWith(`${instanceId}:`) ? null : prev));
  }, []);

  const handleLoadAllShowcase = useCallback(() => {
    const { ids, positions } = buildShowcaseLayout();
    setSandboxIds(ids);
    setSandboxPositions(positions);
    setSandboxWires([]);
    setSelectedTerminal(null);
  }, []);

  const handleClearBench = useCallback(() => {
    setSandboxIds([]);
    setSandboxWires([]);
    setSelectedTerminal(null);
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
    if (next && !manualCalibre) {
      enableManualCalibreWithMaxDefaults();
    }
  }, [practiceMode, manualCalibre, enableManualCalibreWithMaxDefaults]);

  const handleSelectCalibre = useCallback((meterId, cal) => {
    setCustomCalibres((prev) => ({ ...prev, [meterId]: cal }));
  }, []);

  const handleVerifyMontage = useCallback(() => {
    setVerificationResult({ ...validation, checkedAt: Date.now() });
  }, [validation]);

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
    activeTab === 'trainer' && verificationResult?.status === 'danger'
      ? verificationResult.culpritWireIds || []
      : [];

  return (
    <div className="flex flex-col w-screen h-screen overflow-hidden bg-slate-900">
      <TopBar
        activeTab={activeTab}
        onChangeTab={(t) => {
          setActiveTab(t);
          setSelectedTerminal(null);
          setFocusedMeterId(null);
        }}
        montage={montage}
        variant={variant}
        onChangeVariant={handleChangeVariant}
        onOpenSelector={() => setShowEntrySelector(true)}
        cameraMode={cameraMode}
        onChangeCameraMode={(m) => { setFocusedMeterId(null); setCameraMode(m); }}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <main className="relative flex-1 min-w-0 h-full overflow-hidden">
          <LabScene
            cameraMode={cameraMode}
            cameraFocus={cameraFocus}
            focusedMeterId={activeTab === 'trainer' ? focusedMeterId : null}
            onZoomInstrument={(id) => setFocusedMeterId((prev) => (prev === id ? null : id))}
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

          {activeTab === 'trainer' && (
            <VerificationOverlay
              result={verificationResult}
              montage={montage}
              variant={variant}
              sourceVoltage={sourceVoltage}
              wires={trainerWires}
              powerOn={powerOn}
              onUnplugWire={handleUnplugWire}
              onTurnPowerOn={handleTurnPowerOnFromOverlay}
              onDismiss={() => setVerificationResult(null)}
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
              onExitZoom={() => setFocusedMeterId(null)}
            />
          )}

          <BottomToolDock
            interactionMode={interactionMode}
            onChangeInteractionMode={handleChangeInteractionMode}
            activeWireColor={activeWireColor}
            onChangeWireColor={setActiveWireColor}
            cameraFocus={cameraFocus}
            onChangeCameraFocus={(f) => { setFocusedMeterId(null); setCameraFocus(f); }}
            showLabels={showLabels}
            onToggleLabels={() => setShowLabels((s) => !s)}
            onClearWires={handleClearWires}
            onResetPositions={handleResetPositions}
            onVerifyMontage={activeTab === 'trainer' ? handleVerifyMontage : null}
            wireCount={activeWires.length}
            selectedTerminal={selectedTerminal}
            onCancelSelection={() => setSelectedTerminal(null)}
          />
        </main>

        {sidebarOpen && (
          <div className="w-80 shrink-0 h-full border-l border-slate-800 bg-slate-950 overflow-y-auto">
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
                onFocusMeter={setFocusedMeterId}
                hoveredStep={hoveredStep}
                onHoverStep={setHoveredStep}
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
