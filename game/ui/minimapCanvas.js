// World-matched cartographic minimap + full Archipelago Chart baked directly from terrain.js heightfield & biomes.
import { BIOMES } from '../world/biomes.js';
import { sampleIslandElevation } from '../world/terrain.js';
const EXT = 185;
function bake(w, h, seed) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data;
  for (let py = 0; py < h; py += 1) {
    const wz = ((py / h) * 2 - 1) * EXT;
    for (let px = 0; px < w; px += 1) {
      const s = sampleIslandElevation(((px / w) * 2 - 1) * EXT, wz, seed), i = (py * w + px) * 4;
      let r = 16, g = 118, b = 152;
      if (s.height > 0.2) {
        const id = s.biome ? s.biome.id : 'sunspire';
        if (s.height < 2.2) [r, g, b] = [240, 212, 146];
        else if (id === 'windmill') [r, g, b] = [82, 172, 78];
        else if (id === 'glass') [r, g, b] = [38, 190, 172];
        else if (id === 'storm') [r, g, b] = [92, 78, 122];
        else if (id === 'temple') [r, g, b] = [226, 174, 90];
        else [r, g, b] = [234, 192, 104];
        if (Math.floor(s.height) % 6 === 0) { r = Math.max(0, r - 20); g = Math.max(0, g - 20); b = Math.max(0, b - 20); }
      } else if (s.height > -0.6) [r, g, b] = [42, 62, 72];
      else if (s.height > -3.2) [r, g, b] = [44, 190, 204];
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0); x.strokeStyle = 'rgba(255,250,232,0.14)'; x.lineWidth = 1;
  for (let k = 1; k < 4; k += 1) { const gx = (w * k) / 4, gy = (h * k) / 4; x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.moveTo(0, gy); x.lineTo(w, gy); x.stroke(); }
  return c;
}
export function createMinimapCanvas(ancS, relS, st) {
  const mC = document.getElementById('minimap-canvas'), mX = mC.getContext('2d'), fC = document.getElementById('fullmap-canvas'), fX = fC.getContext('2d'), cEl = document.getElementById('coord-readout');
  const mB = bake(mC.width, mC.height, st.seed), fB = bake(fC.width, fC.height, st.seed);
  const mp = (wx, wz, w, h) => ({ x: ((wx / EXT) * 0.5 + 0.5) * w, y: ((wz / EXT) * 0.5 + 0.5) * h });
  function draw(x, b, w, h, lb) {
    x.drawImage(b, 0, 0); const anc = ancS.list();
    for (const a of anc) { const p1 = mp(a.x, a.z, w, h), p2 = mp(a.bridgeTo.x, a.bridgeTo.z, w, h); x.save(); x.beginPath(); x.moveTo(p1.x, p1.y); x.lineTo(p2.x, p2.y); if (a.lit) { x.strokeStyle = '#ffe066'; x.lineWidth = lb ? 4.2 : 2.8; } else { x.setLineDash([4, 4]); x.strokeStyle = 'rgba(255,244,210,0.5)'; x.lineWidth = lb ? 2 : 1.3; } x.stroke(); x.restore(); }
    if (st.activeRouteTarget) { const hp = mp(st.player.x, st.player.z, w, h), tp = mp(st.activeRouteTarget.x, st.activeRouteTarget.z, w, h); x.save(); x.setLineDash([4, 3]); x.strokeStyle = '#fff'; x.lineWidth = lb ? 2.6 : 1.9; x.beginPath(); x.moveTo(hp.x, hp.y); x.lineTo(tp.x, tp.y); x.stroke(); x.restore(); }
    const ct = mp(0, 0, w, h); x.fillStyle = '#fff5cc'; x.strokeStyle = '#7a4404'; x.lineWidth = 2; x.beginPath(); x.arc(ct.x, ct.y, lb ? 7 : 4.8, 0, 6.283); x.fill(); x.stroke();
    for (const a of anc) { const p = mp(a.x, a.z, w, h), r = lb ? 6.5 : 4.4; x.fillStyle = a.lit ? '#22b562' : '#ff8c1a'; x.strokeStyle = '#1e1610'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(p.x, p.y - r); x.lineTo(p.x + r, p.y); x.lineTo(p.x, p.y + r); x.lineTo(p.x - r, p.y); x.closePath(); x.fill(); x.stroke(); }
    for (const r of relS.list()) { if (r.collected) continue; const p = mp(r.x, r.z, w, h); x.fillStyle = '#9b4dff'; x.strokeStyle = '#fff'; x.lineWidth = 1.2; x.beginPath(); x.arc(p.x, p.y, lb ? 5 : 3.2, 0, 6.283); x.fill(); x.stroke(); }
    const sk = mp(st.skiff.x, st.skiff.z, w, h); x.fillStyle = '#22f6ff'; x.strokeStyle = '#093842'; x.lineWidth = 1.4; x.fillRect(sk.x - 3.4, sk.y - 3.4, 6.8, 6.8); x.strokeRect(sk.x - 3.4, sk.y - 3.4, 6.8, 6.8);
    if (!lb) { x.fillStyle = 'rgba(30,22,16,0.75)'; x.fillRect(w * 0.5 - 8, 2, 16, 12); x.fillStyle = '#fff9e6'; x.font = '800 9px "Segoe UI",sans-serif'; x.textAlign = 'center'; x.fillText('N', w * 0.5, 11); }
    else { x.font = '700 12px "Segoe UI",sans-serif'; x.textAlign = 'center'; for (const bm of BIOMES) { const p = mp(bm.cx, bm.cz, w, h), yO = bm.id === 'sunspire' ? 19 : 22; x.fillStyle = 'rgba(20,16,12,0.76)'; x.fillRect(p.x - 56, p.y + yO - 12, 112, 16); x.fillStyle = '#fff9e6'; x.fillText(bm.name.toUpperCase(), p.x, p.y + yO); } }
    const hp = mp(st.player.x, st.player.z, w, h), sz = lb ? 9 : 6.6; x.save(); x.translate(hp.x, hp.y); x.rotate(-st.player.yaw); x.fillStyle = '#e03526'; x.strokeStyle = '#fff'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(0, -sz); x.lineTo(sz * 0.72, sz * 0.8); x.lineTo(0, sz * 0.35); x.lineTo(-sz * 0.72, sz * 0.8); x.closePath(); x.fill(); x.stroke(); x.restore();
  }
  return {
    update() { draw(mX, mB, mC.width, mC.height, false); const ex = Math.round(st.player.x), nz = Math.round(-st.player.z); cEl.textContent = `${ex >= 0 ? 'E' : 'W'} ${Math.abs(ex)} · ${nz >= 0 ? 'N' : 'S'} ${Math.abs(nz)}`; if (st.mapOpen) draw(fX, fB, fC.width, fC.height, true); },
    renderFullMap: () => draw(fX, fB, fC.width, fC.height, true),
  };
}
