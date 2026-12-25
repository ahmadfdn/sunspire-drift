// Slope-shaded multi-biome archipelago terrain (160x160 striated cliffs, lush tops, beaches) + stylized animated sea shader.
import * as THREE from 'three';
import { PALETTE, WORLD_CONFIG } from '../core/config.js';
import { sampleIslandElevation } from './terrain.js';
export function createIslandsMesh(scene, materials, seed = WORLD_CONFIG.defaultSeed) {
  const size = WORLD_CONFIG.radius * 2.15, geo = new THREE.PlaneGeometry(size, size, 160, 160); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, nCount = pos.count, bIds = new Array(nCount), heights = new Float32Array(nCount);
  for (let i = 0; i < nCount; i += 1) {
    const s = sampleIslandElevation(pos.getX(i), pos.getZ(i), seed);
    pos.setY(i, s.height); heights[i] = s.height; bIds[i] = s.biome ? s.biome.id : 'sea';
  }
  geo.computeVertexNormals();
  const norm = geo.attributes.normal, colors = new Float32Array(nCount * 3);
  const cSand = new THREE.Color(0xf5dc9c), cCliff = new THREE.Color(0xd28d47), cCliffDark = new THREE.Color(0x9b5b2a);
  const cGrass = new THREE.Color(0x47b34a), cMeadow = new THREE.Color(0x74cc54), cGlass = new THREE.Color(0x28c7b0);
  const cStormRock = new THREE.Color(0x3a3452), cStormTop = new THREE.Color(0x574d78), cTemple = new THREE.Color(0xeabf62), tmp = new THREE.Color(), topCol = new THREE.Color();
  for (let i = 0; i < nCount; i += 1) {
    const h = heights[i], bId = bIds[i], ny = Math.max(0, norm.getY(i));
    const strata = 0.5 + 0.5 * Math.sin(h * 1.45 + pos.getX(i) * 0.04);
    const flatMask = Math.max(0, Math.min(1, (ny - 0.72) / 0.22));
    if (h < 2.2) tmp.copy(cSand).lerp(cCliff, Math.max(0, (h - 0.8) / 1.4) * (1 - flatMask * 0.5));
    else if (bId === 'storm') {
      tmp.copy(cStormRock).lerp(cStormTop, flatMask * 0.85 + strata * 0.15);
    } else {
      tmp.copy(cCliffDark).lerp(cCliff, 0.45 + strata * 0.55);
      if (bId === 'windmill') topCol.copy(cGrass).lerp(cMeadow, Math.max(0, Math.min(1, (h - 14) / 10)));
      else if (bId === 'glass') topCol.copy(cGlass);
      else if (bId === 'temple') topCol.copy(cTemple);
      else topCol.copy(cGrass).lerp(cTemple, 0.45);
      const topAmt = flatMask * Math.max(0, Math.min(1, (h - 6.5) / 5.5));
      tmp.lerp(topCol, topAmt);
    }
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const terrainMesh = new THREE.Mesh(geo, materials.terrain); terrainMesh.receiveShadow = terrainMesh.castShadow = true; terrainMesh.name = 'archipelagoTerrain'; scene.add(terrainMesh);
  const seaUniforms = {
    uTime: { value: 0 }, uShallow: { value: new THREE.Color(0x36dfd8) }, uMid: { value: new THREE.Color(0x139ab6) },
    uDeep: { value: new THREE.Color(0x0a5d8a) }, uFoam: { value: new THREE.Color(0xeefdff) }, uSunDir: { value: new THREE.Vector3(-0.48, 0.65, 0.58).normalize() },
  };
  const seaMat = new THREE.ShaderMaterial({
    uniforms: seaUniforms, transparent: true,
    vertexShader: `uniform float uTime;varying vec3 vWorldPos;void main(){vec3 p=position;p.y+=sin(p.x*0.09+uTime*1.5)*0.22+cos(p.z*0.08-uTime*1.2)*0.18+sin((p.x-p.z)*0.14+uTime*2.0)*0.08;vec4 wp=modelMatrix*vec4(p,1.0);vWorldPos=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader: `uniform float uTime;uniform vec3 uShallow,uMid,uDeep,uFoam,uSunDir;varying vec3 vWorldPos;float coastDist(vec2 p){float d=length(p)-36.0;d=min(d,length(p-vec2(-92.0,72.0))-51.0);d=min(d,length(p-vec2(-102.0,-74.0))-47.0);d=min(d,length(p-vec2(104.0,-72.0))-49.0);return min(d,length(p-vec2(96.0,74.0))-47.0);}void main(){vec2 p=vWorldPos.xz;float cd=coastDist(p);float w1=sin(p.x*0.21+p.y*0.13+uTime*1.7),w2=sin(p.x*0.14-p.y*0.24-uTime*1.35),w3=sin((p.x*0.33+p.y*0.27)-uTime*2.1),w4=cos((p.x*0.28-p.y*0.19)+uTime*1.6);float rp=(w1+w2)*0.35+(w3*w4)*0.3;vec3 col=mix(uMid,uShallow,1.0-smoothstep(0.0,26.0,cd+rp*2.5));col=mix(col,uDeep,smoothstep(22.0,145.0,cd)*0.85);col=mix(col,uShallow+vec3(0.14,0.16,0.12),smoothstep(0.42,0.88,w1*0.55+w3*0.45)*0.24+smoothstep(0.55,0.95,w2*w4)*0.18);float sb=smoothstep(9.5,0.5,cd)*smoothstep(-4.0,0.5,cd);float fw=0.5+0.5*sin(cd*1.45-uTime*2.8+w1*1.4);col=mix(col,uFoam,clamp(sb*smoothstep(0.25,0.82,fw)*0.68+smoothstep(2.4,-0.5,cd)*0.45,0.0,0.78));vec3 n=normalize(vec3((w1-w3)*0.14,1.0,(w2+w4)*0.14)),v=normalize(cameraPosition-vWorldPos+vec3(1e-5)),h=normalize(uSunDir+v+vec3(1e-5));col+=vec3(1.0,0.96,0.82)*pow(max(0.0001,dot(n,h)),36.0)*0.55;col=mix(col,vec3(0.68,0.92,0.99),pow(max(0.0001,1.0-max(0.0,dot(n,v))),3.0)*0.34);col=mix(col,vec3(0.61,0.86,0.95),smoothstep(260.0,620.0,length(p)));gl_FragColor=vec4(col,0.96);}`,
  });
  const seaGeo = new THREE.PlaneGeometry(1400, 1400, 48, 48); seaGeo.rotateX(-Math.PI / 2);
  const seaMesh = new THREE.Mesh(seaGeo, seaMat); seaMesh.position.y = WORLD_CONFIG.seaLevel; seaMesh.name = 'turquoiseSea'; scene.add(seaMesh);
  return { terrainMesh, seaMesh, update(elapsed) { seaUniforms.uTime.value = elapsed; } };
}
