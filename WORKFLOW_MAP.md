# Workflow Map

This document is the operational map for the first release. The diagrams are Mermaid and can be rendered by GitHub, GitLab, or compatible Markdown viewers.

## 1. System architecture

```mermaid
flowchart TB
    U[Researcher] --> UI[React + TypeScript UI]
    UI --> IN[File intake and content detection]
    IN --> CO[Analysis coordinator]
    CO --> WK[Dedicated Web Worker]
    WK --> FS[File stream reader]
    FS -->|FASTQ.GZ| DZ[DecompressionStream gzip]
    FS -->|FASTA / FASTQ| FX[Chunk-fed FASTX parser]
    DZ --> FX
    FX --> RS[Rust QC accumulators in WebAssembly]
    FS -->|PDB / mmCIF| ST[Rust structure parser adapter]
    ST --> DTO[Typed result DTO]
    RS --> DTO
    DTO --> UI
    UI --> P[Plots, tables, warnings, methods]
    UI --> MV[Mol* viewer for local structure data]
    UI --> EX[JSON / CSV export]
    HOST[Cloudflare Pages static assets] -. loads app code only .-> UI
```

## 2. File intake and routing

```mermaid
flowchart TD
    A[Drop file or browse] --> B[Read name, size, initial bytes]
    B --> C{Content and extension agree?}
    C -->|Yes| D{Supported format?}
    C -->|No / uncertain| E[Ask user to confirm or show detected type]
    E --> D
    D -->|FASTA| F[FASTA QC route]
    D -->|FASTQ| G[FASTQ QC route]
    D -->|FASTQ.GZ| H[Gzip FASTQ route]
    D -->|PDB / mmCIF| I[Structure route]
    D -->|No| J[Unsupported format message]
    F --> K[Worker job]
    G --> K
    H --> K
    I --> L[Structure worker + Mol* local viewer]
```

## 3. FASTQ and gzip processing workflow

```mermaid
flowchart TD
    A[Worker receives File and jobId] --> B[Feature-detect streaming APIs]
    B --> C{File is gzip?}
    C -->|Yes| D[File.stream -> DecompressionStream gzip]
    C -->|No| E[File.stream]
    D --> F[Read Uint8Array chunk]
    E --> F
    F --> G[FastxQcSession.push_chunk]
    G --> H[Incremental parser state]
    H --> I[Validate record structure and quality length]
    I --> J[Update bounded accumulators]
    J --> K{Progress interval reached?}
    K -->|Yes| L[Send PROGRESS snapshot]
    K -->|No| M{Cancel requested?}
    L --> M
    M -->|Yes| N[Release state and send CANCELLED]
    M -->|No| O{More input?}
    O -->|Yes| F
    O -->|No| P[FastxQcSession.finish]
    P --> Q{Truncated or invalid final record?}
    Q -->|Yes| R[Return typed error or completed-with-warnings]
    Q -->|No| S[Return final report DTO]
    R --> T[Render result / diagnostics]
    S --> T
```

**Important parser rule:** FASTQ is not safely parsed by splitting on every `@` character. A quality string may contain characters that look like headers. The parser must follow the FASTQ record state and use the sequence length to determine when the quality section ends. It must support wrapped sequence and quality lines and chunk boundaries.

## 4. FASTA workflow

```mermaid
flowchart TD
    A[Worker reads chunks] --> B[Incremental FASTA parser]
    B --> C[Complete record boundary]
    C --> D[Sequence alphabet classifier]
    D --> E{Nucleotide, protein, or ambiguous?}
    E -->|Nucleotide| F[Base composition, GC, N, length stats]
    E -->|Protein| G[Amino-acid composition and length stats]
    E -->|Ambiguous| H[Ask user to select sequence type]
    H --> I[Recompute/report using selected alphabet]
    F --> J{Assembly mode selected?}
    G --> K[Report]
    I --> J
    J -->|Yes| L[Contig N50/L50]
    J -->|No| K
    L --> K
```

## 5. Structure workflow

```mermaid
flowchart TD
    A[Local PDB / mmCIF File] --> B[Format sniff and size warning]
    B --> C[Parse local file for inventory]
    B --> D[Lazy-init Mol*]
    D --> E[Load local Blob/raw data]
    C --> F[Typed structure inventory]
    E --> G[Interactive 3D view]
    F --> H[Counts, occupancy, B-factor, available annotations]
    G --> I[Combined structure workspace]
    H --> I
    I --> J[Export report]
    I --> K[Clear session]
```

The Mol* loader must use local bytes, not a remote PDB accession URL. If the Rust structure adapter cannot parse a metadata category, that category is `Not assessed`; it is not guessed from atom numbering.

## 6. Worker lifecycle and cancellation

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Initializing: INIT(jobId)
    Initializing --> Running: READY
    Initializing --> Failed: init error
    Running --> Running: PROGRESS
    Running --> Completed: RESULT
    Running --> Failed: ERROR
    Running --> Cancelling: CANCEL
    Cancelling --> Cancelled: worker acknowledges
    Completed --> Idle: Clear session
    Failed --> Idle: Clear session
    Cancelled --> Idle: Clear session
    Idle --> [*]
```

The UI must ignore any response whose `jobId` does not match the active job. Cancellation should stop reading the stream, tell the Rust session to release its buffers, terminate/recreate the worker if it does not acknowledge within a short grace period, and release the File reference.

## 7. Report workflow

```mermaid
flowchart LR
    A[Final Rust report] --> B[Worker result DTO]
    B --> C[Schema validation]
    C --> D[UI summary and plots]
    C --> E[JSON export]
    C --> F[CSV export]
    D --> G[Methodology and limitations]
    E --> H[User-triggered download]
    F --> H
```

Report creation is local. Do not upload reports or persist them automatically.

## 8. CI and deployment workflow

```mermaid
flowchart TD
    A[Pull request / commit] --> B[Format and lint]
    B --> C[Rust native tests]
    C --> D[Wasm target check and build]
    D --> E[Frontend typecheck and tests]
    E --> F[Vite production build]
    F --> G[Asset-size and dependency-license checks]
    G --> H{All checks pass?}
    H -->|No| I[Block merge / deployment]
    H -->|Yes| J[Cloudflare Pages preview]
    J --> K[Browser smoke and privacy network tests]
    K --> L{Preview passes?}
    L -->|No| I
    L -->|Yes| M[Production deployment]
```

## 9. Future expansion map

```mermaid
flowchart TB
    CORE[bio-core: shared scientific logic]
    CORE --> FASTX[FASTA / FASTQ QC]
    CORE --> ALIGN[Pairwise alignment, future]
    CORE --> VAR[Variant summary, future]
    CORE --> STRUCT[Structure inventory, future]
    CORE --> PRIMER[Primer analysis, future]
    CORE --> WASM[bio-wasm browser bindings]
    CORE --> CLI[bio-cli native executable, future]
    VAR --> VCF[noodles VCF adapter]
    CLI --> PIPE[Nextflow / Snakemake examples]
    STRUCT --> VALID[Validated geometry modules, future]
```

The shared core should hold reusable calculations and domain types. Platform-specific I/O stays in adapters so later native CLI support does not force browser-specific code into the scientific layer.
