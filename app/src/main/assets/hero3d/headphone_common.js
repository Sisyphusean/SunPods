// Shared mobile-lean PBR textures (256px singleton-cached ballistic fabric weave & iridescent SONY wordmark)
// for SunPods headphones & neckbands.
import { SONY_WM_PATH } from './earbud_common.js';

let _fabricCache = null;
export function getSharedFabricMap(THREE) {
  if (_fabricCache) return _fabricCache;
  const sz = 256;
  const cCv = document.createElement('canvas');
  cCv.width = sz; cCv.height = sz;
  const cCtx = cCv.getContext('2d');
  cCtx.fillStyle = '#dcdde0';
  cCtx.fillRect(0, 0, sz, sz);
  // Crisp ballistic canvas weave
  for (let y = 0; y < sz; y += 4) {
    for (let x = 0; x < sz; x += 4) {
      const alt = ((x >> 2) + (y >> 2)) & 1;
      cCtx.fillStyle = alt ? '#eceef2' : '#c2c5cb';
      cCtx.fillRect(x, y, 3, 3);
      cCtx.fillStyle = '#a4a8b0';
      cCtx.fillRect(x + 3, y, 1, 4);
      cCtx.fillRect(x, y + 3, 4, 1);
    }
  }
  const map = new THREE.CanvasTexture(cCv);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 16);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  _fabricCache = { map };
  return _fabricCache;
}

export function createIridescentSonyTexture(THREE) {
  const w = 1024, h = 256;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(0, 0, w, h * 0.55);
  grad.addColorStop(0.00, '#ffd4f4');
  grad.addColorStop(0.20, '#c8a6ff');
  grad.addColorStop(0.42, '#eef6ff');
  grad.addColorStop(0.64, '#70dcff');
  grad.addColorStop(0.84, '#a8ffe6');
  grad.addColorStop(1.00, '#ffb6ea');
  ctx.save();
  const padX = w * 0.08;
  const scale = (w - padX * 2) / 1280;
  const drawH = 225.28 * scale;
  ctx.translate(padX, (h - drawH) * 0.5);
  ctx.scale(scale, scale);
  ctx.fillStyle = grad;
  if (typeof Path2D !== 'undefined') ctx.fill(new Path2D(SONY_WM_PATH));
  else { ctx.font = '700 210px Georgia, serif'; ctx.fillText('SONY', 40, 195); }
  ctx.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}
