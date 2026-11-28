export type DetectedKind = "fasta" | "fastq" | "fastq.gz" | "pdb" | "mmcif" | "unknown";

export interface SniffResult {
  kind: DetectedKind;
  extensionHint: DetectedKind;
  compressed: boolean;
  mismatch: boolean;
  note: string;
}

export function extensionKind(filename: string): DetectedKind {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".fastq.gz") || lower.endsWith(".fq.gz")) return "fastq.gz";
  if (lower.endsWith(".fastq") || lower.endsWith(".fq")) return "fastq";
  if (
    lower.endsWith(".fasta") ||
    lower.endsWith(".fa") ||
    lower.endsWith(".fna") ||
    lower.endsWith(".faa") ||
    lower.endsWith(".fas") ||
    lower.endsWith(".pep")
  ) {
    return "fasta";
  }
  if (lower.endsWith(".pdb") || lower.endsWith(".ent")) return "pdb";
  if (lower.endsWith(".cif") || lower.endsWith(".mmcif")) return "mmcif";
  return "unknown";
}

export async function sniffFile(file: File): Promise<SniffResult> {
  const ext = extensionKind(file.name);
  const slice = await file.slice(0, 4096).arrayBuffer();
  const bytes = new Uint8Array(slice);

  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const mismatch = ext !== "fastq.gz" && ext !== "unknown";
    return {
      kind: "fastq.gz",
      extensionHint: ext,
      compressed: true,
      mismatch,
      note: mismatch
        ? `Gzip magic bytes detected, but extension suggests ${ext}.`
        : "Gzip-compressed stream detected (assumed FASTQ).",
    };
  }

  const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes).trimStart();
  let contentKind: DetectedKind = "unknown";
  if (text.startsWith(">")) {
    contentKind = "fasta";
  } else if (text.startsWith("@")) {
    contentKind = "fastq";
  } else if (
    text.startsWith("data_") ||
    text.includes("_atom_site.") ||
    text.startsWith("loop_")
  ) {
    contentKind = "mmcif";
  } else if (
    /^(HEADER|TITLE|COMPND|REMARK|ATOM\s|HETATM|MODEL\s)/m.test(text)
  ) {
    contentKind = "pdb";
  }

  const finalKind = contentKind !== "unknown" ? contentKind : ext;
  const mismatch =
    contentKind !== "unknown" && ext !== "unknown" && contentKind !== ext;

  return {
    kind: finalKind,
    extensionHint: ext,
    compressed: false,
    mismatch,
    note: mismatch
      ? `Content appears to be ${contentKind.toUpperCase()}, but extension suggests ${ext.toUpperCase()}.`
      : `Detected ${finalKind.toUpperCase()} format from file header.`,
  };
}
