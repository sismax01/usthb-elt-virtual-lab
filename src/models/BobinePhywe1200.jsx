import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import TerminalSocket from './TerminalSocket.jsx';

/**
 * 13 — Bobine PHYWE 06515.00 — 1200 spires (max. 1 A • 12 Ω • 35 mH)
 * Dimensions réalistes en mètres : 0,086 m (L) × 0,096 m (H) × 0,096 m (P).
 * La base repose exactement à y = 0.
 */
export const BOBINE_1200_SPEC = {
  id: 'bobine_1200',
  modelCode: '13',
  name: 'Bobine PHYWE 1200 spires (06515.00)',
  shortName: 'Bobine 1200 sp.',
  category: 'load',
  specs: '1200 Wdg. • max. 1 A • 12 Ω • 35 mH • PHYWE 06515.00',
  footprint: { width: 0.095, depth: 0.1 },
  defaultPosition: [0.22, 0, 0.24],
  terminals: [
    {
      id: 'L1',
      label: 'Bobine 1200 sp. — Borne L1',
      shortLabel: 'L1',
      color: '#4b5563',
      socketColor: '#64748b',
      localPos: [-0.019, 0.048, 0.052],
    },
    {
      id: 'L2',
      label: 'Bobine 1200 sp. — Borne L2',
      shortLabel: 'L2',
      color: '#4b5563',
      socketColor: '#64748b',
      localPos: [0.019, 0.048, 0.052],
    },
  ],
};

function createPhywe1200FaceTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');

  // Classic PHYWE grey plastic housing
  ctx.fillStyle = '#8b9196';
  ctx.fillRect(0, 0, 384, 420);

  // Subtle molded outer edge
  ctx.strokeStyle = '#70767b';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 376, 412);

  // Top & bottom vent notch bars
  ctx.fillStyle = '#202225';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(28 + i * 44, 10, 20, 28);
    ctx.fillRect(28 + i * 44, 388, 20, 22);
  }

  // PHYWE 06515.00 text matching photo verbatim
  ctx.fillStyle = '#181a1c';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PHYWE®', 192, 88);

  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('06515.00', 192, 126);

  ctx.font = '600 18px sans-serif';
  ctx.fillText('MADE IN GERMANY', 192, 152);

  // Two circular recessed socket rings
  [112, 272].forEach((cx) => {
    ctx.beginPath();
    ctx.arc(cx, 214, 28, 0, Math.PI * 2);
    ctx.strokeStyle = '#5e6469';
    ctx.lineWidth = 4;
    ctx.stroke();
  });

  // Bottom electrical ratings matching photo verbatim
  ctx.fillStyle = '#141618';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('1200 Wdg.', 192, 316);

  ctx.font = '600 24px sans-serif';
  ctx.fillText('max. 1A   12 Ω   35 mH', 192, 356);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWarningStickerTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#8b9196';
  ctx.fillRect(0, 0, 128, 128);

  // Yellow high-voltage warning triangle (visible on top in photo)
  ctx.beginPath();
  ctx.moveTo(64, 16);
  ctx.lineTo(114, 108);
  ctx.lineTo(14, 108);
  ctx.closePath();
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();

  // Lightning bolt
  ctx.beginPath();
  ctx.moveTo(68, 42);
  ctx.lineTo(52, 72);
  ctx.lineTo(66, 72);
  ctx.lineTo(58, 98);
  ctx.lineTo(78, 64);
  ctx.lineTo(64, 64);
  ctx.closePath();
  ctx.fillStyle = '#18181b';
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function BobinePhywe1200({
  instrumentId = BOBINE_1200_SPEC.id,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const faceTex = useMemo(() => createPhywe1200FaceTexture(), []);
  const warningTex = useMemo(() => createWarningStickerTexture(), []);

  useEffect(() => {
    return () => {
      if (faceTex) faceTex.dispose();
      if (warningTex) warningTex.dispose();
    };
  }, [faceTex, warningTex]);

  return (
    <group name="instrument-bobine-phywe-1200">
      {/* Main grey molded PHYWE 1200-turn cube casing sitting at y = 0 */}
      <mesh position={[0, 0.048, 0]}>
        <boxGeometry args={[0.086, 0.096, 0.096]} />
        <meshStandardMaterial color="#8a9095" roughness={0.48} metalness={0.08} />
      </mesh>

      {/* Top yellow electrical warning sticker */}
      <mesh position={[0, 0.0965, -0.008]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.036, 0.036]} />
        <meshStandardMaterial
          map={warningTex || undefined}
          color={warningTex ? '#ffffff' : '#facc15'}
          roughness={0.42}
        />
      </mesh>

      {/* Left & right open side windows showing copper windings and hollow square core collar */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.0435, 0.048, 0]}>
          {/* Exposed enameled copper winding */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.038, 0.038, 0.005, 16]} />
            <meshStandardMaterial color="#9a3412" roughness={0.36} metalness={0.58} />
          </mesh>
          {/* Protruding grey square bobbin collar */}
          <mesh position={[side * 0.003, 0, 0]}>
            <boxGeometry args={[0.009, 0.052, 0.052]} />
            <meshStandardMaterial color="#7d8388" roughness={0.46} metalness={0.08} />
          </mesh>
          {/* Deep dark hollow square core tunnel */}
          <mesh position={[side * 0.008, 0, 0]}>
            <boxGeometry args={[0.002, 0.036, 0.036]} />
            <meshStandardMaterial color="#18181b" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Front printed PHYWE 06515.00 faceplate */}
      <mesh position={[0, 0.048, 0.0485]}>
        <planeGeometry args={[0.082, 0.092]} />
        <meshStandardMaterial
          map={faceTex || undefined}
          color={faceTex ? '#ffffff' : '#8b9196'}
          roughness={0.46}
        />
      </mesh>

      {/* Interactive 4mm Banana Terminals: L1 (left) and L2 (right) */}
      {BOBINE_1200_SPEC.terminals.map((term) => (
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
