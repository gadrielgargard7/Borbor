use bio_core::vcf::VcfSession;
use serde::Serialize;
use wasm_bindgen::prelude::*;

fn to_js<T: Serialize>(value: &T) -> Result<JsValue, JsValue> {
    let serializer = serde_wasm_bindgen::Serializer::json_compatible();
    value
        .serialize(&serializer)
        .map_err(|e| JsValue::from_str(&e.to_string()))
}

#[wasm_bindgen]
pub struct WasmVcfSession {
    inner: Option<VcfSession>,
}

impl Default for WasmVcfSession {
    fn default() -> Self {
        Self::new()
    }
}

#[wasm_bindgen]
impl WasmVcfSession {
    #[wasm_bindgen(constructor)]
    pub fn new() -> WasmVcfSession {
        Self {
            inner: Some(VcfSession::new()),
        }
    }

    pub fn push_chunk(&mut self, bytes: &[u8]) -> Result<JsValue, JsValue> {
        let sess = self
            .inner
            .as_mut()
            .ok_or_else(|| JsValue::from_str("Session already finished"))?;
        match sess.push_chunk(bytes) {
            Ok(progress) => to_js(&progress),
            Err(err) => Err(to_js(&err)?),
        }
    }

    pub fn cancel(&mut self) {
        if let Some(ref mut sess) = self.inner {
            sess.cancel();
        }
    }

    pub fn finish(&mut self) -> Result<JsValue, JsValue> {
        let sess = self
            .inner
            .take()
            .ok_or_else(|| JsValue::from_str("Session already finished"))?;
        match sess.finish() {
            Ok(report) => to_js(&report),
            Err(err) => Err(to_js(&err)?),
        }
    }
}
