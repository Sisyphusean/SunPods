import * as THREE from "three";

export function createConfiguredCanvasTexture(width, height, drawFn, options = {}) {
  const { colorSpace = THREE.NoColorSpace, repeat = null, maxAnisotropy = 4 } = options;

  if (typeof document === "undefined") {
    const fallbackTex = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1);
    fallbackTex.colorSpace = colorSpace;
    fallbackTex.needsUpdate = true;
    return fallbackTex;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  drawFn(canvas.getContext("2d"), width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function forEachWeaveCell(size, pitch, fn) {
  for (let gridY = 0; gridY < size; gridY += pitch) {
    for (let gridX = 0; gridX < size; gridX += pitch) {
      const odd = ((gridX / pitch + gridY / pitch) % 2) === 0;
      fn(gridX, gridY, pitch, odd);
    }
  }
}

function forEachFeltFleck(size, count, fn) {
  for (let fleckIndex = 0; fleckIndex < count; fleckIndex += 1) {
    const seedA = Math.sin(fleckIndex * 12.9898) * 43758.5453;
    const seedB = Math.sin(fleckIndex * 78.233) * 19341.1234;
    const cellX = (seedA - Math.floor(seedA)) * size;
    const cellY = (seedB - Math.floor(seedB)) * size;
    const fleckWidth = 1 + (fleckIndex % 3);
    fn(fleckIndex, cellX, cellY, fleckWidth);
  }
}

function createLeatherNoiseValue(pixelX, pixelY, gridCells) {
  const cellX = Math.floor((pixelX / 256) * gridCells);
  const cellY = Math.floor((pixelY / 256) * gridCells);
  let minDistSq = 99;
  let secondMinDistSq = 99;

  for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
    for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
      const neighborX = (cellX + offsetX + gridCells) % gridCells;
      const neighborY = (cellY + offsetY + gridCells) % gridCells;
      const hashX = Math.sin(neighborX * 127.1 + neighborY * 311.7) * 43758.5453;
      const hashY = Math.sin(neighborX * 269.5 + neighborY * 183.3) * 43758.5453;
      const jitterX = neighborX + (hashX - Math.floor(hashX));
      const jitterY = neighborY + (hashY - Math.floor(hashY));

      const sampleU = ((pixelX / 256) * gridCells) - jitterX + (cellX + offsetX - neighborX);
      const sampleV = ((pixelY / 256) * gridCells) - jitterY + (cellY + offsetY - neighborY);
      const distSq = sampleU * sampleU + sampleV * sampleV;

      if (distSq < minDistSq) {
        secondMinDistSq = minDistSq;
        minDistSq = distSq;
      } else if (distSq < secondMinDistSq) {
        secondMinDistSq = distSq;
      }
    }
  }
  return Math.min(1, Math.sqrt(secondMinDistSq) - Math.sqrt(minDistSq));
}

export function createLeatheretteGrainTextures(maxAnisotropy = 4) {
  if (typeof document === "undefined") {
    const fallbackTex = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    fallbackTex.colorSpace = THREE.NoColorSpace;
    fallbackTex.needsUpdate = true;
    return { bumpTexture: fallbackTex, roughnessTexture: fallbackTex };
  }

  const textureSize = 256;
  const bumpCanvas = document.createElement("canvas");
  const roughnessCanvas = document.createElement("canvas");
  bumpCanvas.width = roughnessCanvas.width = textureSize;
  bumpCanvas.height = roughnessCanvas.height = textureSize;

  const bumpContext = bumpCanvas.getContext("2d");
  const roughnessContext = roughnessCanvas.getContext("2d");
  const bumpImageData = bumpContext.createImageData(textureSize, textureSize);
  const roughnessImageData = roughnessContext.createImageData(textureSize, textureSize);

  for (let pixelY = 0; pixelY < textureSize; pixelY += 1) {
    for (let pixelX = 0; pixelX < textureSize; pixelX += 1) {
      const poreEdge = createLeatherNoiseValue(pixelX, pixelY, 22);
      const microPore = createLeatherNoiseValue(pixelX + 41, pixelY + 17, 46);
      const combinedGrain = 0.65 * Math.min(1, poreEdge * 2.4) + 0.35 * Math.min(1, microPore * 2.2);

      const bumpByte = Math.max(0, Math.min(255, Math.round(92 + combinedGrain * 155)));
      const roughnessByte = Math.max(0, Math.min(255, Math.round(170 + (1 - combinedGrain) * 72)));
      const byteIndex = (pixelY * textureSize + pixelX) * 4;

      bumpImageData.data[byteIndex] = bumpByte;
      bumpImageData.data[byteIndex + 1] = bumpByte;
      bumpImageData.data[byteIndex + 2] = bumpByte;
      bumpImageData.data[byteIndex + 3] = 255;

      roughnessImageData.data[byteIndex] = roughnessByte;
      roughnessImageData.data[byteIndex + 1] = roughnessByte;
      roughnessImageData.data[byteIndex + 2] = roughnessByte;
      roughnessImageData.data[byteIndex + 3] = 255;
    }
  }

  bumpContext.putImageData(bumpImageData, 0, 0);
  roughnessContext.putImageData(roughnessImageData, 0, 0);

  const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
  const roughnessTexture = new THREE.CanvasTexture(roughnessCanvas);
  for (const scalarTexture of [bumpTexture, roughnessTexture]) {
    scalarTexture.colorSpace = THREE.NoColorSpace;
    scalarTexture.wrapS = THREE.RepeatWrapping;
    scalarTexture.wrapT = THREE.RepeatWrapping;
    scalarTexture.repeat.set(8, 8);
    scalarTexture.anisotropy = maxAnisotropy;
  }
  return { bumpTexture, roughnessTexture };
}

export function createAcousticMeshTextures(maxAnisotropy = 4) {
  if (typeof document === "undefined") {
    const col = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1);
    const bmp = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    col.colorSpace = THREE.SRGBColorSpace;
    bmp.colorSpace = THREE.NoColorSpace;
    col.needsUpdate = bmp.needsUpdate = true;
    return { colorTexture: col, bumpTexture: bmp };
  }

  const textureSize = 256;
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = textureSize;
  colorCanvas.height = bumpCanvas.height = textureSize;

  const colorContext = colorCanvas.getContext("2d");
  const bumpContext = bumpCanvas.getContext("2d");
  const colorImageData = colorContext.createImageData(textureSize, textureSize);
  const bumpImageData = bumpContext.createImageData(textureSize, textureSize);

  for (let pixelY = 0; pixelY < textureSize; pixelY += 1) {
    for (let pixelX = 0; pixelX < textureSize; pixelX += 1) {
      const weaveHeight =
        0.5 + 0.25 * Math.sin((pixelX / 2.5) * Math.PI * 2) + 0.25 * Math.sin((pixelY / 2.5) * Math.PI * 2);
      const uNorm = (pixelX / (textureSize - 1)) * 2 - 1;
      const vNorm = (pixelY / (textureSize - 1)) * 2 - 1;
      const rNorm = Math.hypot(uNorm, vNorm);
      // Subtle darker circular central driver shadow ring so the angled driver baffle reads naturally like S_01.
      const driverRing = Math.exp(-Math.pow((rNorm - 0.44) / 0.10, 2));
      const domeShade = (1.0 - 0.12 * Math.min(1, rNorm * rNorm)) * (1.0 - 0.20 * driverRing);
      const threadShade = Math.max(
        0,
        Math.min(255, Math.round((155 + weaveHeight * 50) * domeShade)),
      );
      const bumpShade = Math.round(108 + weaveHeight * 96);
      const byteIndex = (pixelY * textureSize + pixelX) * 4;

      colorImageData.data[byteIndex] = threadShade;
      colorImageData.data[byteIndex + 1] = threadShade;
      colorImageData.data[byteIndex + 2] = Math.min(255, threadShade + 4);
      colorImageData.data[byteIndex + 3] = 255;

      bumpImageData.data[byteIndex] = bumpShade;
      bumpImageData.data[byteIndex + 1] = bumpShade;
      bumpImageData.data[byteIndex + 2] = bumpShade;
      bumpImageData.data[byteIndex + 3] = 255;
    }
  }

  colorContext.putImageData(colorImageData, 0, 0);
  bumpContext.putImageData(bumpImageData, 0, 0);

  const colorTexture = new THREE.CanvasTexture(colorCanvas);
  const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
  colorTexture.colorSpace = THREE.SRGBColorSpace;
  bumpTexture.colorSpace = THREE.NoColorSpace;

  for (const fabricTexture of [colorTexture, bumpTexture]) {
    fabricTexture.wrapS = THREE.RepeatWrapping;
    fabricTexture.wrapT = THREE.RepeatWrapping;
    fabricTexture.repeat.set(12, 16);
    fabricTexture.anisotropy = maxAnisotropy;
  }
  return { colorTexture, bumpTexture };
}

export function createWovenFabricScalarTextures() {
  const bumpTexture = createConfiguredCanvasTexture(
    256,
    256,
    (ctx, size) => {
      ctx.fillStyle = "#7a7a7a";
      ctx.fillRect(0, 0, size, size);
      forEachWeaveCell(size, 6, (gx, gy, pitch, odd) => {
        ctx.fillStyle = odd ? "#b4b4b4" : "#949494";
        ctx.fillRect(gx + 1, gy + 1, pitch - 2, pitch - 2);
      });
    },
    { colorSpace: THREE.NoColorSpace, repeat: [10, 10] },
  );

  const roughnessTexture = createConfiguredCanvasTexture(
    256,
    256,
    (ctx, size) => {
      ctx.fillStyle = "#e6e6e6";
      ctx.fillRect(0, 0, size, size);
      forEachWeaveCell(size, 6, (gx, gy, pitch, odd) => {
        ctx.fillStyle = odd ? "#dadada" : "#efefef";
        ctx.fillRect(gx + 1, gy + 1, pitch - 2, pitch - 2);
      });
    },
    { colorSpace: THREE.NoColorSpace, repeat: [10, 10] },
  );

  return { bumpTexture, roughnessTexture };
}

export function createWovenFabricColorTexture(baseColorHex, threadColorHex) {
  return createConfiguredCanvasTexture(
    256,
    256,
    (ctx, size) => {
      ctx.fillStyle = baseColorHex;
      ctx.fillRect(0, 0, size, size);
      forEachWeaveCell(size, 6, (gx, gy, pitch, odd) => {
        ctx.fillStyle = threadColorHex;
        ctx.globalAlpha = odd ? 0.30 : 0.14;
        ctx.fillRect(gx + 1, gy + 1, odd ? pitch - 2 : 2, odd ? 2 : pitch - 2);
      });
      ctx.globalAlpha = 1;
    },
    { colorSpace: THREE.SRGBColorSpace, repeat: [10, 10] },
  );
}

export function createFeltScalarTexture() {
  return createConfiguredCanvasTexture(
    256,
    256,
    (ctx, size) => {
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, size, size);
      forEachFeltFleck(size, 2200, (idx, cx, cy, fw) => {
        ctx.fillStyle = idx % 2 === 0 ? "#9d9d9d" : "#676767";
        ctx.fillRect(cx, cy, fw, 1);
      });
    },
    { colorSpace: THREE.NoColorSpace, repeat: [5, 5] },
  );
}

export function createFeltColorTexture(baseColorHex, fiberColorHex) {
  return createConfiguredCanvasTexture(
    256,
    256,
    (ctx, size) => {
      ctx.fillStyle = baseColorHex;
      ctx.fillRect(0, 0, size, size);
      forEachFeltFleck(size, 2200, (_idx, cx, cy, fw) => {
        ctx.fillStyle = fiberColorHex;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(cx, cy, fw, 1);
      });
      ctx.globalAlpha = 1;
    },
    { colorSpace: THREE.SRGBColorSpace, repeat: [5, 5] },
  );
}

export function createHorizontalSonyWordmarkTexture(accentHexColor = "#ffffff") {
  // WH-1000XM4 carries a tight-tracked bold serif SONY wordmark stamped onto the flared shoulder.
  return createConfiguredCanvasTexture(
    512,
    192,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = accentHexColor;
      ctx.font = '700 112px "Times New Roman", Georgia, serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const letters = ["S", "O", "N", "Y"];
      const gap = 8;
      const widths = letters.map((ch) => ctx.measureText(ch).width);
      const totalWidth = widths.reduce((sum, val) => sum + val, 0) + gap * (letters.length - 1);
      let cursorX = (w - totalWidth) / 2;
      for (let i = 0; i < letters.length; i += 1) {
        ctx.fillText(letters[i], cursorX, h / 2 + 2);
        cursorX += widths[i] + gap;
      }
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
}

export function createModelBandTextTexture(text = "WH-1000XM4", accentHexColor = "#ffffff") {
  return createConfiguredCanvasTexture(
    512,
    96,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = accentHexColor;
      ctx.font = '700 44px -apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, w / 2, h / 2 + 1);
    },
    { colorSpace: THREE.SRGBColorSpace },
  );
}

export function createHeadbandBadgeTexture(channelLetter = "R", badgeColor = "#7a2226") {
  return createConfiguredCanvasTexture(
    128,
    128,
    (ctx, size) => {
      ctx.clearRect(0, 0, size, size);
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = badgeColor;
      ctx.fill();

      if (channelLetter === "L") {
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#6b7280";
        ctx.stroke();
      }

      ctx.fillStyle = channelLetter === "L" ? "#16171b" : "#f8fafc";
      ctx.font = '800 66px -apple-system, BlinkMacSystemFont, "Inter", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(channelLetter, size / 2, size / 2 + 2);
    },
    { colorSpace: THREE.SRGBColorSpace },
  );
}

export function createNfcBadgeTexture(strokeColor = "#ffffff") {
  // Official clean rounded-rectangle NFC Forum N-mark (no )) radio waves, symmetric/un-mirrored).
  return createConfiguredCanvasTexture(
    512,
    512,
    (ctx, size) => {
      ctx.clearRect(0, 0, size, size);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 34;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Rounded outer capsule border
      const left = 112;
      const top = 64;
      const width = size - left * 2;
      const height = size - top * 2;
      const radius = 58;
      ctx.beginPath();
      ctx.moveTo(left + radius, top);
      ctx.lineTo(left + width - radius, top);
      ctx.quadraticCurveTo(left + width, top, left + width, top + radius);
      ctx.lineTo(left + width, top + height - radius);
      ctx.quadraticCurveTo(left + width, top + height, left + width - radius, top + height);
      ctx.lineTo(left + radius, top + height);
      ctx.quadraticCurveTo(left, top + height, left, top + height - radius);
      ctx.lineTo(left, top + radius);
      ctx.quadraticCurveTo(left, top, left + radius, top);
      ctx.closePath();
      ctx.stroke();

      // Continuous clean central N-mark ribbon inside rounded frame
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.moveTo(192, 368);
      ctx.lineTo(192, 144);
      ctx.lineTo(320, 368);
      ctx.lineTo(320, 144);
      ctx.stroke();
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
}

export function createRimLabelTexture(labelType = "custom", labelHexColor = "#ffffff") {
  return createConfiguredCanvasTexture(
    256,
    80,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = labelHexColor;
      ctx.fillStyle = labelHexColor;

      if (labelType === "power") {
        const cx = w / 2;
        const cy = h / 2;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(cx, cy + 3, 18, -Math.PI * 0.28, Math.PI * 1.28, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy - 18);
        ctx.lineTo(cx, cy + 2);
        ctx.stroke();
      } else {
        ctx.font = '700 38px -apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("CUSTOM", w / 2, h / 2 + 1);
      }
    },
    { colorSpace: THREE.SRGBColorSpace },
  );
}
