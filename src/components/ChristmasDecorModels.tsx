import React from 'react';

interface TeddyBearProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  opacity?: number;
}

const DEFAULT_VEC3: [number, number, number] = [0, 0, 0];

export const TeddyBear: React.FC<TeddyBearProps> = React.memo(
  ({ position = DEFAULT_VEC3, rotation = DEFAULT_VEC3, scale = 1, opacity = 1 }) => (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Torso */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.42, 14, 14]} />
        <meshStandardMaterial color="#8d5524" roughness={0.88} transparent opacity={opacity} />
      </mesh>
      {/* Belly patch */}
      <mesh position={[0, -0.02, 0.28]} scale={[0.75, 0.82, 0.5]}>
        <sphereGeometry args={[0.3, 12, 12]} />
        <meshStandardMaterial color="#c68642" roughness={0.9} transparent opacity={opacity} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.56, 0]}>
        <sphereGeometry args={[0.34, 14, 14]} />
        <meshStandardMaterial color="#9c612b" roughness={0.88} transparent opacity={opacity} />
      </mesh>
      {/* Snout */}
      <mesh position={[0, 0.5, 0.28]} scale={[1, 0.8, 0.8]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial color="#d9a066" roughness={0.88} transparent opacity={opacity} />
      </mesh>
      {/* Nose */}
      <mesh position={[0, 0.54, 0.39]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color="#1f1209" roughness={0.3} transparent opacity={opacity} />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.12, 0.63, 0.29]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial color="#140c06" roughness={0.2} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0.12, 0.63, 0.29]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial color="#140c06" roughness={0.2} transparent opacity={opacity} />
      </mesh>
      {/* Ears */}
      <mesh position={[-0.26, 0.84, 0]}>
        <sphereGeometry args={[0.12, 10, 10]} />
        <meshStandardMaterial color="#8d5524" roughness={0.88} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0.26, 0.84, 0]}>
        <sphereGeometry args={[0.12, 10, 10]} />
        <meshStandardMaterial color="#8d5524" roughness={0.88} transparent opacity={opacity} />
      </mesh>
      {/* Arms */}
      <mesh position={[-0.42, 0.14, 0.08]} rotation={[0, 0, 0.45]}>
        <capsuleGeometry args={[0.11, 0.22, 6, 10]} />
        <meshStandardMaterial color="#8d5524" roughness={0.88} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0.42, 0.14, 0.08]} rotation={[0, 0, -0.45]}>
        <capsuleGeometry args={[0.11, 0.22, 6, 10]} />
        <meshStandardMaterial color="#8d5524" roughness={0.88} transparent opacity={opacity} />
      </mesh>
      {/* Legs */}
      <mesh position={[-0.22, -0.38, 0.14]} rotation={[0.5, 0, 0.15]}>
        <capsuleGeometry args={[0.12, 0.2, 6, 10]} />
        <meshStandardMaterial color="#8d5524" roughness={0.88} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0.22, -0.38, 0.14]} rotation={[0.5, 0, -0.15]}>
        <capsuleGeometry args={[0.12, 0.2, 6, 10]} />
        <meshStandardMaterial color="#8d5524" roughness={0.88} transparent opacity={opacity} />
      </mesh>
      {/* Festive red satin bow tie */}
      <mesh position={[0, 0.28, 0.34]}>
        <boxGeometry args={[0.28, 0.11, 0.08]} />
        <meshStandardMaterial color="#cc1f2a" roughness={0.35} metalness={0.15} transparent opacity={opacity} />
      </mesh>
    </group>
  )
);
