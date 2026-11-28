import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import {
  FilePlus2,
  FileCheck2,
  Cpu,
  Calculator,
  BarChart3,
  Download,
} from "lucide-react";
import { Reveal } from "../MotionPrimitives";
import { SPRING_SOFT, SPRING_STANDARD } from "../../motion/presets";

const STEPS = [
  {
    title: "Select a local file",
    desc: "Choose a FASTA, FASTQ, gzip-compressed FASTQ, PDB or mmCIF file directly from your device.",
    icon: FilePlus2,
  },
  {
    title: "Validate the file format",
    desc: "Content sniffing inspects initial file bytes alongside the filename extension and flags mismatches.",
    icon: FileCheck2,
  },
  {
    title: "Read and parse the input",
    desc: "A dedicated Web Worker streams sequence chunks or reads structure bytes into WebAssembly.",
    icon: Cpu,
  },
  {
    title: "Calculate scientific measurements",
    desc: "The Rust engine computes sequence, quality or structural inventory statistics deterministically.",
    icon: Calculator,
  },
  {
    title: "Inspect the results",
    desc: "Review summary cards, plots, warnings, methodology notes and local 3D Mol* visualization.",
    icon: BarChart3,
  },
  {
    title: "Export the available analysis summary",
    desc: "Download a versioned JSON report containing metrics, settings, warnings and calculation definitions.",
    icon: Download,
  },
];

export function WorkflowTimelineSection() {
  const reduced = useReducedMotion();
  const groupRef = useRef<HTMLDivElement | null>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeStep, setActiveStep] = useState(0);

  const { scrollYProgress } = useScroll({
    target: groupRef,
    offset: ["start center", "end center"],
  });
  const smoothProgress = useSpring(scrollYProgress, SPRING_STANDARD);

  useEffect(() => {
    const onScroll = () => {
      const mid = window.innerHeight * 0.5;
      let latest = 0;
      stepRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.top + rect.height * 0.5 <= mid) {
          latest = idx;
        }
      });
      setActiveStep(latest);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section className="section-pad">
      <div className="container">
        <Reveal y={64} className="section-head">
          <h2 className="h-large">A clear path through every analysis.</h2>
        </Reveal>

        <motion.div
          ref={groupRef}
          className="timeline-group"
          initial={reduced ? false : { opacity: 0, y: 96 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={SPRING_SOFT}
        >
          <div className="timeline-track" aria-hidden="true">
            <motion.div
              className="timeline-fill"
              style={
                reduced
                  ? { scaleY: 1 }
                  : { scaleY: smoothProgress, transformOrigin: "top" }
              }
            />
          </div>

          <div className="timeline-steps">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const active = idx <= activeStep;
              return (
                <div
                  key={step.title}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  className={`timeline-step ${active ? "active" : ""}`}
                >
                  <div className="icon-tile">
                    <Icon size={18} />
                  </div>
                  <motion.div
                    animate={
                      reduced
                        ? undefined
                        : { opacity: active ? 1 : 0.52 }
                    }
                    transition={SPRING_STANDARD}
                  >
                    <h3 className="h-card-sub">{step.title}</h3>
                    <p className="body-std timeline-desc">{step.desc}</p>
                  </motion.div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
