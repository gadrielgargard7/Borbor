use bio_core::align::{align_sequences as core_align_sequences, AlignConfig};
use serde::Serialize;
use wasm_bindgen::prelude::*;

fn to_js<T: Serialize>(value: &T) -> Result<JsValue, JsValue> {
    let serializer = serde_wasm_bindgen::Serializer::json_compatible();
    value
        .serialize(&serializer)
        .map_err(|e| JsValue::from_str(&e.to_string()))
}

#[wasm_bindgen]
pub fn align_sequences(query: &str, target: &str, config: JsValue) -> Result<JsValue, JsValue> {
    let cfg: AlignConfig = serde_wasm_bindgen::from_value(config)
        .map_err(|e| JsValue::from_str(&format!("Invalid AlignConfig: {e}")))?;
    match core_align_sequences(query, target, &cfg) {
        Ok(report) => to_js(&report),
        Err(err) => Err(to_js(&err)?),
    }
}
