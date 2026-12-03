import { Reveal } from "../MotionPrimitives";

const ROW_1 = [
  {
    title: "Sequence & read totals",
    desc: "Exact counts of every read, sequence, base, or residue in your file.",
    dark: false,
    span: "narrow",
    y: 48,
  },
  {
    title: "Base composition",
    desc: "Letter-by-letter nucleotide or amino acid tallies with ambiguous bases shown separately.",
    dark: false,
    span: "narrow",
    y: 72,
  },
  {
    title: "GC content",
    desc: "GC percentage measured across canonical A, C, G, T, and U bases only.",
    dark: false,
    span: "narrow",
    y: 96,
  },
  {
    title: "Length spread & N50",
    desc: "Minimum, maximum, mean, median, quantiles, histograms, and assembly N50 and L50.",
    dark: true,
    span: "wide",
    y: 120,
  },
];

const ROW_2 = [
  {
    title: "Quality by cycle",
    desc: "Mean, median, and spread of quality scores along every read position.",
    dark: false,
    span: "medium",
    y: 64,
  },
  {
    title: "Q20 & Q30 rates",
    desc: "Exact share of bases meeting high-accuracy Q20 and Q30 thresholds.",
    dark: false,
    span: "wide",
    y: 88,
  },
  {
    title: "Variant & Ti/Tv metrics",
    desc: "SNVs, indels, filter tags, and canonical transition-to-transversion ratios.",
    dark: false,
    span: "small",
    y: 112,
  },
  {
    title: "Structure & figure exports",
    desc: "Chain, ligand, and B-factor tables plus 300 and 600 DPI journal figures.",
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
          <h2 className="h-large">Clear, honest numbers.</h2>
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
