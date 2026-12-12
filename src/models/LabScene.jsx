import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

import LabBenchEnvironment from './LabBenchEnvironment.jsx';
import DraggableInstrument from './DraggableInstrument.jsx';
import InstrumentRenderer from './InstrumentRenderer.jsx';
import BananaCable, { GuideArc, PreviewCable } from './BananaCable.jsx';
import { HighlightTerminalContext, InteractionModeContext } from './TerminalSocket.jsx';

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
 * - Offsets zoomed meter slightly to the right on desktop so the top-left MeterZoomHUD never overlaps the dial.
 * - Cancels transition immediately when user interacts with OrbitControls.
 */
const _navFwd = new THREE.Vector3();
const _navRight = new THREE.Vector3();
const _navDelta = new THREE.Vector3();
const _navToCam = new THREE.Vector3();

function CameraRig({
  cameraMode,
  cameraFocus = 'center',
  cameraResetNonce = 0,
  focusedMeterPos = null,
  panTargetPoint = null,
  navVelocityRef = null,
  wakeNavRef = null,
  controlsRef,
  isTransitioningRef,
}) {
  const { camera, size, invalidate } = useThree();
  const desiredPos = useRef(new THREE.Vector3(0, 0.92, 1.08));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.05, 0.02));
  const lastPanTsRef = useRef(null);

  // Register wake callback so pressing MobileNavPad buttons wakes frameloop="demand" with 0 React re-renders
  useEffect(() => {
    if (!wakeNavRef) return undefined;
    wakeNavRef.current = () => {
      isTransitioningRef.current = false;
      invalidate();
    };
    return () => {
      if (wakeNavRef) wakeNavRef.current = null;
    };
  }, [wakeNavRef, isTransitioningRef, invalidate]);

  useEffect(() => {
    if (focusedMeterPos) {
      const [mx, , mz] = focusedMeterPos;
      const isNarrow = size.width < 640;
      const dx = isNarrow ? 0 : -0.072;
      const dz = isNarrow ? -0.055 : 0.01;
      desiredPos.current.set(mx + dx, isNarrow ? 0.56 : 0.48, mz + (isNarrow ? 0.30 : 0.26));
      desiredTarget.current.set(mx + dx, 0.04, mz + dz);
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
  }, [cameraMode, cameraFocus, cameraResetNonce, focusedMeterPos, size.width, size.height, isTransitioningRef, invalidate]);

  // Smoothly pan camera to a specific bench point (e.g., tapping "Voir" or "Localiser")
  useEffect(() => {
    if (!panTargetPoint || focusedMeterPos) return;
    if (lastPanTsRef.current === panTargetPoint.ts) return;
    lastPanTsRef.current = panTargetPoint.ts;
    const tx = Math.max(-0.82, Math.min(0.82, panTargetPoint.x));
    const tz = Math.max(-0.34, Math.min(0.42, panTargetPoint.z));
    const curTarget = controlsRef.current ? controlsRef.current.target : desiredTarget.current;
    const offX = camera.position.x - curTarget.x;
    const offY = camera.position.y - curTarget.y;
    const offZ = camera.position.z - curTarget.z;
    desiredTarget.current.set(tx, 0.04, tz);
    desiredPos.current.set(tx + offX, 0.04 + offY, tz + offZ);
    isTransitioningRef.current = true;
    invalidate();
  }, [panTargetPoint, focusedMeterPos, camera, controlsRef, isTransitioningRef, invalidate]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // 1. Zero-lag 4-way D-Pad / Zoom hold-to-glide (only runs while thumb is pressed)
    const vel = navVelocityRef?.current;
    if (vel && (vel.vx !== 0 || vel.vz !== 0 || vel.vZoom !== 0) && controlsRef.current) {
      isTransitioningRef.current = false;
      const target = controlsRef.current.target;

      if (vel.vx !== 0 || vel.vz !== 0) {
        _navRight.setFromMatrixColumn(camera.matrixWorld, 0);
        _navRight.y = 0;
        if (_navRight.lengthSq() < 1e-6) _navRight.set(1, 0, 0);
        else _navRight.normalize();
        _navFwd.set(_navRight.z, 0, -_navRight.x);

        const panSpeed = 0.85 * dt;
        _navDelta
          .set(0, 0, 0)
          .addScaledVector(_navRight, vel.vx * panSpeed)
          .addScaledVector(_navFwd, -vel.vz * panSpeed);

        const nextTx = Math.max(-0.85, Math.min(0.85, target.x + _navDelta.x));
        const nextTz = Math.max(-0.36, Math.min(0.44, target.z + _navDelta.z));
        const dx = nextTx - target.x;
        const dz = nextTz - target.z;
        target.x = nextTx;
        target.z = nextTz;
        camera.position.x += dx;
        camera.position.z += dz;
      }

      if (vel.vZoom !== 0) {
        _navToCam.subVectors(camera.position, target);
        const curDist = _navToCam.length();
        const nextDist = Math.max(0.42, Math.min(3.2, curDist * (1 + vel.vZoom * dt * 1.15)));
        if (curDist > 1e-4) {
          _navToCam.multiplyScalar(nextDist / curDist);
          camera.position.copy(target).add(_navToCam);
        }
      }

      controlsRef.current.update();
      invalidate();
      return;
    }

    // 2. Smooth preset / focus / locate transition
    if (!isTransitioningRef.current) return;
    const t = Math.min(1, dt * 10);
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
  cameraResetNonce = 0,
  focusedMeterId = null,
  panTargetPoint = null,
  navVelocityRef = null,
  wakeNavRef = null,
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
  maxVoltage = 250,
  variacPowerOn,
  onToggleVariacPower,
  rheostatOhms,
  simulation,
}) {
  const controlsRef = useRef();
  const isTransitioningRef = useRef(false);
  const [isDraggingInstrument, setIsDraggingInstrument] = useState(false);
  const [hoveredTerminal, setHoveredTerminal] = useState(null);

  useEffect(() => {
    if (interactionMode !== 'wire') setHoveredTerminal(null);
  }, [interactionMode]);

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
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0.0, 0.92, 1.08], fov: 40, near: 0.05, far: 18 }}
      className="w-full h-full bg-slate-900 touch-none"
      onContextMenu={(e) => e.preventDefault()}
      onPointerMissed={() => {
        if (selectedTerminal && onSelectTerminal) {
          onSelectTerminal(null);
        }
        if (onHoverWire) onHoverWire(null);
      }}
    >
      {/* Crisp 3-point USTHB lab daylight — ZERO shadows + frameloop="demand" keeps PC cool! */}
      <color attach="background" args={['#cbd5e1']} />
      <ambientLight intensity={0.78} color="#f8fafc" />
      <hemisphereLight args={['#ffffff', '#b8b2a8', 0.55]} />
      <directionalLight position={[1.4, 2.8, 1.6]} intensity={0.95} color="#ffffff" />

      <CameraRig
        cameraMode={cameraMode}
        cameraFocus={cameraFocus}
        cameraResetNonce={cameraResetNonce}
        focusedMeterPos={focusedMeterPos}
        panTargetPoint={panTargetPoint}
        navVelocityRef={navVelocityRef}
        wakeNavRef={wakeNavRef}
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

      <InteractionModeContext.Provider value={interactionMode}>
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
              interactionMode={interactionMode}
              selectedTerminal={selectedTerminal}
              onSelectTerminal={onSelectTerminal}
              onHoverTerminal={setHoveredTerminal}
              showLabels={showLabels}
              variacVoltage={variacVoltage}
              maxVoltage={maxVoltage}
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
      </InteractionModeContext.Provider>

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
