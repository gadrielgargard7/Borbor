use bio_core::figure;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn figure_mm_to_pixels(mm: f64, dpi: u32) -> Result<u32, JsValue> {
    figure::mm_to_pixels(mm, dpi).map_err(|e| JsValue::from_str(&e.message))
}

#[wasm_bindgen]
pub fn figure_inject_png_dpi(png_bytes: &[u8], dpi: u32) -> Result<Vec<u8>, JsValue> {
    figure::inject_png_dpi(png_bytes, dpi).map_err(|e| JsValue::from_str(&e.message))
}

#[wasm_bindgen]
pub fn figure_encode_rgba_tiff(
    rgba: &[u8],
    width: u32,
    height: u32,
    dpi: u32,
    keep_alpha: bool,
) -> Result<Vec<u8>, JsValue> {
    figure::encode_rgba_tiff(rgba, width, height, dpi, keep_alpha)
        .map_err(|e| JsValue::from_str(&e.message))
}
