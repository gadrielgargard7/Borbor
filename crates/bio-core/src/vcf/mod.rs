use crate::error::{BioError, ErrorCode};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

const MAX_PREVIEW_ROWS: usize = 100;
const MAX_WARNINGS: usize = 200;
const MAX_SAMPLE_NAMES: usize = 512;
const MAX_EXACT_QUAL_VALUES: usize = 200_000;
const MAX_CONTIG_ORDER: usize = 2_000;
const MAX_PREVIEW_INFO_CHARS: usize = 160;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VcfVariantClass {
    Snv,
    Mnv,
    Insertion,
    Deletion,
    Symbolic,
    Complex,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VcfProgressSnapshot {
    pub bytes_processed: u64,
    pub records_processed: u64,
    pub contigs_seen: usize,
    pub warnings_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QualStats {
    pub present_count: u64,
    pub missing_count: u64,
    pub min: Option<f64>,
    pub max: Option<f64>,
    pub mean: Option<f64>,
    pub median: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VcfPreviewRow {
    pub line: u64,
    pub chrom: String,
    pub pos: u64,
    pub id: String,
    pub ref_allele: String,
    pub alt_alleles: String,
    pub qual: Option<f64>,
    pub filter: String,
    pub variant_class: VcfVariantClass,
    pub info_summary: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VcfMethodology {
    pub parser: String,
    pub ti_tv_scope: String,
    pub disclaimer: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VcfReport {
    pub fileformat: Option<String>,
    pub sample_count: u64,
    pub sample_names: Vec<String>,
    pub meta_line_count: u64,
    pub total_records: u64,
    pub biallelic_records: u64,
    pub multiallelic_records: u64,
    pub snv_count: u64,
    pub mnv_count: u64,
    pub insertion_count: u64,
    pub deletion_count: u64,
    pub symbolic_count: u64,
    pub complex_count: u64,
    pub pass_records: u64,
    pub transitions: u64,
    pub transversions: u64,
    pub ti_tv_ratio: Option<f64>,
    pub qual_stats: QualStats,
    pub filter_counts: BTreeMap<String, u64>,
    pub contig_counts: BTreeMap<String, u64>,
    pub contig_order: Vec<String>,
    pub preview: Vec<VcfPreviewRow>,
    pub warnings: Vec<BioError>,
    pub warnings_count: u64,
    pub methodology: VcfMethodology,
}

pub struct VcfSession {
    bytes_processed: u64,
    line_number: u64,
    pending_line: Vec<u8>,
    cancelled: bool,
    saw_first_line: bool,
    saw_chrom_header: bool,
    fileformat: Option<String>,
    sample_count: u64,
    sample_names: Vec<String>,
    meta_line_count: u64,
    total_records: u64,
    biallelic_records: u64,
    multiallelic_records: u64,
    snv_count: u64,
    mnv_count: u64,
    insertion_count: u64,
    deletion_count: u64,
    symbolic_count: u64,
    complex_count: u64,
    pass_records: u64,
    transitions: u64,
    transversions: u64,
    qual_present: u64,
    qual_missing: u64,
    qual_min: Option<f64>,
    qual_max: Option<f64>,
    qual_sum: f64,
    qual_values: Vec<f64>,
    qual_overflowed: bool,
    filter_counts: BTreeMap<String, u64>,
    contig_counts: BTreeMap<String, u64>,
    contig_order: Vec<String>,
    preview: Vec<VcfPreviewRow>,
    warnings: Vec<BioError>,
    warnings_count: u64,
}

impl Default for VcfSession {
    fn default() -> Self {
        Self::new()
    }
}

impl VcfSession {
    pub fn new() -> Self {
        Self {
            bytes_processed: 0,
            line_number: 0,
            pending_line: Vec::new(),
            cancelled: false,
            saw_first_line: false,
            saw_chrom_header: false,
            fileformat: None,
            sample_count: 0,
            sample_names: Vec::new(),
            meta_line_count: 0,
            total_records: 0,
            biallelic_records: 0,
            multiallelic_records: 0,
            snv_count: 0,
            mnv_count: 0,
            insertion_count: 0,
            deletion_count: 0,
            symbolic_count: 0,
            complex_count: 0,
            pass_records: 0,
            transitions: 0,
            transversions: 0,
            qual_present: 0,
            qual_missing: 0,
            qual_min: None,
            qual_max: None,
            qual_sum: 0.0,
            qual_values: Vec::new(),
            qual_overflowed: false,
            filter_counts: BTreeMap::new(),
            contig_counts: BTreeMap::new(),
            contig_order: Vec::new(),
            preview: Vec::new(),
            warnings: Vec::new(),
            warnings_count: 0,
        }
    }

    pub fn cancel(&mut self) {
        self.cancelled = true;
    }

    pub fn progress(&self) -> VcfProgressSnapshot {
        VcfProgressSnapshot {
            bytes_processed: self.bytes_processed,
            records_processed: self.total_records,
            contigs_seen: self.contig_counts.len(),
            warnings_count: self.warnings_count,
        }
    }

    pub fn push_chunk(&mut self, bytes: &[u8]) -> Result<VcfProgressSnapshot, BioError> {
        if self.cancelled {
            return Err(BioError::new(
                ErrorCode::Cancelled,
                "VCF analysis was cancelled",
            ));
        }

        if bytes.is_empty() {
            return Ok(self.progress());
        }

        self.bytes_processed += bytes.len() as u64;

        let mut start = 0;
        for (idx, &b) in bytes.iter().enumerate() {
            if b == b'\n' {
                if self.pending_line.is_empty() {
                    let line = strip_cr(&bytes[start..idx]);
                    self.process_line_bytes(line)?;
                } else {
                    self.pending_line.extend_from_slice(&bytes[start..idx]);
                    let taken = std::mem::take(&mut self.pending_line);
                    let line = strip_cr(&taken);
                    self.process_line_bytes(line)?;
                }
                start = idx + 1;
            }
        }

        if start < bytes.len() {
            self.pending_line.extend_from_slice(&bytes[start..]);
        }

        Ok(self.progress())
    }

    pub fn finish(mut self) -> Result<VcfReport, BioError> {
        if self.cancelled {
            return Err(BioError::new(
                ErrorCode::Cancelled,
                "VCF analysis was cancelled",
            ));
        }

        if !self.pending_line.is_empty() {
            let taken = std::mem::take(&mut self.pending_line);
            let line = strip_cr(&taken);
            self.process_line_bytes(line)?;
        }

        if self.bytes_processed == 0 || !self.saw_first_line {
            return Err(BioError::new(
                ErrorCode::EmptyInput,
                "Input file contains no VCF lines",
            ));
        }

        if !self.saw_chrom_header {
            return Err(BioError::new(
                ErrorCode::InvalidHeader,
                "VCF #CHROM header line was not found",
            ));
        }

        if self.total_records == 0 {
            self.push_warning(
                ErrorCode::VcfParseError,
                "VCF header parsed successfully, but the file contains zero variant records",
                None,
            );
        }

        let qual_mean = if self.qual_present > 0 {
            Some(self.qual_sum / self.qual_present as f64)
        } else {
            None
        };

        let qual_median = if self.qual_present > 0 && !self.qual_overflowed {
            self.qual_values
                .sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
            let mid = self.qual_values.len() / 2;
            if self.qual_values.len() % 2 == 1 {
                Some(self.qual_values[mid])
            } else {
                Some((self.qual_values[mid - 1] + self.qual_values[mid]) / 2.0)
            }
        } else {
            None
        };

        let ti_tv_ratio = if self.transversions > 0 {
            Some(self.transitions as f64 / self.transversions as f64)
        } else {
            None
        };

        Ok(VcfReport {
            fileformat: self.fileformat,
            sample_count: self.sample_count,
            sample_names: self.sample_names,
            meta_line_count: self.meta_line_count,
            total_records: self.total_records,
            biallelic_records: self.biallelic_records,
            multiallelic_records: self.multiallelic_records,
            snv_count: self.snv_count,
            mnv_count: self.mnv_count,
            insertion_count: self.insertion_count,
            deletion_count: self.deletion_count,
            symbolic_count: self.symbolic_count,
            complex_count: self.complex_count,
            pass_records: self.pass_records,
            transitions: self.transitions,
            transversions: self.transversions,
            ti_tv_ratio,
            qual_stats: QualStats {
                present_count: self.qual_present,
                missing_count: self.qual_missing,
                min: self.qual_min,
                max: self.qual_max,
                mean: qual_mean,
                median: qual_median,
            },
            filter_counts: self.filter_counts,
            contig_counts: self.contig_counts,
            contig_order: self.contig_order,
            preview: self.preview,
            warnings: self.warnings,
            warnings_count: self.warnings_count,
            methodology: VcfMethodology {
                parser: "Streaming VCF 4.2/4.3/4.4 tab-delimited parser (bio-core::vcf)".to_string(),
                ti_tv_scope: "Computed strictly from canonical biallelic A/C/G/T single-nucleotide variants".to_string(),
                disclaimer: "Summary quality-control statistics only. No clinical interpretation, pathogenicity scoring, or ACMG classification is performed.".to_string(),
            },
        })
    }

    fn push_warning(&mut self, code: ErrorCode, message: impl Into<String>, line: Option<u64>) {
        self.warnings_count += 1;
        if self.warnings.len() < MAX_WARNINGS {
            let err = BioError::warning(code, message).with_location(
                Some(self.total_records),
                line,
                None,
            );
            self.warnings.push(err);
        }
    }

    fn process_line_bytes(&mut self, raw: &[u8]) -> Result<(), BioError> {
        self.line_number += 1;

        let line_bytes = if !self.saw_first_line {
            strip_utf8_bom(raw)
        } else {
            raw
        };

        if line_bytes.iter().all(|b| b.is_ascii_whitespace()) {
            return Ok(());
        }

        let line_str = std::str::from_utf8(line_bytes).map_err(|_| {
            BioError::new(
                ErrorCode::NonAsciiInput,
                "Non-UTF-8 bytes encountered while parsing VCF",
            )
            .with_location(Some(self.total_records), Some(self.line_number), None)
        })?;

        if !self.saw_first_line {
            self.saw_first_line = true;
            if !line_str.starts_with("##fileformat=VCF") && !line_str.starts_with('#') {
                return Err(BioError::new(
                    ErrorCode::UnsupportedFormat,
                    "File does not begin with a VCF meta-information or #CHROM header line",
                )
                .with_location(None, Some(self.line_number), None));
            }
        }

        if let Some(meta) = line_str.strip_prefix("##") {
            if self.saw_chrom_header {
                self.push_warning(
                    ErrorCode::VcfParseError,
                    "Unexpected ## meta-information line after #CHROM header",
                    Some(self.line_number),
                );
                return Ok(());
            }
            self.meta_line_count += 1;
            if let Some(fmt) = meta.strip_prefix("fileformat=") {
                let fmt_trimmed = fmt.trim();
                self.fileformat = Some(fmt_trimmed.to_string());
                if !matches!(fmt_trimmed, "VCFv4.2" | "VCFv4.3" | "VCFv4.4") {
                    self.push_warning(
                        ErrorCode::VcfParseError,
                        format!(
                            "VCF fileformat '{}' is outside the primary 4.2/4.3/4.4 target versions; parsing in best-effort mode",
                            fmt_trimmed
                        ),
                        Some(self.line_number),
                    );
                }
            }
            return Ok(());
        }

        if line_str.starts_with("#CHROM") {
            if self.saw_chrom_header {
                self.push_warning(
                    ErrorCode::VcfParseError,
                    "Duplicate #CHROM header line ignored",
                    Some(self.line_number),
                );
                return Ok(());
            }
            let cols: Vec<&str> = line_str.split('\t').collect();
            if cols.len() < 8
                || cols[0] != "#CHROM"
                || cols[1] != "POS"
                || cols[2] != "ID"
                || cols[3] != "REF"
                || cols[4] != "ALT"
                || cols[5] != "QUAL"
                || cols[6] != "FILTER"
                || cols[7] != "INFO"
            {
                return Err(BioError::new(
                    ErrorCode::InvalidHeader,
                    "Invalid VCF #CHROM header columns; expected #CHROM POS ID REF ALT QUAL FILTER INFO",
                )
                .with_location(None, Some(self.line_number), None));
            }

            if cols.len() >= 9 {
                if cols[8] != "FORMAT" {
                    return Err(BioError::new(
                        ErrorCode::InvalidHeader,
                        "Invalid VCF #CHROM header; expected 9th column to be FORMAT",
                    )
                    .with_location(None, Some(self.line_number), None));
                }
                if cols.len() == 9 {
                    self.push_warning(
                        ErrorCode::VcfParseError,
                        "Header includes FORMAT column with zero sample columns",
                        Some(self.line_number),
                    );
                } else {
                    let samples = &cols[9..];
                    self.sample_count = samples.len() as u64;
                    for name in samples.iter().take(MAX_SAMPLE_NAMES) {
                        self.sample_names.push((*name).to_string());
                    }
                }
            }

            self.saw_chrom_header = true;
            return Ok(());
        }

        if line_str.starts_with('#') {
            self.push_warning(
                ErrorCode::VcfParseError,
                "Unexpected comment line outside header block",
                Some(self.line_number),
            );
            return Ok(());
        }

        if !self.saw_chrom_header {
            return Err(BioError::new(
                ErrorCode::InvalidHeader,
                "Variant record encountered before #CHROM header line",
            )
            .with_location(None, Some(self.line_number), None));
        }

        self.parse_variant_line(line_str);
        Ok(())
    }

    fn parse_variant_line(&mut self, line: &str) {
        let mut fields = line.split('\t');
        let chrom = match fields.next() {
            Some(v) if !v.is_empty() => v,
            _ => {
                self.push_warning(
                    ErrorCode::VcfParseError,
                    "Skipping variant line with missing CHROM field",
                    Some(self.line_number),
                );
                return;
            }
        };
        let pos_str = fields.next().unwrap_or("");
        let id_str = fields.next().unwrap_or(".");
        let ref_str = fields.next().unwrap_or("");
        let alt_str = fields.next().unwrap_or("");
        let qual_str = fields.next().unwrap_or("");
        let filter_str = fields.next().unwrap_or("");
        let info_str = match fields.next() {
            Some(v) if !v.is_empty() => v,
            _ => {
                self.push_warning(
                    ErrorCode::VcfParseError,
                    "Skipping variant line with fewer than 8 tab-delimited VCF fields",
                    Some(self.line_number),
                );
                return;
            }
        };

        let pos = match pos_str.parse::<u64>() {
            Ok(p) => p,
            Err(_) => {
                self.push_warning(
                    ErrorCode::VcfParseError,
                    format!("Skipping record with invalid POS '{}'", pos_str),
                    Some(self.line_number),
                );
                return;
            }
        };

        if ref_str.is_empty() || alt_str.is_empty() {
            self.push_warning(
                ErrorCode::VcfParseError,
                "Skipping record with empty REF or ALT field",
                Some(self.line_number),
            );
            return;
        }

        let qual = if qual_str == "." || qual_str.is_empty() {
            self.qual_missing += 1;
            None
        } else {
            match qual_str.parse::<f64>() {
                Ok(q) if q.is_finite() => {
                    self.qual_present += 1;
                    self.qual_sum += q;
                    self.qual_min = Some(match self.qual_min {
                        Some(prev) => prev.min(q),
                        None => q,
                    });
                    self.qual_max = Some(match self.qual_max {
                        Some(prev) => prev.max(q),
                        None => q,
                    });
                    if self.qual_values.len() < MAX_EXACT_QUAL_VALUES {
                        self.qual_values.push(q);
                    } else {
                        self.qual_overflowed = true;
                    }
                    Some(q)
                }
                _ => {
                    self.qual_missing += 1;
                    self.push_warning(
                        ErrorCode::VcfParseError,
                        format!("Non-numeric QUAL '{}' treated as missing", qual_str),
                        Some(self.line_number),
                    );
                    None
                }
            }
        };

        self.total_records += 1;

        if !self.contig_counts.contains_key(chrom) && self.contig_order.len() < MAX_CONTIG_ORDER {
            self.contig_order.push(chrom.to_string());
        }
        *self.contig_counts.entry(chrom.to_string()).or_insert(0) += 1;

        let filter_trimmed = if filter_str.is_empty() {
            "."
        } else {
            filter_str
        };
        if filter_trimmed == "PASS" {
            self.pass_records += 1;
            *self.filter_counts.entry("PASS".to_string()).or_insert(0) += 1;
        } else if filter_trimmed == "." {
            *self
                .filter_counts
                .entry("MISSING (.)".to_string())
                .or_insert(0) += 1;
        } else {
            for tag in filter_trimmed.split(';').filter(|t| !t.is_empty()) {
                *self.filter_counts.entry(tag.to_string()).or_insert(0) += 1;
            }
        }

        let alts: Vec<&str> = alt_str.split(',').collect();
        if alts.len() <= 1 {
            self.biallelic_records += 1;
        } else {
            self.multiallelic_records += 1;
        }

        let variant_class = classify_variant(ref_str, &alts);
        match variant_class {
            VcfVariantClass::Snv => self.snv_count += 1,
            VcfVariantClass::Mnv => self.mnv_count += 1,
            VcfVariantClass::Insertion => self.insertion_count += 1,
            VcfVariantClass::Deletion => self.deletion_count += 1,
            VcfVariantClass::Symbolic => self.symbolic_count += 1,
            VcfVariantClass::Complex => self.complex_count += 1,
        }

        if alts.len() == 1 && variant_class == VcfVariantClass::Snv {
            let (r_norm, a_norm) = trim_common_anchors(ref_str, alts[0]);
            if let (Some(r), Some(a)) = (canonical_base(r_norm), canonical_base(a_norm)) {
                if is_transition(r, a) {
                    self.transitions += 1;
                } else if r != a {
                    self.transversions += 1;
                }
            }
        }

        if self.preview.len() < MAX_PREVIEW_ROWS {
            self.preview.push(VcfPreviewRow {
                line: self.line_number,
                chrom: chrom.to_string(),
                pos,
                id: id_str.to_string(),
                ref_allele: ref_str.to_string(),
                alt_alleles: alt_str.to_string(),
                qual,
                filter: filter_trimmed.to_string(),
                variant_class,
                info_summary: truncate_chars(info_str, MAX_PREVIEW_INFO_CHARS),
            });
        }
    }
}

fn strip_cr(line: &[u8]) -> &[u8] {
    line.strip_suffix(b"\r").unwrap_or(line)
}

fn strip_utf8_bom(line: &[u8]) -> &[u8] {
    line.strip_prefix(&[0xEF, 0xBB, 0xBF]).unwrap_or(line)
}

fn truncate_chars(s: &str, max_chars: usize) -> String {
    let mut chars = s.chars();
    let collected: String = chars.by_ref().take(max_chars).collect();
    if chars.next().is_some() {
        format!("{}...", collected)
    } else {
        collected
    }
}

fn is_symbolic_allele(alt: &str) -> bool {
    alt == "*"
        || alt == "."
        || (alt.starts_with('<') && alt.ends_with('>'))
        || alt.contains('[')
        || alt.contains(']')
}

fn trim_common_anchors<'a>(r: &'a str, a: &'a str) -> (&'a str, &'a str) {
    let mut rb = r.as_bytes();
    let mut ab = a.as_bytes();
    while rb.len() > 1
        && ab.len() > 1
        && rb[rb.len() - 1].is_ascii()
        && rb[rb.len() - 1].eq_ignore_ascii_case(&ab[ab.len() - 1])
    {
        rb = &rb[..rb.len() - 1];
        ab = &ab[..ab.len() - 1];
    }
    while rb.len() > 1 && ab.len() > 1 && rb[0].is_ascii() && rb[0].eq_ignore_ascii_case(&ab[0]) {
        rb = &rb[1..];
        ab = &ab[1..];
    }
    match (std::str::from_utf8(rb), std::str::from_utf8(ab)) {
        (Ok(rn), Ok(an)) => (rn, an),
        _ => (r, a),
    }
}

fn classify_single_allele(ref_allele: &str, alt_allele: &str) -> VcfVariantClass {
    if is_symbolic_allele(alt_allele) {
        return VcfVariantClass::Symbolic;
    }
    let (ref_norm, alt_norm) = trim_common_anchors(ref_allele, alt_allele);
    let ref_len = ref_norm.len();
    let alt_len = alt_norm.len();
    if ref_len == 1 && alt_len == 1 {
        if ref_allele.eq_ignore_ascii_case(alt_allele) {
            VcfVariantClass::Complex
        } else {
            VcfVariantClass::Snv
        }
    } else if ref_len == alt_len && ref_len > 1 {
        VcfVariantClass::Mnv
    } else if alt_len > ref_len {
        VcfVariantClass::Insertion
    } else if alt_len < ref_len {
        VcfVariantClass::Deletion
    } else {
        VcfVariantClass::Complex
    }
}

fn classify_variant(ref_allele: &str, alts: &[&str]) -> VcfVariantClass {
    let mut first: Option<VcfVariantClass> = None;
    for alt in alts {
        let cls = classify_single_allele(ref_allele, alt);
        match first {
            None => first = Some(cls),
            Some(prev) if prev == cls => {}
            Some(_) => return VcfVariantClass::Complex,
        }
    }
    first.unwrap_or(VcfVariantClass::Complex)
}

fn canonical_base(allele: &str) -> Option<u8> {
    if allele.len() != 1 {
        return None;
    }
    match allele.as_bytes()[0].to_ascii_uppercase() {
        b @ (b'A' | b'C' | b'G' | b'T') => Some(b),
        _ => None,
    }
}

fn is_transition(r: u8, a: u8) -> bool {
    matches!(
        (r, a),
        (b'A', b'G') | (b'G', b'A') | (b'C', b'T') | (b'T', b'C')
    )
}
