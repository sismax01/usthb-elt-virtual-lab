import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import TerminalSocket from './TerminalSocket.jsx';

/**
 * 11 — Condensateur 8 µF (Boîtier pont en Plexiglas fumé marron avec 2 bornes rouges)
 * Dimensions réalistes en mètres : 0,200 m (L) × 0,056 m (H) × 0,150 m (P).
 * Les deux pieds latéraux en Plexiglas reposent exactement à y = 0.
 */
export const CONDENSATEUR_8UF_SPEC = {
  id: 'condensateur_8uf',
  modelCode: '11',
  name: 'Condensateur 8 µF (Plexiglas fumé)',
  shortName: 'Condensateur 8 µF',
  category: 'load',
  specs: '8 µF • Non polarisé AC • Support Plexiglas fumé • 2 bornes 4 mm',
  footprint: { width: 0.21, depth: 0.16 },
  defaultPosition: [0.32, 0, 0.24],
  terminals: [
    {
      id: 'C1',
      label: 'Condensateur 8 µF — Borne C1',
      shortLabel: 'C1',
      color: '#dc2626',
      socketColor: '#dc2626',
      localPos: [-0.056, 0.062, 0.044],
    },
    {
      id: 'C2',
      label: 'Condensateur 8 µF — Borne C2',
      shortLabel: 'C2',
      color: '#dc2626',
      socketColor: '#dc2626',
      localPos: [0.022, 0.062, 0.036],
    },
  ],
};

function createValueLabelTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  // Off-white paper adhesive label
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 256, 96);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 92);

  // Red handwritten-style "8 µF" matching photo
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 46px "Comic Sans MS", cursive, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('8 µF', 128, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSymbolStickerTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);

  // Red top and bottom border stripes matching photo
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(4, 8, 120, 10);
  ctx.fillRect(4, 110, 120, 10);

  // Red capacitor / index mark in center
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(22, 64);
  ctx.lineTo(54, 64);
  ctx.moveTo(54, 38);
  ctx.lineTo(54, 90);
  ctx.moveTo(74, 38);
  ctx.lineTo(74, 90);
  ctx.moveTo(74, 64);
  ctx.lineTo(106, 64);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function Condensateur8uF({
  instrumentId = CONDENSATEUR_8UF_SPEC.id,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const valueTex = useMemo(() => createValueLabelTexture(), []);
  const symbolTex = useMemo(() => createSymbolStickerTexture(), []);

  useEffect(() => {
    return () => {
      if (valueTex) valueTex.dispose();
      if (symbolTex) symbolTex.dispose();
    };
  }, [valueTex, symbolTex]);

  return (
    <group name="instrument-condensateur-8uf">
      {/* Internal cylindrical AC motor/lab capacitor mounted underneath the smoked Plexiglas */}
      <group position={[-0.014, 0.028, -0.008]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.088, 16]} />
          <meshStandardMaterial color="#27272a" roughness={0.48} metalness={0.3} />
        </mesh>
        {/* Front & rear capacitor end caps */}
        <mesh position={[0, 0, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.019, 0.019, 0.004, 14]} />
          <meshStandardMaterial color="#18181b" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, -0.045]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.019, 0.019, 0.004, 14]} />
          <meshStandardMaterial color="#52525b" roughness={0.35} metalness={0.65} />
        </mesh>
      </group>

      {/* Internal black connecting leads from capacitor body to C1 and C2 */}
      <mesh position={[-0.036, 0.043, 0.032]} rotation={[0, -0.68, 0]}>
        <boxGeometry args={[0.048, 0.004, 0.004]} />
        <meshStandardMaterial color="#111827" roughness={0.7} />
      </mesh>
      <mesh position={[0.005, 0.043, 0.03]} rotation={[0, 0.35, 0]}>
        <boxGeometry args={[0.04, 0.004, 0.004]} />
        <meshStandardMaterial color="#111827" roughness={0.7} />
      </mesh>

      {/* Inverted-U smoked translucent amber-brown Plexiglas housing */}
      {/* Top plate */}
      <mesh position={[0, 0.052, 0]}>
        <boxGeometry args={[0.2, 0.006, 0.15]} />
        <meshStandardMaterial
          color="#4b3621"
          transparent
          opacity={0.74}
          roughness={0.18}
          metalness={0.08}
        />
      </mesh>
      {/* Left downward bent leg sitting on y = 0 */}
      <mesh position={[-0.097, 0.026, 0]}>
        <boxGeometry args={[0.006, 0.052, 0.15]} />
        <meshStandardMaterial
          color="#3f2d1b"
          transparent
          opacity={0.82}
          roughness={0.2}
          metalness={0.08}
        />
      </mesh>
      {/* Right downward bent leg sitting on y = 0 */}
      <mesh position={[0.097, 0.026, 0]}>
        <boxGeometry args={[0.006, 0.052, 0.15]} />
        <meshStandardMaterial
          color="#3f2d1b"
          transparent
          opacity={0.82}
          roughness={0.2}
          metalness={0.08}
        />
      </mesh>

      {/* Small drilled mounting holes / rings visible on the Plexiglas top */}
      {[
        [-0.072, 0.0554, -0.054],
        [0.012, 0.0554, -0.056],
        [0.068, 0.0554, -0.054],
        [0.044, 0.0554, -0.006],
        [0.052, 0.0554, 0.046],
        [0.078, 0.0554, 0.046],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.003, 0.0055, 12]} />
          <meshStandardMaterial color="#271c12" roughness={0.5} />
        </mesh>
      ))}

      {/* White rectangular "8 µF" label on top */}
      <mesh position={[-0.014, 0.0556, -0.012]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.078, 0.03]} />
        <meshStandardMaterial
          map={valueTex || undefined}
          color={valueTex ? '#ffffff' : '#f1f5f9'}
          roughness={0.45}
        />
      </mesh>

      {/* Small square white/red symbol sticker between the two red banana terminals */}
      <mesh position={[-0.016, 0.0556, 0.042]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.026, 0.024]} />
        <meshStandardMaterial
          map={symbolTex || undefined}
          color={symbolTex ? '#ffffff' : '#f8fafc'}
          roughness={0.45}
        />
      </mesh>

      {/* Two bright red 4mm banana sockets pointing UP: C1, C2 */}
      {CONDENSATEUR_8UF_SPEC.terminals.map((term) => (
        <TerminalSocket
          key={term.id}
          instrumentId={instrumentId}
          terminalId={term.id}
          shortLabel={term.shortLabel}
          label={term.label}
          position={term.localPos}
          rotation={[0, 0, 0]}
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
