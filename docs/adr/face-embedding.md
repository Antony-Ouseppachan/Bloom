# ADR: On-Device Face Landmarks & Same-Person Embedding

## Status

Accepted (2026-12-02)

## Context

Bloom’s Be Bodywise weekly photo check-up needs:

1. Live 15 fps framing & lighting coaching (face count, yaw/pitch/roll, centering, eye openness, luminance, glare, blur).
2. A lightweight, forgiving **same-person check** that runs 100% on-device with zero network requests, tolerates skincare progress (reduced redness/blemishes, glow, glasses, hair changes), and flags only clearly different people.
3. Permissive open-source licensing for both code and weights (avoiding research-only / non-commercial face-recognition weights).

## Decision

1. **Landmarks**: `@mediapipe/tasks-vision` (Apache-2.0) self-hosted WASM in `/public/models/mediapipe/wasm/`, lazy-loaded via dynamic `import('@mediapipe/tasks-vision')` only after user consent. When `.task` model weights are absent or fail to load, the hook falls back gracefully to deterministic template + pixel-contrast heuristics so users are never blocked.
2. **Same-person descriptor (128-D L2-normalised)**: Computed inside a lazy-loaded Web Worker (`faceWorker.ts`) using:
   - **64-D skin-masked structural luminance grid** (`downweightSkinZones`): cheek and forehead blemish zones are blended 70% toward a 3×3 smoothed surface before pooling, while eyes, brows, nose bridge, and jaw outline remain sharp.
   - **64-D inter-landmark geometric ratios**: pairwise Euclidean distances across 20 stable structural landmarks normalized by inter-ocular distance.
3. **Why not ship a 3rd-party ArcFace/MobileFaceNet `.onnx` weight file**: Most public ArcFace/MobileFaceNet ONNX weights carry non-commercial / academic-only licences (e.g. InsightFace research-only terms) and add 4–15 MB to static hosting. Combining Apache-2.0 MediaPipe landmarks with our MIT-safe 128-D structural/skin-masked descriptor keeps the main bundle growth near 0 KB gzipped and avoids any licence ambiguity.

## Consequences

- Zero external network requests and zero research-only weights.
- Runs in < 5 ms per frame in a Web Worker.
- Best-effort skin-zone down-weighting is documented as a heuristic and paired with a rolling 8-frame reference gallery (`T_low = 0.58`, `T_high = 0.76`) to handle gradual appearance drift.
