import { Reveal } from "../MotionPrimitives";

export function CapabilitiesSection() {
  return (
    <section id="capabilities" className="section-pad">
      <div className="container">
        <Reveal y={64} className="section-head">
          <h2 className="h-large">Four core tools.</h2>
          <p className="body-intro section-sub">
            Inspect sequences, variants, alignments, and 3D structures right away
            without sending your data anywhere.
          </p>
        </Reveal>

        <div className="cap-grid">
          <Reveal y={96} preset="soft" fade={false} className="cap-card card-white">
            <div className="cap-illus" aria-hidden="true">
              <div className="illus-ui-box">
                <div className="illus-row-head">
                  <span>FASTA & FASTQ</span>
                  <span className="illus-pill">.fasta / .fastq.gz</span>
                </div>
                <div className="illus-bars">
                  <div className="illus-bar" style={{ width: "84%" }} />
                  <div className="illus-bar" style={{ width: "62%" }} />
                  <div className="illus-bar" style={{ width: "71%" }} />
                </div>
                <div className="illus-footer-labels">
                  <span>GC%</span>
                  <span>Q20 / Q30</span>
                  <span>N50 / L50</span>
                </div>
              </div>
              <div className="cap-fade" />
            </div>
            <div className="cap-body">
              <h3 className="h-card">Sequence quality</h3>
              <p className="body-std">
                Check read counts, base composition, GC content, quality scores,
                and assembly contiguity in seconds.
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
                  <span>VCF Ti/Tv</span>
                  <span>BLOSUM62</span>
                  <span>Global / Local</span>
                </div>
              </div>
              <div className="cap-fade" />
            </div>
            <div className="cap-body">
              <h3 className="h-card">Variants & alignments</h3>
              <p className="body-std">
                Summarize VCF variant classes and filters, or align DNA and
                protein sequences side by side.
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
                  <span>Mol* 3D</span>
                  <span>Chains</span>
                  <span>600 DPI</span>
                </div>
              </div>
              <div className="cap-fade" />
            </div>
            <div className="cap-body">
              <h3 className="h-card">3D structures & figures</h3>
              <p className="body-std">
                Explore PDB and mmCIF structures in 3D, check chains and ligands,
                and export journal-ready PNG, TIFF, or SVG figures.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
