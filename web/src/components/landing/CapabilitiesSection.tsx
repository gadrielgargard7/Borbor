import { Reveal } from "../MotionPrimitives";

export function CapabilitiesSection() {
  return (
    <section id="capabilities" className="section-pad">
      <div className="container">
        <Reveal y={64} className="section-head">
          <h2 className="h-large">
            Scientific analysis without unnecessary complexity.
          </h2>
          <p className="body-intro section-sub">
            Open sequence and structure files, inspect their contents and review
            meaningful measurements without sending research data to another
            service.
          </p>
        </Reveal>

        <div className="cap-grid">
          <Reveal y={96} preset="soft" fade={false} className="cap-card card-white">
            <div className="cap-illus" aria-hidden="true">
              <div className="illus-ui-box">
                <div className="illus-row-head">
                  <span>FASTA</span>
                  <span className="illus-pill">.fasta / .fa / .fna / .faa</span>
                </div>
                <div className="illus-bars">
                  <div className="illus-bar" style={{ width: "84%" }} />
                  <div className="illus-bar" style={{ width: "62%" }} />
                  <div className="illus-bar" style={{ width: "71%" }} />
                </div>
                <div className="illus-footer-labels">
                  <span>Composition</span>
                  <span>GC%</span>
                  <span>N50 / L50</span>
                </div>
              </div>
              <div className="cap-fade" />
            </div>
            <div className="cap-body">
              <h3 className="h-card">FASTA sequence statistics</h3>
              <p className="body-std">
                Inspect sequence counts, nucleotide composition, GC content,
                sequence lengths and assembly statistics.
              </p>
            </div>
          </Reveal>

          <Reveal y={128} preset="soft" fade={false} className="cap-card card-white">
            <div className="cap-illus" aria-hidden="true">
              <div className="illus-ui-box">
                <svg viewBox="0 0 240 96" className="illus-svg">
                  <line x1="20" y1="80" x2="224" y2="80" stroke="#C9CDD2" strokeWidth="1" />
                  <line x1="20" y1="16" x2="20" y2="80" stroke="#C9CDD2" strokeWidth="1" />
                  <path
                    d="M 24 34 Q 70 28 120 32 T 220 44"
                    fill="none"
                    stroke="#24242A"
                    strokeWidth="2"
                  />
                  <path
                    d="M 24 46 Q 70 42 120 46 T 220 62"
                    fill="none"
                    stroke="#94979E"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                </svg>
                <div className="illus-footer-labels">
                  <span>Phred+33</span>
                  <span>Per-cycle</span>
                  <span>Q20 / Q30</span>
                </div>
              </div>
              <div className="cap-fade" />
            </div>
            <div className="cap-body">
              <h3 className="h-card">FASTQ quality profiles</h3>
              <p className="body-std">
                Review read counts, read-length distributions, per-cycle quality
                and Q20/Q30 measurements.
              </p>
            </div>
          </Reveal>

          <Reveal y={160} preset="soft" fade={false} className="cap-card card-white">
            <div className="cap-illus" aria-hidden="true">
              <div className="illus-ui-box">
                <svg viewBox="0 0 240 96" className="illus-svg">
                  <circle cx="88" cy="48" r="24" fill="none" stroke="#94979E" strokeWidth="1.5" />
                  <circle cx="136" cy="44" r="18" fill="none" stroke="#24242A" strokeWidth="1.8" />
                  <line x1="108" y1="44" x2="120" y2="44" stroke="#44454C" strokeWidth="1.5" />
                  <circle cx="88" cy="48" r="4" fill="#24242A" />
                  <circle cx="136" cy="44" r="4" fill="#44454C" />
                </svg>
                <div className="illus-footer-labels">
                  <span>Models</span>
                  <span>Chains</span>
                  <span>Mol* 3D</span>
                </div>
              </div>
              <div className="cap-fade" />
            </div>
            <div className="cap-body">
              <h3 className="h-card">Protein structure analysis</h3>
              <p className="body-std">
                Inspect PDB and mmCIF structures through atom, residue, chain
                and model summaries, alongside interactive 3D visualization.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
