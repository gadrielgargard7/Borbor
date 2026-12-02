pub mod fastx;
pub mod figure;
pub mod structure;

use wasm_bindgen::prelude::*;

/// Returns the bio-core engine version for worker readiness verification.
#[wasm_bindgen]
pub fn engine_version() -> String {
    bio_core::ENGINE_VERSION.to_string()
}
