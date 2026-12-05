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
                Private, open-source biology analysis tools that run directly
                on your device.
              </p>
            </Reveal>

            <Reveal y={24} delay={0.06} className="footer-cols">
              <div>
                <div className="footer-col-title">Explore</div>
                <ul className="footer-list">
                  <li>{link("/#overview", "Overview")}</li>
                  <li>{link("/#capabilities", "Tools")}</li>
                  <li>{link("/#sequence-analysis", "Formats")}</li>
                  <li>{link("/#privacy", "Privacy")}</li>
                </ul>
              </div>
              <div>
                <div className="footer-col-title">Studio</div>
                <ul className="footer-list">
                  <li>{link("/studio?module=sequence", "Sequence QC")}</li>
                  <li>{link("/studio?module=structure", "3D Structure")}</li>
                  <li>{link("/studio?module=vcf", "Variant QC")}</li>
                  <li>{link("/studio?module=align", "Pairwise Alignment")}</li>
                </ul>
              </div>
            </Reveal>
          </div>
          <div className="footer-spacer" aria-hidden="true" />
        </div>

        <div className="footer-bottom-strip">
          <span>
            Borbor | Open-source biology workbench by{" "}
            <a
              href="https://gadrielgargard.com"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-author-link"
            >
              Gadriel Borbor Gargard
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
