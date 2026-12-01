export interface ProcessedPhoto {
  blob: Blob;
  previewUrl: string;
  warnings: string[];
}

export function processPhotoOnDevice(file: File): Promise<ProcessedPhoto> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxDim = 800;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) {
            h = Math.round((h / w) * maxDim);
            w = maxDim;
          } else {
            w = Math.round((w / h) * maxDim);
            h = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        // Quality heuristics on a downsampled 200x200 grid
        const sw = Math.min(200, w);
        const sh = Math.min(200, h);
        const qCanvas = document.createElement('canvas');
        qCanvas.width = sw;
        qCanvas.height = sh;
        const qCtx = qCanvas.getContext('2d');
        const warnings: string[] = [];

        if (qCtx) {
          qCtx.drawImage(canvas, 0, 0, sw, sh);
          const data = qCtx.getImageData(0, 0, sw, sh).data;
          let totalLum = 0;
          let edgeEnergy = 0;
          let leftLum = 0;
          let rightLum = 0;

          for (let y = 0; y < sh; y++) {
            for (let x = 0; x < sw; x++) {
              const idx = (y * sw + x) * 4;
              const r = data[idx] ?? 0;
              const g = data[idx + 1] ?? 0;
              const b = data[idx + 2] ?? 0;
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              totalLum += lum;
              if (x < sw / 2) leftLum += lum;
              else rightLum += lum;
              if (x > 0) {
                const pIdx = (y * sw + (x - 1)) * 4;
                const prevLum =
                  0.299 * (data[pIdx] ?? 0) +
                  0.587 * (data[pIdx + 1] ?? 0) +
                  0.114 * (data[pIdx + 2] ?? 0);
                edgeEnergy += Math.abs(lum - prevLum);
              }
            }
          }

          const pixels = sw * sh;
          const avgLum = totalLum / pixels;
          const avgEdge = edgeEnergy / pixels;
          const sideDiff = Math.abs(leftLum - rightLum) / (pixels / 2);

          if (avgLum < 55) warnings.push('Photo looks a bit dark — try facing a window.');
          if (avgEdge < 4.5)
            warnings.push('Photo looks slightly blurry — hold steady and tap to focus.');
          if (sideDiff > 55) warnings.push('Lighting looks uneven (one side is much darker).');
        }

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to encode JPEG'));
              return;
            }
            const previewUrl = URL.createObjectURL(blob);
            resolve({ blob, previewUrl, warnings });
          },
          'image/jpeg',
          0.82
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
