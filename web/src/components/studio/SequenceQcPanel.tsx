import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { FileText, XCircle, RotateCcw, Download, AlertTriangle } from "lucide-react";
import { sniffFile, type SniffResult } from "../../services/file-validation";
import {
  downloadFastxCsv,
  downloadFastxJson,
} from "../../services/report-export";
import {
  exportSvgPlotPublicationFigure,
  type FigureDpi,
  type FigureSizeKey,
  type PlotFigureFormat,
} from "../../services/figure-export";
import { SurfaceButton } from "../MotionPrimitives";
import type {
  AlphabetOverride,
  BioError,
  FastxEnvelope,
  FastxFormat,
  LengthBin,
  ProgressSnapshot,
} from "../../types/results";
import type {
  FastxWorkerRequest,
  FastxWorkerResponse,
} from "../../types/worker-messages";

type JobStatus =
  | "Ready"
  | "Reading file"
  | "Decompressing"
  | "Analysing"
  | "Complete"
  | "Cancelled"
  | "Error";

export function SequenceQcPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [sniff, setSniff] = useState<SniffResult | null>(null);
  const [formatOverride, setFormatOverride] = useState<FastxFormat>("fastq");
  const [compressed, setCompressed] = useState(false);
  const [assemblyMode, setAssemblyMode] = useState(false);
  const [alphabetOverride, setAlphabetOverride] =
    useState<AlphabetOverride>("auto");

  const [status, setStatus] = useState<JobStatus>("Ready");
  const [progress, setProgress] = useState<ProgressSnapshot | null>(null);
  const [error, setError] = useState<BioError | null>(null);
  const [result, setResult] = useState<FastxEnvelope | null>(null);
  const [dragging, setDragging] = useState(false);

  const reduced = useReducedMotion();
  const workerRef = useRef<Worker | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const compressedRef = useRef<boolean>(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  const isRunning =
    status === "Reading file" ||
    status === "Decompressing" ||
    status === "Analysing";

  async function handleFileSelect(selected: File | null) {
    if (!selected) return;
    setFile(selected);
    setResult(null);
    setError(null);
    setProgress(null);
    setStatus("Ready");

    const info = await sniffFile(selected);
    setSniff(info);
    setCompressed(info.compressed);
    if (info.kind === "fasta") {
      setFormatOverride("fasta");
    } else if (info.kind === "fastq" || info.kind === "fastq.gz") {
      setFormatOverride("fastq");
    }
  }

  function ensureWorker(): Worker {
    if (!workerRef.current) {
      workerRef.current = new Worker(
        new URL("../../workers/fastx.worker.ts", import.meta.url),
        { type: "module" },
      );
      workerRef.current.onmessage = (ev: MessageEvent<FastxWorkerResponse>) => {
        const msg = ev.data;
        if (msg.jobId !== activeJobIdRef.current) return;

        switch (msg.type) {
          case "READY":
            setStatus(compressedRef.current ? "Decompressing" : "Analysing");
            break;
          case "PROGRESS":
            setStatus("Analysing");
            setProgress(msg.progress);
            break;
          case "RESULT":
            setResult(msg.envelope);
            setStatus("Complete");
            activeJobIdRef.current = null;
            break;
          case "ERROR":
            setError(msg.error);
            setStatus("Error");
            activeJobIdRef.current = null;
            break;
          case "CANCELLED":
            setStatus("Cancelled");
            activeJobIdRef.current = null;
            break;
        }
      };
      workerRef.current.onerror = (ev) => {
        setError({
          code: "INTERNAL_ERROR",
          severity: "error",
          message: ev.message || "Worker crashed during processing.",
          record_index: null,
          line: null,
          byte_offset: null,
          recoverable: false,
        });
        setStatus("Error");
        activeJobIdRef.current = null;
        workerRef.current?.terminate();
        workerRef.current = null;
      };
    }
    return workerRef.current;
  }

  function startAnalysis() {
    if (!file || isRunning) return;
    const jobId = crypto.randomUUID();
    activeJobIdRef.current = jobId;
    compressedRef.current = compressed;
    setStatus("Reading file");
    setError(null);
    setResult(null);
    setProgress(null);

    const worker = ensureWorker();
    const req: FastxWorkerRequest = {
      type: "START",
      jobId,
      file,
      compressed,
      config: {
        format: formatOverride,
        assembly_mode: formatOverride === "fasta" && assemblyMode,
        alphabet_override: alphabetOverride,
      },
    };
    worker.postMessage(req);
  }

  function cancelAnalysis() {
    const jobId = activeJobIdRef.current;
    if (!jobId || !workerRef.current) return;
    workerRef.current.postMessage({
      type: "CANCEL",
      jobId,
    } satisfies FastxWorkerRequest);
  }

  function clearSession() {
    if (isRunning) cancelAnalysis();
    activeJobIdRef.current = null;
    setFile(null);
    setSniff(null);
    setFormatOverride("fastq");
    setCompressed(false);
    setAssemblyMode(false);
    setAlphabetOverride("auto");
    setResult(null);
    setError(null);
    setProgress(null);
    setStatus("Ready");
    if (inputRef.current) inputRef.current.value = "";
  }

  const rep = result?.report;

  return (
    <div className="studio-panel-stack">
      <div
        className={`dropzone-card card-white ${dragging ? "dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFileSelect(e.dataTransfer.files?.[0] ?? null);
        }}
      >
        <div className="icon-tile">
          <FileText size={20} />
        </div>
        <h2 className="h-card">Choose a sequence file</h2>
        <p className="body-std">
          Select a FASTA or FASTQ file from your device.
        </p>
        <p className="compact">
          Supported: .fasta, .fa, .fna, .faa, .fastq, .fq, .fastq.gz, .fq.gz
        </p>
        <div className="dropzone-actions">
          <SurfaceButton
            variant="secondary"
            onClick={() => inputRef.current?.click()}
          >
            Choose file
          </SurfaceButton>
          <input
            ref={inputRef}
            type="file"
            hidden
            aria-label="Choose a sequence file"
            accept=".fasta,.fa,.fna,.faa,.fas,.pep,.fastq,.fq,.gz"
            onChange={(e) => void handleFileSelect(e.target.files?.[0] ?? null)}
          />
        </div>
      </div>

      {file && sniff && (
        <div className="card-white selected-file-card">
          <div className="selected-file-top">
            <div>
              <div className="h-card-sub">{file.name}</div>
              <div className="caption tabular">
                {file.size.toLocaleString()} bytes · {sniff.note}
              </div>
              {sniff.mismatch && (
                <div className="warn-inline">
                  <AlertTriangle size={14} />
                  <span>
                    Extension and content sniff disagree. Confirm format before
                    running.
                  </span>
                </div>
              )}
            </div>
            <div className="status-badge">
              <span className="compact">{status}</span>
            </div>
          </div>

          <div className="controls-row">
            <label className="control-field">
              <span className="caption">Format</span>
              <select
                value={formatOverride}
                disabled={isRunning}
                onChange={(e) => setFormatOverride(e.target.value as FastxFormat)}
              >
                <option value="fastq">FASTQ</option>
                <option value="fasta">FASTA</option>
              </select>
            </label>

            <label className="control-check">
              <input
                type="checkbox"
                checked={compressed}
                disabled={isRunning}
                onChange={(e) => setCompressed(e.target.checked)}
              />
              <span className="caption">Gzip stream</span>
            </label>

            {formatOverride === "fasta" && (
              <>
                <label className="control-check">
                  <input
                    type="checkbox"
                    checked={assemblyMode}
                    disabled={isRunning}
                    onChange={(e) => setAssemblyMode(e.target.checked)}
                  />
                  <span className="caption">Assembly mode (N50/L50)</span>
                </label>

                <label className="control-field">
                  <span className="caption">Alphabet</span>
                  <select
                    value={alphabetOverride}
                    disabled={isRunning}
                    onChange={(e) =>
                      setAlphabetOverride(e.target.value as AlphabetOverride)
                    }
                  >
                    <option value="auto">Auto</option>
                    <option value="nucleotide">Nucleotide</option>
                    <option value="protein">Protein</option>
                  </select>
                </label>
              </>
            )}

            <div className="controls-actions">
              <SurfaceButton
                variant="primary"
                disabled={isRunning}
                onClick={startAnalysis}
              >
                Run analysis
              </SurfaceButton>
              {isRunning && (
                <SurfaceButton variant="secondary" onClick={cancelAnalysis}>
                  <XCircle size={15} />
                  Cancel
                </SurfaceButton>
              )}
              <SurfaceButton variant="secondary" onClick={clearSession}>
                <RotateCcw size={15} />
                Clear
              </SurfaceButton>
            </div>
          </div>
        </div>
      )}

      {isRunning && (
        <div className="card-white status-banner" role="status" aria-live="polite">
          <div className="status-banner-title">{status}</div>
          {progress && (
            <div className="caption tabular">
              {progress.records_processed.toLocaleString()} records ·{" "}
              {progress.bases_processed.toLocaleString()} bases ·{" "}
              {progress.bytes_processed.toLocaleString()} bytes processed
            </div>
          )}
        </div>
      )}

      {status === "Cancelled" && (
        <div className="card-white status-banner" role="status">
          Analysis cancelled and Worker buffers released.
        </div>
      )}

      {error && (
        <motion.div
          className="card-white status-banner error"
          role="alert"
          initial={reduced ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
        >
          <strong>{error.code}:</strong> {error.message}
          {error.record_index !== null && ` (record ${error.record_index})`}
          {error.line !== null && ` [line ${error.line}]`}
        </motion.div>
      )}

      {rep && result && (
        <motion.div
          className="results-stack"
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="results-toolbar">
            <div>
              <h3 className="h-card">Analysis summary</h3>
              <div className="caption tabular">
                {rep.module} · engine v{rep.engine_version} ·{" "}
                {result.durationMs.toFixed(1)} ms
              </div>
            </div>
            <div className="toolbar-actions">
              <SurfaceButton
                variant="secondary"
                onClick={() => downloadFastxJson(result)}
              >
                <Download size={15} />
                Export JSON
              </SurfaceButton>
              <SurfaceButton
                variant="secondary"
                onClick={() => downloadFastxCsv(result)}
              >
                <Download size={15} />
                Export CSV
              </SurfaceButton>
            </div>
          </div>

          {rep.detected_alphabet === "ambiguous" && (
            <div className="card-white status-banner" role="status">
              <strong>Alphabet uncertain:</strong> This FASTA input contains
              only A/C/G/T characters and may represent either nucleotide or
              short peptide sequences. Select Nucleotide or Protein above and
              re-run if needed.
            </div>
          )}

          <div className="metrics-grid">
            <div className="card-white metric-tile">
              <div className="compact">Records</div>
              <div className="metric-num tabular">
                {rep.records_processed.toLocaleString()}
              </div>
            </div>
            <div className="card-white metric-tile">
              <div className="compact">Total bases / residues</div>
              <div className="metric-num tabular">
                {rep.length_stats.total_bases.toLocaleString()}
              </div>
            </div>
            <div className="card-white metric-tile">
              <div className="compact">Detected alphabet</div>
              <div className="metric-num">{rep.detected_alphabet}</div>
            </div>
            <div className="card-white metric-tile">
              <div className="compact">Length (min / median / max)</div>
              <div className="metric-num tabular">
                {rep.length_stats.min ?? "N/A"} /{" "}
                {rep.length_stats.median ?? "N/A"} /{" "}
                {rep.length_stats.max ?? "N/A"}
              </div>
            </div>

            {rep.nucleotide_composition && (
              <>
                <div className="card-white metric-tile">
                  <div className="compact">GC% (canonical denominator)</div>
                  <div className="metric-num tabular">
                    {rep.nucleotide_composition.gc_percent !== null
                      ? `${rep.nucleotide_composition.gc_percent.toFixed(2)}%`
                      : "N/A"}
                  </div>
                </div>
                <div className="card-white metric-tile">
                  <div className="compact">Ambiguous bases</div>
                  <div className="metric-num tabular">
                    {rep.nucleotide_composition.ambiguous_count.toLocaleString()}{" "}
                    (
                    {rep.nucleotide_composition.ambiguous_percent?.toFixed(2) ??
                      "0.00"}
                    %)
                  </div>
                </div>
              </>
            )}

            {rep.assembly_stats && (
              <div className="card-dark metric-tile">
                <div className="compact">Assembly N50 / L50</div>
                <div className="metric-num tabular">
                  {rep.assembly_stats.n50.toLocaleString()} bp / L50=
                  {rep.assembly_stats.l50}
                </div>
              </div>
            )}

            {rep.quality_stats && (
              <>
                <div className="card-white metric-tile">
                  <div className="compact">Mean Phred (Phred+33)</div>
                  <div className="metric-num tabular">
                    {rep.quality_stats.mean_phred !== null
                      ? rep.quality_stats.mean_phred.toFixed(2)
                      : "N/A"}
                  </div>
                </div>
                <div className="card-white metric-tile">
                  <div className="compact">Q20 / Q30 (base-weighted)</div>
                  <div className="metric-num tabular">
                    {rep.quality_stats.q20_percent?.toFixed(2) ?? "N/A"}% /{" "}
                    {rep.quality_stats.q30_percent?.toFixed(2) ?? "N/A"}%
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="charts-grid">
            {rep.quality_stats && rep.quality_stats.per_cycle.length > 0 && (
              <PerCycleChartCard
                filenameStem={(result.filename || "fastq").replace(/\.[^.]+$/, "")}
                encoding={rep.quality_stats.encoding}
                cycles={rep.quality_stats.per_cycle}
              />
            )}

            {rep.length_stats.histogram.length > 0 && (
              <LengthHistogramCard
                filenameStem={(result.filename || "sequence").replace(/\.[^.]+$/, "")}
                lengthStats={rep.length_stats}
              />
            )}
          </div>

          {rep.nucleotide_composition && (
            <div className="card-white detail-card">
              <h4 className="h-card-sub">Nucleotide composition</h4>
              <div className="data-table-wrap">
                <table className="data-table tabular">
                  <thead>
                    <tr>
                      <th>A</th>
                      <th>C</th>
                      <th>G</th>
                      <th>T</th>
                      <th>U</th>
                      <th>N</th>
                      <th>Other ambiguous</th>
                      <th>Invalid</th>
                      <th>GC denominator</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>{rep.nucleotide_composition.a.toLocaleString()}</td>
                      <td>{rep.nucleotide_composition.c.toLocaleString()}</td>
                      <td>{rep.nucleotide_composition.g.toLocaleString()}</td>
                      <td>{rep.nucleotide_composition.t.toLocaleString()}</td>
                      <td>{rep.nucleotide_composition.u.toLocaleString()}</td>
                      <td>{rep.nucleotide_composition.n.toLocaleString()}</td>
                      <td>
                        {rep.nucleotide_composition.other_ambiguous.toLocaleString()}
                      </td>
                      <td>
                        {rep.nucleotide_composition.invalid.toLocaleString()}
                      </td>
                      <td>
                        {rep.nucleotide_composition.gc_denominator.toLocaleString()}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {rep.protein_composition && (
            <div className="card-white detail-card">
              <h4 className="h-card-sub">Amino-acid composition</h4>
              <div className="data-table-wrap">
                <table className="data-table tabular">
                  <thead>
                    <tr>
                      {Object.keys(rep.protein_composition.counts).map((aa) => (
                        <th key={aa}>{aa}</th>
                      ))}
                      <th>Ambiguous / rare</th>
                      <th>Invalid</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {Object.values(rep.protein_composition.counts).map(
                        (cnt, idx) => (
                          <td key={idx}>{cnt.toLocaleString()}</td>
                        ),
                      )}
                      <td>
                        {rep.protein_composition.ambiguous_or_rare_count.toLocaleString()}
                      </td>
                      <td>
                        {rep.protein_composition.invalid_count.toLocaleString()}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {rep.warnings.length > 0 && (
            <div className="card-white detail-card">
              <h4 className="h-card-sub">
                Warnings ({rep.warnings.length})
              </h4>
              <ul className="detail-list">
                {rep.warnings.map((w, i) => (
                  <li key={i} className="body-std">
                    <strong>{w.code}:</strong> {w.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <details className="card-white detail-card">
            <summary className="h-card-sub">Methodology and assumptions</summary>
            <ul className="detail-list">
              {rep.methodology.quality_encoding && (
                <li className="body-std">
                  Quality encoding: {rep.methodology.quality_encoding}
                </li>
              )}
              {rep.methodology.gc_formula && (
                <li className="body-std">
                  GC formula: {rep.methodology.gc_formula}
                </li>
              )}
              {rep.methodology.q20_q30_definition && (
                <li className="body-std">
                  Q20/Q30: {rep.methodology.q20_q30_definition}
                </li>
              )}
              <li className="body-std">
                Length quantiles: {rep.methodology.length_quantile_method}
              </li>
              {rep.methodology.assembly_n50_definition && (
                <li className="body-std">
                  Assembly N50: {rep.methodology.assembly_n50_definition}
                </li>
              )}
            </ul>
          </details>
        </motion.div>
      )}
    </div>
  );
}

function PlotFigureToolbar({
  svgRef,
  filenameStem,
}: {
  svgRef: React.RefObject<SVGSVGElement | null>;
  filenameStem: string;
}) {
  const [sizeKey, setSizeKey] = useState<FigureSizeKey>("single");
  const [dpi, setDpi] = useState<FigureDpi>(600);
  const [note, setNote] = useState<string | null>(null);

  async function runExport(format: PlotFigureFormat) {
    if (!svgRef.current) return;
    try {
      const res = await exportSvgPlotPublicationFigure(svgRef.current, {
        filenameStem,
        sizeKey,
        dpi,
        format,
      });
      setNote(
        format === "svg"
          ? `Exported vector ${res.filename}`
          : `Exported ${res.filename} (${res.widthPx} x ${res.heightPx} px, ${dpi} DPI)`,
      );
    } catch (err) {
      setNote(
        `Export error: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  return (
    <div className="plot-export-bar">
      <div className="plot-export-controls">
        <select
          aria-label="Plot column width"
          value={sizeKey}
          onChange={(e) => setSizeKey(e.target.value as FigureSizeKey)}
        >
          <option value="single">85 mm (1-col)</option>
          <option value="double">174 mm (2-col)</option>
        </select>
        <select
          aria-label="Plot print DPI"
          value={dpi}
          onChange={(e) => setDpi(Number(e.target.value) as FigureDpi)}
        >
          <option value={600}>600 DPI</option>
          <option value={300}>300 DPI</option>
        </select>
        <button
          type="button"
          className="mini-action-btn"
          onClick={() => void runExport("svg")}
        >
          SVG
        </button>
        <button
          type="button"
          className="mini-action-btn"
          onClick={() => void runExport("png")}
        >
          PNG
        </button>
        <button
          type="button"
          className="mini-action-btn"
          onClick={() => void runExport("tiff")}
        >
          TIFF
        </button>
      </div>
      {note && <div className="compact tabular figure-note">{note}</div>}
    </div>
  );
}

function PerCycleChartCard({
  filenameStem,
  encoding,
  cycles,
}: {
  filenameStem: string;
  encoding: string;
  cycles: { cycle: number; mean: number }[];
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  return (
    <div className="card-white chart-card">
      <h4 className="h-card-sub">Per-cycle mean Phred quality ({encoding})</h4>
      <PerCyclePlot svgRef={svgRef} cycles={cycles} />
      <PlotFigureToolbar
        svgRef={svgRef}
        filenameStem={`${filenameStem}.per-cycle-quality`}
      />
    </div>
  );
}

function LengthHistogramCard({
  filenameStem,
  lengthStats,
}: {
  filenameStem: string;
  lengthStats: FastxEnvelope["report"]["length_stats"];
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  return (
    <div className="card-white chart-card">
      <h4 className="h-card-sub">Sequence length distribution</h4>
      <LengthHistogram svgRef={svgRef} bins={lengthStats.histogram} />
      <div className="compact tabular" style={{ marginTop: 8 }}>
        Mean: {lengthStats.mean?.toFixed(2) ?? "N/A"} · Q25:{" "}
        {lengthStats.q25 ?? "N/A"} · Q75: {lengthStats.q75 ?? "N/A"} · P90:{" "}
        {lengthStats.p90 ?? "N/A"}
      </div>
      <PlotFigureToolbar
        svgRef={svgRef}
        filenameStem={`${filenameStem}.length-distribution`}
      />
    </div>
  );
}

function PerCyclePlot({
  svgRef,
  cycles,
}: {
  svgRef: React.RefObject<SVGSVGElement | null>;
  cycles: { cycle: number; mean: number }[];
}) {
  const width = 560;
  const height = 190;
  const padL = 40;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const maxCycle = cycles[cycles.length - 1]?.cycle || 1;
  const plotH = height - padT - padB;
  const yForQ = (q: number) => height - padB - (Math.min(42, q) / 42) * plotH;

  const points = cycles
    .map((c) => {
      const x =
        padL +
        ((c.cycle - 1) / Math.max(1, maxCycle - 1)) * (width - padL - padR);
      const y = yForQ(c.mean);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${width} ${height}`}
      className="plot-svg"
      role="img"
      aria-label="Per-cycle mean Phred quality plot"
    >
      {[20, 30].map((q) => (
        <g key={q}>
          <line
            x1={padL}
            y1={yForQ(q)}
            x2={width - padR}
            y2={yForQ(q)}
            stroke="#E0E2E6"
            strokeDasharray="3 3"
          />
          <text x={6} y={yForQ(q) + 4} fontSize="10" fill="#61646B">
            Q{q}
          </text>
        </g>
      ))}
      <line
        x1={padL}
        y1={height - padB}
        x2={width - padR}
        y2={height - padB}
        stroke="#24242A"
        strokeWidth="1"
      />
      <line
        x1={padL}
        y1={padT}
        x2={padL}
        y2={height - padB}
        stroke="#24242A"
        strokeWidth="1"
      />
      <polyline fill="none" stroke="#121218" strokeWidth="2" points={points} />
      <text x={6} y={padT + 8} fontSize="10" fill="#44454C">
        Q42
      </text>
      <text x={12} y={height - padB} fontSize="10" fill="#44454C">
        Q0
      </text>
      <text x={width / 2 - 42} y={height - 6} fontSize="11" fill="#24242A">
        Read cycle (1 to {maxCycle})
      </text>
    </svg>
  );
}

function LengthHistogram({
  svgRef,
  bins,
}: {
  svgRef: React.RefObject<SVGSVGElement | null>;
  bins: LengthBin[];
}) {
  const width = 560;
  const height = 190;
  const padL = 40;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const maxCount = Math.max(1, ...bins.map((b) => b.count));
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const barW = Math.max(6, plotW / bins.length - 4);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${width} ${height}`}
      className="plot-svg"
      role="img"
      aria-label="Sequence length histogram"
    >
      <line
        x1={padL}
        y1={height - padB}
        x2={width - padR}
        y2={height - padB}
        stroke="#24242A"
        strokeWidth="1"
      />
      <line
        x1={padL}
        y1={padT}
        x2={padL}
        y2={height - padB}
        stroke="#24242A"
        strokeWidth="1"
      />
      {bins.map((b, i) => {
        const h = (b.count / maxCount) * plotH;
        const x = padL + i * (plotW / bins.length) + 2;
        const y = height - padB - h;
        return (
          <rect
            key={`${b.start}-${b.end}`}
            x={x}
            y={y}
            width={barW}
            height={h}
            rx={2}
            fill="#24242A"
          />
        );
      })}
      <text x={6} y={padT + 8} fontSize="10" fill="#44454C">
        {maxCount}
      </text>
      <text x={16} y={height - padB} fontSize="10" fill="#44454C">
        0
      </text>
      <text x={width / 2 - 42} y={height - 6} fontSize="11" fill="#24242A">
        Length (bp / aa)
      </text>
    </svg>
  );
}
