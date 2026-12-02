import type { PixelRegion } from './lighting';
import type { LandmarkPoint } from './pose';

export function downweightSkinZones(
  crop: PixelRegion,
  gridSize: number,
  enabled = true
): Float32Array {
  const { data, width, height } = crop;
  const lum = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    lum[i] =
      (0.299 * (data[p] ?? 0) + 0.587 * (data[p + 1] ?? 0) + 0.114 * (data[p + 2] ?? 0)) / 255;
  }

  if (enabled) {
    const smoothed = new Float32Array(lum.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let cnt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = Math.max(0, Math.min(width - 1, x + dx));
            const ny = Math.max(0, Math.min(height - 1, y + dy));
            sum += lum[ny * width + nx] ?? 0;
            cnt++;
          }
        }
        smoothed[y * width + x] = sum / cnt;
      }
    }

    for (let y = 0; y < height; y++) {
      const ny = y / height;
      for (let x = 0; x < width; x++) {
        const nx = x / width;
        const inForehead = ny >= 0.08 && ny <= 0.28 && nx >= 0.25 && nx <= 0.75;
        const inLeftCheek = ny >= 0.45 && ny <= 0.75 && nx >= 0.14 && nx <= 0.38;
        const inRightCheek = ny >= 0.45 && ny <= 0.75 && nx >= 0.62 && nx <= 0.86;
        if (inForehead || inLeftCheek || inRightCheek) {
          const idx = y * width + x;
          lum[idx] = 0.3 * (lum[idx] ?? 0) + 0.7 * (smoothed[idx] ?? 0);
        }
      }
    }
  }

  const out = new Float32Array(gridSize * gridSize);
  const cellW = width / gridSize;
  const cellH = height / gridSize;
  for (let gy = 0; gy < gridSize; gy++) {
    for (let gx = 0; gx < gridSize; gx++) {
      const x0 = Math.floor(gx * cellW);
      const x1 = Math.max(x0 + 1, Math.floor((gx + 1) * cellW));
      const y0 = Math.floor(gy * cellH);
      const y1 = Math.max(y0 + 1, Math.floor((gy + 1) * cellH));
      let s = 0;
      let c = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          s += lum[y * width + x] ?? 0;
          c++;
        }
      }
      out[gy * gridSize + gx] = c > 0 ? s / c : 0;
    }
  }
  return out;
}

export function l2Normalize(vec: readonly number[]): number[] {
  let sq = 0;
  for (const v of vec) sq += v * v;
  const norm = Math.sqrt(sq);
  if (norm < 1e-8) return vec.map(() => 0);
  return vec.map((v) => v / norm);
}

function extractFaceCrop(image: PixelRegion, landmarks: readonly LandmarkPoint[]): PixelRegion {
  if (landmarks.length < 10) return image;
  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;
  for (const p of landmarks) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const padX = (maxX - minX) * 0.08;
  const padY = (maxY - minY) * 0.08;
  const x0 = Math.max(0, Math.floor((minX - padX) * image.width));
  const x1 = Math.min(image.width, Math.ceil((maxX + padX) * image.width));
  const y0 = Math.max(0, Math.floor((minY - padY) * image.height));
  const y1 = Math.min(image.height, Math.ceil((maxY + padY) * image.height));
  const w = x1 - x0;
  const h = y1 - y0;
  if (w < 8 || h < 8) return image;

  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const srcIdx = ((y0 + y) * image.width + (x0 + x)) * 4;
      const dstIdx = (y * w + x) * 4;
      out[dstIdx] = image.data[srcIdx] ?? 0;
      out[dstIdx + 1] = image.data[srcIdx + 1] ?? 0;
      out[dstIdx + 2] = image.data[srcIdx + 2] ?? 0;
      out[dstIdx + 3] = 255;
    }
  }
  return { data: out, width: w, height: h };
}

function zeroMeanNormalize(vals: readonly number[]): number[] {
  if (vals.length === 0) return [];
  let mean = 0;
  for (const v of vals) mean += v;
  mean /= vals.length;
  return l2Normalize(vals.map((v) => v - mean));
}

export function computeFaceEmbedding(
  image: PixelRegion,
  landmarks: readonly LandmarkPoint[],
  opts: { downweightSkin?: boolean } = {}
): number[] {
  const useMask = opts.downweightSkin ?? true;
  const faceCrop = extractFaceCrop(image, landmarks);
  const gridSize = 10;
  const grid = downweightSkinZones(faceCrop, gridSize, useMask);

  const appRaw: number[] = [];
  for (let i = 0; i < grid.length; i++) {
    appRaw.push(grid[i] ?? 0);
  }
  const appNorm = zeroMeanNormalize(appRaw);

  // Horizontal & vertical gradient magnitudes on the downweighted face grid
  const edgeRaw: number[] = [];
  for (let gy = 0; gy < gridSize; gy++) {
    for (let gx = 0; gx < gridSize; gx++) {
      const left = grid[gy * gridSize + Math.max(0, gx - 1)] ?? 0;
      const right = grid[gy * gridSize + Math.min(gridSize - 1, gx + 1)] ?? 0;
      const up = grid[Math.max(0, gy - 1) * gridSize + gx] ?? 0;
      const down = grid[Math.min(gridSize - 1, gy + 1) * gridSize + gx] ?? 0;
      edgeRaw.push(Math.hypot(right - left, down - up));
    }
  }
  const edgeNorm = zeroMeanNormalize(edgeRaw);

  // Centered structural geometry (zero-mean so shared human proportions don't inflate similarity)
  const sampleIndices = [
    1, 10, 33, 61, 70, 105, 133, 152, 159, 172, 199, 234, 263, 291, 300, 334, 362, 386, 397, 454
  ];
  const leftEye = landmarks[33] ?? { x: 0.35, y: 0.4 };
  const rightEye = landmarks[263] ?? { x: 0.65, y: 0.4 };
  const nose = landmarks[1] ?? { x: 0.5, y: 0.55 };
  const iod = Math.max(0.02, Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y));

  const geomRaw: number[] = [];
  for (let i = 0; i < 32; i++) {
    const idxA = sampleIndices[i % sampleIndices.length]!;
    const idxB = sampleIndices[(i * 7 + 3) % sampleIndices.length]!;
    const pA = landmarks[idxA] ?? nose;
    const pB = landmarks[idxB] ?? nose;
    geomRaw.push(Math.hypot(pA.x - pB.x, pA.y - pB.y) / iod);
  }
  const geomNorm = zeroMeanNormalize(geomRaw);

  const combined: number[] = [
    ...appNorm.map((v) => v * 0.55),
    ...edgeNorm.map((v) => v * 0.35),
    ...geomNorm.map((v) => v * 0.1)
  ];

  return l2Normalize(combined);
}
