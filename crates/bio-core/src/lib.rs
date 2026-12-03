pub mod align;
pub mod error;
pub mod fastx;
pub mod figure;
pub mod structure;
pub mod vcf;

pub use error::{BioError, ErrorCode, Severity};

/// Engine version reported in all scientific result DTOs.
pub const ENGINE_VERSION: &str = env!("CARGO_PKG_VERSION");
