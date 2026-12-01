import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import TerminalSocket from './TerminalSocket.jsx';

/**
 * 14 — Bobine à noyau de fer feuilleté (Inductance de puissance sur socle acier)
 * Dimensions réalistes en mètres : 0,190 m (L) × 0,148 m (H) × 0,190 m (P).
 * La plaque de base en acier repose exactement à y = 0.
 */
export const BOBINE_NOYAU_FER_SPEC = {
  id: 'bobine_noyau_fer',
  modelCode: '14',
  name: 'Bobine à Noyau de Fer (Inductance)',
  shortName: 'Inductance Fer',
  category: 'load',
  specs: 'Inductance à noyau de fer feuilleté • Bobinage isolé ambre • 2 bornes rouges',
  footprint: { width: 0.2, depth: 0.2 },
  defaultPosition: [0.36, 0, 0.08],
  terminals: [
    {
      id: 'L1',
      label: 'Bobine Noyau Fer — Borne L1',
      shortLabel: 'L1',
      color: '#dc2626',
      socketColor: '#dc2626',
      localPos: [-0.017, 0.13, 0.072],
    },
    {
      id: 'L2',
      label: 'Bobine Noyau Fer — Borne L2',
      shortLabel: 'L2',
      color: '#dc2626',
      socketColor: '#dc2626',
      localPos: [0.017, 0.13, 0.072],
    },
  ],
};

function createLaminationTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Brushed silicon-steel grey base
  ctx.fillStyle = '#60656b';
  ctx.fillRect(0, 0, 256, 256);

  // Fine vertical stacked lamination sheet lines
  for (let x = 0; x < 256; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? '#4d5258' : '#737980';
    ctx.fillRect(x, 0, 2, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAmberTapeTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Rich amber/honey Kapton insulating tape wrap
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#c2741c');
  grad.addColorStop(0.35, '#a85f12');
  grad.addColorStop(0.65, '#c97c24');
  grad.addColorStop(1, '#9a5410');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal overlapping tape seams matching photo
  ctx.strokeStyle = 'rgba(72, 34, 6, 0.45)';
  ctx.lineWidth = 4;
  [52, 108, 166, 218].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  });

  // Subtle glossy highlight bands
  ctx.fillStyle = 'rgba(255, 228, 178, 0.16)';
  ctx.fillRect(0, 18, 256, 14);
  ctx.fillRect(0, 122, 256, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function BobineNoyauFer({
  instrumentId = BOBINE_NOYAU_FER_SPEC.id,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const ironTex = useMemo(() => createLaminationTexture(), []);
  const tapeTex = useMemo(() => createAmberTapeTexture(), []);

  useEffect(() => {
    return () => {
      if (ironTex) ironTex.dispose();
      if (tapeTex) tapeTex.dispose();
    };
  }, [ironTex, tapeTex]);

  return (
    <group name="instrument-bobine-noyau-fer">
      {/* Square brushed grey steel base plate sitting at y = 0 */}
      <mesh position={[0, 0.004, 0]}>
        <boxGeometry args={[0.19, 0.008, 0.19]} />
        <meshStandardMaterial color="#6b7280" metalness={0.62} roughness={0.44} />
      </mesh>

      {/* Front & rear mounting holes on base plate */}
      {[
        [0, 0.0082, 0.076],
        [0, 0.0082, -0.076],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.0045, 12]} />
          <meshStandardMaterial color="#1f2937" roughness={0.8} />
        </mesh>
      ))}

      {/* Hollow rectangular laminated iron core (4 vertical walls forming open central cavity) */}
      {/* Front core wall */}
      <mesh position={[0, 0.068, 0.048]}>
        <boxGeometry args={[0.114, 0.12, 0.026]} />
        <meshStandardMaterial
          map={ironTex || undefined}
          color="#b8bec4"
          metalness={0.62}
          roughness={0.42}
        />
      </mesh>
      {/* Rear core wall */}
      <mesh position={[0, 0.068, -0.048]}>
        <boxGeometry args={[0.114, 0.12, 0.026]} />
        <meshStandardMaterial
          map={ironTex || undefined}
          color="#b8bec4"
          metalness={0.62}
          roughness={0.42}
        />
      </mesh>
      {/* Left core wall */}
      <mesh position={[-0.044, 0.068, 0]}>
        <boxGeometry args={[0.026, 0.12, 0.07]} />
        <meshStandardMaterial
          map={ironTex || undefined}
          color="#b8bec4"
          metalness={0.62}
          roughness={0.42}
        />
      </mesh>
      {/* Right core wall */}
      <mesh position={[0.044, 0.068, 0]}>
        <boxGeometry args={[0.026, 0.12, 0.07]} />
        <meshStandardMaterial
          map={ironTex || undefined}
          color="#b8bec4"
          metalness={0.62}
          roughness={0.42}
        />
      </mesh>

      {/* Dark recessed bottom inside the hollow iron core window */}
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[0.062, 0.006, 0.07]} />
        <meshStandardMaterial color="#18181b" roughness={0.85} />
      </mesh>

      {/* Bulky amber-orange Kapton-taped copper coil winding wrapped around the iron core */}
      <mesh position={[0, 0.064, 0]}>
        <boxGeometry args={[0.144, 0.078, 0.148]} />
        <meshStandardMaterial
          map={tapeTex || undefined}
          color={tapeTex ? '#ffffff' : '#b86b1b'}
          roughness={0.28}
          metalness={0.08}
        />
      </mesh>
      {/* Slightly wider rounded outer tape bulge for realistic wrapped profile */}
      <mesh position={[0, 0.064, 0]}>
        <boxGeometry args={[0.15, 0.064, 0.14]} />
        <meshStandardMaterial
          map={tapeTex || undefined}
          color={tapeTex ? '#ffffff' : '#c0711d'}
          roughness={0.26}
          metalness={0.08}
        />
      </mesh>

      {/* Black phenolic terminal mounting block attached to upper front face of core */}
      <mesh position={[0, 0.114, 0.072]}>
        <boxGeometry args={[0.068, 0.015, 0.024]} />
        <meshStandardMaterial color="#181a1d" roughness={0.42} metalness={0.1} />
      </mesh>

      {/* Two copper lead wires rising from coil into underside of black terminal block */}
      <mesh position={[-0.017, 0.102, 0.072]}>
        <cylinderGeometry args={[0.0022, 0.0022, 0.014, 12]} />
        <meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0.017, 0.102, 0.072]}>
        <cylinderGeometry args={[0.0022, 0.0022, 0.014, 12]} />
        <meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Two bright red 4mm banana terminals pointing UP: L1, L2 */}
      {BOBINE_NOYAU_FER_SPEC.terminals.map((term) => (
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
