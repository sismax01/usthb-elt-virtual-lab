import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import TerminalSocket from './TerminalSocket.jsx';

export const CIRCUIT_MAGNETIQUE_SPEC = {
  id: 'circuit_magnetique',
  modelCode: '17',
  name: 'Circuit Magnétique TP2 (U-I + r=10Ω + R=10kΩ)',
  shortName: 'Circuit Magnétique',
  category: 'tp2',
  specs: 'Noyau feuilleté U-I • n₁ = n₂ = 300 sp • Shunt r = 10 Ω • Intégrateur R = 10 kΩ',
  footprint: { width: 0.38, depth: 0.24 },
  defaultPosition: [0.02, 0, -0.14],
  terminals: [
    {
      id: 'P1',
      shortLabel: 'P1',
      label: 'Primaire P1 (n1 = 300 sp)',
      color: '#dc2626',
      socketColor: '#dc2626',
      localPos: [-0.135, 0.022, 0.082],
    },
    {
      id: 'P2',
      shortLabel: 'P2',
      label: 'Primaire P2 (n1 = 300 sp)',
      color: '#111827',
      socketColor: '#18181b',
      localPos: [-0.095, 0.022, 0.082],
    },
    {
      id: 'S1',
      shortLabel: 'S1',
      label: 'Secondaire S1 (n2 = 300 sp)',
      color: '#2563eb',
      socketColor: '#2563eb',
      localPos: [-0.042, 0.022, 0.082],
    },
    {
      id: 'S2',
      shortLabel: 'S2',
      label: 'Secondaire S2 (n2 = 300 sp)',
      color: '#111827',
      socketColor: '#18181b',
      localPos: [-0.002, 0.022, 0.082],
    },
    {
      id: 'r_in',
      shortLabel: 'r_in',
      label: 'Shunt r = 10 Ω (Entrée)',
      color: '#ea580c',
      socketColor: '#ea580c',
      localPos: [0.068, 0.062, 0.048],
    },
    {
      id: 'r_out',
      shortLabel: 'r_out',
      label: 'Shunt r = 10 Ω (Sortie)',
      color: '#111827',
      socketColor: '#18181b',
      localPos: [0.132, 0.062, 0.048],
    },
    {
      id: 'R_in',
      shortLabel: 'R_in',
      label: 'Intégrateur R = 10 kΩ (Entrée)',
      color: '#16a34a',
      socketColor: '#16a34a',
      localPos: [0.068, 0.062, -0.048],
    },
    {
      id: 'R_out',
      shortLabel: 'R_out',
      label: 'Intégrateur R = 10 kΩ (Sortie)',
      color: '#111827',
      socketColor: '#18181b',
      localPos: [0.132, 0.062, -0.048],
    },
  ],
};

function createLaminatedCoreTexture() {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#5a6169';
  ctx.fillRect(0, 0, 256, 256);

  // Stacked silicon-steel lamination stripes
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? '#474d54' : '#6c747e';
    ctx.fillRect(0, y, 256, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createCopperCoilTexture(labelText) {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Enameled copper windings
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 5) {
    ctx.fillStyle = y % 10 === 0 ? '#d97706' : '#92400e';
    ctx.fillRect(0, y, 256, 2);
  }

  // White lab tape badge with turns count
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(28, 96, 200, 64);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 96, 200, 64);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createResistorBoxFaceTexture(title, subtitle, accentColor, isRC = false) {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 224;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 384, 224);

  // Top color accent header
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 384, 48);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 192, 24);

  // Value label
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText(subtitle, 192, 82);

  // Schematic symbol (Resistor or RC Integrator)
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(46, 134);
  ctx.lineTo(126, 134);
  ctx.stroke();
  ctx.strokeRect(126, 120, 96, 28);
  ctx.beginPath();
  ctx.moveTo(222, 134);
  ctx.lineTo(338, 134);
  ctx.stroke();

  if (isRC) {
    // Capacitor branch to ground symbol
    ctx.beginPath();
    ctx.moveTo(278, 134);
    ctx.lineTo(278, 158);
    ctx.moveTo(258, 158);
    ctx.lineTo(298, 158);
    ctx.moveTo(258, 170);
    ctx.lineTo(298, 170);
    ctx.moveTo(278, 170);
    ctx.lineTo(278, 192);
    ctx.stroke();
  }

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('IN', 48, 196);
  ctx.textAlign = 'right';
  ctx.fillText('OUT', 336, 196);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createBaseplateLabelTexture() {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 504, 88);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TP2 — CIRCUIT MAGNÉTIQUE U-I  (n₁=300 / n₂=300)', 256, 32);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('P1       P2            S1       S2', 148, 68);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function CircuitMagnetiqueTP2({
  instrumentId = CIRCUIT_MAGNETIQUE_SPEC.id,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const coreTex = useMemo(() => createLaminatedCoreTexture(), []);
  const primaryTex = useMemo(() => createCopperCoilTexture('n₁ = 300 sp'), []);
  const secondaryTex = useMemo(() => createCopperCoilTexture('n₂ = 300 sp'), []);
  const shuntTex = useMemo(
    () => createResistorBoxFaceTexture('SHUNT COURANT', 'r = 10 Ω', '#c2410c', false),
    []
  );
  const rcTex = useMemo(
    () => createResistorBoxFaceTexture('INTÉGRATEUR RC', 'R = 10 kΩ  /  C', '#15803d', true),
    []
  );
  const baseLabelTex = useMemo(() => createBaseplateLabelTexture(), []);

  useEffect(() => {
    return () => {
      if (coreTex) coreTex.dispose();
      if (primaryTex) primaryTex.dispose();
      if (secondaryTex) secondaryTex.dispose();
      if (shuntTex) shuntTex.dispose();
      if (rcTex) rcTex.dispose();
      if (baseLabelTex) baseLabelTex.dispose();
    };
  }, [coreTex, primaryTex, secondaryTex, shuntTex, rcTex, baseLabelTex]);

  return (
    <group name="instrument-circuit-magnetique-tp2">
      {/* Main insulated lab baseplate (base sits cleanly at y = 0) */}
      <mesh position={[0, 0.007, 0]}>
        <boxGeometry args={[0.36, 0.014, 0.22]} />
        <meshStandardMaterial color="#272b33" roughness={0.58} metalness={0.08} />
      </mesh>

      {/* Front silkscreen plate on baseplate */}
      <mesh position={[-0.068, 0.0144, 0.095]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.195, 0.024]} />
        <meshStandardMaterial map={baseLabelTex} roughness={0.45} />
      </mesh>

      {/* ==================== LAMINATED U-I IRON CORE FRAME ==================== */}
      <group position={[-0.072, 0.014, -0.012]}>
        {/* Bottom U-core yoke */}
        <mesh position={[0, 0.016, 0]}>
          <boxGeometry args={[0.156, 0.032, 0.044]} />
          <meshStandardMaterial map={coreTex} roughness={0.42} metalness={0.62} />
        </mesh>

        {/* Left vertical leg of U-core */}
        <mesh position={[-0.056, 0.082, 0]}>
          <boxGeometry args={[0.036, 0.104, 0.042]} />
          <meshStandardMaterial map={coreTex} roughness={0.42} metalness={0.62} />
        </mesh>

        {/* Right vertical leg of U-core */}
        <mesh position={[0.056, 0.082, 0]}>
          <boxGeometry args={[0.036, 0.104, 0.042]} />
          <meshStandardMaterial map={coreTex} roughness={0.42} metalness={0.62} />
        </mesh>

        {/* Top removable I-yoke */}
        <mesh position={[0, 0.148, 0]}>
          <boxGeometry args={[0.156, 0.028, 0.044]} />
          <meshStandardMaterial map={coreTex} roughness={0.4} metalness={0.65} />
        </mesh>

        {/* Brass clamping tie-rods & knurled nuts securing the I-yoke */}
        {[-0.072, 0.072].map((xPos, idx) => (
          <group key={idx} position={[xPos, 0.084, 0]}>
            <mesh>
              <cylinderGeometry args={[0.0032, 0.0032, 0.168, 12]} />
              <meshStandardMaterial color="#b4975a" metalness={0.78} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.084, 0]}>
              <cylinderGeometry args={[0.007, 0.007, 0.009, 12]} />
              <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.28} />
            </mesh>
          </group>
        ))}

        {/* Primary Coil (n1 = 300 spires) on left leg */}
        <group position={[-0.056, 0.082, 0]}>
          <mesh>
            <boxGeometry args={[0.068, 0.074, 0.068]} />
            <meshStandardMaterial map={primaryTex} roughness={0.38} metalness={0.35} />
          </mesh>
          {/* Upper & lower bobbin flanges */}
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.074, 0.006, 0.074]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.04, 0]}>
            <boxGeometry args={[0.074, 0.006, 0.074]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
        </group>

        {/* Secondary Coil (n2 = 300 spires) on right leg */}
        <group position={[0.056, 0.082, 0]}>
          <mesh>
            <boxGeometry args={[0.068, 0.074, 0.068]} />
            <meshStandardMaterial map={secondaryTex} roughness={0.38} metalness={0.35} />
          </mesh>
          {/* Upper & lower bobbin flanges */}
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.074, 0.006, 0.074]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.04, 0]}>
            <boxGeometry args={[0.074, 0.006, 0.074]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* ==================== SHUNT RESISTOR BOX (r = 10 Ω) ==================== */}
      <group position={[0.1, 0.036, 0.048]}>
        <mesh>
          <boxGeometry args={[0.124, 0.044, 0.078]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.0224, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.118, 0.072]} />
          <meshStandardMaterial map={shuntTex} roughness={0.4} />
        </mesh>
      </group>

      {/* ==================== INTEGRATOR RC BOX (R = 10 kΩ + C) ==================== */}
      <group position={[0.1, 0.036, -0.048]}>
        <mesh>
          <boxGeometry args={[0.124, 0.044, 0.08]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.0224, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.118, 0.074]} />
          <meshStandardMaterial map={rcTex} roughness={0.4} />
        </mesh>
        {/* Visible film capacitor accent mounted on the rear of the RC box */}
        <mesh position={[0.036, 0.028, -0.024]}>
          <boxGeometry args={[0.022, 0.012, 0.01]} />
          <meshStandardMaterial color="#0284c7" roughness={0.35} />
        </mesh>
      </group>

      {/* Interactive banana terminals (P1, P2, S1, S2, r_in, r_out, R_in, R_out) */}
      {CIRCUIT_MAGNETIQUE_SPEC.terminals.map((term) => (
        <TerminalSocket
          key={term.id}
          instrumentId={instrumentId}
          terminalId={term.id}
          shortLabel={term.shortLabel}
          label={term.label}
          position={term.localPos}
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
