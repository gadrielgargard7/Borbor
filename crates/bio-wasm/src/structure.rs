use bio_core::structure::{analyze_structure, StructureFormat};
use serde::Serialize;
use wasm_bindgen::prelude::*;

fn to_js<T: Serialize>(value: &T) -> Result<JsValue, JsValue> {
    let serializer = serde_wasm_bindgen::Serializer::json_compatible();
    value
        .serialize(&serializer)
        .map_err(|e| JsValue::from_str(&e.to_string()))
}

#[wasm_bindgen]
pub fn analyze_structure_bytes(bytes: &[u8], format: &str) -> Result<JsValue, JsValue> {
    let fmt = match format {
        "pdb" => StructureFormat::Pdb,
        "mmcif" | "cif" => StructureFormat::Mmcif,
        _ => {
            return Err(JsValue::from_str(&format!(
                "Unsupported structure format: {format}"
            )))
        }
    };
    match analyze_structure(bytes, fmt) {
        Ok(report) => to_js(&report),
        Err(err) => Err(to_js(&err)?),
    }
}
