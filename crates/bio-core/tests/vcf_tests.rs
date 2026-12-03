use bio_core::error::ErrorCode;
use bio_core::vcf::{VcfSession, VcfVariantClass};

const SAMPLE_VCF: &str = "\
##fileformat=VCFv4.2
##contig=<ID=chr1,length=248956422>
##contig=<ID=chr2,length=242193529>
##FILTER=<ID=PASS,Description=\"All filters passed\">
##FILTER=<ID=LowQual,Description=\"Low quality call\">
#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tFORMAT\tNA12878\tNA12891
chr1\t100\trs1\tA\tG\t50.0\tPASS\tDP=32\tGT\t0/1\t0/0
chr1\t200\trs2\tC\tT\t40.0\tPASS\tDP=28\tGT\t1/1\t0/1
chr1\t300\trs3\tA\tC\t20.0\tLowQual\tDP=9\tGT\t0/1\t0/0
chr2\t400\t.\tAT\tGCC\t60.0\tPASS\tDP=40\tGT\t0/1\t0/0
chr2\t500\t.\tGATT\tG\t30.0\tPASS\tDP=19\tGT\t0/1\t0/0
chr2\t600\t.\tCG\tTA\t.\t.\tDP=15\tGT\t0/1\t0/0
chr2\t700\t.\tN\t<DEL>\t55.0\tPASS\tSVTYPE=DEL\tGT\t0/1\t0/0
chr2\t800\t.\tA\tG,AT\t45.0\tLowQual;q10\tDP=22\tGT\t0/2\t0/1
";

#[test]
fn parses_streaming_vcf_chunks_and_summary() {
    let mut session = VcfSession::new();
    let bytes = SAMPLE_VCF.as_bytes();
    // Feed in awkward tiny chunks to split UTF-8/lines across boundaries
    for chunk in bytes.chunks(17) {
        session.push_chunk(chunk).expect("chunk should succeed");
    }
    let report = session.finish().expect("finish should succeed");

    assert_eq!(report.fileformat.as_deref(), Some("VCFv4.2"));
    assert_eq!(report.sample_count, 2);
    assert_eq!(report.sample_names, vec!["NA12878", "NA12891"]);
    assert_eq!(report.total_records, 8);
    assert_eq!(report.biallelic_records, 7);
    assert_eq!(report.multiallelic_records, 1);
    assert_eq!(report.snv_count, 3);
    assert_eq!(report.mnv_count, 1);
    assert_eq!(report.insertion_count, 1);
    assert_eq!(report.deletion_count, 1);
    assert_eq!(report.symbolic_count, 1);
    assert_eq!(report.complex_count, 1);
    assert_eq!(report.pass_records, 5);
    assert_eq!(report.transitions, 2);
    assert_eq!(report.transversions, 1);
    assert_eq!(report.ti_tv_ratio, Some(2.0));
    assert_eq!(report.contig_counts.get("chr1"), Some(&3));
    assert_eq!(report.contig_counts.get("chr2"), Some(&5));
    assert_eq!(report.filter_counts.get("PASS"), Some(&5));
    assert_eq!(report.filter_counts.get("LowQual"), Some(&2));
    assert_eq!(report.filter_counts.get("q10"), Some(&1));
    assert_eq!(report.qual_stats.present_count, 7);
    assert_eq!(report.qual_stats.missing_count, 1);
    assert_eq!(report.qual_stats.min, Some(20.0));
    assert_eq!(report.qual_stats.max, Some(60.0));
    assert_eq!(report.qual_stats.median, Some(45.0));
    assert_eq!(report.preview[0].variant_class, VcfVariantClass::Snv);
    assert_eq!(report.preview[6].variant_class, VcfVariantClass::Symbolic);
    assert!(report
        .methodology
        .disclaimer
        .contains("No clinical interpretation"));
}

#[test]
fn rejects_empty_and_missing_header() {
    let session = VcfSession::new();
    let err = session.finish().expect_err("empty input should fail");
    assert_eq!(err.code, ErrorCode::EmptyInput);

    let mut bad = VcfSession::new();
    let err = bad
        .push_chunk(b"not a vcf line\n")
        .expect_err("garbage should fail");
    assert_eq!(err.code, ErrorCode::UnsupportedFormat);
}

#[test]
fn respects_cancel() {
    let mut session = VcfSession::new();
    session.push_chunk(b"##fileformat=VCFv4.3\n").unwrap();
    session.cancel();
    let err = session
        .push_chunk(b"#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\n")
        .unwrap_err();
    assert_eq!(err.code, ErrorCode::Cancelled);
}

#[test]
fn classifies_unnormalized_snv_and_validates_format_header() {
    let mut session = VcfSession::new();
    let unnorm = "\
##fileformat=VCFv4.2
#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO
chr1\t10\t.\tAT\tGT\t40\tPASS\tDP=10
";
    session.push_chunk(unnorm.as_bytes()).unwrap();
    let report = session.finish().expect("unnormalized snv should parse");
    assert_eq!(report.snv_count, 1);
    assert_eq!(report.mnv_count, 0);
    assert_eq!(report.transitions, 1);
    assert_eq!(report.transversions, 0);

    let mut bad_hdr = VcfSession::new();
    let err = bad_hdr
        .push_chunk(b"#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tNOT_FORMAT\tS1\n")
        .expect_err("9th column != FORMAT must fail");
    assert_eq!(err.code, ErrorCode::InvalidHeader);
}
