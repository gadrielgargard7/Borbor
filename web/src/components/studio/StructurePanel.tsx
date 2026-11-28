import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Box, RotateCcw, Download, AlertTriangle } from "lucide-react";
import { sniffFile, type SniffResult } from "../../services/file-validation";
import {
  downloadStructureCsv,
  downloadStructureJson,
} from "../../services/report-export";
import { Reveal, SurfaceButton } from "../MotionPrimitives";

const LARGE_STRUCTURE_BYTES = 15 * 1024 * 1024; // 15 MiB warning threshold
import type {
  BioError,
  StructureEnvelope,
  StructureFormat,
} from "../../types/results";
import type {
  StructureWorkerRequest,
  StructureWorkerResponse,
} from "../../types/worker-messages";

type JobStatus = "Ready" | "Reading file" | "Analysing" | "Complete" | "Cancelled" | "Error";

interface MolstarHandle {
  dispose: () => void;
}

export function StructurePanel() {
  const [file, setFile] = useState<File | null>(null);
  const [sniff, setSniff] = useState<SniffResult | null>(null);
  const [format, setFormat] = useState<StructureFormat>("pdb");
  const [status, setStatus] = useState<JobStatus>("Ready");
  const [error, setError] = useState<BioError | null>(null);
  const [result, setResult] = useState<StructureEnvelope | null>(null);
  const [viewerStatus, setViewerStatus] = useState("Ready");
  const [interpretPlddt, setInterpretPlddt] = useState(false);
  const [dragging, setDragging] = useState(false);

  const reduced = useReducedMotion();
  const workerRef = useRef<Worker | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const molstarContainerRef = useRef<HTMLDivElement | null>(null);
  const molstarPluginRef = useRef<MolstarHandle | null>(null);
  const molstarLoadGenRef = useRef(0);

  useEffect(() => {
    return () => {
      molstarLoadGenRef.current += 1;
      workerRef.current?.terminate();
      workerRef.current = null;
      molstarPluginRef.current?.dispose();
      molstarPluginRef.current = null;
    };
  }, []);

  const isRunning = status === "Reading file" || status === "Analysing";

  function disposeMolstar() {
    molstarLoadGenRef.current += 1;
    if (molstarPluginRef.current) {
      molstarPluginRef.current.dispose();
      molstarPluginRef.current = null;
    }
    if (molstarContainerRef.current) {
      molstarContainerRef.current.innerHTML = "";
    }
    setViewerStatus("Ready");
  }

  async function handleFileSelect(selected: File | null) {
    if (!selected) return;
    disposeMolstar();
    setFile(selected);
    setResult(null);
    setError(null);
    setStatus("Ready");

    const info = await sniffFile(selected);
    setSniff(info);
    if (info.kind === "mmcif") setFormat("mmcif");
    else if (info.kind === "pdb") setFormat("pdb");
  }

  function ensureWorker(): Worker {
    if (!workerRef.current) {
      workerRef.current = new Worker(
        new URL("../../workers/structure.worker.ts", import.meta.url),
        { type: "module" },
      );
      workerRef.current.onmessage = (ev: MessageEvent<StructureWorkerResponse>) => {
        const msg = ev.data;
        if (msg.jobId !== activeJobIdRef.current) return;

        switch (msg.type) {
          case "READY":
            setStatus("Analysing");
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
          code: "STRUCTURE_PARSE_ERROR",
          severity: "error",
          message: ev.message || "Structure worker crashed.",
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

  async function loadIntoMolstar(targetFile: File, targetFormat: StructureFormat) {
    if (!molstarContainerRef.current) return;
    disposeMolstar();
    const gen = molstarLoadGenRef.current;
    setViewerStatus("Loading Mol* viewer locally");

    try {
      const [{ createPluginUI }, { renderReact18 }, { DefaultPluginUISpec }] =
        await Promise.all([
          import("molstar/lib/mol-plugin-ui"),
          import("molstar/lib/mol-plugin-ui/react18"),
          import("molstar/lib/mol-plugin-ui/spec"),
        ]);
      await import("molstar/build/viewer/molstar.css");

      if (!molstarContainerRef.current || molstarLoadGenRef.current !== gen) {
        return;
      }
      const spec = DefaultPluginUISpec();
      spec.components = {
        ...spec.components,
        remoteState: "none",
      };

      const plugin = await createPluginUI({
        target: molstarContainerRef.current,
        render: renderReact18,
        spec,
      });
      if (molstarLoadGenRef.current !== gen) {
        plugin.dispose();
        return;
      }
      molstarPluginRef.current = plugin;

      const text = await targetFile.text();
      if (molstarLoadGenRef.current !== gen) return;
      const data = await plugin.builders.data.rawData({
        data: text,
        label: targetFile.name,
      });
      if (molstarLoadGenRef.current !== gen) return;
      const trajectory = await plugin.builders.structure.parseTrajectory(
        data,
        targetFormat === "mmcif" ? "mmcif" : "pdb",
      );
      if (molstarLoadGenRef.current !== gen) return;
      await plugin.builders.structure.hierarchy.applyPreset(trajectory, "default");
      if (molstarLoadGenRef.current === gen) {
        setViewerStatus(`Rendered local ${targetFormat.toUpperCase()} in Mol*`);
      }
    } catch (err) {
      if (molstarLoadGenRef.current === gen) {
        setViewerStatus(
          `Mol* viewer error: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }

  function runAnalysis() {
    if (!file || isRunning) return;
    const jobId = crypto.randomUUID();
    activeJobIdRef.current = jobId;
    setStatus("Reading file");
    setError(null);
    setResult(null);

    const worker = ensureWorker();
    const req: StructureWorkerRequest = {
      type: "START",
      jobId,
      file,
      format,
    };
    worker.postMessage(req);
    void loadIntoMolstar(file, format);
  }

  function clearSession() {
    if (activeJobIdRef.current && workerRef.current) {
      workerRef.current.postMessage({
        type: "CANCEL",
        jobId: activeJobIdRef.current,
      } satisfies StructureWorkerRequest);
    }
    activeJobIdRef.current = null;
    disposeMolstar();
    setFile(null);
    setSniff(null);
    setResult(null);
    setError(null);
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
          <Box size={20} />
        </div>
        <h2 className="h-card">Inspect a protein structure.</h2>
        <p className="body-std">
          Select a local PDB or mmCIF file to inspect its structural information
          and 3D representation.
        </p>
        <p className="compact">Supported: .pdb, .ent, .cif, .mmcif</p>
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
            aria-label="Choose a structure file"
            accept=".pdb,.ent,.cif,.mmcif"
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
              {file.size > LARGE_STRUCTURE_BYTES && (
                <div className="warn-inline">
                  <AlertTriangle size={14} />
                  <span>
                    Large structure file (&gt; 15 MiB). Parsing and 3D rendering
                    may consume substantial browser memory.
                  </span>
                </div>
              )}
            </div>
            <div className="status-badge">
              <span className="status-dot" />
              <span className="compact">{status}</span>
            </div>
          </div>

          <div className="controls-row">
            <label className="control-field">
              <span className="caption">Format</span>
              <select
                value={format}
                disabled={isRunning}
                onChange={(e) => setFormat(e.target.value as StructureFormat)}
              >
                <option value="pdb">PDB</option>
                <option value="mmcif">mmCIF</option>
              </select>
            </label>

            <label className="control-check">
              <input
                type="checkbox"
                checked={interpretPlddt}
                onChange={(e) => setInterpretPlddt(e.target.checked)}
              />
              <span className="caption">
                Interpret B-factor as pLDDT (AlphaFold-style only)
              </span>
            </label>

            <div className="controls-actions">
              <SurfaceButton
                variant="primary"
                disabled={isRunning}
                onClick={runAnalysis}
              >
                Analyze and render
              </SurfaceButton>
              <SurfaceButton variant="secondary" onClick={clearSession}>
                <RotateCcw size={15} />
                Clear
              </SurfaceButton>
            </div>
          </div>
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
        </motion.div>
      )}

      <div className="structure-split">
        <div className="card-white viewer-card">
          <div className="viewer-bar">
            <span className="h-card-sub">3D viewer</span>
            <span className="compact">{viewerStatus}</span>
          </div>
          <div ref={molstarContainerRef} className="molstar-host" />
        </div>

        <div className="structure-summary-col">
          {rep && result ? (
            <Reveal y={32} className="results-stack">
              <div className="results-toolbar">
                <div>
                  <h3 className="h-card">Structural inventory</h3>
                  <div className="caption tabular">
                    engine v{rep.engine_version} · {result.durationMs.toFixed(1)} ms
                  </div>
                </div>
                <div className="toolbar-actions">
                  <SurfaceButton
                    variant="secondary"
                    onClick={() => downloadStructureJson(result)}
                  >
                    <Download size={15} />
                    Export JSON
                  </SurfaceButton>
                  <SurfaceButton
                    variant="secondary"
                    onClick={() => downloadStructureCsv(result)}
                  >
                    <Download size={15} />
                    Export CSV
                  </SurfaceButton>
                </div>
              </div>

              <div className="metrics-grid">
                <div className="card-white metric-tile">
                  <div className="compact">Models / Chains</div>
                  <div className="metric-num tabular">
                    {rep.model_count} / {rep.chain_count}
                  </div>
                </div>
                <div className="card-white metric-tile">
                  <div className="compact">Residues / Atoms</div>
                  <div className="metric-num tabular">
                    {rep.residue_count.toLocaleString()} /{" "}
                    {rep.atom_count.toLocaleString()}
                  </div>
                </div>
                <div className="card-white metric-tile">
                  <div className="compact">Waters / Ligands</div>
                  <div className="metric-num tabular">
                    {rep.water_residue_count} / {rep.ligands.length}
                  </div>
                </div>
                <div className="card-white metric-tile">
                  <div className="compact">Alternate locations</div>
                  <div className="metric-num">
                    {rep.alt_loc_identifiers.length > 0
                      ? rep.alt_loc_identifiers.join(", ")
                      : "None"}
                  </div>
                </div>
                {rep.occupancy_stats && (
                  <div className="card-white metric-tile">
                    <div className="compact">Occupancy (min / mean / max)</div>
                    <div className="metric-num tabular">
                      {rep.occupancy_stats.min.toFixed(2)} /{" "}
                      {rep.occupancy_stats.mean.toFixed(2)} /{" "}
                      {rep.occupancy_stats.max.toFixed(2)}
                    </div>
                  </div>
                )}
                {rep.b_factor_stats && (
                  <div className="card-white metric-tile">
                    <div className="compact">
                      {interpretPlddt
                        ? "pLDDT (user-selected B-factor)"
                        : "B-factor"}{" "}
                      (min / mean / max)
                    </div>
                    <div className="metric-num tabular">
                      {rep.b_factor_stats.min.toFixed(2)} /{" "}
                      {rep.b_factor_stats.mean.toFixed(2)} /{" "}
                      {rep.b_factor_stats.max.toFixed(2)}
                    </div>
                  </div>
                )}
                <div className="card-white metric-tile">
                  <div className="compact">Secondary structure (explicit)</div>
                  <div className="metric-num">
                    {rep.secondary_structure.status === "available"
                      ? `${rep.secondary_structure.helix_records} helix, ${rep.secondary_structure.sheet_records} sheet`
                      : "Not provided"}
                  </div>
                </div>
                <div className="card-white metric-tile">
                  <div className="compact">Missing residues (explicit)</div>
                  <div className="metric-num">
                    {rep.missing_residues.status === "available"
                      ? `${rep.missing_residues.count} annotated`
                      : "Not assessed"}
                  </div>
                </div>
              </div>

              {rep.chains.length > 0 && (
                <div className="card-white detail-card">
                  <h4 className="h-card-sub">Chain inventory</h4>
                  <div className="data-table-wrap">
                    <table className="data-table tabular">
                      <thead>
                        <tr>
                          <th>Chain</th>
                          <th>Residues</th>
                          <th>Atoms</th>
                          <th>Polymer</th>
                          <th>Hetero</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rep.chains.map((ch) => (
                          <tr key={ch.id}>
                            <td>{ch.id}</td>
                            <td>{ch.residue_count.toLocaleString()}</td>
                            <td>{ch.atom_count.toLocaleString()}</td>
                            <td>{ch.polymer_residue_count.toLocaleString()}</td>
                            <td>{ch.hetero_residue_count.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {rep.ligands.length > 0 && (
                <div className="card-white detail-card">
                  <h4 className="h-card-sub">Ligand inventory</h4>
                  <div className="data-table-wrap">
                    <table className="data-table tabular">
                      <thead>
                        <tr>
                          <th>Ligand</th>
                          <th>Chain</th>
                          <th>Residues</th>
                          <th>Atoms</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rep.ligands.map((lig) => (
                          <tr key={`${lig.chain_id}-${lig.name}`}>
                            <td>{lig.name}</td>
                            <td>{lig.chain_id}</td>
                            <td>{lig.residue_count.toLocaleString()}</td>
                            <td>{lig.atom_count.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {rep.missing_residues.status === "available" &&
                rep.missing_residues.entries.length > 0 && (
                  <div className="card-white detail-card">
                    <h4 className="h-card-sub">
                      Explicit missing-residue annotations
                    </h4>
                    <div className="data-table-wrap">
                      <table className="data-table tabular">
                        <thead>
                          <tr>
                            <th>Model</th>
                            <th>Residue</th>
                            <th>Chain</th>
                            <th>Sequence ID</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rep.missing_residues.entries.map((m, i) => (
                            <tr key={i}>
                              <td>{m.model ?? "-"}</td>
                              <td>{m.residue_name}</td>
                              <td>{m.chain_id}</td>
                              <td>{m.seq_id}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

              <details className="card-white detail-card">
                <summary className="h-card-sub">
                  Elements, chains and methodology
                </summary>
                <p className="body-std" style={{ marginTop: 10 }}>
                  Elements:{" "}
                  {Object.entries(rep.element_distribution)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(", ")}
                </p>
                <p className="caption" style={{ marginTop: 8 }}>
                  {rep.methodology.b_factor_note}
                </p>
                <p className="caption" style={{ marginTop: 6 }}>
                  {rep.methodology.missing_residues_rule}
                </p>
                <p className="caption" style={{ marginTop: 6 }}>
                  {rep.methodology.secondary_structure_rule}
                </p>
              </details>
            </Reveal>
          ) : (
            <div className="card-white detail-card">
              <h3 className="h-card-sub">Structural summary</h3>
              <p className="body-std" style={{ marginTop: 8 }}>
                Select a local PDB or mmCIF file and run analysis to inspect
                model, chain, residue, atom, occupancy, B-factor and explicit
                annotation counts.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
