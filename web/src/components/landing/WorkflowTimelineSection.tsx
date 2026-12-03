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
    title: "Pick a file",
    desc: "Choose a FASTA, FASTQ, VCF, PDB, or mmCIF file from your computer, or paste sequences to align.",
    icon: FilePlus2,
  },
  {
    title: "Automatic format check",
    desc: "Borbor inspects the start of your file and warns you if the contents do not match the filename.",
    icon: FileCheck2,
  },
  {
    title: "Stream large inputs",
    desc: "Large and gzipped files are read piece by piece in the background so your browser stays responsive.",
    icon: Cpu,
  },
  {
    title: "Compute exact metrics",
    desc: "Quality statistics, variant tallies, alignments, or structural counts are calculated cleanly on your device.",
    icon: Calculator,
  },
  {
    title: "Inspect visuals & tables",
    desc: "Explore interactive charts, alignment tracks, variant previews, and 3D molecular views.",
    icon: BarChart3,
  },
  {
    title: "Export reports & figures",
    desc: "Download JSON and CSV summaries, aligned FASTA, or 300/600 DPI journal-sized figures.",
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
          <h2 className="h-large">How it works.</h2>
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
