import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { FileText, ShieldCheck, Upload } from "lucide-react";
import { ArrowWindow, SurfaceButton, TextResolve } from "../MotionPrimitives";
import { TRANSITION_MOUNT } from "../../motion/presets";

interface HeroSectionProps {
  onNavigate: (to: string) => void;
}

const FORMATS = ["FASTA", "FASTQ", "PDB", "mmCIF"];

function CountUpMetric({
  target,
  label,
  delayMs,
}: {
  target: number;
  label: string;
  delayMs: number;
}) {
  const reduced = useReducedMotion();
  const [val, setVal] = useState(reduced ? target : 0);

  useEffect(() => {
    if (reduced || target === 0) {
      setVal(target);
      return;
    }
    let raf = 0;
    const timer = window.setTimeout(() => {
      const start = performance.now();
      const dur = 900;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        setVal(Math.round(eased * target));
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, delayMs);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [target, delayMs, reduced]);

  return (
    <div className="hero-metric">
      <div className="hero-metric-num tabular">{val}</div>
      <div className="caption">{label}</div>
    </div>
  );
}

export function HeroSection({ onNavigate }: HeroSectionProps) {
  const reduced = useReducedMotion();
  const [glassHovered, setGlassHovered] = useState(false);

  return (
    <section id="overview" className="hero-section">
      <div className="container">
        <motion.div
          className="hero-panel"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={
            reduced
              ? { duration: 0.1 }
              : { ...TRANSITION_MOUNT, delay: 0.1 }
          }
        >
          <div className="hero-grid">
            <div className="hero-left">
              <TextResolve
                text="Sequence and structure analysis, in your browser."
                className="h-hero"
                as="h1"
              />

              <motion.p
                className="body-intro hero-copy"
                initial={reduced ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduced ? { duration: 0.1 } : { duration: 0.4, delay: 0.4 }
                }
              >
                Borbor brings genomic sequence quality control and protein
                structure inspection into one local research workspace. Select a
                file, run the available analysis and review your results on your
                device.
              </motion.p>

              <motion.div
                className="hero-cta-row"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={
                  reduced ? { duration: 0.1 } : { duration: 0.4, delay: 0.6 }
                }
              >
                <SurfaceButton
                  variant="primary"
                  withArrow
                  onClick={() => onNavigate("/studio")}
                >
                  Open Studio
                </SurfaceButton>
                <SurfaceButton
                  variant="secondary"
                  onClick={() => onNavigate("/#capabilities")}
                >
                  Explore capabilities
                </SurfaceButton>
              </motion.div>

              <motion.div
                className="hero-metrics-row"
                initial={reduced ? false : { opacity: 0, y: 48 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduced ? { duration: 0.1 } : { duration: 0.4, delay: 0.9 }
                }
              >
                <CountUpMetric
                  target={4}
                  label="supported formats"
                  delayMs={900}
                />
                <CountUpMetric
                  target={2}
                  label="analysis areas"
                  delayMs={900}
                />
                <CountUpMetric
                  target={0}
                  label="remote file uploads"
                  delayMs={900}
                />
              </motion.div>
            </div>

            <div className="hero-right">
              <div className="hero-preview-card" aria-label="Borbor Studio preview">
                <div className="preview-topbar">
                  <span className="preview-brand">Borbor Studio</span>
                  <div className="preview-tabs">
                    <span className="preview-tab active">Sequence QC</span>
                    <span className="preview-tab">Structure</span>
                  </div>
                </div>

                <div className="preview-drop">
                  <div className="icon-tile">
                    <Upload size={18} />
                  </div>
                  <div className="preview-drop-title">Choose a sequence file</div>
                  <div className="compact">
                    FASTA, FASTQ, FASTQ.GZ, PDB or mmCIF
                  </div>
                  <div className="preview-status-row">
                    <span className="status-dot" />
                    <span className="compact">Ready for local analysis</span>
                  </div>
                </div>

                <div className="preview-formats-row">
                  {FORMATS.map((fmt) => (
                    <span key={fmt} className="preview-fmt-chip">
                      <FileText size={12} />
                      {fmt}
                    </span>
                  ))}
                </div>
              </div>

              <a
                href="/studio"
                className="hero-glass-card"
                onMouseEnter={() => setGlassHovered(true)}
                onMouseLeave={() => setGlassHovered(false)}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate("/studio");
                }}
              >
                <div className="glass-content">
                  <div className="glass-title-row">
                    <ShieldCheck size={16} />
                    <span>Local processing</span>
                  </div>
                  <div className="compact">
                    Research files remain on your device.
                  </div>
                </div>
                <ArrowWindow hovered={glassHovered} size={16} />
              </a>
            </div>
          </div>
        </motion.div>
      </div>

      <FormatMarquee />
    </section>
  );
}

function FormatMarquee() {
  const reduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef(0);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (!draggingRef.current && trackRef.current) {
        const halfWidth = trackRef.current.scrollWidth / 2;
        if (halfWidth > 0) {
          offsetRef.current -= 30 * dt; // 30px per second linear
          if (offsetRef.current <= -halfWidth) {
            offsetRef.current += halfWidth;
          } else if (offsetRef.current > 0) {
            offsetRef.current -= halfWidth;
          }
          trackRef.current.style.transform = `translate3d(${offsetRef.current}px, 0, 0)`;
        }
      }
      raf = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      lastTime = performance.now();
    };
    document.addEventListener("visibilitychange", onVisibility);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduced]);

  const items = ["FASTA", "FASTQ", "PDB", "mmCIF", "FASTA", "FASTQ", "PDB", "mmCIF"];

  return (
    <motion.div
      className="container marquee-wrap"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduced ? { duration: 0.1 } : { duration: 0.4, delay: 0.3 }}
    >
      <div
        className="marquee-viewport"
        onPointerDown={(e) => {
          if (reduced || e.pointerType === "touch") return;
          draggingRef.current = true;
          lastXRef.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current || !trackRef.current) return;
          const dx = e.clientX - lastXRef.current;
          lastXRef.current = e.clientX;
          const halfWidth = trackRef.current.scrollWidth / 2;
          offsetRef.current += dx;
          if (halfWidth > 0) {
            if (offsetRef.current <= -halfWidth) offsetRef.current += halfWidth;
            if (offsetRef.current > 0) offsetRef.current -= halfWidth;
          }
          trackRef.current.style.transform = `translate3d(${offsetRef.current}px, 0, 0)`;
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerLeave={() => {
          draggingRef.current = false;
        }}
      >
        <div ref={trackRef} className={`marquee-track ${reduced ? "reduced" : ""}`}>
          <div className="marquee-group">
            {items.map((fmt, i) => (
              <span key={`a-${i}`} className="marquee-item">
                {fmt}
              </span>
            ))}
          </div>
          {!reduced && (
            <div className="marquee-group" aria-hidden="true">
              {items.map((fmt, i) => (
                <span key={`b-${i}`} className="marquee-item">
                  {fmt}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
