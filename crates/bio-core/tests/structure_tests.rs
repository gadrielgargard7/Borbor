use bio_core::error::ErrorCode;
use bio_core::structure::{analyze_structure, StructureFormat};

#[test]
fn pdb_inventory_altlocs_ligands_waters_remarks() {
    let pdb = "\
HEADER    SYNTHETIC TEST STRUCTURE
REMARK 465     M RES C SSSEQI
REMARK 465       GLY A     2
HELIX    1 H1  ALA A    1  ALA A    3  1                                   3
MODEL        1
ATOM      1  N   ALA A   1       1.000   2.000   3.000  1.00 20.00           N
ATOM      2  CA AALA A   1       1.500   2.500   3.500  0.50 25.00           C
ATOM      3  CA BALA A   1       1.600   2.600   3.600  0.50 26.00           C
HETATM    4  O   HOH A 101       4.000   5.000   6.000  1.00 30.00           O
HETATM    5  C1  LIG A 201       7.000   8.000   9.000  1.00 35.00           C
ENDMDL
MODEL        2
ATOM      1  N   ALA A   1       1.100   2.100   3.100  1.00 21.00           N
ENDMDL
END
";
    let rep = analyze_structure(pdb.as_bytes(), StructureFormat::Pdb).unwrap();
    assert_eq!(rep.model_count, 2);
    assert_eq!(rep.chain_count, 1);
    assert_eq!(rep.atom_count, 7);
    assert_eq!(
        rep.chains.iter().map(|c| c.atom_count).sum::<usize>(),
        rep.atom_count
    );
    assert_eq!(rep.water_residue_count, 1);
    assert_eq!(rep.alt_loc_identifiers, vec!["A", "B"]);
    assert_eq!(rep.ligands.len(), 1);
    assert_eq!(rep.ligands[0].name, "LIG");
    assert_eq!(rep.secondary_structure.status, "available");
    assert_eq!(rep.secondary_structure.helix_records, 1);
    assert_eq!(rep.missing_residues.status, "available");
    assert_eq!(rep.missing_residues.count, 1);
    assert_eq!(rep.missing_residues.entries[0].residue_name, "GLY");
    assert!(rep.occupancy_stats.is_some());
    assert!(rep.b_factor_stats.is_some());
}

#[test]
fn mmcif_inventory_and_absent_metadata() {
    let cif = "\
data_TEST
loop_
_atom_site.group_PDB
_atom_site.id
_atom_site.type_symbol
_atom_site.label_atom_id
_atom_site.label_alt_id
_atom_site.label_comp_id
_atom_site.label_asym_id
_atom_site.label_seq_id
_atom_site.Cartn_x
_atom_site.Cartn_y
_atom_site.Cartn_z
_atom_site.occupancy
_atom_site.B_iso_or_equiv
_atom_site.pdbx_PDB_model_num
ATOM   1 N  N  . ALA A 1 1.0 2.0 3.0 1.00 20.0 1
ATOM   2 CA CA . ALA A 1 1.5 2.5 3.5 1.00 22.0 1
HETATM 3 O  O  . HOH B 1 4.0 5.0 6.0 1.00 30.0 1
";
    let rep = analyze_structure(cif.as_bytes(), StructureFormat::Mmcif).unwrap();
    assert_eq!(rep.model_count, 1);
    assert_eq!(rep.chain_count, 2);
    assert_eq!(rep.atom_count, 3);
    assert_eq!(rep.water_residue_count, 1);
    assert_eq!(rep.secondary_structure.status, "not_provided");
    assert_eq!(rep.missing_residues.status, "not_assessed");
}

#[test]
fn mmcif_indented_struct_conf_detected() {
    let cif = "\
data_TEST
loop_
_struct_conf.id
_struct_conf.conf_type_id
  HELX1 HELX_P
loop_
_atom_site.group_PDB
_atom_site.id
_atom_site.type_symbol
_atom_site.label_atom_id
_atom_site.label_alt_id
_atom_site.label_comp_id
_atom_site.label_asym_id
_atom_site.label_seq_id
_atom_site.Cartn_x
_atom_site.Cartn_y
_atom_site.Cartn_z
_atom_site.occupancy
_atom_site.B_iso_or_equiv
_atom_site.pdbx_PDB_model_num
ATOM   1 N  N  . ALA A 1 1.0 2.0 3.0 1.00 20.0 1
";
    let rep = analyze_structure(cif.as_bytes(), StructureFormat::Mmcif).unwrap();
    assert_eq!(rep.secondary_structure.status, "available");
    assert_eq!(rep.secondary_structure.helix_records, 1);
}

#[test]
fn structure_empty_and_invalid_errors() {
    let err = analyze_structure(b"", StructureFormat::Pdb).unwrap_err();
    assert_eq!(err.code, ErrorCode::EmptyInput);

    let err2 = analyze_structure(b"NOT A PDB FILE", StructureFormat::Pdb).unwrap_err();
    assert_eq!(err2.code, ErrorCode::StructureParseError);
}
