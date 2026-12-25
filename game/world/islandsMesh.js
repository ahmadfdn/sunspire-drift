// Sculpted multi-biome archipelago terrain mesh and custom sunlit turquoise ocean with animated shoreline foam.
import * as THREE from 'three';
import { PALETTE, WORLD_CONFIG } from '../core/config.js';
import { sampleIslandElevation } from './terrain.js';

export function createIslandsMesh(scene, materials, seed = WORLD_CONFIG.defaultSeed) {
  const size = WORLD_CONFIG.radius * 2.15, segs = 128;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(0xf2d18c), cCliff = new THREE.Color(PALETTE.sandstone), cDark = new THREE.Color(PALETTE.sandstoneDark);
  const cGrass = new THREE.Color(PALETTE.grassBright), cGlass = new THREE.Color(0x2ebda7), cStorm = new THREE.Color(0x4a4562), cTemple = new THREE.Color(0xe5b25b);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i), z = pos.getZ(i);
    const sample = sampleIslandElevation(x, z, seed), h = sample.height;
    pos.setY(i, h);
    const bId = sample.biome ? sample.biome.id : 'sea';
    if (h < 1.3) tmp.copy(cSand);
    else if (bId === 'windmill') tmp.copy(cCliff).lerp(cGrass, Math.max(0, Math.min(1, (h - 11.5) / 7.5)));
    else if (bId === 'glass') tmp.copy(cCliff).lerp(cGlass, Math.max(0, Math.min(1, (h - 13.0) / 8.5)));
    else if (bId === 'storm') tmp.copy(cDark).lerp(cStorm, Math.max(0, Math.min(1, (h - 8.5) / 11.0)));
    else if (bId === 'temple') tmp.copy(cDark).lerp(cTemple, Math.max(0, Math.min(1, (h - 10.0) / 8.0)));
    else tmp.copy(cCliff).lerp(cGrass, Math.max(0, Math.min(1, (h - 9.0) / 6.0)) * 0.55);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(geo, materials.terrain);
  terrainMesh.receiveShadow = terrainMesh.castShadow = true;
  terrainMesh.name = 'archipelagoTerrain';
  scene.add(terrainMesh);

  // Shimmering turquoise sea shader with organic layered swells & animated white shoreline foam bands
  const seaUniforms = {
    uTime: { value: 0 },
    uShallow: { value: new THREE.Color(0x1fd0d4) },
    uDeep: { value: new THREE.Color(PALETTE.seaDeep) },
    uFoam: { value: new THREE.Color(0xecfeff) },
  };
  const seaMat = new THREE.ShaderMaterial({
    uniforms: seaUniforms, transparent: true,
    vertexShader: `
      uniform float uTime; varying vec3 vWorldPos;
      void main() {
        vec3 p = position;
        p.y += sin(p.x * 0.06 + uTime * 1.4) * 0.2 + cos(p.z * 0.055 - uTime * 1.1) * 0.16;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime; uniform vec3 uShallow, uDeep, uFoam; varying vec3 vWorldPos;
      float islandRing(vec2 p, vec2 c, float r) {
        float d = length(p - c) - r;
        float band = smoothstep(7.5, 0.0, abs(d)) * smoothstep(10.0, -2.0, d);
        return band * (0.55 + 0.45 * sin(d * 1.9 - uTime * 2.6));
      }
      void main() {
        vec2 xz = vWorldPos.xz;
        float dist = length(xz);
        float shallowMask = 1.0 - smoothstep(55.0, 245.0, dist);
        float w1 = sin(xz.x * 0.075 + xz.y * 0.045 + uTime * 1.3);
        float w2 = sin(xz.x * 0.042 - xz.y * 0.088 - uTime * 0.95);
        float w3 = sin((xz.x + xz.y) * 0.16 + uTime * 1.9);
        float waveBand = (w1 + w2) * 0.5;
        vec3 col = mix(uDeep, uShallow, clamp(shallowMask * 0.85 + 0.18 + waveBand * 0.12, 0.0, 1.0));
        float foam = max(
          max(islandRing(xz, vec2(0.0, 0.0), 36.0), islandRing(xz, vec2(-92.0, 72.0), 50.0)),
          max(islandRing(xz, vec2(-102.0, -74.0), 47.0), max(islandRing(xz, vec2(104.0, -72.0), 49.0), islandRing(xz, vec2(96.0, 74.0), 47.0)))
        );
        float crest = smoothstep(0.76, 0.96, waveBand * 0.65 + w3 * 0.35);
        col = mix(col, uFoam, clamp(crest * 0.28 + foam * 0.52, 0.0, 0.82));
        vec3 viewDir = normalize(cameraPosition - vWorldPos + vec3(1e-5));
        float fresnel = pow(max(0.0001, 1.0 - max(0.0, viewDir.y)), 3.2);
        col = mix(col, vec3(0.68, 0.92, 0.99), fresnel * 0.42);
        col = mix(col, vec3(0.61, 0.86, 0.95), smoothstep(260.0, 620.0, dist));
        gl_FragColor = vec4(col, 0.95);
      }
    `,
  });
  const seaGeo = new THREE.PlaneGeometry(1400, 1400, 48, 48); seaGeo.rotateX(-Math.PI / 2);
  const seaMesh = new THREE.Mesh(seaGeo, seaMat); seaMesh.position.y = WORLD_CONFIG.seaLevel; seaMesh.name = 'turquoiseSea';
  scene.add(seaMesh);

  function update(elapsed) { seaUniforms.uTime.value = elapsed; }
  return { terrainMesh, seaMesh, update };
}
