import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { BadgeSprite } from './spriteBadge.jsx';

const NO_RAYCAST = () => null;
const HITBOX_RADIUS =
  typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 0.032 : 0.024;

/**
 * Context providing the currently hovered checklist wiring step:
 * { from: 'inst:term', to: 'inst:term', color: '#ef4444' } | null
 */
export const HighlightTerminalContext = createContext(null);

/**
 * Interactive 4mm Laboratory Banana Terminal Socket.
 * - Uses pure WebGL <BadgeSprite> when showLabels is ON (0 DOM reflows & no stuck hover!).
 * - Uses <Html> ONLY on the single hovered / selected / guided socket.
 * - Pulses & glows automatically when its terminal is part of the hovered checklist step!
 */
export default function TerminalSocket({
  instrumentId,
  terminalId,
  shortLabel,
  label,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  labelOffset = [0, 0.032, 0],
  socketColor = '#dc2626',
  selectedTerminal,
  onSelectTerminal,
  onHoverTerminal,
  showLabels = false,
}) {
  const [hovered, setHovered] = useState(false);
  const pulseRingRef = useRef();
  const phaseRef = useRef(0);
  const { invalidate } = useThree();

  useEffect(() => () => { document.body.style.cursor = 'auto'; }, []);

  const fullId = `${instrumentId}:${terminalId}`;
  const isSelected = selectedTerminal === fullId;
  const isTargetCandidate = Boolean(selectedTerminal && selectedTerminal !== fullId);

  const guide = useContext(HighlightTerminalContext);
  const isGuideHighlighted = Boolean(guide && (guide.from === fullId || guide.to === fullId));
  const guideColor = guide?.color || '#38bdf8';

  useFrame((_, rawDelta) => {
    if (!isGuideHighlighted || !pulseRingRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    phaseRef.current += delta * 6.5;
    const s = 1.0 + 0.34 * (0.5 + 0.5 * Math.sin(phaseRef.current));
    pulseRingRef.current.scale.set(s, s, 1);
    invalidate();
  });

  const handleSelect = (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    if (onSelectTerminal) onSelectTerminal(fullId);
  };

  const handleEnter = (e) => {
    if (e?.pointerType === 'touch') return;
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    setHovered(true);
    if (onHoverTerminal) onHoverTerminal(fullId);
    document.body.style.cursor = 'pointer';
  };

  const handleLeave = (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    setHovered(false);
    if (onHoverTerminal) onHoverTerminal((prev) => (prev === fullId ? null : prev));
    document.body.style.cursor = 'auto';
  };

  const showActiveHtml = hovered || isSelected || isGuideHighlighted;

  return (
    <group position={position}>
      {/* Socket geometry (rotated to face panel normal) */}
      <group rotation={rotation}>
        {/* Enlarged invisible click hitbox sphere (radius 0.024m) */}
        <mesh
          position={[0, 0.008, 0]}
          onClick={handleSelect}
          onPointerOver={handleEnter}
          onPointerOut={handleLeave}
        >
          <sphereGeometry args={[HITBOX_RADIUS, 10, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Outer insulated 4mm banana collar */}
        <mesh raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.0098, 0.0108, 0.016, 14]} />
          <meshLambertMaterial
            color={
              isSelected
                ? '#facc15'
                : isGuideHighlighted
                ? guideColor
                : hovered && isTargetCandidate
                ? '#22c55e'
                : socketColor
            }
            emissive={
              isSelected
                ? '#eab308'
                : isGuideHighlighted
                ? guideColor
                : hovered
                ? isTargetCandidate
                  ? '#22c55e'
                  : socketColor
                : '#000000'
            }
            emissiveIntensity={isGuideHighlighted ? 1.25 : isSelected ? 0.9 : hovered ? 0.7 : 0}
          />
        </mesh>

        {/* Brass inner bore */}
        <mesh position={[0, 0.0085, 0]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.0046, 0.0046, 0.003, 10]} />
          <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* Active selection / magnetic target ring */}
        {(isSelected || hovered) && (
          <mesh position={[0, 0.011, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={NO_RAYCAST}>
            <ringGeometry args={[0.0125, 0.0195, 20]} />
            <meshBasicMaterial
              color={isSelected ? '#facc15' : isTargetCandidate ? '#4ade80' : '#38bdf8'}
              transparent
              opacity={0.95}
              side={2}
            />
          </mesh>
        )}

        {/* Animated pulsing guidance halo when hovered in checklist */}
        {isGuideHighlighted && (
          <mesh
            ref={pulseRingRef}
            position={[0, 0.0125, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={NO_RAYCAST}
          >
            <ringGeometry args={[0.015, 0.025, 22]} />
            <meshBasicMaterial color={guideColor} transparent opacity={0.95} side={2} />
          </mesh>
        )}
      </group>

      {/* Pure WebGL billboard pill when showLabels is ON (non-raycasted, 0 DOM reflows!) */}
      {showLabels && !showActiveHtml && (
        <BadgeSprite
          text={shortLabel || terminalId}
          position={labelOffset}
          height={0.015}
        />
      )}

      {/* Rich <Html> pill ONLY for the 1 hovered / selected / guided socket */}
      {showActiveHtml && (
        <Html position={labelOffset} center zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={handleSelect}
            onMouseEnter={handleEnter}
            onMouseLeave={handleLeave}
            style={
              isGuideHighlighted && !isSelected
                ? { borderColor: guideColor, boxShadow: `0 0 10px ${guideColor}` }
                : undefined
            }
            className={`cursor-pointer whitespace-nowrap rounded px-1.5 py-0.5 font-bold shadow-md border leading-none transition-transform ${
              isSelected
                ? 'bg-amber-400 text-slate-950 border-amber-200 text-[10px] scale-110'
                : isGuideHighlighted
                ? 'bg-slate-950 text-white text-[10px] scale-110'
                : hovered && isTargetCandidate
                ? 'bg-emerald-500 text-slate-950 border-emerald-200 text-[10px] scale-110'
                : 'bg-sky-500 text-slate-950 border-sky-200 text-[10px] scale-105'
            }`}
          >
            {hovered || isGuideHighlighted ? label : shortLabel}
          </button>
        </Html>
      )}
    </group>
  );
}
