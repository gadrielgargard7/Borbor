pub mod parser;
pub mod stats;

pub use parser::FastxSession;
pub use stats::{
    AlphabetOverride, AssemblyStats, CycleQualityStats, FastxConfig, FastxFormat, FastxReport,
    LengthBin, LengthStats, MethodologyInfo, NucleotideComposition, ProgressSnapshot,
    ProteinComposition, QualityStats, SequenceAlphabet,
};
