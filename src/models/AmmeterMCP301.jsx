import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import TerminalSocket from './TerminalSocket.jsx';
import { getAmmeterDialTexture, getAmmeterSwitchPanelTexture } from './dialTextures.js';
import { INSTRUMENT_CATALOG } from '../montages/instrumentCatalog.js';

export default function AmmeterMCP301({
  needleValue = 0,
  calibre = 1,
  instrumentId = 'ammeter',
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
  onZoomInstrument,
}) {
  const needleRef = useRef();
  const dialTex = useMemo(() => getAmmeterDialTexture(), []);
  const panelTex = useMemo(() => getAmmeterSwitchPanelTexture(), []);
  const spec = INSTRUMENT_CATALOG.ammeter;

  useFrame((state, delta) => {
    if (!needleRef.current) return;
    const clamped = Math.max(-0.05, Math.min(1.08, needleValue));
    // Exact aspect-corrected needle sweep matching -0.74pi .. -0.26pi on 0.124x0.088 plane
    const canvasAngle = (0.5 - clamped) * (Math.PI * 0.48);
    const targetRotY = Math.atan2(Math.sin(canvasAngle) * 0.8807, Math.cos(canvasAngle));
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
        <meshLambertMaterial color="#dfa024" />
      </mesh>

      {[
        [-0.072, 0.025, -0.102],
        [0.072, 0.025, -0.102],
        [-0.072, 0.025, 0.102],
        [0.072, 0.025, 0.102],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.015, 0.016, 0.052, 12]} />
          <meshLambertMaterial color="#d4931d" />
        </mesh>
      ))}

      <mesh position={[0, 0.049, -0.044]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.124, 0.088]} />
        <meshLambertMaterial map={dialTex} />
      </mesh>

      <group ref={needleRef} position={[0, 0.0515, -0.00352]}>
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
        <meshLambertMaterial color="#ffffff" transparent opacity={0.14} />
      </mesh>

      <mesh position={[0, 0.049, 0.054]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.126, 0.092]} />
        <meshLambertMaterial map={panelTex} />
      </mesh>

      <group
        position={[0, 0.056, 0.054]}
        rotation={[
          0,
          (() => {
            const cals = [0.01, 0.03, 0.1, 0.3, 1, 3, 10];
            const idx = Math.max(0, cals.indexOf(Number(calibre)));
            const t = idx / (cals.length - 1);
            // Pointer points toward -Z at rotY=0; right side (+X) is rotY = -pi/2
            return -Math.PI / 2 - (1.15 - t * 2.3);
          })(),
          0,
        ]}
      >
        <mesh>
          <cylinderGeometry args={[0.021, 0.023, 0.012, 18]} />
          <meshStandardMaterial color="#111315" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.007, 0]}>
          <boxGeometry args={[0.007, 0.010, 0.040]} />
          <meshStandardMaterial color="#1f2937" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.0125, -0.016]}>
          <boxGeometry args={[0.0036, 0.002, 0.008]} />
          <meshLambertMaterial color="#f8fafc" />
        </mesh>
      </group>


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
