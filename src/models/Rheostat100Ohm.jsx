import React, { useMemo } from 'react';
import TerminalSocket from './TerminalSocket.jsx';
import { getRheostatFrontTexture } from './dialTextures.js';
import { INSTRUMENT_CATALOG } from '../montages/instrumentCatalog.js';

/**
 * 09 — Rhéostat 100 Ω / 1,8 A (Boîtier métallique ventilé à curseur)
 * Opposite-end active poles: E (Red slider) on front endplate, S (Black fixed) on rear endplate!
 */
export default function Rheostat100Ohm({
  instrumentId = 'rheostat',
  resistance = 100,
  overloaded = false,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const frontTex = useMemo(() => getRheostatFrontTexture(), []);
  const spec = INSTRUMENT_CATALOG.rheostat;

  const sliderZ = -0.15 + ((resistance - 10) / 90) * 0.3;

  const finPositions = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 12; i++) {
      arr.push(-0.185 + i * 0.0335);
    }
    return arr;
  }, []);

  return (
    <group name="instrument-rheostat-100ohm">
      <mesh position={[0, 0.068, 0]}>
        <boxGeometry args={[0.12, 0.118, 0.415]} />
        <meshStandardMaterial
          color="#52525b"
          emissive={overloaded ? '#dc2626' : '#000000'}
          emissiveIntensity={overloaded ? 0.65 : 0}
          roughness={0.62}
          metalness={0.35}
        />
      </mesh>

      {finPositions.map((z, idx) => (
        <group key={idx} position={[0, 0.068, z]}>
          <mesh position={[-0.065, 0, 0]}>
            <boxGeometry args={[0.01, 0.126, 0.012]} />
            <meshStandardMaterial color="#b5babd" roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[0.065, 0, 0]}>
            <boxGeometry args={[0.01, 0.126, 0.012]} />
            <meshStandardMaterial color="#b5babd" roughness={0.42} metalness={0.55} />
          </mesh>
        </group>
      ))}

      <mesh position={[-0.044, 0.132, 0]}>
        <boxGeometry args={[0.046, 0.008, 0.426]} />
        <meshStandardMaterial color="#c4c9cc" roughness={0.38} metalness={0.58} />
      </mesh>
      <mesh position={[0.044, 0.132, 0]}>
        <boxGeometry args={[0.046, 0.008, 0.426]} />
        <meshStandardMaterial color="#c4c9cc" roughness={0.38} metalness={0.58} />
      </mesh>

      <mesh position={[0, 0.134, 0]}>
        <boxGeometry args={[0.036, 0.012, 0.418]} />
        <meshStandardMaterial color="#5a3136" roughness={0.48} metalness={0.12} />
      </mesh>

      <group position={[0, 0.152, sliderZ]}>
        <mesh>
          <boxGeometry args={[0.044, 0.026, 0.052]} />
          <meshStandardMaterial color="#1f2326" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.014, 0]}>
          <boxGeometry args={[0.032, 0.006, 0.036]} />
          <meshStandardMaterial color="#374151" roughness={0.5} />
        </mesh>
      </group>

      {/* Rear & Front dark-grey steel end plates */}
      <mesh position={[0, 0.072, -0.218]}>
        <boxGeometry args={[0.142, 0.144, 0.012]} />
        <meshStandardMaterial color="#45484a" roughness={0.52} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.072, 0.218]}>
        <boxGeometry args={[0.142, 0.144, 0.012]} />
        <meshStandardMaterial color="#45484a" roughness={0.52} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.072, 0.2245]}>
        <planeGeometry args={[0.136, 0.136]} />
        <meshStandardMaterial map={frontTex} roughness={0.5} />
      </mesh>

      {/* Opposite-end Banana Terminals: E (front), S (rear), PE (front) */}
      {spec.terminals.map((term) => (
        <TerminalSocket
          key={term.id}
          instrumentId={instrumentId}
          terminalId={term.id}
          shortLabel={term.shortLabel}
          label={term.label}
          position={term.localPos}
          rotation={[term.localPos[2] < 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0]}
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
