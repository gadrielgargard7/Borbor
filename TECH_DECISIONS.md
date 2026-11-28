# Technical Audit and Decisions

## Executive finding

The proposed direction is sound: Rust for reproducible scientific computation, WebAssembly for local browser execution, React/TypeScript for the interface, Mol* for molecular viewing, and static hosting to avoid recurring infrastructure cost.

The original stack nevertheless mixes browser-ready components with native-only assumptions, overstates some scientific metrics, and brings multithreading into the first release before it is needed. The strongest improvement is to narrow Phase 1 and prove the critical Rust-to-Wasm paths before building the full interface.

## 1. Audit of the original proposal

| Original choice or claim | Finding | Recommended decision |
|---|---|---|
| `needletail` or `noodles` | Both can handle FASTA/FASTQ, but they solve overlapping parser needs. `noodles` is positioned around specification-compliant format libraries and also covers VCF/BAM/CRAM/GFF. Needletail is a focused, minimal-copying FASTX parser. Neither should be assumed to provide the exact chunk-fed Wasm session needed without a compile and API spike. | Do not add both by default. Test the Wasm target and streaming behavior. Use `noodles` for future VCF and broader format support; choose one proven FASTX parsing path. |
| `rust-bio` | Strong algorithm library with pairwise alignment, pattern matching, PSSMs, ORF search, and FASTA/FASTQ/BED readers. | Keep it for algorithms and later pairwise alignment. It does not replace the full `noodles` format family for VCF/BAM/CRAM. |
| `rust-htslib` in browser Wasm | Poor fit for `wasm32-unknown-unknown`: it wraps HTSlib and carries native C/C++ and platform assumptions. | Exclude from the Wasm dependency graph. Reconsider only in a future native CLI crate if needed. |
| `pdbtbx` | Useful pure-Rust PDB/mmCIF candidate with atom/structure access, but its docs say it currently parses the main part of the formats and remains in active development. Its metadata completeness must be checked. | Run a parser feasibility spike with representative PDB/mmCIF fixtures and in-memory parsing. Hide it behind a `StructureParser` adapter. Do not claim metadata the parser cannot expose. |
| Mol* | Appropriate for interactive molecular rendering. Current npm listing identifies version 5.13.1 and MIT license at the time of audit. | Keep it, lazy-load it, pin the version, and verify local Blob/raw-data loading with the selected version. No remote PDB fetch in Phase 1. |
| `wasm-bindgen` / `wasm-pack` | Sensible Rust-to-JS bridge and build path. | Keep. Build the Wasm module inside a dedicated Worker. Use generated typed bindings rather than base64 or ad-hoc JSON blobs. |
| `rayon` + `wasm-bindgen-rayon` in Phase 1 | Adds shared-memory, atomics, cross-origin isolation, and toolchain constraints. Current `wasm-bindgen-rayon` documentation says Rust Wasm thread support is not yet first-class and documents nightly-related setup caveats. | Defer. A dedicated Worker is enough to prevent UI blocking. Revisit only after profiling. |
| COOP/COEP `_headers` | Correct for SharedArrayBuffer-based Wasm threads, not a prerequisite for ordinary single-threaded Wasm. COEP can also block incompatible cross-origin resources. | Do not add these headers at launch. Add only with a tested multi-thread build and a self-hosted/CORS-audited asset set. |
| Vite + React + TypeScript | Good fit. Vite already supports precompiled Wasm module imports; a plugin is not automatically necessary. | Keep. Use Vite module Workers and lazy-loaded Mol*. |
| `vite-plugin-wasm` | Could be useful in some integration paths, but not universally required. | Add only if the generated wasm-bindgen Worker integration demonstrates a concrete need. |
| DuckDB-Wasm + Arrow | Potentially useful for large table querying, but unnecessary for initial summary metrics and adds significant download/memory complexity. | Defer until VCF/omics table workloads justify it. Start with typed Rust result objects and virtualized tables if necessary. |
| Cloudflare Pages Free | Suitable for static hosting. Published limits currently include 500 builds/month, 20,000 files/site, and 25 MiB maximum per deployed asset. Static asset requests are free and unlimited. | Keep. Do not add Pages Functions, Workers, R2, KV, or a database for Phase 1. Watch Wasm asset size. |
| “Wasm binaries are often under 1–2 MB” | Not a reliable project guarantee. Size depends on dependencies, features, optimization, debug symbols, and bundled code. | Measure real output. Treat 25 MiB as a hard Pages asset ceiling, and set a tighter internal budget only after the first build. |
| “Near-native speed” | Too broad to promise. Performance depends on workload, memory copies, parser, browser, hardware, and compilation settings. | Benchmark representative data and publish test conditions. |
| “Faster than FastQC” | Not established by the proposal. FastQC is a mature comparator with different metrics and implementation choices. | Do not claim superiority. Compare selected metrics against FastQC fixtures if performance and parity claims are later desired. |
| Adapter contamination check | Requires a defined adapter reference set, matching method, thresholds, and false-positive explanation. | Defer or implement as an explicitly configured adapter-screening module with versioned adapters and transparent thresholds. |
| FASTQ read N50 | Not the same interpretation as assembly contig N50. | Do not show as a standard FASTQ QC metric. Use read-length distribution and quantiles. If ever offered, label read-length N50 as descriptive only. |
| PDB/mmCIF “missing residues” | Residue-number gaps alone do not prove missing residues. Explicit unobserved-residue metadata is needed for a defensible claim. | Show explicit metadata when parsed; otherwise say “numbering gaps” or “not assessed”. |
| B-factor as pLDDT | B-factor convention varies by model/source. | Default to B-factor. Make pLDDT interpretation an explicit opt-in, with a visible convention warning. |
| Secondary structure breakdown | PDB/mmCIF may carry annotations, but assigning secondary structure from coordinates is a separate algorithmic task. | Phase 1 displays explicit annotations only. Defer DSSP-like assignment. |
| Clash score / Ramachandran health | Formal validation requires defined atom typing, hydrogen handling, bonding, alternate conformers, geometric reference distributions, and validated methods. | Exclude formal scores from Phase 1. Add later only with documented, validated methods and comparison against trusted tools. |
| Alignment and primer checks in the top-level pitch | These are not included in the suggested Phase 1 MVP list. Primer specificity also needs a local reference/genome or external reference source and thermodynamic assumptions. | Make them later modules, not hidden MVP obligations. |

## 2. Recommended Phase 1 stack

| Layer | Recommendation | Reason |
|---|---|---|
| Core language | Stable Rust | Shared native/Wasm scientific logic and testability. |
| Rust workspace | `bio-core`, `bio-formats`, `bio-wasm` | Separates algorithms, format adapters, and JS binding. |
| Bioinformatics algorithms | `bio` (rust-bio) | Pairwise alignment and reusable algorithms later; selected utilities now. |
| Format libraries | A small, tested subset of `noodles`; evaluate Needletail for FASTX | Avoid unnecessary dependency weight and verify Wasm compatibility. |
| Structure parser | `pdbtbx` behind an adapter, subject to an in-memory and Wasm spike | Candidate with known metadata coverage questions. |
| Wasm bridge | `wasm-bindgen`, `wasm-pack`, serde bridge | Familiar TypeScript integration and explicit result models. |
| Browser UI | React + TypeScript + Vite | Component ecosystem and fast static build. |
| Background compute | Dedicated module Web Worker | Keeps parsing away from the UI thread without shared Wasm memory. |
| Gzip | Web Compression Streams API in Worker | Streaming browser-native decompression; no extra dependency initially. |
| Structure rendering | Mol* | Mature molecular visualization with local data path to validate. |
| Charts | Small focused library or SVG | Avoid unnecessary download and memory overhead. |
| Hosting | Cloudflare Pages Free | Static asset hosting, custom subdomain, no backend. |
| CI | GitHub Actions or local CI | Build/test only; no production runtime dependency. |

## 3. Critical engineering spikes before full implementation

### Spike A: Wasm format/parser compatibility

- Build a tiny `bio-wasm` crate for `wasm32-unknown-unknown`.
- Test candidate FASTA/FASTQ parser dependencies under the browser target.
- Verify multiline records and chunk-fed behavior. If the chosen crate only accepts a complete `Read`/`BufRead`, do not pretend it is streaming; decide whether to adapt it with bounded complete-record batches or write a well-tested incremental parser layer.
- Verify that no code path requires `std::fs`, OS threads, subprocesses, or native linking.
- Record actual Wasm size and dependency tree.

### Spike B: PDB/mmCIF parsing

- Confirm `pdbtbx` accepts in-memory input in the chosen version and compiles to Wasm.
- Test the exact fields required for the initial inventory: model, chain, residue, atom, element, occupancy, B-factor, alternate conformer, and explicit annotations/metadata.
- Compare a fixture set with a trusted viewer or structural-biology tool.
- If a key metadata field is absent, do not build a UI metric for it. If core atom parsing fails on Wasm, inspect the alternative of using Mol* for rendering only and postpone Rust-derived structural metrics rather than forcing an unreliable parser.

### Spike C: Mol* local-file route

- Pin an exact Mol* version.
- Load a local PDB and mmCIF Blob/ArrayBuffer through Mol*'s supported local-data path.
- Disable remote sources and inspect the network panel.
- Verify plugin disposal, replacement, and repeated file loads.
- Measure bundle size; lazy-load viewer code.

### Spike D: Cloudflare Pages artifact limits

- Generate a production build.
- List every file and its uncompressed size.
- Fail CI if any asset is over 25 MiB.
- Confirm `_headers` is not needed for the single-threaded design.

## 4. What not to build yet

- No database or login.
- No Cloudflare Worker or Pages Function.
- No R2 bucket.
- No telemetry or analytics.
- No remote structure fetch.
- No DuckDB-Wasm or Arrow.
- No Rayon or SharedArrayBuffer.
- No `rust-htslib` in Wasm.
- No formal protein-validation score.
- No “one click alignment and primer designer” until those methods and their data requirements are specified.

## 5. Research references

- Rust-bio documentation: <https://docs.rs/bio/latest/bio/>.
- Noodles documentation: <https://docs.rs/noodles/latest/noodles/>.
- Needletail documentation: <https://docs.rs/needletail/latest/needletail/>.
- pdbtbx documentation: <https://docs.rs/pdbtbx/latest/pdbtbx/>.
- Mol* npm package: <https://www.npmjs.com/package/molstar>.
- Mol* custom plugin documentation: <https://molstar.org/docs/v5/plugin/custom-library/>.
- wasm-bindgen-rayon documentation: <https://docs.rs/wasm-bindgen-rayon/latest/wasm_bindgen_rayon/>.
- Rust `wasm32-unknown-unknown` target: <https://doc.rust-lang.org/rustc/platform-support/wasm32-unknown-unknown.html>.
- Cloudflare Pages limits: <https://developers.cloudflare.com/pages/platform/limits/>.
- Cloudflare Pages headers: <https://developers.cloudflare.com/pages/configuration/headers/>.
- Cloudflare Pages Functions pricing/static assets: <https://developers.cloudflare.com/pages/functions/pricing/>.
- MDN DecompressionStream: <https://developer.mozilla.org/en-US/docs/Web/API/DecompressionStream/DecompressionStream>.
- MDN SharedArrayBuffer: <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer>.
- wwPDB processing procedures, including explicit missing-residue records: <https://www.wwpdb.org/documentation/procedure>.

### Version snapshot observed during this audit

| Package | Version observed | How to use this information |
|---|---:|---|
| `bio` (rust-bio) | 4.2.2 | Candidate version; lock after native and Wasm checks. |
| `noodles` | 0.120.0 | Candidate version; select only required subcrates. |
| `needletail` | 0.7.4 | Candidate version for FASTX parser spike. |
| `pdbtbx` | 0.12.0 | Candidate version; validate coverage and Wasm build. |
| `wasm-bindgen-rayon` | 1.3.0 | Not included in Phase 1. |
| `molstar` | 5.13.1 | Candidate version; pin and test local-file integration. |

The source links above were checked during the audit on 26 November 2026. Recheck before implementation because crate releases, browser support, and hosting limits can change.
