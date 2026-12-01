# ADR 002: On-Device Photo Storage via Canvas + IndexedDB

## Context

Monthly progress photos are sensitive personal health/appearance images. Uploading them to a server introduces privacy risk, backend cost, and compliance overhead for a prototype.

## Decision

Process photos **100% on-device** using HTML5 Canvas (downscaled to max 800px JPEG, plus local brightness/blur/lighting heuristics) and store blobs in browser **IndexedDB** via `idb`, keeping only string keys in Zustand/`localStorage`.

## Consequences

- Zero network requests for user photos (verified in Playwright E2E).
- Instant before/after slider rendering and one-click _“Delete all photos”_ wipe.
- Trade-off: Photos are tied to the local browser/device.
