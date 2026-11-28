import { Reveal, SurfaceButton } from "../MotionPrimitives";

interface OpenSourceSectionProps {
  onNavigate: (to: string) => void;
}

export function OpenSourceSection({ onNavigate }: OpenSourceSectionProps) {
  return (
    <section className="section-pad">
      <div className="container">
        <Reveal y={64} className="section-head">
          <h2 className="h-large">Built for open scientific work.</h2>
        </Reveal>

        <div className="oss-grid">
          <Reveal y={64} preset="soft" className="card-white oss-card">
            <h3 className="h-card">Open-source scientific engine</h3>
            <p className="body-intro">
              Borbor is being developed as an open-source research tool, with a
              Rust scientific engine that can eventually support browser and
              native workflows.
            </p>
            <div className="oss-actions">
              <SurfaceButton
                variant="primary"
                withArrow
                onClick={() => onNavigate("/studio")}
              >
                Open Studio
              </SurfaceButton>
            </div>
          </Reveal>

          <Reveal y={128} preset="soft" className="card-dark oss-card">
            <div className="card-dark-ambient" aria-hidden="true" />
            <div className="oss-dark-inner">
              <h3 className="h-card">Zero-backend architecture</h3>
              <p className="body-std">
                No accounts, no usage tiers and no server-side processing. Every
                calculation in the current release executes locally in your
                browser via WebAssembly and Web Workers.
              </p>
              <div className="oss-actions">
                <SurfaceButton
                  variant="inverse"
                  withArrow
                  onClick={() => onNavigate("/studio")}
                >
                  Open Studio
                </SurfaceButton>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
