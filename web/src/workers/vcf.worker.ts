import init, { WasmVcfSession, engine_version } from "../wasm/pkg/bio_wasm";
import type { BioError, VcfEnvelope, VcfProgressSnapshot, VcfReport } from "../types/results";
import type { VcfWorkerRequest, VcfWorkerResponse } from "../types/worker-messages";

const MAX_DECOMPRESSED_BYTES = 2 * 1024 * 1024 * 1024;
const PROGRESS_INTERVAL_MS = 120;
const YIELD_INTERVAL_MS = 80;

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
let activeJobId: string | null = null;
let activeSession: WasmVcfSession | null = null;

function post(msg: VcfWorkerResponse) {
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

async function runJob(req: Extract<VcfWorkerRequest, { type: "START" }>) {
  const { jobId, file, compressed } = req;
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

  let session: WasmVcfSession | null = null;
  activeJobId = jobId;

  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  try {
    session = new WasmVcfSession();
    activeSession = session;

    let compressedBytesRead = 0;
    let decompressedBytesRead = 0;

    const rawStream = file.stream();
    const countedStream = rawStream.pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          compressedBytesRead += chunk.byteLength;
          controller.enqueue(chunk);
        },
      }),
    );

    if (compressed && typeof DecompressionStream === "undefined") {
      post({
        type: "ERROR",
        jobId,
        error: {
          code: "UNSUPPORTED_FORMAT",
          severity: "error",
          message: "Browser does not support DecompressionStream('gzip') in Web Workers.",
          record_index: null,
          line: null,
          byte_offset: null,
          recoverable: false,
        },
      });
      return;
    }

    const dataStream = compressed
      ? countedStream.pipeThrough(
          new DecompressionStream("gzip") as unknown as TransformStream<Uint8Array, Uint8Array>,
        )
      : countedStream;

    reader = dataStream.getReader();
    let lastProgressAt = performance.now();
    let lastYieldAt = performance.now();
    let latestProgress: VcfProgressSnapshot = {
      bytes_processed: 0,
      records_processed: 0,
      contigs_seen: 0,
      warnings_count: 0,
    };

    while (true) {
      if (cancelledJobs.has(jobId)) {
        try {
          await reader.cancel();
        } catch {
          // Ignore stream cancel errors
        }
        cancelledJobs.delete(jobId);
        post({ type: "CANCELLED", jobId });
        return;
      }

      const { value, done } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      decompressedBytesRead += value.byteLength;
      if (compressed && decompressedBytesRead > MAX_DECOMPRESSED_BYTES) {
        try {
          await reader.cancel();
        } catch {
          // Ignore
        }
        post({
          type: "ERROR",
          jobId,
          error: {
            code: "DECOMPRESSION_LIMIT_EXCEEDED",
            severity: "error",
            message: "Decompressed stream exceeded the 2 GiB safety limit.",
            record_index: latestProgress.records_processed,
            line: null,
            byte_offset: decompressedBytesRead,
            recoverable: false,
          },
        });
        return;
      }

      latestProgress = session.push_chunk(value) as VcfProgressSnapshot;

      const now = performance.now();
      if (now - lastProgressAt >= PROGRESS_INTERVAL_MS) {
        lastProgressAt = now;
        post({
          type: "PROGRESS",
          jobId,
          progress: latestProgress,
          compressedBytesRead,
          totalCompressedBytes: file.size,
        });
      }

      if (now - lastYieldAt >= YIELD_INTERVAL_MS) {
        lastYieldAt = now;
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    if (cancelledJobs.has(jobId)) {
      cancelledJobs.delete(jobId);
      post({ type: "CANCELLED", jobId });
      return;
    }

    const report = session.finish() as VcfReport;
    const completedAtMs = performance.now();
    const envelope: VcfEnvelope = {
      analysisId: jobId,
      filename: file.name,
      fileSizeBytes: file.size,
      compressed,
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
    const bioErr = normalizeError(err);
    if (bioErr.code === "CANCELLED") {
      post({ type: "CANCELLED", jobId });
      return;
    }
    post({ type: "ERROR", jobId, error: bioErr });
  } finally {
    if (reader) {
      try {
        reader.releaseLock();
      } catch {
        // Ignore
      }
    }
    if (session) {
      try {
        session.free();
      } catch {
        // Ignore if already freed
      }
    }
    if (activeJobId === jobId) {
      activeJobId = null;
      activeSession = null;
    }
  }
}

self.addEventListener("message", (ev: MessageEvent<VcfWorkerRequest>) => {
  const msg = ev.data;
  if (msg.type === "CANCEL") {
    cancelledJobs.add(msg.jobId);
    if (activeJobId === msg.jobId && activeSession) {
      try {
        activeSession.cancel();
      } catch {
        // Ignore
      }
    }
    return;
  }
  if (msg.type === "START") {
    void runJob(msg);
  }
});
