# ADR 001: React + Vite + HashRouter over Next.js

## Context

Mosaic Journeys is a privacy-first, client-only concept app with zero backend, zero PII, and static-host deployment requirements (Vercel, Netlify, Cloudflare Pages, GitHub Pages).

## Decision

Use **React 19 + Vite + React Router (`createHashRouter`)** instead of Next.js.

## Consequences

- Zero server runtime or SSR complexity.
- Hash routing works on any static host without custom 404 rewrite rules.
- Route-level `React.lazy()` keeps the initial JS bundle under 135 KB gzipped and defers image-processing code until `#/checkup` is visited.
