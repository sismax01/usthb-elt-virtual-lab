import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import TerminalSocket from './TerminalSocket.jsx';

/**
 * 15 — Transformateur Monophasé 220 V / 24 V (Boîtier métallique gris sur pieds caoutchouc)
 * Dimensions réalistes en mètres : 0,184 m (L) × 0,164 m (H) × 0,184 m (P).
 * Les 4 pieds en caoutchouc orange-brun reposent exactement à y = 0.
 */
export const TRANSFORMATEUR_MONO_SPEC = {
  id: 'transformateur_mono',
  modelCode: '15',
  name: 'Transformateur Monophasé 220V / 24V',
  shortName: 'Transfo 220/24V',
  category: 'load',
  specs: 'Primaire 220 V~ • Secondaire 24 V~ • 50 Hz • Borne de terre PE',
  footprint: { width: 0.19, depth: 0.19 },
  defaultPosition: [-0.36, 0, 0.04],
  terminals: [
    {
      id: 'S1',
      label: 'Transfo Secondaire 24V — S1',
      shortLabel: 'S1',
      color: '#1f2937',
      socketColor: '#111827',
      localPos: [-0.056, 0.094, 0.094],
    },
    {
      id: 'S2',
      label: 'Transfo Secondaire 24V — S2',
      shortLabel: 'S2',
      color: '#1f2937',
      socketColor: '#111827',
      localPos: [-0.028, 0.094, 0.094],
    },
    {
      id: 'P1',
      label: 'Transfo Primaire 220V — P1',
      shortLabel: 'P1',
      color: '#1f2937',
      socketColor: '#111827',
      localPos: [0.012, 0.094, 0.094],
    },
    {
      id: 'P2',
      label: 'Transfo Primaire 220V — P2',
      shortLabel: 'P2',
      color: '#1f2937',
      socketColor: '#111827',
      localPos: [0.04, 0.094, 0.094],
    },
  ],
};

function createFrontPanelTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  // Industrial light-grey painted sheet metal
  ctx.fillStyle = '#a3a8ab';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle bevel border
  ctx.strokeStyle = '#7c8286';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 378);

  // White label "S 24V" above left terminal pair (S1, S2)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(72, 46, 126, 46);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 46, 126, 46);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S 24V', 135, 70);

  // White label "P 220V" above right terminal pair (P1, P2)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(262, 46, 134, 46);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(262, 46, 134, 46);
  ctx.fillStyle = '#0f172a';
  ctx.fillText('P 220V', 329, 70);

  // Yellow square protective earth sticker on far right
  ctx.fillStyle = '#eab308';
  ctx.fillRect(422, 30, 74, 74);
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(459, 67, 26, 0, Math.PI * 2);
  ctx.stroke();

  // Earth symbol inside circle
  ctx.beginPath();
  ctx.moveTo(459, 48);
  ctx.lineTo(459, 68);
  ctx.moveTo(442, 68);
  ctx.lineTo(476, 68);
  ctx.moveTo(448, 76);
  ctx.lineTo(470, 76);
  ctx.moveTo(454, 84);
  ctx.lineTo(464, 84);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTopNameplateTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Dark metallic CE nameplate on top lid matching photo
  ctx.fillStyle = '#1f2328';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TRANSFO MONOPHASÉ', 14, 28);

  ctx.font = '14px monospace';
  ctx.fillText('PRI : 220 V~  50/60 Hz', 14, 56);
  ctx.fillText('SEC :  24 V~  160 VA', 14, 80);
  ctx.fillText('IEC 61558 • Cl. I', 14, 106);

  // CE mark on right
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('CE', 240, 104);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function TransformateurMono({
  instrumentId = TRANSFORMATEUR_MONO_SPEC.id,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const frontTex = useMemo(() => createFrontPanelTexture(), []);
  const nameplateTex = useMemo(() => createTopNameplateTexture(), []);

  useEffect(() => {
    return () => {
      if (frontTex) frontTex.dispose();
      if (nameplateTex) nameplateTex.dispose();
    };
  }, [frontTex, nameplateTex]);

  return (
    <group name="instrument-transformateur-mono">
      {/* Four orange-brown rubber feet resting cleanly at y = 0 */}
      {[
        [-0.066, 0.005, 0.066],
        [0.066, 0.005, 0.066],
        [-0.066, 0.005, -0.066],
        [0.066, 0.005, -0.066],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.014, 0.015, 0.01, 14]} />
          <meshStandardMaterial color="#b45309" roughness={0.65} />
        </mesh>
      ))}

      {/* Bottom folded steel base tray */}
      <mesh position={[0, 0.017, 0]}>
        <boxGeometry args={[0.18, 0.014, 0.18]} />
        <meshStandardMaterial color="#969c9f" roughness={0.46} metalness={0.32} />
      </mesh>

      {/* Main grey sheet-metal transformer enclosure */}
      <mesh position={[0, 0.084, 0]}>
        <boxGeometry args={[0.174, 0.128, 0.174]} />
        <meshStandardMaterial color="#a3a8ab" roughness={0.44} metalness={0.28} />
      </mesh>

      {/* Slightly overhanging folded top lid */}
      <mesh position={[0, 0.154, 0]}>
        <boxGeometry args={[0.184, 0.02, 0.184]} />
        <meshStandardMaterial color="#9ca2a6" roughness={0.42} metalness={0.3} />
      </mesh>

      {/* Top technical nameplate */}
      <mesh position={[0, 0.1645, -0.012]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.088, 0.044]} />
        <meshStandardMaterial
          map={nameplateTex || undefined}
          color={nameplateTex ? '#ffffff' : '#1f2328'}
          roughness={0.38}
          metalness={0.35}
        />
      </mesh>

      {/* Front panel with S 24V, P 220V, and yellow PE earth sticker */}
      <mesh position={[0, 0.084, 0.0875]}>
        <planeGeometry args={[0.172, 0.124]} />
        <meshStandardMaterial
          map={frontTex || undefined}
          color={frontTex ? '#ffffff' : '#a3a8ab'}
          roughness={0.45}
          metalness={0.22}
        />
      </mesh>

      {/* Brass threaded earth/ground stud underneath the yellow PE sticker */}
      <group position={[0.068, 0.095, 0.096]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh position={[0, -0.005, 0]}>
          <cylinderGeometry args={[0.0065, 0.0065, 0.005, 12]} />
          <meshStandardMaterial color="#b48a2c" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.004, 0]}>
          <cylinderGeometry args={[0.0032, 0.0032, 0.016, 12]} />
          <meshStandardMaterial color="#c89d3c" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* Interactive 4mm Banana Terminals: S1, S2 (Secondaire 24V) & P1, P2 (Primaire 220V) */}
      {TRANSFORMATEUR_MONO_SPEC.terminals.map((term) => (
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
