use crate::error::{BioError, ErrorCode};

const PNG_SIG: [u8; 8] = [137, 80, 78, 71, 13, 10, 26, 10];
const MAX_FIGURE_PIXELS: usize = 25_000_000; // e.g. 5000 x 5000 ceiling

/// Converts dots-per-inch (DPI) into PNG `pHYs` pixels-per-meter (`1 inch = 0.0254 m`).
pub fn dpi_to_pixels_per_meter(dpi: u32) -> Result<u32, BioError> {
    if !(72..=2400).contains(&dpi) {
        return Err(BioError::new(
            ErrorCode::FigureExportError,
            format!("Unsupported figure DPI {dpi}; expected 72..=2400"),
        ));
    }
    Ok(((dpi as f64) / 0.0254).round() as u32)
}

/// Converts physical millimeters at a target DPI into exact pixel dimensions.
pub fn mm_to_pixels(mm: f64, dpi: u32) -> Result<u32, BioError> {
    let _ = dpi_to_pixels_per_meter(dpi)?;
    if !mm.is_finite() || mm <= 0.0 || mm > 1000.0 {
        return Err(BioError::new(
            ErrorCode::FigureExportError,
            "Physical figure dimension must be between 0 and 1000 mm",
        ));
    }
    Ok((((mm / 25.4) * (dpi as f64)).round() as u32).max(1))
}

/// Injects or replaces the PNG `pHYs` physical pixel density chunk immediately after `IHDR`.
pub fn inject_png_dpi(png_bytes: &[u8], dpi: u32) -> Result<Vec<u8>, BioError> {
    let ppu = dpi_to_pixels_per_meter(dpi)?;
    if png_bytes.len() < 33 || png_bytes[..8] != PNG_SIG {
        return Err(BioError::new(
            ErrorCode::FigureExportError,
            "Invalid PNG signature",
        ));
    }

    let first_len =
        u32::from_be_bytes([png_bytes[8], png_bytes[9], png_bytes[10], png_bytes[11]]) as usize;
    if &png_bytes[12..16] != b"IHDR" || png_bytes.len() < 8 + 12 + first_len {
        return Err(BioError::new(
            ErrorCode::FigureExportError,
            "Malformed PNG: missing valid IHDR chunk",
        ));
    }

    let ihdr_end = 8 + 12 + first_len;
    let mut out = Vec::with_capacity(png_bytes.len() + 21);
    out.extend_from_slice(&png_bytes[..ihdr_end]);

    // Write 9-byte pHYs chunk: X pixels/unit (4B), Y pixels/unit (4B), unit=1 meter (1B)
    let mut phys_data = [0u8; 9];
    phys_data[0..4].copy_from_slice(&ppu.to_be_bytes());
    phys_data[4..8].copy_from_slice(&ppu.to_be_bytes());
    phys_data[8] = 1;
    write_png_chunk(&mut out, *b"pHYs", &phys_data);

    // Copy remaining chunks, skipping any pre-existing pHYs chunk to avoid duplicates
    let mut pos = ihdr_end;
    while pos < png_bytes.len() {
        if pos + 12 > png_bytes.len() {
            return Err(BioError::new(
                ErrorCode::FigureExportError,
                "Truncated PNG chunk header",
            ));
        }
        let len = u32::from_be_bytes([
            png_bytes[pos],
            png_bytes[pos + 1],
            png_bytes[pos + 2],
            png_bytes[pos + 3],
        ]) as usize;
        let chunk_end = pos
            .checked_add(12)
            .and_then(|v| v.checked_add(len))
            .ok_or_else(|| BioError::new(ErrorCode::FigureExportError, "PNG chunk overflow"))?;
        if chunk_end > png_bytes.len() {
            return Err(BioError::new(
                ErrorCode::FigureExportError,
                "Truncated PNG chunk payload",
            ));
        }
        let chunk_type = &png_bytes[pos + 4..pos + 8];
        if chunk_type != b"pHYs" {
            out.extend_from_slice(&png_bytes[pos..chunk_end]);
        }
        pos = chunk_end;
    }

    Ok(out)
}

fn write_png_chunk(out: &mut Vec<u8>, chunk_type: [u8; 4], data: &[u8]) {
    out.extend_from_slice(&(data.len() as u32).to_be_bytes());
    out.extend_from_slice(&chunk_type);
    out.extend_from_slice(data);
    let mut crc = 0xffff_ffffu32;
    for &b in chunk_type.iter().chain(data.iter()) {
        crc = update_crc32_byte(crc, b);
    }
    out.extend_from_slice(&(!crc).to_be_bytes());
}

fn update_crc32_byte(mut crc: u32, byte: u8) -> u32 {
    crc ^= byte as u32;
    for _ in 0..8 {
        if crc & 1 != 0 {
            crc = (crc >> 1) ^ 0xedb8_8320;
        } else {
            crc >>= 1;
        }
    }
    crc
}

/// Encodes raw 8-bit RGBA pixels into a Baseline TIFF 6.0 file with PackBits row compression
/// and physical DPI tags (`XResolution`, `YResolution`, `ResolutionUnit = Inch`).
/// When `keep_alpha` is false, composites/drops alpha to 3-channel RGB (`SamplesPerPixel = 3`),
/// which has the broadest compatibility across journal submission portals.
pub fn encode_rgba_tiff(
    rgba: &[u8],
    width: u32,
    height: u32,
    dpi: u32,
    keep_alpha: bool,
) -> Result<Vec<u8>, BioError> {
    let _ = dpi_to_pixels_per_meter(dpi)?;
    if width == 0 || height == 0 {
        return Err(BioError::new(
            ErrorCode::FigureExportError,
            "TIFF width and height must be non-zero",
        ));
    }
    let pixels = (width as usize)
        .checked_mul(height as usize)
        .ok_or_else(|| BioError::new(ErrorCode::FigureExportError, "TIFF dimensions overflow"))?;
    if pixels > MAX_FIGURE_PIXELS {
        return Err(BioError::new(
            ErrorCode::FigureExportError,
            format!("Figure exceeds {MAX_FIGURE_PIXELS} pixel safety limit"),
        ));
    }
    let expected_len = pixels.checked_mul(4).ok_or_else(|| {
        BioError::new(ErrorCode::FigureExportError, "RGBA buffer length overflow")
    })?;
    if rgba.len() != expected_len {
        return Err(BioError::new(
            ErrorCode::FigureExportError,
            format!(
                "RGBA buffer length mismatch: expected {expected_len}, got {}",
                rgba.len()
            ),
        ));
    }

    let samples_per_pixel: u16 = if keep_alpha { 4 } else { 3 };
    let row_bytes = (width as usize) * (samples_per_pixel as usize);
    let num_strips = height as usize;

    let mut strip_data = Vec::new();
    let mut strip_offsets = Vec::with_capacity(num_strips);
    let mut strip_byte_counts = Vec::with_capacity(num_strips);
    let mut row_buf = Vec::with_capacity(row_bytes);

    for y in 0..(height as usize) {
        row_buf.clear();
        let row_start = y * (width as usize) * 4;
        for x in 0..(width as usize) {
            let px = &rgba[row_start + x * 4..row_start + x * 4 + 4];
            row_buf.push(px[0]);
            row_buf.push(px[1]);
            row_buf.push(px[2]);
            if keep_alpha {
                row_buf.push(px[3]);
            }
        }
        let offset_rel = strip_data.len() as u32;
        packbits_encode_row(&row_buf, &mut strip_data);
        let byte_count = (strip_data.len() as u32) - offset_rel;
        strip_offsets.push(offset_rel);
        strip_byte_counts.push(byte_count);
    }

    // Layout (Little-Endian TIFF):
    // [0..8]     Header ("II", 42, IFD offset = 8)
    // [8..N]     IFD (u16 entry_count + 12*entry_count + u32 next_ifd=0)
    // [N..]      Auxiliary tag arrays (BitsPerSample, XRes, YRes, Software, StripOffsets, StripByteCounts)
    // [data_pos] Compressed strip data
    let software = b"Borbor 0.1.0\0";
    let entry_count: u16 = if keep_alpha { 14 } else { 13 };
    let ifd_offset: u32 = 8;
    let ifd_size = 2 + (entry_count as u32) * 12 + 4;

    let mut aux = Vec::new();
    let aux_base = ifd_offset + ifd_size;

    let bps_offset = aux_base + (aux.len() as u32);
    for _ in 0..samples_per_pixel {
        aux.extend_from_slice(&8u16.to_le_bytes());
    }
    align_even(&mut aux);

    let xres_offset = aux_base + (aux.len() as u32);
    aux.extend_from_slice(&dpi.to_le_bytes());
    aux.extend_from_slice(&1u32.to_le_bytes());

    let yres_offset = aux_base + (aux.len() as u32);
    aux.extend_from_slice(&dpi.to_le_bytes());
    aux.extend_from_slice(&1u32.to_le_bytes());

    let sw_offset = aux_base + (aux.len() as u32);
    aux.extend_from_slice(software);
    align_even(&mut aux);

    // Reserve space for StripOffsets & StripByteCounts when num_strips > 1
    let strip_offsets_pos = aux_base + (aux.len() as u32);
    if num_strips > 1 {
        aux.resize(aux.len() + num_strips * 4, 0);
    }
    let strip_counts_pos = aux_base + (aux.len() as u32);
    if num_strips > 1 {
        aux.resize(aux.len() + num_strips * 4, 0);
    }

    let data_base = aux_base + (aux.len() as u32);
    if num_strips > 1 {
        let so_slice_start = (strip_offsets_pos - aux_base) as usize;
        for (i, &rel) in strip_offsets.iter().enumerate() {
            let abs = data_base + rel;
            aux[so_slice_start + i * 4..so_slice_start + i * 4 + 4]
                .copy_from_slice(&abs.to_le_bytes());
        }
        let sc_slice_start = (strip_counts_pos - aux_base) as usize;
        for (i, &cnt) in strip_byte_counts.iter().enumerate() {
            aux[sc_slice_start + i * 4..sc_slice_start + i * 4 + 4]
                .copy_from_slice(&cnt.to_le_bytes());
        }
    }

    let mut out = Vec::with_capacity((data_base as usize) + strip_data.len());
    // TIFF Header
    out.extend_from_slice(b"II");
    out.extend_from_slice(&42u16.to_le_bytes());
    out.extend_from_slice(&ifd_offset.to_le_bytes());

    // IFD Entries (must be sorted in ascending tag order per TIFF 6.0 spec!)
    out.extend_from_slice(&entry_count.to_le_bytes());
    write_ifd_u32(&mut out, 256, 1, width); // ImageWidth
    write_ifd_u32(&mut out, 257, 1, height); // ImageLength
    write_ifd_raw(&mut out, 258, 3, samples_per_pixel as u32, bps_offset); // BitsPerSample (SHORT)
    write_ifd_u16(&mut out, 259, 32773); // Compression = PackBits
    write_ifd_u16(&mut out, 262, 2); // PhotometricInterpretation = RGB
    if num_strips == 1 {
        write_ifd_u32(&mut out, 273, 1, data_base + strip_offsets[0]); // StripOffsets
    } else {
        write_ifd_raw(&mut out, 273, 4, num_strips as u32, strip_offsets_pos);
    }
    write_ifd_u16(&mut out, 277, samples_per_pixel); // SamplesPerPixel
    write_ifd_u32(&mut out, 278, 1, 1); // RowsPerStrip = 1
    if num_strips == 1 {
        write_ifd_u32(&mut out, 279, 1, strip_byte_counts[0]); // StripByteCounts
    } else {
        write_ifd_raw(&mut out, 279, 4, num_strips as u32, strip_counts_pos);
    }
    write_ifd_raw(&mut out, 282, 5, 1, xres_offset); // XResolution (RATIONAL)
    write_ifd_raw(&mut out, 283, 5, 1, yres_offset); // YResolution (RATIONAL)
    write_ifd_u16(&mut out, 296, 2); // ResolutionUnit = Inch
    write_ifd_raw(&mut out, 305, 2, software.len() as u32, sw_offset); // Software (ASCII)
    if keep_alpha {
        write_ifd_u16(&mut out, 338, 2); // ExtraSamples = Unassociated alpha
    }
    out.extend_from_slice(&0u32.to_le_bytes()); // Next IFD = 0

    out.extend_from_slice(&aux);
    out.extend_from_slice(&strip_data);

    Ok(out)
}

fn align_even(buf: &mut Vec<u8>) {
    if !buf.len().is_multiple_of(2) {
        buf.push(0);
    }
}

fn write_ifd_raw(out: &mut Vec<u8>, tag: u16, field_type: u16, count: u32, value_or_offset: u32) {
    out.extend_from_slice(&tag.to_le_bytes());
    out.extend_from_slice(&field_type.to_le_bytes());
    out.extend_from_slice(&count.to_le_bytes());
    out.extend_from_slice(&value_or_offset.to_le_bytes());
}

fn write_ifd_u16(out: &mut Vec<u8>, tag: u16, value: u16) {
    out.extend_from_slice(&tag.to_le_bytes());
    out.extend_from_slice(&3u16.to_le_bytes()); // SHORT
    out.extend_from_slice(&1u32.to_le_bytes());
    out.extend_from_slice(&value.to_le_bytes());
    out.extend_from_slice(&0u16.to_le_bytes());
}

fn write_ifd_u32(out: &mut Vec<u8>, tag: u16, count: u32, value: u32) {
    write_ifd_raw(out, tag, 4, count, value); // LONG
}

/// PackBits (TIFF Compression = 32773) encoder for a single scanline.
fn packbits_encode_row(row: &[u8], out: &mut Vec<u8>) {
    let mut i = 0;
    let n = row.len();
    while i < n {
        // Check for a run of >= 3 identical bytes (or >= 2 at end)
        let mut run = 1;
        while i + run < n && run < 128 && row[i + run] == row[i] {
            run += 1;
        }
        if run >= 3 {
            // Header n = 257 - run (i.e. -(run - 1) as i8)
            let header = (1i16 - (run as i16)) as i8;
            out.push(header as u8);
            out.push(row[i]);
            i += run;
        } else {
            // Literal run up to 128 bytes, stopping before a 3-byte repeat
            let lit_start = i;
            let mut lit_len = 0;
            while i < n && lit_len < 128 {
                if i + 2 < n && row[i] == row[i + 1] && row[i] == row[i + 2] {
                    break;
                }
                i += 1;
                lit_len += 1;
            }
            out.push((lit_len - 1) as u8);
            out.extend_from_slice(&row[lit_start..lit_start + lit_len]);
        }
    }
}
