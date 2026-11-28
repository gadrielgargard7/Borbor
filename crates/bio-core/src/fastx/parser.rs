use crate::error::{BioError, ErrorCode};
use crate::fastx::stats::{
    AlphabetOverride, FastxConfig, FastxFormat, FastxReport, LengthAccumulator, MethodologyInfo,
    NucleotideComposition, ProgressSnapshot, ProteinComposition, QualityAccumulator,
    SequenceAlphabet,
};
use crate::ENGINE_VERSION;
use std::collections::BTreeMap;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum FastaState {
    Start,
    Header,
    Sequence,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum FastqState {
    Start,
    Header,
    Sequence,
    PlusLine,
    Quality,
    QualityTrailing,
}

pub struct FastxSession {
    config: FastxConfig,
    bytes_processed: u64,
    line_number: u64,
    at_line_start: bool,
    records_processed: u64,
    invalid_records: u64,
    bases_processed: u64,
    truncated_record_detected: bool,
    warnings: Vec<BioError>,

    // Per-record tracking
    current_header_len: u64,
    current_seq_len: u64,
    current_qual_len: u64,

    // Parser states
    fasta_state: FastaState,
    fastq_state: FastqState,

    // Accumulators
    lengths: LengthAccumulator,
    quality: Option<QualityAccumulator>,
    // Raw ASCII letter counts [A..Z] + other
    letter_counts: [u64; 26],
    invalid_seq_chars: u64,
    non_ascii_warned: bool,
    suspicious_phred_warned: bool,
    cancelled: bool,
}

impl FastxSession {
    pub fn new(config: FastxConfig) -> Self {
        let quality = match config.format {
            FastxFormat::Fastq => Some(QualityAccumulator::new(config.max_per_cycle_positions)),
            FastxFormat::Fasta => None,
        };
        let lengths =
            LengthAccumulator::new(config.format == FastxFormat::Fasta && config.assembly_mode);
        Self {
            config,
            bytes_processed: 0,
            line_number: 1,
            at_line_start: true,
            records_processed: 0,
            invalid_records: 0,
            bases_processed: 0,
            truncated_record_detected: false,
            warnings: Vec::new(),
            current_header_len: 0,
            current_seq_len: 0,
            current_qual_len: 0,
            fasta_state: FastaState::Start,
            fastq_state: FastqState::Start,
            lengths,
            quality,
            letter_counts: [0; 26],
            invalid_seq_chars: 0,
            non_ascii_warned: false,
            suspicious_phred_warned: false,
            cancelled: false,
        }
    }

    pub fn cancel(&mut self) {
        self.cancelled = true;
    }

    pub fn progress(&self) -> ProgressSnapshot {
        ProgressSnapshot {
            bytes_processed: self.bytes_processed,
            records_processed: self.records_processed,
            bases_processed: self.bases_processed,
            warnings_count: self.warnings.len() as u64,
        }
    }

    pub fn push_chunk(&mut self, bytes: &[u8]) -> Result<ProgressSnapshot, BioError> {
        if self.cancelled {
            return Err(BioError::new(ErrorCode::Cancelled, "Analysis cancelled"));
        }

        for &b in bytes {
            self.bytes_processed += 1;
            if b > 127 {
                if !self.non_ascii_warned {
                    self.non_ascii_warned = true;
                    self.push_warning(
                        BioError::warning(
                            ErrorCode::NonAsciiInput,
                            "Non-ASCII byte encountered in input",
                        )
                        .with_location(
                            Some(self.records_processed),
                            Some(self.line_number),
                            Some(self.bytes_processed),
                        ),
                    );
                }
                if b == b'\n' {
                    self.line_number += 1;
                    self.at_line_start = true;
                } else {
                    self.at_line_start = false;
                }
                continue;
            }

            match self.config.format {
                FastxFormat::Fasta => self.step_fasta(b)?,
                FastxFormat::Fastq => self.step_fastq(b)?,
            }

            if b == b'\n' {
                self.line_number += 1;
                self.at_line_start = true;
            } else {
                self.at_line_start = false;
            }
        }

        Ok(self.progress())
    }

    fn step_fasta(&mut self, b: u8) -> Result<(), BioError> {
        if b == b'\r' {
            return Ok(());
        }
        match self.fasta_state {
            FastaState::Start => {
                if b == b'\n' || b == b' ' || b == b'\t' {
                    return Ok(());
                }
                if b == b'>' {
                    self.fasta_state = FastaState::Header;
                    self.current_header_len = 0;
                    self.current_seq_len = 0;
                    Ok(())
                } else {
                    Err(BioError::new(
                        ErrorCode::InvalidHeader,
                        format!(
                            "Expected '>' at start of FASTA record, found '{}'",
                            b as char
                        ),
                    )
                    .with_location(
                        Some(self.records_processed),
                        Some(self.line_number),
                        Some(self.bytes_processed),
                    ))
                }
            }
            FastaState::Header => {
                if b == b'\n' {
                    if self.current_header_len == 0 {
                        self.push_warning(
                            BioError::warning(ErrorCode::InvalidHeader, "Empty FASTA header")
                                .with_location(
                                    Some(self.records_processed),
                                    Some(self.line_number),
                                    Some(self.bytes_processed),
                                ),
                        );
                    }
                    self.fasta_state = FastaState::Sequence;
                } else {
                    self.current_header_len += 1;
                }
                Ok(())
            }
            FastaState::Sequence => {
                if b == b'>' && self.at_line_start {
                    self.finalize_fasta_record();
                    self.fasta_state = FastaState::Header;
                    self.current_header_len = 0;
                    self.current_seq_len = 0;
                    return Ok(());
                }
                if b == b'\n' || b == b' ' || b == b'\t' {
                    return Ok(());
                }
                self.record_seq_byte(b);
                self.current_seq_len += 1;
                Ok(())
            }
        }
    }

    fn finalize_fasta_record(&mut self) {
        self.records_processed += 1;
        if self.current_seq_len == 0 {
            self.invalid_records += 1;
            self.push_warning(
                BioError::warning(ErrorCode::InvalidSequence, "Empty FASTA sequence record")
                    .with_location(
                        Some(self.records_processed - 1),
                        Some(self.line_number),
                        Some(self.bytes_processed),
                    ),
            );
        }
        self.lengths.push(self.current_seq_len);
    }

    fn step_fastq(&mut self, b: u8) -> Result<(), BioError> {
        if b == b'\r' {
            return Ok(());
        }
        match self.fastq_state {
            FastqState::Start => {
                if b == b'\n' || b == b' ' || b == b'\t' {
                    return Ok(());
                }
                if b == b'@' {
                    self.fastq_state = FastqState::Header;
                    self.current_header_len = 0;
                    self.current_seq_len = 0;
                    self.current_qual_len = 0;
                    Ok(())
                } else {
                    Err(BioError::new(
                        ErrorCode::InvalidHeader,
                        format!(
                            "Expected '@' at start of FASTQ record, found '{}'",
                            b as char
                        ),
                    )
                    .with_location(
                        Some(self.records_processed),
                        Some(self.line_number),
                        Some(self.bytes_processed),
                    ))
                }
            }
            FastqState::Header => {
                if b == b'\n' {
                    if self.current_header_len == 0 {
                        self.push_warning(
                            BioError::warning(ErrorCode::InvalidHeader, "Empty FASTQ header")
                                .with_location(
                                    Some(self.records_processed),
                                    Some(self.line_number),
                                    Some(self.bytes_processed),
                                ),
                        );
                    }
                    self.fastq_state = FastqState::Sequence;
                } else {
                    self.current_header_len += 1;
                }
                Ok(())
            }
            FastqState::Sequence => {
                if b == b'+' && self.at_line_start {
                    self.fastq_state = FastqState::PlusLine;
                    return Ok(());
                }
                if b == b'\n' || b == b' ' || b == b'\t' {
                    return Ok(());
                }
                self.record_seq_byte(b);
                self.current_seq_len += 1;
                Ok(())
            }
            FastqState::PlusLine => {
                if b == b'\n' {
                    if self.current_seq_len == 0 {
                        // Empty read with empty quality
                        self.records_processed += 1;
                        self.invalid_records += 1;
                        self.lengths.push(0);
                        self.push_warning(
                            BioError::warning(
                                ErrorCode::InvalidSequence,
                                "Empty FASTQ sequence record",
                            )
                            .with_location(
                                Some(self.records_processed - 1),
                                Some(self.line_number),
                                Some(self.bytes_processed),
                            ),
                        );
                        self.fastq_state = FastqState::QualityTrailing;
                    } else {
                        self.fastq_state = FastqState::Quality;
                    }
                }
                Ok(())
            }
            FastqState::Quality => {
                if b == b'\n' {
                    return Ok(());
                }
                let cycle_idx = self.current_qual_len as usize;
                if let Some(ref mut qacc) = self.quality {
                    match qacc.push(cycle_idx, b) {
                        Ok(suspicious) => {
                            if suspicious && !self.suspicious_phred_warned {
                                self.suspicious_phred_warned = true;
                                self.push_warning(
                                    BioError::warning(
                                        ErrorCode::UnsupportedQualityEncoding,
                                        "Quality score > Q42 detected; verify input is Phred+33 (not Phred+64)",
                                    )
                                    .with_location(Some(self.records_processed), Some(self.line_number), Some(self.bytes_processed)),
                                );
                            }
                        }
                        Err(()) => {
                            self.push_warning(
                                BioError::warning(
                                    ErrorCode::InvalidQualityByte,
                                    format!("Invalid Phred+33 byte value {}", b),
                                )
                                .with_location(
                                    Some(self.records_processed),
                                    Some(self.line_number),
                                    Some(self.bytes_processed),
                                ),
                            );
                        }
                    }
                }
                self.current_qual_len += 1;
                if self.current_qual_len == self.current_seq_len {
                    self.records_processed += 1;
                    self.lengths.push(self.current_seq_len);
                    self.fastq_state = FastqState::QualityTrailing;
                }
                Ok(())
            }
            FastqState::QualityTrailing => {
                if b == b'\n' {
                    self.fastq_state = FastqState::Start;
                    Ok(())
                } else {
                    self.invalid_records += 1;
                    Err(BioError::new(
                        ErrorCode::QualityLengthMismatch,
                        "Quality string is longer than sequence",
                    )
                    .with_location(
                        Some(self.records_processed.saturating_sub(1)),
                        Some(self.line_number),
                        Some(self.bytes_processed),
                    ))
                }
            }
        }
    }

    fn record_seq_byte(&mut self, b: u8) {
        self.bases_processed += 1;
        let upper = b.to_ascii_uppercase();
        if upper.is_ascii_uppercase() {
            self.letter_counts[(upper - b'A') as usize] += 1;
        } else {
            self.invalid_seq_chars += 1;
        }
    }

    fn push_warning(&mut self, err: BioError) {
        // Bound stored warnings to avoid unbounded memory on corrupt files.
        if self.warnings.len() < 200 {
            self.warnings.push(err);
        }
    }

    pub fn finish(mut self) -> Result<FastxReport, BioError> {
        if self.cancelled {
            return Err(BioError::new(ErrorCode::Cancelled, "Analysis cancelled"));
        }
        if self.bytes_processed == 0 {
            return Err(BioError::new(ErrorCode::EmptyInput, "Input file is empty"));
        }

        match self.config.format {
            FastxFormat::Fasta => match self.fasta_state {
                FastaState::Start => {
                    if self.records_processed == 0 {
                        return Err(BioError::new(
                            ErrorCode::EmptyInput,
                            "No FASTA records found",
                        ));
                    }
                }
                FastaState::Header => {
                    self.truncated_record_detected = true;
                    return Err(BioError::new(
                        ErrorCode::TruncatedRecord,
                        "Truncated FASTA record in header",
                    )
                    .with_location(
                        Some(self.records_processed),
                        Some(self.line_number),
                        Some(self.bytes_processed),
                    ));
                }
                FastaState::Sequence => {
                    self.finalize_fasta_record();
                }
            },
            FastxFormat::Fastq => match self.fastq_state {
                FastqState::Start => {
                    if self.records_processed == 0 {
                        return Err(BioError::new(
                            ErrorCode::EmptyInput,
                            "No FASTQ records found",
                        ));
                    }
                }
                FastqState::QualityTrailing => {}
                FastqState::Header
                | FastqState::Sequence
                | FastqState::PlusLine
                | FastqState::Quality => {
                    self.truncated_record_detected = true;
                    return Err(BioError::new(
                        ErrorCode::TruncatedRecord,
                        format!(
                            "Truncated FASTQ record (expected {} quality bases, got {})",
                            self.current_seq_len, self.current_qual_len
                        ),
                    )
                    .with_location(
                        Some(self.records_processed),
                        Some(self.line_number),
                        Some(self.bytes_processed),
                    ));
                }
            },
        }

        let detected_alphabet = self.classify_alphabet();
        let use_protein = match self.config.alphabet_override {
            AlphabetOverride::Protein => true,
            AlphabetOverride::Nucleotide => false,
            AlphabetOverride::Auto => detected_alphabet == SequenceAlphabet::Protein,
        };

        let (nucleotide_composition, protein_composition) = if use_protein {
            (None, Some(self.build_protein_composition()))
        } else {
            (Some(self.build_nucleotide_composition()), None)
        };

        let assembly_stats =
            if self.config.format == FastxFormat::Fasta && self.config.assembly_mode {
                self.lengths.build_assembly_stats()
            } else {
                None
            };
        let has_assembly = assembly_stats.is_some();

        let quality_stats = self.quality.as_ref().map(|q| q.build_stats());
        let status = if self.warnings.is_empty() && self.invalid_records == 0 {
            "completed".to_string()
        } else {
            "completed_with_warnings".to_string()
        };

        Ok(FastxReport {
            schema_version: "1.0.0".to_string(),
            engine_version: ENGINE_VERSION.to_string(),
            module: match self.config.format {
                FastxFormat::Fasta => "fasta-qc".to_string(),
                FastxFormat::Fastq => "fastq-qc".to_string(),
            },
            format: self.config.format,
            status,
            bytes_processed: self.bytes_processed,
            records_processed: self.records_processed,
            invalid_records: self.invalid_records,
            truncated_record_detected: self.truncated_record_detected,
            detected_alphabet,
            length_stats: self.lengths.build_stats(),
            nucleotide_composition,
            protein_composition,
            assembly_stats,
            quality_stats,
            methodology: MethodologyInfo {
                quality_encoding: match self.config.format {
                    FastxFormat::Fastq => Some("Phred+33 (Q = ASCII - 33)".to_string()),
                    FastxFormat::Fasta => None,
                },
                gc_formula: if use_protein {
                    None
                } else {
                    Some("100 * (G + C) / (A + C + G + T + U); ambiguous bases excluded from denominator".to_string())
                },
                q20_q30_definition: match self.config.format {
                    FastxFormat::Fastq => Some("Base-weighted percentage of valid quality-scored bases with Phred >= 20 or >= 30".to_string()),
                    FastxFormat::Fasta => None,
                },
                length_quantile_method: "Exact histogram for lengths <= 10,000; 1,000-bp buckets above 10,000".to_string(),
                assembly_n50_definition: if has_assembly {
                    Some("Shortest contig length at which cumulative sorted length >= 50% of total assembly length".to_string())
                } else {
                    None
                },
            },
            warnings: self.warnings,
        })
    }

    fn classify_alphabet(&self) -> SequenceAlphabet {
        if self.bases_processed == 0 {
            return SequenceAlphabet::Unknown;
        }
        if self.config.format == FastxFormat::Fastq {
            let u_count = self.letter_counts[(b'U' - b'A') as usize];
            let t_count = self.letter_counts[(b'T' - b'A') as usize];
            return if u_count > 0 && t_count == 0 {
                SequenceAlphabet::Rna
            } else {
                SequenceAlphabet::Dna
            };
        }

        // Protein-specific amino acids not in standard IUPAC DNA/RNA ambiguity codes:
        // E, F, I, L, P, Q (plus Z, O)
        let protein_only = b"EFILPQOZ"
            .iter()
            .map(|&c| self.letter_counts[(c - b'A') as usize])
            .sum::<u64>();

        if protein_only > 0 {
            return SequenceAlphabet::Protein;
        }

        let acgtu: u64 = b"ACGTU"
            .iter()
            .map(|&c| self.letter_counts[(c - b'A') as usize])
            .sum();

        // Short sequences with only ACGT could be peptides; mark Ambiguous if very short and no N
        if self.bases_processed < 20 && self.letter_counts[(b'N' - b'A') as usize] == 0 {
            return SequenceAlphabet::Ambiguous;
        }

        if acgtu > 0 {
            let u_count = self.letter_counts[(b'U' - b'A') as usize];
            let t_count = self.letter_counts[(b'T' - b'A') as usize];
            if u_count > 0 && t_count == 0 {
                SequenceAlphabet::Rna
            } else {
                SequenceAlphabet::Dna
            }
        } else {
            SequenceAlphabet::Ambiguous
        }
    }

    fn build_nucleotide_composition(&self) -> NucleotideComposition {
        let idx = |c: u8| self.letter_counts[(c - b'A') as usize];
        let a = idx(b'A');
        let c = idx(b'C');
        let g = idx(b'G');
        let t = idx(b'T');
        let u = idx(b'U');
        let n = idx(b'N');
        let canonical = a + c + g + t + u;

        // IUPAC nucleotide ambiguity codes excluding N
        let other_ambiguous: u64 = b"RYSWKMBDHV".iter().map(|&ch| idx(ch)).sum();
        let total_letters: u64 = self.letter_counts.iter().sum();
        let invalid =
            self.invalid_seq_chars + total_letters.saturating_sub(canonical + n + other_ambiguous);

        let ambiguous_count = n + other_ambiguous;
        let gc_percent = if canonical > 0 {
            Some(100.0 * (g + c) as f64 / canonical as f64)
        } else {
            None
        };
        let ambiguous_percent = if self.bases_processed > 0 {
            Some(100.0 * ambiguous_count as f64 / self.bases_processed as f64)
        } else {
            None
        };

        NucleotideComposition {
            a,
            c,
            g,
            t,
            u,
            n,
            other_ambiguous,
            invalid,
            gc_denominator: canonical,
            gc_percent,
            ambiguous_count,
            ambiguous_percent,
        }
    }

    fn build_protein_composition(&self) -> ProteinComposition {
        let mut counts = BTreeMap::new();
        let mut ambiguous_or_rare_count = 0u64;
        let mut invalid_count = self.invalid_seq_chars;
        for (i, &cnt) in self.letter_counts.iter().enumerate() {
            if cnt == 0 {
                continue;
            }
            let ch = (b'A' + i as u8) as char;
            counts.insert(ch, cnt);
            match ch {
                'B' | 'J' | 'O' | 'U' | 'X' | 'Z' => ambiguous_or_rare_count += cnt,
                'A' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'K' | 'L' | 'M' | 'N' | 'P'
                | 'Q' | 'R' | 'S' | 'T' | 'V' | 'W' | 'Y' => {}
                _ => invalid_count += cnt,
            }
        }
        ProteinComposition {
            counts,
            ambiguous_or_rare_count,
            invalid_count,
        }
    }
}
