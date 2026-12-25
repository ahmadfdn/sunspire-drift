// World-matched cartographic minimap + full Archipelago Chart baked directly from terrain.js heightfield & biomes.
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
      let r = 16, g = 118, b = 152;
      if (s.height > 0.2) {
        const id = s.biome ? s.biome.id : 'sunspire';
        if (s.height < 2.2) { r = 240; g = 212; b = 146; }
        else if (id === 'windmill') { r = 82; g = 172; b = 78; }
        else if (id === 'glass') { r = 38; g = 190; b = 172; }
        else if (id === 'storm') { r = 92; g = 78; b = 122; }
        else if (id === 'temple') { r = 226; g = 174; b = 90; }
        else { r = 234; g = 192; b = 104; }
        if (Math.floor(s.height) % 6 === 0) { r = Math.max(0, r - 20); g = Math.max(0, g - 20); b = Math.max(0, b - 20); }
      } else if (s.height > -0.6) { r = 42; g = 62; b = 72; } // crisp cartographic ink shoreline contour
      else if (s.height > -3.2) { r = 44; g = 190; b = 204; }
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // Subtle nautical graticule lines for authentic chart readability
  ctx.strokeStyle = 'rgba(255, 250, 232, 0.14)'; ctx.lineWidth = 1;
  for (let k = 1; k < 4; k += 1) {
    const gx = (w * k) / 4, gy = (h * k) / 4;
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
  }
  return off;
}

export function createMinimapCanvas(anchorsSystem, relicsSystem, state) {
  const miniCanvas = document.getElementById('minimap-canvas'), miniCtx = miniCanvas.getContext('2d');
  const fullCanvas = document.getElementById('fullmap-canvas'), fullCtx = fullCanvas.getContext('2d');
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
      if (a.lit) { ctx.strokeStyle = '#ffe066'; ctx.lineWidth = labels ? 4.2 : 2.8; }
      else { ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,244,210,0.5)'; ctx.lineWidth = labels ? 2 : 1.3; }
      ctx.stroke(); ctx.restore();
    }
    if (state.activeRouteTarget) {
      const hp = toMap(state.player.x, state.player.z, w, h), tp = toMap(state.activeRouteTarget.x, state.activeRouteTarget.z, w, h);
      ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = labels ? 2.6 : 1.9;
      ctx.beginPath(); ctx.moveTo(hp.x, hp.y); ctx.lineTo(tp.x, tp.y); ctx.stroke(); ctx.restore();
    }
    const ctr = toMap(0, 0, w, h);
    ctx.fillStyle = '#fff5cc'; ctx.strokeStyle = '#7a4404'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ctr.x, ctr.y, labels ? 7 : 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    for (let i = 0; i < anchors.length; i += 1) {
      const a = anchors[i], pt = toMap(a.x, a.z, w, h), r = labels ? 6.5 : 4.4;
      ctx.fillStyle = a.lit ? '#22b562' : '#ff8c1a'; ctx.strokeStyle = '#1e1610'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y - r); ctx.lineTo(pt.x + r, pt.y); ctx.lineTo(pt.x, pt.y + r); ctx.lineTo(pt.x - r, pt.y); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    const relics = relicsSystem.list();
    for (let i = 0; i < relics.length; i += 1) {
      if (relics[i].collected) continue;
      const pt = toMap(relics[i].x, relics[i].z, w, h);
      ctx.fillStyle = '#9b4dff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, labels ? 5 : 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    const sk = toMap(state.skiff.x, state.skiff.z, w, h);
    ctx.fillStyle = '#22f6ff'; ctx.strokeStyle = '#093842'; ctx.lineWidth = 1.4;
    ctx.fillRect(sk.x - 3.4, sk.y - 3.4, 6.8, 6.8); ctx.strokeRect(sk.x - 3.4, sk.y - 3.4, 6.8, 6.8);

    // Compass rose North badge on top-center of minimap
    if (!labels) {
      ctx.fillStyle = 'rgba(30,22,16,0.75)'; ctx.fillRect(w * 0.5 - 8, 2, 16, 12);
      ctx.fillStyle = '#fff9e6'; ctx.font = '800 9px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('N', w * 0.5, 11);
    } else {
      ctx.font = '700 12px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      for (let i = 0; i < BIOMES.length; i += 1) {
        const b = BIOMES[i], pt = toMap(b.cx, b.cz, w, h), yOff = b.id === 'sunspire' ? 19 : 22;
        ctx.fillStyle = 'rgba(20,16,12,0.76)'; ctx.fillRect(pt.x - 56, pt.y + yOff - 12, 112, 16);
        ctx.fillStyle = '#fff9e6'; ctx.fillText(b.name.toUpperCase(), pt.x, pt.y + yOff);
      }
    }
    const hp = toMap(state.player.x, state.player.z, w, h), sz = labels ? 9 : 6.6;
    ctx.save(); ctx.translate(hp.x, hp.y); ctx.rotate(-state.player.yaw);
    ctx.fillStyle = '#e03526'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.72, sz * 0.8); ctx.lineTo(0, sz * 0.35); ctx.lineTo(-sz * 0.72, sz * 0.8); ctx.closePath();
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
