import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import TerminalSocket from './TerminalSocket.jsx';

export const ALIM_DC_VARIABLE_SPEC = {
  id: 'alim_dc_variable',
  modelCode: '04',
  name: 'Alimentation Continue DC Variable',
  shortName: 'Alim. DC Variable',
  category: 'source',
  specs: 'Alimentation stabilisée DC 0–50 V • Voltmètre analogique • Bornes -, GND, +',
  footprint: { width: 0.22, depth: 0.24, height: 0.142 },
  defaultPosition: [-0.52, 0, 0.14],
  terminals: [
    {
      id: 'MINUS',
      label: 'Sortie DC - (Négatif)',
      shortLabel: '-',
      color: '#2563eb',
      socketColor: '#2563eb',
      localPos: [0.028, 0.032, 0.129],
    },
    {
      id: 'GND',
      label: 'Masse / Terre (GND)',
      shortLabel: 'GND',
      color: '#eab308',
      socketColor: '#eab308',
      localPos: [0.056, 0.032, 0.129],
    },
    {
      id: 'PLUS',
      label: 'Sortie DC + (Positif)',
      shortLabel: '+',
      color: '#dc2626',
      socketColor: '#dc2626',
      localPos: [0.084, 0.032, 0.129],
    },
  ],
};

function createFrontPanelTexture() {
  if (typeof document === 'undefined') return null;

  const width = 880;
  const height = 528;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Brushed silver-grey anodized aluminum base
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#b5b9bc');
  bg.addColorStop(0.5, '#adb1b5');
  bg.addColorStop(1, '#a6aaae');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle brushed aluminum lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  for (let y = 3; y < height; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Top and bottom slate-blue horizontal accent bands matching photo
  ctx.fillStyle = '#6b8494';
  ctx.fillRect(0, 14, width, 24);
  ctx.fillRect(0, height - 30, width, 16);

  // Panel spans x in [-0.107, 0.107] (W=0.214), y in [0.008, 0.138] (H=0.130)
  const toX = (lx) => ((lx + 0.107) / 0.214) * width;
  const toY = (ly) => ((0.138 - ly) / 0.130) * height;

  // Labels above the three rotary adjustment knobs
  ctx.fillStyle = '#262b30';
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillText('COARSE', toX(-0.076), toY(0.052));
  ctx.fillText('ADJUST', toX(-0.042), toY(0.052));
  ctx.fillText('CURRENT', toX(-0.008), toY(0.052));

  // Labels next to the 3 vertical indicator LEDs on the right
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillText('LIM', toX(0.088), toY(0.103));
  ctx.fillText('LED', toX(0.088), toY(0.091));
  ctx.fillText('LED', toX(0.088), toY(0.079));

  // Toggle switch ON/OFF markings
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillText('I', toX(0.058), toY(0.106));
  ctx.fillText('O', toX(0.058), toY(0.077));

  // Output terminal markings (-, GND, +)
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('−', toX(0.028), toY(0.046));
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillText('GND', toX(0.056), toY(0.046));
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('+', toX(0.084), toY(0.046));

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createVoltmeterTexture() {
  if (typeof document === 'undefined') return null;

  const w = 320;
  const h = 196;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Light grey-white meter dial background
  ctx.fillStyle = '#e5e7ea';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const cx = w * 0.5;
  const cy = h * 1.02;
  const outerR = h * 0.72;
  const innerR = h * 0.62;
  const startA = Math.PI * 1.24;
  const endA = Math.PI * 1.76;

  // Dual scale arcs (0-50V upper, 0-10 lower)
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, startA, endA);
  ctx.stroke();

  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, startA, endA);
  ctx.stroke();

  // Ticks
  for (let i = 0; i <= 50; i++) {
    const frac = i / 50;
    const a = startA + frac * (endA - startA);
    const isMajor = i % 10 === 0;
    const isMid = i % 5 === 0;
    ctx.lineWidth = isMajor ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
    ctx.lineTo(
      cx + Math.cos(a) * (outerR + (isMajor ? 11 : isMid ? 7 : 4)),
      cy + Math.sin(a) * (outerR + (isMajor ? 11 : isMid ? 7 : 4))
    );
    ctx.stroke();
  }

  // Upper scale numbers (0, 10, 20, 30, 40, 50)
  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 16px Arial, sans-serif';
  [0, 10, 20, 30, 40, 50].forEach((val, idx) => {
    const a = startA + (idx / 5) * (endA - startA);
    const r = outerR + 24;
    ctx.fillText(String(val), cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  });

  // Lower scale numbers (2, 4, 6, 8, 10)
  ctx.font = 'bold 14px Arial, sans-serif';
  [2, 4, 6, 8, 10].forEach((val, idx) => {
    const a = startA + ((idx + 1) / 5) * (endA - startA);
    const r = innerR - 14;
    ctx.fillText(String(val), cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  });

  // Underlined V symbol
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('V', cx, h * 0.68);
  ctx.fillRect(cx - 10, h * 0.76, 20, 2.5);

  // Needle at zero
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(startA) * (outerR + 8), cy + Math.sin(startA) * (outerR + 8));
  ctx.stroke();

  // Pivot cover
  ctx.fillStyle = '#374151';
  ctx.beginPath();
  ctx.arc(cx, h - 6, 16, Math.PI, 0);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createTopPerfTexture() {
  if (typeof document === 'undefined') return null;

  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#c7c9c4';
  ctx.fillRect(0, 0, w, h);

  // Two wide bands of rectangular perforated cooling slots across the top cover
  ctx.fillStyle = '#333639';
  const bandRows = [
    [90, 112, 134, 156, 178],
    [285, 307, 329, 351, 373],
  ];
  bandRows.forEach((rows) => {
    rows.forEach((ry) => {
      for (let rx = 44; rx <= w - 56; rx += 16) {
        ctx.fillRect(rx, ry, 8, 12);
      }
    });
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function AlimDCVariable({
  instrumentId = ALIM_DC_VARIABLE_SPEC.id,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const panelTex = useMemo(() => createFrontPanelTexture(), []);
  const meterTex = useMemo(() => createVoltmeterTexture(), []);
  const topTex = useMemo(() => createTopPerfTexture(), []);

  useEffect(() => {
    return () => {
      if (panelTex) panelTex.dispose();
      if (meterTex) meterTex.dispose();
      if (topTex) topTex.dispose();
    };
  }, [panelTex, meterTex, topTex]);

  const footPositions = [
    [-0.088, 0.004, -0.095],
    [0.088, 0.004, -0.095],
    [-0.088, 0.004, 0.095],
    [0.088, 0.004, 0.095],
  ];

  const knobXPositions = [-0.076, -0.042, -0.008];

  const leds = [
    { y: 0.105, color: '#dc2626' }, // Red
    { y: 0.093, color: '#16a34a' }, // Green
    { y: 0.081, color: '#eab308' }, // Yellow
  ];

  return (
    <group name="instrument-alim-dc-variable">
      {/* 4 rubber feet sitting flush at y = 0 */}
      {footPositions.map((pos, idx) => (
        <mesh key={`foot-${idx}`} position={pos}>
          <cylinderGeometry args={[0.010, 0.011, 0.008, 12]} />
          <meshStandardMaterial color="#18181b" roughness={0.85} />
        </mesh>
      ))}

      {/* Main grey sheet-metal enclosure body (y: 0.008 -> 0.142) */}
      <mesh position={[0, 0.075, 0]}>
        <boxGeometry args={[0.220, 0.134, 0.240]} />
        <meshStandardMaterial color="#c6c8c3" roughness={0.58} metalness={0.2} />
      </mesh>

      {/* Perforated top ventilation cover */}
      <mesh position={[0, 0.1425, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.216, 0.236]} />
        <meshStandardMaterial map={topTex || undefined} roughness={0.58} metalness={0.18} />
      </mesh>

      {/* Brushed aluminum recessed front panel */}
      <mesh position={[0, 0.073, 0.1205]}>
        <planeGeometry args={[0.214, 0.130]} />
        <meshStandardMaterial map={panelTex || undefined} roughness={0.38} metalness={0.32} />
      </mesh>

      {/* Top-Left Analog Voltmeter (0-50V) */}
      <group position={[-0.052, 0.098, 0.123]}>
        <mesh>
          <boxGeometry args={[0.064, 0.040, 0.006]} />
          <meshStandardMaterial color="#8f959b" roughness={0.35} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.0035]}>
          <planeGeometry args={[0.058, 0.035]} />
          <meshStandardMaterial map={meterTex || undefined} roughness={0.32} />
        </mesh>
      </group>

      {/* Top-Right Metallic Toggle Power Switch */}
      <group position={[0.058, 0.093, 0.121]}>
        {/* Hex nut / collar */}
        <mesh position={[0, 0, 0.003]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0065, 0.007, 0.005, 12]} />
          <meshStandardMaterial color="#d1d5db" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Chrome toggle bat angled slightly downward */}
        <mesh position={[0, -0.002, 0.011]} rotation={[Math.PI / 2 + 0.35, 0, 0]}>
          <cylinderGeometry args={[0.0024, 0.0018, 0.016, 12]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.9} roughness={0.18} />
        </mesh>
      </group>

      {/* 3 Vertical Indicator LEDs (Red, Green, Yellow) */}
      {leds.map((led, idx) => (
        <group key={`led-${idx}`} position={[0.078, led.y, 0.121]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0035, 0.0035, 0.003, 12]} />
            <meshStandardMaterial color="#374151" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.0025]}>
            <sphereGeometry args={[0.0028, 12, 12]} />
            <meshStandardMaterial color={led.color} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* 3 Knurled Grey Rotary Adjustment Knobs (bottom-left to center) */}
      {knobXPositions.map((kx, idx) => (
        <group key={`knob-${idx}`} position={[kx, 0.032, 0.121]}>
          <mesh position={[0, 0, 0.009]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0115, 0.0125, 0.018, 16]} />
            <meshStandardMaterial color="#585d61" roughness={0.48} />
          </mesh>
          {/* White indicator line */}
          <mesh position={[-0.005, -0.006, 0.0182]} rotation={[0, 0, -0.65]}>
            <boxGeometry args={[0.0018, 0.008, 0.001]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Output 4mm Banana Terminals: MINUS (-), GND, PLUS (+) */}
      {ALIM_DC_VARIABLE_SPEC.terminals.map((term) => (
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
