<div align="center">

<h1>
  <img src="web/public/favicon.svg" width="28" height="28" valign="middle" alt="Borbor logo" />
  Borbor
</h1>

<p>
  <strong>A local-first, zero-upload bioinformatics and structural biology workbench built by <a href="https://gadrielgargard.com">Gadriel Borbor Gargard</a>.</strong>
</p>

<p>
  The scientific engine compiles to <strong>686 KB of WebAssembly</strong> (193 KB gzipped), streams up to <strong>2 GiB</strong> of compressed reads, and keeps every file on your device.<br />
  FASTA &amp; FASTQ QC · PDB &amp; mmCIF 3D viewer · 300/600 DPI journal figure export · VCF summaries · BLOSUM62 &amp; DNA alignment.<br />
  One browser lab. No logins, no file uploads.
</p>

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-24242A?style=flat" alt="License Apache-2.0" /></a>
  <a href="Cargo.toml"><img src="https://img.shields.io/badge/written%20in-Rust%20%2B%20TypeScript-DEA584?style=flat&amp;logo=rust&amp;logoColor=white" alt="Written in Rust and TypeScript" /></a>
  <a href="crates/bio-wasm/src/lib.rs"><img src="https://img.shields.io/badge/engine-WebAssembly-654FF0?style=flat&amp;logo=webassembly&amp;logoColor=white" alt="WebAssembly Engine" /></a>
  <a href="https://github.com/gadrielgargard7/Borbor/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/gadrielgargard7/Borbor/ci.yml?branch=main&amp;label=CI&amp;style=flat&amp;logo=github" alt="CI Status" /></a>
  <a href="https://x.com/gadrielgargard7"><img src="https://img.shields.io/badge/Follow-%40gadrielgargard7-121218?style=flat&amp;logo=x&amp;logoColor=white" alt="Follow @gadrielgargard7 on X" /></a>
  <a href="https://gadrielgargard.com"><img src="https://img.shields.io/badge/site-gadrielgargard.com-44454C?style=flat" alt="gadrielgargard.com" /></a>
</p>

<p>
  <a href="https://borbor.gadrielgargard.com"><strong>Live lab</strong></a>
  &nbsp;·&nbsp;
  <a href="#2-what-the-lab-does">What it does</a>
  &nbsp;·&nbsp;
  <a href="#3-how-to-use-the-lab">How to use</a>
  &nbsp;·&nbsp;
  <a href="#4-why-gadriel-created-borbor">Why it was built</a>
  &nbsp;·&nbsp;
  <a href="#5-commands-and-technicals-to-know">Run locally</a>
  &nbsp;·&nbsp;
  <a href="https://x.com/gadrielgargard7">Follow the creator</a>
</p>

<p>
  <a href="https://borbor.gadrielgargard.com">
    <img src="web/public/borborshare.webp" alt="Borbor browser biology workbench showcase" width="900" />
  </a>
</p>

</div>

---

## 1. Borbor

**Borbor** ([borbor.gadrielgargard.com](https://borbor.gadrielgargard.com)) is an open-source, browser-based molecular biology and structural workbench created by [**Gadriel Borbor Gargard**](https://gadrielgargard.com) ([`@gadrielgargard7` on X](https://x.com/gadrielgargard7)). It brings routine sequence quality control, variant auditing, pairwise sequence alignment, 3D macromolecular inspection, and publication-grade figure export into a single static web application.

Every parser, scoring matrix, and image encoder runs locally inside your browser using compiled Rust (`bio-core` + `bio-wasm`) inside dedicated Web Workers (`fastx.worker.ts`, `structure.worker.ts`, `vcf.worker.ts`, `align.worker.ts`). **Your sequences, variant calls, and structural coordinates never leave your computer.** There are no login walls, upload queues, or remote compute servers handling your experimental data.

---

## 2. What the lab does

Borbor focuses on the four everyday analytical checks molecular and structural biologists perform before downstream pipelines, cloning, structural modeling, or manuscript submission:

| Module | Supported Formats | Key Outputs &amp; Exports |
| :--- | :--- | :--- |
| **Sequence QC** | `.fasta`, `.fa`, `.fna`, `.faa`, `.fas`, `.pep`, `.fastq`, `.fq`, `.fastq.gz`, `.fq.gz` | Record &amp; base counts, length quantiles &amp; 20-bin histogram, canonical `GC%`, assembly `N50`/`L50`, `Phred+33` `Q20`/`Q30` &amp; per-cycle curves, CSV/JSON &amp; 300/600 DPI SVG/PNG/TIFF plots |
| **3D Structure &amp; Figures** | `.pdb`, `.ent`, `.cif`, `.mmcif` | Model/chain/residue/atom/ligand/water/`altLoc` inventory, occupancy &amp; B-factor stats (raw or explicit `pLDDT`), interactive **Mol\*** 3D canvas, 300/600 DPI PNG (`pHYs`) &amp; Baseline TIFF PackBits journal exports |
| **Variant QC** | `.vcf` (`4.2`/`4.3`/`4.4`), `.vcf.gz`, `.vcf.bgz` | SNV/MNV/Insertion/Deletion/Symbolic/Complex totals, canonical biallelic `A/C/G/T` `Ti/Tv` ratio, `FILTER` &amp; per-contig counts, `QUAL` stats, 100-row variant preview, JSON/CSV export |
| **Pairwise Alignment** | Raw or single-entry FASTA DNA/RNA &amp; Protein | Exact Gotoh affine-gap DP (`Global`, `Local`, `Semi-global`), customizable DNA match/mismatch, symmetric 24-symbol NCBI `BLOSUM62`, wrapped midline track (`\|`, `:`, `.`), Aligned FASTA &amp; JSON export |

### Methodological Boundaries Built In

- **Canonical `GC%` denominator:** Calculated strictly over canonical `A/C/G/T/U` bases; `N` and IUPAC ambiguity codes are counted and reported separately rather than silently distorting `GC%`.
- **Phred quality accounting:** Interprets scores strictly as `Phred+33` (`Q = ASCII - 33`) and emits an automatic warning when values `> Q42` suggest a legacy `Phred+64` file.
- **Structure honesty:** B-factors default to raw crystallographic values; AlphaFold `pLDDT` color mapping requires explicit opt-in, and missing residues are only reported when explicit `REMARK 465` or `_pdbx_unobs_or_zero_occ_residues` records exist.
- **Non-clinical Variant QC:** VCF reports provide summary QC distributions and canonical biallelic `Ti/Tv` only, with no pathogenicity, clinical, or ACMG classification claims.

---

## 3. How to use the lab

Open **Borbor Studio** ([borbor.gadrielgargard.com/studio](https://borbor.gadrielgargard.com/studio)) on a desktop browser (a desktop monitor is strongly recommended for the 3D viewport, wrapped alignment tracks, and side-by-side summary tables).

### A. Sequence QC (`?module=sequence`)
1. Drop or browse a `.fasta`, `.fa`, `.fna`, `.faa`, `.fastq`, `.fq`, or `.fastq.gz` file. Initial bytes are checked automatically (`>`, `@`, and gzip magic bytes `0x1f 0x8b`) and any filename/content mismatch is flagged before execution.
2. Confirm **Format** (`FASTQ` / `FASTA`) and **Gzip stream** if compressed.
3. For assemblies (`FASTA`), enable **Assembly mode (N50/L50)** when evaluating contigs or scaffolds, and keep **Alphabet** on `Auto` unless forcing `Nucleotide` or `Protein` validation.
4. Click **Run QC** to inspect metrics, per-cycle quality / length SVG plots, and parser warnings, then download provenance-complete **JSON / CSV** summaries or **SVG / PNG / TIFF** (`300` or `600 DPI`) journal figures.

### B. 3D Structure Inspection &amp; Journal Figure Export (`?module=structure`)
1. Select a `.pdb`, `.ent`, `.cif`, or `.mmcif` coordinate file (files `> 15 MiB` ask for explicit confirmation before parsing in browser memory).
2. Review the structural inventory alongside the interactive **Mol\*** 3D canvas:
   - Switch **Representation preset** (`Polymer & Ligand`, `Cartoon`, `Molecular Surface`, `Atomic Detail`, `Illustrative`), **Color scheme** (`Chain ID`, `Secondary Structure`, `Element Symbol`, `Sequence ID`, `Hydrophobicity`, `Uncertainty`), and **Canvas background** (`White`, `Editorial`, `Charcoal`).
   - Enable **pLDDT confidence mode** explicitly when inspecting AlphaFold or predicted structures storing `0–100` confidence values in the B-factor column.
   - Frame your view interactively and use **Reset camera** if needed before capture.
3. Under **Publication figure export**, choose a journal column size (`85 x 64 mm`, `114 x 86 mm`, `174 x 131 mm`, or `85 x 85 mm`), resolution (`300 DPI` or `600 DPI`), and format (`PNG` with injected `pHYs` DPI metadata or RGB/RGBA Baseline `TIFF 6.0` PackBits), then export.

### C. Variant QC (`?module=vcf`)
1. Drop a `.vcf` or `.vcf.gz` file (or click **Load sample VCF** to inspect a built-in VCFv4.2 multi-chromosome test file immediately).
2. Confirm plain vs. gzip stream mode and run analysis.
3. Review **PASS** counts, variant class composition (`SNV`, `MNV`, `Insertion`, `Deletion`, `Symbolic`, `Complex` including unnormalized common-anchor alleles), canonical biallelic `Ti/Tv` ratio (~`2.0–2.1` WGS, ~`2.8–3.3` exome sanity baseline), `FILTER` distributions, contig counts, `QUAL` statistics, and the first `100` preview records, then export `.vcf-qc.json` or `.vcf-qc.csv`.

### D. Pairwise Sequence Alignment (`?module=align`)
1. Paste raw sequences or single-entry FASTA blocks (`>header` lines are stripped automatically) into **Query** and **Target** (multi-FASTA blocks in one box are rejected to prevent silent concatenation).
2. Pick **Algorithm mode**:
   - **Global (Needleman-Wunsch):** full-length comparisons across homologous domains or transcripts.
   - **Local (Smith-Waterman):** locating conserved motifs or catalytic cores inside longer sequences.
   - **Semi-global:** overlap or construct verification (e.g., primer-amplicon or insert-vector junctions) with zero end-gap penalties.
3. Pick **Nucleotide** (custom Match/Mismatch; `U -> T`, `N = 0`) or **Protein (BLOSUM62)** (`U -> C`, `O -> K`) and adjust `Gap open` / `Gap extend` penalties (total affine gap cost for $k \ge 1$ positions is `-(gap_open + k * gap_extend)`). Watch the live cell counter stay within `4,000,000` cells, click **Run alignment**, inspect the wrapped track, and export **Aligned FASTA** or **JSON**.

---

## 4. Why Gadriel created Borbor

In day-to-day molecular biology and bioinformatics work, small sanity checks create unnecessary friction. When you pull fresh FASTQ reads off a sequencer, inspect an AlphaFold or PDB structure, check a VCF file for anomalous `Ti/Tv` or filter headers, or align two cloning constructs to confirm a junction, the typical choices are inconvenient: upload sensitive or pre-publication data to third-party servers, hit login or quota walls, or spin up a command-line pipeline just to answer a 30-second question.

[**Gadriel Borbor Gargard**](https://gadrielgargard.com) built Borbor to replace guesswork and remote uploads with an immediate, reproducible benchside lab inside the browser — fast enough for multi-hundred-megabyte files via streaming WebAssembly, transparent enough to report every formula and denominator it uses, and strict enough never to invent biological annotations or clinical claims that the file itself does not support.

---

## 5. Commands and technicals to know

### Prerequisites

- **Rust** toolchain (`stable`, target `wasm32-unknown-unknown`, components `rustfmt`, `clippy`)
- **wasm-pack** (`>= 0.13`)
- **Node.js** (`>= 20`, tested on Node 22/24) and **npm**

### Build &amp; Development Commands

```bash
# 1. Compile crates/bio-wasm -> web/src/wasm/pkg and strip wasm-pack's inner .gitignore
npm run build:wasm

# 2. Start local dev server (hot-reload UI + local Wasm Workers)
npm --prefix web run dev

# 3. Full production build (Wasm + Vite bundle + <= 25 MiB asset verification)
npm run build:pages

# 4. Preview production bundle locally
npm --prefix web run preview
```

### Verification &amp; Security Audit Suite

```bash
# Rust checks & security advisory audit
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
cargo check -p bio-wasm --target wasm32-unknown-unknown
cargo audit

# Frontend typecheck, lint, production build & dependency audit
npm --prefix web run typecheck
npm --prefix web run lint
npm --prefix web audit --audit-level=high
npm --prefix web run build
node scripts/check-assets.mjs
```

### Architecture &amp; Guardrails

- `crates/bio-core`: Zero-bloat Rust scientific core (`fastx`, `structure`, `vcf`, `align`, `figure`) with only `pdbtbx`, `serde`, and `thiserror`.
- `crates/bio-wasm`: Thin `wasm-bindgen` + `serde-wasm-bindgen` (`json_compatible()`) wrapper compiling to `web/src/wasm/pkg/bio_wasm_bg.wasm` (`685,707` bytes; `192.67 kB` gzipped).
- `web/`: React 19 + TypeScript + Vite SPA keeping all 4 Studio panels mounted concurrently with dedicated Web Workers (`fastx.worker.ts`, `structure.worker.ts`, `vcf.worker.ts`, `align.worker.ts`).
- **Operational Ceilings:** `2 GiB` decompressed stream limit on `.fastq.gz` / `.vcf.gz`, `4,000,000`-cell DP matrix safety cap for pairwise alignment, `25,000,000`-pixel ceiling on TIFF figure encoding, and `< 25 MiB` per static asset in `web/dist`.

---

## 6. References, license, and contributing

### Scientific &amp; Open-Source Foundations

- Gotoh, O. (1982). *An improved algorithm for matching biological sequences.* Journal of Molecular Biology, 162(3), 705–708.
- Henikoff, S., &amp; Henikoff, J. G. (1992). *Amino acid substitution matrices from protein blocks.* PNAS, 89(22), 10915–10919 (`BLOSUM62`).
- Sehnal, D., et al. (2021). *Mol\* Viewer: modern web app for 3D visualization and analysis of large biomolecular structures.* Nucleic Acids Research, 49(W1), W431–W437.
- [`pdbtbx`](https://crates.io/crates/pdbtbx) — Rust PDB / mmCIF parser (`crates/bio-core`).
- VCFv4.2 / v4.3 / v4.4 &amp; SAM/FASTQ specifications (GA4GH / HTS specifications).

### License, Attribution &amp; Author

Copyright 2026 **Gadriel Borbor Gargard** ([gadrielgargard.com](https://gadrielgargard.com) · [X `@gadrielgargard7`](https://x.com/gadrielgargard7)).

Borbor is licensed under the **Apache License, Version 2.0** ([LICENSE](LICENSE)). Any redistribution, modification, derivative work, or publication incorporating this software or substantial portions of it must retain the copyright notice and attribution in [NOTICE](NOTICE) crediting **Gadriel Borbor Gargard**.

```bibtex
@software{gargard2026borbor,
  author  = {Gadriel Borbor Gargard},
  title   = {Borbor: Local-First Bioinformatics and Structural Biology Workbench},
  year    = {2026},
  url     = {https://borbor.gadrielgargard.com},
  license = {Apache-2.0}
}
```

### Contributing

External contributions are welcomed through GitHub forks and pull requests targeting `main`. Automated CI checks (`Repository Hygiene`, `Rust & Wasm Checks`, and `Frontend & Bundle Verification`) run on every PR with read-only permissions, and manual review by [`@gadrielgargard7`](https://github.com/gadrielgargard7) is required before any changes merge into `main`. See [CONTRIBUTING.md](CONTRIBUTING.md) for details.
