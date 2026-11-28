# Phase 0 Performance & Binary Size Report

## Test Environment
- **OS**: Windows (x86_64-pc-windows-msvc)
- **Rust**: `rustc 1.100.0 (0ef1bc386 2026-11-09)`, `cargo 1.100.0`
- **Wasm Toolchain**: `wasm32-unknown-unknown`, `wasm-pack 0.15.1` (`--no-opt`), `wasm-bindgen 0.2.130`
- **Frontend**: Vite `6.4.6`, React `19.1.0`, TypeScript `~5.8.3`, Mol* `5.13.1` (exact)

## Production Asset Sizes (`web/dist/assets`)
Every deployed asset is well below the Cloudflare Pages 25 MiB per-asset limit:

| Asset | Uncompressed | Gzip | Notes |
|---|---:|---:|---|
| `bio_wasm_bg-*.wasm` | 587,151 B (573.4 KiB) | 170.46 kB | Single Wasm module for both FASTX & Structure |
| `index-*.js` | 249,514 B (243.7 KiB) | 76.78 kB | Main React shell |
| `fastx.worker-*.js` | 9,941 B | — | Dedicated FASTX worker |
| `structure.worker-*.js` | 8,626 B | — | Dedicated Structure worker |
| `mol-plugin-ui-*.js` | 791,355 B | 215.13 kB | Lazy-loaded Mol* UI chunk |
| `spec-*.js` | 2,869,044 B (2.74 MiB) | 821.56 kB | Lazy-loaded Mol* core chunk |
| `molstar-*.css` | 72,863 B | 16.50 kB | Lazy-loaded Mol* CSS |

## Native Release Benchmarks (`cargo test --release -p bio-core --test bench_smoke`)
- **FASTQ** (50,000 reads × 150 bp = 15.07 MiB, 7.5M bases, 64 KiB chunks): `56.80 ms` (**265.29 MiB/s**)
- **FASTA** (10,000 contigs × 1,000 bp = 9.67 MiB, assembly N50=1000): `28.87 ms` (**334.87 MiB/s**)
- **PDB** (`sample.pdb`, 766 B, 7 atoms): `0.184 ms`
- **mmCIF** (`sample.cif`, 648 B, 5 atoms): `0.075 ms`

## Browser Worker Timings (Chromium via `vite preview`)
- `sample.fastq.gz` (122 B compressed, 2 reads, 48 bases): `24.0 ms` (includes Worker Wasm init + `DecompressionStream('gzip')`)
- `sample.fasta` (246 B, 2 contigs, 170 bases): `1.4 ms`
- `sample.pdb` (766 B, 7 atoms): `29.5 ms` (includes Worker Wasm init)
- `sample.cif` (648 B, 5 atoms): `2.9 ms`

## Memory & Limitations
- FASTQ/FASTA uses bounded accumulators (`EXACT_MAX = 10,000` length array + `1,000`-bp overflow buckets; per-cycle Phred histograms capped at `1,000` cycles by default; warnings capped at `200`). Assembly N50/L50 mode stores contig lengths in a `Vec<u64>` when explicitly enabled.
- Structure parsing (`pdbtbx`) buffers the full structure text in Worker memory; very large structures (>100 MB) will be constrained by browser tab memory.
- Firefox and Safari were not tested in this Phase 0 environment (Chromium-only browser verification).
