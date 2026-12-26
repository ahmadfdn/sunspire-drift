// Shared procedural canvas VFX texture atlas baked once at startup (soft glow & star glint).
import * as THREE from 'three';

function bakeCanvasTexture(size, drawFn) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  drawFn(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export function createVfxTextureAtlas() {
  const softGlow = bakeCanvasTexture(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,244,196,0.65)');
    g.addColorStop(0.7, 'rgba(92,236,255,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  const starGlint = bakeCanvasTexture(128, (ctx, s) => {
    const c = s / 2;
    const pts = [[c, 4], [c + 10, c - 10], [s - 4, c], [c + 10, c + 10], [c, s - 4], [c - 10, c + 10], [4, c], [c - 10, c - 10]];
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  });

  return { softGlow, starGlint };
}
