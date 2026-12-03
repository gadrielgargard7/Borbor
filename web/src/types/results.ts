export type FastxFormat = "fasta" | "fastq";
export type SequenceAlphabet = "dna" | "rna" | "protein" | "ambiguous" | "unknown";
export type AlphabetOverride = "auto" | "nucleotide" | "protein";

export interface FastxConfig {
  format: FastxFormat;
  assembly_mode: boolean;
  alphabet_override: AlphabetOverride;
  max_per_cycle_positions?: number;
}

export interface BioError {
  code: string;
  severity: "info" | "warning" | "error";
  message: string;
  record_index: number | null;
  line: number | null;
  byte_offset: number | null;
  recoverable: boolean;
}

export interface ProgressSnapshot {
  bytes_processed: number;
  records_processed: number;
  bases_processed: number;
  warnings_count: number;
}

export interface LengthBin {
  start: number;
  end: number;
  count: number;
}

export interface LengthStats {
  count: number;
  total_bases: number;
  min: number | null;
  max: number | null;
  mean: number | null;
  median: number | null;
  q25: number | null;
  q75: number | null;
  p90: number | null;
  histogram: LengthBin[];
}

export interface NucleotideComposition {
  a: number;
  c: number;
  g: number;
  t: number;
  u: number;
  n: number;
  other_ambiguous: number;
  invalid: number;
  gc_denominator: number;
  gc_percent: number | null;
  ambiguous_count: number;
  ambiguous_percent: number | null;
}

export interface ProteinComposition {
  counts: Record<string, number>;
  ambiguous_or_rare_count: number;
  invalid_count: number;
}

export interface AssemblyStats {
  n50: number;
  l50: number;
  total_length: number;
  contig_count: number;
}

export interface CycleQualityStats {
  cycle: number;
  count: number;
  mean: number;
  min: number;
  max: number;
  q25: number;
  median: number;
  q75: number;
}

export interface QualityStats {
  encoding: string;
  scored_bases: number;
  mean_phred: number | null;
  q20_bases: number;
  q20_percent: number | null;
  q30_bases: number;
  q30_percent: number | null;
  invalid_quality_bytes: number;
  per_cycle_capped_at: number;
  per_cycle_truncated: boolean;
  per_cycle: CycleQualityStats[];
}

export interface MethodologyInfo {
  quality_encoding: string | null;
  gc_formula: string | null;
  q20_q30_definition: string | null;
  length_quantile_method: string;
  assembly_n50_definition: string | null;
}

export interface FastxReport {
  schema_version: string;
  engine_version: string;
  module: string;
  format: FastxFormat;
  status: string;
  bytes_processed: number;
  records_processed: number;
  invalid_records: number;
  truncated_record_detected: boolean;
  detected_alphabet: SequenceAlphabet;
  length_stats: LengthStats;
  nucleotide_composition: NucleotideComposition | null;
  protein_composition: ProteinComposition | null;
  assembly_stats: AssemblyStats | null;
  quality_stats: QualityStats | null;
  methodology: MethodologyInfo;
  warnings: BioError[];
}

export interface FastxEnvelope {
  analysisId: string;
  filename: string;
  fileSizeBytes: number;
  compressed: boolean;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  report: FastxReport;
}

export type StructureFormat = "pdb" | "mmcif";

export interface DistributionStats {
  count: number;
  min: number;
  max: number;
  mean: number;
  median: number;
}

export interface ChainSummary {
  id: string;
  residue_count: number;
  atom_count: number;
  polymer_residue_count: number;
  hetero_residue_count: number;
}

export interface LigandSummary {
  name: string;
  chain_id: string;
  residue_count: number;
  atom_count: number;
}

export interface SecondaryStructureInfo {
  status: "available" | "not_provided";
  helix_records: number;
  sheet_records: number;
  note: string;
}

export interface MissingResidueEntry {
  model: string | null;
  residue_name: string;
  chain_id: string;
  seq_id: string;
}

export interface MissingResiduesInfo {
  status: "available" | "not_assessed";
  count: number;
  entries: MissingResidueEntry[];
  note: string;
}

export interface StructureMethodology {
  parser: string;
  b_factor_note: string;
  missing_residues_rule: string;
  secondary_structure_rule: string;
}

export interface StructureReport {
  schema_version: string;
  engine_version: string;
  module: string;
  format: StructureFormat;
  identifier: string | null;
  status: string;
  model_count: number;
  chain_count: number;
  residue_count: number;
  atom_count: number;
  water_residue_count: number;
  alt_loc_identifiers: string[];
  element_distribution: Record<string, number>;
  occupancy_stats: DistributionStats | null;
  b_factor_stats: DistributionStats | null;
  chains: ChainSummary[];
  ligands: LigandSummary[];
  secondary_structure: SecondaryStructureInfo;
  missing_residues: MissingResiduesInfo;
  methodology: StructureMethodology;
  warnings: BioError[];
}

export interface StructureEnvelope {
  analysisId: string;
  filename: string;
  fileSizeBytes: number;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  report: StructureReport;
}

export type VcfVariantClass =
  | "snv"
  | "mnv"
  | "insertion"
  | "deletion"
  | "symbolic"
  | "complex";

export interface VcfProgressSnapshot {
  bytes_processed: number;
  records_processed: number;
  contigs_seen: number;
  warnings_count: number;
}

export interface QualStats {
  present_count: number;
  missing_count: number;
  min: number | null;
  max: number | null;
  mean: number | null;
  median: number | null;
}

export interface VcfPreviewRow {
  line: number;
  chrom: string;
  pos: number;
  id: string;
  ref_allele: string;
  alt_alleles: string;
  qual: number | null;
  filter: string;
  variant_class: VcfVariantClass;
  info_summary: string;
}

export interface VcfMethodology {
  parser: string;
  ti_tv_scope: string;
  disclaimer: string;
}

export interface VcfReport {
  fileformat: string | null;
  sample_count: number;
  sample_names: string[];
  meta_line_count: number;
  total_records: number;
  biallelic_records: number;
  multiallelic_records: number;
  snv_count: number;
  mnv_count: number;
  insertion_count: number;
  deletion_count: number;
  symbolic_count: number;
  complex_count: number;
  pass_records: number;
  transitions: number;
  transversions: number;
  ti_tv_ratio: number | null;
  qual_stats: QualStats;
  filter_counts: Record<string, number>;
  contig_counts: Record<string, number>;
  contig_order: string[];
  preview: VcfPreviewRow[];
  warnings: BioError[];
  warnings_count: number;
  methodology: VcfMethodology;
}

export interface VcfEnvelope {
  analysisId: string;
  filename: string;
  fileSizeBytes: number;
  compressed: boolean;
  engineVersion: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  report: VcfReport;
}

export type AlignMode = "global" | "local" | "semi_global";
export type AlignAlphabet = "nucleotide" | "protein";

export interface AlignConfig {
  mode: AlignMode;
  alphabet: AlignAlphabet;
  match_score: number;
  mismatch_score: number;
  gap_open: number;
  gap_extend: number;
}

export interface AlignReport {
  mode: AlignMode;
  alphabet: AlignAlphabet;
  scoring_matrix: string;
  gap_open: number;
  gap_extend: number;
  score: number;
  query_length: number;
  target_length: number;
  aligned_length: number;
  query_start: number;
  query_end: number;
  target_start: number;
  target_end: number;
  identities: number;
  positives: number;
  mismatches: number;
  gaps: number;
  gap_opens: number;
  identity_pct: number;
  similarity_pct: number;
  gap_pct: number;
  aligned_query: string;
  midline: string;
  aligned_target: string;
  methodology: string;
}

export interface AlignEnvelope {
  analysisId: string;
  engineVersion: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  report: AlignReport;
}
