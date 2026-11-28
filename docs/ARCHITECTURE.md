# Borbor Architecture (Phase 0)

## Architectural Principles
- **Local-First**: All research files are read and processed in browser memory via Web Workers and WebAssembly. No file contents or derived results are transmitted externally.
- **Zero-Cost Infrastructure**: Static assets only (Cloudflare Pages Free target). No backend, database, auth, or serverless compute.
- **Separation of Concerns**:
  - `crates/bio-core`: Pure Rust scientific computing engine (no browser/JS/Wasm dependencies).
  - `crates/bio-wasm`: Thin `wasm-bindgen` wrapper exposing session-based APIs.
  - `web/`: React 19 + TypeScript + Vite UI, Web Workers (`fastx.worker.ts`, `structure.worker.ts`), and lazy-loaded Mol* viewer.
- **Single-Threaded Wasm in Dedicated Workers**: Avoids `SharedArrayBuffer` / COOP / COEP requirements in Phase 0 while keeping the React main thread responsive.
