import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FileCode2, Activity, Box } from "lucide-react";
import { Reveal } from "../MotionPrimitives";

const STAGES = [
  {
    id: "fasta",
    title: "Sequences",
    description:
      "Open FASTA, FASTQ, or gzipped FASTQ files to check composition, length spread, per-cycle quality, and assembly contiguity.",
    icon: FileCode2,
    items: [
      "Sequence and read totals",
      "GC percentage and base counts",
      "Per-cycle Q20 and Q30 quality",
      "Assembly N50 and L50",
    ],
  },
  {
    id: "variants",
    title: "Variants & alignments",
    description:
      "Summarize VCF calls by variant class and filter, or compare any two DNA or protein sequences directly.",
    icon: Activity,
    items: [
      "SNV, MNV, indel, and symbolic counts",
      "Biallelic Ti/Tv and filter totals",
      "Global, local, and semi-global alignment",
      "BLOSUM62 protein and DNA scoring",
    ],
  },
  {
    id: "structure",
    title: "3D structures",
    description:
      "Inspect PDB and mmCIF files interactively in 3D and export high-resolution figures sized for scientific journals.",
    icon: Box,
    items: [
      "Model, chain, ligand, and water counts",
      "Occupancy and B-factor summaries",
      "Interactive 3D viewer styles and colors",
      "300 and 600 DPI PNG, TIFF, and SVG exports",
    ],
  },
];

export function ThreeStageSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1200 : true,
  );
  const reduced = useReducedMotion();
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const suppressUntilRef = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1200px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!isDesktop) return;
    const onScroll = () => {
      if (performance.now() < suppressUntilRef.current) return;
      const center = window.innerHeight * 0.5;
      let bestIdx = 0;
      let bestDist = Infinity;
      rowRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const mid = rect.top + rect.height / 2;
        const dist = Math.abs(mid - center);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      setActiveIdx(bestIdx);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isDesktop]);

  function selectStage(idx: number) {
    setActiveIdx(idx);
    if (isDesktop && rowRefs.current[idx]) {
      suppressUntilRef.current = performance.now() + 650;
      const el = rowRefs.current[idx]!;
      const top =
        el.getBoundingClientRect().top +
        window.scrollY -
        window.innerHeight * 0.35;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }

  const activeStage = STAGES[activeIdx];

  return (
    <section id="structure-analysis" className="section-pad">
      <div className="container">
        <Reveal y={64} className="section-head">
          <h2 className="h-large">Built for real files.</h2>
        </Reveal>

        {isDesktop ? (
          <div className="three-stage-desktop">
            <div className="three-stage-left">
              {STAGES.map((stage, idx) => {
                const Icon = stage.icon;
                const active = idx === activeIdx;
                return (
                  <div
                    key={stage.id}
                    ref={(el) => {
                      rowRefs.current[idx] = el;
                    }}
                    className={`stage-row ${active ? "active" : ""}`}
                  >
                    <button
                      type="button"
                      className="stage-row-btn"
                      onClick={() => selectStage(idx)}
                    >
                      <div className="icon-tile">
                        <Icon size={18} />
                      </div>
                      <div>
                        <h3 className="h-card">{stage.title}</h3>
                        <p className="body-std stage-desc">{stage.description}</p>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="three-stage-right">
              <div className="stage-panel-sticky card-white">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStage.id}
                    className="stage-panel-content"
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reduced ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.4, ease: "linear" }}
                  >
                    <StageIllustration stage={activeStage} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        ) : (
          <div className="three-stage-mobile">
            <div className="stage-tabs" role="tablist" aria-label="Analysis modes">
              {STAGES.map((stage, idx) => (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIdx}
                  className={`stage-tab-btn ${idx === activeIdx ? "active" : ""}`}
                  onClick={() => setActiveIdx(idx)}
                >
                  {stage.title}
                </button>
              ))}
            </div>
            <div className="card-white stage-mobile-panel">
              <p className="body-std" style={{ marginBottom: 16 }}>
                {activeStage.description}
              </p>
              <StageIllustration stage={activeStage} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function StageIllustration({ stage }: { stage: (typeof STAGES)[number] }) {
  return (
    <div className="stage-illus">
      <div className="stage-illus-head">
        <span className="h-card-sub">{stage.title}</span>
        <span className="compact">Runs on your device</span>
      </div>
      <ul className="stage-illus-list">
        {stage.items.map((item) => (
          <li key={item} className="stage-illus-item">
            <span className="stage-bullet" aria-hidden="true" />
            <span className="body-std">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
