import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(process.cwd(), 'public', 'assets');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

// --- Pure PNG Encoder (RGBA 8-bit) ---
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * stride, y * stride + stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function createCanvas(width, height) {
  const data = Buffer.alloc(width * height * 4, 0);
  return {
    width,
    height,
    data,
    px(x, y, hex, alpha = 255) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      if (ix < 0 || iy < 0 || ix >= width || iy >= height) return;
      const r = (hex >> 16) & 0xff;
      const g = (hex >> 8) & 0xff;
      const b = hex & 0xff;
      const idx = (iy * width + ix) * 4;
      if (alpha === 255 || data[idx + 3] === 0) {
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = alpha;
      } else {
        const a = alpha / 255;
        data[idx] = Math.round(r * a + data[idx] * (1 - a));
        data[idx + 1] = Math.round(g * a + data[idx + 1] * (1 - a));
        data[idx + 2] = Math.round(b * a + data[idx + 2] * (1 - a));
        data[idx + 3] = Math.min(255, data[idx + 3] + alpha);
      }
    },
    rect(x, y, w, h, hex, alpha = 255) {
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          this.px(x + dx, y + dy, hex, alpha);
        }
      }
    },
    outlineRect(x, y, w, h, fillHex, borderHex) {
      this.rect(x, y, w, h, borderHex);
      if (w > 2 && h > 2) {
        this.rect(x + 1, y + 1, w - 2, h - 2, fillHex);
      }
    },
    save(relPath) {
      const full = path.join(ROOT, relPath);
      ensureDir(path.dirname(full));
      fs.writeFileSync(full, encodePNG(width, height, data));
    },
  };
}

// --- Tile helpers (32x32 tile index 1-based into 8-col sheet) ---
function tileOrigin(tileId, cols = 8, size = 32) {
  const zero = tileId - 1;
  return {
    ox: (zero % cols) * size,
    oy: Math.floor(zero / cols) * size,
  };
}

function generateInteriorTileset() {
  const cols = 8;
  const rows = 4;
  const c = createCanvas(cols * 32, rows * 32);

  const fillWood = (id, base, grain, seam) => {
    const { ox, oy } = tileOrigin(id, cols);
    c.rect(ox, oy, 32, 32, base);
    for (let y = 0; y < 32; y += 8) {
      c.rect(ox, oy + y, 32, 1, seam);
      c.rect(ox + ((y * 3) % 24), oy + y + 3, 7, 1, grain);
      c.rect(ox + ((y * 5 + 11) % 26), oy + y + 5, 5, 1, grain);
      const joint = (y / 8) % 2 === 0 ? 15 : 27;
      c.rect(ox + joint, oy + y, 1, 8, seam);
    }
  };

  // 1: Warm teak bedroom floor
  fillWood(1, 0x9c6b43, 0xb07c52, 0x7c5130);
  // 2: Darker library hardwood floor
  fillWood(2, 0x7a5033, 0x8e5f3d, 0x5c3a22);
  // 3: Woven Kerala coir/terracotta rug
  {
    const { ox, oy } = tileOrigin(3, cols);
    c.rect(ox, oy, 32, 32, 0xb4533c);
    c.rect(ox + 2, oy + 2, 28, 28, 0xd97746);
    c.rect(ox + 4, oy + 4, 24, 24, 0xf3c677);
    for (let y = 6; y < 26; y += 4) {
      for (let x = 6; x < 26; x += 4) {
        c.rect(ox + x, oy + y, 2, 2, 0xb4533c);
      }
    }
  }
  // 4: Plaster wall top
  {
    const { ox, oy } = tileOrigin(4, cols);
    c.rect(ox, oy, 32, 32, 0x3b4459);
    c.rect(ox, oy + 26, 32, 6, 0x5a657d);
    c.rect(ox, oy, 32, 3, 0x262d3d);
  }
  // 5: Cream plaster wall face with teak trim
  {
    const { ox, oy } = tileOrigin(5, cols);
    c.rect(ox, oy, 32, 32, 0xe8dfd1);
    c.rect(ox, oy, 32, 4, 0xcabfae);
    c.rect(ox, oy + 25, 32, 7, 0x6b442a);
    c.rect(ox, oy + 25, 32, 2, 0x8b5a36);
  }
  // 6: Wooden shuttered window on wall
  {
    const { ox, oy } = tileOrigin(6, cols);
    c.rect(ox, oy, 32, 32, 0xe8dfd1);
    c.rect(ox, oy + 25, 32, 7, 0x6b442a);
    c.outlineRect(ox + 4, oy + 4, 24, 18, 0x7dd3fc, 0x5c3a22);
    c.rect(ox + 15, oy + 5, 2, 16, 0x5c3a22);
    c.rect(ox + 5, oy + 12, 22, 2, 0x5c3a22);
    c.rect(ox + 6, oy + 6, 5, 4, 0xe0f2fe);
    c.rect(ox + 18, oy + 6, 5, 4, 0xe0f2fe);
  }
  // 7: Exit wooden door
  {
    const { ox, oy } = tileOrigin(7, cols);
    c.rect(ox, oy, 32, 32, 0xe8dfd1);
    c.outlineRect(ox + 5, oy + 2, 22, 30, 0x784421, 0x3b200e);
    c.outlineRect(ox + 8, oy + 6, 16, 9, 0x92562d, 0x522d14);
    c.outlineRect(ox + 8, oy + 18, 16, 10, 0x92562d, 0x522d14);
    c.rect(ox + 22, oy + 15, 3, 3, 0xfbbf24);
  }
  // 8: Classroom/Cafeteria checkered tile floor
  {
    const { ox, oy } = tileOrigin(8, cols);
    c.rect(ox, oy, 16, 16, 0xd7ccc0);
    c.rect(ox + 16, oy, 16, 16, 0xc3b4a4);
    c.rect(ox, oy + 16, 16, 16, 0xc3b4a4);
    c.rect(ox + 16, oy + 16, 16, 16, 0xd7ccc0);
    c.rect(ox, oy + 15, 32, 1, 0xa89888);
    c.rect(ox + 15, oy, 1, 32, 0xa89888);
  }
  // 9: Bed top (headboard + pillow)
  {
    const { ox, oy } = tileOrigin(9, cols);
    fillWood(9, 0x9c6b43, 0xb07c52, 0x7c5130);
    c.outlineRect(ox + 2, oy + 2, 28, 30, 0xf1f5f9, 0x522d14);
    c.rect(ox + 2, oy + 2, 28, 6, 0x6b3b1e);
    c.outlineRect(ox + 6, oy + 9, 20, 10, 0xffffff, 0xcbd5e1);
    c.rect(ox + 4, oy + 21, 24, 11, 0x38bdf8);
  }
  // 10: Bed bottom (blanket)
  {
    const { ox, oy } = tileOrigin(10, cols);
    fillWood(10, 0x9c6b43, 0xb07c52, 0x7c5130);
    c.outlineRect(ox + 2, oy, 28, 28, 0x0284c7, 0x522d14);
    c.rect(ox + 4, oy, 24, 5, 0x38bdf8);
    c.rect(ox + 4, oy + 12, 24, 2, 0x0369a1);
    c.rect(ox + 2, oy + 26, 28, 4, 0x6b3b1e);
  }
  // 11: Study desk with textbooks & lamp
  {
    const { ox, oy } = tileOrigin(11, cols);
    fillWood(11, 0x9c6b43, 0xb07c52, 0x7c5130);
    c.outlineRect(ox + 1, oy + 4, 30, 22, 0x854d27, 0x3b200e);
    c.rect(ox + 3, oy + 6, 26, 12, 0xa86434);
    // Open notebook
    c.outlineRect(ox + 10, oy + 8, 12, 9, 0xf8fafc, 0x475569);
    c.rect(ox + 16, oy + 9, 1, 7, 0x94a3b8);
    // Warm study lamp
    c.rect(ox + 4, oy + 6, 4, 4, 0xfbbf24);
    c.rect(ox + 5, oy + 10, 2, 4, 0x334155);
    // Stack of books
    c.rect(ox + 24, oy + 6, 5, 4, 0xef4444);
    c.rect(ox + 24, oy + 10, 5, 4, 0x10b981);
  }
  // 12: Laptop desk (glowing screen + coffee mug)
  {
    const { ox, oy } = tileOrigin(12, cols);
    fillWood(12, 0x9c6b43, 0xb07c52, 0x7c5130);
    c.outlineRect(ox + 1, oy + 4, 30, 22, 0x854d27, 0x3b200e);
    c.rect(ox + 3, oy + 6, 26, 12, 0xa86434);
    // Laptop screen & keyboard
    c.outlineRect(ox + 8, oy + 5, 16, 10, 0x38bdf8, 0x1e293b);
    c.rect(ox + 10, oy + 7, 10, 1, 0xe0f2fe);
    c.rect(ox + 10, oy + 9, 8, 1, 0x7dd3fc);
    c.rect(ox + 10, oy + 11, 11, 1, 0xfde68a);
    c.rect(ox + 7, oy + 15, 18, 4, 0x334155);
    // Mug
    c.rect(ox + 25, oy + 12, 4, 5, 0xf8fafc);
    c.rect(ox + 26, oy + 12, 2, 2, 0x78350f);
  }
  // 13: Bookshelf
  {
    const { ox, oy } = tileOrigin(13, cols);
    c.outlineRect(ox + 2, oy + 1, 28, 30, 0x5c361c, 0x2f1808);
    c.rect(ox + 4, oy + 4, 24, 10, 0x3b200e);
    c.rect(ox + 4, oy + 17, 24, 10, 0x3b200e);
    const colors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xa855f7, 0xec4899];
    for (let i = 0; i < 6; i++) {
      c.rect(ox + 5 + i * 4, oy + 5, 3, 9, colors[i % colors.length]);
      c.rect(ox + 5 + i * 4, oy + 18, 3, 9, colors[(i + 2) % colors.length]);
    }
  }
  // 14: Wardrobe
  {
    const { ox, oy } = tileOrigin(14, cols);
    c.outlineRect(ox + 2, oy + 2, 28, 29, 0x784421, 0x3b200e);
    c.rect(ox + 15, oy + 4, 2, 25, 0x3b200e);
    c.rect(ox + 12, oy + 15, 2, 4, 0xfbbf24);
    c.rect(ox + 18, oy + 15, 2, 4, 0xfbbf24);
  }
  // 15: Indoor potted tropical plant
  {
    const { ox, oy } = tileOrigin(15, cols);
    fillWood(15, 0x9c6b43, 0xb07c52, 0x7c5130);
    // Terracotta pot
    c.outlineRect(ox + 10, oy + 19, 12, 10, 0xc2410c, 0x7c2d12);
    // Fronds
    c.rect(ox + 13, oy + 6, 6, 13, 0x15803d);
    c.rect(ox + 6, oy + 9, 8, 6, 0x16a34a);
    c.rect(ox + 18, oy + 9, 8, 6, 0x22c55e);
    c.rect(ox + 10, oy + 4, 12, 6, 0x22c55e);
  }
  // 16: Wall clock / calendar
  {
    const { ox, oy } = tileOrigin(16, cols);
    c.rect(ox, oy, 32, 32, 0xe8dfd1);
    c.rect(ox, oy + 25, 32, 7, 0x6b442a);
    c.outlineRect(ox + 8, oy + 4, 16, 16, 0xf8fafc, 0x1e293b);
    c.rect(ox + 15, oy + 7, 2, 6, 0x0f172a);
    c.rect(ox + 15, oy + 11, 5, 2, 0xef4444);
  }
  // 17: Classroom student desk
  {
    const { ox, oy } = tileOrigin(17, cols);
    c.rect(ox, oy, 32, 32, 0xd7ccc0);
    c.outlineRect(ox + 3, oy + 6, 26, 14, 0xb47b48, 0x5c3a22);
    c.outlineRect(ox + 9, oy + 22, 14, 8, 0x475569, 0x1e293b);
    c.rect(ox + 10, oy + 9, 8, 6, 0xffffff);
  }
  // 18: Blackboard left
  {
    const { ox, oy } = tileOrigin(18, cols);
    c.rect(ox, oy, 32, 32, 0xe8dfd1);
    c.outlineRect(ox + 2, oy + 4, 30, 22, 0x14532d, 0x784421);
    c.rect(ox + 6, oy + 9, 14, 2, 0xf8fafc);
    c.rect(ox + 6, oy + 14, 20, 2, 0x86efac);
    c.rect(ox + 6, oy + 19, 12, 2, 0xfde047);
  }
  // 19: Blackboard right
  {
    const { ox, oy } = tileOrigin(19, cols);
    c.rect(ox, oy, 32, 32, 0xe8dfd1);
    c.outlineRect(ox, oy + 4, 30, 22, 0x14532d, 0x784421);
    c.rect(ox + 4, oy + 9, 18, 2, 0xfca5a5);
    c.rect(ox + 4, oy + 14, 15, 2, 0xf8fafc);
    c.rect(ox + 18, oy + 18, 8, 4, 0x38bdf8);
  }
  // 20: Teacher podium
  {
    const { ox, oy } = tileOrigin(20, cols);
    c.rect(ox, oy, 32, 32, 0xd7ccc0);
    c.outlineRect(ox + 2, oy + 5, 28, 21, 0x6b3b1e, 0x3b200e);
    c.rect(ox + 8, oy + 8, 12, 8, 0xfef3c7);
    c.rect(ox + 22, oy + 8, 5, 7, 0xef4444);
  }
  // 21: Library computer desk
  {
    const { ox, oy } = tileOrigin(21, cols);
    fillWood(21, 0x7a5033, 0x8e5f3d, 0x5c3a22);
    c.outlineRect(ox + 2, oy + 4, 28, 22, 0x92562d, 0x3b200e);
    c.outlineRect(ox + 9, oy + 6, 14, 10, 0x0ea5e9, 0x0f172a);
    c.rect(ox + 8, oy + 17, 16, 4, 0x334155);
  }
  // 22: Library reading desk
  {
    const { ox, oy } = tileOrigin(22, cols);
    fillWood(22, 0x7a5033, 0x8e5f3d, 0x5c3a22);
    c.outlineRect(ox + 2, oy + 5, 28, 22, 0xa86434, 0x45220a);
    c.rect(ox + 6, oy + 9, 9, 11, 0xf8fafc);
    c.rect(ox + 17, oy + 10, 9, 10, 0xfef08a);
  }
  // 23: Cafeteria counter left (snacks glass case)
  {
    const { ox, oy } = tileOrigin(23, cols);
    c.rect(ox, oy, 32, 32, 0xd7ccc0);
    c.outlineRect(ox + 1, oy + 4, 31, 24, 0x475569, 0x1e293b);
    c.outlineRect(ox + 4, oy + 6, 24, 12, 0xbae6fd, 0x334155);
    c.rect(ox + 7, oy + 10, 5, 4, 0xf59e0b);
    c.rect(ox + 15, oy + 10, 5, 4, 0xd97706);
    c.rect(ox + 22, oy + 10, 4, 4, 0xfbbf24);
  }
  // 24: Cafeteria counter right (tea samovar & register)
  {
    const { ox, oy } = tileOrigin(24, cols);
    c.rect(ox, oy, 32, 32, 0xd7ccc0);
    c.outlineRect(ox, oy + 4, 31, 24, 0x475569, 0x1e293b);
    c.outlineRect(ox + 4, oy + 6, 10, 14, 0xcbd5e1, 0x334155); // samovar
    c.rect(ox + 18, oy + 8, 9, 9, 0x1e293b); // till
    c.rect(ox + 20, oy + 10, 5, 3, 0x22c55e);
  }
  // 25: Cafeteria dining table
  {
    const { ox, oy } = tileOrigin(25, cols);
    c.rect(ox, oy, 32, 32, 0xd7ccc0);
    c.outlineRect(ox + 3, oy + 4, 26, 24, 0xe2e8f0, 0x475569);
    c.rect(ox + 7, oy + 9, 10, 7, 0x22c55e); // banana leaf meal
    c.rect(ox + 19, oy + 10, 5, 5, 0x92400e); // chai glass
  }
  // 26: Wooden stool / chair
  {
    const { ox, oy } = tileOrigin(26, cols);
    fillWood(26, 0x9c6b43, 0xb07c52, 0x7c5130);
    c.outlineRect(ox + 8, oy + 8, 16, 16, 0xb45309, 0x451a03);
  }
  // 27: Doormat / Exit rug
  {
    const { ox, oy } = tileOrigin(27, cols);
    fillWood(27, 0x9c6b43, 0xb07c52, 0x7c5130);
    c.outlineRect(ox + 4, oy + 12, 24, 16, 0xb45309, 0x451a03);
    c.rect(ox + 8, oy + 16, 16, 8, 0xd97706);
  }
  // 28: Dark void / trim
  {
    const { ox, oy } = tileOrigin(28, cols);
    c.rect(ox, oy, 32, 32, 0x111827);
  }

  c.save('tilesets/interior_tiles.png');
}

function generateCampusTileset() {
  const cols = 8;
  const rows = 3;
  const c = createCanvas(cols * 32, rows * 32);

  // 1: Lush monsoon grass
  {
    const { ox, oy } = tileOrigin(1, cols);
    c.rect(ox, oy, 32, 32, 0x3f8f4e);
    for (let i = 0; i < 12; i++) {
      const gx = ox + ((i * 13 + 3) % 28);
      const gy = oy + ((i * 17 + 5) % 28);
      c.rect(gx, gy, 2, 3, 0x2f753d);
      c.rect(gx + 1, gy - 1, 1, 2, 0x56ab64);
    }
  }
  // 2: Wildflower grass
  {
    const { ox, oy } = tileOrigin(2, cols);
    c.rect(ox, oy, 32, 32, 0x3f8f4e);
    c.rect(ox + 6, oy + 8, 3, 3, 0xfde047);
    c.rect(ox + 20, oy + 18, 3, 3, 0xfb7185);
    c.rect(ox + 12, oy + 24, 2, 2, 0xfef08a);
  }
  // 3: Laterite stone walkway
  {
    const { ox, oy } = tileOrigin(3, cols);
    c.rect(ox, oy, 32, 32, 0xb86f52);
    c.outlineRect(ox + 1, oy + 1, 14, 14, 0xc77e60, 0x8c4f38);
    c.outlineRect(ox + 16, oy + 1, 15, 14, 0xc07658, 0x8c4f38);
    c.outlineRect(ox + 1, oy + 16, 15, 15, 0xc07658, 0x8c4f38);
    c.outlineRect(ox + 17, oy + 16, 14, 15, 0xce8669, 0x8c4f38);
  }
  // 4: Campus brick compound wall
  {
    const { ox, oy } = tileOrigin(4, cols);
    c.rect(ox, oy, 32, 32, 0x9a3412);
    for (let y = 0; y < 32; y += 8) {
      c.rect(ox, oy + y, 32, 1, 0x5c1d0c);
      const off = (y / 8) % 2 === 0 ? 8 : 20;
      c.rect(ox + off, oy + y, 1, 8, 0x5c1d0c);
    }
  }
  // 5: Kerala terracotta sloped roof
  {
    const { ox, oy } = tileOrigin(5, cols);
    c.rect(ox, oy, 32, 32, 0xb91c1c);
    for (let y = 0; y < 32; y += 6) {
      c.rect(ox, oy + y, 32, 2, 0x7f1d1d);
      for (let x = 2; x < 32; x += 6) {
        c.rect(ox + x, oy + y + 2, 4, 3, 0xdc2626);
      }
    }
  }
  // 6: College building cream wall + window
  {
    const { ox, oy } = tileOrigin(6, cols);
    c.rect(ox, oy, 32, 32, 0xf5efe6);
    c.rect(ox, oy + 26, 32, 6, 0x7c2d12);
    c.outlineRect(ox + 7, oy + 5, 18, 16, 0x38bdf8, 0x451a03);
    c.rect(ox + 15, oy + 6, 2, 14, 0x451a03);
  }
  // 7: College building entrance door
  {
    const { ox, oy } = tileOrigin(7, cols);
    c.rect(ox, oy, 32, 32, 0xf5efe6);
    c.outlineRect(ox + 4, oy + 3, 24, 29, 0x78350f, 0x3b1806);
    c.rect(ox + 15, oy + 4, 2, 28, 0x3b1806);
    c.rect(ox + 11, oy + 16, 2, 3, 0xfbbf24);
    c.rect(ox + 19, oy + 16, 2, 3, 0xfbbf24);
  }
  // 8: Coconut palm trunk
  {
    const { ox, oy } = tileOrigin(8, cols);
    c.rect(ox, oy, 32, 32, 0x3f8f4e);
    c.rect(ox + 12, oy, 8, 32, 0x78553a);
    for (let y = 2; y < 32; y += 5) {
      c.rect(ox + 12, oy + y, 8, 1, 0x4a3220);
    }
  }
  // 9: Coconut palm fronds canopy
  {
    const { ox, oy } = tileOrigin(9, cols);
    c.rect(ox, oy, 32, 32, 0x3f8f4e);
    c.rect(ox + 4, oy + 10, 24, 10, 0x15803d);
    c.rect(ox + 10, oy + 4, 12, 24, 0x16a34a);
    c.rect(ox + 2, oy + 14, 28, 5, 0x22c55e);
    c.rect(ox + 13, oy + 13, 6, 6, 0x65a30d); // coconuts
  }
  // 10: Gulmohar blossom tree canopy
  {
    const { ox, oy } = tileOrigin(10, cols);
    c.rect(ox, oy, 32, 32, 0x3f8f4e);
    c.rect(ox + 4, oy + 4, 24, 22, 0x166534);
    c.rect(ox + 6, oy + 6, 20, 16, 0x15803d);
    c.rect(ox + 8, oy + 7, 5, 4, 0xef4444);
    c.rect(ox + 18, oy + 10, 6, 5, 0xf97316);
    c.rect(ox + 11, oy + 15, 5, 4, 0xef4444);
  }
  // 11: Wooden campus bench
  {
    const { ox, oy } = tileOrigin(11, cols);
    c.rect(ox, oy, 32, 32, 0x3f8f4e);
    c.outlineRect(ox + 2, oy + 9, 28, 14, 0x92400e, 0x451a03);
    c.rect(ox + 4, oy + 14, 24, 2, 0x78350f);
  }
  // 12: Noticeboard
  {
    const { ox, oy } = tileOrigin(12, cols);
    c.rect(ox, oy, 32, 32, 0x3f8f4e);
    c.rect(ox + 7, oy + 22, 3, 9, 0x451a03);
    c.rect(ox + 22, oy + 22, 3, 9, 0x451a03);
    c.outlineRect(ox + 3, oy + 4, 26, 18, 0xb45309, 0x451a03);
    c.rect(ox + 6, oy + 7, 7, 7, 0xfef08a);
    c.rect(ox + 16, oy + 7, 9, 6, 0xf8fafc);
    c.rect(ox + 10, oy + 14, 8, 5, 0xfca5a5);
  }
  // 13: Hostel Gate / Bus Stop sign
  {
    const { ox, oy } = tileOrigin(13, cols);
    c.rect(ox, oy, 32, 32, 0xb86f52);
    c.rect(ox + 14, oy + 12, 4, 18, 0x334155);
    c.outlineRect(ox + 6, oy + 4, 20, 10, 0xf59e0b, 0x1e293b);
    c.rect(ox + 9, oy + 7, 14, 4, 0x0f172a);
  }
  // 14: Rain puddle on walkway
  {
    const { ox, oy } = tileOrigin(14, cols);
    c.rect(ox, oy, 32, 32, 0xb86f52);
    c.outlineRect(ox + 6, oy + 9, 20, 14, 0x38bdf8, 0x0284c7);
    c.rect(ox + 10, oy + 13, 8, 3, 0xbae6fd);
  }

  c.save('tilesets/campus_tiles.png');
}

// --- Character 32x32 sprite sheet (4 dirs x 4 frames = 128x128) ---
function generateCharacterSheet(relPath, palette) {
  const c = createCanvas(128, 128);
  const dirs = ['down', 'left', 'right', 'up'];

  for (let row = 0; row < 4; row++) {
    const dir = dirs[row];
    for (let col = 0; col < 4; col++) {
      const ox = col * 32;
      const oy = row * 32;
      const bob = col === 2 ? -1 : 0;
      const leftLeg = col === 1 ? -2 : col === 3 ? 2 : 0;
      const rightLeg = col === 1 ? 2 : col === 3 ? -2 : 0;

      // Ground shadow
      c.rect(ox + 10, oy + 27, 12, 3, 0x090d16, 130);

      // Legs
      c.rect(ox + 11, oy + 22 + Math.max(0, leftLeg), 4, 6, palette.pants);
      c.rect(ox + 17, oy + 22 + Math.max(0, rightLeg), 4, 6, palette.pants);
      // Shoes
      c.rect(ox + 10, oy + 26 + Math.max(0, leftLeg), 5, 2, 0x1e293b);
      c.rect(ox + 17, oy + 26 + Math.max(0, rightLeg), 5, 2, 0x1e293b);

      // Torso / shirt
      c.outlineRect(ox + 9, oy + 14 + bob, 14, 9, palette.shirt, 0x111827);
      // Backpack or accent
      if (palette.accent) {
        c.rect(ox + 12, oy + 15 + bob, 8, 3, palette.accent);
      }

      // Arms
      const armSwing = col === 1 ? 1 : col === 3 ? -1 : 0;
      c.rect(ox + 7, oy + 15 + bob + armSwing, 2, 6, palette.skin);
      c.rect(ox + 23, oy + 15 + bob - armSwing, 2, 6, palette.skin);

      // Head
      c.outlineRect(ox + 9, oy + 4 + bob, 14, 11, palette.skin, 0x111827);
      // Hair
      c.rect(ox + 9, oy + 3 + bob, 14, 4, palette.hair);
      if (dir === 'up') {
        c.rect(ox + 9, oy + 5 + bob, 14, 8, palette.hair);
      } else if (dir === 'down') {
        c.rect(ox + 12, oy + 9 + bob, 2, 2, 0x0f172a);
        c.rect(ox + 18, oy + 9 + bob, 2, 2, 0x0f172a);
        if (palette.glasses) {
          c.rect(ox + 11, oy + 9 + bob, 4, 2, 0x38bdf8, 180);
          c.rect(ox + 17, oy + 9 + bob, 4, 2, 0x38bdf8, 180);
        }
      } else if (dir === 'left') {
        c.rect(ox + 11, oy + 9 + bob, 2, 2, 0x0f172a);
        c.rect(ox + 18, oy + 5 + bob, 5, 6, palette.hair);
      } else if (dir === 'right') {
        c.rect(ox + 19, oy + 9 + bob, 2, 2, 0x0f172a);
        c.rect(ox + 9, oy + 5 + bob, 5, 6, palette.hair);
      }
    }
  }
  c.save(relPath);
}

// --- 64x64 Dialogue Portrait ---
function generatePortrait(relPath, palette) {
  const c = createCanvas(64, 64);
  c.outlineRect(0, 0, 64, 64, 0x1e293b, 0x475569);
  c.rect(4, 4, 56, 56, palette.bg);
  // Shoulders
  c.outlineRect(12, 42, 40, 18, palette.shirt, 0x0f172a);
  if (palette.accent) {
    c.rect(24, 44, 16, 8, palette.accent);
  }
  // Neck & Head
  c.rect(26, 36, 12, 8, palette.skin);
  c.outlineRect(18, 12, 28, 26, palette.skin, 0x0f172a);
  // Hair
  c.rect(18, 10, 28, 9, palette.hair);
  c.rect(16, 14, 4, 12, palette.hair);
  c.rect(44, 14, 4, 12, palette.hair);
  // Eyes & smile
  c.rect(24, 23, 4, 4, 0x0f172a);
  c.rect(36, 23, 4, 4, 0x0f172a);
  c.rect(25, 24, 1, 1, 0xffffff);
  c.rect(37, 24, 1, 1, 0xffffff);
  if (palette.glasses) {
    c.outlineRect(22, 21, 8, 7, 0x38bdf8, 0x94a3b8);
    c.outlineRect(34, 21, 8, 7, 0x38bdf8, 0x94a3b8);
    c.rect(30, 24, 4, 1, 0x94a3b8);
  }
  c.rect(28, 32, 8, 2, 0x7c2d12);
  c.save(relPath);
}

function generateParticlesAndUI() {
  // Raindrop 4x12
  const rain = createCanvas(4, 12);
  rain.rect(2, 0, 2, 4, 0xbae6fd, 170);
  rain.rect(1, 4, 2, 4, 0x7dd3fc, 200);
  rain.rect(0, 8, 2, 4, 0x38bdf8, 220);
  rain.save('ui/rain_drop.png');

  // Sparkle 8x8
  const sp = createCanvas(8, 8);
  sp.rect(3, 0, 2, 8, 0xfef08a, 220);
  sp.rect(0, 3, 8, 2, 0xfef08a, 220);
  sp.rect(3, 3, 2, 2, 0xffffff, 255);
  sp.save('ui/sparkle.png');
}

// --- Pure PCM WAV Synthesizer ---
function writeWav(relPath, samples, sampleRate = 22050) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM
  buf.writeUInt16LE(1, 20); // linear PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  const full = path.join(ROOT, relPath);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, buf);
}

function synthTone(freqFn, durationSec, envFn, sampleRate = 22050) {
  const len = Math.floor(durationSec * sampleRate);
  const out = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sampleRate;
    const freq = freqFn(t, durationSec);
    phase += (2 * Math.PI * freq) / sampleRate;
    out[i] = Math.sin(phase) * envFn(t, durationSec);
  }
  return out;
}

function generateAudio() {
  const sr = 22050;
  // Footstep
  writeWav(
    'audio/footstep.wav',
    synthTone(
      (t) => 160 - t * 900,
      0.06,
      (t, d) => 0.25 * (1 - t / d),
      sr
    ),
    sr
  );
  // Interact blip
  writeWav(
    'audio/interact.wav',
    synthTone(
      (t) => (t < 0.04 ? 520 : 780),
      0.09,
      (t, d) => 0.25 * (1 - t / d),
      sr
    ),
    sr
  );
  // Phone notification chime
  writeWav(
    'audio/notify.wav',
    synthTone(
      (t) => (t < 0.08 ? 880 : 1174),
      0.22,
      (t, d) => 0.28 * Math.exp((-4 * t) / d),
      sr
    ),
    sr
  );
  // College bell
  writeWav(
    'audio/bell.wav',
    (() => {
      const len = Math.floor(0.9 * sr);
      const out = new Float32Array(len);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = 0.32 * Math.exp(-3.2 * t);
        out[i] =
          env *
          (0.6 * Math.sin(2 * Math.PI * 660 * t) +
            0.3 * Math.sin(2 * Math.PI * 1320 * t) +
            0.1 * Math.sin(2 * Math.PI * 1980 * t));
      }
      return out;
    })(),
    sr
  );
  // Deadline warning
  writeWav(
    'audio/warning.wav',
    synthTone(
      (t) => (Math.floor(t * 6) % 2 === 0 ? 440 : 330),
      0.35,
      (t, d) => 0.26 * (1 - t / d),
      sr
    ),
    sr
  );
  // Task complete fanfare
  writeWav(
    'audio/complete.wav',
    (() => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const len = Math.floor(0.48 * sr);
      const out = new Float32Array(len);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const idx = Math.min(3, Math.floor(t / 0.12));
        const localT = t - idx * 0.12;
        out[i] = 0.28 * Math.exp(-8 * localT) * Math.sin(2 * Math.PI * notes[idx] * t);
      }
      return out;
    })(),
    sr
  );
  // Scene transition whoosh
  writeWav(
    'audio/transition.wav',
    synthTone(
      (t, d) => 220 + (t / d) * 260,
      0.16,
      (t, d) => 0.18 * Math.sin((Math.PI * t) / d),
      sr
    ),
    sr
  );
  // Gentle looping menu & bedroom/campus ambience (4-second seamless loop)
  const makeLoop = (chords, vol) => {
    const dur = 4.0;
    const len = Math.floor(dur * sr);
    const out = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const bar = Math.floor(t) % chords.length;
      const chord = chords[bar];
      const localT = t % 1.0;
      const env = Math.sin(Math.PI * localT) * vol;
      let sum = 0;
      for (const f of chord) {
        sum += Math.sin(2 * Math.PI * f * t);
      }
      out[i] = (sum / chord.length) * env;
    }
    return out;
  };
  writeWav(
    'audio/menu_bgm.wav',
    makeLoop(
      [
        [261.63, 329.63, 392.0],
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63],
        [196.0, 246.94, 293.66],
      ],
      0.14
    ),
    sr
  );
  writeWav(
    'audio/bedroom_ambience.wav',
    makeLoop(
      [
        [196.0, 246.94, 293.66],
        [174.61, 220.0, 261.63],
        [196.0, 246.94, 293.66],
        [164.81, 196.0, 246.94],
      ],
      0.09
    ),
    sr
  );
  writeWav(
    'audio/campus_ambience.wav',
    makeLoop(
      [
        [293.66, 369.99, 440.0],
        [246.94, 293.66, 369.99],
        [220.0, 277.18, 329.63],
        [246.94, 329.63, 392.0],
      ],
      0.09
    ),
    sr
  );
  // Rain ambience (soft deterministic pseudo-random filtered noise)
  writeWav(
    'audio/rain_ambience.wav',
    (() => {
      const len = Math.floor(2.0 * sr);
      const out = new Float32Array(len);
      let seed = 1337;
      let prev = 0;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const white = (seed / 0xffffffff) * 2 - 1;
        prev = prev * 0.88 + white * 0.12;
        out[i] = prev * 0.22;
      }
      return out;
    })(),
    sr
  );
}

const CHARACTER_PALETTES = {
  player: {
    shirt: 0x3b82f6,
    accent: 0xf59e0b,
    pants: 0x1e293b,
    skin: 0xd99b6c,
    hair: 0x1c1917,
    bg: 0x1e3a5f,
  },
  arjun: {
    shirt: 0x334155,
    accent: 0x38bdf8,
    pants: 0x0f172a,
    skin: 0xc68652,
    hair: 0x111827,
    glasses: true,
    bg: 0x1e293b,
  },
  maya: {
    shirt: 0x10b981,
    accent: 0xfef08a,
    pants: 0x312e81,
    skin: 0xe0a97b,
    hair: 0x1c1917,
    bg: 0x064e3b,
  },
  nair: {
    shirt: 0xf1f5f9,
    accent: 0x64748b,
    pants: 0x334155,
    skin: 0xc88a55,
    hair: 0x475569,
    glasses: true,
    bg: 0x334155,
  },
  rahul: {
    shirt: 0xf59e0b,
    accent: 0xef4444,
    pants: 0x1e293b,
    skin: 0xd49464,
    hair: 0x292524,
    bg: 0x78350f,
  },
  manager: {
    shirt: 0x0d9488,
    accent: 0xfde047,
    pants: 0x134e4a,
    skin: 0xb97a49,
    hair: 0x1c1917,
    bg: 0x115e59,
  },
};

function main() {
  generateInteriorTileset();
  generateCampusTileset();
  for (const [id, palette] of Object.entries(CHARACTER_PALETTES)) {
    const file = id === 'player' ? 'player' : `npc_${id}`;
    generateCharacterSheet(`characters/${file}.png`, palette);
    generatePortrait(`portraits/portrait_${id}.png`, palette);
  }
  generateParticlesAndUI();
  generateAudio();
  console.log(
    'Generated all Deadline.exe pixel-art tilesets, characters, portraits, UI, and audio assets.'
  );
}

main();
