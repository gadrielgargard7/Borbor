import { ShieldCheck, HardDrive, FileSearch, Scale } from "lucide-react";
import { Reveal } from "../MotionPrimitives";

export function LocalControlSection() {
  return (
    <section id="privacy" className="section-pad">
      <div className="container">
        <Reveal y={64} className="section-head">
          <h2 className="h-large">Your research data stays under your control.</h2>
          <p className="body-intro section-sub">
            Borbor is designed around local processing. The scientific analysis
            runs in your browser rather than requiring a remote file-processing
            service.
          </p>
        </Reveal>

        <div className="control-bento">
          <Reveal y={64} preset="soft" className="card-white control-card">
            <div className="icon-tile">
              <HardDrive size={18} />
            </div>
            <h3 className="h-card">Local processing</h3>
            <p className="body-std">
              Selected research files are read and analysed within the browser.
            </p>
          </Reveal>

          <Reveal y={80} preset="soft" className="card-white control-card">
            <div className="icon-tile">
              <ShieldCheck size={18} />
            </div>
            <h3 className="h-card">No research-file uploads</h3>
            <p className="body-std">
              The application does not send selected file contents to an
              external processing endpoint.
            </p>
          </Reveal>

          <Reveal y={96} preset="soft" className="card-white control-card">
            <div className="icon-tile">
              <FileSearch size={18} />
            </div>
            <h3 className="h-card">Transparent calculations</h3>
            <p className="body-std">
              Measurements are accompanied by their calculation methods, relevant
              assumptions and limitations.
            </p>
          </Reveal>

          <Reveal y={112} preset="soft" className="card-dark control-card control-card-dark">
            <div className="card-dark-ambient" aria-hidden="true" />
            <div className="control-card-inner">
              <div className="icon-tile">
                <Scale size={18} />
              </div>
              <h3 className="h-card">Scientific restraint</h3>
              <p className="body-std">
                Results should explain what was measured, how it was measured
                and what cannot be concluded from the available data.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
