import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import TerminalSocket from './TerminalSocket.jsx';

/**
 * 12 — Bobine PHYWE 06516.00 — 3600 spires (max. 0,2 A • 150 Ω • 0,5 H)
 * Dimensions réalistes en mètres : 0,126 m (L) × 0,094 m (H) × 0,092 m (P).
 * La base repose exactement à y = 0.
 */
export const BOBINE_3600_SPEC = {
  id: 'bobine_3600',
  modelCode: '12',
  name: 'Bobine PHYWE 3600 spires (06516.00)',
  shortName: 'Bobine 3600 sp.',
  category: 'load',
  specs: '3600 Wdg. • max. 0,2 A • 150 Ω • 0,5 H • PHYWE 06516.00',
  footprint: { width: 0.13, depth: 0.1 },
  defaultPosition: [0.04, 0, 0.24],
  terminals: [
    {
      id: 'L1',
      label: 'Bobine 3600 sp. — Borne L1',
      shortLabel: 'L1',
      color: '#4b5563',
      socketColor: '#64748b',
      localPos: [-0.036, 0.047, 0.05],
    },
    {
      id: 'L2',
      label: 'Bobine 3600 sp. — Borne L2',
      shortLabel: 'L2',
      color: '#4b5563',
      socketColor: '#64748b',
      localPos: [0.036, 0.047, 0.05],
    },
  ],
};

function createPhywe3600FaceTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  // Classic PHYWE medium grey molded housing
  ctx.fillStyle = '#8e9397';
  ctx.fillRect(0, 0, 512, 384);

  // Top & bottom dark ventilation slots matching photo
  ctx.fillStyle = '#181a1c';
  ctx.fillRect(28, 22, 456, 12);
  ctx.fillRect(28, 350, 456, 12);

  // Subtle molded outer frame
  ctx.strokeStyle = '#73787c';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 376);

  // PHYWE 06516.00 header
  ctx.fillStyle = '#1a1c1e';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PHYWE  06516.00', 256, 84);

  ctx.font = '600 20px sans-serif';
  ctx.fillText('MADE IN GERMANY', 256, 114);

  // Three circular socket bezel rings (L1 left, center tap, L2 right)
  [106, 256, 406].forEach((cx) => {
    ctx.beginPath();
    ctx.arc(cx, 192, 28, 0, Math.PI * 2);
    ctx.strokeStyle = '#62676b';
    ctx.lineWidth = 4;
    ctx.stroke();
  });

  // Bottom electrical ratings matching photo verbatim
  ctx.fillStyle = '#141618';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('3600 Wdg.', 256, 286);

  ctx.font = '600 26px sans-serif';
  ctx.fillText('max. 0.2A   150 Ω   0.5 H', 256, 326);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function BobinePhywe3600({
  instrumentId = BOBINE_3600_SPEC.id,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const faceTex = useMemo(() => createPhywe3600FaceTexture(), []);

  useEffect(() => {
    return () => {
      if (faceTex) faceTex.dispose();
    };
  }, [faceTex]);

  // Cooling vent notches along top & bottom edges
  const ventPositions = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 12; i++) {
      arr.push(-0.052 + i * 0.00945);
    }
    return arr;
  }, []);

  return (
    <group name="instrument-bobine-phywe-3600">
      {/* Main grey molded PHYWE casing sitting at y = 0 */}
      <mesh position={[0, 0.047, 0]}>
        <boxGeometry args={[0.126, 0.094, 0.092]} />
        <meshStandardMaterial color="#8c9195" roughness={0.48} metalness={0.08} />
      </mesh>

      {/* Top & bottom ventilation slots (dark recessed strips) */}
      {ventPositions.map((x, idx) => (
        <group key={idx} position={[x, 0, 0]}>
          <mesh position={[0, 0.0945, 0]}>
            <boxGeometry args={[0.0045, 0.002, 0.082]} />
            <meshStandardMaterial color="#27272a" roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Left & right side copper coil windings + square core channel collar */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.0635, 0.047, 0]}>
          {/* Dark copper winding visible through side aperture */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.036, 0.036, 0.004, 16]} />
            <meshStandardMaterial color="#9a3412" roughness={0.38} metalness={0.55} />
          </mesh>
          {/* Protruding grey square core collar */}
          <mesh position={[side * 0.003, 0, 0]}>
            <boxGeometry args={[0.008, 0.048, 0.048]} />
            <meshStandardMaterial color="#7e8488" roughness={0.46} metalness={0.08} />
          </mesh>
          {/* Dark central hollow square aperture for laminated U-core */}
          <mesh position={[side * 0.0075, 0, 0]}>
            <boxGeometry args={[0.002, 0.034, 0.034]} />
            <meshStandardMaterial color="#18181b" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Front printed PHYWE 06516.00 faceplate */}
      <mesh position={[0, 0.047, 0.0465]}>
        <planeGeometry args={[0.122, 0.09]} />
        <meshStandardMaterial
          map={faceTex || undefined}
          color={faceTex ? '#ffffff' : '#8e9397'}
          roughness={0.45}
        />
      </mesh>

      {/* Visual-only middle recessed 4mm tap socket (matches the 3-socket photo while exposing L1 & L2) */}
      <group position={[0, 0.047, 0.048]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.0085, 0.0095, 0.008, 14]} />
          <meshStandardMaterial color="#71767a" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.0045, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 0.002, 12]} />
          <meshStandardMaterial color="#d4d4d8" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* Interactive 4mm Banana Terminals: L1 (left) and L2 (right) */}
      {BOBINE_3600_SPEC.terminals.map((term) => (
        <TerminalSocket
          key={term.id}
          instrumentId={instrumentId}
          terminalId={term.id}
          shortLabel={term.shortLabel}
          label={term.label}
          position={term.localPos}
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
