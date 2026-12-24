// World-matched corner minimap + full World Map chart pre-rendered directly from terrain.js heightfield & biomes.
import { BIOMES } from '../world/biomes.js';
import { sampleIslandElevation } from '../world/terrain.js';

const MAP_EXTENT = 185;

function bakeTerrainChart(w, h, seed) {
  const off = document.createElement('canvas'); off.width = w; off.height = h;
  const ctx = off.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let py = 0; py < h; py += 1) {
    const wz = ((py / h) * 2 - 1) * MAP_EXTENT;
    for (let px = 0; px < w; px += 1) {
      const wx = ((px / w) * 2 - 1) * MAP_EXTENT;
      const s = sampleIslandElevation(wx, wz, seed);
      const i = (py * w + px) * 4;
      let r = 18, g = 136, b = 166;
      if (s.height > 0.2) {
        const id = s.biome ? s.biome.id : 'sunspire';
        if (s.height < 2.4) { r = 236; g = 205; b = 136; }
        else if (id === 'windmill') { r = 88; g = 176; b = 82; }
        else if (id === 'glass') { r = 45; g = 192; b = 172; }
        else if (id === 'storm') { r = 92; g = 82; b = 118; }
        else if (id === 'temple') { r = 224; g = 174; b = 92; }
        else { r = 232; g = 190; b = 104; }
        if (Math.floor(s.height) % 6 === 0) { r = Math.max(0, r - 18); g = Math.max(0, g - 18); b = Math.max(0, b - 18); }
      } else if (s.height > -2.5) { r = 38; g = 186; b = 198; }
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return off;
}

export function createMinimapCanvas(anchorsSystem, relicsSystem, state) {
  const miniCanvas = document.getElementById('minimap-canvas');
  const miniCtx = miniCanvas.getContext('2d');
  const fullCanvas = document.getElementById('fullmap-canvas');
  const fullCtx = fullCanvas.getContext('2d');
  const coordEl = document.getElementById('coord-readout');
  const miniBase = bakeTerrainChart(miniCanvas.width, miniCanvas.height, state.seed);
  const fullBase = bakeTerrainChart(fullCanvas.width, fullCanvas.height, state.seed);

  const toMap = (wx, wz, w, h) => ({ x: ((wx / MAP_EXTENT) * 0.5 + 0.5) * w, y: ((wz / MAP_EXTENT) * 0.5 + 0.5) * h });

  function drawOverlay(ctx, base, w, h, labels) {
    ctx.drawImage(base, 0, 0);
    const anchors = anchorsSystem.list();
    for (let i = 0; i < anchors.length; i += 1) {
      const a = anchors[i], p1 = toMap(a.x, a.z, w, h), p2 = toMap(a.bridgeTo.x, a.bridgeTo.z, w, h);
      ctx.save(); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      if (a.lit) { ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = labels ? 4 : 2.5; }
      else { ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,240,200,0.45)'; ctx.lineWidth = labels ? 2 : 1.2; }
      ctx.stroke(); ctx.restore();
    }
    if (state.activeRouteTarget) {
      const hp = toMap(state.player.x, state.player.z, w, h), tp = toMap(state.activeRouteTarget.x, state.activeRouteTarget.z, w, h);
      ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = labels ? 2.5 : 1.6;
      ctx.beginPath(); ctx.moveTo(hp.x, hp.y); ctx.lineTo(tp.x, tp.y); ctx.stroke(); ctx.restore();
    }
    const ctr = toMap(0, 0, w, h);
    ctx.fillStyle = '#fff5cc'; ctx.strokeStyle = '#995c06'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ctr.x, ctr.y, labels ? 7 : 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    for (let i = 0; i < anchors.length; i += 1) {
      const a = anchors[i], pt = toMap(a.x, a.z, w, h), r = labels ? 6.5 : 4.2;
      ctx.fillStyle = a.lit ? '#22b562' : '#ff8c1a'; ctx.strokeStyle = '#1e1610'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y - r); ctx.lineTo(pt.x + r, pt.y); ctx.lineTo(pt.x, pt.y + r); ctx.lineTo(pt.x - r, pt.y); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    const relics = relicsSystem.list();
    for (let i = 0; i < relics.length; i += 1) {
      if (relics[i].collected) continue;
      const pt = toMap(relics[i].x, relics[i].z, w, h);
      ctx.fillStyle = '#9b4dff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, labels ? 5 : 3.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    const sk = toMap(state.skiff.x, state.skiff.z, w, h);
    ctx.fillStyle = '#0cf0ff'; ctx.strokeStyle = '#093842'; ctx.lineWidth = 1.2;
    ctx.fillRect(sk.x - 3, sk.y - 3, 6, 6); ctx.strokeRect(sk.x - 3, sk.y - 3, 6, 6);

    if (labels) {
      ctx.font = '700 12px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      for (let i = 0; i < BIOMES.length; i += 1) {
        const b = BIOMES[i], pt = toMap(b.cx, b.cz, w, h), yOff = b.id === 'sunspire' ? 19 : 22;
        ctx.fillStyle = 'rgba(20,16,12,0.72)'; ctx.fillRect(pt.x - 54, pt.y + yOff - 12, 108, 16);
        ctx.fillStyle = '#fff9e6'; ctx.fillText(b.name.toUpperCase(), pt.x, pt.y + yOff);
      }
    }
    const hp = toMap(state.player.x, state.player.z, w, h), sz = labels ? 9 : 6.2;
    ctx.save(); ctx.translate(hp.x, hp.y); ctx.rotate(-state.player.yaw);
    ctx.fillStyle = '#d93829'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.7, sz * 0.8); ctx.lineTo(0, sz * 0.35); ctx.lineTo(-sz * 0.7, sz * 0.8); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
  }

  function update() {
    drawOverlay(miniCtx, miniBase, miniCanvas.width, miniCanvas.height, false);
    const ex = Math.round(state.player.x), nz = Math.round(-state.player.z);
    coordEl.textContent = `${ex >= 0 ? 'E' : 'W'} ${Math.abs(ex)} · ${nz >= 0 ? 'N' : 'S'} ${Math.abs(nz)}`;
    if (state.mapOpen) drawOverlay(fullCtx, fullBase, fullCanvas.width, fullCanvas.height, true);
  }
  function renderFullMap() { drawOverlay(fullCtx, fullBase, fullCanvas.width, fullCanvas.height, true); }
  return { update, renderFullMap };
}
