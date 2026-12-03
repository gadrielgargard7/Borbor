import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { SurfaceButton } from "../MotionPrimitives";
import { downloadAlignFasta, downloadAlignJson } from "../../services/report-export";
import type {
  AlignAlphabet,
  AlignConfig,
  AlignEnvelope,
  AlignMode,
  BioError,
} from "../../types/results";
import type { AlignWorkerRequest, AlignWorkerResponse } from "../../types/worker-messages";

type PanelState = "idle" | "running" | "done" | "error";

const MAX_DP_CELLS = 4_000_000;

const DNA_EXAMPLE = {
  query: ">query_dna_exon1\nATGGCCATTGTAATGGGCCGCTGAAAGGGTGCCCGATAG",
  target: ">target_dna_variant\nATGGCCATTGATGGCCGCCTGAAAGGGTTCCCGATAG",
};

const PROTEIN_EXAMPLE = {
  query: ">query_heagawghee\nMVLSPADKTNVKAAWGKVGAHAGEYGAEALERMFLSFPTTKTYFPHFDLSH",
  target: ">target_homolog\nMVLSGEDKSNIKAAWGKIGGHGAEYGAEALERMFASFPTTKTYFPHFDVSP",
};

function strippedLength(raw: string): number {
  let len = 0;
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(">")) continue;
    len += trimmed.replace(/[\s0-9]/g, "").length;
  }
  return len;
}

interface AlignmentChunk {
  startQ: number;
  startT: number;
  q: string;
  mid: string;
  t: string;
}

function buildWrappedChunks(
  alignedQuery: string,
  midline: string,
  alignedTarget: string,
  qStart: number,
  tStart: number,
  width = 60,
): AlignmentChunk[] {
  const chunks: AlignmentChunk[] = [];
  let qCursor = qStart;
  let tCursor = tStart;

  for (let i = 0; i < alignedQuery.length; i += width) {
    const qSlice = alignedQuery.slice(i, i + width);
    const midSlice = midline.slice(i, i + width);
    const tSlice = alignedTarget.slice(i, i + width);

    chunks.push({
      startQ: qCursor,
      startT: tCursor,
      q: qSlice,
      mid: midSlice,
      t: tSlice,
    });

    for (const ch of qSlice) {
      if (ch !== "-") qCursor++;
    }
    for (const ch of tSlice) {
      if (ch !== "-") tCursor++;
    }
  }
  return chunks;
}

function parseIntOrDefault(raw: string, fallback: number, min?: number): number {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed === "-" || trimmed === "+") return fallback;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return min !== undefined ? Math.max(min, parsed) : parsed;
}

export function AlignmentPanel() {
  const reduced = useReducedMotion();
  const [query, setQuery] = useState(DNA_EXAMPLE.query);
  const [target, setTarget] = useState(DNA_EXAMPLE.target);
  const [mode, setMode] = useState<AlignMode>("global");
  const [alphabet, setAlphabet] = useState<AlignAlphabet>("nucleotide");
  const [matchInput, setMatchInput] = useState("2");
  const [mismatchInput, setMismatchInput] = useState("-1");
  const [gapOpenInput, setGapOpenInput] = useState("5");
  const [gapExtendInput, setGapExtendInput] = useState("2");

  const [state, setState] = useState<PanelState>("idle");
  const [envelope, setEnvelope] = useState<AlignEnvelope | null>(null);
  const [error, setError] = useState<BioError | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const jobIdRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  const qLen = useMemo(() => strippedLength(query), [query]);
  const tLen = useMemo(() => strippedLength(target), [target]);
  const estimatedCells = qLen * tLen;
  const exceedsLimit = estimatedCells > MAX_DP_CELLS;

  function applyAlphabetDefaults(nextAlphabet: AlignAlphabet) {
    setAlphabet(nextAlphabet);
    if (nextAlphabet === "protein") {
      setGapOpenInput("10");
      setGapExtendInput("1");
    } else {
      setMatchInput("2");
      setMismatchInput("-1");
      setGapOpenInput("5");
      setGapExtendInput("2");
    }
  }

  function loadDnaExample() {
    setQuery(DNA_EXAMPLE.query);
    setTarget(DNA_EXAMPLE.target);
    applyAlphabetDefaults("nucleotide");
    setMode("global");
    setError(null);
  }

  function loadProteinExample() {
    setQuery(PROTEIN_EXAMPLE.query);
    setTarget(PROTEIN_EXAMPLE.target);
    applyAlphabetDefaults("protein");
    setMode("local");
    setError(null);
  }

  function swapSequences() {
    setQuery(target);
    setTarget(query);
  }

  function runAlignment() {
    if (workerRef.current) {
      workerRef.current.terminate();
    }
    const worker = new Worker(new URL("../../workers/align.worker.ts", import.meta.url), {
      type: "module",
    });
    workerRef.current = worker;

    const jobId = `align-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    jobIdRef.current = jobId;
    setState("running");
    setError(null);

    worker.onmessage = (ev: MessageEvent<AlignWorkerResponse>) => {
      const msg = ev.data;
      if (msg.jobId !== jobIdRef.current) return;
      if (msg.type === "RESULT") {
        setEnvelope(msg.envelope);
        setState("done");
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
        code: "ALIGNMENT_ERROR",
        severity: "error",
        message: ev.message || "Alignment Worker crashed unexpectedly.",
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
        code: "ALIGNMENT_ERROR",
        severity: "error",
        message: "Alignment Worker message deserialization failed.",
        record_index: null,
        line: null,
        byte_offset: null,
        recoverable: false,
      });
      setState("error");
      worker.terminate();
      workerRef.current = null;
    };

    const parsedMatch = parseIntOrDefault(matchInput, 2);
    const parsedMismatch = parseIntOrDefault(mismatchInput, -1);
    const parsedGapOpen = parseIntOrDefault(gapOpenInput, alphabet === "protein" ? 10 : 5, 0);
    const parsedGapExtend = parseIntOrDefault(gapExtendInput, alphabet === "protein" ? 1 : 2, 0);
    setMatchInput(String(parsedMatch));
    setMismatchInput(String(parsedMismatch));
    setGapOpenInput(String(parsedGapOpen));
    setGapExtendInput(String(parsedGapExtend));

    const config: AlignConfig = {
      mode,
      alphabet,
      match_score: parsedMatch,
      mismatch_score: parsedMismatch,
      gap_open: parsedGapOpen,
      gap_extend: parsedGapExtend,
    };

    const req: AlignWorkerRequest = {
      type: "START",
      jobId,
      query,
      target,
      config,
    };
    worker.postMessage(req);
  }

  const report = envelope?.report ?? null;

  const chunks = useMemo(() => {
    if (!report) return [];
    return buildWrappedChunks(
      report.aligned_query,
      report.midline,
      report.aligned_target,
      report.query_start,
      report.target_start,
      60,
    );
  }, [report]);

  return (
    <div className="studio-panel-stack">
      <div className="card-white" style={{ padding: "32px" }}>
        <div className="results-toolbar">
          <div>
            <h2 className="h-card">Pairwise sequence alignment</h2>
            <p className="body-std" style={{ marginTop: "6px" }}>
              Paste raw or single-entry FASTA sequences. Runs Gotoh affine-gap DP locally in Rust + WebAssembly.
            </p>
          </div>
          <div className="toolbar-actions">
            <button type="button" className="mini-action-btn" onClick={loadDnaExample}>
              Load DNA example
            </button>
            <button type="button" className="mini-action-btn" onClick={loadProteinExample}>
              Load Protein example
            </button>
            <button type="button" className="mini-action-btn" onClick={swapSequences}>
              Swap sequences
            </button>
          </div>
        </div>

        <div className="align-inputs-grid" style={{ marginTop: "20px" }}>
          <label className="control-field">
            <span>Query sequence ({qLen.toLocaleString()} residues)</span>
            <textarea
              className="align-textarea tabular"
              rows={6}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder=">query&#10;ATGCC..."
              spellCheck={false}
            />
          </label>

          <label className="control-field">
            <span>Target sequence ({tLen.toLocaleString()} residues)</span>
            <textarea
              className="align-textarea tabular"
              rows={6}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder=">target&#10;ATGCC..."
              spellCheck={false}
            />
          </label>
        </div>

        <div className="controls-row">
          <label className="control-field">
            <span>Algorithm mode</span>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as AlignMode)}
            >
              <option value="global">Global (Needleman-Wunsch)</option>
              <option value="local">Local (Smith-Waterman)</option>
              <option value="semi_global">Semi-global (Free end gaps)</option>
            </select>
          </label>

          <label className="control-field">
            <span>Alphabet & matrix</span>
            <select
              value={alphabet}
              onChange={(e) => applyAlphabetDefaults(e.target.value as AlignAlphabet)}
            >
              <option value="nucleotide">Nucleotide (Match / Mismatch)</option>
              <option value="protein">Protein (BLOSUM62)</option>
            </select>
          </label>

          {alphabet === "nucleotide" && (
            <>
              <label className="control-field">
                <span>Match</span>
                <input
                  type="number"
                  className="tabular"
                  style={{ width: "84px" }}
                  value={matchInput}
                  onChange={(e) => setMatchInput(e.target.value)}
                  onBlur={() => setMatchInput(String(parseIntOrDefault(matchInput, 2)))}
                />
              </label>
              <label className="control-field">
                <span>Mismatch</span>
                <input
                  type="number"
                  className="tabular"
                  style={{ width: "84px" }}
                  value={mismatchInput}
                  onChange={(e) => setMismatchInput(e.target.value)}
                  onBlur={() => setMismatchInput(String(parseIntOrDefault(mismatchInput, -1)))}
                />
              </label>
            </>
          )}

          <label className="control-field">
            <span>Gap open</span>
            <input
              type="number"
              min={0}
              className="tabular"
              style={{ width: "84px" }}
              value={gapOpenInput}
              onChange={(e) => setGapOpenInput(e.target.value)}
              onBlur={() =>
                setGapOpenInput(
                  String(parseIntOrDefault(gapOpenInput, alphabet === "protein" ? 10 : 5, 0)),
                )
              }
            />
          </label>

          <label className="control-field">
            <span>Gap extend</span>
            <input
              type="number"
              min={0}
              className="tabular"
              style={{ width: "84px" }}
              value={gapExtendInput}
              onChange={(e) => setGapExtendInput(e.target.value)}
              onBlur={() =>
                setGapExtendInput(
                  String(parseIntOrDefault(gapExtendInput, alphabet === "protein" ? 1 : 2, 0)),
                )
              }
            />
          </label>

          <div className="controls-actions">
            <SurfaceButton
              variant="primary"
              onClick={runAlignment}
              disabled={state === "running" || qLen === 0 || tLen === 0 || exceedsLimit}
            >
              {state === "running" ? "Aligning..." : "Run alignment"}
            </SurfaceButton>
          </div>
        </div>

        <p className="caption tabular" style={{ marginTop: "12px" }}>
          Estimated DP matrix: {estimatedCells.toLocaleString()} / {MAX_DP_CELLS.toLocaleString()} cells.
          {exceedsLimit ? " Sequence lengths exceed the 4,000,000-cell ceiling." : ""}
        </p>
      </div>

      {state === "error" && error && (
        <div className="status-banner error" role="alert">
          <div className="status-banner-title">Alignment error ({error.code})</div>
          <p className="body-std">{error.message}</p>
        </div>
      )}

      {envelope && report && (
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
                  Alignment complete ({report.scoring_matrix})
                </div>
                <h3 className="h-card" style={{ color: "var(--white)", marginTop: "10px" }}>
                  Score {report.score.toLocaleString()} across {report.aligned_length.toLocaleString()} columns
                </h3>
                <p className="body-std tabular" style={{ color: "var(--text-muted)", marginTop: "4px" }}>
                  Query {report.query_start}..{report.query_end} / {report.query_length} | Target{" "}
                  {report.target_start}..{report.target_end} / {report.target_length} | Completed in{" "}
                  {envelope.durationMs} ms.
                </p>
              </div>
              <div className="toolbar-actions">
                <SurfaceButton variant="inverse" onClick={() => downloadAlignJson(envelope)}>
                  Export JSON
                </SurfaceButton>
                <SurfaceButton variant="inverse" onClick={() => downloadAlignFasta(envelope)}>
                  Export aligned FASTA
                </SurfaceButton>
              </div>
            </div>

            <div className="metrics-grid tabular" style={{ marginTop: "20px" }}>
              <div className="metric-tile">
                <div className="caption">Score</div>
                <div className="metric-num">{report.score.toLocaleString()}</div>
              </div>
              <div className="metric-tile">
                <div className="caption">Identity</div>
                <div className="metric-num">
                  {report.identity_pct.toFixed(1)}% ({report.identities}/{report.aligned_length})
                </div>
              </div>
              <div className="metric-tile">
                <div className="caption">Positives</div>
                <div className="metric-num">
                  {report.similarity_pct.toFixed(1)}% ({report.positives}/{report.aligned_length})
                </div>
              </div>
              <div className="metric-tile">
                <div className="caption">Gaps</div>
                <div className="metric-num">
                  {report.gaps} ({report.gap_opens} opens)
                </div>
              </div>
            </div>
          </div>

          <div className="chart-card">
            <h3 className="h-card-sub">Aligned sequence track</h3>
            <p className="caption" style={{ marginTop: "4px" }}>
              Midline key: <code>|</code> exact match, <code>:</code> positive BLOSUM62 substitution,{" "}
              <code>.</code> mismatch, space = gap.
            </p>
            <div className="alignment-block tabular" style={{ marginTop: "12px" }}>
              {chunks.map((c, idx) => (
                <div key={idx} className="alignment-chunk">
                  <div>{`Query  ${String(c.startQ).padStart(5, " ")}  ${c.q}`}</div>
                  <div>{`              ${c.mid}`}</div>
                  <div>{`Target ${String(c.startT).padStart(5, " ")}  ${c.t}`}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="status-banner">
            <div className="status-banner-title">Methodology</div>
            <p className="body-std">{report.methodology}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
