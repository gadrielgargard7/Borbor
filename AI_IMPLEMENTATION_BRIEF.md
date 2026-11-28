# AI Implementation Brief

Use this document as the controlling instruction for an AI coding agent building the repository. The `PROJECT_SPEC.md` is the source of truth for product behavior. The `WORKFLOW_MAP.md` is the source of truth for flow and state transitions. If code suggestions conflict with those documents, stop and explain the conflict before changing scope.

## 1. Mission

Build Phase 1 of **BioWorkbench**, an open-source, local-first genomic and protein QC studio in Rust and WebAssembly with a React/TypeScript frontend. It must deploy as a static site to Cloudflare Pages Free and must not require a backend or paid runtime service.

Do not attempt to implement every future feature. A narrow, reliable first release is preferred over a broad app with weak scientific claims.

## 2. Non-negotiable coding rules

1. No backend, API, database, account system, upload endpoint, serverless function, Cloudflare Worker, R2, KV, or remote analysis service.
2. No analytics, telemetry, session replay, external sequence lookup, or remote structure retrieval.
3. User files and derived analysis results must not be sent over the network.
4. Rust owns scientific calculations. TypeScript owns browser coordination and presentation.
5. Long-running parsing is performed in a dedicated Web Worker, never on the React main thread.
6. FASTQ parsing is incremental, chunk-safe, multiline-aware, and cancellable. Do not load a complete large FASTQ or decompressed FASTQ into a single ArrayBuffer.
7. Use Web Workers first. Do not add Rayon, `wasm-bindgen-rayon`, SharedArrayBuffer, or COOP/COEP headers unless a measured later milestone justifies them.
8. No `std::fs`, `std::thread::spawn`, subprocess, or socket assumptions in code compiled to `wasm32-unknown-unknown`.
9. Do not silently infer Phred+64, pLDDT, missing residues, secondary structure, clash scores, or formal validation results.
10. Do not report an unavailable metric as zero. Use explicit status values such as `available`, `not_assessed`, `unsupported`, and `uncertain`.
11. Keep dependency versions pinned and inspect licenses.
12. No em-dash is required in generated UI copy. Use clear, direct scientific writing.
13. Every public-facing metric must have a definition in the Methodology UI and report export.
14. Do not claim “near-native”, “faster than FastQC”, “unlimited file size”, or “clinical-grade” without evidence.

## 3. Start with feasibility gates, not the UI

### Gate 0: repository and toolchain

Create the workspace, pin stable Rust and Node LTS-compatible tooling, and make a minimal frontend build. Add CI from the beginning.

Deliverables:
- Cargo workspace builds natively.
- Vite React/TypeScript shell builds.
- Wasm target installed and a minimal `bio-wasm` crate compiles.
- CI catches formatting, tests, type errors, and build errors.

### Gate 1: FASTX parser spike

Before writing the full UI, prove the parser can satisfy all of these:

- Compile to `wasm32-unknown-unknown`.
- Accept input in chunks.
- Preserve state between calls.
- Parse multiline FASTA and FASTQ.
- Parse quality lines by their length, not by looking for an `@` character.
- Detect sequence/quality length mismatches and truncated records.
- Work without filesystem access or native threads.
- Keep bounded memory for a large FASTQ stream.

Evaluate candidate parser crates such as `noodles`, `needletail`, and rust-bio readers. Do not add all of them. If a crate requires a complete synchronous reader, either adapt it with a rigorously tested bounded record-batching layer or implement a small incremental framing layer with exhaustive tests. Document the trade-off and benchmark. Do not call a whole-file implementation “streaming”.

Deliverables:
- A working Rust session API with `new`, `push_chunk`, and `finish` semantics.
- Chunk-boundary test that splits a small fixture at every possible byte offset.
- A browser Worker demo that streams a FASTQ file into Wasm and returns progress.
- Measured Wasm size.

### Gate 2: structure parser and Mol* spike

Prove both independent paths:

1. Mol* can render a local PDB and mmCIF file from local bytes with network requests disabled.
2. The Rust structure parser can parse in-memory content on the browser target and expose only the inventory fields required by Phase 1.

Evaluate `pdbtbx` version compatibility, in-memory APIs, metadata coverage, and Wasm compilation. Do not build missing-residue or secondary-structure features on top of absent metadata. If the parser cannot provide a field reliably, mark it unavailable or defer it.

Deliverables:
- PDB fixture opens in Mol*.
- mmCIF fixture opens in Mol*.
- Replacing/clearing a structure disposes the plugin cleanly.
- Rust report includes only validated counts/fields.
- A short compatibility note is committed to `docs/`.

### Gate 3: deployment artifact proof

Build the production site and confirm Cloudflare Pages limits. Each deployed asset must be below 25 MiB. No COOP/COEP headers are needed for the initial single-thread design. Confirm custom-subdomain deployment with no environment secrets.

## 4. Implementation work packages

### WP-01: workspace foundation

- Root `Cargo.toml` with members `bio-core`, `bio-formats`, and `bio-wasm`.
- Add version, edition, lint settings, and shared dependencies.
- Add stable toolchain file and `.gitignore`.
- Add license files and dependency license audit.
- Establish CI.

Acceptance:
- `cargo fmt --all --check` passes.
- `cargo test --workspace` passes.
- Wasm target check passes for `bio-wasm`.

### WP-02: domain model and errors

- Define format enum, analysis configuration, job status, parser diagnostic, warning, error, and versioned report DTOs.
- Keep Rust types independent of browser APIs.
- Ensure JSON serialization has no `NaN`, infinity, or implicit zero for unavailable fields.
- Add stable error codes.

Acceptance:
- Unit tests cover serialization and missing/unavailable metric states.
- DTO schema and field units are documented.

### WP-03: incremental FASTA/FASTQ engine

- Implement chunk-fed FASTA parser.
- Implement chunk-fed FASTQ parser with multiline quality handling.
- Support Phred+33 only.
- Add cancellation checks and progress counters.
- Add online accumulators for base composition, length histogram/quantiles, and per-cycle quality.
- Add assembly N50/L50 only in assembly mode.
- Bound per-cycle storage and report any binning.

Acceptance:
- Every-byte-boundary tests pass for small fixtures.
- Large synthetic stream test demonstrates memory does not grow with total FASTQ bytes beyond documented bounded structures.
- Hand-calculated metrics match expected reports.
- Invalid/truncated records produce diagnostics, not panics.

### WP-04: WebAssembly bridge

- Expose Rust session creation, chunk input, progress, finish, reset, and cancel behavior.
- Use typed bindings and serde conversion.
- Keep the API small and stable.
- Add panic handling for unexpected failures without leaking input data into logs.

Acceptance:
- `wasm-pack build` succeeds.
- Browser smoke test processes one FASTQ and one FASTA fixture.
- Worker returns a versioned DTO.

### WP-05: frontend shell and job coordinator

- Build React/TypeScript layout and accessible file intake.
- Implement content sniffing and extension mismatch handling.
- Implement typed Worker request/response protocol with job IDs.
- Implement progress, cancel, errors, and stale-message protection.
- Run one heavy file analysis at a time by default.

Acceptance:
- Drag/drop and browse both work.
- Cancel stops processing and releases resources.
- UI remains usable during a large synthetic FASTQ run.

### WP-06: gzip stream path

- Feature-detect `DecompressionStream` in the Worker.
- Stream gzip data into the Rust session.
- Track compressed and uncompressed bytes separately where possible.
- Guard against decompression bombs with a configurable byte ceiling and cancellation.
- Report unsupported browser behavior clearly.

Acceptance:
- `.fastq.gz` produces the same metrics as its uncompressed counterpart.
- Truncated/corrupt gzip input produces a clear error.
- No whole decompressed Blob/ArrayBuffer is created.

### WP-07: sequence QC interface

- Summary metrics.
- Read-length histogram.
- Base composition and GC summary.
- Per-cycle quality plot.
- Q20/Q30 percentages.
- Parser warnings.
- Methodology drawer or panel.
- JSON and CSV export.

Acceptance:
- Axes, units, denominators, and quality encoding are visible.
- Export matches visible metrics.
- File content is not persisted or uploaded.

### WP-08: structure parser and Mol* integration

- Complete Gate 2 first.
- Lazy-load Mol*.
- Load PDB/mmCIF locally.
- Add a conservative Rust structure inventory.
- Add B-factor display and optional pLDDT convention toggle.
- Show explicit annotation availability.
- Dispose Mol* resources and clear references.

Acceptance:
- Viewer works with network disconnected after app code has loaded.
- No external structure request occurs.
- Structure counts match fixtures/reference data.
- Unavailable metadata is labelled as not assessed.

### WP-09: report and methodology pages

- Finalize JSON schema.
- CSV export for sequence tables/histograms and structure inventory.
- Include software/engine versions, UTC timestamp, format, file metadata, settings, warnings, and method definitions.
- Add Supported Formats and Methods pages.

Acceptance:
- Reports are reproducible enough to identify the software and options used.
- No raw sequence or coordinates are exported by default.

### WP-10: release hardening

- Browser tests on Chromium, Firefox, Safari.
- Accessibility checks.
- Security and privacy network inspection.
- Bundle and per-asset size checks.
- Cloudflare Pages preview deployment.
- Document known limitations and supported file sizes based on actual tests.

Acceptance:
- Phase 1 Definition of Done in `PROJECT_SPEC.md` is met.

## 5. Suggested first implementation order

Do not parallelize all work. The dependency chain matters:

```text
WP-01 workspace
  -> WP-02 domain model
  -> WP-03 parser and QC
  -> WP-04 Wasm bridge
  -> WP-05 Worker and UI
  -> WP-06 gzip
  -> WP-07 sequence reports
  -> WP-08 structure path (after parser spike)
  -> WP-09 methods and exports
  -> WP-10 release hardening
```

The structure parser/Mol* spike can run alongside the FASTX parser spike, but do not build the full structure UI before its data path is proven.

## 6. Required code quality

- Small modules with clear responsibilities.
- No dead code or placeholder functions in merged work.
- No duplicate scientific calculations in Rust and TypeScript.
- No swallowed errors.
- No unbounded accumulation of file bytes or per-record objects.
- No broad `unwrap()`/`expect()` on user-provided file paths or contents.
- No magic scientific thresholds without a cited or documented basis.
- No test fixture copied from a source whose redistribution terms are unclear.
- Comments should explain scientific choices and non-obvious parser state, not narrate every line.
- Keep examples, tests, and documentation synchronized with actual behavior.

## 7. Required response format from the coding agent

At the end of each work package, report:

1. Files created or changed.
2. Actual implementation decisions.
3. Commands run and their results.
4. Tests added and their coverage.
5. Known limitations or unresolved risks.
6. Whether the acceptance criteria passed.
7. The next smallest safe work package.

Never claim a test, build, browser check, or privacy inspection passed unless it was actually run.

## 8. First prompt to give an AI coding agent

> Read `README.md`, `docs/PROJECT_SPEC.md`, `docs/WORKFLOW_MAP.md`, `docs/TECH_DECISIONS.md`, and this file before editing. Start with WP-01 and Gate 1 only. Do not build the UI beyond a minimal test harness. Prove a stable Rust `wasm32-unknown-unknown` build and a chunk-fed FASTA/FASTQ parser that handles multiline records, arbitrary chunk boundaries, Phred+33, truncation, cancellation, and bounded memory. Evaluate `noodles`, `needletail`, and rust-bio readers empirically. Do not add all three. Provide the source changes, tests, exact commands, measured Wasm size, dependency/licence findings, and any unresolved compatibility issue. Stop after Gate 1 and wait for review before moving to the next work package.
