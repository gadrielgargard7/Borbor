import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Reveal } from "../MotionPrimitives";
import { SPRING_ACCORDION, SPRING_STANDARD } from "../../motion/presets";

const FAQS = [
  {
    q: "Which file formats does Borbor support?",
    a: "In the current release, Borbor supports FASTA (.fasta, .fa, .fna, .faa), FASTQ (.fastq, .fq), gzip-compressed FASTQ (.fastq.gz, .fq.gz), PDB (.pdb, .ent) and PDBx/mmCIF (.cif, .mmcif).",
  },
  {
    q: "Do my research files leave my device?",
    a: "No. Selected files are read and analysed locally inside browser Web Workers using WebAssembly. No file contents, coordinates or derived reports are uploaded to an external server.",
  },
  {
    q: "Does Borbor require an account?",
    a: "No. Borbor has no login, account system or subscription requirement.",
  },
  {
    q: "How are FASTQ quality scores calculated?",
    a: "Quality characters are interpreted using Phred+33 (Q = ASCII - 33). Q20 and Q30 are reported as base-weighted percentages across all valid quality-scored bases.",
  },
  {
    q: "How does Borbor handle ambiguous nucleotides?",
    a: "Ambiguous bases such as N and IUPAC ambiguity codes are counted and reported separately, and are excluded from the canonical GC% denominator (A + C + G + T + U).",
  },
  {
    q: "Does Borbor interpret every B-factor as pLDDT?",
    a: "No. B-factors are reported as raw B-factors by default. An explicit user-selected toggle is provided for AlphaFold-style files where the B-factor column stores pLDDT.",
  },
  {
    q: "Does Borbor calculate formal protein validation scores?",
    a: "No. The current release provides a conservative structural inventory and local 3D Mol* visualization. Formal MolProbity clash scores and Ramachandran validation are not claimed.",
  },
  {
    q: "Can I use Borbor for alignment and variant analysis?",
    a: "Not in the current release. Pairwise alignment, VCF/BCF variant inspection and BAM/CRAM processing are out of scope for Phase 1.",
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
          <h2 className="h-large">Questions about using Borbor.</h2>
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
