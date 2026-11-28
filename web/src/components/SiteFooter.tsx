import { Reveal } from "./MotionPrimitives";

interface SiteFooterProps {
  onNavigate: (to: string) => void;
}

export function SiteFooter({ onNavigate }: SiteFooterProps) {
  function link(to: string, label: string) {
    return (
      <a
        href={to}
        className="footer-link"
        onClick={(e) => {
          e.preventDefault();
          onNavigate(to);
        }}
      >
        {label}
      </a>
    );
  }

  return (
    <footer className="site-footer-wrap">
      <div className="site-footer-frame">
        <div className="site-footer-inner">
          <div className="footer-grid">
            <Reveal y={24} className="footer-brand-col">
              <div className="brand-wordmark">Borbor</div>
              <p className="body-std footer-desc">
                Open-source tools for local sequence quality control and protein
                structure inspection.
              </p>
            </Reveal>

            <Reveal y={24} delay={0.06} className="footer-cols">
              <div>
                <div className="footer-col-title">Explore</div>
                <ul className="footer-list">
                  <li>{link("/#overview", "Overview")}</li>
                  <li>{link("/#sequence-analysis", "Sequence analysis")}</li>
                  <li>{link("/#structure-analysis", "Structure analysis")}</li>
                  <li>{link("/#privacy", "Privacy")}</li>
                </ul>
              </div>
              <div>
                <div className="footer-col-title">Workspace</div>
                <ul className="footer-list">
                  <li>{link("/studio", "Open Studio")}</li>
                  <li>{link("/studio?module=fasta", "FASTA")}</li>
                  <li>{link("/studio?module=fastq", "FASTQ")}</li>
                  <li>{link("/studio?module=structure", "PDB and mmCIF")}</li>
                </ul>
              </div>
            </Reveal>
          </div>
          <div className="footer-spacer" aria-hidden="true" />
        </div>

        <div className="footer-bottom-strip">
          <span>Borbor | Open-source scientific software</span>
        </div>
      </div>
    </footer>
  );
}
