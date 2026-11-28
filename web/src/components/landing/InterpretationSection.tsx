import { Reveal } from "../MotionPrimitives";

export function InterpretationSection() {
  return (
    <section className="section-pad">
      <div className="container">
        <div className="interp-head-grid">
          <Reveal y={96} preset="soft">
            <h2 className="h-large">Measurements deserve clear interpretation.</h2>
          </Reveal>
          <Reveal y={140} preset="soft">
            <p className="body-intro">
              Scientific software should distinguish direct observations from
              assumptions and estimates. Borbor must make those distinctions
              visible.
            </p>
          </Reveal>
        </div>

        <div className="interp-cards">
          <Reveal y={64} preset="soft" className="card-white interp-card">
            <h3 className="h-card">What was measured</h3>
            <p className="body-std">
              Every metric reports its exact count, formula, unit and
              denominator, including base-weighted Q20/Q30 and canonical GC%.
            </p>
          </Reveal>

          <Reveal y={64} delay={0.06} preset="soft" className="card-white interp-card">
            <h3 className="h-card">What was assumed</h3>
            <p className="body-std">
              FASTQ scoring assumes Phred+33 encoding. B-factor values are
              reported as raw B-factors unless the user explicitly selects pLDDT
              convention display.
            </p>
          </Reveal>

          <Reveal y={32} delay={0.12} preset="soft" className="card-dark interp-card">
            <div className="card-dark-ambient" aria-hidden="true" />
            <div className="interp-dark-inner">
              <h3 className="h-card">What cannot be concluded</h3>
              <p className="body-std">
                Absent annotations are labelled Not provided or Not assessed.
                Numbering gaps are never reported as missing residues, and no
                formal clash or Ramachandran scores are claimed.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
