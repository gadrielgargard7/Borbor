# Borbor

## 1. Borbor

**Borbor** ([borbor.gadrielgargard.com](https://borbor.gadrielgargard.com)) is an open-source, browser-based molecular biology and structural workbench built by [**Gadriel Borbor Gargard**](https://gadrielgargard.com). It brings routine sequence quality control, variant auditing, pairwise sequence alignment, 3D macromolecular inspection, and publication-grade figure export into a single static web application.

Every parser, scoring matrix, and image encoder runs locally inside your browser using compiled Rust (`bio-core` + WebAssembly) and dedicated background workers. **Your sequences, variant calls, and structural coordinates never leave your computer.** There are no login walls, upload queues, or remote compute servers handling your experimental data.

---

## 2. What the lab does

Borbor focuses on the four everyday analytical checks molecular and structural biologists perform before downstream pipelines, cloning, structural modeling, or manuscript submission:

1. **Sequence QC (`FASTA`, `FASTQ`, `.fastq.gz` / `.fq.gz`)**
   - Streams uncompressed and gzipped sequence files incrementally in chunks (`2 GiB` decompressed safety ceiling).
   - Computes sequence/read totals, total base or amino-acid counts, length distributions (min, max, mean, median, IQR, P90, 20-bin histogram), canonical GC% (`A/C/G/T/U` denominator excluding `N` and IUPAC ambiguities), and optional contiguity metrics (`N50`, `L50`, contig counts).
   - Profiles `Phred+33` base qualities (`Q = ASCII - 33`), base-weighted `Q20`/`Q30` percentages, and per-cycle mean/median/IQR quality curves, while flagging scores `> Q42` (possible Phred+64 legacy inputs), non-ASCII bytes, and sequence/quality length mismatches.

2. **3D Structure Inspection & Journal Figure Export (`PDB`, `mmCIF`)**
   - Extracts model, chain, residue, atom, hetero-ligand, water (`HOH`/`DOD`/`WAT`), and alternate-location (`altLoc`) inventories alongside element counts and raw occupancy / B-factor distributions.
   - Distinguishes raw crystallographic B-factors from AlphaFold confidence scores (raw by default; explicit `pLDDT` mode when selected) and leaves missing residues unassumed when `REMARK 465` / `_pdbx_unobs_or_zero_occ_residues` records are absent.
   - Pairs inventory tables with an interactive local **Mol\*** 3D canvas supporting representation presets, color schemes, camera snapshots, and **Scopus / journal-compliant figure export** (`85 mm`, `114 mm`, `174 mm`, `85 x 85 mm` at `300 DPI` or `600 DPI` in `PNG` with `pHYs` DPI metadata, Baseline `TIFF 6.0` PackBits, or vector `SVG`).

3. **Variant QC (`VCF 4.2` / `4.3` / `4.4` and `.vcf.gz`)**
   - Streams plain and gzip-compressed VCFs cleanly across chunk boundaries, checking `#CHROM` and `FORMAT` headers and validating sample lists.
   - Classifies variants (`SNV`, `MNV`, `Insertion`, `Deletion`, `Symbolic`, `Complex`) including unnormalized common-anchor alleles, computes canonical biallelic `A/C/G/T` `Ti/Tv` ratio, summarizes `FILTER` tags and per-contig record distributions, summarizes `QUAL` statistics, and previews the first 100 variant records.
   - Strictly avoids clinical diagnosis, pathogenicity prediction, or ACMG claims.

4. **Pairwise Sequence Alignment (`DNA` / `RNA` & `Protein`)**
   - Computes exact **Gotoh three-matrix affine-gap dynamic programming** across `Global` (Needleman-Wunsch), `Local` (Smith-Waterman), and `Semi-global` (free end gaps) modes.
   - Supports customizable DNA/RNA match/mismatch scoring (`U` normalized to `T`, `N` neutral `0`) and the full symmetric 24-symbol NCBI `BLOSUM62` protein matrix (`A..V, B, Z, X, *`; selenocysteine `U -> C`, pyrrolysine `O -> K`), enforcing a `4,000,000`-cell DP memory budget.

---

## 3. How to use the lab

Open **Borbor Studio** (`/studio`) on a desktop browser (a desktop monitor is strongly recommended for the 3D viewport, sequence tracks, and side-by-side summary tables). Select one of the four module tabs:

### A. Sequence QC (`?module=sequence`)
1. Drop or browse a `.fasta`, `.fa`, `.fna`, `.faa`, `.fastq`, `.fq`, or `.fastq.gz` file. Borbor inspects initial bytes and warns if the file extension disagrees with the header (`>` vs `@` vs gzip magic bytes).
2. Confirm **Format** (`FASTQ` / `FASTA`) and **Gzip stream** if compressed.
3. For assemblies (`FASTA`), enable **Assembly mode (N50/L50)** when evaluating contigs or scaffolds, and leave **Alphabet** on `Auto` unless forcing `Nucleotide` or `Protein` validation.
4. Click **Run QC**. Once finished, review summary cards, base composition, length/quality SVG charts, and warnings, then export:
   - **JSON / CSV** provenance reports (containing exact parameters, timestamps, and denominators), or
   - **SVG / PNG / TIFF** journal-sized copies of any generated QC plot (`300 DPI` / `600 DPI`).

### B. 3D Structure Inspection & Figure Export (`?module=structure`)
1. Select a `.pdb`, `.ent`, `.cif`, or `.mmcif` coordinate file (files `> 15 MiB` prompt for explicit confirmation before parsing in browser memory).
2. Inspect the structural inventory alongside the interactive **Mol\*** 3D viewport:
   - Use **Representation preset** (`Polymer & Ligand`, `Cartoon`, `Molecular Surface`, `Atomic Detail`, `Illustrative`), **Color scheme** (`Chain ID`, `Secondary Structure`, `Element Symbol`, `Sequence ID`, `Hydrophobicity`, `Uncertainty`), and **Canvas background** (`White`, `Editorial`, `Charcoal`).
   - Enable the explicit **pLDDT confidence mode** toggle only when loading AlphaFold / predicted structures storing `pLDDT` (`0–100`) in the B-factor column.
   - Adjust orientation/zoom cleanly; use **Reset camera** if needed before capture.
3. Under **Publication figure export**, select your journal column width (`85 mm` single, `114 mm` 1.5-col, `174 mm` double, or `85 x 85 mm` square), resolution (`300 DPI` print standard or `600 DPI` line/high-detail print), and format (`PNG` with embedded `pHYs` DPI chunk or Baseline `TIFF` PackBits RGB), then export.

### C. Variant QC (`?module=vcf`)
1. Drop a `.vcf` or `.vcf.gz` file (or click **Load sample VCF** to test the workflow immediately).
2. Confirm plain vs. gzip stream and run analysis.
3. Check **PASS** counts, variant class balance (`SNVs`, `MNVs`, indels, symbolic calls), canonical biallelic `Ti/Tv` ratio (useful as an immediate sanity check on capture/WGS callsets — ~2.0–2.1 WGS, ~2.8–3.3 exome), `FILTER` distributions, and chromosome counts, then export `.vcf-qc.json` or `.vcf-qc.csv`.

### D. Pairwise Alignment (`?module=align`)
1. Paste raw sequences or single-entry FASTA blocks (`>header` lines are stripped automatically) into **Query** and **Target**. Multi-FASTA blocks in a single box are rejected explicitly to avoid accidental concatenation.
2. Pick **Algorithm mode**:
   - **Global** when comparing full-length homologous domains or transcripts of comparable length.
   - **Local** when hunting conserved domains or motifs inside longer flanking sequences.
   - **Semi-global** when checking overlap/insertions inside an amplicon, primer-vector construct, or sequencing read without penalizing end overhangs.
3. Choose **Nucleotide** (Match/Mismatch) or **Protein (BLOSUM62)** and set `Gap open` / `Gap extend` penalties (total affine gap cost for length $k \ge 1$ is `-(gap_open + k * gap_extend)`). Watch the live cell counter stay within `4,000,000` cells, click **Run alignment**, inspect the wrapped (`|`, `:`, `.`) track, and export **Aligned FASTA** or **JSON**.

---

## 4. Why Gadriel created Borbor

In day-to-day molecular biology and bioinformatics work, small sanity checks create surprising friction. When you pull fresh FASTQ reads off a sequencer, inspect an AlphaFold or PDB crystal coordinate, check a VCF table for anomalous Ts/Tv or missing filter headers, or align two cloning constructs to confirm a junction, the usual options are inconvenient: upload sensitive or pre-publication data to third-party web servers, fight login/quota paywalls, or boot a full command-line environment just to answer a 30-second question.

**Gadriel Borbor Gargard** built Borbor to replace guesswork and remote uploads with an immediate, reproducible benchside lab inside the browser — fast enough for multi-hundred-megabyte files via streaming WebAssembly, transparent enough to show every formula and denominator it uses, and strict enough never to hallucinate annotations or clinical interpretations that the file itself does not support.

---

## 5. Commands and technicals to know

### Prerequisites

- **Rust** toolchain (`stable`, target `wasm32-unknown-unknown`, components `rustfmt`, `clippy`)
- **wasm-pack** (`>= 0.13`)
- **Node.js** (`>= 20`, tested on Node 22/24) and **npm**

### Build & Development Commands

```bash
# 1. Compile crates/bio-wasm -> web/src/wasm/pkg and remove wasm-pack's inner .gitignore
npm run build:wasm

# 2. Run local dev server (hot-reload UI + local Wasm Workers)
npm --prefix web run dev

# 3. Full production build (Wasm + Vite bundle + <= 25 MiB asset verification)
npm run build:pages

# 4. Preview production bundle locally
npm --prefix web run preview
```

### Verification & Audit Suite

```bash
# Rust checks & security advisory audit
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
cargo check -p bio-wasm --target wasm32-unknown-unknown
cargo audit

# Frontend checks, production build, and dependency security audit
npm --prefix web run typecheck
npm --prefix web run lint
npm --prefix web audit --audit-level=high
npm --prefix web run build
node scripts/check-assets.mjs
```

### Technical Architecture Notes

- **Workspace Layout:**
  - `crates/bio-core`: Pure-Rust scientific algorithms (`fastx`, `structure`, `vcf`, `align`, `figure`) with zero browser assumptions.
  - `crates/bio-wasm`: Thin `wasm-bindgen` + `serde-wasm-bindgen` (`json_compatible()`) wrapper exported to `web/src/wasm/pkg/`.
  - `web/`: React + TypeScript + Vite SPA keeping all four Studio tabs mounted cleanly with dedicated Web Workers (`fastx.worker.ts`, `structure.worker.ts`, `vcf.worker.ts`, `align.worker.ts`) and Mol* 3D visualization.
- **Safety Ceilings:**
  - Compressed stream guard: `2 GiB` decompressed stream limit on gzipped FASTQ and VCF streams.
  - Sequence alignment DP ceiling: `4,000,000` matrix cells (`query_len * target_len`).
  - Raster figure ceiling: `25,000,000` pixels per PNG/TIFF render (`300` or `600 DPI`).
  - Static asset budget: Every file in `web/dist` is enforced `< 25 MiB` for edge static hosting.

---

## 6. References, license, and contributing

### Scientific & Open-Source Foundations

- Gotoh, O. (1982). *An improved algorithm for matching biological sequences.* Journal of Molecular Biology, 162(3), 705–708. (Three-state affine-gap recurrence implemented in `bio-core::align`.)
- Henikoff, S., & Henikoff, J. G. (1992). *Amino acid substitution matrices from protein blocks.* PNAS, 89(22), 10915–10919. (Standard NCBI 24-symbol `BLOSUM62` matrix.)
- Sehnal, D., et al. (2021). *Mol\* Viewer: modern web app for 3D visualization and analysis of large biomolecular structures.* Nucleic Acids Research, 49(W1), W431–W437.
- `pdbtbx` — Rust crystallographic/mmCIF structure parser (`crates/bio-core`).
- VCFv4.2 / v4.3 / v4.4 & SAM/FASTQ specifications (GA4GH / HTS specifications).

### License & Required Attribution

Copyright 2026 **Gadriel Borbor Gargard**.

Borbor is licensed under the **Apache License, Version 2.0** ([LICENSE](LICENSE)). Any redistribution, modification, derivative work, or publication incorporating this software or substantial portions of it must retain the copyright notice and attribution in [NOTICE](NOTICE) crediting **Gadriel Borbor Gargard**.

```bibtex
@software{gargard2026borbor,
  author  = {Gadriel Borbor Gargard},
  title   = {Borbor: Local-First Bioinformatics and Structural Biology Workbench},
  year    = {2026},
  url     = {https://github.com/gadrielgargard7/Borbor},
  license = {Apache-2.0}
}
```

### Contributing

External contributions are welcomed through GitHub forks and pull requests targeting `main`. Automated CI checks (`Repository Hygiene`, `Rust & Wasm Checks`, and `Frontend & Bundle Verification`) run on every PR with read-only repository permissions, and manual review by `@gadrielgargard7` is required before any changes merge into `main`. See [CONTRIBUTING.md](CONTRIBUTING.md) for details.
