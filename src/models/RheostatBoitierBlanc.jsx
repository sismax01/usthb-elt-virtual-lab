import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import TerminalSocket from './TerminalSocket.jsx';

/**
 * 10 — Rhéostat 100 Ω (Boîtier métallique blanc ajouré à curseur noir)
 * Dimensions réalistes en mètres : 0,126 m (L) × 0,172 m (H curseur inclus) × 0,360 m (P).
 * La base du châssis repose exactement à y = 0.
 */
export const RHEOSTAT_BLANC_SPEC = {
  id: 'rheostat_blanc',
  modelCode: '10',
  name: 'Rhéostat 100 Ω (Boîtier Blanc)',
  shortName: 'Rhéostat Blanc',
  category: 'load',
  specs: '100 Ω • Boîtier métallique blanc ventilé • Curseur supérieur',
  footprint: { width: 0.13, depth: 0.37 },
  defaultPosition: [0.36, 0, -0.05],
  terminals: [
    {
      id: 'E',
      label: 'Rhéostat Blanc E (Borne supérieure)',
      shortLabel: 'E',
      color: '#1f2937',
      socketColor: '#111827',
      localPos: [0, 0.102, 0.183],
    },
    {
      id: 'S',
      label: 'Rhéostat Blanc S (Curseur central)',
      shortLabel: 'S',
      color: '#1f2937',
      socketColor: '#111827',
      localPos: [0, 0.064, 0.183],
    },
    {
      id: 'PE',
      label: 'Rhéostat Blanc PE (Borne inférieure)',
      shortLabel: 'PE',
      color: '#1f2937',
      socketColor: '#111827',
      localPos: [0, 0.026, 0.183],
    },
  ],
};

function createFrontFaceTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Dark charcoal painted steel front plate
  ctx.fillStyle = '#25282c';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle metallic grain border
  ctx.strokeStyle = '#3a3f45';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);

  // Stamped circular dish around central terminal (matches photo)
  ctx.beginPath();
  ctx.arc(128, 128, 46, 0, Math.PI * 2);
  ctx.strokeStyle = '#141619';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 128, 41, 0, Math.PI * 2);
  ctx.strokeStyle = '#3b4047';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle terminal markings
  ctx.fillStyle = '#d1d5db';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('E', 166, 60);
  ctx.fillText('S', 182, 134);
  ctx.fillText('PE', 164, 212);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTopMarkingTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, 256, 128);

  // Dark central slot strip
  ctx.fillStyle = '#1f2328';
  ctx.fillRect(114, 0, 28, 128);

  // Lab inventory markings matching photo ("FEI" left, "G17041" right)
  ctx.fillStyle = '#27272a';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(62, 66);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('FEI 100Ω', 0, 8);
  ctx.restore();

  ctx.save();
  ctx.translate(194, 66);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('G17041', 0, 8);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function RheostatBoitierBlanc({
  instrumentId = RHEOSTAT_BLANC_SPEC.id,
  resistance = 100,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const frontTex = useMemo(() => createFrontFaceTexture(), []);
  const topMarkTex = useMemo(() => createTopMarkingTexture(), []);

  useEffect(() => {
    return () => {
      if (frontTex) frontTex.dispose();
      if (topMarkTex) topMarkTex.dispose();
    };
  }, [frontTex, topMarkTex]);

  const clampedR = Math.max(0, Math.min(100, resistance));
  const sliderZ = -0.105 + (clampedR / 100) * 0.21;

  // Modest count of white sheet-metal louver ribs along Z
  const ribPositions = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 14; i++) {
      arr.push(-0.142 + i * 0.0218);
    }
    return arr;
  }, []);

  return (
    <group name="instrument-rheostat-boitier-blanc">
      {/* Inner dark wound resistive cylinder core visible through white louvers */}
      <mesh position={[0, 0.068, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.044, 0.044, 0.336, 16]} />
        <meshStandardMaterial color="#3f3f46" roughness={0.68} metalness={0.35} />
      </mesh>

      {/* Bottom white folded base tray sitting at y = 0 */}
      <mesh position={[0, 0.004, 0]}>
        <boxGeometry args={[0.126, 0.008, 0.36]} />
        <meshStandardMaterial color="#e2e5e9" roughness={0.42} metalness={0.28} />
      </mesh>

      {/* Left & right solid white corner rails (top & bottom edges) */}
      <mesh position={[-0.06, 0.068, 0.168]}>
        <boxGeometry args={[0.006, 0.132, 0.024]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.25} />
      </mesh>
      <mesh position={[0.06, 0.068, 0.168]}>
        <boxGeometry args={[0.006, 0.132, 0.024]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.25} />
      </mesh>
      <mesh position={[-0.06, 0.068, -0.168]}>
        <boxGeometry args={[0.006, 0.132, 0.024]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.25} />
      </mesh>
      <mesh position={[0.06, 0.068, -0.168]}>
        <boxGeometry args={[0.006, 0.132, 0.024]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.25} />
      </mesh>

      {/* Side & top white ventilation louver ribs */}
      {ribPositions.map((z, idx) => (
        <group key={idx} position={[0, 0, z]}>
          {/* Left vertical louver */}
          <mesh position={[-0.06, 0.068, 0]}>
            <boxGeometry args={[0.006, 0.126, 0.011]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.22} />
          </mesh>
          {/* Right vertical louver */}
          <mesh position={[0.06, 0.068, 0]}>
            <boxGeometry args={[0.006, 0.126, 0.011]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.22} />
          </mesh>
          {/* Top-left louver */}
          <mesh position={[-0.036, 0.132, 0]}>
            <boxGeometry args={[0.052, 0.006, 0.011]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.22} />
          </mesh>
          {/* Top-right louver */}
          <mesh position={[0.036, 0.132, 0]}>
            <boxGeometry args={[0.052, 0.006, 0.011]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.22} />
          </mesh>
        </group>
      ))}

      {/* Front & rear solid white top header plates flanking the central slot */}
      <mesh position={[0, 0.133, 0.145]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.124, 0.068]} />
        <meshStandardMaterial
          map={topMarkTex || undefined}
          color={topMarkTex ? '#ffffff' : '#e5e7eb'}
          roughness={0.42}
          metalness={0.18}
        />
      </mesh>
      <mesh position={[-0.036, 0.132, -0.164]}>
        <boxGeometry args={[0.054, 0.006, 0.032]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.22} />
      </mesh>
      <mesh position={[0.036, 0.132, -0.164]}>
        <boxGeometry args={[0.054, 0.006, 0.032]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.22} />
      </mesh>

      {/* Four stainless steel top mounting screws */}
      {[
        [-0.028, 0.136, 0.164],
        [0.028, 0.136, 0.164],
        [-0.028, 0.136, -0.164],
        [0.028, 0.136, -0.164],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.0045, 0.0045, 0.003, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
        </mesh>
      ))}

      {/* Internal chrome guide rod inside central slot */}
      <mesh position={[0, 0.124, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.34, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Black ribbed hollow-top rectangular slider cursor */}
      <group position={[0, 0.148, sliderZ]}>
        {/* Wide base flange */}
        <mesh position={[0, -0.01, 0]}>
          <boxGeometry args={[0.062, 0.008, 0.066]} />
          <meshStandardMaterial color="#181a1d" roughness={0.48} metalness={0.1} />
        </mesh>
        {/* Main grip walls forming hollow top */}
        <mesh position={[-0.021, 0.009, 0]}>
          <boxGeometry args={[0.008, 0.032, 0.058]} />
          <meshStandardMaterial color="#1f2226" roughness={0.44} metalness={0.08} />
        </mesh>
        <mesh position={[0.021, 0.009, 0]}>
          <boxGeometry args={[0.008, 0.032, 0.058]} />
          <meshStandardMaterial color="#1f2226" roughness={0.44} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.009, 0.025]}>
          <boxGeometry args={[0.05, 0.032, 0.008]} />
          <meshStandardMaterial color="#1f2226" roughness={0.44} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.009, -0.025]}>
          <boxGeometry args={[0.05, 0.032, 0.008]} />
          <meshStandardMaterial color="#1f2226" roughness={0.44} metalness={0.08} />
        </mesh>
        {/* Recessed dark floor inside hollow cursor */}
        <mesh position={[0, -0.002, 0]}>
          <boxGeometry args={[0.036, 0.006, 0.044]} />
          <meshStandardMaterial color="#111315" roughness={0.6} />
        </mesh>
      </group>

      {/* Rear & Front dark charcoal end plates recessed inside white frame */}
      <mesh position={[0, 0.068, -0.172]}>
        <boxGeometry args={[0.116, 0.124, 0.008]} />
        <meshStandardMaterial color="#25282c" roughness={0.52} metalness={0.32} />
      </mesh>
      <mesh position={[0, 0.068, 0.172]}>
        <boxGeometry args={[0.116, 0.124, 0.008]} />
        <meshStandardMaterial color="#25282c" roughness={0.52} metalness={0.32} />
      </mesh>

      {/* Textured front face */}
      <mesh position={[0, 0.068, 0.1765]}>
        <planeGeometry args={[0.114, 0.122]} />
        <meshStandardMaterial
          map={frontTex || undefined}
          color={frontTex ? '#ffffff' : '#25282c'}
          roughness={0.5}
          metalness={0.25}
        />
      </mesh>

      {/* Interactive 4mm Banana Terminals on front dark panel: E, S, PE */}
      {RHEOSTAT_BLANC_SPEC.terminals.map((term) => (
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
