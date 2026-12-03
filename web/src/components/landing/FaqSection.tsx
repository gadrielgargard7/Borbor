import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Reveal } from "../MotionPrimitives";
import { SPRING_ACCORDION, SPRING_STANDARD } from "../../motion/presets";

const FAQS = [
  {
    q: "Which file formats can I open?",
    a: "Borbor supports FASTA (.fasta, .fa, .fna, .faa), FASTQ (.fastq, .fq, .fastq.gz, .fq.gz), VCF (.vcf, .vcf.gz), PDB (.pdb, .ent), and mmCIF (.cif, .mmcif), plus raw or FASTA-formatted pairs for sequence alignment.",
  },
  {
    q: "Do my files leave my computer?",
    a: "No. All reading, calculation, 3D rendering, and figure export happen directly in your browser. Nothing is uploaded to any server.",
  },
  {
    q: "Do I need an account?",
    a: "No. Borbor is free to use with no sign-in, no subscription, and no file-size paywalls.",
  },
  {
    q: "Can I export images for a journal paper?",
    a: "Yes. You can size 3D structures and QC charts to standard journal widths (85 mm, 114 mm, 174 mm, or square) and export them at 300 DPI or 600 DPI in PNG, TIFF, or vector SVG.",
  },
  {
    q: "How are FASTQ quality and GC content calculated?",
    a: "Quality profiles automatically detect Phred encoding (Phred+33 or Phred+64) and report base-weighted Q20 and Q30 percentages. Canonical GC% excludes ambiguous bases such as N from the denominator.",
  },
  {
    q: "Does Borbor interpret VCF calls clinically?",
    a: "No. Variant QC summarizes record counts, variant types, filters, quality distributions, and canonical biallelic Ti/Tv ratios without making clinical or pathogenicity claims.",
  },
  {
    q: "Does Borbor treat every B-factor as pLDDT?",
    a: "No. B-factors are displayed as raw values by default. An explicit AlphaFold pLDDT mode is available when viewing predicted structures.",
  },
  {
    q: "What alignment options are included?",
    a: "You can run Global (Needleman-Wunsch), Local (Smith-Waterman), and Semi-global alignments with customizable gap penalties for DNA/RNA or BLOSUM62 scoring for proteins.",
  },
];

export function FaqSection() {
  const [openSet, setOpenSet] = useState<Record<number, boolean>>({});
  const reduced = useReducedMotion();

  function toggle(idx: number) {
    setOpenSet((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  return (
    <section className="section-pad">
      <div className="container">
        <Reveal y={64} className="section-head">
          <h2 className="h-large">Common questions.</h2>
        </Reveal>

        <div className="faq-list">
          {FAQS.map((item, idx) => {
            const isOpen = Boolean(openSet[idx]);
            return (
              <Reveal key={item.q} y={96} preset="standard">
                <div className="faq-row card-white">
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => toggle(idx)}
                  >
                    <span className="h-card-sub faq-question">{item.q}</span>
                    <span className="faq-plus" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 16 16">
                        <line
                          x1="2"
                          y1="8"
                          x2="14"
                          y2="8"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                        />
                        <motion.line
                          x1="8"
                          y1="2"
                          x2="8"
                          y2="14"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          animate={{
                            scaleY: isOpen ? 0 : 1,
                            opacity: isOpen ? 0 : 1,
                          }}
                          style={{ transformOrigin: "8px 8px" }}
                          transition={
                            reduced
                              ? { duration: 0.1 }
                              : { duration: 0.2 }
                          }
                        />
                      </svg>
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="answer"
                        initial={
                          reduced ? { opacity: 1 } : { height: 0, opacity: 0 }
                        }
                        animate={{ height: "auto", opacity: 1 }}
                        exit={
                          reduced
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                height: 0,
                                transition: {
                                  opacity: { duration: 0.15 },
                                  height: {
                                    ...SPRING_ACCORDION,
                                    delay: 0.08,
                                  },
                                },
                              }
                        }
                        transition={
                          reduced
                            ? { duration: 0.1 }
                            : {
                                height: SPRING_ACCORDION,
                                opacity: { duration: 0.2, delay: 0.04 },
                              }
                        }
                        style={{ overflow: "hidden" }}
                      >
                        <motion.p
                          layout={!reduced}
                          transition={SPRING_STANDARD}
                          className="body-std faq-answer"
                        >
                          {item.a}
                        </motion.p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
