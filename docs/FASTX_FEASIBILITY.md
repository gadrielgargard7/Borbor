# Experiment A: FASTX Library Feasibility Report (WP-2)

## Candidates Evaluated
1. `needletail` v0.7.4 (`default-features = false`)
2. `noodles-fasta` v0.69.0 & `noodles-fastq` v0.24.0

## Empirical Findings

| Criterion | `needletail` v0.7.4 | `noodles-fasta` v0.69.0 / `noodles-fastq` v0.24.0 |
|---|---|---|
| `wasm32-unknown-unknown` check | Compiles (`buffer-redux`, `bytecount`, `memchr`) | Compiles, but `noodles-fasta` pulls in `noodles-bgzf` -> `rayon` + `crossbeam` |
| Push-chunk (`&[u8]`) state machine | No — requires synchronous `std::io::Read` | No — requires synchronous `std::io::BufRead` |
| Multiline FASTQ (`@id\nACGT\nTGCA\n+\nIIII\nJJJJ\n`) | **Failed**: `ParseError { kind: InvalidSeparator, msg: "Expected '+' separator but found 'T" }` | **Failed**: `Err(Custom { kind: InvalidData, error: "invalid description prefix" })` |
| Arbitrary chunk boundaries | Requires custom buffering adapter | Requires custom buffering adapter |

## Decision
Neither `needletail` v0.7.4 nor `noodles-fastq` v0.24.0 supports multiline FASTQ records, and both require synchronous `Read`/`BufRead` traits rather than a push-chunk state machine for browser `ReadableStream` chunks.

Therefore, `bio-core` implements a **dedicated, pure-Rust, state-machine incremental FASTA/FASTQ parser** (`FastxSession`) with:
- True `push_chunk(&mut self, bytes: &[u8])` and `finish(self)` semantics.
- Full support for multiline FASTA and multiline FASTQ (tracking sequence length to delimit quality bytes, never splitting on `@`).
- Arbitrary chunk boundaries (tested down to 1-byte chunks) and `LF`/`CRLF` line endings.
- Zero external parser dependencies, minimal Wasm binary footprint, and exact byte/line/record error reporting.
