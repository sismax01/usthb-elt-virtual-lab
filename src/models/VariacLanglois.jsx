import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import TerminalSocket from './TerminalSocket.jsx';
import { getVariacDialTexture, getVariacPlaqueTexture } from './dialTextures.js';
import { INSTRUMENT_CATALOG } from '../montages/instrumentCatalog.js';

export default function VariacLanglois({
  voltage = 0,
  powerOn = false,
  onTogglePower,
  instrumentId = 'variac',
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const knobRef = useRef();
  const dialTex = useMemo(() => getVariacDialTexture(), []);
  const plaqueTex = useMemo(() => getVariacPlaqueTexture(), []);
  const spec = INSTRUMENT_CATALOG.variac;

  useFrame((state, delta) => {
    if (!knobRef.current) return;
    const frac = Math.max(0, Math.min(1, (Number(voltage) || 0) / 250));
    const targetRotY = -Math.PI * 0.15 - frac * (Math.PI * 1.7);
    const diff = targetRotY - knobRef.current.rotation.y;
    if (Math.abs(diff) > 0.001) {
      state.invalidate();
      knobRef.current.rotation.y += diff * Math.min(1, delta * 12);
    }
  });

  return (
    <group name="instrument-variac-langlois">
      {/* Main cylindrical dark-anthracite housing */}
      <mesh position={[0, 0.085, -0.01]}>
        <cylinderGeometry args={[0.105, 0.108, 0.17, 28]} />
        <meshStandardMaterial color="#2d2f2c" roughness={0.48} metalness={0.4} />
      </mesh>

      {/* Top beveled metallic shoulder ring */}
      <mesh position={[0, 0.174, -0.01]}>
        <cylinderGeometry args={[0.095, 0.105, 0.012, 28]} />
        <meshStandardMaterial color="#343733" roughness={0.42} metalness={0.42} />
      </mesh>

      {/* Graduated 0-250V silver dial plate */}
      <mesh position={[0, 0.181, -0.01]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.088, 28]} />
        <meshLambertMaterial map={dialTex} />
      </mesh>

      {/* Interactive fluted beige/taupe rotary Variac knob */}
      <group ref={knobRef} position={[0, 0.186, -0.01]} rotation={[0, -Math.PI * 0.15, 0]}>
        <mesh position={[0, 0.004, 0]}>
          <cylinderGeometry args={[0.056, 0.058, 0.008, 24]} />
          <meshLambertMaterial color="#d2ccc0" />
        </mesh>
        <mesh position={[0, 0.024, 0]}>
          <cylinderGeometry args={[0.047, 0.049, 0.036, 20]} />
          <meshLambertMaterial color="#c4beae" />
        </mesh>
        <mesh position={[0, 0.009, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.006, 0.012, 3]} />
          <meshLambertMaterial color="#dc2626" />
        </mesh>
      </group>

      {/* Front extruded terminal & switch junction box */}
      <mesh position={[0, 0.082, 0.098]}>
        <boxGeometry args={[0.108, 0.132, 0.072]} />
        <meshLambertMaterial color="#353734" />
      </mesh>

      {/* Yellow Langlois ALT5A specification nameplate */}
      <mesh position={[0, 0.128, 0.135]}>
        <planeGeometry args={[0.096, 0.032]} />
        <meshLambertMaterial map={plaqueTex} />
      </mesh>

      {/* Illuminated red rocker power switch */}
      <group
        position={[0, 0.084, 0.136]}
        onClick={(e) => {
          if (!onTogglePower) return;
          e.stopPropagation();
          onTogglePower();
        }}
        onPointerOver={(e) => {
          if (!onTogglePower) return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          if (!onTogglePower) return;
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh>
          <boxGeometry args={[0.042, 0.03, 0.01]} />
          <meshStandardMaterial color="#111827" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.007]} rotation={[0, powerOn ? -0.22 : 0.22, 0]}>
          <boxGeometry args={[0.032, 0.022, 0.012]} />
          <meshLambertMaterial
            color="#dc2626"
            emissive={powerOn ? '#ef4444' : '#000000'}
            emissiveIntensity={powerOn ? 1.0 : 0}
          />
        </mesh>
      </group>

      {/* Side yellow fuse/earth cap */}
      <mesh position={[0.068, 0.044, 0.095]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0085, 0.0095, 0.032, 12]} />
        <meshLambertMaterial color="#eab308" />
      </mesh>

      {/* Front 4mm Banana Terminals: Ph & N */}
      {spec.terminals.map((term) => (
        <TerminalSocket
          key={term.id}
          instrumentId={instrumentId}
          terminalId={term.id}
          shortLabel={term.shortLabel}
          label={term.label}
          position={term.localPos}
          labelOffset={term.labelOffset}
          rotation={[Math.PI / 2, 0, 0]}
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
