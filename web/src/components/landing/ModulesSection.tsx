import { useState } from "react";
import { ArrowWindow, Reveal } from "../MotionPrimitives";

interface ModulesSectionProps {
  onNavigate: (to: string) => void;
}

const MODULES = [
  {
    id: "sequence",
    title: "FASTA & FASTQ",
    formats: ".fasta, .fa, .fastq, .fastq.gz",
    to: "/studio?module=sequence",
    items: [
      "Sequence and read counts, total bases, and length range",
      "GC content and per-letter composition breakdown",
      "Per-cycle quality scores and Q20/Q30 rates",
      "Assembly N50, L50, and clear quality warnings",
    ],
  },
  {
    id: "structure",
    title: "PDB & mmCIF",
    formats: ".pdb, .ent, .cif, .mmcif",
    to: "/studio?module=structure",
    items: [
      "Model, chain, residue, and atom inventories",
      "Occupancy and B-factor summary ranges",
      "Ligands, waters, and alternate conformations",
      "Interactive 3D viewer and 300/600 DPI figure export",
    ],
  },
  {
    id: "vcf",
    title: "VCF Variants",
    formats: ".vcf, .vcf.gz, .vcf.bgz",
    to: "/studio?module=vcf",
    items: [
      "SNV, MNV, insertion, deletion, and symbolic counts",
      "Canonical biallelic transition/transversion ratio",
      "Filter tag and per-chromosome call breakdowns",
      "Quality score summary and record preview table",
    ],
  },
  {
    id: "align",
    title: "Pairwise Alignment",
    formats: "DNA, RNA, and Protein sequences",
    to: "/studio?module=align",
    items: [
      "Global, local, and semi-global alignment modes",
      "BLOSUM62 matrix for proteins and custom DNA scoring",
      "Adjustable gap open and gap extension penalties",
      "Aligned FASTA and JSON report downloads",
    ],
  },
];

function ModuleCard({
  mod,
  delay,
  onNavigate,
}: {
  mod: (typeof MODULES)[number];
  delay: number;
  onNavigate: (to: string) => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <Reveal y={48} delay={delay}>
      <a
        href={mod.to}
        className="module-card card-white"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(mod.to);
        }}
      >
        <div className="module-preview">
          <div className="module-preview-inner">
            <div className="module-formats compact">{mod.formats}</div>
            <ul className="module-spec-list">
              {mod.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="module-caption">
          <span className="h-card-sub">{mod.title}</span>
          <ArrowWindow hovered={hovered} size={18} />
        </div>
      </a>
    </Reveal>
  );
}

export function ModulesSection({ onNavigate }: ModulesSectionProps) {
  return (
    <section id="sequence-analysis" className="section-pad">
      <div className="container">
        <Reveal y={64} className="section-head">
          <h2 className="h-large">What you can open.</h2>
        </Reveal>

        <div className="modules-grid">
          {MODULES.map((mod, idx) => (
            <ModuleCard
              key={mod.id}
              mod={mod}
              delay={(idx % 2) * 0.08}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
