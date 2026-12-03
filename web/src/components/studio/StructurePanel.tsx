import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Box, RotateCcw, Download, AlertTriangle, Camera } from "lucide-react";
import type { PluginUIContext } from "molstar/lib/mol-plugin-ui/context";
import { sniffFile, type SniffResult } from "../../services/file-validation";
import {
  downloadStructureCsv,
  downloadStructureJson,
} from "../../services/report-export";
import {
  FIGURE_SIZE_PRESETS,
  applyMolstarVisualStyle,
  computeFigureDimensions,
  exportMolstarPublicationFigure,
  resetMolstarCamera,
  type FigureDpi,
  type FigureSizeKey,
  type MolstarBgPreset,
  type MolstarColorScheme,
  type MolstarStylePreset,
  type RasterFigureFormat,
} from "../../services/figure-export";
import { SurfaceButton } from "../MotionPrimitives";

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

export function StructurePanel() {
  const [file, setFile] = useState<File | null>(null);
  const [sniff, setSniff] = useState<SniffResult | null>(null);
  const [format, setFormat] = useState<StructureFormat>("pdb");
  const [status, setStatus] = useState<JobStatus>("Ready");
  const [error, setError] = useState<BioError | null>(null);
  const [result, setResult] = useState<StructureEnvelope | null>(null);
  const [viewerStatus, setViewerStatus] = useState("Ready");
  const [viewerReady, setViewerReady] = useState(false);
  const [interpretPlddt, setInterpretPlddt] = useState(false);
  const [largeConfirmed, setLargeConfirmed] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [stylePreset, setStylePreset] =
    useState<MolstarStylePreset>("polymer-and-ligand");
  const [colorScheme, setColorScheme] =
    useState<MolstarColorScheme>("chain-id");
  const [bgPreset, setBgPreset] = useState<MolstarBgPreset>("white");
  const [figSize, setFigSize] = useState<FigureSizeKey>("single");
  const [figDpi, setFigDpi] = useState<FigureDpi>(300);
  const [figTransparent, setFigTransparent] = useState(false);
  const [exportingFigure, setExportingFigure] = useState(false);
  const [figureNote, setFigureNote] = useState<string | null>(null);

  const reduced = useReducedMotion();
  const workerRef = useRef<Worker | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const molstarContainerRef = useRef<HTMLDivElement | null>(null);
  const molstarPluginRef = useRef<PluginUIContext | null>(null);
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
    setViewerReady(false);
    setFigureNote(null);
    setViewerStatus("Ready");
  }

  async function handleFileSelect(selected: File | null) {
    if (!selected) return;
    disposeMolstar();
    setFile(selected);
    setLargeConfirmed(false);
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
      if (molstarLoadGenRef.current !== gen) return;
      await applyMolstarVisualStyle(plugin, stylePreset, colorScheme, bgPreset);
      if (molstarLoadGenRef.current === gen) {
        setViewerReady(true);
        setViewerStatus(`Rendered local ${targetFormat.toUpperCase()} in Mol*`);
      }
    } catch (err) {
      if (molstarLoadGenRef.current === gen) {
        setViewerReady(false);
        setViewerStatus(
          `Mol* viewer error: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }

  async function updateVisualStyle(
    nextStyle: MolstarStylePreset,
    nextColor: MolstarColorScheme,
    nextBg: MolstarBgPreset,
  ) {
    setStylePreset(nextStyle);
    setColorScheme(nextColor);
    setBgPreset(nextBg);
    const plugin = molstarPluginRef.current;
    if (!plugin || !viewerReady) return;
    try {
      await applyMolstarVisualStyle(plugin, nextStyle, nextColor, nextBg);
    } catch (err) {
      setFigureNote(
        `Style update failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async function handleExportFigure(fmt: RasterFigureFormat) {
    const plugin = molstarPluginRef.current;
    if (!plugin || !viewerReady || exportingFigure) return;
    setExportingFigure(true);
    setFigureNote(null);
    try {
      const stem = (file?.name ?? "structure").replace(/\.[^.]+$/, "");
      const info = await exportMolstarPublicationFigure(plugin, {
        filenameStem: stem,
        sizeKey: figSize,
        dpi: figDpi,
        format: fmt,
        transparent: figTransparent,
      });
      setFigureNote(
        `Exported ${info.filename} (${info.widthPx} x ${info.heightPx} px, ${figDpi} DPI metadata)`,
      );
    } catch (err) {
      setFigureNote(
        `Figure export error: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setExportingFigure(false);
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
    setLargeConfirmed(false);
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
                  <label className="control-check">
                    <input
                      type="checkbox"
                      checked={largeConfirmed}
                      disabled={isRunning}
                      onChange={(e) => setLargeConfirmed(e.target.checked)}
                    />
                    <span>
                      Large structure file (&gt; 15 MiB). Confirm local memory
                      usage before analysing.
                    </span>
                  </label>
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
                disabled={
                  isRunning ||
                  (file.size > LARGE_STRUCTURE_BYTES && !largeConfirmed)
                }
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
        <div className="structure-viewer-col">
          <div className="card-white viewer-card">
            <div className="viewer-bar">
              <span className="h-card-sub">3D viewer</span>
              <span className="compact">{viewerStatus}</span>
            </div>
            <div ref={molstarContainerRef} className="molstar-host" />
          </div>

          <div className="card-white detail-card figure-studio-card">
            <div className="viewer-bar">
              <h3 className="h-card-sub">Visual style and publication figure</h3>
              {viewerReady && molstarPluginRef.current && (
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={() => resetMolstarCamera(molstarPluginRef.current!)}
                >
                  <Camera size={13} />
                  Reset camera
                </button>
              )}
            </div>

            <div className="figure-controls-grid">
              <label className="figure-field">
                <span className="compact">Representation</span>
                <select
                  value={stylePreset}
                  disabled={!viewerReady}
                  onChange={(e) =>
                    void updateVisualStyle(
                      e.target.value as MolstarStylePreset,
                      colorScheme,
                      bgPreset,
                    )
                  }
                >
                  <option value="polymer-and-ligand">Polymer and ligand</option>
                  <option value="polymer-cartoon">
                    Polymer cartoon (hide waters)
                  </option>
                  <option value="molecular-surface">Molecular surface</option>
                  <option value="atomic-detail">
                    Atomic detail (ball-and-stick)
                  </option>
                  <option value="illustrative">Illustrative (spacefill)</option>
                </select>
              </label>

              <label className="figure-field">
                <span className="compact">Colour scheme</span>
                <select
                  value={colorScheme}
                  disabled={!viewerReady}
                  onChange={(e) =>
                    void updateVisualStyle(
                      stylePreset,
                      e.target.value as MolstarColorScheme,
                      bgPreset,
                    )
                  }
                >
                  <option value="chain-id">Chain ID</option>
                  <option value="secondary-structure">
                    Secondary structure
                  </option>
                  <option value="element-symbol">Element (CPK)</option>
                  <option value="sequence-id">Sequence position (N to C)</option>
                  <option value="hydrophobicity">Hydrophobicity</option>
                  <option value="uncertainty">B-factor / uncertainty</option>
                </select>
              </label>

              <label className="figure-field">
                <span className="compact">Canvas background</span>
                <select
                  value={bgPreset}
                  disabled={!viewerReady}
                  onChange={(e) =>
                    void updateVisualStyle(
                      stylePreset,
                      colorScheme,
                      e.target.value as MolstarBgPreset,
                    )
                  }
                >
                  <option value="white">Pure white (#FFFFFF)</option>
                  <option value="editorial">Workspace light (#F7F7F8)</option>
                  <option value="charcoal">Charcoal (#121218)</option>
                </select>
              </label>

              <label className="figure-field">
                <span className="compact">Journal column width</span>
                <select
                  value={figSize}
                  disabled={!viewerReady || exportingFigure}
                  onChange={(e) => setFigSize(e.target.value as FigureSizeKey)}
                >
                  {(
                    Object.entries(FIGURE_SIZE_PRESETS) as [
                      FigureSizeKey,
                      (typeof FIGURE_SIZE_PRESETS)[FigureSizeKey],
                    ][]
                  ).map(([key, spec]) => (
                    <option key={key} value={key}>
                      {spec.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="figure-field">
                <span className="compact">Print resolution</span>
                <select
                  value={figDpi}
                  disabled={!viewerReady || exportingFigure}
                  onChange={(e) =>
                    setFigDpi(Number(e.target.value) as FigureDpi)
                  }
                >
                  <option value={300}>300 DPI (colour / 3D standard)</option>
                  <option value={600}>600 DPI (high-density print)</option>
                </select>
              </label>

              <label className="control-check figure-check">
                <input
                  type="checkbox"
                  checked={figTransparent}
                  disabled={!viewerReady || exportingFigure}
                  onChange={(e) => setFigTransparent(e.target.checked)}
                />
                <span className="compact">Transparent export background</span>
              </label>
            </div>

            <div className="figure-export-bar">
              <div className="compact tabular">
                Target:{" "}
                {(() => {
                  const d = computeFigureDimensions(figSize, figDpi);
                  return `${d.widthPx} x ${d.heightPx} px (${d.widthMm} x ${d.heightMm} mm at ${figDpi} DPI)`;
                })()}
              </div>
              <div className="toolbar-actions">
                <SurfaceButton
                  variant="secondary"
                  disabled={!viewerReady || exportingFigure}
                  onClick={() => void handleExportFigure("png")}
                >
                  <Download size={15} />
                  Export PNG ({figDpi} DPI)
                </SurfaceButton>
                <SurfaceButton
                  variant="primary"
                  disabled={!viewerReady || exportingFigure}
                  onClick={() => void handleExportFigure("tiff")}
                >
                  <Download size={15} />
                  Export TIFF ({figDpi} DPI)
                </SurfaceButton>
              </div>
            </div>

            {figureNote && (
              <div className="compact tabular figure-note" role="status">
                {figureNote}
              </div>
            )}
          </div>
        </div>

        <div className="structure-summary-col">
          {rep && result ? (
            <motion.div
              className="results-stack"
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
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
            </motion.div>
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
