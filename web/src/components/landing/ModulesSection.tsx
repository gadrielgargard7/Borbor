import { useState } from "react";
import { ArrowWindow, Reveal } from "../MotionPrimitives";

interface ModulesSectionProps {
  onNavigate: (to: string) => void;
}

const MODULES = [
  {
    id: "fasta",
    title: "FASTA",
    formats: ".fasta, .fa, .fna, .faa",
    to: "/studio?module=fasta",
    items: [
      "Sequence count and total bases or residues",
      "Mean, median and quantile lengths",
      "GC content (nucleotide sequences only)",
      "Ambiguous nucleotide counts and assembly N50 / L50",
    ],
  },
  {
    id: "fastq",
    title: "FASTQ",
    formats: ".fastq, .fq, .fastq.gz, .fq.gz",
    to: "/studio?module=fastq",
    items: [
      "Read count and total sequenced bases",
      "Read-length distribution and quantiles",
      "Phred+33 mean, per-cycle quality, Q20 and Q30",
      "GC composition and truncated-record warnings",
    ],
  },
  {
    id: "structure",
    title: "PDB and mmCIF",
    formats: ".pdb, .ent, .cif, .mmcif",
    to: "/studio?module=structure",
    items: [
      "Atom, residue, chain and model counts",
      "Element, occupancy and B-factor summaries",
      "Ligand, water and alternate-location inventory",
      "Explicit annotations and local Mol* 3D view",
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
          <h2 className="h-large">A closer look at what Borbor can analyse.</h2>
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
