use bio_core::error::ErrorCode;
use bio_core::fastx::{FastxConfig, FastxFormat, FastxSession, SequenceAlphabet};

#[test]
fn fasta_nucleotide_and_assembly_n50_l50() {
    // Contigs of lengths: 100, 60, 40, 20 => total = 220, half = 110
    // Sorted desc: 100 (cum 100), 60 (cum 160 >= 110) => N50 = 60, L50 = 2
    let mut fasta = String::new();
    fasta.push_str(">c1\n");
    fasta.push_str(&"G".repeat(50));
    fasta.push('\n');
    fasta.push_str(&"C".repeat(50));
    fasta.push_str("\r\n>c2\r\n");
    fasta.push_str(&"A".repeat(60));
    fasta.push_str("\n>c3\n");
    fasta.push_str(&"T".repeat(40));
    fasta.push_str("\n>c4\n");
    fasta.push_str(&"N".repeat(20));
    fasta.push('\n');

    let mut cfg = FastxConfig::new(FastxFormat::Fasta);
    cfg.assembly_mode = true;
    let mut sess = FastxSession::new(cfg);
    sess.push_chunk(fasta.as_bytes()).unwrap();
    let rep = sess.finish().unwrap();

    assert_eq!(rep.records_processed, 4);
    assert_eq!(rep.length_stats.total_bases, 220);
    assert_eq!(rep.length_stats.min, Some(20));
    assert_eq!(rep.length_stats.max, Some(100));
    assert_eq!(rep.detected_alphabet, SequenceAlphabet::Dna);

    let comp = rep.nucleotide_composition.unwrap();
    // GC = 100 / (50G + 50C + 60A + 40T) = 50.0% (20 N excluded from denominator)
    assert_eq!(comp.gc_denominator, 200);
    assert!((comp.gc_percent.unwrap() - 50.0).abs() < 1e-9);
    assert_eq!(comp.ambiguous_count, 20);

    let asm = rep.assembly_stats.unwrap();
    assert_eq!(asm.n50, 60);
    assert_eq!(asm.l50, 2);
}

#[test]
fn fasta_protein_no_gc() {
    let fa = b">prot1\nMKTLLLTLVVVTIVCLDLGYT\n>prot2\nACDEFGHIKLMNPQRSTVWY\n";
    let mut sess = FastxSession::new(FastxConfig::new(FastxFormat::Fasta));
    sess.push_chunk(fa).unwrap();
    let rep = sess.finish().unwrap();

    assert_eq!(rep.detected_alphabet, SequenceAlphabet::Protein);
    assert!(rep.nucleotide_composition.is_none());
    assert!(rep.protein_composition.is_some());
    assert!(rep.methodology.gc_formula.is_none());
}

#[test]
fn fastq_multiline_and_every_byte_boundary() {
    // Includes '@' inside quality string and multiline seq + qual!
    // '!' = Q0, '5' = Q20, '?' = Q30, 'I' = Q40
    let fq = b"@read1\nACGT\nTGCA\n+\n@5?I\nIIII\n@read2\r\nAAAA\r\n+\r\n!!!!\r\n";

    // Feed 1 byte at a time to test every possible chunk boundary!
    let mut sess = FastxSession::new(FastxConfig::new(FastxFormat::Fastq));
    for byte in fq.iter() {
        sess.push_chunk(&[*byte]).unwrap();
    }
    let rep = sess.finish().unwrap();

    assert_eq!(rep.records_processed, 2);
    assert_eq!(rep.length_stats.total_bases, 12);
    assert_eq!(rep.length_stats.min, Some(4));
    assert_eq!(rep.length_stats.max, Some(8));

    let q = rep.quality_stats.unwrap();
    assert_eq!(q.scored_bases, 12);
    // read1 quals: '@' (31), '5' (20), '?' (30), 'I' (40), 'I'*4 (40*4) => 7 bases >= Q20, 7 bases >= Q30
    // wait: '@' is ASCII 64 -> 64-33 = 31 (>=30), '5' is 53-33=20 (>=20), '?' is 63-33=30 (>=30), 'I' is 73-33=40 (>=30)
    // So read1 has 8/8 >= Q20, and 7/8 >= Q30! read2 has 4x '!' (0).
    assert_eq!(q.q20_bases, 8);
    assert_eq!(q.q30_bases, 7);
    assert!((q.q20_percent.unwrap() - (800.0 / 12.0)).abs() < 1e-6);
    assert!((q.q30_percent.unwrap() - (700.0 / 12.0)).abs() < 1e-6);
    assert_eq!(q.per_cycle.len(), 8);
    // Cycle 1: '@' (31) and '!' (0) -> mean 15.5
    assert!((q.per_cycle[0].mean - 15.5).abs() < 1e-9);
}

#[test]
fn fastq_truncated_and_length_mismatch_errors() {
    let truncated = b"@r1\nACGT\n+\nIII";
    let mut sess = FastxSession::new(FastxConfig::new(FastxFormat::Fastq));
    sess.push_chunk(truncated).unwrap();
    let err = sess.finish().unwrap_err();
    assert_eq!(err.code, ErrorCode::TruncatedRecord);

    let too_long = b"@r1\nACGT\n+\nIIIII\n";
    let mut sess2 = FastxSession::new(FastxConfig::new(FastxFormat::Fastq));
    let err2 = sess2.push_chunk(too_long).unwrap_err();
    assert_eq!(err2.code, ErrorCode::QualityLengthMismatch);
}

#[test]
fn fastq_non_ascii_preserves_length_accounting() {
    // Non-ASCII byte 0xFF inside sequence and quality should not shift length accounting.
    let fq = b"@r1\nACG\xff\n+\nIII\xff\n";
    let mut sess = FastxSession::new(FastxConfig::new(FastxFormat::Fastq));
    sess.push_chunk(fq).unwrap();
    let rep = sess.finish().unwrap();
    assert_eq!(rep.records_processed, 1);
    assert_eq!(rep.length_stats.total_bases, 4);
    assert_eq!(rep.nucleotide_composition.unwrap().invalid, 1);
    assert_eq!(rep.quality_stats.unwrap().invalid_quality_bytes, 1);
}

#[test]
fn fastq_cancellation() {
    let mut sess = FastxSession::new(FastxConfig::new(FastxFormat::Fastq));
    sess.push_chunk(b"@r1\nACGT\n+\nIIII\n").unwrap();
    sess.cancel();
    let err = sess.push_chunk(b"@r2\nACGT\n+\nIIII\n").unwrap_err();
    assert_eq!(err.code, ErrorCode::Cancelled);
}
