// Shared procedural canvas VFX texture atlas baked once at startup (soft glow, wind streak, star glint, storm spark).

import * as THREE from 'three';

function bakeCanvasTexture(size, drawFn) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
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

  const windStreak = bakeCanvasTexture(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, s / 2, s, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.25, 'rgba(190,250,255,0.85)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.95)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, s * 0.36, s, s * 0.28);
  });

  const starGlint = bakeCanvasTexture(128, (ctx, s) => {
    const c = s / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.moveTo(c, 4);
    ctx.lineTo(c + 10, c - 10);
    ctx.lineTo(s - 4, c);
    ctx.lineTo(c + 10, c + 10);
    ctx.lineTo(c, s - 4);
    ctx.lineTo(c - 10, c + 10);
    ctx.lineTo(4, c);
    ctx.lineTo(c - 10, c - 10);
    ctx.closePath();
    ctx.fill();
  });

  return { softGlow, windStreak, starGlint };
}
