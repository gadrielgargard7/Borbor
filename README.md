# Borbor

**Borbor** is an open-source, local-first bioinformatics and structural biology workbench running directly in the browser via **Rust**, **WebAssembly**, **React**, and **Mol\***. Created and maintained by **Gadriel Borbor Gargard**.

All file parsing, statistical calculations, alignments, and publication figure exports execute locally inside browser memory and dedicated Web Workers. No sequence data, variant calls, or molecular structures are ever uploaded to external servers.

## Capabilities

- **Sequence QC (`FASTA` / `FASTQ` / `.fastq.gz`):**
  Streaming incremental parsing via `File.stream()` and `DecompressionStream('gzip')`, base composition (`GC%` and amino acid frequencies), length distribution, Phred quality profiling (auto-detected encoding), and assembly contiguity metrics (`N50` / `L50`), with JSON and CSV report export.
- **3D Structure Inspection (`PDB` / `mmCIF`):**
  Model, chain, residue, atom, water, hetero-ligand, alternate-location, B-factor, and occupancy inventories paired with an interactive Mol* 3D viewer and representation/color/background presets.
- **Publication-Grade Figure Export:**
  Journal-sized raster (`300 DPI` / `600 DPI` PNG with `pHYs` metadata and Baseline TIFF 6.0 PackBits) and vector SVG exports for 3D structures and QC summary plots.
- **Variant QC (`VCF 4.2` / `4.3` / `4.4` / `.vcf.gz`):**
  Streaming record classification (`SNV`, `MNV`, `Insertion`, `Deletion`, `Symbolic`, `Complex`), canonical biallelic `Ti/Tv` ratio, `FILTER` and contig breakdowns, `QUAL` statistics, and bounded record previews.
- **Pairwise Sequence Alignment:**
  Gotoh three-matrix affine-gap dynamic programming (`Global` Needleman-Wunsch, `Local` Smith-Waterman, `Semi-global`) across nucleotide match/mismatch scoring and protein `BLOSUM62`, with aligned FASTA and JSON exports.

## Privacy & Architecture

- **Zero server uploads:** Computation runs client-side in compiled Rust (`bio-core` + `bio-wasm`) inside Web Workers (`fastx.worker.ts`, `structure.worker.ts`, `vcf.worker.ts`, `align.worker.ts`).
- **Offline-capable static bundle:** Designed for static edge hosting with all assets verified under 25 MiB.

## Local Development

### Prerequisites

- **Rust** toolchain with `wasm32-unknown-unknown` target, `rustfmt`, and `clippy`
- **wasm-pack** (`>= 0.13`)
- **Node.js** (`>= 20`, tested on Node 22/24) and **npm**

### Commands

```bash
# Build Rust -> WebAssembly package into web/src/wasm/pkg
npm run build:wasm

# Start local frontend dev server
npm --prefix web run dev

# Full production build (Wasm + web bundle + asset limit check)
npm run build:pages
```

### Verification Suite

```bash
# Rust formatting, lints, workspace tests, Wasm target check, and security audit
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
cargo check -p bio-wasm --target wasm32-unknown-unknown
cargo audit

# Frontend typechecking, ESLint, dependency audit, and production build
npm --prefix web run typecheck
npm --prefix web run lint
npm --prefix web audit --audit-level=high
npm --prefix web run build
```

## Contributing

Contributions are welcome via forks and pull requests. All changes undergo automated CI verification (`hygiene`, `rust`, and `web` checks) and require explicit manual review and approval by the repository maintainer (`@gadrielgargard7`) before merging into `main`. Direct pushes to `main` by external contributors are disabled.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full contribution workflow.

## License & Attribution

Copyright 2026 **Gadriel Borbor Gargard**.

Borbor is licensed under the **Apache License, Version 2.0** ([LICENSE](LICENSE)). Any redistribution, modification, derivative work, or publication using this software must retain the copyright notice and attribution in [NOTICE](NOTICE) crediting **Gadriel Borbor Gargard**.

### Citation

```bibtex
@software{gargard2026borbor,
  author  = {Gargard, Gadriel Borbor},
  title   = {Borbor: Local-First Bioinformatics and Structural Biology Workbench},
  year    = {2026},
  url     = {https://github.com/gadrielgargard7/Borbor},
  license = {Apache-2.0}
}
```
