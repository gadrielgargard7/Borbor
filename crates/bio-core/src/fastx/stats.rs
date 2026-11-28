use crate::error::BioError;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FastxFormat {
    Fasta,
    Fastq,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SequenceAlphabet {
    Dna,
    Rna,
    Protein,
    Ambiguous,
    Unknown,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum AlphabetOverride {
    #[default]
    Auto,
    Nucleotide,
    Protein,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FastxConfig {
    pub format: FastxFormat,
    #[serde(default)]
    pub assembly_mode: bool,
    #[serde(default)]
    pub alphabet_override: AlphabetOverride,
    #[serde(default = "default_max_cycles")]
    pub max_per_cycle_positions: usize,
}

fn default_max_cycles() -> usize {
    1000
}

impl FastxConfig {
    pub fn new(format: FastxFormat) -> Self {
        Self {
            format,
            assembly_mode: false,
            alphabet_override: AlphabetOverride::Auto,
            max_per_cycle_positions: default_max_cycles(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProgressSnapshot {
    pub bytes_processed: u64,
    pub records_processed: u64,
    pub bases_processed: u64,
    pub warnings_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LengthBin {
    pub start: u64,
    pub end: u64,
    pub count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LengthStats {
    pub count: u64,
    pub total_bases: u64,
    pub min: Option<u64>,
    pub max: Option<u64>,
    pub mean: Option<f64>,
    pub median: Option<f64>,
    pub q25: Option<f64>,
    pub q75: Option<f64>,
    pub p90: Option<f64>,
    pub histogram: Vec<LengthBin>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NucleotideComposition {
    pub a: u64,
    pub c: u64,
    pub g: u64,
    pub t: u64,
    pub u: u64,
    pub n: u64,
    pub other_ambiguous: u64,
    pub invalid: u64,
    pub gc_denominator: u64,
    pub gc_percent: Option<f64>,
    pub ambiguous_count: u64,
    pub ambiguous_percent: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProteinComposition {
    pub counts: BTreeMap<char, u64>,
    pub ambiguous_or_rare_count: u64,
    pub invalid_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssemblyStats {
    pub n50: u64,
    pub l50: u64,
    pub total_length: u64,
    pub contig_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CycleQualityStats {
    pub cycle: usize,
    pub count: u64,
    pub mean: f64,
    pub min: u8,
    pub max: u8,
    pub q25: f64,
    pub median: f64,
    pub q75: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QualityStats {
    pub encoding: String,
    pub scored_bases: u64,
    pub mean_phred: Option<f64>,
    pub q20_bases: u64,
    pub q20_percent: Option<f64>,
    pub q30_bases: u64,
    pub q30_percent: Option<f64>,
    pub invalid_quality_bytes: u64,
    pub per_cycle_capped_at: usize,
    pub per_cycle_truncated: bool,
    pub per_cycle: Vec<CycleQualityStats>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MethodologyInfo {
    pub quality_encoding: Option<String>,
    pub gc_formula: Option<String>,
    pub q20_q30_definition: Option<String>,
    pub length_quantile_method: String,
    pub assembly_n50_definition: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FastxReport {
    pub schema_version: String,
    pub engine_version: String,
    pub module: String,
    pub format: FastxFormat,
    pub status: String,
    pub bytes_processed: u64,
    pub records_processed: u64,
    pub invalid_records: u64,
    pub truncated_record_detected: bool,
    pub detected_alphabet: SequenceAlphabet,
    pub length_stats: LengthStats,
    pub nucleotide_composition: Option<NucleotideComposition>,
    pub protein_composition: Option<ProteinComposition>,
    pub assembly_stats: Option<AssemblyStats>,
    pub quality_stats: Option<QualityStats>,
    pub methodology: MethodologyInfo,
    pub warnings: Vec<BioError>,
}

/// Bounded length accumulator: exact for lengths <= EXACT_MAX, logarithmic buckets above.
const EXACT_MAX: usize = 10_000;

pub(crate) struct LengthAccumulator {
    count: u64,
    total_bases: u64,
    min: Option<u64>,
    max: Option<u64>,
    exact: Vec<u64>,
    // Overflow lengths (> EXACT_MAX) grouped by 1000-bp buckets when needed for N50/quantiles
    overflow: BTreeMap<u64, u64>,
    // Exact contig lengths stored only when assembly_mode == true (FASTA assemblies)
    assembly_lengths: Option<Vec<u64>>,
}

impl LengthAccumulator {
    pub(crate) fn new(assembly_mode: bool) -> Self {
        Self {
            count: 0,
            total_bases: 0,
            min: None,
            max: None,
            exact: vec![0; EXACT_MAX + 1],
            overflow: BTreeMap::new(),
            assembly_lengths: if assembly_mode {
                Some(Vec::new())
            } else {
                None
            },
        }
    }

    pub(crate) fn push(&mut self, len: u64) {
        self.count += 1;
        self.total_bases += len;
        self.min = Some(self.min.map_or(len, |m| m.min(len)));
        self.max = Some(self.max.map_or(len, |m| m.max(len)));
        if let Some(ref mut v) = self.assembly_lengths {
            v.push(len);
        }
        if (len as usize) <= EXACT_MAX {
            self.exact[len as usize] += 1;
        } else {
            // Bin by 1000 bp to keep memory bounded for arbitrary long reads/contigs.
            let bucket = (len / 1000) * 1000 + 500;
            *self.overflow.entry(bucket).or_insert(0) += 1;
        }
    }

    fn quantile(&self, q: f64) -> Option<f64> {
        if self.count == 0 {
            return None;
        }
        let target = ((self.count as f64 - 1.0) * q).round() as u64;
        let mut cum = 0u64;
        for (len, &c) in self.exact.iter().enumerate() {
            if c == 0 {
                continue;
            }
            cum += c;
            if cum > target {
                return Some(len as f64);
            }
        }
        for (&bucket, &c) in &self.overflow {
            cum += c;
            if cum > target {
                return Some(bucket as f64);
            }
        }
        self.max.map(|m| m as f64)
    }

    pub(crate) fn build_stats(&self) -> LengthStats {
        let mean = if self.count > 0 {
            Some(self.total_bases as f64 / self.count as f64)
        } else {
            None
        };
        let histogram = self.build_histogram();
        LengthStats {
            count: self.count,
            total_bases: self.total_bases,
            min: self.min,
            max: self.max,
            mean,
            median: self.quantile(0.5),
            q25: self.quantile(0.25),
            q75: self.quantile(0.75),
            p90: self.quantile(0.90),
            histogram,
        }
    }

    fn build_histogram(&self) -> Vec<LengthBin> {
        let (Some(min_l), Some(max_l)) = (self.min, self.max) else {
            return Vec::new();
        };
        if max_l == min_l {
            return vec![LengthBin {
                start: min_l,
                end: max_l,
                count: self.count,
            }];
        }
        let num_bins = 20u64;
        let span = max_l - min_l + 1;
        let width = span.div_ceil(num_bins).max(1);
        let actual_bins = span.div_ceil(width) as usize;
        let mut counts = vec![0u64; actual_bins];

        for (len, &c) in self.exact.iter().enumerate() {
            if c > 0 && (len as u64) >= min_l {
                let idx = (((len as u64) - min_l) / width) as usize;
                counts[idx.min(actual_bins - 1)] += c;
            }
        }
        for (&bucket, &c) in &self.overflow {
            let clamped = bucket.clamp(min_l, max_l);
            let idx = ((clamped - min_l) / width) as usize;
            counts[idx.min(actual_bins - 1)] += c;
        }

        counts
            .into_iter()
            .enumerate()
            .filter(|&(_, c)| c > 0)
            .map(|(i, count)| {
                let start = min_l + (i as u64) * width;
                let end = (start + width - 1).min(max_l);
                LengthBin { start, end, count }
            })
            .collect()
    }

    pub(crate) fn build_assembly_stats(&self) -> Option<AssemblyStats> {
        let lengths = self.assembly_lengths.as_ref()?;
        if lengths.is_empty() || self.total_bases == 0 {
            return Some(AssemblyStats {
                n50: 0,
                l50: 0,
                total_length: 0,
                contig_count: 0,
            });
        }
        let mut sorted = lengths.clone();
        sorted.sort_unstable_by(|a, b| b.cmp(a));
        let half = self.total_bases.div_ceil(2);
        let mut cum = 0u64;
        let mut n50 = 0u64;
        let mut l50 = 0u64;
        for (idx, &len) in sorted.iter().enumerate() {
            cum += len;
            if cum >= half {
                n50 = len;
                l50 = (idx + 1) as u64;
                break;
            }
        }
        Some(AssemblyStats {
            n50,
            l50,
            total_length: self.total_bases,
            contig_count: sorted.len() as u64,
        })
    }
}

/// Bounded per-cycle Phred+33 histogram (scores 0..=93).
pub(crate) struct QualityAccumulator {
    scored_bases: u64,
    sum_phred: u64,
    q20_bases: u64,
    q30_bases: u64,
    pub(crate) invalid_quality_bytes: u64,
    max_cycles: usize,
    pub(crate) per_cycle_truncated: bool,
    // Each cycle stores counts for Phred 0..=93
    cycles: Vec<[u64; 94]>,
}

impl QualityAccumulator {
    pub(crate) fn new(max_cycles: usize) -> Self {
        Self {
            scored_bases: 0,
            sum_phred: 0,
            q20_bases: 0,
            q30_bases: 0,
            invalid_quality_bytes: 0,
            max_cycles,
            per_cycle_truncated: false,
            cycles: Vec::new(),
        }
    }

    pub(crate) fn push(&mut self, cycle_idx: usize, byte: u8) -> Result<bool, ()> {
        if !(33..=126).contains(&byte) {
            self.invalid_quality_bytes += 1;
            return Err(());
        }
        let phred = (byte - 33) as usize;
        self.scored_bases += 1;
        self.sum_phred += phred as u64;
        if phred >= 20 {
            self.q20_bases += 1;
        }
        if phred >= 30 {
            self.q30_bases += 1;
        }
        if cycle_idx < self.max_cycles {
            if cycle_idx >= self.cycles.len() {
                self.cycles.resize(cycle_idx + 1, [0u64; 94]);
            }
            self.cycles[cycle_idx][phred] += 1;
        } else {
            self.per_cycle_truncated = true;
        }
        // Flag suspicious Phred+64-like scores (> 41 is above standard Sanger/Illumina 1.8+ max 41)
        Ok(phred > 42)
    }

    pub(crate) fn build_stats(&self) -> QualityStats {
        let mean_phred = if self.scored_bases > 0 {
            Some(self.sum_phred as f64 / self.scored_bases as f64)
        } else {
            None
        };
        let q20_percent = if self.scored_bases > 0 {
            Some(100.0 * self.q20_bases as f64 / self.scored_bases as f64)
        } else {
            None
        };
        let q30_percent = if self.scored_bases > 0 {
            Some(100.0 * self.q30_bases as f64 / self.scored_bases as f64)
        } else {
            None
        };

        let per_cycle = self
            .cycles
            .iter()
            .enumerate()
            .filter_map(|(idx, hist)| {
                let count: u64 = hist.iter().sum();
                if count == 0 {
                    return None;
                }
                let mut sum = 0u64;
                let mut min = 93u8;
                let mut max = 0u8;
                for (q, &c) in hist.iter().enumerate() {
                    if c > 0 {
                        sum += (q as u64) * c;
                        min = min.min(q as u8);
                        max = max.max(q as u8);
                    }
                }
                Some(CycleQualityStats {
                    cycle: idx + 1,
                    count,
                    mean: sum as f64 / count as f64,
                    min,
                    max,
                    q25: hist_quantile(hist, count, 0.25),
                    median: hist_quantile(hist, count, 0.50),
                    q75: hist_quantile(hist, count, 0.75),
                })
            })
            .collect();

        QualityStats {
            encoding: "Phred+33".to_string(),
            scored_bases: self.scored_bases,
            mean_phred,
            q20_bases: self.q20_bases,
            q20_percent,
            q30_bases: self.q30_bases,
            q30_percent,
            invalid_quality_bytes: self.invalid_quality_bytes,
            per_cycle_capped_at: self.max_cycles,
            per_cycle_truncated: self.per_cycle_truncated,
            per_cycle,
        }
    }
}

fn hist_quantile(hist: &[u64; 94], total: u64, q: f64) -> f64 {
    let target = ((total as f64 - 1.0) * q).round() as u64;
    let mut cum = 0u64;
    for (score, &c) in hist.iter().enumerate() {
        cum += c;
        if cum > target {
            return score as f64;
        }
    }
    0.0
}
