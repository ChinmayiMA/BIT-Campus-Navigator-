import * as THREE from 'three';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createCorridorMarbleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Cream/travertine polished marble base from image_abd2b3a9.png
  ctx.fillStyle = '#DED3BE';
  ctx.fillRect(0, 0, size, size);

  // Tile grid lines & subtle tone variations
  const tiles = 4;
  const tilePx = size / tiles;
  for (let gx = 0; gx < tiles; gx++) {
    for (let gy = 0; gy < tiles; gy++) {
      const shade = ((gx * 7 + gy * 13) % 5) - 2;
      ctx.fillStyle = `rgba(255, 248, 234, ${0.08 + shade * 0.02})`;
      ctx.fillRect(gx * tilePx + 2, gy * tilePx + 2, tilePx - 4, tilePx - 4);

      // Subtle marble veins
      ctx.strokeStyle = 'rgba(155, 140, 118, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx * tilePx + 10, gy * tilePx + tilePx * 0.3);
      ctx.bezierCurveTo(
        gx * tilePx + tilePx * 0.4,
        gy * tilePx + tilePx * 0.65,
        gx * tilePx + tilePx * 0.7,
        gy * tilePx + tilePx * 0.2,
        gx * tilePx + tilePx - 8,
        gy * tilePx + tilePx * 0.55
      );
      ctx.stroke();

      // Grout lines
      ctx.strokeStyle = 'rgba(130, 118, 98, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx * tilePx, gy * tilePx, tilePx, tilePx);
    }
  }

  // Signature dark charcoal granite border inlay stripe
  ctx.fillStyle = '#2A2D34';
  ctx.fillRect(0, 24, size, 18);
  ctx.fillRect(0, size - 42, size, 18);

  return finalizeTexture(canvas, maxAnisotropy, 6, 1);
}

export function createInteriorWallFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm cream plaster wall
  ctx.fillStyle = '#EFE9D9';
  ctx.fillRect(0, 0, w, h);

  // Bottom skirting dado band
  ctx.fillStyle = '#C7BEA9';
  ctx.fillRect(0, h - 32, w, 32);
  ctx.fillStyle = '#9D937F';
  ctx.fillRect(0, h - 34, w, 3);

  // Top beam soffit shadow band
  ctx.fillStyle = '#DDD4C0';
  ctx.fillRect(0, 0, w, 24);

  // 4 architectural bay modules (doors + windows + AC units)
  const bays = 4;
  const bayW = w / bays;
  for (let i = 0; i < bays; i++) {
    const bx = i * bayW;

    // Subtle structural pilaster column
    ctx.fillStyle = '#E5DEC9';
    ctx.fillRect(bx, 0, 18, h);

    // Classroom teak wooden door
    const doorX = bx + 30;
    const doorW = 54;
    const doorH = 166;
    const doorY = h - doorH;
    ctx.fillStyle = '#4A3323';
    ctx.fillRect(doorX, doorY, doorW, doorH);
    ctx.fillStyle = '#6A4A33';
    ctx.fillRect(doorX + 5, doorY + 6, doorW - 10, doorH - 12);
    // Door glass transom
    ctx.fillStyle = '#2B3645';
    ctx.fillRect(doorX + 8, doorY + 10, doorW - 16, 26);

    // Dual corridor window bays
    for (let win = 0; win < 2; win++) {
      const wx = bx + 104 + win * 70;
      const wy = 66;
      const ww = 56;
      const wh = 94;

      // Recessed window frame
      ctx.fillStyle = '#534E46';
      ctx.fillRect(wx, wy, ww, wh);
      // Dark interior glass
      const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      grad.addColorStop(0, '#2B3544');
      grad.addColorStop(1, '#1B222D');
      ctx.fillStyle = grad;
      ctx.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);

      // Mullion crossbars
      ctx.fillStyle = '#6B665D';
      ctx.fillRect(wx + ww / 2 - 1.5, wy + 4, 3, wh - 8);
      ctx.fillRect(wx + 4, wy + wh * 0.45, ww - 8, 3);
    }

    // Wall-mounted AC condenser / vent box above every second window
    if (i % 2 === 0) {
      ctx.fillStyle = '#D5D8DC';
      ctx.fillRect(bx + 178, 30, 42, 26);
      ctx.fillStyle = '#4B5563';
      ctx.beginPath();
      ctx.arc(bx + 193, 43, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, maxAnisotropy, 3, 1);
}

export function createOuterFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Clean sunlit institutional cream-limestone exterior
  ctx.fillStyle = '#EAE4D7';
  ctx.fillRect(0, 0, w, h);

  // Horizontal floor slab accent band
  ctx.fillStyle = '#C9D8BD';
  ctx.fillRect(0, 0, w, 28);
  ctx.fillRect(0, h - 22, w, 22);

  // Window ribbon bays with subtle concrete sunshade ledges
  const bays = 6;
  const bayW = w / bays;
  for (let i = 0; i < bays; i++) {
    const bx = i * bayW;
    ctx.fillStyle = '#DFD8C8';
    ctx.fillRect(bx, 28, 16, h - 50);

    const wx = bx + 28;
    const wy = 56;
    const ww = bayW - 48;
    const wh = 122;

    // Sunshade chajja shadow
    ctx.fillStyle = 'rgba(20, 28, 40, 0.14)';
    ctx.fillRect(wx - 4, wy - 6, ww + 8, 14);
    ctx.fillStyle = '#D6D0C0';
    ctx.fillRect(wx - 4, wy - 12, ww + 8, 8);

    // Window frame & tinted architectural glazing
    ctx.fillStyle = '#334155';
    ctx.fillRect(wx, wy, ww, wh);
    const glassGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
    glassGrad.addColorStop(0, '#3B4F69');
    glassGrad.addColorStop(0.5, '#2A3A4F');
    glassGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = glassGrad;
    ctx.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);

    // Vertical aluminum mullions
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(wx + ww * 0.33, wy + 4, 2, wh - 8);
    ctx.fillRect(wx + ww * 0.66, wy + 4, 2, wh - 8);
  }

  return finalizeTexture(canvas, maxAnisotropy, 3, 1);
}

export function createCourtyardPaverTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#D7CFC0';
  ctx.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const alt = ((x / step + y / step) % 2 === 0);
      ctx.fillStyle = alt ? '#DFD8CA' : '#CEC5B4';
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  // Subtle decorative terracotta/slate border frame
  ctx.strokeStyle = '#9B8974';
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, size - 40, size - 40);

  return finalizeTexture(canvas, maxAnisotropy, 2, 2);
}

export function createSignboardTexture(
  line1: string,
  line2: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark slate board with cream-gold border matching the hanging board in image_abd2b3a9.png
  ctx.fillStyle = '#1E232B';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#D5CBB3';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = '#F3EAD4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px "Outfit", sans-serif';
  ctx.fillText(line1, w / 2, line2 ? h * 0.38 : h * 0.5);

  if (line2) {
    ctx.font = '600 22px "Outfit", sans-serif';
    ctx.fillStyle = '#DFD4B8';
    ctx.fillText(line2, w / 2, h * 0.68);
  }

  return finalizeTexture(canvas, maxAnisotropy, 1, 1);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
