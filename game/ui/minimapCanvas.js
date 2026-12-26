// Cartographic minimap + full Archipelago Chart baked from terrain.js.
import { BIOMES } from '../world/biomes.js';
import { sampleIslandElevation } from '../world/terrain.js';

const MAP_EXTENT = 185;
const BIOME_RGB = { windmill: [76, 176, 78], glass: [36, 196, 176], storm: [94, 78, 128], temple: [230, 178, 92], sunspire: [236, 194, 104] };

function bakeArchipelagoChart(w, h, seed) {
  const off = document.createElement('canvas');
  off.width = w; off.height = h;
  const ctx = off.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let py = 0; py < h; py += 1) {
    const wz = ((py / h) * 2 - 1) * MAP_EXTENT;
    for (let px = 0; px < w; px += 1) {
      const s = sampleIslandElevation(((px / w) * 2 - 1) * MAP_EXTENT, wz, seed);
      const i = (py * w + px) * 4;
      let rgb = [14, 112, 148];
      if (s.height > 0.2) {
        const b = s.height < 2.2 ? [242, 216, 152] : (BIOME_RGB[s.biome?.id] || BIOME_RGB.sunspire);
        const sh = Math.floor(s.height) % 6 === 0 ? -20 : 0;
        rgb = [Math.max(0, b[0] + sh), Math.max(0, b[1] + sh), Math.max(0, b[2] + sh)];
      } else if (s.height > -0.6) rgb = [38, 58, 68];
      else if (s.height > -3.2) rgb = [46, 196, 210];
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = 'rgba(255,250,232,0.16)';
  ctx.lineWidth = 1;
  for (let k = 1; k < 4; k += 1) {
    ctx.beginPath();
    ctx.moveTo((w * k) / 4, 0); ctx.lineTo((w * k) / 4, h);
    ctx.moveTo(0, (h * k) / 4); ctx.lineTo(w, (h * k) / 4);
    ctx.stroke();
  }
  return off;
}

function drawDot(ctx, x, y, r, fill, stroke, lw = 1.6) {
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

export function createMinimapCanvas(anchorsSystem, relicsSystem, state) {
  const mini = document.getElementById('minimap-canvas');
  const full = document.getElementById('fullmap-canvas');
  const miniCtx = mini.getContext('2d');
  const fullCtx = full.getContext('2d');
  const coordEl = document.getElementById('coord-readout');
  const miniBase = bakeArchipelagoChart(mini.width, mini.height, state.seed);
  const fullBase = bakeArchipelagoChart(full.width, full.height, state.seed);
  const toMap = (wx, wz, w, h) => ({ x: ((wx / MAP_EXTENT) * 0.5 + 0.5) * w, y: ((wz / MAP_EXTENT) * 0.5 + 0.5) * h });

  function drawArchipelagoOverlay(ctx, base, w, h, labels) {
    ctx.drawImage(base, 0, 0);
    const anchors = anchorsSystem.list();
    for (const a of anchors) {
      const p1 = toMap(a.x, a.z, w, h); const p2 = toMap(a.bridgeTo.x, a.bridgeTo.z, w, h);
      ctx.save(); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = a.lit ? '#ffe066' : 'rgba(255,244,210,0.62)';
      ctx.lineWidth = a.lit ? (labels ? 4.8 : 2.8) : (labels ? 2.4 : 1.3);
      if (!a.lit) ctx.setLineDash([5, 4]);
      ctx.stroke(); ctx.restore();
    }
    if (state.activeRouteTarget) {
      const hp = toMap(state.player.x, state.player.z, w, h);
      const tp = toMap(state.activeRouteTarget.x, state.activeRouteTarget.z, w, h);
      ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = '#fff'; ctx.lineWidth = labels ? 3.2 : 1.9;
      ctx.beginPath(); ctx.moveTo(hp.x, hp.y); ctx.lineTo(tp.x, tp.y); ctx.stroke(); ctx.restore();
    }

    const ctr = toMap(0, 0, w, h);
    drawDot(ctx, ctr.x, ctr.y, labels ? 8 : 4.8, '#fff5cc', '#7a4404', 2);

    for (const a of anchors) {
      const pt = toMap(a.x, a.z, w, h); const r = labels ? 7.5 : 4.4;
      ctx.fillStyle = a.lit ? '#22b562' : '#ff8c1a'; ctx.strokeStyle = '#1e1610'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y - r); ctx.lineTo(pt.x + r, pt.y); ctx.lineTo(pt.x, pt.y + r); ctx.lineTo(pt.x - r, pt.y); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    for (const r of relicsSystem.list()) {
      if (!r.collected) {
        const pt = toMap(r.x, r.z, w, h);
        drawDot(ctx, pt.x, pt.y, labels ? 5.6 : 3.2, '#9b4dff', '#fff', 1.4);
      }
    }
    const sk = toMap(state.skiff.x, state.skiff.z, w, h); const sz = labels ? 9 : 6.8;
    ctx.fillStyle = '#22f6ff'; ctx.strokeStyle = '#093842'; ctx.lineWidth = 1.5;
    ctx.fillRect(sk.x - sz * 0.5, sk.y - sz * 0.5, sz, sz); ctx.strokeRect(sk.x - sz * 0.5, sk.y - sz * 0.5, sz, sz);

    ctx.textAlign = 'center';
    if (!labels) {
      ctx.fillStyle = 'rgba(30,22,16,0.78)'; ctx.fillRect(w * 0.5 - 8, 2, 16, 12);
      ctx.fillStyle = '#fff9e6'; ctx.font = '800 9px "Segoe UI",sans-serif'; ctx.fillText('N', w * 0.5, 11);
    } else {
      ctx.font = '800 12px "Segoe UI",sans-serif';
      const lblOff = { glass: -44, storm: -44, sunspire: 24, windmill: 48, temple: 48 };
      for (const b of BIOMES) {
        const pt = toMap(b.cx, b.cz, w, h); const yOff = lblOff[b.id] ?? 32;
        ctx.fillStyle = 'rgba(20,16,12,0.86)'; ctx.fillRect(pt.x - 62, pt.y + yOff - 12, 124, 17);
        ctx.fillStyle = '#fff9e6'; ctx.fillText(b.name.toUpperCase(), pt.x, pt.y + yOff);
      }
    }

    const hp = toMap(state.player.x, state.player.z, w, h); const pSz = labels ? 10 : 6.6;
    ctx.save(); ctx.translate(hp.x, hp.y); ctx.rotate(-state.player.yaw);
    ctx.fillStyle = '#e03526'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -pSz); ctx.lineTo(pSz * 0.72, pSz * 0.8); ctx.lineTo(0, pSz * 0.35); ctx.lineTo(-pSz * 0.72, pSz * 0.8); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
  }

  function update() {
    drawArchipelagoOverlay(miniCtx, miniBase, mini.width, mini.height, false);
    const ex = Math.round(state.player.x); const nz = Math.round(-state.player.z);
    coordEl.textContent = `${ex >= 0 ? 'E' : 'W'} ${Math.abs(ex)} · ${nz >= 0 ? 'N' : 'S'} ${Math.abs(nz)}`;
    if (state.mapOpen) drawArchipelagoOverlay(fullCtx, fullBase, full.width, full.height, true);
  }

  function renderFullChart() { drawArchipelagoOverlay(fullCtx, fullBase, full.width, full.height, true); }

  return { update, renderFullMap: renderFullChart };
}
