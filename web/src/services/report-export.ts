import type {
  AlignEnvelope,
  FastxEnvelope,
  StructureEnvelope,
  VcfEnvelope,
} from "../types/results";

const APP_VERSION = "0.1.0";

function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadFastxJson(envelope: FastxEnvelope) {
  const payload = {
    applicationVersion: APP_VERSION,
    ...envelope,
  };
  downloadBlob(
    JSON.stringify(payload, null, 2),
    `${envelope.filename}.qc-report.json`,
    "application/json",
  );
}

export function downloadStructureJson(envelope: StructureEnvelope) {
  const payload = {
    applicationVersion: APP_VERSION,
    ...envelope,
  };
  downloadBlob(
    JSON.stringify(payload, null, 2),
    `${envelope.filename}.structure-inventory.json`,
    "application/json",
  );
}

export function downloadFastxCsv(envelope: FastxEnvelope) {
  const { report } = envelope;
  const rows: string[] = [];
  const push = (...cols: (string | number | null | undefined)[]) => {
    rows.push(cols.map(csvCell).join(","));
  };

  push("section", "metric", "value", "unit_or_note");
  push("provenance", "application_version", APP_VERSION, "");
  push("provenance", "engine_version", report.engine_version, "");
  push("provenance", "filename", envelope.filename, "");
  push("provenance", "file_size_bytes", envelope.fileSizeBytes, "bytes");
  push("provenance", "format", report.format, "");
  push("provenance", "started_at", envelope.startedAt, "UTC");
  push("provenance", "completed_at", envelope.completedAt, "UTC");

  push("summary", "records_processed", report.records_processed, "records");
  push("summary", "total_bases_or_residues", report.length_stats.total_bases, "bases/aa");
  push("summary", "detected_alphabet", report.detected_alphabet, "");
  push("summary", "length_min", report.length_stats.min, "bp/aa");
  push("summary", "length_mean", report.length_stats.mean?.toFixed(4), "bp/aa");
  push("summary", "length_q25", report.length_stats.q25, "bp/aa");
  push("summary", "length_median", report.length_stats.median, "bp/aa");
  push("summary", "length_q75", report.length_stats.q75, "bp/aa");
  push("summary", "length_p90", report.length_stats.p90, "bp/aa");
  push("summary", "length_max", report.length_stats.max, "bp/aa");

  if (report.nucleotide_composition) {
    const nc = report.nucleotide_composition;
    push("nucleotide_composition", "A", nc.a, "bases");
    push("nucleotide_composition", "C", nc.c, "bases");
    push("nucleotide_composition", "G", nc.g, "bases");
    push("nucleotide_composition", "T", nc.t, "bases");
    push("nucleotide_composition", "U", nc.u, "bases");
    push("nucleotide_composition", "N", nc.n, "bases");
    push("nucleotide_composition", "other_ambiguous", nc.other_ambiguous, "bases");
    push("nucleotide_composition", "invalid", nc.invalid, "chars");
    push("nucleotide_composition", "gc_denominator", nc.gc_denominator, "A+C+G+T+U");
    push("nucleotide_composition", "gc_percent", nc.gc_percent?.toFixed(4), "%");
    push("nucleotide_composition", "ambiguous_percent", nc.ambiguous_percent?.toFixed(4), "%");
  }

  if (report.protein_composition) {
    const pc = report.protein_composition;
    for (const [aa, count] of Object.entries(pc.counts)) {
      push("protein_composition", aa, count, "residues");
    }
    push("protein_composition", "ambiguous_or_rare", pc.ambiguous_or_rare_count, "residues");
    push("protein_composition", "invalid", pc.invalid_count, "chars");
  }

  if (report.assembly_stats) {
    push("assembly", "n50", report.assembly_stats.n50, "bp");
    push("assembly", "l50", report.assembly_stats.l50, "contigs");
  }

  if (report.quality_stats) {
    const qs = report.quality_stats;
    push("quality", "encoding", qs.encoding, "");
    push("quality", "scored_bases", qs.scored_bases, "bases");
    push("quality", "mean_phred", qs.mean_phred?.toFixed(4), "Phred");
    push("quality", "q20_bases", qs.q20_bases, "bases");
    push("quality", "q20_percent", qs.q20_percent?.toFixed(4), "base-weighted %");
    push("quality", "q30_bases", qs.q30_bases, "bases");
    push("quality", "q30_percent", qs.q30_percent?.toFixed(4), "base-weighted %");
  }

  if (report.length_stats.histogram.length > 0) {
    rows.push("");
    push("length_histogram_start", "length_histogram_end", "count", "");
    for (const bin of report.length_stats.histogram) {
      push(bin.start, bin.end, bin.count, "");
    }
  }

  if (report.quality_stats && report.quality_stats.per_cycle.length > 0) {
    rows.push("");
    push("cycle", "count", "mean_phred", "min", "q25", "median", "q75", "max");
    for (const c of report.quality_stats.per_cycle) {
      rows.push(
        [
          c.cycle,
          c.count,
          c.mean.toFixed(4),
          c.min,
          c.q25,
          c.median,
          c.q75,
          c.max,
        ]
          .map(csvCell)
          .join(","),
      );
    }
  }

  downloadBlob(
    rows.join("\n"),
    `${envelope.filename}.qc-report.csv`,
    "text/csv;charset=utf-8",
  );
}

export function downloadStructureCsv(envelope: StructureEnvelope) {
  const { report } = envelope;
  const rows: string[] = [];
  const push = (...cols: (string | number | null | undefined)[]) => {
    rows.push(cols.map(csvCell).join(","));
  };

  push("section", "metric", "value", "note");
  push("provenance", "application_version", APP_VERSION, "");
  push("provenance", "engine_version", report.engine_version, "");
  push("provenance", "filename", envelope.filename, "");
  push("provenance", "format", report.format, "");
  push("provenance", "started_at", envelope.startedAt, "UTC");
  push("provenance", "completed_at", envelope.completedAt, "UTC");
  push("summary", "models", report.model_count, "");
  push("summary", "chains", report.chain_count, "");
  push("summary", "residues", report.residue_count, "");
  push("summary", "atoms", report.atom_count, "");
  push("summary", "waters", report.water_residue_count, "");
  push("summary", "ligands", report.ligands.length, "");
  push("summary", "secondary_structure_status", report.secondary_structure.status, "");
  push("summary", "missing_residues_status", report.missing_residues.status, "");

  if (report.chains.length > 0) {
    rows.push("");
    push("chain_id", "residue_count", "atom_count", "polymer_residues");
    for (const ch of report.chains) {
      push(ch.id, ch.residue_count, ch.atom_count, ch.polymer_residue_count);
    }
  }

  if (report.ligands.length > 0) {
    rows.push("");
    push("ligand_name", "chain_id", "residue_count", "atom_count");
    for (const lig of report.ligands) {
      push(lig.name, lig.chain_id, lig.residue_count, lig.atom_count);
    }
  }

  downloadBlob(
    rows.join("\n"),
    `${envelope.filename}.structure-inventory.csv`,
    "text/csv;charset=utf-8",
  );
}


export function downloadVcfJson(envelope: VcfEnvelope) {
  const payload = {
    applicationVersion: APP_VERSION,
    ...envelope,
  };
  downloadBlob(
    JSON.stringify(payload, null, 2),
    `${envelope.filename}.vcf-qc.json`,
    "application/json",
  );
}

export function downloadVcfCsv(envelope: VcfEnvelope) {
  const { report } = envelope;
  const rows: string[] = [];
  const push = (...cols: (string | number | null | undefined)[]) => {
    rows.push(cols.map(csvCell).join(","));
  };

  push("section", "metric", "value", "note");
  push("provenance", "application_version", APP_VERSION, "");
  push("provenance", "engine_version", envelope.engineVersion, "");
  push("provenance", "filename", envelope.filename, "");
  push("provenance", "fileformat", report.fileformat ?? "unknown", "");
  push("provenance", "samples", report.sample_count, "");
  push("provenance", "started_at", envelope.startedAt, "UTC");
  push("provenance", "completed_at", envelope.completedAt, "UTC");
  push("summary", "total_records", report.total_records, "");
  push("summary", "biallelic_records", report.biallelic_records, "");
  push("summary", "multiallelic_records", report.multiallelic_records, "");
  push("summary", "snv_count", report.snv_count, "");
  push("summary", "mnv_count", report.mnv_count, "");
  push("summary", "insertion_count", report.insertion_count, "");
  push("summary", "deletion_count", report.deletion_count, "");
  push("summary", "symbolic_count", report.symbolic_count, "");
  push("summary", "complex_count", report.complex_count, "");
  push("summary", "pass_records", report.pass_records, "");
  push("summary", "transitions", report.transitions, "canonical biallelic A/C/G/T");
  push("summary", "transversions", report.transversions, "canonical biallelic A/C/G/T");
  push("summary", "ti_tv_ratio", report.ti_tv_ratio ?? "", "");
  push("qual", "present_count", report.qual_stats.present_count, "");
  push("qual", "missing_count", report.qual_stats.missing_count, "");
  push("qual", "min", report.qual_stats.min ?? "", "");
  push("qual", "median", report.qual_stats.median ?? "", "");
  push("qual", "mean", report.qual_stats.mean ?? "", "");
  push("qual", "max", report.qual_stats.max ?? "", "");

  const filters = Object.entries(report.filter_counts);
  if (filters.length > 0) {
    rows.push("");
    push("filter", "record_count", "", "");
    for (const [k, v] of filters) {
      push(k, v, "", "");
    }
  }

  const contigs = Object.entries(report.contig_counts);
  if (contigs.length > 0) {
    rows.push("");
    push("contig", "record_count", "", "");
    for (const [k, v] of contigs) {
      push(k, v, "", "");
    }
  }

  downloadBlob(
    rows.join("\n"),
    `${envelope.filename}.vcf-qc.csv`,
    "text/csv;charset=utf-8",
  );
}

export function downloadAlignJson(envelope: AlignEnvelope) {
  const payload = {
    applicationVersion: APP_VERSION,
    ...envelope,
  };
  downloadBlob(
    JSON.stringify(payload, null, 2),
    `alignment-${envelope.report.mode}-${envelope.report.alphabet}.json`,
    "application/json",
  );
}

export function downloadAlignFasta(envelope: AlignEnvelope) {
  const { report } = envelope;
  const headerMeta = `${report.mode} | ${report.scoring_matrix} | score=${report.score} | identity=${report.identity_pct.toFixed(1)}%`;
  const wrap = (seq: string) => seq.replace(/.{1,80}/g, "$&\n").trimEnd();
  const content = [
    `>query_${report.query_start}_${report.query_end} ${headerMeta}`,
    wrap(report.aligned_query),
    `>target_${report.target_start}_${report.target_end} ${headerMeta}`,
    wrap(report.aligned_target),
    "",
  ].join("\n");

  downloadBlob(
    content,
    `alignment-${report.mode}-${envelope.report.alphabet}.aligned.fasta`,
    "text/plain;charset=utf-8",
  );
}
