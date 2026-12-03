import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { AlignmentPanel } from "../components/studio/AlignmentPanel";
import { SequenceQcPanel } from "../components/studio/SequenceQcPanel";
import { StructurePanel } from "../components/studio/StructurePanel";
import { VcfPanel } from "../components/studio/VcfPanel";
import { TRANSITION_MOUNT } from "../motion/presets";

interface StudioPageProps {
  search: string;
}

type StudioTab = "sequence" | "structure" | "vcf" | "align";

function initialTabFromSearch(search: string): StudioTab {
  const params = new URLSearchParams(search);
  const mod = params.get("module");
  if (mod === "structure") return "structure";
  if (mod === "vcf") return "vcf";
  if (mod === "align") return "align";
  return "sequence";
}

export function StudioPage({ search }: StudioPageProps) {
  const [tab, setTab] = useState<StudioTab>(() => initialTabFromSearch(search));
  const reduced = useReducedMotion();

  useEffect(() => {
    setTab(initialTabFromSearch(search));
  }, [search]);

  return (
    <main className="studio-main">
      <div className="container">
        <motion.div
          className="studio-head"
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0.1 } : TRANSITION_MOUNT}
        >
          <h1 className="h-section">Open a research file.</h1>
          <p className="body-intro studio-sub">
            Choose a sequence, variant, alignment, or protein structure module to begin local analysis.
          </p>

          <div
            className="studio-tabs"
            role="tablist"
            aria-label="Analysis modules"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "sequence"}
              className={`studio-tab ${tab === "sequence" ? "active" : ""}`}
              onClick={() => setTab("sequence")}
            >
              Sequence QC
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "structure"}
              className={`studio-tab ${tab === "structure" ? "active" : ""}`}
              onClick={() => setTab("structure")}
            >
              Structure inspection
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "vcf"}
              className={`studio-tab ${tab === "vcf" ? "active" : ""}`}
              onClick={() => setTab("vcf")}
            >
              Variant QC (VCF)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "align"}
              className={`studio-tab ${tab === "align" ? "active" : ""}`}
              onClick={() => setTab("align")}
            >
              Pairwise alignment
            </button>
          </div>
        </motion.div>

        <div className="studio-workspace">
          <div style={{ display: tab === "sequence" ? "block" : "none" }}>
            <SequenceQcPanel />
          </div>
          <div style={{ display: tab === "structure" ? "block" : "none" }}>
            <StructurePanel />
          </div>
          <div style={{ display: tab === "vcf" ? "block" : "none" }}>
            <VcfPanel />
          </div>
          <div style={{ display: tab === "align" ? "block" : "none" }}>
            <AlignmentPanel />
          </div>
        </div>
      </div>
    </main>
  );
}
