"use client";

import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export default function WebGLGrid() {
  const pointsRef = useRef<THREE.Points>(null);
  const linesRef = useRef<THREE.LineSegments>(null);
  const { mouse, viewport } = useThree();

  const particleCount = 2000;
  const maxDistance = 0.5;

  // Generate particles
  const [positions, velocities] = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const vel = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 2;
      vel[i * 3] = (Math.random() - 0.5) * 0.01;
      vel[i * 3 + 1] = (Math.random() - 0.5) * 0.01;
      vel[i * 3 + 2] = 0;
    }
    return [pos, vel];
  }, []);

  // Pre-allocate line segments
  const maxLines = particleCount * 2; // conservative estimate
  const linePositions = useMemo(() => new Float32Array(maxLines * 6), [maxLines]);
  const lineOpacities = useMemo(() => new Float32Array(maxLines * 2), [maxLines]);

  useFrame(() => {
    if (!pointsRef.current || !linesRef.current) return;

    const positionsArray = pointsRef.current.geometry.attributes.position.array as Float32Array;

    // Update particle positions
    for (let i = 0; i < particleCount; i++) {
      positionsArray[i * 3] += velocities[i * 3];
      positionsArray[i * 3 + 1] += velocities[i * 3 + 1];

      // Bounce off edges
      if (Math.abs(positionsArray[i * 3]) > 5) velocities[i * 3] *= -1;
      if (Math.abs(positionsArray[i * 3 + 1]) > 5) velocities[i * 3 + 1] *= -1;

      // Mouse interaction
      const dx = mouse.x * (viewport.width / 2) - positionsArray[i * 3];
      const dy = mouse.y * (viewport.height / 2) - positionsArray[i * 3 + 1];
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 1.5) {
        positionsArray[i * 3] -= dx * 0.01;
        positionsArray[i * 3 + 1] -= dy * 0.01;
      }
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;

    // Update lines
    let lineIdx = 0;
    for (let i = 0; i < particleCount; i++) {
      for (let j = i + 1; j < particleCount; j++) {
        const dx = positionsArray[i * 3] - positionsArray[j * 3];
        const dy = positionsArray[i * 3 + 1] - positionsArray[j * 3 + 1];
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < maxDistance) {
          linePositions[lineIdx * 6] = positionsArray[i * 3];
          linePositions[lineIdx * 6 + 1] = positionsArray[i * 3 + 1];
          linePositions[lineIdx * 6 + 2] = positionsArray[i * 3 + 2];
          linePositions[lineIdx * 6 + 3] = positionsArray[j * 3];
          linePositions[lineIdx * 6 + 4] = positionsArray[j * 3 + 1];
          linePositions[lineIdx * 6 + 5] = positionsArray[j * 3 + 2];

          const opacity = 1 - (dist / maxDistance);
          lineOpacities[lineIdx * 2] = opacity;
          lineOpacities[lineIdx * 2 + 1] = opacity;

          lineIdx++;
          if (lineIdx >= maxLines) break;
        }
      }
      if (lineIdx >= maxLines) break;
    }

    // Update line geometry buffers
    linesRef.current.geometry.setAttribute('position', new THREE.BufferAttribute(linePositions.subarray(0, lineIdx * 6), 3));
    linesRef.current.geometry.setAttribute('color', new THREE.BufferAttribute(lineOpacities.subarray(0, lineIdx * 2), 1));
    linesRef.current.geometry.setDrawRange(0, lineIdx * 2);
  });

  // Custom shader for line colors using opacity attribute
  const lineMaterial = useMemo(() => new THREE.LineBasicMaterial({
    color: new THREE.Color('#FF5722'),
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }), []);

  return (
    <group>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={positions.length / 3}
            array={positions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial size={0.02} color="#FFB300" transparent opacity={0.6} sizeAttenuation />
      </points>
      <lineSegments ref={linesRef}>
        <bufferGeometry />
        <primitive object={lineMaterial} attach="material" />
      </lineSegments>
    </group>
  );
}
