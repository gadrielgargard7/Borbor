# Project Specification

## 1. Project definition

### 1.1 Working title

**Borbor: Local-First Genomic & Protein QC Studio**

The name is final. The product is an open-source browser workbench for computational biologists, molecular biologists, biotechnologists, structural biologists, and research groups that need quick, reproducible checks without sending unpublished or sensitive files to a remote service.

### 1.2 Product statement

A researcher opens the site, drops a supported file, and receives an evidence-led report generated on the local device. Sequence files produce quality and composition summaries. Structure files open in an interactive Mol* viewer alongside a conservative structural inventory. The user can export the result, clear the session, or inspect the methodology.

### 1.3 Primary product promise

**The file is processed in the browser and is not uploaded to the project.**

The app itself is downloaded from the hosting provider, and normal network traffic is required to load the site. The promise concerns user-selected research files and analysis data: those must not be sent to the project host, a third-party API, an analytics service, or an external database.

Do not use an absolute privacy claim until the built app has passed network inspection in supported browsers. The release checklist must verify that file contents, sequences, structure coordinates, filenames, and derived reports are absent from outbound requests.

## 2. Constraints and assumptions

### 2.1 Phase 1 cost boundary

Phase 1 must operate with:

- Existing domain and a new subdomain, for example `lab.example.org`.
- A public Git repository.
- Cloudflare Pages Free serving static build output.
- GitHub Actions or local commands for CI/building, without paid runners or proprietary build services.
- Browser-native file and compression APIs.
- Open-source Rust and JavaScript dependencies.
- No backend, database, storage bucket, auth provider, paid API, serverless compute, or hosted analysis service.

Domain renewal is an existing ownership cost, not a new application runtime cost. Free-plan terms can change. Recheck plan limits before launch and at each major release.

### 2.2 Hosting limits to design around

The currently published Pages Free limits include 500 builds per month, one concurrent build, a 20-minute build timeout, up to 20,000 deployed files, and a maximum individual static asset size of 25 MiB. Static asset requests are free and unlimited under the published Pages pricing documentation. Keep the Wasm file and every other output asset below the per-file limit. Prefer fewer, split, cached assets rather than shipping one enormous bundle.

Do not add Pages Functions in Phase 1. Their requests are governed by Workers usage limits and are unnecessary for a local-first static application.

### 2.3 Browser assumptions

Target current evergreen desktop browsers: Chromium-based browsers, Firefox, and Safari. The first release is desktop-first because large sequencing files and molecular structures are a poor fit for phones and tablets.

Use `File.stream()` and the Compression Streams API for `.gz` input where supported. `DecompressionStream('gzip')` is available in Web Workers in current mainstream browsers, but feature-detect it and show a clear unsupported-browser message rather than silently loading the entire compressed file into memory.

### 2.4 Local compute is not infinite

A browser tab is not a workstation scheduler. Avoid promising unlimited file size or near-native speed before measurement. Implement chunked parsing for FASTQ, progress reporting, cancellation, bounded result structures, memory-conscious charts, and graceful failure. For structure rendering, set a configurable warning threshold based on testing and let the user decide whether to proceed where safe.

## 3. Audience and user needs

### 3.1 Primary audience

- Molecular biologists who routinely inspect nucleotide and protein FASTA files.
- Biotechnologists and wet-lab researchers checking sequencing output or molecular constructs.
- Computational biologists who need quick initial QC before a larger pipeline.
- Structural biologists who need a quick local structure view and inventory.
- PhD researchers and scientists who need the methods, caveats, units, and exportable evidence, not just a coloured pass/fail badge.

### 3.2 Design implications

- Use precise scientific labels and units.
- Keep plots readable and exportable.
- Show the method and calculation behind each metric.
- Let users distinguish warning, failure, not assessed, and unsupported.
- Never hide parser warnings behind a single overall score.
- Give each report a software version, engine version, settings, and timestamp.
- Avoid claiming that a preliminary QC screen replaces FastQC, MultiQC, samtools, MolProbity, wwPDB validation, or specialist pipelines.

## 4. Scope

### 4.1 Phase 1 supported files

| Format | Extensions | Phase 1 behavior |
|---|---|---|
| FASTA nucleotide | `.fa`, `.fasta`, `.fna`, `.fas` | Format validation, sequence count, total bases, sequence lengths, GC/AT/N and ambiguity summaries, length distribution, contig N50/L50 when the input is treated as an assembly. |
| FASTA protein | `.faa`, `.pep`, or unambiguous FASTA content | Sequence count, total residues, length distribution, amino-acid composition, invalid-symbol counts. GC is not shown. |
| FASTQ | `.fq`, `.fastq` | Streaming record validation, read count, bases, read-length statistics, nucleotide composition, Phred quality summaries, Q20/Q30, per-cycle quality profile. |
| Gzip FASTQ | `.fq.gz`, `.fastq.gz` | Same FASTQ analysis after streaming gzip decompression in the worker. |
| PDB | `.pdb`, `.ent` | Local Mol* viewer and supported structural inventory. |
| PDBx/mmCIF | `.cif`, `.mmcif` | Local Mol* viewer and supported structural inventory, subject to parser compatibility tests. |

Extension is a hint, not proof. Use content sniffing and parser validation. If the detected content and extension disagree, ask the user to confirm or report the actual detected format.

### 4.2 Explicitly out of scope for Phase 1

- VCF/BCF analysis.
- BAM, CRAM, SAM, BED, GFF, GTF, and tabix indexing.
- Multi-sample variant analysis, annotation, pathogenicity interpretation, or clinical interpretation.
- Pairwise or multiple sequence alignment UI.
- Primer design, melting-temperature prediction, primer specificity, off-target analysis, or PCR success prediction.
- Full secondary-structure prediction or DSSP-equivalent assignment.
- Formal Ramachandran validation, clashscore, MolProbity score, refinement validation, or crystallographic validation.
- PDB/AlphaFold database lookup by accession or remote URL.
- Cloud accounts, saved projects, team workspaces, server processing, remote storage, and user data persistence.
- Native CLI, Nextflow/Snakemake integration, Python bindings, and Bioconda packaging.

Do not place out-of-scope tools on the Phase 1 home screen as though they are implemented. They may appear in a clearly marked roadmap.

## 5. User journeys

### 5.1 FASTQ QC

1. User drops one `.fastq`, `.fq`, `.fastq.gz`, or `.fq.gz` file.
2. App inspects name, extension, and initial bytes, then presents the detected format.
3. App explains that analysis is local and identifies which checks will run.
4. User starts analysis.
5. A dedicated Worker reads the File stream. For gzip, the worker pipes it through `DecompressionStream('gzip')` after feature detection.
6. Byte chunks are passed to a Rust/Wasm streaming session. The session retains only parser state and bounded statistics, not the entire read file.
7. Worker sends progress snapshots and, when finished, a typed result DTO.
8. UI renders summary cards, read-length distribution, per-cycle quality plot, composition, warnings, and method notes.
9. User exports JSON or CSV, then clears the session.

### 5.2 FASTA QC

1. User drops a FASTA file.
2. The parser identifies whether the records are probably nucleotide or protein sequences. If the alphabet is ambiguous, show the classification and confidence as uncertain, and allow the user to choose.
3. Rust computes sequence count, total residues/bases, length distribution, alphabet validity, composition, and assembly N50/L50 only when the user chooses an assembly-oriented report.
4. UI presents results and caveats. Do not calculate GC for protein sequences.
5. User exports the report or clears the file.

### 5.3 Structure view and inventory

1. User drops a PDB or mmCIF file.
2. App identifies the text format, validates a sample/header, and checks the configured structure-size warning threshold.
3. Mol* is initialized lazily and receives the local file data. It must not request the structure from RCSB or another host.
4. Rust structure adapter parses the same local file or a separately streamed view of the same Blob, depending on the chosen memory strategy.
5. UI presents Mol* plus a structural inventory: model, chain, residue, atom, ligand/water, occupancy, and B-factor data where available.
6. An optional user-controlled setting may colour by B-factor. A separate opt-in setting may label B-factor as pLDDT only when the user knows the file uses that convention.
7. UI reports missing or unsupported categories explicitly. No invented zeros.
8. User exports the inventory and clears the session.

## 6. Functional requirements

### 6.1 File intake

- `FR-001`: Support drag-and-drop and file-picker selection.
- `FR-002`: Support one active analysis at a time in Phase 1; queue additional files rather than running many large jobs concurrently.
- `FR-003`: Detect supported formats from content and filename; never trust MIME type alone.
- `FR-004`: Reject unsupported files with an informative list of supported formats.
- `FR-005`: Enforce a maximum number of files per job and display the file size before processing.
- `FR-006`: Provide a cancel action for any active analysis.
- `FR-007`: Clear file references, worker state, Wasm session state, charts, and Mol* plugin state when the user selects Clear Session.

### 6.2 FASTQ analysis

- `FR-010`: Parse multiline FASTQ records, including sequence and quality lines that span more than one line.
- `FR-011`: Handle arbitrary chunk boundaries, including a chunk split in the middle of a line, header, sequence, plus-line, or quality string.
- `FR-012`: Validate record structure, header presence, plus-line position, and equality of sequence and quality lengths.
- `FR-013`: Detect truncated final records and report the record index or byte position where possible.
- `FR-014`: Treat Phred+33 as the supported encoding for the first release. Do not silently reinterpret values as Phred+64. Report suspicious or unsupported quality bytes.
- `FR-015`: Calculate read count, total bases, min/max/mean/median read length, selected length quantiles, and read-length histogram.
- `FR-016`: Calculate base composition and GC percentage with the denominator stated. Count ambiguous bases separately and exclude them from the canonical GC denominator.
- `FR-017`: Calculate per-base quality summaries by read cycle, including mean and quantiles or documented histogram bins.
- `FR-018`: Calculate the fraction of quality-scored bases at or above Q20 and Q30. State that this is a base-weighted percentage, not a percentage of reads.
- `FR-019`: Support gzip input by streaming decompression in the worker. Do not first inflate the entire file into a Blob or ArrayBuffer.
- `FR-020`: Show the number of records and bytes processed while running, where meaningful.

### 6.3 FASTA analysis

- `FR-030`: Parse multi-record and multiline FASTA.
- `FR-031`: Validate headers, sequence content, empty records, and invalid symbols.
- `FR-032`: Infer nucleotide versus protein input conservatively. Ambiguous cases must be user-selectable.
- `FR-033`: For nucleotides, calculate A/C/G/T/U/N and ambiguity counts, GC%, and sequence length distribution.
- `FR-034`: For protein sequences, calculate residue composition, length distribution, and non-standard symbol counts using a declared alphabet.
- `FR-035`: Calculate N50 and L50 only for an explicitly assembly-oriented report. Label it `contig N50` or `assembly N50`, not a general-purpose sequence score.

### 6.4 Structure viewer and inventory

- `FR-040`: Load local PDB and mmCIF in Mol* without network retrieval.
- `FR-041`: Display model count, chain count, residue count, atom count, and selected component counts when the parser supplies the required categories.
- `FR-042`: Summarize occupancy and B-factor distributions only when values are present and parseable.
- `FR-043`: Distinguish protein residues, nucleic-acid residues, waters, and other hetero components where the parser can classify them.
- `FR-044`: Show secondary structure only from explicit file annotations in Phase 1. If annotation is absent, show `Not provided`, not an inferred structure assignment.
- `FR-045`: Show missing-residue information only when explicit PDB/mmCIF metadata is parsed. Residue-number gaps alone must be called `numbering gaps`, never definitively `missing residues`.
- `FR-046`: B-factor is shown as B-factor by default. pLDDT colour interpretation requires an explicit user opt-in and visible caveat.
- `FR-047`: Dispose of Mol* plugin resources and release references on clear, replacement, navigation, and component teardown.

### 6.5 Reports and exports

- `FR-050`: Export machine-readable JSON with a schema version.
- `FR-051`: Export tabular CSV for appropriate metrics and histograms.
- `FR-052`: Include file name, file size, detected format, application version, engine version, UTC analysis time, selected options, metric definitions, warnings, and parser diagnostics.
- `FR-053`: Do not include the file contents or raw sequence/coordinates in an exported summary unless a future, explicit export option is separately designed.
- `FR-054`: Do not save input files or reports automatically to IndexedDB, localStorage, Cache Storage, or a server.

### 6.6 UX and accessibility

- `FR-060`: Show clear idle, selected, validating, running, completed, warning, failed, and cancelled states.
- `FR-061`: Provide progress and cancel controls.
- `FR-062`: Ensure keyboard access to drop zone, file picker, tabs, export, and modal controls.
- `FR-063`: Do not rely on colour alone for warnings or plot interpretation.
- `FR-064`: Make plot axes, units, sample counts, and aggregation method visible.
- `FR-065`: Include a Methodology panel for every result family.

## 7. Scientific methods and metric definitions

### 7.1 FASTQ

**Read length** is the number of sequence bases in each parsed record. Report min, max, arithmetic mean, median, and selected quantiles. Histograms must use deterministic bins and include bin definitions in the report.

**GC percentage** is:

`100 × (G + C) / (A + C + G + T)`

For RNA alphabets, substitute U for T. Ambiguous symbols such as N are counted separately and excluded from this denominator. Report the denominator and ambiguity count.

**Phred quality** uses:

`Q = -10 log10(P(error))`

For Phase 1, quality characters are interpreted as Phred+33. The parser must validate supported character values and avoid guessing a second encoding. If a file appears to use another encoding, report `Quality encoding uncertain or unsupported` and do not fabricate Q20/Q30 results.

**Q20 and Q30** are calculated as the proportion of all valid quality-scored bases whose Phred score is greater than or equal to 20 or 30, respectively. This is a base-weighted statistic. It is not the fraction of reads that have every base above that threshold.

**Per-cycle quality** is aggregated by sequence position across reads. For very long reads, use documented bins or a bounded number of positions; report the binning rule so memory does not grow without limit.

Do not label read N50 as an assembly-quality metric. If included later as an optional descriptive statistic, call it `read-length N50 (descriptive)` and explain that the standard assembly interpretation is different.

### 7.2 FASTA

For nucleotide FASTA, calculate sequence composition and length statistics. For an assembly-oriented analysis, sort contig lengths descending. Let `T` be total assembly length. N50 is the length of the contig at which the cumulative length first reaches at least `T/2`; L50 is the number of contigs needed to reach that threshold.

For protein FASTA, use an explicit amino-acid alphabet. Treat ambiguous and rare symbols (for example B, J, X, Z, U, and O) according to a documented configuration. Do not silently discard them.

Sequence-type classification must not assume that every FASTA file is DNA. A file containing only A, C, G, and T can also represent a short peptide using one-letter amino-acid codes. When the alphabet is ambiguous, ask the user.

### 7.3 Structure inventory

Phase 1 structure output is an **inventory and preliminary inspection**, not a formal validation report.

Safe initial metrics include counts and parsed field distributions: models, chains, residues, atoms, waters, hetero components, alternate conformers, occupancy, and B-factor. Every metric must retain its source and the parser's ability to observe it.

Missing residues are only reported as such when explicit metadata supports the conclusion, such as PDB REMARK 465 or the corresponding PDBx/mmCIF unobserved-residue category. A numeric gap in residue numbering is not sufficient evidence by itself.

Secondary-structure categories are shown only when explicit annotations are present. No DSSP-style assignment is claimed in Phase 1.

B-factor and pLDDT are not interchangeable. AlphaFold models commonly store pLDDT in the B-factor field, but a generic PDB/mmCIF file may use B-factor for crystallographic temperature factors or another convention. Show B-factor by default; require an explicit `Interpret B-factor as pLDDT` option.

Do not display a clash score, Ramachandran outlier percentage, MolProbity score, or formal validation status in Phase 1. Those require a documented, tested methodology and more complete handling of atom typing, hydrogens, alternate conformations, bonded exclusions, reference distributions, and other structural details.

## 8. Recommended technical architecture

### 8.1 High-level shape

```text
React UI (main thread)
  ├─ File intake and format confirmation
  ├─ Analysis coordinator and job state
  ├─ Results, plots, methodology, exports
  └─ Mol* viewer (lazy-loaded only for structures)

Dedicated Web Worker
  ├─ File.stream() reader
  ├─ gzip DecompressionStream when applicable
  ├─ Progress, cancellation, error handling
  └─ wasm-bindgen generated module
       └─ Rust BioEngine session
            ├─ FASTA/FASTQ streaming parser
            ├─ QC accumulators and statistics
            ├─ Structure parser adapter
            └─ serializable report DTOs
```

### 8.2 Workspace layout

```text
bioworkbench/
├── Cargo.toml
├── Cargo.lock
├── rust-toolchain.toml
├── crates/
│   ├── bio-core/
│   │   ├── src/
│   │   │   ├── lib.rs
│   │   │   ├── stats/
│   │   │   ├── sequence/
│   │   │   ├── fastx/
│   │   │   ├── fasta/
│   │   │   ├── fastq/
│   │   │   ├── structure/
│   │   │   └── report/
│   │   └── tests/
│   ├── bio-formats/
│   │   ├── src/
│   │   │   ├── lib.rs
│   │   │   ├── fastx/
│   │   │   └── structure/
│   │   └── tests/fixtures/
│   └── bio-wasm/
│       ├── src/lib.rs
│       └── Cargo.toml
├── web/
│   ├── package.json
│   ├── vite.config.ts
│   ├── public/
│   │   ├── favicon.svg
│   │   └── robots.txt
│   └── src/
│       ├── app/
│       ├── components/
│       ├── features/
│       │   ├── file-intake/
│       │   ├── sequence-qc/
│       │   ├── structure-qc/
│       │   └── reports/
│       ├── workers/
│       ├── services/
│       ├── types/
│       ├── styles/
│       └── main.tsx
├── docs/
├── .github/workflows/ci.yml
├── LICENSE-MIT
├── LICENSE-APACHE
└── README.md
```

Do not create a placeholder CLI crate in Phase 1. The core must remain platform-neutral so a `bio-cli` crate can be added later without reorganizing the workspace.

### 8.3 Rust responsibilities

`bio-core` owns calculations and domain types. It should not know about React, DOM, browser APIs, Cloudflare, or network access. Keep it deterministic and independently testable.

`bio-formats` owns format adapters and parser diagnostics. It exposes chunk-fed interfaces where practical. A FASTQ parser session must preserve state between chunks and support multiline records. It must not accumulate a whole sequencing file in memory.

`bio-wasm` is a thin boundary. It creates analysis sessions, accepts typed byte chunks, reports progress/results, and converts errors into stable DTOs. Do not put scientific calculations in the binding layer.

Avoid `std::fs`, sockets, process execution, and `std::thread::spawn` in any code compiled to `wasm32-unknown-unknown`. The Rust target documentation notes that filesystem calls are unavailable and `std::thread::spawn` panics on this target.

### 8.4 TypeScript responsibilities

- File picker, drag/drop, and format sniffing.
- Worker lifecycle, job IDs, cancellation, progress, and errors.
- Browser gzip stream handling.
- Mol* UI lifecycle and local-file loading.
- Plot rendering, tables, accessibility, and exports.
- No scientific metric calculation beyond presentation formatting or simple UI-only aggregation.

### 8.5 WebAssembly and worker model

Use a dedicated module Worker created through Vite's Worker URL pattern. Instantiate the wasm-bindgen module inside that worker. Send data in typed binary chunks using transferable `ArrayBuffer` objects where possible; do not send large base64 strings or JSON-encoded sequence data.

A proposed Wasm session boundary:

```rust
pub struct FastxQcSession { /* parser state + accumulators */ }

impl FastxQcSession {
    pub fn new(config: FastxQcConfig) -> Result<Self, QcError>;
    pub fn push_chunk(&mut self, bytes: &[u8]) -> Result<ProgressSnapshot, QcError>;
    pub fn finish(self) -> Result<FastxQcReport, QcError>;
}
```

The actual `wasm-bindgen` signatures may use `JsValue`/`Uint8Array` and serde conversion, but preserve this session model. `finish` must detect truncated final records.

The structure path can use a bounded whole-file parser adapter if the chosen parser requires contiguous text. Do not claim streaming structure support until it is implemented and benchmarked. Do not duplicate large arrays unnecessarily between the Worker, Wasm heap, and Mol*.

### 8.6 Concurrency

Phase 1 uses one dedicated worker per active analysis, not Rayon within Wasm. This moves parsing away from the main UI thread while keeping the build and browser security model simple.

Do not add `wasm-bindgen-rayon`, `SharedArrayBuffer`, atomics, or cross-origin isolation headers in the first release. Revisit only after profiling proves that one worker is insufficient. A future threaded build must feature-detect `crossOriginIsolated`, `SharedArrayBuffer`, and the required browser capabilities, and must provide a single-thread fallback.

## 9. Suggested dependencies

Pin tested versions in `Cargo.lock` and the JavaScript lockfile. The versions below are starting points observed during this audit, not permission to float dependencies without CI.

### Rust

- `rust-bio` (`bio`): useful algorithms and FASTA/FASTQ/BED readers, pairwise alignment, pattern matching, and related bioinformatics primitives. Use for algorithms; do not assume it replaces format-specific VCF/BAM handling.
- `noodles`: the preferred candidate for standards-oriented genomics formats, including FASTA, FASTQ, VCF, BAM, CRAM, SAM, GFF3, and related formats. Introduce the relevant subcrates only when those formats enter scope.
- `pdbtbx`: candidate PDB/mmCIF parser and structure model. It is pure Rust and supports core atomic data, but it describes its current coverage as the main part of the formats and active development. It is an evaluation candidate, not an unquestioned dependency. Validate all needed metadata and browser-target compilation with real fixtures before committing to it.
- `wasm-bindgen`, `wasm-pack`, `serde`, and `serde-wasm-bindgen`: Wasm boundary and typed results.
- `thiserror`: structured Rust errors.
- `sha2` only if incremental file hashing is included in the report; keep it optional and local.

Avoid pulling in `rust-htslib` for the browser Wasm build. It wraps HTSlib and brings a C/C++ toolchain and platform assumptions that should be isolated to a future native CLI crate if needed.

Do not depend on both `needletail` and `noodles` for the same FASTX workload without a benchmark-driven reason. Select one tested parser path. The first engineering spike must verify wasm target compatibility and incremental parsing behavior before the dependency is locked.

### Frontend

- React + TypeScript + Vite.
- Mol* (`molstar`) for molecular structure visualization, loaded lazily only in the structure route/panel. Mol* is MIT-licensed.
- Use a light plotting layer such as uPlot or carefully written SVG charts. Avoid shipping a large general-purpose plotting package unless a clear requirement justifies it.
- Use a small validation/schema library for worker DTOs if required; do not mirror Rust scientific logic in TypeScript.
- Use a virtualized table only if real dataset sizes require it. Do not add DuckDB-Wasm or Apache Arrow in Phase 1.

`vite-plugin-wasm` is not automatically required. Vite has built-in support for importing precompiled Wasm modules. Choose the integration that works cleanly with the generated wasm-bindgen package and the Worker build, then document it.

## 10. Data contracts

### 10.1 Worker messages

Use a discriminated union. All messages must include `jobId` so stale results from a prior job cannot overwrite the current screen.

```ts
type WorkerRequest =
  | { type: 'INIT'; jobId: string; config: QcConfig }
  | { type: 'PUSH_CHUNK'; jobId: string; chunk: ArrayBuffer }
  | { type: 'FINISH'; jobId: string }
  | { type: 'CANCEL'; jobId: string };

type WorkerResponse =
  | { type: 'READY'; jobId: string; engineVersion: string }
  | { type: 'PROGRESS'; jobId: string; bytesProcessed: number; recordsProcessed?: number }
  | { type: 'RESULT'; jobId: string; report: QcReport }
  | { type: 'WARNING'; jobId: string; warning: QcWarning }
  | { type: 'ERROR'; jobId: string; error: QcErrorDto }
  | { type: 'CANCELLED'; jobId: string };
```

The worker should preferably own file streaming so the main thread only sends `INIT` with a File/Blob reference and subsequent control messages. If implementation constraints require main-thread stream reading, transfer binary chunks rather than cloning them.

### 10.2 Report shape

Use versioned JSON. Suggested conceptual structure:

```json
{
  "schemaVersion": "1.0.0",
  "applicationVersion": "0.1.0",
  "engineVersion": "0.1.0",
  "analysis": {
    "format": "fastq.gz",
    "startedAt": "2026-01-01T00:00:00Z",
    "completedAt": "2026-01-01T00:00:10Z",
    "file": { "name": "sample.fastq.gz", "sizeBytes": 123456 },
    "settings": { "qualityEncoding": "phred33" }
  },
  "status": "completed_with_warnings",
  "metrics": {},
  "warnings": [],
  "parserDiagnostics": [],
  "methodology": []
}
```

This is a shape example, not a final frozen schema. Use explicit numeric units and null/absent values for unavailable data. Never serialize `NaN` or infinity. Do not put raw sequences or coordinates in this report by default.

### 10.3 Error model

Each error/warning should include:

- stable `code` such as `FASTQ_TRUNCATED_RECORD`, `UNSUPPORTED_QUALITY_ENCODING`, `UNSUPPORTED_FORMAT`, or `STRUCTURE_METADATA_UNAVAILABLE`;
- `severity`: `info`, `warning`, or `error`;
- human-readable `message`;
- optional `recordIndex`, `line`, or `byteOffset`;
- `recoverable` boolean;
- optional action suggestion.

Do not expose Rust panic text as a user-facing message. Catch expected parser failures and convert them to typed errors. Configure panic hooks only for development diagnostics; do not include sensitive file contents in logs.

## 11. Privacy and security requirements

- No upload endpoint exists in the application.
- No analytics or session-replay library.
- No third-party telemetry.
- No external sequence/structure APIs.
- No network retrieval based on PDB IDs in Phase 1.
- No automatic IndexedDB/localStorage persistence of user files or reports.
- Cache only static application assets if an offline/PWA feature is added later. Never cache input file contents by default.
- Do not log sequence headers, identifiers, file content, coordinates, or full user file paths.
- Avoid rendering untrusted file text as HTML. Escape headers and metadata.
- Validate parser counts and allocation sizes to reduce malformed-file memory abuse.
- Check cancellation and limits between chunks.
- Handle decompression bombs with uncompressed-byte accounting, progress, cancellation, and a configurable safety ceiling.
- Add a restrictive Content Security Policy where compatible with Mol* and Vite production output. Keep scripts and Wasm self-hosted; do not add remote script origins.
- Add dependency and license checks in CI.
- Verify with browser DevTools that analyzing a file creates no outbound request containing the file or its derived data.

The app cannot guarantee that a compromised browser, operating system, extension, or device is private. State only what the application itself does and has verified.

## 12. UI information architecture

### 12.1 Main navigation

- Workbench
- Methods
- Supported Formats
- About / Contribute

Avoid a crowded dashboard. The main action is file intake.

### 12.2 Workbench screen

1. Header with app name, version, Methods, and privacy note.
2. Large accessible drop zone and Browse button.
3. Supported-format line.
4. Selected-file panel with filename, size, detected format, and local-processing note.
5. Analysis options relevant to that detected file.
6. Progress view with stage, processed amount, and Cancel.
7. Results panel:
   - summary metrics;
   - plot/table tabs;
   - warnings and parser diagnostics;
   - method notes;
   - export JSON/CSV and Clear Session.
8. Structure files additionally open a responsive two-panel structure viewer and inventory.

### 12.3 Scientific visual design

Use a restrained research-workbench aesthetic, not a consumer-health dashboard. Keep typography legible, tables compact but not cramped, axes labelled, and decimal precision meaningful. Avoid decorative 3D/animation unrelated to analysis. Provide light/dark compatibility only if it does not compromise chart contrast.

## 13. Performance and memory policy

- FASTQ processing must be chunked and incremental.
- Gzip decompression must be streamed.
- Do not store all read sequences or all per-read scores in memory unless the current metric requires a bounded sample.
- Use online accumulators for mean/variance and bounded histograms/quantiles. If exact median or exact quantiles require retaining all lengths, either use a documented quantile sketch or a bounded strategy; do not silently claim an exact median from a sample.
- Use a documented quantile algorithm and state whether values are exact or approximate.
- Bound per-cycle storage for ultra-long reads with explicit bins.
- Keep one large analysis active at a time by default.
- Lazy-load Mol* only when needed and dispose it when the structure view closes.
- Measure real Wasm compressed and uncompressed sizes. Each deployed Cloudflare Pages asset must be below 25 MiB.
- Add benchmark fixtures at multiple sizes and publish hardware/browser details with results. Do not claim `near-native`, `faster than FastQC`, or a universal file-size limit without repeatable benchmarks.

## 14. Testing and scientific validation

### 14.1 Rust unit tests

- FASTA single and multiple records.
- Multiline FASTA.
- Empty records and malformed headers.
- Nucleotide, RNA, protein, and ambiguous alphabets.
- FASTQ multiline sequence and quality sections.
- Chunk split at every byte boundary for small fixtures.
- Quality/sequence length mismatch.
- Truncated header, sequence, plus line, and quality section.
- Invalid quality bytes and Phred+33 boundaries.
- Q20/Q30 denominator correctness.
- GC denominator and ambiguity handling.
- Length quantiles and histogram boundaries.
- N50/L50 against hand-calculated fixtures.
- Parser cancellation and reset behavior.
- Numeric overflow and malformed giant lengths.

### 14.2 Structure test fixtures

Use a curated, redistributable fixture set covering:

- conventional PDB;
- current PDBx/mmCIF;
- multiple models;
- multiple chains;
- alternate locations;
- occupancy and B-factor fields;
- waters and ligands;
- explicit missing-residue annotations;
- absent or partial metadata;
- modified residues;
- non-protein polymers where supported;
- malformed and truncated files.

Record parser warnings and compare counts with an independently trusted reference tool or known reference data. Do not label a metric validated merely because the parser returned a value.

### 14.3 Browser tests

- Chromium, Firefox, and Safari current stable versions.
- Drag/drop and file picker.
- `.fastq.gz` streaming decompression.
- Worker progress, cancellation, worker crash recovery, and stale job messages.
- UI remains responsive during large FASTQ analysis.
- Mol* loads PDB and mmCIF from local file bytes with network disabled.
- Mol* disposes correctly when file is replaced or session cleared.
- JSON/CSV export schema and content.
- No outbound request contains file contents, sequence identifiers, coordinates, or analysis result payloads.

### 14.4 CI checks

- `cargo fmt --check`
- `cargo clippy --workspace --all-targets -- -D warnings` where practical
- `cargo test --workspace` excluding browser-only binding tests as needed
- `cargo check -p bio-wasm --target wasm32-unknown-unknown`
- `wasm-pack build` for the browser target
- `npm ci`
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- asset-size check that fails if any deployed asset exceeds 25 MiB
- dependency/license audit

## 15. Build and deployment

### 15.1 Local development prerequisites

- Rust stable toolchain pinned in `rust-toolchain.toml`.
- `wasm32-unknown-unknown` Rust target.
- `wasm-pack`.
- Current Node.js LTS and npm.
- Git.

### 15.2 Development commands

The exact script names may change, but the root README must provide one-command workflows for:

```bash
cargo fmt --all --check
cargo test --workspace
cargo check -p bio-wasm --target wasm32-unknown-unknown
wasm-pack build crates/bio-wasm --target web --out-dir ../../web/src/wasm/pkg
cd web && npm ci && npm run dev
```

Ensure relative paths match the actual workspace. Do not duplicate generated Wasm packages in Git unless the release process intentionally commits them.

### 15.3 Cloudflare Pages

- Build command: root-level orchestration script that runs Rust/Wasm build then the Vite production build.
- Build output directory: `web/dist`.
- Root directory: repository root, so Cargo and web build steps can both run.
- Framework preset: Vite or Static, depending on Pages project UI.
- Environment variables: none required for production Phase 1.
- Custom domain: first add the selected subdomain through the Pages project's Custom domains screen. Then create the CNAME record at the current DNS provider pointing the subdomain to `<project>.pages.dev`. Cloudflare's current Pages documentation says a subdomain does not require moving the domain's nameservers to Cloudflare; an external DNS provider can host the CNAME. Do not create the CNAME alone before associating the custom domain in Pages. Keep the existing domain registration where it is.
- TLS: use Cloudflare's managed certificate.
- Functions directory: none.
- R2/KV/Durable Objects: none.

### 15.4 Headers

Do not add COOP/COEP solely because the project uses Wasm. Single-thread Wasm does not require `SharedArrayBuffer`.

If a later measured requirement adds Rayon/Wasm threads, configure and test:

```text
/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
```

Put `_headers` in Vite's `public/` directory so it is copied into `dist`. Audit every asset and any external origin before enabling COEP. Cross-origin isolation can block resources that do not provide compatible CORS/CORP headers. Test the deployed origin, not only localhost.

### 15.5 Release process

1. Run all Rust and frontend tests.
2. Build the Wasm and Vite bundles.
3. Inspect per-file output size.
4. Run Playwright smoke tests against preview deployment.
5. Inspect browser Network panel with sample files.
6. Confirm that no API or server function exists in production.
7. Promote the same tested commit to production.
8. Tag the release and publish checksums/source notes.

## 16. Roadmap after Phase 1

### Phase 1.1: reliability and methods

- Broaden test coverage and format edge cases.
- Optional, versioned adapter screen using explicit adapter references and transparent matching thresholds.
- More structure inventory fields once parser support is proven.
- Offline application shell, only if useful; cache application code, never research files by default.

### Phase 2: variant file support and sequence tools

- VCF 4.3/4.4 parsing through noodles.
- Variant summary tables and basic counts, with no clinical classification.
- Pairwise alignment using rust-bio algorithms. Clearly show algorithm, scoring matrix, gap penalties, and local/global mode.
- Do not introduce DuckDB-Wasm or Arrow until real variant table workloads demonstrate need.

### Phase 3: native CLI and pipeline use

- Add `bio-cli` using the same core crate.
- Support local filesystem, stdin/stdout, deterministic report generation, exit codes, and help/version output.
- Add Nextflow/Snakemake examples only after CLI behavior is stable.
- Isolate native-only libraries such as rust-htslib from the Wasm dependency graph.

### Phase 4: specialised tools

- Primer thermodynamics and local-reference specificity analysis.
- More complete structural geometry methods, with reference datasets and validation.
- BAM/CRAM and indexed file workflows.
- Optional specialist modules as separate crates/features rather than an all-in-one dependency bundle.

## 17. Definition of Done for Phase 1

Phase 1 is ready for public release only when:

- All supported file types are accurately documented.
- FASTA and FASTQ parsing passes the format and chunk-boundary tests.
- Gzip FASTQ uses streaming decompression.
- Analysis executes in a Worker and can be cancelled.
- Scientific metrics match independent hand-calculated fixtures.
- The structure viewer loads local PDB/mmCIF files without network access.
- Structure metrics are restricted to fields actually parsed and tested.
- Reports include provenance and methods.
- No file content or derived data leaves the browser in network inspection.
- No server, database, upload endpoint, or paid runtime service is required.
- All built assets meet Cloudflare Pages limits.
- A researcher can use the tool without creating an account.
