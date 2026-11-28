# Dependencies & Feasibility Tracking

## Evaluated & Selected Scientific Crates
- **FASTX**: Pure-Rust incremental state machine in `crates/bio-core/src/fastx/parser.rs` (0 external parser crates). Both `needletail` v0.7.4 and `noodles-fastq` v0.24.0 failed multiline FASTQ tests and require synchronous `Read`/`BufRead`.
- **Structures**: `pdbtbx` v0.12.0 (`default-features = false, features = ["compression"]`, MIT). Compiles to `wasm32-unknown-unknown` without `rayon`/`rstar`.
- **Excluded from Wasm**: `rust-htslib` (native HTSlib C dependency).
- **Deferred**: `bio` (`rust-bio`) for future pairwise alignment.

## Core Rust Dependencies (Locked in `Cargo.lock`)
- `pdbtbx` 0.12.0 (MIT)
- `serde` 1.0.229 (MIT OR Apache-2.0)
- `thiserror` 2.0.21 (MIT OR Apache-2.0)
- `wasm-bindgen` 0.2.130 (MIT OR Apache-2.0)
- `serde-wasm-bindgen` 0.6.5 (MIT)

## Frontend Dependencies (`web/package.json` + `web/package-lock.json`)
- `react` / `react-dom` ^19.1.0 (MIT)
- `lucide-react` ^0.511.0 (ISC)
- `molstar` 5.13.1 (MIT, pinned exact)
