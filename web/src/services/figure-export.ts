import type { PluginUIContext } from "molstar/lib/mol-plugin-ui/context";
import init, {
  figure_encode_rgba_tiff,
  figure_inject_png_dpi,
} from "../wasm/pkg/bio_wasm";

export type FigureSizeKey = "single" | "mid" | "double" | "square";
export type FigureDpi = 300 | 600;
export type RasterFigureFormat = "png" | "tiff";
export type PlotFigureFormat = "svg" | "png" | "tiff";

export type MolstarStylePreset =
  | "polymer-and-ligand"
  | "polymer-cartoon"
  | "molecular-surface"
  | "atomic-detail"
  | "illustrative";

export type MolstarColorScheme =
  | "chain-id"
  | "secondary-structure"
  | "element-symbol"
  | "sequence-id"
  | "hydrophobicity"
  | "uncertainty";

export type MolstarBgPreset = "white" | "editorial" | "charcoal";

export interface FigureSizeSpec {
  label: string;
  widthMm: number;
  heightMm: number;
}

export const FIGURE_SIZE_PRESETS: Record<FigureSizeKey, FigureSizeSpec> = {
  single: { label: "Single column (85 x 64 mm)", widthMm: 85, heightMm: 64 },
  mid: { label: "1.5 column (114 x 86 mm)", widthMm: 114, heightMm: 86 },
  double: { label: "Double column (174 x 131 mm)", widthMm: 174, heightMm: 131 },
  square: { label: "Square panel (85 x 85 mm)", widthMm: 85, heightMm: 85 },
};

const BG_HEX: Record<MolstarBgPreset, number> = {
  white: 0xffffff,
  editorial: 0xf7f7f8,
  charcoal: 0x121218,
};

let wasmReadyPromise: Promise<void> | null = null;

async function ensureFigureWasm(): Promise<void> {
  if (!wasmReadyPromise) {
    wasmReadyPromise = init()
      .then(() => undefined)
      .catch((err) => {
        wasmReadyPromise = null;
        throw err;
      });
  }
  await wasmReadyPromise;
}

export function computeFigureDimensions(
  sizeKey: FigureSizeKey,
  dpi: FigureDpi,
): {
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
} {
  const spec = FIGURE_SIZE_PRESETS[sizeKey];
  const widthPx = Math.max(1, Math.round((spec.widthMm / 25.4) * dpi));
  const heightPx = Math.max(1, Math.round((spec.heightMm / 25.4) * dpi));
  return {
    widthMm: spec.widthMm,
    heightMm: spec.heightMm,
    widthPx,
    heightPx,
  };
}

function triggerByteDownload(bytes: Uint8Array, filename: string, mime: string) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function dataUriToBytes(dataUri: string): Uint8Array {
  const commaIdx = dataUri.indexOf(",");
  if (commaIdx < 0) {
    throw new Error("Malformed image data URI");
  }
  const binary = atob(dataUri.slice(commaIdx + 1));
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode rendered figure"));
    img.src = src;
  });
}

function canvasToPngDataUri(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL("image/png");
}

export async function applyMolstarVisualStyle(
  plugin: PluginUIContext,
  stylePreset: MolstarStylePreset,
  colorScheme: MolstarColorScheme,
  bgPreset: MolstarBgPreset,
): Promise<void> {
  const [{ PresetStructureRepresentations }, { Color }] = await Promise.all([
    import("molstar/lib/mol-plugin-state/builder/structure/representation-preset"),
    import("molstar/lib/mol-util/color"),
  ]);

  plugin.canvas3d?.setProps({
    transparentBackground: false,
    renderer: {
      ...plugin.canvas3d.props.renderer,
      backgroundColor: Color(BG_HEX[bgPreset]),
    },
  });

  const structures = plugin.managers.structure.hierarchy.current.structures;
  if (structures.length === 0) return;

  const commonParams = {
    ignoreHydrogens: undefined,
    ignoreHydrogensVariant: undefined,
    ignoreLight: undefined,
    quality: "highest" as const,
    theme: {
      globalName: colorScheme,
      globalColorParams: undefined,
      carbonColor: undefined,
      symmetryColor: undefined,
      symmetryColorParams: undefined,
      focus: undefined,
    },
  };

  if (stylePreset === "atomic-detail") {
    await plugin.managers.structure.component.applyPreset(
      structures,
      PresetStructureRepresentations["atomic-detail"],
      { ...commonParams, showCarbohydrateSymbol: false },
    );
  } else {
    const provider = PresetStructureRepresentations[stylePreset];
    await plugin.managers.structure.component.applyPreset(
      structures,
      provider,
      commonParams,
    );
  }
}

export function resetMolstarCamera(plugin: PluginUIContext): void {
  plugin.managers.camera.reset();
}

export async function exportMolstarPublicationFigure(
  plugin: PluginUIContext,
  options: {
    filenameStem: string;
    sizeKey: FigureSizeKey;
    dpi: FigureDpi;
    format: RasterFigureFormat;
    transparent: boolean;
  },
): Promise<{ widthPx: number; heightPx: number; filename: string }> {
  const helper = plugin.helpers.viewportScreenshot;
  if (!helper) {
    throw new Error("Mol* screenshot helper is unavailable");
  }

  const { widthMm, widthPx, heightPx } = computeFigureDimensions(
    options.sizeKey,
    options.dpi,
  );

  helper.behaviors.cropParams.next({ auto: false, relativePadding: 0.1 });
  helper.resetCrop();
  helper.behaviors.values.next({
    ...helper.values,
    transparent: options.transparent,
    axes: { name: "off", params: {} },
    format: { name: "png", params: {} },
    resolution: {
      name: "custom",
      params: { width: widthPx, height: heightPx },
    },
  });

  const dataUri = await helper.getImageDataUri();
  await ensureFigureWasm();

  if (options.format === "png") {
    const rawPng = dataUriToBytes(dataUri);
    const dpiPng = figure_inject_png_dpi(rawPng, options.dpi);
    const outName = `${options.filenameStem}.${widthMm}mm-${options.dpi}dpi.png`;
    triggerByteDownload(dpiPng, outName, "image/png");
    return { widthPx, heightPx, filename: outName };
  }

  const img = await loadImageElement(dataUri);
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not allocate 2D canvas for TIFF conversion");
  }
  if (!options.transparent) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, widthPx, heightPx);
  }
  ctx.drawImage(img, 0, 0, widthPx, heightPx);
  const rgba = new Uint8Array(ctx.getImageData(0, 0, widthPx, heightPx).data.buffer);
  const tiffBytes = figure_encode_rgba_tiff(
    rgba,
    widthPx,
    heightPx,
    options.dpi,
    options.transparent,
  );
  const outName = `${options.filenameStem}.${widthMm}mm-${options.dpi}dpi.tif`;
  triggerByteDownload(tiffBytes, outName, "image/tiff");
  return { widthPx, heightPx, filename: outName };
}

function serializeStandaloneSvg(
  svgEl: SVGSVGElement,
  widthMm: number,
  heightMm: number,
): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", `${widthMm}mm`);
  clone.setAttribute("height", `${heightMm}mm`);

  const vb = clone.getAttribute("viewBox") || "0 0 560 180";
  const parts = vb.split(/\s+/).map(Number);
  const vbW = parts[2] || 560;
  const vbH = parts[3] || 180;

  const styleEl = document.createElementNS("http://www.w3.org/2000/svg", "style");
  styleEl.textContent =
    'text { font-family: "Instrument Sans", -apple-system, BlinkMacSystemFont, Arial, sans-serif; }';

  const bgRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  bgRect.setAttribute("x", "0");
  bgRect.setAttribute("y", "0");
  bgRect.setAttribute("width", String(vbW));
  bgRect.setAttribute("height", String(vbH));
  bgRect.setAttribute("fill", "#FFFFFF");

  clone.insertBefore(bgRect, clone.firstChild);
  clone.insertBefore(styleEl, clone.firstChild);

  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
}

export async function exportSvgPlotPublicationFigure(
  svgEl: SVGSVGElement,
  options: {
    filenameStem: string;
    sizeKey: FigureSizeKey;
    dpi: FigureDpi;
    format: PlotFigureFormat;
  },
): Promise<{ widthPx: number; heightPx: number; filename: string }> {
  const { widthMm, heightMm, widthPx, heightPx } = computeFigureDimensions(
    options.sizeKey,
    options.dpi,
  );
  const svgXml = serializeStandaloneSvg(svgEl, widthMm, heightMm);

  if (options.format === "svg") {
    const encoded = new TextEncoder().encode(svgXml);
    const outName = `${options.filenameStem}.${widthMm}mm.svg`;
    triggerByteDownload(encoded, outName, "image/svg+xml;charset=utf-8");
    return { widthPx, heightPx, filename: outName };
  }

  const svgDataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgXml)}`;
  const img = await loadImageElement(svgDataUri);

  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not allocate 2D canvas for plot rasterization");
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, widthPx, heightPx);

  // Preserve original SVG aspect ratio centered on the journal canvas
  const vb = (svgEl.getAttribute("viewBox") || "0 0 560 180").split(/\s+/).map(Number);
  const aspect = (vb[2] || 560) / (vb[3] || 180);
  let drawW = widthPx;
  let drawH = Math.round(widthPx / aspect);
  if (drawH > heightPx) {
    drawH = heightPx;
    drawW = Math.round(heightPx * aspect);
  }
  const dx = Math.round((widthPx - drawW) / 2);
  const dy = Math.round((heightPx - drawH) / 2);
  ctx.drawImage(img, dx, dy, drawW, drawH);

  await ensureFigureWasm();

  if (options.format === "png") {
    const rawPng = dataUriToBytes(canvasToPngDataUri(canvas));
    const dpiPng = figure_inject_png_dpi(rawPng, options.dpi);
    const outName = `${options.filenameStem}.${widthMm}mm-${options.dpi}dpi.png`;
    triggerByteDownload(dpiPng, outName, "image/png");
    return { widthPx, heightPx, filename: outName };
  }

  const rgba = new Uint8Array(ctx.getImageData(0, 0, widthPx, heightPx).data.buffer);
  const tiffBytes = figure_encode_rgba_tiff(rgba, widthPx, heightPx, options.dpi, false);
  const outName = `${options.filenameStem}.${widthMm}mm-${options.dpi}dpi.tif`;
  triggerByteDownload(tiffBytes, outName, "image/tiff");
  return { widthPx, heightPx, filename: outName };
}
