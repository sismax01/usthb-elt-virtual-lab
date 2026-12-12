import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

const STACK_OFFSET_Y = 0.015;
const NO_RAYCAST = () => null;
const PREVIEW_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.055);
const PREVIEW_SEGMENTS = 20;

// 2D Tabletop Grid for orthogonal A* routing (2cm cells across the 1.80m x 0.84m bench)
const GRID_MIN_X = -0.88;
const GRID_MAX_X = 0.88;
const GRID_MIN_Z = -0.34;
const GRID_MAX_Z = 0.44;
const CELL = 0.02;
const COLS = Math.round((GRID_MAX_X - GRID_MIN_X) / CELL) + 1;
const ROWS = Math.round((GRID_MAX_Z - GRID_MIN_Z) / CELL) + 1;

const toCol = (x) => Math.max(0, Math.min(COLS - 1, Math.round((x - GRID_MIN_X) / CELL)));
const toRow = (z) => Math.max(0, Math.min(ROWS - 1, Math.round((z - GRID_MIN_Z) / CELL)));
const toX = (c) => GRID_MIN_X + c * CELL;
const toZ = (r) => GRID_MIN_Z + r * CELL;

/**
 * Finds the nearest unblocked tabletop grid cell to (startCol, startRow) via tiny BFS.
 */
function nearestFreeCell(c0, r0, blocked) {
  if (!blocked[r0 * COLS + c0]) return [c0, r0];
  for (let rad = 1; rad <= 14; rad++) {
    let best = null;
    let bestD = Infinity;
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const c = c0 + dc;
        const r = r0 + dr;
        if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
        if (!blocked[r * COLS + c]) {
          const d = dc * dc + dr * dr;
          if (d < bestD) {
            bestD = d;
            best = [c, r];
          }
        }
      }
    }
    if (best) return best;
  }
  return [c0, r0];
}

/**
 * Fast orthogonal 2D A* router on the white lab tabletop.
 * Prefers straight runs (turn penalty) and stays strictly in the empty aisles AROUND instruments!
 */
function routeFlatTabletopAStar(startX, startZ, endX, endZ, obstacles) {
  const blocked = new Uint8Array(COLS * ROWS);
  const pad = 0.028;

  for (const obs of obstacles) {
    const c1 = toCol(obs.minX - pad);
    const c2 = toCol(obs.maxX + pad);
    const r1 = toRow(obs.minZ - pad);
    const r2 = toRow(obs.maxZ + pad);
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        blocked[r * COLS + c] = 1;
      }
    }
  }

  const [sc, sr] = nearestFreeCell(toCol(startX), toRow(startZ), blocked);
  const [ec, er] = nearestFreeCell(toCol(endX), toRow(endZ), blocked);

  const total = COLS * ROWS;
  const gScore = new Float32Array(total).fill(1e9);
  const cameFrom = new Int32Array(total).fill(-1);
  const cameDir = new Int8Array(total).fill(-1);
  const closed = new Uint8Array(total);

  const startIdx = sr * COLS + sc;
  const endIdx = er * COLS + ec;
  gScore[startIdx] = 0;

  // Compact binary min-heap for sub-millisecond A*
  const heapIdx = [startIdx];
  const heapF = [Math.abs(ec - sc) + Math.abs(er - sr)];

  const push = (idx, f) => {
    let i = heapIdx.length;
    heapIdx.push(idx);
    heapF.push(f);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heapF[p] <= heapF[i]) break;
      [heapIdx[p], heapIdx[i]] = [heapIdx[i], heapIdx[p]];
      [heapF[p], heapF[i]] = [heapF[i], heapF[p]];
      i = p;
    }
  };

  const pop = () => {
    const top = heapIdx[0];
    const lastI = heapIdx.pop();
    const lastF = heapF.pop();
    if (heapIdx.length > 0) {
      heapIdx[0] = lastI;
      heapF[0] = lastF;
      let i = 0;
      const n = heapIdx.length;
      while (true) {
        let l = i * 2 + 1;
        let r = l + 1;
        let s = i;
        if (l < n && heapF[l] < heapF[s]) s = l;
        if (r < n && heapF[r] < heapF[s]) s = r;
        if (s === i) break;
        [heapIdx[i], heapIdx[s]] = [heapIdx[s], heapIdx[i]];
        [heapF[i], heapF[s]] = [heapF[s], heapF[i]];
        i = s;
      }
    }
    return top;
  };

  const DIRS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let found = false;
  while (heapIdx.length > 0) {
    const cur = pop();
    if (cur === endIdx) {
      found = true;
      break;
    }
    if (closed[cur]) continue;
    closed[cur] = 1;

    const cc = cur % COLS;
    const cr = (cur / COLS) | 0;
    const prevD = cameDir[cur];

    for (let d = 0; d < 4; d++) {
      const nc = cc + DIRS[d][0];
      const nr = cr + DIRS[d][1];
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const nIdx = nr * COLS + nc;
      if (closed[nIdx] || blocked[nIdx]) continue;

      const turnCost = prevD !== -1 && prevD !== d ? 0.6 : 0;
      const tentativeG = gScore[cur] + 1 + turnCost;
      if (tentativeG < gScore[nIdx]) {
        gScore[nIdx] = tentativeG;
        cameFrom[nIdx] = cur;
        cameDir[nIdx] = d;
        push(nIdx, tentativeG + Math.abs(ec - nc) + Math.abs(er - nr));
      }
    }
  }

  if (!found) {
    return [
      [toX(sc), toZ(sr)],
      [toX(ec), toZ(er)],
    ];
  }

  // Reconstruct and keep only corner turning points (clean straight lines!)
  const raw = [];
  let cur = endIdx;
  while (cur !== -1) {
    raw.push([toX(cur % COLS), toZ((cur / COLS) | 0)]);
    cur = cameFrom[cur];
  }
  raw.reverse();

  if (raw.length <= 2) return raw;
  const corners = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++) {
    const prev = corners[corners.length - 1];
    const curr = raw[i];
    const next = raw[i + 1];
    const dx1 = Math.sign(curr[0] - prev[0]);
    const dz1 = Math.sign(curr[1] - prev[1]);
    const dx2 = Math.sign(next[0] - curr[0]);
    const dz2 = Math.sign(next[1] - curr[1]);
    if (dx1 !== dx2 || dz1 !== dz2) {
      corners.push(curr);
    }
  }
  corners.push(raw[raw.length - 1]);
  return corners;
}

/**
 * Builds a clean flat-on-the-tabletop cable curve that routes AROUND every instrument
 * through open aisles (zero climbing over the Variac or cutting through meters!).
 */
function buildCleanTabletopCurve(
  fromPos,
  toPos,
  cableIndex = 0,
  fromStack = 0,
  toStack = 0,
  obstacles = [],
  fromNormal = [0, 1, 0],
  toNormal = [0, 1, 0]
) {
  const nA = new THREE.Vector3(fromNormal[0], fromNormal[1], fromNormal[2]);
  const nB = new THREE.Vector3(toNormal[0], toNormal[1], toNormal[2]);
  const start = new THREE.Vector3(fromPos[0], fromPos[1], fromPos[2]).addScaledVector(nA, fromStack * STACK_OFFSET_Y);
  const end = new THREE.Vector3(toPos[0], toPos[1], toPos[2]).addScaledVector(nB, toStack * STACK_OFFSET_Y);
  const dist = start.distanceTo(end);

  const exitA = start.clone().addScaledVector(nA, 0.028);
  const exitB = end.clone().addScaledVector(nB, 0.028);

  // Short jumpers (e.g. Wattmeter I* <-> V*) use a neat compact overhead bridge
  if (dist < 0.14) {
    const mid = start.clone().lerp(end, 0.5);
    mid.y = Math.max(start.y, end.y) + 0.042;
    const curve = new THREE.CatmullRomCurve3([start, exitA, mid, exitB, end], false, 'centripetal', 0.4);
    return { curve, midPoint: mid };
  }

  const corners = routeFlatTabletopAStar(start.x, start.z, end.x, end.z, obstacles);

  // Distinct 10-lane parallel cable separation (8.5mm center-to-center + vertical stagger)
  // so 2-3 wires sharing the same aisle stay clearly visible side-by-side!
  const benchY = 0.013 + (cableIndex % 5) * 0.0038;
  const laneShift = ((cableIndex % 7) - 3) * 0.0055;

  const rawPts = [start, exitA];
  const aIsTop = Math.abs(fromNormal[1]) > 0.5;
  const bIsTop = Math.abs(toNormal[1]) > 0.5;
  corners.forEach(([cx, cz], i) => {
    const isFirst = i === 0;
    const isLast = i === corners.length - 1;
    const factor = isFirst || isLast ? 0.55 : 1.0;
    const px = cx + laneShift * factor;
    const pz = cz + laneShift * factor;
    if (isFirst && aIsTop && exitA.y > benchY + 0.025) {
      rawPts.push(new THREE.Vector3(px, exitA.y, pz));
    }
    rawPts.push(new THREE.Vector3(px, benchY, pz));
    if (isLast && bIsTop && exitB.y > benchY + 0.025) {
      rawPts.push(new THREE.Vector3(px, exitB.y, pz));
    }
  });
  rawPts.push(exitB, end);

  // Deduplicate any consecutive coincident points
  const pts = [rawPts[0]];
  for (let i = 1; i < rawPts.length; i++) {
    if (rawPts[i].distanceTo(pts[pts.length - 1]) > 0.004) {
      pts.push(rawPts[i]);
    }
  }

  // Build exact LineCurve3 + QuadraticBezierCurve3 rounded corners (convex hull guarantees ZERO dip under table!)
  const path = new THREE.CurvePath();
  if (pts.length === 2) {
    path.add(new THREE.LineCurve3(pts[0], pts[1]));
  } else {
    let prevEnd = pts[0];
    for (let i = 1; i < pts.length - 1; i++) {
      const pPrev = pts[i - 1];
      const pCurr = pts[i];
      const pNext = pts[i + 1];
      const lenIn = pCurr.distanceTo(pPrev);
      const lenOut = pNext.distanceTo(pCurr);
      const r = Math.min(0.022, lenIn * 0.38, lenOut * 0.38);

      const cornerStart = pCurr.clone().lerp(pPrev, r / Math.max(lenIn, 1e-5));
      const cornerEnd = pCurr.clone().lerp(pNext, r / Math.max(lenOut, 1e-5));

      if (prevEnd.distanceTo(cornerStart) > 1e-4) {
        path.add(new THREE.LineCurve3(prevEnd, cornerStart));
      }
      path.add(new THREE.QuadraticBezierCurve3(cornerStart, pCurr, cornerEnd));
      prevEnd = cornerEnd;
    }
    if (prevEnd.distanceTo(pts[pts.length - 1]) > 1e-4) {
      path.add(new THREE.LineCurve3(prevEnd, pts[pts.length - 1]));
    }
  }

  const midPoint = path.getPoint(0.5);
  return { curve: path, midPoint };
}

/**
 * 3D Color-Coded Flat Tabletop A*-Routed Banana Cable.
 */
export default function BananaCable({
  id,
  label = '',
  fromPos,
  toPos,
  fromNormal = [0, 1, 0],
  toNormal = [0, 1, 0],
  fromStack = 0,
  toStack = 0,
  obstacles = [],
  color = '#dc2626',
  index = 0,
  interactionMode = 'wire',
  highlighted = false,
  isCulprit = false,
  dimmed = false,
  onHoverWire,
  onUnplug,
}) {
  const [hovered, setHovered] = useState(false);
  const isLit = hovered || highlighted || isCulprit;
  const showTooltip = hovered || highlighted;

  const { geometry, midPoint } = useMemo(() => {
    const { curve, midPoint: mp } = buildCleanTabletopCurve(
      fromPos,
      toPos,
      index,
      fromStack,
      toStack,
      obstacles,
      fromNormal,
      toNormal
    );
    const radius = isCulprit ? 0.0072 : 0.0050;
    const geo = new THREE.TubeGeometry(curve, 36, radius, 8, false);
    return { geometry: geo, midPoint: mp };
  }, [fromPos, toPos, fromNormal, toNormal, index, fromStack, toStack, obstacles, isCulprit]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useEffect(() => {
    if (interactionMode === 'move' && hovered) {
      setHovered(false);
      if (onHoverWire) onHoverWire((prev) => (prev === id ? null : prev));
      document.body.style.cursor = 'auto';
    }
  }, [interactionMode, hovered, id, onHoverWire]);

  const handleContextMenu = (e) => {
    if (interactionMode === 'move') return;
    e.stopPropagation();
    if (e.nativeEvent && typeof e.nativeEvent.preventDefault === 'function') {
      e.nativeEvent.preventDefault();
    }
    if (onUnplug) onUnplug(id);
  };

  const handleLeftClick = (e) => {
    if (interactionMode !== 'unplug') return;
    e.stopPropagation();
    if (onUnplug) onUnplug(id);
  };

  const fromBootPos = [
    fromPos[0] + fromNormal[0] * (0.015 + fromStack * STACK_OFFSET_Y),
    fromPos[1] + fromNormal[1] * (0.015 + fromStack * STACK_OFFSET_Y),
    fromPos[2] + fromNormal[2] * (0.015 + fromStack * STACK_OFFSET_Y),
  ];
  const toBootPos = [
    toPos[0] + toNormal[0] * (0.015 + toStack * STACK_OFFSET_Y),
    toPos[1] + toNormal[1] * (0.015 + toStack * STACK_OFFSET_Y),
    toPos[2] + toNormal[2] * (0.015 + toStack * STACK_OFFSET_Y),
  ];
  const fromBootRot = Math.abs(fromNormal[2]) > 0.5 ? [Math.PI / 2, 0, 0] : [0, 0, 0];
  const toBootRot = Math.abs(toNormal[2]) > 0.5 ? [Math.PI / 2, 0, 0] : [0, 0, 0];
  const wireColor = isCulprit ? '#ef4444' : color;
  const wireEmissive = isCulprit
    ? '#ef4444'
    : isLit
    ? interactionMode === 'unplug'
      ? '#ef4444'
      : color
    : '#000000';
  const wireEmissiveIntensity = isCulprit ? 0.95 : isLit ? 0.65 : 0;

  return (
    <group>
      <mesh
        geometry={geometry}
        raycast={interactionMode === 'move' ? NO_RAYCAST : THREE.Mesh.prototype.raycast}
        onClick={handleLeftClick}
        onContextMenu={handleContextMenu}
        onPointerOver={(e) => {
          if (interactionMode === 'move' || e?.pointerType === 'touch') return;
          e.stopPropagation();
          setHovered(true);
          if (onHoverWire) onHoverWire(id);
          document.body.style.cursor = interactionMode === 'unplug' ? 'pointer' : 'context-menu';
        }}
        onPointerOut={(e) => {
          if (interactionMode === 'move') return;
          e.stopPropagation();
          setHovered(false);
          if (onHoverWire) onHoverWire((prev) => (prev === id ? null : prev));
          document.body.style.cursor = 'auto';
        }}
      >
        <meshLambertMaterial
          color={wireColor}
          emissive={wireEmissive}
          emissiveIntensity={wireEmissiveIntensity}
          transparent={dimmed && !isLit}
          opacity={dimmed && !isLit ? 0.28 : 1}
        />
      </mesh>

      {showTooltip && (
        <Html
          position={[midPoint.x, midPoint.y + 0.04, midPoint.z]}
          center
          zIndexRange={[9, 0]}
        >
          <div
            className={`pointer-events-none whitespace-nowrap rounded px-2 py-0.5 text-[10px] font-semibold bg-slate-950 text-slate-100 border shadow-lg ${
              isCulprit ? 'border-red-500' : 'border-amber-400/70'
            }`}
          >
            {label && (
              <span className={`${isCulprit ? 'text-red-400' : 'text-amber-300'} mr-1.5`}>
                {isCulprit ? '⚠ ' : ''}
                {label}
              </span>
            )}
            <span className="text-slate-300">
              {interactionMode === 'unplug' ? '• Clic pour débrancher' : '• Clic droit pour débrancher'}
            </span>
          </div>
        </Html>
      )}

      {[
        { pos: fromBootPos, rot: fromBootRot },
        { pos: toBootPos, rot: toBootRot },
      ].map(({ pos, rot }, idx) => (
        <mesh key={idx} position={pos} rotation={rot} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.007, 0.0084, 0.024, 12]} />
          <meshLambertMaterial
            color={wireColor}
            emissive={isCulprit ? '#ef4444' : isLit ? color : '#000000'}
            emissiveIntensity={isCulprit ? 0.85 : isLit ? 0.5 : 0}
            transparent={dimmed && !isLit}
            opacity={dimmed && !isLit ? 0.35 : 1}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Demand-driven, zero-allocation live 3D preview wire.
 */
export function PreviewCable({
  fromPos,
  fromStack = 0,
  snapToPos = null,
  color = '#facc15',
}) {
  const { camera, gl, invalidate } = useThree();
  const tipRef = useRef();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const cursorTarget = useMemo(() => new THREE.Vector3(), []);

  const { lineObject, positionsArray } = useMemo(() => {
    const arr = new Float32Array((PREVIEW_SEGMENTS + 1) * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.LineBasicMaterial({ color, linewidth: 2 });
    const obj = new THREE.Line(geo, mat);
    obj.raycast = NO_RAYCAST;
    obj.frustumCulled = false;
    return { lineObject: obj, positionsArray: arr };
  }, [color]);

  useEffect(() => {
    return () => {
      lineObject.geometry.dispose();
      lineObject.material.dispose();
    };
  }, [lineObject]);

  const updateCurveTo = useMemo(() => {
    return (endX, endY, endZ) => {
      const startX = fromPos[0];
      const startY = fromPos[1] + 0.015 + fromStack * STACK_OFFSET_Y;
      const startZ = fromPos[2];

      if (tipRef.current) {
        tipRef.current.position.set(endX, endY, endZ);
      }

      const ctrlX = (startX + endX) * 0.5;
      const ctrlY = Math.max(startY, endY) + 0.085;
      const ctrlZ = (startZ + endZ) * 0.5;

      for (let i = 0; i <= PREVIEW_SEGMENTS; i++) {
        const t = i / PREVIEW_SEGMENTS;
        const omt = 1 - t;
        positionsArray[i * 3] = omt * omt * startX + 2 * omt * t * ctrlX + t * t * endX;
        positionsArray[i * 3 + 1] = omt * omt * startY + 2 * omt * t * ctrlY + t * t * endY;
        positionsArray[i * 3 + 2] = omt * omt * startZ + 2 * omt * t * ctrlZ + t * t * endZ;
      }
      lineObject.geometry.attributes.position.needsUpdate = true;
      invalidate();
    };
  }, [fromPos, fromStack, positionsArray, lineObject, invalidate]);

  useEffect(() => {
    if (snapToPos) {
      updateCurveTo(snapToPos[0], snapToPos[1] + 0.018, snapToPos[2]);
    } else {
      updateCurveTo(fromPos[0], fromPos[1] + 0.06, fromPos[2]);
    }
  }, [snapToPos, fromPos, updateCurveTo]);

  useEffect(() => {
    const handleMove = (e) => {
      if (snapToPos) return;
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(PREVIEW_PLANE, cursorTarget)) {
        const endX = Math.max(-0.92, Math.min(0.92, cursorTarget.x));
        const endZ = Math.max(-0.44, Math.min(0.48, cursorTarget.z));
        updateCurveTo(endX, 0.055, endZ);
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [gl, camera, ndc, raycaster, cursorTarget, snapToPos, updateCurveTo]);

  return (
    <group>
      <primitive object={lineObject} />
      <mesh ref={tipRef} raycast={NO_RAYCAST}>
        <sphereGeometry args={[snapToPos ? 0.012 : 0.008, 10, 10]} />
        <meshBasicMaterial color={snapToPos ? '#4ade80' : '#fde047'} />
      </mesh>
    </group>
  );
}

/**
 * Elevated glowing 3D guidance arc shown when hovering a wiring checklist step.
 */
export function GuideArc({ fromPos, toPos, color = '#38bdf8' }) {
  const geometry = useMemo(() => {
    const start = new THREE.Vector3(fromPos[0], fromPos[1] + 0.012, fromPos[2]);
    const end = new THREE.Vector3(toPos[0], toPos[1] + 0.012, toPos[2]);
    const mid = start.clone().lerp(end, 0.5);
    const dist = start.distanceTo(end);
    mid.y = Math.max(start.y, end.y) + Math.min(0.26, 0.09 + dist * 0.22);
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    return new THREE.TubeGeometry(curve, 36, 0.0046, 10, false);
  }, [fromPos, toPos]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh geometry={geometry} raycast={NO_RAYCAST}>
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={1.1}
        transparent
        opacity={0.78}
        roughness={0.25}
      />
    </mesh>
  );
}
