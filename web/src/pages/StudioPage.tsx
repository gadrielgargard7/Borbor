import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { SequenceQcPanel } from "../components/studio/SequenceQcPanel";
import { StructurePanel } from "../components/studio/StructurePanel";
import { TRANSITION_MOUNT } from "../motion/presets";

interface StudioPageProps {
  search: string;
}

type StudioTab = "sequence" | "structure";

function initialTabFromSearch(search: string): StudioTab {
  const params = new URLSearchParams(search);
  const mod = params.get("module");
  if (mod === "structure") return "structure";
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
            Choose a sequence or protein structure file to begin local analysis.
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
          </div>
        </motion.div>

        <div className="studio-workspace">
          <div style={{ display: tab === "sequence" ? "block" : "none" }}>
            <SequenceQcPanel />
          </div>
          <div style={{ display: tab === "structure" ? "block" : "none" }}>
            <StructurePanel />
          </div>
        </div>
      </div>
    </main>
  );
}
