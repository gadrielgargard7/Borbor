import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { SurfaceButton } from "../MotionPrimitives";
import { sniffFile, type SniffResult } from "../../services/file-validation";
import { downloadVcfCsv, downloadVcfJson } from "../../services/report-export";
import type { BioError, VcfEnvelope, VcfProgressSnapshot } from "../../types/results";
import type { VcfWorkerRequest, VcfWorkerResponse } from "../../types/worker-messages";

type PanelState = "idle" | "ready" | "running" | "done" | "cancelled" | "error";

const BUILTIN_VCF_SAMPLE = [
  "##fileformat=VCFv4.2",
  "##source=BorborSyntheticSample",
  "##contig=<ID=chr1,length=248956422>",
  "##contig=<ID=chr7,length=159345973>",
  "##contig=<ID=chr17,length=83257441>",
  '##INFO=<ID=DP,Number=1,Type=Integer,Description="Approximate read depth">',
  '##FILTER=<ID=PASS,Description="All filters passed">',
  '##FILTER=<ID=LowQual,Description="Low quality call">',
  '##FORMAT=<ID=GT,Number=1,Type=String,Description="Genotype">',
  "#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tFORMAT\tSAMPLE_A\tSAMPLE_B",
  "chr1\t14370\trs6054257\tG\tA\t29.0\tPASS\tDP=14\tGT\t0/0\t0/1",
  "chr1\t17330\t.\tT\tC\t18.5\tLowQual\tDP=6\tGT\t0/0\t0/1",
  "chr1\t1110696\trs6040355\tA\tG,T\t67.0\tPASS\tDP=20\tGT\t1/2\t0/1",
  "chr7\t55249071\trs121913529\tC\tT\t94.2\tPASS\tDP=42\tGT\t0/1\t0/0",
  "chr7\t55259515\t.\tCG\tTA\t41.0\tPASS\tDP=19\tGT\t0/0\t0/1",
  "chr7\t140453136\trs113488022\tA\tT\t88.4\tPASS\tDP=36\tGT\t0/1\t0/0",
  "chr17\t7577120\trs28934576\tC\tA\t52.0\tPASS\tDP=28\tGT\t0/0\t0/1",
  "chr17\t41245466\t.\tGAAA\tG\t37.5\tPASS\tDP=16\tGT\t0/1\t0/0",
  "chr17\t41246500\t.\tT\tTGAC\t44.0\tPASS\tDP=22\tGT\t0/1\t0/1",
  "chr17\t41251800\t.\tG\t<DEL>\t12.0\tLowQual\tSVTYPE=DEL;DP=5\tGT\t0/0\t0/1",
  "",
].join("\n");

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KiB", "MiB", "GiB"];
  let val = bytes / 1024;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) {
    val /= 1024;
    u++;
  }
  return `${val.toFixed(1)} ${units[u]}`;
}

export function VcfPanel() {
  const reduced = useReducedMotion();
  const [state, setState] = useState<PanelState>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [sniff, setSniff] = useState<SniffResult | null>(null);
  const [compressed, setCompressed] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState<VcfProgressSnapshot | null>(null);
  const [bytesReadRatio, setBytesReadRatio] = useState<number>(0);
  const [envelope, setEnvelope] = useState<VcfEnvelope | null>(null);
  const [error, setError] = useState<BioError | null>(null);
  const [engineVersion, setEngineVersion] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const jobIdRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  async function selectFile(picked: File) {
    setFile(picked);
    setEnvelope(null);
    setError(null);
    setProgress(null);
    const detected = await sniffFile(picked);
    setSniff(detected);
    setCompressed(detected.compressed || detected.kind === "vcf.gz");
    setState("ready");
  }

  function loadBuiltinSample() {
    const sampleFile = new File([BUILTIN_VCF_SAMPLE], "borbor-sample.vcf", {
      type: "text/plain",
    });
    void selectFile(sampleFile);
  }

  function startAnalysis() {
    if (!file) return;
    if (workerRef.current) {
      workerRef.current.terminate();
    }

    const worker = new Worker(new URL("../../workers/vcf.worker.ts", import.meta.url), {
      type: "module",
    });
    workerRef.current = worker;

    const jobId = `vcf-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    jobIdRef.current = jobId;
    setState("running");
    setError(null);
    setEnvelope(null);
    setBytesReadRatio(0);
    setProgress({
      bytes_processed: 0,
      records_processed: 0,
      contigs_seen: 0,
      warnings_count: 0,
    });

    worker.onmessage = (ev: MessageEvent<VcfWorkerResponse>) => {
      const msg = ev.data;
      if (msg.jobId !== jobIdRef.current) return;
      if (msg.type === "READY") {
        setEngineVersion(msg.engineVersion);
      } else if (msg.type === "PROGRESS") {
        setProgress(msg.progress);
        const total = Math.max(1, msg.totalCompressedBytes);
        setBytesReadRatio(Math.min(1, msg.compressedBytesRead / total));
      } else if (msg.type === "RESULT") {
        setEnvelope(msg.envelope);
        setState("done");
        worker.terminate();
        workerRef.current = null;
      } else if (msg.type === "CANCELLED") {
        setState("cancelled");
        worker.terminate();
        workerRef.current = null;
      } else if (msg.type === "ERROR") {
        setError(msg.error);
        setState("error");
        worker.terminate();
        workerRef.current = null;
      }
    };

    worker.onerror = (ev) => {
      if (jobIdRef.current !== jobId) return;
      setError({
        code: "INTERNAL_ERROR",
        severity: "error",
        message: ev.message || "VCF Worker crashed unexpectedly.",
        record_index: null,
        line: null,
        byte_offset: null,
        recoverable: false,
      });
      setState("error");
      worker.terminate();
      workerRef.current = null;
    };

    worker.onmessageerror = () => {
      if (jobIdRef.current !== jobId) return;
      setError({
        code: "INTERNAL_ERROR",
        severity: "error",
        message: "VCF Worker message deserialization failed.",
        record_index: null,
        line: null,
        byte_offset: null,
        recoverable: false,
      });
      setState("error");
      worker.terminate();
      workerRef.current = null;
    };

    const req: VcfWorkerRequest = {
      type: "START",
      jobId,
      file,
      compressed,
    };
    worker.postMessage(req);
  }

  function cancelAnalysis() {
    if (workerRef.current && jobIdRef.current) {
      const req: VcfWorkerRequest = {
        type: "CANCEL",
        jobId: jobIdRef.current,
      };
      workerRef.current.postMessage(req);
    }
  }

  function resetAll() {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setFile(null);
    setSniff(null);
    setEnvelope(null);
    setError(null);
    setProgress(null);
    setState("idle");
  }

  const report = envelope?.report ?? null;

  return (
    <div className="studio-panel-stack">
      <div className="card-white" style={{ padding: "32px" }}>
        <div
          className={`dropzone-card ${dragOver ? "dragging" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) void selectFile(dropped);
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".vcf,.vcf.gz,.vcf.bgz,.gz"
            style={{ display: "none" }}
            onChange={(e) => {
              const picked = e.target.files?.[0];
              if (picked) void selectFile(picked);
              e.target.value = "";
            }}
          />
          <h2 className="h-card">Variant Call Format quality control</h2>
          <p className="body-std" style={{ maxWidth: "560px", margin: "12px auto 0" }}>
            Drop a `.vcf` or `.vcf.gz` file to inspect variant classes, biallelic Ti/Tv, FILTER counts,
            and contig distributions locally in Rust + WebAssembly.
          </p>
          <div className="dropzone-actions">
            <SurfaceButton variant="primary" onClick={() => inputRef.current?.click()}>
              Choose VCF file
            </SurfaceButton>
            <SurfaceButton variant="secondary" onClick={loadBuiltinSample}>
              Load sample VCF
            </SurfaceButton>
            {file && (
              <button type="button" className="mini-action-btn" onClick={resetAll}>
                Clear selection
              </button>
            )}
          </div>
        </div>

        {file && (
          <div className="selected-file-card">
            <div className="selected-file-top">
              <div>
                <strong>{file.name}</strong>
                <div className="caption">
                  {formatBytes(file.size)} | {sniff ? sniff.note : "Ready for local streaming QC"}
                </div>
              </div>
              <span className="status-badge">
                {compressed ? "GZIP VCF" : "PLAIN VCF"}
              </span>
            </div>

            {sniff?.mismatch && (
              <div className="warn-inline">{sniff.note}</div>
            )}

            <div className="controls-row">
              <label className="control-field">
                <span>Stream mode</span>
                <select
                  value={compressed ? "gzip" : "plain"}
                  onChange={(e) => setCompressed(e.target.value === "gzip")}
                  disabled={state === "running"}
                >
                  <option value="plain">Plain text (.vcf)</option>
                  <option value="gzip">Gzip (.vcf.gz)</option>
                </select>
              </label>

              <div className="controls-actions">
                {state === "running" ? (
                  <SurfaceButton variant="secondary" onClick={cancelAnalysis}>
                    Cancel analysis
                  </SurfaceButton>
                ) : (
                  <SurfaceButton variant="primary" onClick={startAnalysis}>
                    Run variant QC
                  </SurfaceButton>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {state === "running" && progress && (
        <div className="status-banner" role="status">
          <div className="status-banner-title">
            Streaming VCF in Web Worker {engineVersion ? `(${engineVersion})` : ""}
          </div>
          <p className="body-std tabular">
            {Math.round(bytesReadRatio * 100)}% read |{" "}
            {progress.records_processed.toLocaleString()} records |{" "}
            {progress.contigs_seen.toLocaleString()} contigs |{" "}
            {formatBytes(progress.bytes_processed)} parsed
          </p>
        </div>
      )}

      {state === "cancelled" && (
        <div className="status-banner" role="status">
          <div className="status-banner-title">Analysis cancelled</div>
          <p className="body-std">
            Worker execution stopped before completion. No partial QC report was committed.
          </p>
        </div>
      )}

      {state === "error" && error && (
        <div className="status-banner error" role="alert">
          <div className="status-banner-title">VCF parse error ({error.code})</div>
          <p className="body-std">
            {error.message}
            {error.line != null ? ` (line ${error.line})` : ""}
          </p>
        </div>
      )}

      {state === "done" && envelope && report && (
        <motion.div
          className="results-stack"
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="card-dark">
            <div className="results-toolbar">
              <div>
                <div className="status-badge">
                  VCF QC complete ({report.fileformat ?? "VCF"})
                </div>
                <h2 className="h-card" style={{ color: "var(--white)", marginTop: "10px" }}>
                  {envelope.filename}
                </h2>
                <p className="body-std tabular" style={{ color: "var(--text-muted)", marginTop: "4px" }}>
                  {report.total_records.toLocaleString()} variant records,{" "}
                  {report.sample_count.toLocaleString()} sample column
                  {report.sample_count === 1 ? "" : "s"}, completed in {envelope.durationMs} ms.
                </p>
              </div>
              <div className="toolbar-actions">
                <SurfaceButton variant="inverse" onClick={() => downloadVcfJson(envelope)}>
                  Export JSON
                </SurfaceButton>
                <SurfaceButton variant="inverse" onClick={() => downloadVcfCsv(envelope)}>
                  Export CSV
                </SurfaceButton>
              </div>
            </div>

            <div className="metrics-grid tabular" style={{ marginTop: "20px" }}>
              <div className="metric-tile">
                <div className="caption">Total records</div>
                <div className="metric-num">{report.total_records.toLocaleString()}</div>
              </div>
              <div className="metric-tile">
                <div className="caption">SNVs</div>
                <div className="metric-num">{report.snv_count.toLocaleString()}</div>
              </div>
              <div className="metric-tile">
                <div className="caption">MNVs</div>
                <div className="metric-num">{report.mnv_count.toLocaleString()}</div>
              </div>
              <div className="metric-tile">
                <div className="caption">Insertions</div>
                <div className="metric-num">{report.insertion_count.toLocaleString()}</div>
              </div>
              <div className="metric-tile">
                <div className="caption">Deletions</div>
                <div className="metric-num">{report.deletion_count.toLocaleString()}</div>
              </div>
              <div className="metric-tile">
                <div className="caption">Symbolic / Complex</div>
                <div className="metric-num">
                  {(report.symbolic_count + report.complex_count).toLocaleString()}
                </div>
              </div>
              <div className="metric-tile">
                <div className="caption">PASS records</div>
                <div className="metric-num">{report.pass_records.toLocaleString()}</div>
              </div>
              <div className="metric-tile">
                <div className="caption">Ti / Tv ratio</div>
                <div className="metric-num">
                  {report.ti_tv_ratio !== null ? report.ti_tv_ratio.toFixed(3) : "N/A"}
                </div>
              </div>
            </div>
          </div>

          <div className="status-banner">
            <div className="status-banner-title">Scope and methodology disclaimer</div>
            <p className="body-std">
              {report.methodology.disclaimer} {report.methodology.ti_tv_scope} (
              {report.transitions.toLocaleString()} transitions,{" "}
              {report.transversions.toLocaleString()} transversions;{" "}
              {report.biallelic_records.toLocaleString()} biallelic,{" "}
              {report.multiallelic_records.toLocaleString()} multiallelic).
            </p>
          </div>

          <div className="charts-grid">
            <div className="chart-card">
              <h3 className="h-card-sub">FILTER distribution</h3>
              <div className="data-table-wrap" style={{ marginTop: "12px" }}>
                <table className="data-table tabular">
                  <thead>
                    <tr>
                      <th>Filter tag</th>
                      <th>Records</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(report.filter_counts).map(([tag, count]) => (
                      <tr key={tag}>
                        <td>{tag}</td>
                        <td>{count.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="chart-card">
              <h3 className="h-card-sub">Contig record counts & QUAL</h3>
              <p className="caption tabular" style={{ marginTop: "6px" }}>
                QUAL present: {report.qual_stats.present_count.toLocaleString()} | Missing:{" "}
                {report.qual_stats.missing_count.toLocaleString()}
                {report.qual_stats.min !== null &&
                  ` | Min: ${report.qual_stats.min.toFixed(1)} | Median: ${
                    report.qual_stats.median !== null ? report.qual_stats.median.toFixed(1) : "N/A"
                  } | Max: ${report.qual_stats.max?.toFixed(1) ?? "N/A"}`}
              </p>
              <div className="data-table-wrap" style={{ marginTop: "12px" }}>
                <table className="data-table tabular">
                  <thead>
                    <tr>
                      <th>Contig</th>
                      <th>Records</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.contig_order.slice(0, 50).map((contig) => (
                      <tr key={contig}>
                        <td>{contig}</td>
                        <td>{(report.contig_counts[contig] ?? 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {report.preview.length > 0 && (
            <div className="chart-card">
              <h3 className="h-card-sub">Variant preview (first {report.preview.length} records)</h3>
              <div className="data-table-wrap" style={{ marginTop: "12px" }}>
                <table className="data-table tabular">
                  <thead>
                    <tr>
                      <th>CHROM</th>
                      <th>POS</th>
                      <th>ID</th>
                      <th>REF</th>
                      <th>ALT</th>
                      <th>Class</th>
                      <th>QUAL</th>
                      <th>FILTER</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.preview.map((row) => (
                      <tr key={`${row.line}-${row.chrom}-${row.pos}`}>
                        <td>{row.chrom}</td>
                        <td>{row.pos.toLocaleString()}</td>
                        <td>{row.id}</td>
                        <td>{row.ref_allele}</td>
                        <td>{row.alt_alleles}</td>
                        <td>{row.variant_class.toUpperCase()}</td>
                        <td>{row.qual !== null ? row.qual.toFixed(1) : "."}</td>
                        <td>{row.filter}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {report.warnings.length > 0 && (
            <div className="chart-card">
              <h3 className="h-card-sub">
                Parser warnings ({report.warnings_count.toLocaleString()} total)
              </h3>
              <div className="data-table-wrap" style={{ marginTop: "12px" }}>
                <table className="data-table tabular">
                  <thead>
                    <tr>
                      <th>Line</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.warnings.map((w, idx) => (
                      <tr key={`${w.code}-${w.line ?? idx}-${idx}`}>
                        <td>{w.line ?? "header"}</td>
                        <td>{w.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
