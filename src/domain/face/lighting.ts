export interface LightingMetrics {
  meanLuminance: number;
  clippingPct: number;
  leftRightImbalance: number;
  laplacianVariance: number;
  highFrequencyEnergy: number;
}

export interface PixelRegion {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export function computeLightingMetrics(
  image: PixelRegion,
  faceBounds?: { x: number; y: number; width: number; height: number }
): LightingMetrics {
  const { data, width, height } = image;
  if (width < 4 || height < 4 || data.length < width * height * 4) {
    return {
      meanLuminance: 0,
      clippingPct: 0,
      leftRightImbalance: 0,
      laplacianVariance: 0,
      highFrequencyEnergy: 0
    };
  }

  const x0 = faceBounds ? Math.max(1, Math.floor(faceBounds.x * width)) : 1;
  const x1 = faceBounds
    ? Math.min(width - 2, Math.ceil((faceBounds.x + faceBounds.width) * width))
    : width - 2;
  const y0 = faceBounds ? Math.max(1, Math.floor(faceBounds.y * height)) : 1;
  const y1 = faceBounds
    ? Math.min(height - 2, Math.ceil((faceBounds.y + faceBounds.height) * height))
    : height - 2;

  if (x1 <= x0 || y1 <= y0) {
    return computeLightingMetrics(image);
  }

  const lumAt = (x: number, y: number): number => {
    const i = (y * width + x) * 4;
    return 0.299 * (data[i] ?? 0) + 0.587 * (data[i + 1] ?? 0) + 0.114 * (data[i + 2] ?? 0);
  };

  const midX = (x0 + x1) / 2;
  let sumLum = 0;
  let clipped = 0;
  let leftSum = 0;
  let leftCount = 0;
  let rightSum = 0;
  let rightCount = 0;
  let lapSum = 0;
  let lapSqSum = 0;
  let highFreqSum = 0;
  let count = 0;

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const c = lumAt(x, y);
      sumLum += c;
      if (c >= 246) clipped++;
      if (x < midX) {
        leftSum += c;
        leftCount++;
      } else {
        rightSum += c;
        rightCount++;
      }

      const lap = 4 * c - lumAt(x - 1, y) - lumAt(x + 1, y) - lumAt(x, y - 1) - lumAt(x, y + 1);
      lapSum += lap;
      lapSqSum += lap * lap;
      highFreqSum += Math.abs(lap);
      count++;
    }
  }

  const n = Math.max(1, count);
  const meanLap = lapSum / n;
  const laplacianVariance = Math.max(0, lapSqSum / n - meanLap * meanLap);

  return {
    meanLuminance: sumLum / n,
    clippingPct: clipped / n,
    leftRightImbalance: Math.abs(
      leftSum / Math.max(1, leftCount) - rightSum / Math.max(1, rightCount)
    ),
    laplacianVariance,
    highFrequencyEnergy: highFreqSum / n
  };
}
