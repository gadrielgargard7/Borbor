use bio_core::figure::{dpi_to_pixels_per_meter, encode_rgba_tiff, inject_png_dpi, mm_to_pixels};

fn minimal_1x1_png() -> Vec<u8> {
    // Minimal valid PNG structure for chunk manipulation testing:
    // Signature + IHDR (13B) + IDAT (2B dummy) + IEND (0B)
    let mut buf = vec![137, 80, 78, 71, 13, 10, 26, 10];
    // IHDR: 1x1, 8-bit RGBA
    let ihdr = [0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0];
    buf.extend_from_slice(&13u32.to_be_bytes());
    buf.extend_from_slice(b"IHDR");
    buf.extend_from_slice(&ihdr);
    buf.extend_from_slice(&0x1f15c489u32.to_be_bytes());

    // IDAT
    buf.extend_from_slice(&2u32.to_be_bytes());
    buf.extend_from_slice(b"IDAT");
    buf.extend_from_slice(&[0x78, 0x9c]);
    buf.extend_from_slice(&0x00000000u32.to_be_bytes());

    // IEND
    buf.extend_from_slice(&0u32.to_be_bytes());
    buf.extend_from_slice(b"IEND");
    buf.extend_from_slice(&0xae426082u32.to_be_bytes());
    buf
}

#[test]
fn journal_dimensions_and_dpi_conversions() {
    // 300 DPI = 11811 px/m; 600 DPI = 23622 px/m
    assert_eq!(dpi_to_pixels_per_meter(300).unwrap(), 11_811);
    assert_eq!(dpi_to_pixels_per_meter(600).unwrap(), 23_622);
    // Elsevier / Springer Nature column widths: 85 mm single-column, 174 mm double-column
    assert_eq!(mm_to_pixels(85.0, 300).unwrap(), 1004);
    assert_eq!(mm_to_pixels(174.0, 300).unwrap(), 2055);
    assert_eq!(mm_to_pixels(85.0, 600).unwrap(), 2008);
}

#[test]
fn png_phys_injection_and_deduplication() {
    let raw = minimal_1x1_png();
    let png_300 = inject_png_dpi(&raw, 300).unwrap();
    // Immediately after 8-byte sig + 25-byte IHDR = offset 33
    assert_eq!(&png_300[33..37], &9u32.to_be_bytes());
    assert_eq!(&png_300[37..41], b"pHYs");
    assert_eq!(
        u32::from_be_bytes(png_300[41..45].try_into().unwrap()),
        11_811
    );
    assert_eq!(
        u32::from_be_bytes(png_300[45..49].try_into().unwrap()),
        11_811
    );
    assert_eq!(png_300[49], 1); // unit = meter

    // Re-injecting 600 DPI replaces existing pHYs without growing file size
    let png_600 = inject_png_dpi(&png_300, 600).unwrap();
    assert_eq!(png_600.len(), png_300.len());
    assert_eq!(
        u32::from_be_bytes(png_600[41..45].try_into().unwrap()),
        23_622
    );
}

#[test]
fn tiff_packbits_encoding_and_dpi_tags() {
    // 4x2 white image with 1 dark pixel
    let mut rgba = vec![255u8; 4 * 2 * 4];
    rgba[0] = 18;
    rgba[1] = 18;
    rgba[2] = 24;

    let tiff = encode_rgba_tiff(&rgba, 4, 2, 300, false).unwrap();
    assert_eq!(&tiff[0..4], b"II\x2a\x00");
    let ifd_offset = u32::from_le_bytes(tiff[4..8].try_into().unwrap()) as usize;
    assert_eq!(ifd_offset, 8);
    let entry_count = u16::from_le_bytes(tiff[8..10].try_into().unwrap()) as usize;
    assert_eq!(entry_count, 13);

    // Verify tags are strictly sorted ascending and XResolution (282) == 300/1, ResolutionUnit (296) == 2 (Inch)
    let mut prev_tag = 0u16;
    let mut found_xres = false;
    let mut found_unit_inch = false;
    for i in 0..entry_count {
        let base = 10 + i * 12;
        let tag = u16::from_le_bytes(tiff[base..base + 2].try_into().unwrap());
        assert!(tag > prev_tag, "IFD tags must be strictly ascending");
        prev_tag = tag;
        if tag == 282 {
            let off = u32::from_le_bytes(tiff[base + 8..base + 12].try_into().unwrap()) as usize;
            let num = u32::from_le_bytes(tiff[off..off + 4].try_into().unwrap());
            let den = u32::from_le_bytes(tiff[off + 4..off + 8].try_into().unwrap());
            assert_eq!((num, den), (300, 1));
            found_xres = true;
        }
        if tag == 296 {
            let unit = u16::from_le_bytes(tiff[base + 8..base + 10].try_into().unwrap());
            assert_eq!(unit, 2);
            found_unit_inch = true;
        }
    }
    assert!(found_xres && found_unit_inch);
}
