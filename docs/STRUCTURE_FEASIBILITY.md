# Experiment B: Structural Parser Feasibility Report (WP-6)

## Candidate Evaluated
`pdbtbx` v0.12.0 (MIT License)

## Empirical Findings
1. **`wasm32-unknown-unknown` Compilation**:
   - Compiles cleanly with `default-features = false, features = ["compression"]`.
   - `default-features` pulls in `rayon` and `rstar`, which are unnecessary for Phase 0 single-threaded Wasm.
   - Disabling `compression` (`default-features = false` alone) fails to compile in `pdbtbx` 0.12.0 due to an upstream missing `#[cfg(feature = "compression")]` gate on `open_gz` / `save_*_gz`.
2. **In-Memory Parsing (`PDB` & `mmCIF`)**:
   - `ReadOptions::new().set_format(...).set_level(StrictnessLevel::Loose).read_raw(BufReader::new(bytes))` parses both PDB and PDBx/mmCIF from in-memory byte slices without filesystem access.
   - `StrictnessLevel::Loose` is required so non-fatal header/model warnings (e.g., short `HEADER` lines or multi-model atom count differences) are returned as warnings rather than fatal errors.
3. **Metadata Coverage**:
   - **Supported by `pdbtbx`**: models, chains, residues, conformers, alternate locations (`conformer.alternative_location()`), atoms, elements, coordinates, occupancy, B-factor, hetero flag, water (`HOH`), ligands, and raw `REMARK` lines (including `REMARK 465`).
   - **Not exposed as structured fields by `pdbtbx` 0.12.0**: PDB `HELIX`/`SHEET` records and mmCIF `_struct_conf` / `_pdbx_unobs_or_zero_occ_residues` categories.
   - **Mitigation**: `bio-core` supplements `pdbtbx` with a conservative text-record scanner for explicit `HELIX`/`SHEET`/`_struct_conf`/`_pdbx_unobs_or_zero_occ_residues` annotations, and reports `not_provided` / `not_assessed` when absent.
