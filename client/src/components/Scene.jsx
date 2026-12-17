import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Float, MeshDistortMaterial, OrbitControls } from '@react-three/drei';
function Orb({position,scale,color,speed}) { return <Float speed={speed} rotationIntensity={1.2} floatIntensity={1.4}><mesh position={position} scale={scale}><icosahedronGeometry args={[1,2]}/><MeshDistortMaterial color={color} roughness={0.18} metalness={0.45} distort={0.28} speed={2}/></mesh></Float>; }
export default function Scene(){return <div className="scene"><Canvas camera={{position:[0,0,6],fov:45}}><ambientLight intensity={1.5}/><directionalLight position={[4,5,4]} intensity={3}/><Orb position={[-1.5,.2,0]} scale={1.05} color="#7c6cff" speed={1.4}/><Orb position={[1.2,-.5,-.5]} scale={.68} color="#25d6c3" speed={1.8}/><OrbitControls enableZoom={false} enablePan={false}/></Canvas></div>}
