// Loads glTF models and HDR skies for Remotion: the frame waits (delayRender) until the file is in; one load per file.
import {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import * as THREE from 'three';
const cache = new Map<string, Promise<unknown>>();
const load = <T,>(key: string, make: () => Promise<T>): Promise<T> => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key) as Promise<T>; };
const useLoaded = <T,>(key: string, make: () => Promise<T>): T | null => {
  const [v, setV] = useState<T | null>(null);
  useEffect(() => {
    const h = delayRender('load ' + key, {timeoutInMilliseconds: 180000});
    load(key, make).then((x) => { setV(x); continueRender(h); }).catch((e) => { console.error(key, e); continueRender(h); });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
};
export const useModel = (id: string) => useLoaded<THREE.Group>('m:' + id, () => new GLTFLoader().loadAsync(staticFile(`ph/${id}/${id}.gltf`)).then((g) => {
  g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g.scene;
}));
export const useHdr = (id: string) => useLoaded<THREE.DataTexture>('h:' + id, () => new RGBELoader().loadAsync(staticFile(`ph/${id}.hdr`)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }));
export const useTex = (url: string, repeat = 1, srgb = true) => useLoaded<THREE.Texture>('t:' + url + repeat, () => new THREE.TextureLoader().loadAsync(url).then((t) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}));
