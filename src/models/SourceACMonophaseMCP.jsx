import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import TerminalSocket from './TerminalSocket.jsx';

export const SOURCE_AC_MONOPHASE_SPEC = {
  id: 'source_ac_monophase',
  modelCode: '02',
  name: 'Source AC Monophasée MCP M10-530-10',
  shortName: 'Source AC 1~ MCP',
  category: 'source',
  specs: 'Monophasé 0–250 V~ • 4.5 A • Pôles AC (~1 / ~2) non polarisés',
  footprint: { width: 0.24, depth: 0.21, height: 0.168 },
  defaultPosition: [-0.54, 0, -0.14],
  terminals: [
    {
      id: 'Ph',
      label: 'Sortie AC (~1)',
      shortLabel: '~1',
      color: '#dc2626',
      socketColor: '#0f766e',
      localPos: [-0.076, 0.032, 0.111],
    },
    {
      id: 'N',
      label: 'Sortie AC (~2)',
      shortLabel: '~2',
      color: '#2563eb',
      socketColor: '#0f766e',
      localPos: [-0.044, 0.032, 0.111],
    },
  ],
};

function createFrontPanelTexture() {
  if (typeof document === 'undefined') return null;

  const width = 960;
  const height = 560;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Warm beige/off-white painted steel faceplate
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#d6d1c6');
  bg.addColorStop(1, '#c8c2b6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Panel spans x in [-0.118, 0.118] (W=0.236), y in [0.009, 0.147] (H=0.138)
  const toX = (lx) => ((lx + 0.118) / 0.236) * width;
  const toY = (ly) => ((0.147 - ly) / 0.138) * height;

  // Double horizontal navy-blue accent pinstripe near bottom
  ctx.fillStyle = '#1d4e89';
  ctx.fillRect(0, toY(0.0345), width, 6);
  ctx.fillRect(0, toY(0.030), width, 3);

  // Top-left MCP blue logo badge
  const bx = toX(-0.095);
  const by = toY(0.135);
  ctx.fillStyle = '#1d4e89';
  ctx.fillRect(bx, by, 148, 66);
  ctx.fillStyle = '#e5eef7';
  ctx.font = 'italic bold 42px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MCP', bx + 70, by + 42);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText('®', bx + 130, by + 22);
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText('lab electronics', bx + 74, by + 59);

  // Top-right model and title
  ctx.fillStyle = '#111827';
  ctx.textAlign = 'right';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('M10-530-10', toX(0.104), toY(0.125));
  ctx.font = '900 28px Arial, sans-serif';
  ctx.fillText('AC POWER SOURCE', toX(0.104), toY(0.112));

  // Bottom-left rating above banana jacks
  ctx.textAlign = 'center';
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('AC 0~250V/4.5A', toX(-0.060), toY(0.044));

  // Bottom-right ON / OFF labels next to rocker switch
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillText('ON', toX(0.092), toY(0.041));
  ctx.fillText('OFF', toX(0.092), toY(0.022));

  // Large 0..250V circular scale around center-right knob
  const knobCx = toX(0.024);
  const knobCy = toY(0.072);
  const tickInner = 104;
  const tickMinor = 122;
  const tickMajor = 138;
  const labelR = 160;

  // 0 at 160 deg (lower-left), clockwise 295 deg to 250
  const startDeg = 160;
  const sweepDeg = 295;
  ctx.strokeStyle = '#111827';
  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let v = 0; v <= 250; v += 5) {
    const frac = v / 250;
    const rad = ((startDeg + frac * sweepDeg) * Math.PI) / 180;
    const isMajor = v % 10 === 0;
    ctx.lineWidth = isMajor ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(knobCx + Math.cos(rad) * tickInner, knobCy + Math.sin(rad) * tickInner);
    ctx.lineTo(
      knobCx + Math.cos(rad) * (isMajor ? tickMajor : tickMinor),
      knobCy + Math.sin(rad) * (isMajor ? tickMajor : tickMinor)
    );
    ctx.stroke();

    if (isMajor) {
      ctx.font = 'bold 17px Arial, sans-serif';
      ctx.fillText(
        String(v),
        knobCx + Math.cos(rad) * labelR,
        knobCy + Math.sin(rad) * labelR
      );
    }
  }
  ctx.textBaseline = 'alphabetic';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createTopVentTexture() {
  if (typeof document === 'undefined') return null;

  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#cdc8bc';
  ctx.fillRect(0, 0, w, h);

  // Three front groups of ventilation slots matching photo
  ctx.fillStyle = '#2d3135';
  const groups = [75, 205, 345];
  groups.forEach((gx) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(gx + i * 12, 290, 5, 36);
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function SourceACMonophaseMCP({
  instrumentId = SOURCE_AC_MONOPHASE_SPEC.id,
  voltage = 0,
  powerOn = false,
  onTogglePower,
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const knobRef = useRef();
  const panelTex = useMemo(() => createFrontPanelTexture(), []);
  const topTex = useMemo(() => createTopVentTexture(), []);

  useEffect(() => {
    return () => {
      if (panelTex) panelTex.dispose();
      if (topTex) topTex.dispose();
    };
  }, [panelTex, topTex]);

  useFrame((state, delta) => {
    if (!knobRef.current) return;
    const frac = Math.max(0, Math.min(1, voltage / 250));
    const targetRotZ = ((110 - frac * 295) * Math.PI) / 180;
    const diff = targetRotZ - knobRef.current.rotation.z;
    if (Math.abs(diff) > 0.001) {
      knobRef.current.rotation.z += diff * Math.min(1, delta * 12);
      state.invalidate();
    }
  });

  const footPositions = [
    [-0.092, 0.004, -0.076],
    [0.092, 0.004, -0.076],
    [-0.092, 0.004, 0.076],
    [0.092, 0.004, 0.076],
  ];

  return (
    <group name="instrument-source-ac-monophase-mcp">
      {/* 4 black rubber feet sitting flush at y = 0 */}
      {footPositions.map((pos, idx) => (
        <mesh key={`foot-${idx}`} position={pos}>
          <cylinderGeometry args={[0.011, 0.012, 0.008, 12]} />
          <meshStandardMaterial color="#18181b" roughness={0.85} />
        </mesh>
      ))}

      {/* Main beige sheet-metal enclosure (y: 0.008 -> 0.148) */}
      <mesh position={[0, 0.078, 0]}>
        <boxGeometry args={[0.240, 0.140, 0.210]} />
        <meshLambertMaterial color="#ccc6ba" />
      </mesh>

      {/* Top panel with vent slots */}
      <mesh position={[0, 0.1485, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.236, 0.206]} />
        <meshLambertMaterial map={topTex || undefined} />
      </mesh>

      {/* Top carry handle (black strap + two chrome end brackets) */}
      <group position={[0, 0.158, 0.005]}>
        <mesh position={[0, 0.004, 0]}>
          <boxGeometry args={[0.132, 0.010, 0.022]} />
          <meshStandardMaterial color="#232629" roughness={0.55} />
        </mesh>
        <mesh position={[-0.072, -0.001, 0]}>
          <boxGeometry args={[0.028, 0.014, 0.026]} />
          <meshStandardMaterial color="#d4d8dc" metalness={0.82} roughness={0.22} />
        </mesh>
        <mesh position={[0.072, -0.001, 0]}>
          <boxGeometry args={[0.028, 0.014, 0.026]} />
          <meshStandardMaterial color="#d4d8dc" metalness={0.82} roughness={0.22} />
        </mesh>
      </group>

      {/* Front bezel rim & printed faceplate */}
      <mesh position={[0, 0.078, 0.1055]}>
        <planeGeometry args={[0.236, 0.138]} />
        <meshLambertMaterial map={panelTex || undefined} />
      </mesh>

      {/* White Recessed European Schuko AC Outlet (left-middle) */}
      <group position={[-0.064, 0.085, 0.109]}>
        <mesh>
          <boxGeometry args={[0.056, 0.056, 0.010]} />
          <meshLambertMaterial color="#ecebe7" />
        </mesh>
        <mesh position={[0, 0, 0.004]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.021, 0.021, 0.004, 18]} />
          <meshLambertMaterial color="#d4d4d0" />
        </mesh>
        <mesh position={[-0.009, 0.001, 0.0062]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0028, 0.0028, 0.002, 12]} />
          <meshStandardMaterial color="#171717" roughness={0.8} />
        </mesh>
        <mesh position={[0.009, 0.001, 0.0062]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0028, 0.0028, 0.002, 12]} />
          <meshStandardMaterial color="#171717" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.001, 0.0063]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0024, 0.0024, 0.002, 12]} />
          <meshStandardMaterial color="#9ca3af" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.017, 0.0065]}>
          <boxGeometry args={[0.005, 0.006, 0.004]} />
          <meshStandardMaterial color="#b4b8bc" metalness={0.82} roughness={0.25} />
        </mesh>
        <mesh position={[0, -0.017, 0.0065]}>
          <boxGeometry args={[0.005, 0.006, 0.004]} />
          <meshStandardMaterial color="#b4b8bc" metalness={0.82} roughness={0.25} />
        </mesh>
      </group>

      {/* Large White-Faced Rotary Voltage Control Knob (live rotation) */}
      <group ref={knobRef} position={[0.024, 0.072, 0.106]} rotation={[0, 0, (110 * Math.PI) / 180]}>
        <mesh position={[0, 0, 0.010]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.024, 0.025, 0.020, 20]} />
          <meshLambertMaterial color="#3c4043" />
        </mesh>
        <mesh position={[0, 0, 0.021]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0225, 0.023, 0.004, 20]} />
          <meshLambertMaterial color="#e8e5dc" />
        </mesh>
        {/* Pointer tick pointing +Y at rotZ = 0 */}
        <mesh position={[0, 0.015, 0.0232]}>
          <boxGeometry args={[0.0022, 0.008, 0.0012]} />
          <meshStandardMaterial color="#1f2937" roughness={0.4} />
        </mesh>
      </group>

      {/* Illuminated Green Rocker Power Switch (clickable ON/OFF) */}
      <group
        position={[0.073, 0.032, 0.107]}
        onClick={(e) => {
          if (!onTogglePower) return;
          e.stopPropagation();
          onTogglePower();
        }}
        onPointerOver={(e) => {
          if (!onTogglePower) return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          if (!onTogglePower) return;
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh>
          <boxGeometry args={[0.026, 0.020, 0.006]} />
          <meshStandardMaterial color="#111827" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.004]} rotation={[powerOn ? -0.2 : 0.2, 0, 0]}>
          <boxGeometry args={[0.019, 0.014, 0.006]} />
          <meshLambertMaterial
            color="#15803d"
            emissive={powerOn ? '#22c55e' : '#000000'}
            emissiveIntensity={powerOn ? 1.1 : 0}
          />
        </mesh>
      </group>

      {/* Front 4mm Banana Terminals: Ph & N (dark teal-green sockets) */}
      {SOURCE_AC_MONOPHASE_SPEC.terminals.map((term) => (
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
