import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import TerminalSocket from './TerminalSocket.jsx';
import { getAmmeterDialTexture } from './dialTextures.js';
import { INSTRUMENT_CATALOG } from '../montages/instrumentCatalog.js';

export default function AmmeterMCP301({
  needleValue = 0,
  instrumentId = 'ammeter',
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
  onZoomInstrument,
}) {
  const needleRef = useRef();
  const dialTex = useMemo(() => getAmmeterDialTexture(), []);
  const spec = INSTRUMENT_CATALOG.ammeter;

  useFrame((state, delta) => {
    if (!needleRef.current) return;
    const clamped = Math.max(-0.05, Math.min(1.08, needleValue));
    const targetRotY = (0.5 - clamped) * 1.12;
    const diff = targetRotY - needleRef.current.rotation.y;
    if (Math.abs(diff) > 0.001) {
      state.invalidate();
      needleRef.current.rotation.y += diff * Math.min(1, delta * 9);
    }
  });

  return (
    <group name="instrument-ammeter-mcp-ms301" onDoubleClick={(e) => { e.stopPropagation(); if (onZoomInstrument) onZoomInstrument(instrumentId); }}>
      <mesh position={[0, 0.024, 0]}>
        <boxGeometry args={[0.148, 0.048, 0.212]} />
        <meshStandardMaterial color="#dfa024" roughness={0.58} metalness={0.05} />
      </mesh>

      {[
        [-0.072, 0.025, -0.102],
        [0.072, 0.025, -0.102],
        [-0.072, 0.025, 0.102],
        [0.072, 0.025, 0.102],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.015, 0.016, 0.052, 12]} />
          <meshStandardMaterial color="#d4931d" roughness={0.65} />
        </mesh>
      ))}

      <mesh position={[0, 0.049, -0.044]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.124, 0.088]} />
        <meshStandardMaterial map={dialTex} roughness={0.35} />
      </mesh>

      <group ref={needleRef} position={[0, 0.0515, -0.002]}>
        <mesh position={[0, 0, -0.036]}>
          <boxGeometry args={[0.0018, 0.0012, 0.072]} />
          <meshStandardMaterial color="#111827" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.001, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 0.003, 12]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
      </group>

      {/* Lightweight acrylic window cover (no heavy meshPhysicalMaterial) */}
      <mesh position={[0, 0.054, -0.044]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.126, 0.09]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.14} roughness={0.12} />
      </mesh>

      <mesh position={[0, 0.049, 0.054]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.126, 0.092]} />
        <meshStandardMaterial color="#1c1e21" roughness={0.55} />
      </mesh>

      <group position={[0, 0.056, 0.054]} rotation={[0, -0.45, 0]}>
        <mesh>
          <cylinderGeometry args={[0.029, 0.031, 0.014, 18]} />
          <meshStandardMaterial color="#111315" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.008, 0]}>
          <boxGeometry args={[0.008, 0.012, 0.052]} />
          <meshStandardMaterial color="#1f2937" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.0145, -0.02]}>
          <boxGeometry args={[0.004, 0.002, 0.009]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      </group>

      <mesh position={[-0.042, 0.0496, 0.086]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.034, 0.014]} />
        <meshStandardMaterial color="#1d4ed8" roughness={0.4} />
      </mesh>

      {spec.terminals.map((term) => (
        <TerminalSocket
          key={term.id}
          instrumentId={instrumentId}
          terminalId={term.id}
          shortLabel={term.shortLabel}
          label={term.label}
          position={term.localPos}
          labelOffset={term.labelOffset}
          socketColor={term.socketColor}
          selectedTerminal={selectedTerminal}
          onSelectTerminal={onSelectTerminal}
          onHoverTerminal={onHoverTerminal}
          showLabels={showLabels}
        />
      ))}
    </group>
  );
}
