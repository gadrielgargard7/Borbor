import init, { analyze_structure_bytes, engine_version } from "../wasm/pkg/bio_wasm";
import type {
  StructureWorkerRequest,
  StructureWorkerResponse,
} from "../types/worker-messages";
import type { BioError, StructureReport } from "../types/results";

let wasmInitialized = false;
let activeJobId: string | null = null;
let cancelRequested = false;

function post(msg: StructureWorkerResponse) {
  self.postMessage(msg);
}

function makeError(code: string, message: string): BioError {
  return {
    code,
    severity: "error",
    message,
    record_index: null,
    line: null,
    byte_offset: null,
    recoverable: false,
  };
}

self.onmessage = async (event: MessageEvent<StructureWorkerRequest>) => {
  const req = event.data;
  if (req.type === "CANCEL") {
    if (activeJobId === req.jobId) {
      cancelRequested = true;
    }
    return;
  }

  if (req.type !== "START") return;
  const { jobId, file, format } = req;
  activeJobId = jobId;
  cancelRequested = false;

  const startedAt = new Date().toISOString();
  const t0 = performance.now();

  try {
    if (!wasmInitialized) {
      await init();
      wasmInitialized = true;
    }
    post({ type: "READY", jobId, engineVersion: engine_version() });

    if (cancelRequested) {
      post({ type: "CANCELLED", jobId });
      return;
    }

    const buf = await file.arrayBuffer();
    if (cancelRequested) {
      post({ type: "CANCELLED", jobId });
      return;
    }

    const bytes = new Uint8Array(buf);
    const report = analyze_structure_bytes(bytes, format) as StructureReport;
    const completedAt = new Date().toISOString();
    const durationMs = performance.now() - t0;

    post({
      type: "RESULT",
      jobId,
      envelope: {
        analysisId: jobId,
        filename: file.name,
        fileSizeBytes: file.size,
        startedAt,
        completedAt,
        durationMs,
        report,
      },
    });
  } catch (err: unknown) {
    const bioErr =
      typeof err === "object" && err !== null && "code" in err && "message" in err
        ? (err as BioError)
        : makeError(
            "STRUCTURE_PARSE_ERROR",
            err instanceof Error ? err.message : String(err),
          );
    post({ type: "ERROR", jobId, error: bioErr });
  } finally {
    if (activeJobId === jobId) {
      activeJobId = null;
    }
  }
};
