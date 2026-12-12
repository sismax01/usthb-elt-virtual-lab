import React, { useEffect, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

const NO_RAYCAST = () => null;
const BENCH_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const RAYCASTER = new THREE.Raycaster();
const NDC = new THREE.Vector2();
const INTERSECT = new THREE.Vector3();

/**
 * Wraps any 3D lab instrument to allow smooth dragging across the white paillasse tabletop
 * when interactionMode === 'move' (or while holding Shift).
 * Tracks activePointerIdRef and cleans up drag/cursor state on unmount so OrbitControls never locks.
 */
export default function DraggableInstrument({
  id,
  position,
  footprint = { width: 0.2, depth: 0.24 },
  interactionMode = 'wire',
  onMove,
  onDragStateChange,
  children,
}) {
  const { camera, gl } = useThree();
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const dragOffset = useRef(new THREE.Vector3());
  const activePointerIdRef = useRef(null);
  const isDraggingRef = useRef(false);

  const canDrag = interactionMode === 'move';

  // Clean up hover, active drag, and cursor whenever leaving Move Mode
  useEffect(() => {
    if (!canDrag) {
      setHovered(false);
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        activePointerIdRef.current = null;
        setDragging(false);
        if (onDragStateChange) onDragStateChange(false);
      }
      document.body.style.cursor = 'auto';
    }
  }, [canDrag, onDragStateChange]);

  useEffect(() => {
    if (!dragging) return undefined;

    const handleWindowPointerMove = (e) => {
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
        return;
      }
      if (e.cancelable) e.preventDefault();
      const rect = gl.domElement.getBoundingClientRect();
      NDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      NDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      RAYCASTER.setFromCamera(NDC, camera);

      if (RAYCASTER.ray.intersectPlane(BENCH_PLANE, INTERSECT)) {
        const halfW = footprint.width / 2;
        const halfD = footprint.depth / 2;
        const clampedX = Math.max(-0.84 + halfW, Math.min(0.84 - halfW, INTERSECT.x + dragOffset.current.x));
        const clampedZ = Math.max(-0.31 + halfD, Math.min(0.42 - halfD, INTERSECT.z + dragOffset.current.z));
        if (onMove) {
          onMove(id, [clampedX, 0, clampedZ]);
        }
      }
    };

    const handleWindowPointerUp = (e) => {
      if (activePointerIdRef.current !== null && e && e.pointerId !== undefined && e.pointerId !== activePointerIdRef.current) {
        return;
      }
      activePointerIdRef.current = null;
      isDraggingRef.current = false;
      setDragging(false);
      if (onDragStateChange) onDragStateChange(false);
      document.body.style.cursor = canDrag ? 'grab' : 'auto';
    };

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerUp);

    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
    };
  }, [dragging, camera, gl, footprint.width, footprint.depth, id, onMove, onDragStateChange, canDrag]);

  // Safety cleanup on unmount so OrbitControls and cursor never stay stuck if instrument is removed mid-drag
  useEffect(() => {
    return () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        activePointerIdRef.current = null;
        if (onDragStateChange) onDragStateChange(false);
      }
      document.body.style.cursor = 'auto';
    };
  }, [onDragStateChange]);

  const handlePointerDown = (e) => {
    if (!canDrag && !e.shiftKey) return;
    // Ignore right-clicks when starting a drag
    if (e.button !== 0 && e.pointerType !== 'touch') return;
    e.stopPropagation();

    if (e.ray.intersectPlane(BENCH_PLANE, INTERSECT)) {
      activePointerIdRef.current = e.pointerId ?? null;
      isDraggingRef.current = true;
      dragOffset.current.set(position[0] - INTERSECT.x, 0, position[2] - INTERSECT.z);
      setDragging(true);
      if (onDragStateChange) onDragStateChange(true);
      document.body.style.cursor = 'grabbing';
    }
  };

  return (
    <group
      position={position}
      onPointerDown={handlePointerDown}
      onPointerOver={(e) => {
        if (canDrag && e.pointerType !== 'touch') {
          e.stopPropagation();
          setHovered(true);
          if (!dragging) document.body.style.cursor = 'grab';
        }
      }}
      onPointerOut={() => {
        setHovered(false);
        if (!dragging) document.body.style.cursor = 'auto';
      }}
    >
      {children}

      {/* Tabletop selection outline when in Move Mode or actively dragging */}
      {(dragging || (canDrag && hovered)) && (
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={NO_RAYCAST}>
          <planeGeometry args={[footprint.width + 0.04, footprint.depth + 0.04]} />
          <meshBasicMaterial
            color={dragging ? '#0ea5e9' : '#38bdf8'}
            transparent
            opacity={dragging ? 0.28 : 0.16}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}
