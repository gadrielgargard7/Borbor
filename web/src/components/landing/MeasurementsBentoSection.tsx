import { Reveal } from "../MotionPrimitives";

const ROW_1 = [
  {
    title: "Read and sequence counts",
    desc: "Exact record totals and sequenced base or residue counts.",
    dark: false,
    span: "narrow",
    y: 48,
  },
  {
    title: "Base composition",
    desc: "Individual nucleotide or amino-acid counts with ambiguity tracking.",
    dark: false,
    span: "narrow",
    y: 72,
  },
  {
    title: "GC content",
    desc: "Canonical GC percentage excluding ambiguous bases from the denominator.",
    dark: false,
    span: "narrow",
    y: 96,
  },
  {
    title: "Read-length distribution",
    desc: "Minimum, maximum, arithmetic mean, median, quantiles and deterministic length histograms.",
    dark: true,
    span: "wide",
    y: 120,
  },
];

const ROW_2 = [
  {
    title: "Per-cycle quality",
    desc: "Positional Phred+33 mean, median and interquartile summaries across reads.",
    dark: false,
    span: "medium",
    y: 64,
  },
  {
    title: "Q20 and Q30",
    desc: "Base-weighted fraction of quality-scored bases meeting Q20 and Q30 thresholds.",
    dark: false,
    span: "wide",
    y: 88,
  },
  {
    title: "Atom and residue inventory",
    desc: "Observed atom, residue, element, occupancy and B-factor summaries.",
    dark: false,
    span: "small",
    y: 112,
  },
  {
    title: "Chain and model summaries",
    desc: "Per-chain polymer and hetero counts alongside model totals.",
    dark: false,
    span: "small",
    y: 136,
  },
];

export function MeasurementsBentoSection() {
  return (
    <section className="section-pad">
      <div className="container">
        <Reveal y={64} className="section-head">
          <h2 className="h-large">Measurements that help you inspect the data.</h2>
        </Reveal>

        <div className="meas-row-1">
          {ROW_1.map((card) => (
            <Reveal
              key={card.title}
              y={card.y}
              preset="soft"
              className={`${card.dark ? "card-dark" : "card-white"} meas-card`}
            >
              {card.dark && (
                <div className="card-dark-ambient" aria-hidden="true" />
              )}
              <div className="meas-card-inner">
                <h3 className="h-card-sub">{card.title}</h3>
                <p className="body-std">{card.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="meas-row-2">
          {ROW_2.map((card) => (
            <Reveal
              key={card.title}
              y={card.y}
              preset="soft"
              className="card-white meas-card"
            >
              <div className="meas-card-inner">
                <h3 className="h-card-sub">{card.title}</h3>
                <p className="body-std">{card.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
