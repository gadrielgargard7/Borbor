use bio_core::align::{
    align_sequences, clean_sequence, AlignAlphabet, AlignConfig, AlignMode, BLOSUM62, MAX_DP_CELLS,
};
use bio_core::error::ErrorCode;

#[test]
fn blosum62_is_symmetric_and_matches_ncbi_anchors() {
    for i in 0..24 {
        for j in 0..24 {
            assert_eq!(
                BLOSUM62[i][j], BLOSUM62[j][i],
                "BLOSUM62 asymmetry at ({}, {})",
                i, j
            );
        }
    }
    // W,W = 11; C,C = 9; *,* = 1
    assert_eq!(BLOSUM62[17][17], 11);
    assert_eq!(BLOSUM62[4][4], 9);
    assert_eq!(BLOSUM62[23][23], 1);
}

#[test]
fn strips_fasta_header_and_whitespace() {
    let cleaned = clean_sequence(
        ">seq1 example\nacgt u\n123 gca\n",
        AlignAlphabet::Nucleotide,
        "Query",
    )
    .expect("valid DNA");
    assert_eq!(cleaned, b"ACGTTGCA");

    let multi = clean_sequence(">a\nACGT\n>b\nTGCA\n", AlignAlphabet::Nucleotide, "Query")
        .expect_err("multi-fasta rejected");
    assert_eq!(multi.code, ErrorCode::AlignmentError);
}

#[test]
fn global_nucleotide_affine_gap_works() {
    let cfg = AlignConfig {
        mode: AlignMode::Global,
        alphabet: AlignAlphabet::Nucleotide,
        match_score: 2,
        mismatch_score: -1,
        gap_open: 5,
        gap_extend: 1,
    };
    let report = align_sequences("ATGCTAGCTA", "ATGGCTA", &cfg).expect("global align");
    assert_eq!(report.query_start, 1);
    assert_eq!(report.query_end, 10);
    assert_eq!(report.target_start, 1);
    assert_eq!(report.target_end, 7);
    assert_eq!(report.gaps, 3);
    assert_eq!(report.gap_opens, 1);
    assert_eq!(report.identities, 7);
    // 7*2 - (5 + 3*1) = 14 - 8 = 6
    assert_eq!(report.score, 6);
    assert_eq!(report.aligned_query, "ATGCTAGCTA");
    assert_eq!(report.aligned_target, "ATG---GCTA");
}

#[test]
fn local_protein_blosum62_finds_conserved_core() {
    let cfg = AlignConfig::protein(AlignMode::Local);
    let report =
        align_sequences("XXXXXHEAGAWGHEEXXXXX", "YYYYYPAWHEAEYYYYY", &cfg).expect("local align");

    assert!(report.score > 0);
    assert!(report.identities >= 3);
    assert!(report.positives >= report.identities);
    assert!(report.query_start >= 1 && report.query_end <= report.query_length);
    assert!(report.target_start >= 1 && report.target_end <= report.target_length);
    assert_eq!(report.scoring_matrix, "BLOSUM62");
    assert_eq!(report.aligned_query.len(), report.aligned_target.len());
    assert_eq!(report.aligned_query.len(), report.midline.len());
}

#[test]
fn semi_global_does_not_penalize_end_overhangs() {
    let cfg = AlignConfig {
        mode: AlignMode::SemiGlobal,
        alphabet: AlignAlphabet::Nucleotide,
        match_score: 2,
        mismatch_score: -2,
        gap_open: 5,
        gap_extend: 2,
    };
    let report = align_sequences("ACGTACGT", "TTTTACGTACGTGGGG", &cfg).expect("semi-global");
    assert_eq!(report.score, 16);
    assert_eq!(report.identities, 8);
    assert_eq!(report.aligned_query, "----ACGTACGT----");
    assert_eq!(report.aligned_target, "TTTTACGTACGTGGGG");
}

#[test]
fn enforces_dp_matrix_cell_ceiling() {
    let long_a = "A".repeat(2500);
    let long_b = "A".repeat(2500);
    assert!(long_a.len() * long_b.len() > MAX_DP_CELLS);
    let cfg = AlignConfig::nucleotide(AlignMode::Global);
    let err = align_sequences(&long_a, &long_b, &cfg).expect_err("must enforce ceiling");
    assert_eq!(err.code, ErrorCode::AlignmentError);
}
