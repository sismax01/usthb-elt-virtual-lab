import React, { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import TerminalSocket from './TerminalSocket.jsx';

export const OSCILLOSCOPE_SPEC = {
  id: 'oscilloscope',
  modelCode: '16',
  name: 'Oscilloscope Bicourbe X-Y (Labo USTHB)',
  shortName: 'Oscilloscope',
  category: 'meter',
  specs: '2×20 MHz • Mode X-Y Cycle B(H) • CH1 (X) / CH2 (Y) / GND',
  footprint: { width: 0.34, depth: 0.28 },
  defaultPosition: [0.42, 0, -0.14],
  terminals: [
    {
      id: 'X',
      shortLabel: 'X',
      label: 'Oscillo X (CH1 / Voie X)',
      color: '#eab308',
      socketColor: '#ca8a04',
      localPos: [0.022, 0.036, 0.138],
      rotation: [Math.PI / 2, 0, 0],
    },
    {
      id: 'Y',
      shortLabel: 'Y',
      label: 'Oscillo Y (CH2 / Voie Y)',
      color: '#2563eb',
      socketColor: '#2563eb',
      localPos: [0.072, 0.036, 0.138],
      rotation: [Math.PI / 2, 0, 0],
    },
    {
      id: 'GND',
      shortLabel: 'GND',
      label: 'Oscillo GND (Masse)',
      color: '#111827',
      socketColor: '#18181b',
      localPos: [0.122, 0.036, 0.138],
      rotation: [Math.PI / 2, 0, 0],
    },
  ],
};

function createOscilloscopeCrtTexture({ active = false, vx = 0, vy = 0, mode = 'xy' } = {}) {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 410;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Deep phosphor-green CRT tube background
  const bg = ctx.createRadialGradient(256, 205, 30, 256, 205, 300);
  bg.addColorStop(0, '#092d1b');
  bg.addColorStop(0.65, '#051e12');
  bg.addColorStop(1, '#021009');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 410);

  const padX = 26;
  const padY = 25;
  const gridW = 512 - padX * 2;
  const gridH = 410 - padY * 2;
  const cols = 10;
  const rows = 8;
  const stepX = gridW / cols;
  const stepY = gridH / rows;
  const midX = padX + gridW / 2;
  const midY = padY + gridH / 2;

  // Graticule grid lines (10x8 divisions)
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.24)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= cols; i++) {
    const x = padX + i * stepX;
    ctx.beginPath();
    ctx.moveTo(x, padY);
    ctx.lineTo(x, padY + gridH);
    ctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    const y = padY + j * stepY;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(padX + gridW, y);
    ctx.stroke();
  }

  // Highlighted center axes with fine subdivision ticks
  ctx.strokeStyle = 'rgba(134, 239, 172, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(padX, midY);
  ctx.lineTo(padX + gridW, midY);
  ctx.moveTo(midX, padY);
  ctx.lineTo(midX, padY + gridH);
  ctx.stroke();

  ctx.lineWidth = 1.2;
  for (let i = 0; i <= cols * 5; i++) {
    const x = padX + (i * stepX) / 5;
    ctx.beginPath();
    ctx.moveTo(x, midY - 4);
    ctx.lineTo(x, midY + 4);
    ctx.stroke();
  }
  for (let j = 0; j <= rows * 5; j++) {
    const y = padY + (j * stepY) / 5;
    ctx.beginPath();
    ctx.moveTo(midX - 4, y);
    ctx.lineTo(midX + 4, y);
    ctx.stroke();
  }

  const strokePoints = (pts, close = false) => {
    const drawPass = (strokeStyle, lineWidth) => {
      ctx.beginPath();
      pts.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      if (close) ctx.closePath();
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.stroke();
    };
    drawPass('rgba(34, 197, 94, 0.20)', 15);
    drawPass('rgba(74, 222, 128, 0.45)', 7.5);
    drawPass('rgba(134, 239, 172, 0.88)', 3.4);
    drawPass('#ecfdf5', 1.5);
  };

  if (!active) {
    // Unpowered / unwired: dim flat baseline or center dot
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
    ctx.lineWidth = 2;
    if (mode === 'xy') {
      ctx.beginPath();
      ctx.arc(midX, midY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(134, 239, 172, 0.55)';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(padX, midY);
      ctx.lineTo(padX + gridW, midY);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(134, 239, 172, 0.55)';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SIGNAL OFF / 0 V', padX + 8, padY + 18);
  } else {
    // Normalize amplitudes against nominal 50 V~ operating point (vx ~ 5 V rms, vy ~ 1.93 V rms)
    const scaleX = Math.max(0.15, Math.min(1.05, vx / 5.0));
    const scaleY = Math.max(0.15, Math.min(1.05, vy / 1.95));

    if (mode === 'vc') {
      // Step 3 (TP2-ELT1.pdf): Sinusoidal vc(t) ~ B(t)
      const pts = [];
      const ampY = gridH * 0.34 * scaleY;
      for (let i = 0; i <= 140; i++) {
        const u = i / 140;
        const x = padX + u * gridW;
        const y = midY - Math.sin(u * Math.PI * 4) * ampY;
        pts.push([x, y]);
      }
      strokePoints(pts, false);
      ctx.fillStyle = 'rgba(134, 239, 172, 0.9)';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('MODE: Y(t)  vc(t) ~ B(t)', padX + 8, padY + 18);
      ctx.textAlign = 'right';
      ctx.fillText('CH2: 1V/d  TB: 5ms/d', padX + gridW - 8, padY + gridH - 10);
    } else if (mode === 'vr') {
      // Step 4 (TP2-ELT1.pdf): Peaked/distorted magnetizing current vr(t) ~ H(t)
      const pts = [];
      const ampY = gridH * 0.36 * scaleX;
      for (let i = 0; i <= 160; i++) {
        const u = i / 160;
        const th = u * Math.PI * 4;
        // Odd harmonics (3rd + 5th) produce authentic peaked ferromagnetic magnetizing current
        const wave = 0.72 * Math.sin(th) - 0.24 * Math.sin(3 * th) + 0.08 * Math.sin(5 * th);
        pts.push([padX + u * gridW, midY - wave * ampY]);
      }
      strokePoints(pts, false);
      ctx.fillStyle = 'rgba(134, 239, 172, 0.9)';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('MODE: X(t)  vr(t) ~ H(t)', padX + 8, padY + 18);
      ctx.textAlign = 'right';
      ctx.fillText('CH1: 2V/d  TB: 5ms/d', padX + gridW - 8, padY + gridH - 10);
    } else {
      // Step 5 (TP2-ELT1.pdf): X-Y ferromagnetic hysteresis B(H) loop
      const samples = 140;
      const ampX = gridW * 0.37 * scaleX;
      const ampY = gridH * 0.35 * scaleY;
      const hc = 0.28;
      const k = 2.65;
      const loopPts = [];
      for (let i = 0; i <= samples; i++) {
        const theta = (i / samples) * Math.PI * 2;
        const hNorm = Math.cos(theta);
        const dH = -Math.sin(theta);
        const shift = dH >= 0 ? -hc : hc;
        const bCore = Math.tanh(k * (hNorm + shift));
        const bNorm = (bCore + 0.14 * hNorm) / (Math.tanh(k * (1 + hc)) + 0.14);
        loopPts.push([midX + hNorm * ampX, midY - bNorm * ampY]);
      }
      strokePoints(loopPts, true);
      ctx.fillStyle = 'rgba(134, 239, 172, 0.9)';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('MODE: X-Y  B(H)', padX + 8, padY + 18);
      ctx.textAlign = 'right';
      ctx.fillText('CH1: 2V/d  CH2: 1V/d', padX + gridW - 8, padY + gridH - 10);
      ctx.textAlign = 'left';
      ctx.fillText('B (Y)', midX + 8, padY + 18);
      ctx.textAlign = 'right';
      ctx.fillText('H (X)', padX + gridW - 8, midY - 8);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createControlPanelTexture() {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Light-grey anodized aluminum front panel (Hameg/GW-Instek style)
  ctx.fillStyle = '#dfe3e8';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle section boxes
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 18, 226, 175);
  ctx.strokeRect(256, 18, 240, 175);
  ctx.strokeRect(14, 210, 482, 156);

  // Header band
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(14, 18, 226, 26);
  ctx.fillRect(256, 18, 240, 26);
  ctx.fillRect(14, 210, 482, 24);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VERTICAL  CH1(X) / CH2(Y)', 127, 36);
  ctx.fillText('TIME/DIV  •  X-Y MODE', 376, 36);
  ctx.fillText('ENTRÉES  •  VOIES X / Y / MASSE', 255, 227);

  // Scale rings around knobs
  const drawDialTicks = (cx, cy, r) => {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI * 0.78 + (i / 11) * Math.PI * 1.56;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 7));
      ctx.stroke();
    }
  };
  drawDialTicks(76, 118, 34);
  drawDialTicks(184, 118, 34);
  drawDialTicks(376, 118, 44);

  // Labels
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillText('VOLTS/DIV', 76, 176);
  ctx.fillText('VOLTS/DIV', 184, 176);
  ctx.fillText('X-Y  /  ms', 376, 180);

  // Input labels aligned above the 3 lower banana/BNC terminals
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillStyle = '#a16207';
  ctx.fillText('CH1 / X', 92, 266);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillText('CH2 / Y', 256, 266);
  ctx.fillStyle = '#0f172a';
  ctx.fillText('GND ⏚', 420, 266);

  // Brand label
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HM-203 LABO USTHB  20 MHz', 22, 354);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export default function OscilloscopeLab({
  instrumentId = OSCILLOSCOPE_SPEC.id,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
  hysteresisActive = false,
  oscilloscopeData = null,
  oscMode = 'xy',
}) {
  const { invalidate } = useThree();
  const qVx = Math.round((oscilloscopeData?.vx || 0) * 10) / 10;
  const qVy = Math.round((oscilloscopeData?.vy || 0) * 10) / 10;

  const crtTex = useMemo(
    () => createOscilloscopeCrtTexture({ active: hysteresisActive, vx: qVx, vy: qVy, mode: oscMode }),
    [hysteresisActive, qVx, qVy, oscMode]
  );
  const panelTex = useMemo(() => createControlPanelTexture(), []);

  useEffect(() => {
    invalidate();
    return () => {
      if (crtTex) crtTex.dispose();
    };
  }, [crtTex, invalidate]);

  useEffect(() => {
    return () => {
      if (panelTex) panelTex.dispose();
    };
  }, [panelTex]);

  return (
    <group name="instrument-oscilloscope-lab">
      {/* Rubber feet (base sits cleanly at y = 0) */}
      {[
        [-0.13, 0.004, -0.095],
        [0.13, 0.004, -0.095],
        [-0.13, 0.004, 0.095],
        [0.13, 0.004, 0.095],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.012, 0.013, 0.008, 12]} />
          <meshStandardMaterial color="#18181b" roughness={0.75} />
        </mesh>
      ))}

      {/* Main light-grey metal enclosure */}
      <mesh position={[0, 0.086, 0]}>
        <boxGeometry args={[0.32, 0.156, 0.26]} />
        <meshStandardMaterial color="#cbd2d9" roughness={0.48} metalness={0.18} />
      </mesh>

      {/* Dark charcoal front bezel frame */}
      <mesh position={[0, 0.086, 0.128]}>
        <boxGeometry args={[0.326, 0.162, 0.012]} />
        <meshStandardMaterial color="#27272a" roughness={0.5} metalness={0.08} />
      </mesh>

      {/* Recessed light-grey front faceplate */}
      <mesh position={[0, 0.086, 0.1342]}>
        <planeGeometry args={[0.308, 0.146]} />
        <meshStandardMaterial color="#dde1e6" roughness={0.45} metalness={0.08} />
      </mesh>

      {/* Left dark CRT hood/bezel */}
      <mesh position={[-0.082, 0.096, 0.136]}>
        <boxGeometry args={[0.132, 0.11, 0.01]} />
        <meshStandardMaterial color="#18181b" roughness={0.45} />
      </mesh>

      {/* Crisp phosphor-green CRT screen displaying X-Y B(H) hysteresis loop */}
      <mesh position={[-0.082, 0.096, 0.1415]}>
        <planeGeometry args={[0.118, 0.095]} />
        <meshStandardMaterial
          map={crtTex}
          emissive="#14532d"
          emissiveMap={crtTex}
          emissiveIntensity={hysteresisActive ? 0.65 : 0.18}
          roughness={0.22}
        />
      </mesh>

      {/* Power switch & green power LED below CRT */}
      <group position={[-0.122, 0.028, 0.137]}>
        <mesh>
          <boxGeometry args={[0.016, 0.012, 0.01]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.4} />
        </mesh>
        <mesh position={[0.022, 0, 0.002]}>
          <sphereGeometry args={[0.0038, 12, 12]} />
          <meshStandardMaterial
            color="#22c55e"
            emissive="#22c55e"
            emissiveIntensity={1.2}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Intensity / Focus small trimmer knobs under CRT */}
      {[-0.072, -0.044].map((xPos, idx) => (
        <mesh key={idx} position={[xPos, 0.028, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0065, 0.007, 0.012, 12]} />
          <meshStandardMaterial color="#334155" roughness={0.45} />
        </mesh>
      ))}

      {/* Right control panel silkscreen */}
      <mesh position={[0.072, 0.086, 0.1346]}>
        <planeGeometry args={[0.156, 0.14]} />
        <meshStandardMaterial map={panelTex} roughness={0.42} />
      </mesh>

      {/* CH1 (X) Volts/Div rotary knob */}
      <group position={[0.02, 0.114, 0.143]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.011, 0.0125, 0.016, 16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.009, 0]}>
          <cylinderGeometry args={[0.0065, 0.007, 0.005, 14]} />
          <meshStandardMaterial color="#ca8a04" roughness={0.38} />
        </mesh>
      </group>

      {/* CH2 (Y) Volts/Div rotary knob */}
      <group position={[0.056, 0.114, 0.143]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.011, 0.0125, 0.016, 16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.009, 0]}>
          <cylinderGeometry args={[0.0065, 0.007, 0.005, 14]} />
          <meshStandardMaterial color="#2563eb" roughness={0.38} />
        </mesh>
      </group>

      {/* Large Time/Div (X-Y) rotary knob */}
      <group position={[0.112, 0.114, 0.144]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.0155, 0.0175, 0.018, 18]} />
          <meshStandardMaterial color="#18181b" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.0096, 0]}>
          <cylinderGeometry args={[0.011, 0.011, 0.003, 14]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.0115, -0.006]}>
          <boxGeometry args={[0.0025, 0.002, 0.009]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      </group>

      {/* Top carrying handle */}
      <group position={[0, 0.172, -0.01]}>
        <mesh position={[0, 0.01, 0]}>
          <boxGeometry args={[0.19, 0.009, 0.016]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.25} />
        </mesh>
        <mesh position={[-0.09, -0.002, 0]}>
          <boxGeometry args={[0.01, 0.022, 0.016]} />
          <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.35} />
        </mesh>
        <mesh position={[0.09, -0.002, 0]}>
          <boxGeometry args={[0.01, 0.022, 0.016]} />
          <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.35} />
        </mesh>
      </group>

      {/* Metallic BNC/banana collar flanges behind the 3 terminals */}
      {OSCILLOSCOPE_SPEC.terminals.map((term) => (
        <mesh
          key={`collar-${term.id}`}
          position={[term.localPos[0], term.localPos[1], term.localPos[2] - 0.003]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.0115, 0.012, 0.005, 14]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.28} />
        </mesh>
      ))}

      {/* Interactive X, Y, GND terminals */}
      {OSCILLOSCOPE_SPEC.terminals.map((term) => (
        <TerminalSocket
          key={term.id}
          instrumentId={instrumentId}
          terminalId={term.id}
          shortLabel={term.shortLabel}
          label={term.label}
          position={term.localPos}
          rotation={term.rotation}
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
