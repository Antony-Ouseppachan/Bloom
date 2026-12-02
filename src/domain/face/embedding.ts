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

export function computeFaceEmbedding(
  image: PixelRegion,
  landmarks: readonly LandmarkPoint[],
  opts: { downweightSkin?: boolean } = {}
): number[] {
  const useMask = opts.downweightSkin ?? true;
  const grid = downweightSkinZones(image, 8, useMask);

  let mean = 0;
  for (let i = 0; i < grid.length; i++) mean += grid[i] ?? 0;
  mean /= grid.length;

  const vec: number[] = [];
  for (let i = 0; i < 64; i++) {
    vec.push((grid[i] ?? 0) - mean);
  }

  const sampleIndices = [
    1, 10, 33, 61, 70, 105, 133, 152, 159, 172, 199, 234, 263, 291, 300, 334, 362, 386, 397, 454
  ];
  const leftEye = landmarks[33] ?? { x: 0.35, y: 0.4 };
  const rightEye = landmarks[263] ?? { x: 0.65, y: 0.4 };
  const nose = landmarks[1] ?? { x: 0.5, y: 0.55 };
  const iod = Math.max(0.02, Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y));

  for (let i = 0; i < 64; i++) {
    const idxA = sampleIndices[i % sampleIndices.length]!;
    const idxB = sampleIndices[(i * 7 + 3) % sampleIndices.length]!;
    const pA = landmarks[idxA] ?? nose;
    const pB = landmarks[idxB] ?? nose;
    const d = Math.hypot(pA.x - pB.x, pA.y - pB.y) / iod;
    vec.push(d);
  }

  return l2Normalize(vec);
}
