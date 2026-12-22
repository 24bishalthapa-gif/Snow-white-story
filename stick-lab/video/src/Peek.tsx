// Asset check: one Poly Haven model per still, framed to its bounding box, plain studio light.
import React, {useMemo} from 'react';
import {useModel} from './assets';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
export const PEEK = ['modular_factory_facade', 'modular_chainlink_fence', 'modular_electricity_poles', 'street_lamp_01', 'flood_lights', 'security_camera_01', 'concrete_road_barrier', 'metal_trash_can', 'barrel_stove', 'utility_box_01', 'old_military_crate'];
const M: React.FC<{id: string}> = ({id}) => {
  const sc = useModel(id);
  const {camera} = useThree();
  useMemo(() => {
    if (!sc) return;
    const b = new THREE.Box3().setFromObject(sc), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    const d = Math.max(s.x, s.y, s.z) * 1.3; camera.position.set(c.x + d * 0.6, c.y + d * 0.4, c.z + d); camera.lookAt(c); (camera as THREE.PerspectiveCamera).far = d * 10; camera.updateProjectionMatrix();
    console.log(id, s.toArray().map((v) => v.toFixed(2)).join(' '));
  }, [sc, camera, id]);
  return sc ? <primitive object={sc} /> : null;
};
export const Peek: React.FC = () => {
  const f = useCurrentFrame(), id = PEEK[f % PEEK.length];
  return (<AbsoluteFill style={{background: '#777'}}><ThreeCanvas width={1280} height={720}><ambientLight intensity={1.2} /><directionalLight position={[3, 5, 4]} intensity={2} /><M id={id} /></ThreeCanvas>
    <div style={{position: 'absolute', top: 10, left: 14, color: '#fff', fontSize: 40, fontFamily: 'sans-serif'}}>{id}</div></AbsoluteFill>);
};
