import init, { align_sequences, engine_version } from "../wasm/pkg/bio_wasm";
import type { AlignEnvelope, AlignReport, BioError } from "../types/results";
import type { AlignWorkerRequest, AlignWorkerResponse } from "../types/worker-messages";

let wasmReady: Promise<void> | null = null;
async function ensureWasm(): Promise<string> {
  if (!wasmReady) {
    wasmReady = init()
      .then(() => undefined)
      .catch((err) => {
        wasmReady = null;
        throw err;
      });
  }
  await wasmReady;
  return engine_version();
}

const cancelledJobs = new Set<string>();

function post(msg: AlignWorkerResponse) {
  self.postMessage(msg);
}

function normalizeError(err: unknown): BioError {
  if (err && typeof err === "object" && "code" in err && "message" in err) {
    return err as BioError;
  }
  return {
    code: "INTERNAL_ERROR",
    severity: "error",
    message: err instanceof Error ? err.message : String(err),
    record_index: null,
    line: null,
    byte_offset: null,
    recoverable: false,
  };
}

async function runJob(req: Extract<AlignWorkerRequest, { type: "START" }>) {
  const { jobId, query, target, config } = req;
  const startedAtMs = performance.now();
  const startedAtIso = new Date().toISOString();

  let engineVersion: string;
  try {
    engineVersion = await ensureWasm();
  } catch (err) {
    post({
      type: "ERROR",
      jobId,
      error: normalizeError(err),
    });
    return;
  }

  post({ type: "READY", jobId, engineVersion });

  if (cancelledJobs.has(jobId)) {
    cancelledJobs.delete(jobId);
    post({ type: "CANCELLED", jobId });
    return;
  }

  try {
    const report = align_sequences(query, target, config) as AlignReport;
    if (cancelledJobs.has(jobId)) {
      cancelledJobs.delete(jobId);
      post({ type: "CANCELLED", jobId });
      return;
    }

    const completedAtMs = performance.now();
    const envelope: AlignEnvelope = {
      analysisId: jobId,
      engineVersion,
      startedAt: startedAtIso,
      completedAt: new Date().toISOString(),
      durationMs: Math.round(completedAtMs - startedAtMs),
      report,
    };
    post({ type: "RESULT", jobId, envelope });
  } catch (err) {
    if (cancelledJobs.has(jobId)) {
      cancelledJobs.delete(jobId);
      post({ type: "CANCELLED", jobId });
      return;
    }
    post({ type: "ERROR", jobId, error: normalizeError(err) });
  }
}

self.addEventListener("message", (ev: MessageEvent<AlignWorkerRequest>) => {
  const msg = ev.data;
  if (msg.type === "CANCEL") {
    cancelledJobs.add(msg.jobId);
    return;
  }
  if (msg.type === "START") {
    void runJob(msg);
  }
});
