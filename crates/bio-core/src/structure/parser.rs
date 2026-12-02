use crate::error::{BioError, ErrorCode};
use crate::ENGINE_VERSION;
use pdbtbx::{Format, ReadOptions, StrictnessLevel};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use std::io::BufReader;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum StructureFormat {
    Pdb,
    Mmcif,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DistributionStats {
    pub count: usize,
    pub min: f64,
    pub max: f64,
    pub mean: f64,
    pub median: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChainSummary {
    pub id: String,
    pub residue_count: usize,
    pub atom_count: usize,
    pub polymer_residue_count: usize,
    pub hetero_residue_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LigandSummary {
    pub name: String,
    pub chain_id: String,
    pub residue_count: usize,
    pub atom_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecondaryStructureInfo {
    pub status: String, // "available" | "not_provided"
    pub helix_records: usize,
    pub sheet_records: usize,
    pub note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MissingResidueEntry {
    pub model: Option<String>,
    pub residue_name: String,
    pub chain_id: String,
    pub seq_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MissingResiduesInfo {
    pub status: String, // "available" | "not_assessed"
    pub count: usize,
    pub entries: Vec<MissingResidueEntry>,
    pub note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StructureMethodology {
    pub parser: String,
    pub b_factor_note: String,
    pub missing_residues_rule: String,
    pub secondary_structure_rule: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StructureReport {
    pub schema_version: String,
    pub engine_version: String,
    pub module: String,
    pub format: StructureFormat,
    pub identifier: Option<String>,
    pub status: String,
    pub model_count: usize,
    pub chain_count: usize,
    pub residue_count: usize,
    pub atom_count: usize,
    pub water_residue_count: usize,
    pub alt_loc_identifiers: Vec<String>,
    pub element_distribution: BTreeMap<String, usize>,
    pub occupancy_stats: Option<DistributionStats>,
    pub b_factor_stats: Option<DistributionStats>,
    pub chains: Vec<ChainSummary>,
    pub ligands: Vec<LigandSummary>,
    pub secondary_structure: SecondaryStructureInfo,
    pub missing_residues: MissingResiduesInfo,
    pub methodology: StructureMethodology,
    pub warnings: Vec<BioError>,
}

pub fn analyze_structure(
    bytes: &[u8],
    format: StructureFormat,
) -> Result<StructureReport, BioError> {
    if bytes.is_empty() {
        return Err(BioError::new(
            ErrorCode::EmptyInput,
            "Structure input is empty",
        ));
    }

    let pdb_fmt = match format {
        StructureFormat::Pdb => Format::Pdb,
        StructureFormat::Mmcif => Format::Mmcif,
    };

    let (pdb, parse_warnings) = ReadOptions::new()
        .set_format(pdb_fmt)
        .set_level(StrictnessLevel::Loose)
        .read_raw(BufReader::new(bytes))
        .map_err(|errs| {
            let msg = errs
                .iter()
                .take(3)
                .map(|e| e.short_description().to_string())
                .collect::<Vec<_>>()
                .join("; ");
            BioError::new(
                ErrorCode::StructureParseError,
                if msg.is_empty() {
                    "Failed to parse structure file".to_string()
                } else {
                    msg
                },
            )
        })?;

    let mut warnings: Vec<BioError> = parse_warnings
        .into_iter()
        .take(50)
        .map(|w| BioError::warning(ErrorCode::StructureParseError, w.short_description()))
        .collect();

    if pdb.atom_count() == 0 {
        return Err(BioError::new(
            ErrorCode::StructureParseError,
            "No atoms found in structure file",
        ));
    }

    let mut element_distribution: BTreeMap<String, usize> = BTreeMap::new();
    let mut occupancies = Vec::with_capacity(pdb.atom_count());
    let mut b_factors = Vec::with_capacity(pdb.atom_count());

    for atom in pdb.models().flat_map(|m| m.atoms()) {
        let elem = atom
            .element()
            .map(|e| e.symbol().to_string())
            .unwrap_or_else(|| "Unknown".to_string());
        *element_distribution.entry(elem).or_insert(0) += 1;

        let occ = atom.occupancy();
        if occ.is_finite() {
            occupancies.push(occ);
        }
        let bf = atom.b_factor();
        if bf.is_finite() {
            b_factors.push(bf);
        }
    }

    let mut alt_locs = BTreeSet::new();
    for conf in pdb.models().flat_map(|m| m.conformers()) {
        if let Some(alt) = conf.alternative_location() {
            let trimmed = alt.trim();
            if !trimmed.is_empty() {
                alt_locs.insert(trimmed.to_string());
            }
        }
    }

    let mut chain_map: BTreeMap<String, ChainSummary> = BTreeMap::new();
    let mut water_residue_count = 0usize;
    let mut ligand_map: BTreeMap<(String, String), (usize, usize)> = BTreeMap::new();
    let mut total_residues = 0usize;
    let mut total_atoms = 0usize;

    for model in pdb.models() {
        for chain in model.chains() {
            let chain_id = chain.id().to_string();
            let mut polymer_res = 0usize;
            let mut hetero_res = 0usize;
            for res in chain.residues() {
                let res_name = res.name().unwrap_or("UNK").trim().to_string();
                let is_hetero = res.atoms().next().is_some_and(|a| a.hetero());
                if is_hetero {
                    hetero_res += 1;
                    if matches!(res_name.as_str(), "HOH" | "DOD" | "WAT") {
                        water_residue_count += 1;
                    } else {
                        let entry = ligand_map
                            .entry((res_name, chain_id.clone()))
                            .or_insert((0, 0));
                        entry.0 += 1;
                        entry.1 += res.atom_count();
                    }
                } else {
                    polymer_res += 1;
                }
            }
            let c_res = chain.residue_count();
            let c_atoms = chain.atom_count();
            total_residues += c_res;
            total_atoms += c_atoms;
            let ch_entry = chain_map.entry(chain_id.clone()).or_insert(ChainSummary {
                id: chain_id,
                residue_count: 0,
                atom_count: 0,
                polymer_residue_count: 0,
                hetero_residue_count: 0,
            });
            ch_entry.residue_count += c_res;
            ch_entry.atom_count += c_atoms;
            ch_entry.polymer_residue_count += polymer_res;
            ch_entry.hetero_residue_count += hetero_res;
        }
    }
    let chains: Vec<ChainSummary> = chain_map.into_values().collect();

    let ligands: Vec<LigandSummary> = ligand_map
        .into_iter()
        .map(
            |((name, chain_id), (residue_count, atom_count))| LigandSummary {
                name,
                chain_id,
                residue_count,
                atom_count,
            },
        )
        .collect();

    let text = String::from_utf8_lossy(bytes);
    let secondary_structure = extract_secondary_structure(&text, format);
    let missing_residues = extract_missing_residues(&pdb, &text, format);

    if secondary_structure.status == "not_provided" {
        warnings.push(BioError::warning(
            ErrorCode::StructureMetadataUnavailable,
            "No explicit secondary structure annotations found in file.",
        ));
    }
    if missing_residues.status == "not_assessed" {
        warnings.push(BioError::warning(
            ErrorCode::StructureMetadataUnavailable,
            "No explicit missing-residue annotations found; numbering gaps are not treated as missing residues.",
        ));
    }

    let status = if warnings.is_empty() {
        "completed".to_string()
    } else {
        "completed_with_warnings".to_string()
    };

    Ok(StructureReport {
        schema_version: "1.0.0".to_string(),
        engine_version: ENGINE_VERSION.to_string(),
        module: "structure-inventory".to_string(),
        format,
        identifier: pdb.identifier.clone(),
        status,
        model_count: pdb.model_count(),
        chain_count: chains.len(),
        residue_count: total_residues,
        atom_count: total_atoms,
        water_residue_count,
        alt_loc_identifiers: alt_locs.into_iter().collect(),
        element_distribution,
        occupancy_stats: summarize_dist(&mut occupancies),
        b_factor_stats: summarize_dist(&mut b_factors),
        chains,
        ligands,
        secondary_structure,
        missing_residues,
        methodology: StructureMethodology {
            parser: "pdbtbx 0.12.0 (StrictnessLevel::Loose)".to_string(),
            b_factor_note: "Reported as raw B-factor by default; pLDDT interpretation requires explicit user opt-in.".to_string(),
            missing_residues_rule: "Extracted only from explicit PDB REMARK 465 or mmCIF _pdbx_unobs_or_zero_occ_residues; never inferred from numbering gaps.".to_string(),
            secondary_structure_rule: "Extracted only from explicit PDB HELIX/SHEET or mmCIF _struct_conf/_struct_sheet_range records; no coordinate-based assignment.".to_string(),
        },
        warnings,
    })
}

fn summarize_dist(values: &mut [f64]) -> Option<DistributionStats> {
    if values.is_empty() {
        return None;
    }
    values.sort_by(|a, b| a.total_cmp(b));
    let count = values.len();
    let min = values[0];
    let max = values[count - 1];
    let sum: f64 = values.iter().sum();
    let mean = sum / count as f64;
    let median = if count.is_multiple_of(2) {
        (values[count / 2 - 1] + values[count / 2]) / 2.0
    } else {
        values[count / 2]
    };
    Some(DistributionStats {
        count,
        min,
        max,
        mean,
        median,
    })
}

fn extract_secondary_structure(text: &str, format: StructureFormat) -> SecondaryStructureInfo {
    let mut helices = 0usize;
    let mut sheets = 0usize;
    match format {
        StructureFormat::Pdb => {
            for line in text.lines() {
                if line.starts_with("HELIX ") {
                    helices += 1;
                } else if line.starts_with("SHEET ") {
                    sheets += 1;
                }
            }
        }
        StructureFormat::Mmcif => {
            if text.contains("_struct_conf.") {
                helices = count_cif_loop_rows(text, "_struct_conf.");
            }
            if text.contains("_struct_sheet_range.") {
                sheets = count_cif_loop_rows(text, "_struct_sheet_range.");
            }
        }
    }

    if helices > 0 || sheets > 0 {
        SecondaryStructureInfo {
            status: "available".to_string(),
            helix_records: helices,
            sheet_records: sheets,
            note: "Explicit secondary structure annotations extracted from input.".to_string(),
        }
    } else {
        SecondaryStructureInfo {
            status: "not_provided".to_string(),
            helix_records: 0,
            sheet_records: 0,
            note: "Not provided in input; coordinate-based assignment is not performed in Phase 0."
                .to_string(),
        }
    }
}

fn count_cif_loop_rows(text: &str, category_prefix: &str) -> usize {
    let mut in_loop = false;
    let mut in_headers = false;
    let mut matches_cat = false;
    let mut rows = 0usize;
    for line in text.lines() {
        let t = line.trim();
        if t.is_empty() || t.starts_with('#') {
            if matches_cat && !in_headers {
                break;
            }
            continue;
        }
        if t == "loop_" {
            if matches_cat {
                break;
            }
            in_loop = true;
            in_headers = true;
            matches_cat = false;
            continue;
        }
        if in_loop && t.starts_with('_') {
            if t.starts_with(category_prefix) {
                matches_cat = true;
            }
            continue;
        }
        if in_loop && matches_cat {
            in_headers = false;
            if t.starts_with("data_") || t.starts_with('_') {
                break;
            }
            rows += 1;
        } else {
            in_loop = false;
            in_headers = false;
        }
    }
    rows
}

fn extract_missing_residues(
    pdb: &pdbtbx::PDB,
    text: &str,
    format: StructureFormat,
) -> MissingResiduesInfo {
    let mut entries = Vec::new();
    match format {
        StructureFormat::Pdb => {
            for (code, line) in pdb.remarks() {
                if *code != 465 {
                    continue;
                }
                // REMARK 465 columns after "REMARK 465": model (opt), resName, chain, seqNum
                let tokens: Vec<&str> = line.split_whitespace().collect();
                if tokens.len() == 3 && tokens[0] != "M" && tokens[0] != "RES" {
                    entries.push(MissingResidueEntry {
                        model: None,
                        residue_name: tokens[0].to_string(),
                        chain_id: tokens[1].to_string(),
                        seq_id: tokens[2].to_string(),
                    });
                } else if tokens.len() >= 4 && tokens[0] != "M" && tokens[1] != "RES" {
                    entries.push(MissingResidueEntry {
                        model: Some(tokens[0].to_string()),
                        residue_name: tokens[1].to_string(),
                        chain_id: tokens[2].to_string(),
                        seq_id: tokens[3].to_string(),
                    });
                }
            }
        }
        StructureFormat::Mmcif => {
            if text.contains("_pdbx_unobs_or_zero_occ_residues.") {
                let count = count_cif_loop_rows(text, "_pdbx_unobs_or_zero_occ_residues.");
                for i in 0..count {
                    entries.push(MissingResidueEntry {
                        model: None,
                        residue_name: "CIF_UNOBS".to_string(),
                        chain_id: "?".to_string(),
                        seq_id: (i + 1).to_string(),
                    });
                }
            }
        }
    }

    if entries.is_empty() {
        MissingResiduesInfo {
            status: "not_assessed".to_string(),
            count: 0,
            entries,
            note: "No explicit REMARK 465 or _pdbx_unobs_or_zero_occ_residues annotations found."
                .to_string(),
        }
    } else {
        MissingResiduesInfo {
            status: "available".to_string(),
            count: entries.len(),
            entries,
            note: "Explicit missing-residue annotations extracted from input.".to_string(),
        }
    }
}
