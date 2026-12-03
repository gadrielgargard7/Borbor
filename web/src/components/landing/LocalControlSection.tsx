import { ShieldCheck, HardDrive, FileSearch, Scale } from "lucide-react";
import { Reveal } from "../MotionPrimitives";

export function LocalControlSection() {
  return (
    <section id="privacy" className="section-pad">
      <div className="container">
        <Reveal y={64} className="section-head">
          <h2 className="h-large">Your data stays yours.</h2>
          <p className="body-intro section-sub">
            Every calculation runs inside your browser, so sensitive lab data
            never leaves your computer.
          </p>
        </Reveal>

        <div className="control-bento">
          <Reveal y={64} preset="soft" className="card-white control-card">
            <div className="icon-tile">
              <HardDrive size={18} />
            </div>
            <h3 className="h-card">Stays on device</h3>
            <p className="body-std">
              Your sequences, variants, and structures stay in local memory
              throughout every step.
            </p>
          </Reveal>

          <Reveal y={80} preset="soft" className="card-white control-card">
            <div className="icon-tile">
              <ShieldCheck size={18} />
            </div>
            <h3 className="h-card">Zero file uploads</h3>
            <p className="body-std">
              No file contents, coordinates, or results are ever sent to an
              external server.
            </p>
          </Reveal>

          <Reveal y={96} preset="soft" className="card-white control-card">
            <div className="icon-tile">
              <FileSearch size={18} />
            </div>
            <h3 className="h-card">Clear methods</h3>
            <p className="body-std">
              Every report records its exact formulas, scoring parameters, and
              assumptions alongside the numbers.
            </p>
          </Reveal>

          <Reveal y={112} preset="soft" className="card-dark control-card control-card-dark">
            <div className="card-dark-ambient" aria-hidden="true" />
            <div className="control-card-inner">
              <div className="icon-tile">
                <Scale size={18} />
              </div>
              <h3 className="h-card">No guesswork</h3>
              <p className="body-std">
                Missing annotations stay clearly marked as missing, and QC
                metrics never overreach into clinical claims.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
