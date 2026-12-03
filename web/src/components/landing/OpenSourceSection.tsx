import { Reveal, SurfaceButton } from "../MotionPrimitives";

interface OpenSourceSectionProps {
  onNavigate: (to: string) => void;
}

export function OpenSourceSection({ onNavigate }: OpenSourceSectionProps) {
  return (
    <section className="section-pad">
      <div className="container">
        <Reveal y={64} className="section-head">
          <h2 className="h-large">Free and open source.</h2>
        </Reveal>

        <div className="oss-grid">
          <Reveal y={64} preset="soft" className="card-white oss-card">
            <h3 className="h-card">Open scientific tools</h3>
            <p className="body-intro">
              Borbor is open-source software you can inspect, run, and verify
              yourself for reproducible lab and classroom work.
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
              <h3 className="h-card">No accounts, no servers</h3>
              <p className="body-std">
                Open the Studio and start working immediately. There are no
                sign-ups, usage limits, file queues, or remote uploads.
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
