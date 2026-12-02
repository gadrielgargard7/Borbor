# Bug Report - Borbor - 2026-12-02

## Summary
- Critical: 0 open, 0 fixed
- Intermediate: 0 open, 4 fixed
- Normal: 0 open, 3 fixed

## 🔴 Critical
None identified.

## 🟡 Intermediate
None open.

## 🟢 Normal
None open.

## ✅ Resolved

### BUG-001: Non-ASCII bytes inside FASTQ sequence or quality lines shift length accounting - Fixed 2026-12-02
- **File:** crates/bio-core/src/fastx/parser.rs:124-146
- **Issue:** When `b > 127` was encountered in `push_chunk`, the loop emitted `NonAsciiInput` and executed `continue`, bypassing `step_fastq(b)`.
- **Resolution:** Removed the early `continue` so `step_fasta(b)` / `step_fastq(b)` still accounts for invalid sequence/quality bytes and preserves `current_seq_len` / `current_qual_len`. Added `fastq_non_ascii_preserves_length_accounting` test.

### BUG-002: Structure chain, water, and ligand counts only inspect Model 1 while totals count all models - Fixed 2026-12-02
- **File:** crates/bio-core/src/structure/parser.rs:183-214
- **Issue:** `chains`, `water_residue_count`, and `ligands` only inspected `pdb.models().next()`, while `atom_count` and `residue_count` summed all models.
- **Resolution:** Aggregated `chains`, `water_residue_count`, and `ligands` across all `pdb.models()` and asserted `sum(chains[*].atom_count) == atom_count` in `structure_tests.rs`.

### BUG-003: Indented or non-`HELX_` mmCIF `_struct_conf` rows are missed - Fixed 2026-12-02
- **File:** crates/bio-core/src/structure/parser.rs:319-321
- **Issue:** `extract_secondary_structure` checked `l.starts_with("HELX_")`, missing indented rows and other `_struct_conf` types.
- **Resolution:** Switched to `count_cif_loop_rows(text, "_struct_conf.")` and added `mmcif_indented_struct_conf_detected` test.

### BUG-004: Switching Studio tabs unmounts active panel and terminates running Worker jobs - Fixed 2026-12-02
- **File:** web/src/pages/StudioPage.tsx:58-60
- **Issue:** Conditional rendering unmounted the inactive Studio tab, terminating its active Web Worker.
- **Resolution:** Kept both `SequenceQcPanel` and `StructurePanel` mounted and toggled visibility via CSS `display`.

### BUG-005: Large structure warning (> 15 MiB) does not gate parsing behind user confirmation - Fixed 2026-12-02
- **File:** web/src/components/studio/StructurePanel.tsx:214-219
- **Issue:** Files > 15 MiB showed a passive warning without requiring explicit confirmation.
- **Resolution:** Added `largeConfirmed` checkbox gating `Analyze and render` when `file.size > 15 MiB`.

### BUG-006: `SequenceQcPanel.clearSession` leaves `formatOverride`, `assemblyMode`, and `alphabetOverride` dirty - Fixed 2026-12-02
- **File:** web/src/components/studio/SequenceQcPanel.tsx:161-175
- **Issue:** `clearSession()` did not reset analysis option state.
- **Resolution:** Reset `formatOverride`, `compressed`, `assemblyMode`, and `alphabetOverride` to defaults in `clearSession()`.

### BUG-007: Measurements bento rows are aligned flat rather than vertically staggered - Fixed 2026-12-02
- **File:** web/src/styles/landing.css:431-458
- **Issue:** `.meas-row-1` and `.meas-row-2` rendered flat on desktop instead of staggered.
- **Resolution:** Added desktop-only (`@media (min-width: 1200px)`) staggered `margin-top` offsets.
