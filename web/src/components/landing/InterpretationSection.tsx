import { Reveal } from "../MotionPrimitives";

export function InterpretationSection() {
  return (
    <section className="section-pad">
      <div className="container">
        <div className="interp-head-grid">
          <Reveal y={96} preset="soft">
            <h2 className="h-large">Honest, clear results.</h2>
          </Reveal>
          <Reveal y={140} preset="soft">
            <p className="body-intro">
              Research tools should separate what was directly measured from what
              was assumed, so every figure and table stands up to review.
            </p>
          </Reveal>
        </div>

        <div className="interp-cards">
          <Reveal y={64} preset="soft" className="card-white interp-card">
            <h3 className="h-card">What is measured</h3>
            <p className="body-std">
              Exact record counts, quality scores, variant classifications,
              alignment scores, and molecular inventories with clear units.
            </p>
          </Reveal>

          <Reveal y={64} delay={0.06} preset="soft" className="card-white interp-card">
            <h3 className="h-card">What is assumed</h3>
            <p className="body-std">
              Quality encoding and scoring matrices are stated openly, and
              AlphaFold pLDDT display is only enabled when you choose it.
            </p>
          </Reveal>

          <Reveal y={32} delay={0.12} preset="soft" className="card-dark interp-card">
            <div className="card-dark-ambient" aria-hidden="true" />
            <div className="interp-dark-inner">
              <h3 className="h-card">What is never claimed</h3>
              <p className="body-std">
                VCF summaries never make clinical diagnoses, missing annotations
                stay unmarked, and no formal clash scores are invented.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
