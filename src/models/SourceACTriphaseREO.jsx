import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import TerminalSocket from './TerminalSocket.jsx';

export const SOURCE_AC_TRIPHASE_SPEC = {
  id: 'source_ac_triphase',
  modelCode: '01',
  name: 'Source AC Triphasée REO RFOLINE AC-DS',
  shortName: 'Source AC 3~ REO',
  category: 'source',
  specs: 'Triphasé 0–400 V~ (0–500 V) • RFOLINE AC-DS • Sorties L1, L2, L3, N, PE',
  footprint: { width: 0.38, depth: 0.26, height: 0.228 },
  defaultPosition: [-0.55, 0, -0.18],
  terminals: [
    {
      id: 'L1',
      label: 'Phase L1 (2U)',
      shortLabel: 'L1',
      color: '#dc2626',
      socketColor: '#1f2937',
      localPos: [0.036, 0.056, 0.135],
    },
    {
      id: 'L2',
      label: 'Phase L2 (2V)',
      shortLabel: 'L2',
      color: '#f59e0b',
      socketColor: '#1f2937',
      localPos: [0.064, 0.056, 0.135],
    },
    {
      id: 'L3',
      label: 'Phase L3 (2W)',
      shortLabel: 'L3',
      color: '#1e293b',
      socketColor: '#1f2937',
      localPos: [0.092, 0.056, 0.135],
    },
    {
      id: 'N',
      label: 'Neutre (N)',
      shortLabel: 'N',
      color: '#2563eb',
      socketColor: '#2563eb',
      localPos: [0.120, 0.056, 0.135],
    },
    {
      id: 'PE',
      label: 'Terre (PE)',
      shortLabel: 'PE',
      color: '#65a30d',
      socketColor: '#84cc16',
      localPos: [0.148, 0.056, 0.135],
    },
  ],
};

function createFrontPanelTexture() {
  if (typeof document === 'undefined') return null;

  const width = 1024;
  const height = 560;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Brushed aluminum silver background
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#d9dddf');
  bg.addColorStop(0.5, '#cdd2d6');
  bg.addColorStop(1, '#c5cbcf');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle horizontal brushed-metal grain
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  for (let y = 2; y < height; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Subtle inner panel border
  ctx.strokeStyle = '#9aa2a8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, width - 8, height - 8);

  // Panel plane spans x in [-0.175, 0.175] (W=0.35), y in [0.018, 0.214] (H=0.196)
  const toX = (lx) => ((lx + 0.175) / 0.35) * width;
  const toY = (ly) => ((0.214 - ly) / 0.196) * height;

  // Top-center REO branding
  ctx.textAlign = 'center';
  ctx.fillStyle = '#111827';
  ctx.font = '900 44px Arial, sans-serif';
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2.5;
  ctx.strokeText('REO', toX(0.022), toY(0.184));
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText('INDUCTIVE COMPONENTS', toX(0.022), toY(0.174));
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('RFOLINE AC-DS', toX(0.022), toY(0.161));

  // Top-left voltmeter title
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('VOLTAGE / SPANNUNG', toX(-0.088), toY(0.188));
  ctx.fillText('TENSION', toX(-0.088), toY(0.180));

  // Top-right ammeter title
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillText('CURRENT / STROM', toX(0.105), toY(0.184));
  ctx.fillText('COURANT', toX(0.105), toY(0.176));

  // Main switch label (bottom-left)
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText('MAIN SWITCH', toX(-0.095), toY(0.103));
  ctx.fillText('HAUPTSCHALTER', toX(-0.095), toY(0.095));
  ctx.fillText('INTERRUPTEUR PRINCIPAL', toX(-0.095), toY(0.087));

  // Central variac knob graduated scale (0 to 100)
  const knobCx = toX(0.015);
  const knobCy = toY(0.108);
  const tickInner = 76;
  const tickOuter = 88;
  const labelRadius = 104;
  const startDeg = 125;
  const sweepDeg = 270;

  ctx.strokeStyle = '#111827';
  ctx.fillStyle = '#111827';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 50; i++) {
    const frac = i / 50;
    const rad = ((startDeg + frac * sweepDeg) * Math.PI) / 180;
    const isMajor = i % 5 === 0;
    ctx.lineWidth = isMajor ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(knobCx + Math.cos(rad) * tickInner, knobCy + Math.sin(rad) * tickInner);
    ctx.lineTo(
      knobCx + Math.cos(rad) * (isMajor ? tickOuter : tickInner + 7),
      knobCy + Math.sin(rad) * (isMajor ? tickOuter : tickInner + 7)
    );
    ctx.stroke();

    if (isMajor) {
      const val = i * 2;
      ctx.font = 'bold 15px Arial, sans-serif';
      ctx.fillText(
        String(val),
        knobCx + Math.cos(rad) * labelRadius,
        knobCy + Math.sin(rad) * labelRadius
      );
    }
  }
  ctx.textBaseline = 'alphabetic';

  // Fuse labels F1.1, F1.2, F1.3
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillStyle = '#111827';
  ctx.fillText('F1.1', toX(0.036), toY(0.091));
  ctx.fillText('F1.2', toX(0.064), toY(0.091));
  ctx.fillText('F1.3', toX(0.092), toY(0.091));

  // Output section title
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText('OUTPUT / AUSGANG / SORTIE', toX(0.092), toY(0.068));

  // Output terminal markings below sockets
  const termMarkings = [
    { x: 0.036, text: '2U / L1' },
    { x: 0.064, text: '2V / L2' },
    { x: 0.092, text: '2W / L3' },
    { x: 0.120, text: 'N' },
    { x: 0.148, text: 'PE' },
  ];
  ctx.font = 'bold 13px Arial, sans-serif';
  termMarkings.forEach(({ x, text }) => {
    ctx.fillText(text, toX(x), toY(0.038));
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createAnalogMeterTexture({ labels, unit }) {
  if (typeof document === 'undefined') return null;

  const w = 320;
  const h = 190;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Warm cream/ivory vintage meter face
  ctx.fillStyle = '#e8e1cb';
  ctx.fillRect(0, 0, w, h);

  // Subtle recessed inner shadow border
  ctx.strokeStyle = '#b9b19a';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  const cx = w * 0.5;
  const cy = h * 0.96;
  const radius = h * 0.72;
  const startAngle = Math.PI * 1.22;
  const endAngle = Math.PI * 1.78;

  // Scale arc
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.stroke();

  // Ticks
  const numSub = 25;
  for (let i = 0; i <= numSub; i++) {
    const frac = i / numSub;
    const a = startAngle + frac * (endAngle - startAngle);
    const isMajor = i % 5 === 0;
    const r0 = radius;
    const r1 = radius + (isMajor ? 14 : 8);
    ctx.lineWidth = isMajor ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Labels along arc
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  labels.forEach((lbl, idx) => {
    const frac = idx / (labels.length - 1);
    const a = startAngle + frac * (endAngle - startAngle);
    const rl = radius + 27;
    ctx.fillText(String(lbl), cx + Math.cos(a) * rl, cy + Math.sin(a) * rl);
  });

  // Unit & manufacturer stamps
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText(unit, cx, h * 0.56);
  ctx.font = '13px Arial, sans-serif';
  ctx.fillStyle = '#374151';
  ctx.fillText('~ 1.5', w * 0.14, h * 0.84);
  ctx.fillText('ams', w * 0.86, h * 0.84);

  // Bottom zero-adjust pivot cap
  ctx.fillStyle = '#d1d5db';
  ctx.beginPath();
  ctx.arc(cx, h - 10, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 2;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function SourceACTriphaseREO({
  instrumentId = SOURCE_AC_TRIPHASE_SPEC.id,
  voltage = 0,
  maxVoltage = 120,
  current = 0,
  powerOn = false,
  onTogglePower,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const knobRef = useRef();
  const voltNeedleRef = useRef();
  const ampNeedleRef = useRef();
  const switchRef = useRef();

  const panelTex = useMemo(() => createFrontPanelTexture(), []);
  const voltMeterTex = useMemo(
    () =>
      createAnalogMeterTexture({
        labels: [0, 100, 200, 300, 400, 500],
        unit: 'V',
      }),
    []
  );
  const ampMeterTex = useMemo(
    () =>
      createAnalogMeterTexture({
        labels: [0, 0.2, 0.4, 0.6, 0.8],
        unit: 'A',
      }),
    []
  );

  useEffect(() => {
    return () => {
      if (panelTex) panelTex.dispose();
      if (voltMeterTex) voltMeterTex.dispose();
      if (ampMeterTex) ampMeterTex.dispose();
    };
  }, [panelTex, voltMeterTex, ampMeterTex]);

  useFrame((state, delta) => {
    let dirty = false;
    const step = Math.min(1, delta * 10);

    // 1. Central 0-100 voltage knob (startDeg=125 -> +145° from top, sweep=270° clockwise)
    if (knobRef.current) {
      const denom = maxVoltage > 0 ? maxVoltage : 400;
      const frac = Math.max(0, Math.min(1, voltage / denom));
      const targetKnobZ = ((145 - frac * 270) * Math.PI) / 180;
      const diff = targetKnobZ - knobRef.current.rotation.z;
      if (Math.abs(diff) > 0.001) {
        knobRef.current.rotation.z += diff * step;
        dirty = true;
      }
    }

    // 2. Top-left 0-500V voltmeter 3D needle
    if (voltNeedleRef.current) {
      const vFrac = powerOn ? Math.max(0, Math.min(1.04, voltage / 500)) : 0;
      const cAng = (0.5 - vFrac) * (Math.PI * 0.56);
      const targetVZ = Math.atan2(Math.sin(cAng) * 1.098, Math.cos(cAng));
      const diff = targetVZ - voltNeedleRef.current.rotation.z;
      if (Math.abs(diff) > 0.001) {
        voltNeedleRef.current.rotation.z += diff * step;
        dirty = true;
      }
    }

    // 3. Top-right 0-0.8A ammeter 3D needle
    if (ampNeedleRef.current) {
      const aFrac = powerOn ? Math.max(0, Math.min(1.04, current / 0.8)) : 0;
      const cAng = (0.5 - aFrac) * (Math.PI * 0.56);
      const targetAZ = Math.atan2(Math.sin(cAng) * 1.039, Math.cos(cAng));
      const diff = targetAZ - ampNeedleRef.current.rotation.z;
      if (Math.abs(diff) > 0.001) {
        ampNeedleRef.current.rotation.z += diff * step;
        dirty = true;
      }
    }

    // 4. Bottom-left MAIN SWITCH rotary paddle (OFF = -0.35 rad, ON = +0.78 rad)
    if (switchRef.current) {
      const targetSwZ = powerOn ? 0.78 : -0.35;
      const diff = targetSwZ - switchRef.current.rotation.z;
      if (Math.abs(diff) > 0.001) {
        switchRef.current.rotation.z += diff * step;
        dirty = true;
      }
    }

    if (dirty) state.invalidate();
  });

  const footPositions = [
    [-0.155, 0.004, -0.095],
    [0.155, 0.004, -0.095],
    [-0.155, 0.004, 0.095],
    [0.155, 0.004, 0.095],
  ];

  const screwPositions = [
    [-0.160, 0.194, 0.132],
    [0.160, 0.194, 0.132],
    [-0.160, 0.036, 0.132],
    [0.160, 0.036, 0.132],
  ];

  return (
    <group name="instrument-source-ac-triphase-reo">
      {/* 4 rubber feet sitting flush at y = 0 */}
      {footPositions.map((pos, idx) => (
        <mesh key={`foot-${idx}`} position={pos}>
          <cylinderGeometry args={[0.014, 0.015, 0.008, 12]} />
          <meshStandardMaterial color="#1f2937" roughness={0.85} />
        </mesh>
      ))}

      {/* Main light-grey metal enclosure body (y: 0.008 -> 0.224) */}
      <mesh position={[0, 0.116, -0.004]}>
        <boxGeometry args={[0.376, 0.216, 0.252]} />
        <meshLambertMaterial color="#d4d8dc" />
      </mesh>

      {/* Molded blue-grey front bezel frame (top, bottom, left, right) */}
      <mesh position={[0, 0.220, 0.128]}>
        <boxGeometry args={[0.382, 0.014, 0.022]} />
        <meshLambertMaterial color="#6e7780" />
      </mesh>
      <mesh position={[0, 0.012, 0.128]}>
        <boxGeometry args={[0.382, 0.014, 0.022]} />
        <meshLambertMaterial color="#6e7780" />
      </mesh>
      <mesh position={[-0.183, 0.116, 0.128]}>
        <boxGeometry args={[0.016, 0.222, 0.022]} />
        <meshLambertMaterial color="#6e7780" />
      </mesh>
      <mesh position={[0.183, 0.116, 0.128]}>
        <boxGeometry args={[0.016, 0.222, 0.022]} />
        <meshLambertMaterial color="#6e7780" />
      </mesh>

      {/* Brushed aluminum front faceplate */}
      <mesh position={[0, 0.116, 0.128]}>
        <boxGeometry args={[0.352, 0.198, 0.004]} />
        <meshLambertMaterial color="#cfd4d8" />
      </mesh>
      <mesh position={[0, 0.116, 0.1305]}>
        <planeGeometry args={[0.350, 0.196]} />
        <meshLambertMaterial map={panelTex || undefined} />
      </mesh>

      {/* 4 corner mounting screws */}
      {screwPositions.map((pos, idx) => (
        <mesh key={`screw-${idx}`} position={pos} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0055, 0.0055, 0.003, 12]} />
          <meshStandardMaterial color="#9ca3af" metalness={0.75} roughness={0.3} />
        </mesh>
      ))}

      {/* Top-Left Analog Voltmeter (0-500V) with live 3D needle */}
      <group position={[-0.088, 0.156, 0.133]}>
        <mesh>
          <boxGeometry args={[0.082, 0.048, 0.008]} />
          <meshStandardMaterial color="#17191c" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0, 0.0045]}>
          <planeGeometry args={[0.074, 0.040]} />
          <meshLambertMaterial map={voltMeterTex || undefined} />
        </mesh>
        <group ref={voltNeedleRef} position={[0, -0.0184, 0.0056]} rotation={[0, 0, 0.92]}>
          <mesh position={[0, 0.0145, 0]}>
            <boxGeometry args={[0.0012, 0.029, 0.0008]} />
            <meshLambertMaterial color="#111827" />
          </mesh>
        </group>
      </group>

      {/* Top-Right Analog Ammeter (0-0.8A) with live 3D needle */}
      <group position={[0.105, 0.156, 0.133]}>
        <mesh>
          <boxGeometry args={[0.064, 0.040, 0.008]} />
          <meshStandardMaterial color="#17191c" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0, 0.0045]}>
          <planeGeometry args={[0.056, 0.032]} />
          <meshLambertMaterial map={ampMeterTex || undefined} />
        </mesh>
        <group ref={ampNeedleRef} position={[0, -0.0147, 0.0056]} rotation={[0, 0, 0.89]}>
          <mesh position={[0, 0.0115, 0]}>
            <boxGeometry args={[0.0011, 0.023, 0.0008]} />
            <meshLambertMaterial color="#111827" />
          </mesh>
        </group>
      </group>

      {/* Central Large Black Fluted Voltage Adjustment Knob (live rotation) */}
      <group ref={knobRef} position={[0.015, 0.108, 0.132]} rotation={[0, 0, (145 * Math.PI) / 180]}>
        {/* Lower skirt */}
        <mesh position={[0, 0, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.028, 0.016, 18]} />
          <meshStandardMaterial color="#181a1d" roughness={0.38} />
        </mesh>
        {/* Main fluted grip body */}
        <mesh position={[0, 0, 0.024]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.019, 0.022, 0.024, 14]} />
          <meshStandardMaterial color="#111316" roughness={0.42} />
        </mesh>
        {/* Light grey center cap */}
        <mesh position={[0, 0, 0.0365]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.011, 0.011, 0.002, 16]} />
          <meshLambertMaterial color="#c8cdd2" />
        </mesh>
        {/* White pointer bar on skirt (pointing +Y at rotZ = 0) */}
        <mesh position={[0, 0.021, 0.016]}>
          <boxGeometry args={[0.003, 0.012, 0.003]} />
          <meshLambertMaterial color="#f8fafc" />
        </mesh>
      </group>

      {/* Bottom-Left Industrial Main Rotary Switch (clickable ON/OFF) */}
      <group
        position={[-0.095, 0.056, 0.133]}
        onClick={(e) => {
          e.stopPropagation();
          if (onTogglePower) onTogglePower();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Square black switch plate */}
        <mesh>
          <boxGeometry args={[0.052, 0.052, 0.008]} />
          <meshStandardMaterial color="#1f2328" roughness={0.45} />
        </mesh>
        {/* Power indicator LED on plate corner */}
        <mesh position={[0.018, 0.018, 0.005]}>
          <sphereGeometry args={[0.0032, 10, 10]} />
          <meshLambertMaterial
            color={powerOn ? '#22c55e' : '#374151'}
            emissive={powerOn ? '#22c55e' : '#000000'}
            emissiveIntensity={powerOn ? 1.3 : 0}
          />
        </mesh>
        {/* Circular rotary hub */}
        <mesh position={[0, 0, 0.010]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.016, 0.018, 0.014, 16]} />
          <meshStandardMaterial color="#14171a" roughness={0.4} />
        </mesh>
        {/* Rotating paddle handle */}
        <group ref={switchRef} position={[0, 0, 0.020]} rotation={[0, 0, -0.35]}>
          <mesh position={[0.006, 0, 0]}>
            <boxGeometry args={[0.030, 0.013, 0.016]} />
            <meshStandardMaterial color="#181b1f" roughness={0.4} />
          </mesh>
          <mesh position={[0.008, 0, 0.0085]}>
            <boxGeometry args={[0.022, 0.006, 0.002]} />
            <meshLambertMaterial color={powerOn ? '#ef4444' : '#d1d5db'} />
          </mesh>
        </group>
      </group>

      {/* Three Black Fuse Holders (F1.1, F1.2, F1.3) */}
      {[0.036, 0.064, 0.092].map((fx, idx) => (
        <group key={`fuse-${idx}`} position={[fx, 0.079, 0.133]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0085, 0.0095, 0.008, 14]} />
            <meshStandardMaterial color="#181a1d" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0, 0.005]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.006, 0.0065, 0.004, 12]} />
            <meshLambertMaterial color="#272a2f" />
          </mesh>
        </group>
      ))}

      {/* Output 4mm Banana Terminals: L1, L2, L3, N, PE */}
      {SOURCE_AC_TRIPHASE_SPEC.terminals.map((term) => (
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
