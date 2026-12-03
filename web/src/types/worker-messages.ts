import type {
  AlignConfig,
  AlignEnvelope,
  BioError,
  FastxConfig,
  FastxEnvelope,
  ProgressSnapshot,
  StructureEnvelope,
  StructureFormat,
  VcfEnvelope,
  VcfProgressSnapshot,
} from "./results";

export type StructureWorkerRequest =
  | {
      type: "START";
      jobId: string;
      file: File;
      format: StructureFormat;
    }
  | {
      type: "CANCEL";
      jobId: string;
    };

export type StructureWorkerResponse =
  | {
      type: "READY";
      jobId: string;
      engineVersion: string;
    }
  | {
      type: "RESULT";
      jobId: string;
      envelope: StructureEnvelope;
    }
  | {
      type: "ERROR";
      jobId: string;
      error: BioError;
    }
  | {
      type: "CANCELLED";
      jobId: string;
    };

export type FastxWorkerRequest =
  | {
      type: "START";
      jobId: string;
      file: File;
      config: FastxConfig;
      compressed: boolean;
    }
  | {
      type: "CANCEL";
      jobId: string;
    };

export type FastxWorkerResponse =
  | {
      type: "READY";
      jobId: string;
      engineVersion: string;
    }
  | {
      type: "PROGRESS";
      jobId: string;
      progress: ProgressSnapshot;
      compressedBytesRead: number;
      totalCompressedBytes: number;
    }
  | {
      type: "RESULT";
      jobId: string;
      envelope: FastxEnvelope;
    }
  | {
      type: "ERROR";
      jobId: string;
      error: BioError;
    }
  | {
      type: "CANCELLED";
      jobId: string;
    };


export type VcfWorkerRequest =
  | {
      type: "START";
      jobId: string;
      file: File;
      compressed: boolean;
    }
  | {
      type: "CANCEL";
      jobId: string;
    };

export type VcfWorkerResponse =
  | {
      type: "READY";
      jobId: string;
      engineVersion: string;
    }
  | {
      type: "PROGRESS";
      jobId: string;
      progress: VcfProgressSnapshot;
      compressedBytesRead: number;
      totalCompressedBytes: number;
    }
  | {
      type: "RESULT";
      jobId: string;
      envelope: VcfEnvelope;
    }
  | {
      type: "ERROR";
      jobId: string;
      error: BioError;
    }
  | {
      type: "CANCELLED";
      jobId: string;
    };

export type AlignWorkerRequest =
  | {
      type: "START";
      jobId: string;
      query: string;
      target: string;
      config: AlignConfig;
    }
  | {
      type: "CANCEL";
      jobId: string;
    };

export type AlignWorkerResponse =
  | {
      type: "READY";
      jobId: string;
      engineVersion: string;
    }
  | {
      type: "RESULT";
      jobId: string;
      envelope: AlignEnvelope;
    }
  | {
      type: "ERROR";
      jobId: string;
      error: BioError;
    }
  | {
      type: "CANCELLED";
      jobId: string;
    };
