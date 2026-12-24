// Sculpted multi-biome archipelago terrain mesh and custom animated turquoise ocean shader.

import * as THREE from 'three';
import { PALETTE, WORLD_CONFIG } from '../core/config.js';
import { sampleIslandElevation } from './terrain.js';

export function createIslandsMesh(scene, materials, seed = WORLD_CONFIG.defaultSeed) {
  const size = WORLD_CONFIG.radius * 2.15;
  const segs = 128;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(0xf0cd88);
  const cCliff = new THREE.Color(PALETTE.sandstone);
  const cCliffDark = new THREE.Color(PALETTE.sandstoneDark);
  const cGrass = new THREE.Color(PALETTE.grassBright);
  const cGlass = new THREE.Color(0x2ebda7);
  const cStorm = new THREE.Color(0x4a4562);
  const cTemple = new THREE.Color(0xe5b25b);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const sample = sampleIslandElevation(x, z, seed);
    pos.setY(i, sample.height);

    const h = sample.height;
    const bId = sample.biome ? sample.biome.id : 'sea';
    if (h < 1.2) {
      tmp.copy(cSand);
    } else if (bId === 'windmill') {
      const topMix = Math.max(0, Math.min(1, (h - 11.5) / 7.5));
      tmp.copy(cCliff).lerp(cGrass, topMix);
    } else if (bId === 'glass') {
      const topMix = Math.max(0, Math.min(1, (h - 13.0) / 8.5));
      tmp.copy(cCliff).lerp(cGlass, topMix);
    } else if (bId === 'storm') {
      const topMix = Math.max(0, Math.min(1, (h - 8.5) / 11.0));
      tmp.copy(cCliffDark).lerp(cStorm, topMix);
    } else if (bId === 'temple') {
      const topMix = Math.max(0, Math.min(1, (h - 10.0) / 8.0));
      tmp.copy(cCliffDark).lerp(cTemple, topMix);
    } else {
      const topMix = Math.max(0, Math.min(1, (h - 9.0) / 6.0));
      tmp.copy(cCliff).lerp(cGrass, topMix * 0.55);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(geo, materials.terrain);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  terrainMesh.name = 'archipelagoTerrain';
  scene.add(terrainMesh);

  // Shimmering turquoise sea shader with wave ripples and shoreline foam
  const seaUniforms = {
    uTime: { value: 0 },
    uShallow: { value: new THREE.Color(PALETTE.seaShallow) },
    uDeep: { value: new THREE.Color(PALETTE.seaDeep) },
    uFoam: { value: new THREE.Color(0xdcfaff) },
    uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.52).normalize() },
  };

  const seaMat = new THREE.ShaderMaterial({
    uniforms: seaUniforms,
    transparent: true,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec3 p = position;
        float w = sin(p.x * 0.06 + uTime * 1.4) * 0.22 + cos(p.z * 0.055 - uTime * 1.1) * 0.18;
        p.y += w;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uShallow, uDeep, uFoam, uSunDir;
      varying vec3 vWorldPos;
      void main() {
        float dist = length(vWorldPos.xz);
        float shallowMask = 1.0 - smoothstep(55.0, 245.0, dist);
        float w1 = sin(vWorldPos.x * 0.075 + vWorldPos.z * 0.045 + uTime * 1.3);
        float w2 = sin(vWorldPos.x * 0.042 - vWorldPos.z * 0.088 - uTime * 0.95);
        float w3 = sin((vWorldPos.x + vWorldPos.z) * 0.16 + uTime * 1.9);
        float waveBand = (w1 + w2) * 0.5;
        vec3 col = mix(uDeep, uShallow, clamp(shallowMask * 0.85 + 0.18 + waveBand * 0.12, 0.0, 1.0));
        float crest = smoothstep(0.76, 0.96, waveBand * 0.65 + w3 * 0.35);
        col = mix(col, uFoam, crest * 0.28);
        vec3 viewDir = normalize(cameraPosition - vWorldPos + vec3(1e-5));
        float fresnel = pow(max(0.0001, 1.0 - max(0.0, viewDir.y)), 3.2);
        col = mix(col, vec3(0.66, 0.91, 0.98), fresnel * 0.45);
        float edgeFog = smoothstep(260.0, 620.0, dist);
        col = mix(col, vec3(0.61, 0.86, 0.95), edgeFog);
        gl_FragColor = vec4(col, 0.95);
      }
    `,
  });

  const seaGeo = new THREE.PlaneGeometry(1400, 1400, 48, 48);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMesh = new THREE.Mesh(seaGeo, seaMat);
  seaMesh.position.y = WORLD_CONFIG.seaLevel;
  seaMesh.name = 'turquoiseSea';
  scene.add(seaMesh);

  function update(elapsed) {
    seaUniforms.uTime.value = elapsed;
  }

  return { terrainMesh, seaMesh, update };
}
