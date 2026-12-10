import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import TerminalSocket from './TerminalSocket.jsx';

export const WATTMETER_GANZ_SPEC = {
  id: 'wattmeter_ganz',
  modelCode: '07',
  name: 'Wattmètre Monophasé GANZ HEWa',
  shortName: 'Wattmètre GANZ',
  category: 'meter',
  specs: '0–70 div • 2,5 / 5 A • 150 / 300 / 450 V • Cl. 0,5 • CAT III 600V',
  footprint: { width: 0.22, depth: 0.26 },
  defaultPosition: [-0.12, 0, 0.2],
  terminals: [
    {
      id: 'I_star',
      shortLabel: 'I*',
      label: 'Wattmètre I* (Entrée courant)',
      color: '#111827',
      socketColor: '#18181b',
      localPos: [-0.078, 0.062, -0.104],
    },
    {
      id: 'I',
      shortLabel: 'I',
      label: 'Wattmètre I (Sortie courant)',
      color: '#1e293b',
      socketColor: '#18181b',
      localPos: [-0.078, 0.062, -0.074],
    },
    {
      id: 'U_star',
      shortLabel: 'U*',
      label: 'Wattmètre U* (Entrée tension)',
      color: '#dc2626',
      socketColor: '#b93b32',
      localPos: [-0.014, 0.062, -0.102],
    },
    {
      id: 'U',
      shortLabel: 'U',
      label: 'Wattmètre U (Sortie tension)',
      color: '#dc2626',
      socketColor: '#b93b32',
      localPos: [0.018, 0.062, -0.102],
    },
  ],
};

function createGanzDialTexture() {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(2, 2);

  // Off-white matte dial paper matching GANZ HEWa photo
  ctx.fillStyle = '#eceee9';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle inner vignette
  const vig = ctx.createRadialGradient(256, 200, 60, 256, 200, 310);
  vig.addColorStop(0, 'rgba(255,255,255,0.22)');
  vig.addColorStop(1, 'rgba(160,165,158,0.16)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 512, 384);

  const cx = 256;
  const cy = 415;
  const rOuter = 295;
  const rInner = 278;
  const startAngle = -Math.PI / 2 - 0.68;
  const endAngle = -Math.PI / 2 + 0.68;

  // Anti-parallax silver mirror arc just below the scale
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rInner - 11, startAngle + 0.01, endAngle - 0.01);
  ctx.lineWidth = 14;
  const mirrorGrad = ctx.createLinearGradient(80, 140, 432, 140);
  mirrorGrad.addColorStop(0, '#6e757a');
  mirrorGrad.addColorStop(0.28, '#c5cbcf');
  mirrorGrad.addColorStop(0.52, '#edf1f3');
  mirrorGrad.addColorStop(0.75, '#aeb5ba');
  mirrorGrad.addColorStop(1, '#798086');
  ctx.strokeStyle = mirrorGrad;
  ctx.stroke();
  ctx.restore();

  // Main scale arc line
  ctx.beginPath();
  ctx.arc(cx, cy, rInner, startAngle, endAngle);
  ctx.strokeStyle = '#1f2428';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Scale ticks 0..75 (authentic GANZ HEWa 70173: labeled 0..70 + 5 ticks to 75 -> k = C_U*C_I/75)
  ctx.strokeStyle = '#1b1f23';
  ctx.fillStyle = '#1b1f23';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i <= 75; i++) {
    const t = i / 75;
    const angle = startAngle + t * (endAngle - startAngle);
    const isMajor = i % 10 === 0;
    const isMed = i % 5 === 0 && !isMajor;
    const tickLen = isMajor ? 18 : isMed ? 13 : 8;

    const x0 = cx + Math.cos(angle) * rInner;
    const y0 = cy + Math.sin(angle) * rInner;
    const x1 = cx + Math.cos(angle) * (rInner + tickLen);
    const y1 = cy + Math.sin(angle) * (rInner + tickLen);

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineWidth = isMajor ? 2.4 : isMed ? 1.8 : 1.1;
    ctx.stroke();

    if (isMajor) {
      const lx = cx + Math.cos(angle) * (rOuter + 14);
      const ly = cy + Math.sin(angle) * (rOuter + 14);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillText(String(i), 0, 0);
      ctx.restore();
    }
  }

  // Large centered "W"
  ctx.fillStyle = '#252a30';
  ctx.font = 'bold 54px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('W', 256, 222);

  // Multiplier table matching the photo exactly
  ctx.fillStyle = '#1e2226';
  ctx.font = 'bold 15px Arial, sans-serif';
  const rows = [
    ['2,5A', 'U', '5A'],
    ['x5W', '150V', 'x10W'],
    ['x10W', '300V', 'x20W'],
    ['x15W', '450V', 'x30W'],
  ];
  const cols = [184, 256, 328];
  rows.forEach((row, rIdx) => {
    const y = 278 + rIdx * 20;
    row.forEach((cell, cIdx) => {
      ctx.fillText(cell, cols[cIdx], y);
    });
  });

  // Bottom-left GANZ triangle emblem + HEWa + 70173
  ctx.save();
  ctx.strokeStyle = '#1f2428';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 322);
  ctx.lineTo(35, 344);
  ctx.lineTo(61, 344);
  ctx.closePath();
  ctx.stroke();
  ctx.font = 'bold 9px Arial, sans-serif';
  ctx.fillText('GANZ', 48, 340);
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText('HEWa', 68, 340);
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillText('70173', 35, 365);
  ctx.restore();

  // Bottom-right CE + 40...60...400Hz + 0,5
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1f2428';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillText('CE', 478, 322);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText('40...60...400Hz', 478, 344);
  ctx.beginPath();
  ctx.moveTo(418, 350);
  ctx.lineTo(478, 350);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#1f2428';
  ctx.stroke();
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillText('0,5  ~  ⊥', 478, 366);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

function createGanzTopPanelTexture() {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Brushed pale-silver terminal panel matching photo
  ctx.fillStyle = '#d3d6d8';
  ctx.fillRect(0, 0, 512, 192);

  // Subtle metallic horizontal brush lines
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let y = 0; y < 192; y += 3) {
    ctx.fillRect(0, y, 512, 1);
  }

  ctx.fillStyle = '#1b1f23';
  ctx.strokeStyle = '#1b1f23';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Left I / A labels
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('*', 56, 22);
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillText('I', 28, 92);
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('A', 98, 162);

  // 2,5 and 5 current selector markings
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillText('2,5', 132, 26);
  ctx.fillText('5', 160, 26);

  // Center U markings
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('*', 212, 22);
  ctx.font = 'bold 19px Arial, sans-serif';
  ctx.fillText('U', 258, 26);

  // CAT III. 600V + ventilation slots (3x3 dark rectangles)
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillText('△ CAT III. 600V ⏚', 256, 114);
  ctx.fillStyle = '#202428';
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 3; row++) {
      ctx.fillRect(198 + col * 42, 134 + row * 14, 30, 7);
    }
  }

  // Right V voltage selector markings (150, 300, 450)
  ctx.fillStyle = '#1b1f23';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('V', 392, 20);
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px Arial, sans-serif';
  const vMarks = [
    { label: '150', y: 82 },
    { label: '300', y: 112 },
    { label: '450', y: 142 },
  ];
  vMarks.forEach(({ label, y }) => {
    ctx.beginPath();
    ctx.moveTo(446, y);
    ctx.lineTo(460, y);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillText(label, 464, y);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export default function WattmeterGanzHEWa({
  instrumentId = WATTMETER_GANZ_SPEC.id,
  needleValue = 0,
  calibre = { cI: 2.5, cU: 150 },
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
  onZoomInstrument,
}) {
  const needleRef = useRef();

  const dialTex = useMemo(() => createGanzDialTexture(), []);
  const topPanelTex = useMemo(() => createGanzTopPanelTexture(), []);

  useEffect(() => {
    return () => {
      if (dialTex) dialTex.dispose();
      if (topPanelTex) topPanelTex.dispose();
    };
  }, [dialTex, topPanelTex]);

  useFrame((state, delta) => {
    if (!needleRef.current) return;
    const clamped = Math.max(-0.04, Math.min(1.06, needleValue));
    // Exact aspect-corrected needle sweep matching -0.68..+0.68 rad on 0.176x0.106 plane
    const canvasAngle = (0.5 - clamped) * 1.36;
    const targetRotY = Math.atan2(Math.sin(canvasAngle) * 1.2453, Math.cos(canvasAngle));
    const diff = targetRotY - needleRef.current.rotation.y;
    if (Math.abs(diff) > 0.0004) {
      needleRef.current.rotation.y += diff * Math.min(1, delta * 9);
      state.invalidate();
    }
  });

  return (
    <group name="instrument-wattmeter-ganz-hewa" onDoubleClick={(e) => { e.stopPropagation(); if (onZoomInstrument) onZoomInstrument(instrumentId); }}>
      {/* Main lower dark-grey chassis housing (base sits at y = 0) */}
      <mesh position={[0, 0.029, 0]}>
        <boxGeometry args={[0.212, 0.058, 0.252]} />
        <meshLambertMaterial color="#7b8085" />
      </mesh>

      {/* Rear recessed brushed-silver terminal & selector panel */}
      <mesh position={[0, 0.0585, -0.086]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.198, 0.072]} />
        <meshLambertMaterial map={topPanelTex} />
      </mesh>

      {/* Rear dark bezel rim around terminal panel */}
      <mesh position={[0, 0.06, -0.123]}>
        <boxGeometry args={[0.212, 0.006, 0.006]} />
        <meshLambertMaterial color="#666b70" />
      </mesh>

      {/* Raised front light-grey meter cover (GANZ signature housing) */}
      <mesh position={[0, 0.065, 0.041]}>
        <boxGeometry args={[0.214, 0.016, 0.172]} />
        <meshLambertMaterial color="#aeb2b5" />
      </mesh>

      {/* Meter window recessed bevel frame */}
      <mesh position={[0, 0.0732, 0.014]}>
        <boxGeometry args={[0.184, 0.003, 0.114]} />
        <meshLambertMaterial color="#8d9296" />
      </mesh>

      {/* Analog dial face */}
      <mesh position={[0, 0.075, 0.014]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.176, 0.106]} />
        <meshLambertMaterial map={dialTex} />
      </mesh>

      {/* Animated fine reddish-brown pointer needle */}
      <group ref={needleRef} position={[0, 0.0772, 0.07556]} rotation={[0, 0.789, 0]}>
        <mesh position={[0, 0, -0.046]}>
          <boxGeometry args={[0.0014, 0.001, 0.092]} />
          <meshLambertMaterial color="#9e2a22" />
        </mesh>
        <mesh position={[0, 0.0006, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 0.0024, 12]} />
          <meshStandardMaterial color="#27272a" roughness={0.35} />
        </mesh>
      </group>

      {/* Lightweight protective acrylic glass window */}
      <mesh position={[0, 0.079, 0.014]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.178, 0.108]} />
        <meshLambertMaterial color="#ffffff" transparent opacity={0.13} />
      </mesh>

      {/* Bottom-center slotted zero-adjust screw */}
      <group position={[0, 0.074, 0.108]}>
        <mesh>
          <cylinderGeometry args={[0.0072, 0.0072, 0.003, 14]} />
          <meshLambertMaterial color="#c6cacd" />
        </mesh>
        <mesh position={[0, 0.0018, 0]}>
          <boxGeometry args={[0.011, 0.001, 0.0016]} />
          <meshLambertMaterial color="#52575c" />
        </mesh>
      </group>

      {/* Left current range selector knob (2,5A / 5A) */}
      <group position={[-0.042, 0.069, -0.088]} rotation={[0, typeof calibre === 'object' && calibre?.cI === 5 ? -0.20 : 0.24, 0]}>
        <mesh>
          <cylinderGeometry args={[0.0125, 0.014, 0.020, 16]} />
          <meshStandardMaterial color="#1f2328" roughness={0.44} />
        </mesh>
        <mesh position={[0, 0.0105, 0]}>
          <cylinderGeometry args={[0.010, 0.010, 0.0022, 14]} />
          <meshLambertMaterial color="#9ca3af" />
        </mesh>
        <mesh position={[0, 0.001, -0.011]}>
          <boxGeometry args={[0.005, 0.016, 0.011]} />
          <meshStandardMaterial color="#181b1f" roughness={0.44} />
        </mesh>
      </group>

      {/* Right voltage range selector knob (150V / 300V / 450V) */}
      <group position={[0.056, 0.069, -0.088]} rotation={[0, typeof calibre === 'object' && calibre?.cU === 450 ? -2.39 : typeof calibre === 'object' && calibre?.cU === 300 ? -1.99 : -1.39, 0]}>
        <mesh>
          <cylinderGeometry args={[0.0125, 0.014, 0.020, 16]} />
          <meshStandardMaterial color="#1f2328" roughness={0.44} />
        </mesh>
        <mesh position={[0, 0.0105, 0]}>
          <cylinderGeometry args={[0.010, 0.010, 0.0022, 14]} />
          <meshLambertMaterial color="#9ca3af" />
        </mesh>
        <mesh position={[0, 0.001, -0.011]}>
          <boxGeometry args={[0.005, 0.016, 0.011]} />
          <meshStandardMaterial color="#181b1f" roughness={0.44} />
        </mesh>
      </group>

      {/* Interactive 4mm banana terminals */}
      {WATTMETER_GANZ_SPEC.terminals.map((term) => (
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
