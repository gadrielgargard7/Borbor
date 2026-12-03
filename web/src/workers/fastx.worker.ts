import init, { WasmFastxSession, engine_version } from "../wasm/pkg/bio_wasm";
import type { FastxWorkerRequest, FastxWorkerResponse } from "../types/worker-messages";
import type { BioError, FastxReport } from "../types/results";

const MAX_DECOMPRESSED_BYTES = 2 * 1024 * 1024 * 1024; // 2 GiB safety ceiling

let wasmInitialized = false;
let activeJobId: string | null = null;
let cancelRequested = false;

function post(msg: FastxWorkerResponse) {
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

self.onmessage = async (event: MessageEvent<FastxWorkerRequest>) => {
  const req = event.data;
  if (req.type === "CANCEL") {
    if (activeJobId === req.jobId) {
      cancelRequested = true;
    }
    return;
  }

  if (req.type !== "START") return;

  const { jobId, file, config, compressed } = req;
  activeJobId = jobId;
  cancelRequested = false;

  const startedAt = new Date().toISOString();
  const t0 = performance.now();

  let session: WasmFastxSession | null = null;
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

  try {
    if (!wasmInitialized) {
      await init();
      wasmInitialized = true;
    }
    post({ type: "READY", jobId, engineVersion: engine_version() });

    let compressedBytesRead = 0;
    let stream: ReadableStream<Uint8Array> = file.stream().pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          compressedBytesRead += chunk.byteLength;
          controller.enqueue(chunk);
        },
      }),
    );
    if (compressed) {
      if (typeof DecompressionStream === "undefined") {
        post({
          type: "ERROR",
          jobId,
          error: makeError(
            "UNSUPPORTED_FORMAT",
            "Browser does not support DecompressionStream('gzip') in Web Workers.",
          ),
        });
        return;
      }
      stream = stream.pipeThrough(
        new DecompressionStream("gzip") as unknown as TransformStream<
          Uint8Array,
          Uint8Array
        >,
      );
    }

    session = new WasmFastxSession(config);
    reader = stream.getReader();

    let lastProgressAt = performance.now();
    let totalDecompressed = 0;

    while (true) {
      if (cancelRequested) {
        session.cancel();
        await reader.cancel();
        post({ type: "CANCELLED", jobId });
        return;
      }

      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      totalDecompressed += value.byteLength;
      if (compressed && totalDecompressed > MAX_DECOMPRESSED_BYTES) {
        session.cancel();
        await reader.cancel();
        post({
          type: "ERROR",
          jobId,
          error: makeError(
            "DECOMPRESSION_LIMIT_EXCEEDED",
            `Decompressed stream exceeded ${MAX_DECOMPRESSED_BYTES} byte safety ceiling.`,
          ),
        });
        return;
      }

      const progress = session.push_chunk(value);
      const now = performance.now();
      if (now - lastProgressAt >= 80) {
        post({
          type: "PROGRESS",
          jobId,
          progress,
          compressedBytesRead,
          totalCompressedBytes: file.size,
        });
        lastProgressAt = now;
        // Yield briefly so CANCEL messages can be processed by the worker event loop.
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    if (cancelRequested) {
      session.cancel();
      post({ type: "CANCELLED", jobId });
      return;
    }

    const report = session.finish() as FastxReport;
    const completedAt = new Date().toISOString();
    const durationMs = performance.now() - t0;

    post({
      type: "RESULT",
      jobId,
      envelope: {
        analysisId: jobId,
        filename: file.name,
        fileSizeBytes: file.size,
        compressed,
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
            "INTERNAL_ERROR",
            err instanceof Error ? err.message : String(err),
          );
    post({ type: "ERROR", jobId, error: bioErr });
  } finally {
    if (reader) {
      try {
        reader.releaseLock();
      } catch {
        // ignore if already cancelled/closed
      }
    }
    if (session) {
      session.free();
    }
    if (activeJobId === jobId) {
      activeJobId = null;
    }
  }
};
