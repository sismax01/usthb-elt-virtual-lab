import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

import LabBenchEnvironment from './LabBenchEnvironment.jsx';
import DraggableInstrument from './DraggableInstrument.jsx';
import InstrumentRenderer from './InstrumentRenderer.jsx';
import BananaCable, { GuideArc, PreviewCable } from './BananaCable.jsx';
import { HighlightTerminalContext } from './TerminalSocket.jsx';

import {
  formatTerminalName,
  getCatalogSpec,
  getTerminalExitNormal,
  getTerminalWorldPosition,
} from '../montages/instrumentCatalog.js';

const FOCUS_X = {
  left: -0.42,
  center: 0.0,
  right: 0.42,
};

/**
 * Demand-driven CameraRig:
 * - Auto-scales distance on portrait mobile screens (aspect < 1) so the full bench fits!
 * - Supports quick Gauche / Centre / Droite focus panning on mobile.
 * - Cancels transition immediately when user interacts with OrbitControls.
 */
function CameraRig({
  cameraMode,
  cameraFocus = 'center',
  focusedMeterPos = null,
  controlsRef,
  isTransitioningRef,
}) {
  const { camera, size, invalidate } = useThree();
  const desiredPos = useRef(new THREE.Vector3(0, 0.92, 1.08));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.05, 0.02));

  useEffect(() => {
    if (focusedMeterPos) {
      const [mx, , mz] = focusedMeterPos;
      desiredPos.current.set(mx, 0.36, mz + 0.28);
      desiredTarget.current.set(mx, 0.04, mz - 0.02);
    } else {
      const isPortrait = size.width < size.height;
      const fx = FOCUS_X[cameraFocus] ?? 0;
      const zoomScale = isPortrait ? 1.48 : 1.0;

      if (cameraMode === 'top') {
        desiredPos.current.set(fx, 1.42 * zoomScale, 0.06);
        desiredTarget.current.set(fx, 0.0, 0.02);
      } else {
        desiredPos.current.set(fx, 0.92 * zoomScale, 1.08 * zoomScale);
        desiredTarget.current.set(fx, 0.05, 0.02);
      }
    }
    isTransitioningRef.current = true;
    invalidate();
  }, [cameraMode, cameraFocus, focusedMeterPos, size.width, size.height, isTransitioningRef, invalidate]);

  useFrame((_, delta) => {
    if (!isTransitioningRef.current) return;
    const t = Math.min(1, Math.min(delta, 0.05) * 10);
    camera.position.lerp(desiredPos.current, t);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, t);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(desiredPos.current) < 0.004) {
      camera.position.copy(desiredPos.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTarget.current);
        controlsRef.current.update();
      }
      isTransitioningRef.current = false;
    } else {
      invalidate();
    }
  });

  return null;
}

export default function LabScene({
  cameraMode,
  cameraFocus = 'center',
  focusedMeterId = null,
  onZoomInstrument,
  interactionMode,
  activeWireColor,
  showLabels,
  activeInstrumentIds,
  instrumentPositions,
  onMoveInstrument,
  wires,
  culpritWireIds = [],
  selectedTerminal,
  onSelectTerminal,
  hoveredWireId,
  onHoverWire,
  hoveredStep = null,
  oscMode = 'xy',
  onUnplugWire,
  variacVoltage,
  variacPowerOn,
  onToggleVariacPower,
  rheostatOhms,
  simulation,
}) {
  const controlsRef = useRef();
  const isTransitioningRef = useRef(false);
  const [isDraggingInstrument, setIsDraggingInstrument] = useState(false);
  const [hoveredTerminal, setHoveredTerminal] = useState(null);

  // Compute live 3D obstacle bounding boxes for all instruments so cables NEVER clip through models
  const obstacles = useMemo(() => {
    const heights = {
      variac: 0.21,
      source_ac_triphase: 0.23,
      source_ac_monophase: 0.17,
      alim_dc_variable: 0.15,
      ammeter: 0.068,
      voltmeter: 0.088,
      wattmeter: 0.072,
      wattmeter_ganz: 0.11,
      rheostat: 0.168,
      rheostat_blanc: 0.15,
      condensateur_8uf: 0.1,
      bobine_3600: 0.11,
      bobine_1200: 0.11,
      bobine_noyau_fer: 0.15,
      transformateur_mono: 0.15,
      oscilloscope: 0.22,
      circuit_magnetique: 0.15,
    };
    return activeInstrumentIds
      .map((id) => {
        const spec = getCatalogSpec(id);
        if (!spec) return null;
        const pos = instrumentPositions[id] || spec.defaultPosition;
        const base = id.split('#')[0];
        return {
          id,
          minX: pos[0] - spec.footprint.width / 2,
          maxX: pos[0] + spec.footprint.width / 2,
          minZ: pos[2] - spec.footprint.depth / 2,
          maxZ: pos[2] + spec.footprint.depth / 2,
          height: heights[base] || 0.14,
        };
      })
      .filter(Boolean);
  }, [activeInstrumentIds, instrumentPositions]);

  const { wireStacks, terminalCounts } = useMemo(() => {
    const counts = new Map();
    const stacks = wires.map((w) => {
      const fromStack = counts.get(w.from) || 0;
      counts.set(w.from, fromStack + 1);
      const toStack = counts.get(w.to) || 0;
      counts.set(w.to, toStack + 1);
      return { fromStack, toStack };
    });
    return { wireStacks: stacks, terminalCounts: counts };
  }, [wires]);

  const selectedTerminalPos = useMemo(() => {
    if (!selectedTerminal) return null;
    const [instId, termId] = selectedTerminal.split(':');
    return getTerminalWorldPosition(instId, termId, instrumentPositions);
  }, [selectedTerminal, instrumentPositions]);

  const focusedMeterPos = useMemo(() => {
    if (!focusedMeterId) return null;
    const spec = getCatalogSpec(focusedMeterId);
    if (!spec) return null;
    return instrumentPositions[focusedMeterId] || spec.defaultPosition;
  }, [focusedMeterId, instrumentPositions]);

  const snapTargetPos = useMemo(() => {
    if (!selectedTerminal || !hoveredTerminal || hoveredTerminal === selectedTerminal) return null;
    const [instId, termId] = hoveredTerminal.split(':');
    return getTerminalWorldPosition(instId, termId, instrumentPositions);
  }, [selectedTerminal, hoveredTerminal, instrumentPositions]);

  return (
    <Canvas
      frameloop="demand"
      shadows={false}
      dpr={[1.25, 2]}
      gl={{ antialias: true, powerPreference: 'default' }}
      camera={{ position: [0.0, 0.92, 1.08], fov: 40, near: 0.05, far: 18 }}
      className="w-full h-full bg-slate-900"
      onContextMenu={(e) => e.preventDefault()}
      onPointerMissed={() => {
        if (selectedTerminal && onSelectTerminal) {
          onSelectTerminal(null);
        }
      }}
    >
      {/* Crisp 3-point USTHB lab daylight — ZERO shadows + frameloop="demand" keeps PC cool! */}
      <color attach="background" args={['#cbd5e1']} />
      <ambientLight intensity={0.62} color="#f8fafc" />
      <hemisphereLight args={['#ffffff', '#a8a29e', 0.45]} />
      <directionalLight position={[1.5, 2.8, 1.6]} intensity={1.05} color="#ffffff" />
      <directionalLight position={[-1.6, 1.9, -1.1]} intensity={0.42} color="#e0f2fe" />
      <directionalLight position={[0.0, 1.2, 2.0]} intensity={0.25} color="#fef3c7" />

      <CameraRig
        cameraMode={cameraMode}
        cameraFocus={cameraFocus}
        focusedMeterPos={focusedMeterPos}
        controlsRef={controlsRef}
        isTransitioningRef={isTransitioningRef}
      />

      {/* Disable OrbitControls in Move Mode so dragging NEVER spins the camera on PC or mobile! */}
      <OrbitControls
        ref={controlsRef}
        enabled={!isDraggingInstrument && interactionMode !== 'move'}
        enableRotate={interactionMode !== 'move'}
        enablePan={true}
        screenSpacePanning={true}
        enableDamping={true}
        dampingFactor={0.12}
        minDistance={0.4}
        maxDistance={3.4}
        maxPolarAngle={Math.PI / 2 - 0.04}
        onStart={() => {
          isTransitioningRef.current = false;
        }}
      />

      <LabBenchEnvironment breakerTripped={Boolean(simulation?.breakerTripped)} />

      <HighlightTerminalContext.Provider value={hoveredStep}>
      {activeInstrumentIds.map((instanceId) => {
        const spec = getCatalogSpec(instanceId);
        if (!spec) return null;
        const pos = instrumentPositions[instanceId] || spec.defaultPosition;
        return (
          <DraggableInstrument
            key={instanceId}
            id={instanceId}
            position={pos}
            footprint={spec.footprint}
            interactionMode={interactionMode}
            onMove={onMoveInstrument}
            onDragStateChange={setIsDraggingInstrument}
          >
            <InstrumentRenderer
              instanceId={instanceId}
              selectedTerminal={selectedTerminal}
              onSelectTerminal={onSelectTerminal}
              onHoverTerminal={setHoveredTerminal}
              showLabels={showLabels}
              variacVoltage={variacVoltage}
              variacPowerOn={variacPowerOn}
              onToggleVariacPower={onToggleVariacPower}
              rheostatOhms={rheostatOhms}
              simulation={simulation}
              oscMode={oscMode}
              onZoomInstrument={onZoomInstrument}
            />
          </DraggableInstrument>
        );
      })}
      </HighlightTerminalContext.Provider>

      {/* Plugged Orthogonal 4mm Banana Cables with active trace & culprit fault highlight */}
      {wires.map((wire, idx) => {
        const [fromInst, fromTerm] = wire.from.split(':');
        const [toInst, toTerm] = wire.to.split(':');
        const fromPos = getTerminalWorldPosition(fromInst, fromTerm, instrumentPositions);
        const toPos = getTerminalWorldPosition(toInst, toTerm, instrumentPositions);
        const fromNormal = getTerminalExitNormal(fromInst);
        const toNormal = getTerminalExitNormal(toInst);
        const { fromStack, toStack } = wireStacks[idx] || { fromStack: 0, toStack: 0 };
        const label = `${formatTerminalName(wire.from)} ⟷ ${formatTerminalName(wire.to)}`;
        const isCulprit = culpritWireIds.includes(wire.id);
        return (
          <BananaCable
            key={wire.id}
            id={wire.id}
            label={label}
            fromPos={fromPos}
            toPos={toPos}
            fromNormal={fromNormal}
            toNormal={toNormal}
            fromStack={fromStack}
            toStack={toStack}
            obstacles={obstacles}
            color={wire.color}
            index={idx}
            interactionMode={interactionMode}
            highlighted={hoveredWireId === wire.id}
            isCulprit={isCulprit}
            dimmed={Boolean(hoveredWireId && hoveredWireId !== wire.id && !isCulprit)}
            onHoverWire={onHoverWire}
            onUnplug={onUnplugWire}
          />
        );
      })}

      {hoveredStep && hoveredStep.from && hoveredStep.to && (() => {
        const [fInst, fTerm] = hoveredStep.from.split(':');
        const [tInst, tTerm] = hoveredStep.to.split(':');
        const fPos = getTerminalWorldPosition(fInst, fTerm, instrumentPositions);
        const tPos = getTerminalWorldPosition(tInst, tTerm, instrumentPositions);
        return <GuideArc fromPos={fPos} toPos={tPos} color={hoveredStep.color || '#38bdf8'} />;
      })()}

      {selectedTerminal && selectedTerminalPos && (
        <PreviewCable
          fromPos={selectedTerminalPos}
          fromStack={terminalCounts.get(selectedTerminal) || 0}
          snapToPos={snapTargetPos}
          color={activeWireColor}
        />
      )}
    </Canvas>
  );
}
