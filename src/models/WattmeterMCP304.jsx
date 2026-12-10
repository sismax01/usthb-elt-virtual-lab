import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import TerminalSocket from './TerminalSocket.jsx';
import { getWattmeterDialTexture, getWattmeterSwitchPanelTexture } from './dialTextures.js';
import { INSTRUMENT_CATALOG } from '../montages/instrumentCatalog.js';

export default function WattmeterMCP304({
  needleValue = 0,
  calibre = { cI: 1, cU: 60 },
  instrumentId = 'wattmeter',
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
  onZoomInstrument,
}) {
  const needleRef = useRef();
  const dialTex = useMemo(() => getWattmeterDialTexture(), []);
  const panelTex = useMemo(() => getWattmeterSwitchPanelTexture(), []);
  const spec = INSTRUMENT_CATALOG.wattmeter;

  useFrame((state, delta) => {
    if (!needleRef.current) return;
    const clamped = Math.max(-0.08, Math.min(1.06, needleValue));
    // Exact aspect-corrected needle sweep matching -0.74pi .. -0.26pi on 0.132x0.092 plane
    const canvasAngle = (0.5 - clamped) * (Math.PI * 0.48);
    const targetRotY = Math.atan2(Math.sin(canvasAngle) * 0.8967, Math.cos(canvasAngle));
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
        <meshLambertMaterial color="#dfa024" />
      </mesh>

      {[
        [-0.074, 0.026, -0.106],
        [0.074, 0.026, -0.106],
        [-0.074, 0.026, 0.106],
        [0.074, 0.026, 0.106],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.014, 0.015, 0.054, 12]} />
          <meshLambertMaterial color="#d4931d" />
        </mesh>
      ))}

      <mesh position={[0, 0.051, -0.042]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.132, 0.092]} />
        <meshLambertMaterial map={dialTex} />
      </mesh>

      <group ref={needleRef} position={[0, 0.0535, 0.00216]}>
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
        <meshLambertMaterial color="#ffffff" transparent opacity={0.14} />
      </mesh>

      <mesh position={[0, 0.051, 0.056]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.134, 0.096]} />
        <meshLambertMaterial map={panelTex} />
      </mesh>

      <group
        position={[0, 0.058, 0.054]}
        rotation={[
          0,
          (() => {
            const cI = typeof calibre === 'object' && calibre ? Number(calibre.cI) : 1;
            const cU = typeof calibre === 'object' && calibre ? Number(calibre.cU) : 60;
            const volts = [60, 120, 240, 480];
            const vIdx = Math.max(0, volts.indexOf(cU));
            const t = vIdx / (volts.length - 1);
            const sideAngle = 0.9 - t * 1.8;
            return cI === 0.5 ? Math.PI / 2 + sideAngle : -Math.PI / 2 - sideAngle;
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
