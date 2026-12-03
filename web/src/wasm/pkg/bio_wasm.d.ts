/* tslint:disable */
/* eslint-disable */

export class WasmFastxSession {
    free(): void;
    [Symbol.dispose](): void;
    cancel(): void;
    finish(): any;
    constructor(config: any);
    push_chunk(bytes: Uint8Array | number[]): any;
}

export class WasmVcfSession {
    free(): void;
    [Symbol.dispose](): void;
    cancel(): void;
    finish(): any;
    constructor();
    push_chunk(bytes: Uint8Array | number[]): any;
}

export function align_sequences(query: string, target: string, config: any): any;

export function analyze_structure_bytes(bytes: Uint8Array | number[], format: string): any;

/**
 * Returns the bio-core engine version for worker readiness verification.
 */
export function engine_version(): string;

export function figure_encode_rgba_tiff(rgba: Uint8Array | number[], width: number, height: number, dpi: number, keep_alpha: boolean): Uint8Array;

export function figure_inject_png_dpi(png_bytes: Uint8Array | number[], dpi: number): Uint8Array;

export function figure_mm_to_pixels(mm: number, dpi: number): number;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_wasmfastxsession_free: (a: number, b: number) => void;
    readonly __wbg_wasmvcfsession_free: (a: number, b: number) => void;
    readonly align_sequences: (a: number, b: number, c: number, d: number, e: any) => [number, number, number];
    readonly analyze_structure_bytes: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly engine_version: () => [number, number];
    readonly figure_encode_rgba_tiff: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number, number];
    readonly figure_inject_png_dpi: (a: number, b: number, c: number) => [number, number, number, number];
    readonly figure_mm_to_pixels: (a: number, b: number) => [number, number, number];
    readonly wasmfastxsession_cancel: (a: number) => void;
    readonly wasmfastxsession_finish: (a: number) => [number, number, number];
    readonly wasmfastxsession_new: (a: any) => [number, number, number];
    readonly wasmfastxsession_push_chunk: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmvcfsession_cancel: (a: number) => void;
    readonly wasmvcfsession_finish: (a: number) => [number, number, number];
    readonly wasmvcfsession_new: () => number;
    readonly wasmvcfsession_push_chunk: (a: number, b: number, c: number) => [number, number, number];
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
