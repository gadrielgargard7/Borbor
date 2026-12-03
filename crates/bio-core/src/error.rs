use serde::{Deserialize, Serialize};
use thiserror::Error;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Severity {
    Info,
    Warning,
    Error,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ErrorCode {
    EmptyInput,
    UnsupportedFormat,
    InvalidHeader,
    InvalidSequence,
    InvalidPlusLine,
    QualityLengthMismatch,
    InvalidQualityByte,
    UnsupportedQualityEncoding,
    TruncatedRecord,
    NonAsciiInput,
    Cancelled,
    DecompressionLimitExceeded,
    StructureParseError,
    StructureMetadataUnavailable,
    FigureExportError,
    VcfParseError,
    AlignmentError,
    InternalError,
}

#[derive(Debug, Clone, Serialize, Deserialize, Error)]
#[error("{code:?}: {message}")]
pub struct BioError {
    pub code: ErrorCode,
    pub severity: Severity,
    pub message: String,
    pub record_index: Option<u64>,
    pub line: Option<u64>,
    pub byte_offset: Option<u64>,
    pub recoverable: bool,
}

impl BioError {
    pub fn new(code: ErrorCode, message: impl Into<String>) -> Self {
        Self {
            code,
            severity: Severity::Error,
            message: message.into(),
            record_index: None,
            line: None,
            byte_offset: None,
            recoverable: false,
        }
    }

    pub fn with_location(
        mut self,
        record_index: Option<u64>,
        line: Option<u64>,
        byte_offset: Option<u64>,
    ) -> Self {
        self.record_index = record_index;
        self.line = line;
        self.byte_offset = byte_offset;
        self
    }

    pub fn warning(code: ErrorCode, message: impl Into<String>) -> Self {
        Self {
            code,
            severity: Severity::Warning,
            message: message.into(),
            record_index: None,
            line: None,
            byte_offset: None,
            recoverable: true,
        }
    }
}
