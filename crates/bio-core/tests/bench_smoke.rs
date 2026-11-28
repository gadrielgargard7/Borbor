use bio_core::fastx::{FastxConfig, FastxFormat, FastxSession};
use bio_core::structure::{analyze_structure, StructureFormat};
use std::time::Instant;

#[test]
fn benchmark_fastx_and_structure() {
    // 1. FASTQ benchmark: 50,000 reads x 150 bp (~15 MB)
    let read = b"@read_synth\nACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTAC\n+\nIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII\n";
    let mut fastq_buf = Vec::with_capacity(read.len() * 50_000);
    for _ in 0..50_000 {
        fastq_buf.extend_from_slice(read);
    }

    let t0 = Instant::now();
    let mut sess = FastxSession::new(FastxConfig::new(FastxFormat::Fastq));
    for chunk in fastq_buf.chunks(64 * 1024) {
        sess.push_chunk(chunk).unwrap();
    }
    let fq_rep = sess.finish().unwrap();
    let fq_ms = t0.elapsed().as_secs_f64() * 1000.0;
    let fq_mb_s = (fastq_buf.len() as f64 / (1024.0 * 1024.0)) / (fq_ms / 1000.0);
    println!(
        "BENCH FASTQ 50k reads ({:.2} MiB): {:.2} ms ({:.2} MiB/s), bases={}",
        fastq_buf.len() as f64 / (1024.0 * 1024.0),
        fq_ms,
        fq_mb_s,
        fq_rep.length_stats.total_bases
    );

    // 2. FASTA benchmark: 10,000 contigs x 1000 bp (~10 MB)
    let mut fasta_buf = Vec::with_capacity(10_200_000);
    let seq = "ACGT".repeat(250);
    for i in 0..10_000 {
        fasta_buf.extend_from_slice(format!(">contig_{i}\n{seq}\n").as_bytes());
    }
    let t1 = Instant::now();
    let mut cfg = FastxConfig::new(FastxFormat::Fasta);
    cfg.assembly_mode = true;
    let mut fa_sess = FastxSession::new(cfg);
    for chunk in fasta_buf.chunks(64 * 1024) {
        fa_sess.push_chunk(chunk).unwrap();
    }
    let fa_rep = fa_sess.finish().unwrap();
    let fa_ms = t1.elapsed().as_secs_f64() * 1000.0;
    let fa_mb_s = (fasta_buf.len() as f64 / (1024.0 * 1024.0)) / (fa_ms / 1000.0);
    println!(
        "BENCH FASTA 10k contigs ({:.2} MiB): {:.2} ms ({:.2} MiB/s), N50={}",
        fasta_buf.len() as f64 / (1024.0 * 1024.0),
        fa_ms,
        fa_mb_s,
        fa_rep.assembly_stats.unwrap().n50
    );

    // 3. Structure PDB & mmCIF fixtures
    let pdb = include_bytes!("../../../fixtures/structures/sample.pdb");
    let t2 = Instant::now();
    let pdb_rep = analyze_structure(pdb, StructureFormat::Pdb).unwrap();
    println!(
        "BENCH PDB ({} B): {:.3} ms, atoms={}",
        pdb.len(),
        t2.elapsed().as_secs_f64() * 1000.0,
        pdb_rep.atom_count
    );

    let cif = include_bytes!("../../../fixtures/structures/sample.cif");
    let t3 = Instant::now();
    let cif_rep = analyze_structure(cif, StructureFormat::Mmcif).unwrap();
    println!(
        "BENCH mmCIF ({} B): {:.3} ms, atoms={}",
        cif.len(),
        t3.elapsed().as_secs_f64() * 1000.0,
        cif_rep.atom_count
    );
}
