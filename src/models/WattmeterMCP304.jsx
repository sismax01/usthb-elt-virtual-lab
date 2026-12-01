import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import TerminalSocket from './TerminalSocket.jsx';
import { getWattmeterDialTexture } from './dialTextures.js';
import { INSTRUMENT_CATALOG } from '../montages/instrumentCatalog.js';

export default function WattmeterMCP304({
  needleValue = 0,
  instrumentId = 'wattmeter',
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
  onZoomInstrument,
}) {
  const needleRef = useRef();
  const dialTex = useMemo(() => getWattmeterDialTexture(), []);
  const spec = INSTRUMENT_CATALOG.wattmeter;

  useFrame((state, delta) => {
    if (!needleRef.current) return;
    const clamped = Math.max(-0.08, Math.min(1.06, needleValue));
    const targetRotY = (0.5 - clamped) * 1.12;
    const diff = targetRotY - needleRef.current.rotation.y;
    if (Math.abs(diff) > 0.001) {
      state.invalidate();
      needleRef.current.rotation.y += diff * Math.min(1, delta * 9);
    }
  });

  return (
    <group name="instrument-wattmeter-mcp-ms304" onDoubleClick={(e) => { e.stopPropagation(); if (onZoomInstrument) onZoomInstrument(instrumentId); }}>
      <mesh position={[0, 0.025, 0]}>
        <boxGeometry args={[0.156, 0.05, 0.224]} />
        <meshStandardMaterial color="#dfa024" roughness={0.55} metalness={0.05} />
      </mesh>

      {[
        [-0.074, 0.026, -0.106],
        [0.074, 0.026, -0.106],
        [-0.074, 0.026, 0.106],
        [0.074, 0.026, 0.106],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.014, 0.015, 0.054, 12]} />
          <meshStandardMaterial color="#d4931d" roughness={0.62} />
        </mesh>
      ))}

      <mesh position={[0, 0.051, -0.042]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.132, 0.092]} />
        <meshStandardMaterial map={dialTex} roughness={0.34} />
      </mesh>

      <group ref={needleRef} position={[0, 0.0535, 0.002]}>
        <mesh position={[0, 0, -0.038]}>
          <boxGeometry args={[0.0018, 0.0012, 0.076]} />
          <meshStandardMaterial color="#111827" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.001, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 0.003, 12]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
      </group>

      {/* Lightweight acrylic window */}
      <mesh position={[0, 0.056, -0.042]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.134, 0.094]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.14} roughness={0.12} />
      </mesh>

      <mesh position={[0, 0.051, 0.056]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.134, 0.096]} />
        <meshStandardMaterial color="#1b1d20" roughness={0.52} />
      </mesh>

      <group position={[0, 0.058, 0.054]} rotation={[0, -1.05, 0]}>
        <mesh>
          <cylinderGeometry args={[0.03, 0.032, 0.014, 18]} />
          <meshStandardMaterial color="#111315" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.008, 0]}>
          <boxGeometry args={[0.009, 0.012, 0.054]} />
          <meshStandardMaterial color="#1f2937" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.0145, -0.021]}>
          <boxGeometry args={[0.004, 0.002, 0.009]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      </group>

      <mesh position={[-0.044, 0.0516, 0.09]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.036, 0.014]} />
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
