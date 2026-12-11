import * as THREE from 'three';

function hash2d(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Procedural 512px Sony matte resin micro-grain bump + roughness variation maps (Pass 16).
 */
export function createResinMicroGrainTextures(maxAniso = 4) {
  if (typeof document === 'undefined') {
    const s = 64;
    const data = new Uint8Array(s * s * 4);
    for (let i = 0; i < s * s; i++) {
      const v = Math.round((0.46 + (hash2d(i % s, Math.floor(i / s)) - 0.5) * 0.16) * 255);
      data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v;
      data[i * 4 + 3] = 255;
    }
    const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(32, 32);
    t.needsUpdate = true;
    return { bump: t, rough: t };
  }

  const size = 512;
  const bCv = document.createElement('canvas');
  const rCv = document.createElement('canvas');
  bCv.width = rCv.width = size;
  bCv.height = rCv.height = size;
  const bCtx = bCv.getContext('2d');
  const rCtx = rCv.getContext('2d');
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fine = hash2d(x, y);
      const cell = hash2d(Math.floor(x / 2), Math.floor(y / 2));
      const v = 0.6 * fine + 0.4 * cell;
      const bByte = Math.round((0.38 + v * 0.28) * 255);
      const rByte = Math.round((0.52 + (1 - v) * 0.16) * 255);
      const i = (y * size + x) * 4;
      bImg.data[i] = bImg.data[i + 1] = bImg.data[i + 2] = bByte;
      bImg.data[i + 3] = 255;
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rByte;
      rImg.data[i + 3] = 255;
    }
  }
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const bump = new THREE.CanvasTexture(bCv);
  const rough = new THREE.CanvasTexture(rCv);
  for (const t of [bump, rough]) {
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(32, 32);
    t.anisotropy = Math.min(4, maxAniso);
    t.needsUpdate = true;
  }
  return { bump, rough };
}

/**
 * White alpha-masked staggered chin micro-perforation vent texture (tinted via material color).
 */
export function createChinVentTexture() {
  if (typeof document === 'undefined') {
    const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 0]), 1, 1, THREE.RGBAFormat);
    t.needsUpdate = true;
    return t;
  }

  const w = 512;
  const h = 160;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  const rows = [
    { y: 0.38, n: 12, span: 0.78 },
    { y: 0.62, n: 11, span: 0.70 },
  ];
  const rDot = 12;
  for (const row of rows) {
    const span = w * row.span;
    const x0 = (w - span) * 0.5;
    const step = span / Math.max(1, row.n - 1);
    for (let i = 0; i < row.n; i++) {
      const cx = x0 + i * step;
      ctx.beginPath();
      ctx.arc(cx, row.y * h, rDot, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates horizontal + chiral Left/Right vertical SONY wordmark textures from Sony atlas art.
 */
export function createBrandWordmarkTextures(img = null) {
  if (typeof document === 'undefined') {
    const mk = () => {
      const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
      t.needsUpdate = true;
      return t;
    };
    const t = mk();
    return { horiz: t, upVert: t, downVert: t, leftVert: t, rightVert: t };
  }

  const sw = 1024;
  const sh = 256;
  const sp = document.createElement('canvas');
  sp.width = sw;
  sp.height = sh;
  const sctx = sp.getContext('2d');
  sctx.clearRect(0, 0, sw, sh);

  if (img && img.width > 0 && img.height > 0) {
    const sx = Math.round(img.width * 0.03);
    const sy = Math.round(img.height * 0.02);
    const sW = Math.round(img.width * 0.94);
    const sH = Math.round(img.height * 0.45);
    const padX = Math.round(sw * 0.04);
    const padY = Math.round(sh * 0.14);
    sctx.drawImage(img, sx, sy, sW, sH, padX, padY, sw - padX * 2, sh - padY * 2);
    const frame = sctx.getImageData(0, 0, sw, sh);
    const d = frame.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = Math.max(d[i], d[i + 1], d[i + 2]);
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = lum > 16 ? lum : 0;
    }
    sctx.putImageData(frame, 0, 0);
  } else {
    sctx.save();
    sctx.translate(sw / 2, sh / 2);
    sctx.scale(1.36, 1.0);
    sctx.fillStyle = '#ffffff';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.font = '700 156px "Times New Roman", "Georgia", serif';
    ['S', 'O', 'N', 'Y'].forEach((ch, idx) => sctx.fillText(ch, (idx - 1.5) * 164, 0));
    sctx.restore();
  }

  const mk = (w, h, rot) => {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    if (rot !== 0) ctx.rotate(rot);
    ctx.drawImage(sp, -sw / 2, -sh / 2);
    ctx.restore();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  };

  const horiz = mk(1024, 256, 0);
  const upVert = mk(256, 1024, -Math.PI / 2);
  const downVert = mk(256, 1024, Math.PI / 2);
  return { horiz, upVert, downVert, leftVert: upVert, rightVert: downVert };
}
