# Borbor

Open-source, local-first bioinformatics and structural biology workbench running in the browser via Rust and WebAssembly.

## Phase 0 Status

Currently implementing Phase 0 feasibility experiments:
- Experiment A: Incremental FASTA/FASTQ (+ `.fastq.gz`) processing in Rust + Wasm.
- Experiment B: PDB/mmCIF structural metadata extraction in Rust + Wasm alongside local Mol* visualization.

## Development Commands

### Rust
```bash
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
cargo check -p bio-wasm --target wasm32-unknown-unknown
wasm-pack build crates/bio-wasm --target web --out-dir ../../web/src/wasm/pkg
```

### Frontend (`web/`)
```bash
cd web
npm ci
npm run typecheck
npm run lint
npm run build
npm run dev
```

## Privacy
All research files are processed locally in browser memory via Web Workers and WebAssembly. No file contents or derived results are transmitted to external servers.
