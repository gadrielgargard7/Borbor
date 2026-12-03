use crate::error::{BioError, ErrorCode};
use serde::{Deserialize, Serialize};

pub const MAX_DP_CELLS: usize = 4_000_000;
const NEG_INF: i32 = i32::MIN / 4;

const FROM_STOP: u8 = 0;
const FROM_M: u8 = 1;
const FROM_X: u8 = 2;
const FROM_Y: u8 = 3;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AlignMode {
    Global,
    Local,
    SemiGlobal,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AlignAlphabet {
    Nucleotide,
    Protein,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AlignConfig {
    pub mode: AlignMode,
    pub alphabet: AlignAlphabet,
    #[serde(default = "default_match_score")]
    pub match_score: i32,
    #[serde(default = "default_mismatch_score")]
    pub mismatch_score: i32,
    #[serde(default = "default_gap_open")]
    pub gap_open: i32,
    #[serde(default = "default_gap_extend")]
    pub gap_extend: i32,
}

fn default_match_score() -> i32 {
    2
}

fn default_mismatch_score() -> i32 {
    -1
}

fn default_gap_open() -> i32 {
    10
}

fn default_gap_extend() -> i32 {
    1
}

impl AlignConfig {
    pub fn nucleotide(mode: AlignMode) -> Self {
        Self {
            mode,
            alphabet: AlignAlphabet::Nucleotide,
            match_score: 2,
            mismatch_score: -1,
            gap_open: 5,
            gap_extend: 2,
        }
    }

    pub fn protein(mode: AlignMode) -> Self {
        Self {
            mode,
            alphabet: AlignAlphabet::Protein,
            match_score: 2,
            mismatch_score: -1,
            gap_open: 10,
            gap_extend: 1,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AlignReport {
    pub mode: AlignMode,
    pub alphabet: AlignAlphabet,
    pub scoring_matrix: String,
    pub gap_open: i32,
    pub gap_extend: i32,
    pub score: i32,
    pub query_length: usize,
    pub target_length: usize,
    pub aligned_length: usize,
    pub query_start: usize,
    pub query_end: usize,
    pub target_start: usize,
    pub target_end: usize,
    pub identities: usize,
    pub positives: usize,
    pub mismatches: usize,
    pub gaps: usize,
    pub gap_opens: usize,
    pub identity_pct: f64,
    pub similarity_pct: f64,
    pub gap_pct: f64,
    pub aligned_query: String,
    pub midline: String,
    pub aligned_target: String,
    pub methodology: String,
}

// Standard NCBI BLOSUM62 order:
// A  R  N  D  C  Q  E  G  H  I  L  K  M  F  P  S  T  W  Y  V  B  Z  X  *
#[rustfmt::skip]
pub const BLOSUM62: [[i32; 24]; 24] = [
    // A   R   N   D   C   Q   E   G   H   I   L   K   M   F   P   S   T   W   Y   V   B   Z   X   *
    [  4, -1, -2, -2,  0, -1, -1,  0, -2, -1, -1, -1, -1, -2, -1,  1,  0, -3, -2,  0, -2, -1,  0, -4 ], // A
    [ -1,  5,  0, -2, -3,  1,  0, -2,  0, -3, -2,  2, -1, -3, -2, -1, -1, -3, -2, -3, -1,  0, -1, -4 ], // R
    [ -2,  0,  6,  1, -3,  0,  0,  0,  1, -3, -3,  0, -2, -3, -2,  1,  0, -4, -2, -3,  3,  0, -1, -4 ], // N
    [ -2, -2,  1,  6, -3,  0,  2, -1, -1, -3, -4, -1, -3, -3, -1,  0, -1, -4, -3, -3,  4,  1, -1, -4 ], // D
    [  0, -3, -3, -3,  9, -3, -4, -3, -3, -1, -1, -3, -1, -2, -3, -1, -1, -2, -2, -1, -3, -3, -2, -4 ], // C
    [ -1,  1,  0,  0, -3,  5,  2, -2,  0, -3, -2,  1,  0, -3, -1,  0, -1, -2, -1, -2,  0,  3, -1, -4 ], // Q
    [ -1,  0,  0,  2, -4,  2,  5, -2,  0, -3, -3,  1, -2, -3, -1,  0, -1, -3, -2, -2,  1,  4, -1, -4 ], // E
    [  0, -2,  0, -1, -3, -2, -2,  6, -2, -4, -4, -2, -3, -3, -2,  0, -2, -2, -3, -3, -1, -2, -1, -4 ], // G
    [ -2,  0,  1, -1, -3,  0,  0, -2,  8, -3, -3, -1, -2, -1, -2, -1, -2, -2,  2, -3,  0,  0, -1, -4 ], // H
    [ -1, -3, -3, -3, -1, -3, -3, -4, -3,  4,  2, -3,  1,  0, -3, -2, -1, -3, -1,  3, -3, -3, -1, -4 ], // I
    [ -1, -2, -3, -4, -1, -2, -3, -4, -3,  2,  4, -2,  2,  0, -3, -2, -1, -2, -1,  1, -4, -3, -1, -4 ], // L
    [ -1,  2,  0, -1, -3,  1,  1, -2, -1, -3, -2,  5, -1, -3, -1,  0, -1, -3, -2, -2,  0,  1, -1, -4 ], // K
    [ -1, -1, -2, -3, -1,  0, -2, -3, -2,  1,  2, -1,  5,  0, -2, -1, -1, -1, -1,  1, -3, -1, -1, -4 ], // M
    [ -2, -3, -3, -3, -2, -3, -3, -3, -1,  0,  0, -3,  0,  6, -4, -2, -2,  1,  3, -1, -3, -3, -1, -4 ], // F
    [ -1, -2, -2, -1, -3, -1, -1, -2, -2, -3, -3, -1, -2, -4,  7, -1, -1, -4, -3, -2, -2, -1, -2, -4 ], // P
    [  1, -1,  1,  0, -1,  0,  0,  0, -1, -2, -2,  0, -1, -2, -1,  4,  1, -3, -2, -2,  0,  0,  0, -4 ], // S
    [  0, -1,  0, -1, -1, -1, -1, -2, -2, -1, -1, -1, -1, -2, -1,  1,  5, -2, -2,  0, -1, -1,  0, -4 ], // T
    [ -3, -3, -4, -4, -2, -2, -3, -2, -2, -3, -2, -3, -1,  1, -4, -3, -2, 11,  2, -3, -4, -3, -2, -4 ], // W
    [ -2, -2, -2, -3, -2, -1, -2, -3,  2, -1, -1, -2, -1,  3, -3, -2, -2,  2,  7, -1, -3, -2, -1, -4 ], // Y
    [  0, -3, -3, -3, -1, -2, -2, -3, -3,  3,  1, -2,  1, -1, -2, -2,  0, -3, -1,  4, -3, -2, -1, -4 ], // V
    [ -2, -1,  3,  4, -3,  0,  1, -1,  0, -3, -4,  0, -3, -3, -2,  0, -1, -4, -3, -3,  4,  1, -1, -4 ], // B
    [ -1,  0,  0,  1, -3,  3,  4, -2,  0, -3, -3,  1, -1, -3, -1,  0, -1, -3, -2, -2,  1,  4, -1, -4 ], // Z
    [  0, -1, -1, -1, -2, -1, -1, -1, -1, -1, -1, -1, -1, -1, -2,  0,  0, -2, -1, -1, -1, -1, -1, -4 ], // X
    [ -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4, -4,  1 ], // *
];

pub fn clean_sequence(
    raw: &str,
    alphabet: AlignAlphabet,
    label: &str,
) -> Result<Vec<u8>, BioError> {
    let mut seq = Vec::new();
    let mut saw_header = false;

    for raw_line in raw.lines() {
        let trimmed = raw_line.trim();
        if trimmed.is_empty() {
            continue;
        }
        if trimmed.starts_with('>') {
            if saw_header || !seq.is_empty() {
                return Err(BioError::new(
                    ErrorCode::AlignmentError,
                    format!(
                        "{} input contains multiple FASTA headers; provide a single sequence per box",
                        label
                    ),
                ));
            }
            saw_header = true;
            continue;
        }
        for ch in trimmed.chars() {
            if ch.is_whitespace() || ch.is_ascii_digit() {
                continue;
            }
            if !ch.is_ascii() {
                return Err(BioError::new(
                    ErrorCode::AlignmentError,
                    format!("{} sequence contains non-ASCII character '{}'", label, ch),
                ));
            }
            let upper = (ch as u8).to_ascii_uppercase();
            if !is_valid_symbol(upper, alphabet) {
                return Err(BioError::new(
                    ErrorCode::AlignmentError,
                    format!(
                        "{} sequence contains invalid {:?} symbol '{}'",
                        label, alphabet, ch
                    ),
                ));
            }
            let normalized = match (alphabet, upper) {
                (AlignAlphabet::Nucleotide, b'U') => b'T',
                (AlignAlphabet::Protein, b'U') => b'C',
                (AlignAlphabet::Protein, b'O') => b'K',
                _ => upper,
            };
            seq.push(normalized);
        }
    }

    if seq.is_empty() {
        return Err(BioError::new(
            ErrorCode::EmptyInput,
            format!("{} sequence is empty", label),
        ));
    }

    Ok(seq)
}

fn is_valid_symbol(b: u8, alphabet: AlignAlphabet) -> bool {
    match alphabet {
        AlignAlphabet::Nucleotide => matches!(
            b,
            b'A' | b'C'
                | b'G'
                | b'T'
                | b'U'
                | b'N'
                | b'R'
                | b'Y'
                | b'S'
                | b'W'
                | b'K'
                | b'M'
                | b'B'
                | b'D'
                | b'H'
                | b'V'
        ),
        AlignAlphabet::Protein => blosum62_index(b).is_some() || matches!(b, b'U' | b'O'),
    }
}

fn blosum62_index(b: u8) -> Option<usize> {
    match b {
        b'A' => Some(0),
        b'R' => Some(1),
        b'N' => Some(2),
        b'D' => Some(3),
        b'C' => Some(4),
        b'Q' => Some(5),
        b'E' => Some(6),
        b'G' => Some(7),
        b'H' => Some(8),
        b'I' => Some(9),
        b'L' => Some(10),
        b'K' => Some(11),
        b'M' => Some(12),
        b'F' => Some(13),
        b'P' => Some(14),
        b'S' => Some(15),
        b'T' => Some(16),
        b'W' => Some(17),
        b'Y' => Some(18),
        b'V' => Some(19),
        b'B' => Some(20),
        b'Z' => Some(21),
        b'X' => Some(22),
        b'*' => Some(23),
        _ => None,
    }
}

fn score_pair(a: u8, b: u8, config: &AlignConfig) -> i32 {
    match config.alphabet {
        AlignAlphabet::Nucleotide => {
            if a == b && a != b'N' {
                config.match_score
            } else if a == b'N' || b == b'N' {
                0
            } else {
                config.mismatch_score
            }
        }
        AlignAlphabet::Protein => {
            let ia = blosum62_index(a).unwrap_or(22);
            let ib = blosum62_index(b).unwrap_or(22);
            BLOSUM62[ia][ib]
        }
    }
}

pub fn align_sequences(
    query_raw: &str,
    target_raw: &str,
    config: &AlignConfig,
) -> Result<AlignReport, BioError> {
    if config.gap_open < 0 || config.gap_extend < 0 {
        return Err(BioError::new(
            ErrorCode::AlignmentError,
            "Gap open and gap extend penalties must be non-negative magnitudes",
        ));
    }
    if config.gap_open == 0 && config.gap_extend == 0 {
        return Err(BioError::new(
            ErrorCode::AlignmentError,
            "Gap penalty cannot be zero for both gap_open and gap_extend",
        ));
    }

    let query = clean_sequence(query_raw, config.alphabet, "Query")?;
    let target = clean_sequence(target_raw, config.alphabet, "Target")?;

    let m = query.len();
    let n = target.len();
    let cells = m.checked_mul(n).ok_or_else(|| {
        BioError::new(
            ErrorCode::AlignmentError,
            "Sequence lengths overflow DP matrix capacity",
        )
    })?;

    if cells > MAX_DP_CELLS {
        return Err(BioError::new(
            ErrorCode::AlignmentError,
            format!(
                "DP matrix size ({} x {} = {} cells) exceeds the {} cell safety limit",
                m, n, cells, MAX_DP_CELLS
            ),
        ));
    }

    let rows = m + 1;
    let cols = n + 1;
    let total_states = rows * cols;
    let idx = |i: usize, j: usize| -> usize { i * cols + j };

    let mut trace_m = vec![FROM_STOP; total_states];
    let mut trace_x = vec![FROM_STOP; total_states];
    let mut trace_y = vec![FROM_STOP; total_states];

    let mut prev_m = vec![NEG_INF; cols];
    let mut prev_x = vec![NEG_INF; cols];
    let mut prev_y = vec![NEG_INF; cols];
    let mut curr_m = vec![NEG_INF; cols];
    let mut curr_x = vec![NEG_INF; cols];
    let mut curr_y = vec![NEG_INF; cols];

    let open = config.gap_open;
    let ext = config.gap_extend;

    // Row 0 initialization
    prev_m[0] = 0;
    for j in 1..cols {
        match config.mode {
            AlignMode::Global => {
                prev_y[j] = -(open + (j as i32) * ext);
                trace_y[idx(0, j)] = FROM_Y;
            }
            AlignMode::SemiGlobal => {
                prev_y[j] = 0;
                trace_y[idx(0, j)] = FROM_Y;
            }
            AlignMode::Local => {
                prev_m[j] = 0;
            }
        }
    }

    let mut best_local_score = 0;
    let mut best_local_pos = (0usize, 0usize);

    let mut best_semi_score = NEG_INF;
    let mut best_semi_state = (m, n, FROM_M);

    // Check row 0 for SemiGlobal right-edge candidate (in case m == 0, impossible here, or col n)
    if config.mode == AlignMode::SemiGlobal {
        let cand = prev_m[n].max(prev_x[n]).max(prev_y[n]);
        if cand > best_semi_score {
            let st = if prev_m[n] == cand {
                FROM_M
            } else if prev_x[n] == cand {
                FROM_X
            } else {
                FROM_Y
            };
            best_semi_score = cand;
            best_semi_state = (0, n, st);
        }
    }

    for i in 1..rows {
        curr_m.fill(NEG_INF);
        curr_x.fill(NEG_INF);
        curr_y.fill(NEG_INF);

        match config.mode {
            AlignMode::Global => {
                curr_x[0] = -(open + (i as i32) * ext);
                trace_x[idx(i, 0)] = FROM_X;
            }
            AlignMode::SemiGlobal => {
                curr_x[0] = 0;
                trace_x[idx(i, 0)] = FROM_X;
            }
            AlignMode::Local => {
                curr_m[0] = 0;
            }
        }

        let qi = query[i - 1];
        for j in 1..cols {
            let tj = target[j - 1];
            let sub = score_pair(qi, tj, config);

            // X[i][j]: gap in target (consume query[i-1])
            let x_from_m = prev_m[j].saturating_sub(open + ext);
            let x_from_x = prev_x[j].saturating_sub(ext);
            let x_from_y = prev_y[j].saturating_sub(open + ext);
            let (best_x, tx) = pick_max3(x_from_m, x_from_x, x_from_y);
            curr_x[j] = best_x;
            trace_x[idx(i, j)] = tx;

            // Y[i][j]: gap in query (consume target[j-1])
            let y_from_m = curr_m[j - 1].saturating_sub(open + ext);
            let y_from_x = curr_x[j - 1].saturating_sub(open + ext);
            let y_from_y = curr_y[j - 1].saturating_sub(ext);
            let (best_y, ty) = pick_max3(y_from_m, y_from_x, y_from_y);
            curr_y[j] = best_y;
            trace_y[idx(i, j)] = ty;

            // M[i][j]: align query[i-1] with target[j-1]
            let diag_m = prev_m[j - 1];
            let diag_x = prev_x[j - 1];
            let diag_y = prev_y[j - 1];
            let (best_prev, tm) = pick_max3(diag_m, diag_x, diag_y);
            let mut m_val = if best_prev <= NEG_INF / 2 {
                NEG_INF
            } else {
                best_prev + sub
            };
            let mut tm_final = tm;

            if config.mode == AlignMode::Local && m_val <= 0 {
                m_val = 0;
                tm_final = FROM_STOP;
            }

            curr_m[j] = m_val;
            trace_m[idx(i, j)] = tm_final;

            if config.mode == AlignMode::Local && m_val > best_local_score {
                best_local_score = m_val;
                best_local_pos = (i, j);
            }
        }

        if config.mode == AlignMode::SemiGlobal {
            let cand = curr_m[n].max(curr_x[n]).max(curr_y[n]);
            if cand > best_semi_score {
                let st = if curr_m[n] == cand {
                    FROM_M
                } else if curr_x[n] == cand {
                    FROM_X
                } else {
                    FROM_Y
                };
                best_semi_score = cand;
                best_semi_state = (i, n, st);
            }
            if i == m {
                for j in 0..cols {
                    let cand_row = curr_m[j].max(curr_x[j]).max(curr_y[j]);
                    if cand_row > best_semi_score {
                        let st = if curr_m[j] == cand_row {
                            FROM_M
                        } else if curr_x[j] == cand_row {
                            FROM_X
                        } else {
                            FROM_Y
                        };
                        best_semi_score = cand_row;
                        best_semi_state = (m, j, st);
                    }
                }
            }
        }

        std::mem::swap(&mut prev_m, &mut curr_m);
        std::mem::swap(&mut prev_x, &mut curr_x);
        std::mem::swap(&mut prev_y, &mut curr_y);
    }

    // Traceback
    let mut rev_q = Vec::new();
    let mut rev_t = Vec::new();
    let mut rev_mid = Vec::new();

    let (mut i, mut j, mut state, final_score) = match config.mode {
        AlignMode::Global => {
            let best = prev_m[n].max(prev_x[n]).max(prev_y[n]);
            let st = if prev_m[n] == best {
                FROM_M
            } else if prev_x[n] == best {
                FROM_X
            } else {
                FROM_Y
            };
            (m, n, st, best)
        }
        AlignMode::Local => (best_local_pos.0, best_local_pos.1, FROM_M, best_local_score),
        AlignMode::SemiGlobal => (
            best_semi_state.0,
            best_semi_state.1,
            best_semi_state.2,
            best_semi_score,
        ),
    };

    // For SemiGlobal, emit free trailing end overhang from (m, n) back to (i, j)
    if config.mode == AlignMode::SemiGlobal {
        let mut ti = m;
        while ti > i {
            ti -= 1;
            rev_q.push(query[ti]);
            rev_t.push(b'-');
            rev_mid.push(b' ');
        }
        let mut tj = n;
        while tj > j {
            tj -= 1;
            rev_q.push(b'-');
            rev_t.push(target[tj]);
            rev_mid.push(b' ');
        }
    }

    while i > 0 || j > 0 {
        if config.mode == AlignMode::Local && state == FROM_STOP {
            break;
        }
        match state {
            FROM_M => {
                if i == 0 || j == 0 {
                    break;
                }
                let prev_state = trace_m[idx(i, j)];
                if config.mode == AlignMode::Local && prev_state == FROM_STOP {
                    // Check if M[i][j] itself became 0 (stop before consuming)
                    // Only trace if we actually moved from a positive/start step.
                    // In our Local DP, FROM_STOP on M[i][j] happens iff m_val == 0,
                    // whereas start of alignment has prev cell == 0 (M[i-1][j-1]==0 with prev_state==FROM_M/STOP).
                    // Wait: if best_local_score == 0 we already stop at (0,0).
                    // If m_val > 0, trace_m[i][j] is FROM_M / FROM_X / FROM_Y (never FROM_STOP).
                    break;
                }
                let qa = query[i - 1];
                let tb = target[j - 1];
                rev_q.push(qa);
                rev_t.push(tb);
                rev_mid.push(midline_char(qa, tb, config));
                i -= 1;
                j -= 1;
                state = prev_state;
                if config.mode == AlignMode::Local
                    && trace_m[idx(i, j)] == FROM_STOP
                    && i > 0
                    && j > 0
                {
                    // Reached zero anchor inside matrix
                    if state == FROM_M {
                        break;
                    }
                }
                if config.mode == AlignMode::Local && (i == 0 || j == 0) {
                    break;
                }
            }
            FROM_X => {
                if i == 0 {
                    break;
                }
                let prev_state = trace_x[idx(i, j)];
                rev_q.push(query[i - 1]);
                rev_t.push(b'-');
                rev_mid.push(b' ');
                i -= 1;
                state = prev_state;
            }
            FROM_Y => {
                if j == 0 {
                    break;
                }
                let prev_state = trace_y[idx(i, j)];
                rev_q.push(b'-');
                rev_t.push(target[j - 1]);
                rev_mid.push(b' ');
                j -= 1;
                state = prev_state;
            }
            _ => break,
        }
    }

    // Wait: check if Local loop broke early while trace_m[i, j] == FROM_STOP only meant M[i][j] == 0:
    // Actually if state transitions to FROM_M on (i', j') where M[i'][j'] == 0,
    // wait: if M[i'][j'] == 0, trace_m[idx(i', j')] IS FROM_STOP!
    // And in `FROM_M` branch above we checked `if trace_m[idx(i, j)] == FROM_STOP { break; }` BEFORE consuming (i,j)!
    // That handles stopping cleanly right at the zero anchor without consuming any zero cell!

    rev_q.reverse();
    rev_t.reverse();
    rev_mid.reverse();

    let (query_start, query_end, target_start, target_end) = match config.mode {
        AlignMode::Local => {
            if rev_q.is_empty() {
                (0, 0, 0, 0)
            } else {
                (i + 1, best_local_pos.0, j + 1, best_local_pos.1)
            }
        }
        AlignMode::Global | AlignMode::SemiGlobal => (1, m, 1, n),
    };

    let mut identities = 0usize;
    let mut positives = 0usize;
    let mut mismatches = 0usize;
    let mut gaps = 0usize;
    let mut gap_opens = 0usize;
    let mut in_q_gap = false;
    let mut in_t_gap = false;

    for (&qa, &tb) in rev_q.iter().zip(rev_t.iter()) {
        if qa == b'-' {
            gaps += 1;
            if !in_q_gap {
                gap_opens += 1;
                in_q_gap = true;
            }
            in_t_gap = false;
        } else if tb == b'-' {
            gaps += 1;
            if !in_t_gap {
                gap_opens += 1;
                in_t_gap = true;
            }
            in_q_gap = false;
        } else {
            in_q_gap = false;
            in_t_gap = false;
            if qa == tb {
                identities += 1;
                positives += 1;
            } else {
                mismatches += 1;
                if score_pair(qa, tb, config) > 0 {
                    positives += 1;
                }
            }
        }
    }

    let aligned_length = rev_q.len();
    let denom = if aligned_length > 0 {
        aligned_length as f64
    } else {
        1.0
    };

    let identity_pct = if aligned_length > 0 {
        (identities as f64 * 100.0) / denom
    } else {
        0.0
    };
    let similarity_pct = if aligned_length > 0 {
        (positives as f64 * 100.0) / denom
    } else {
        0.0
    };
    let gap_pct = if aligned_length > 0 {
        (gaps as f64 * 100.0) / denom
    } else {
        0.0
    };

    let scoring_matrix = match config.alphabet {
        AlignAlphabet::Protein => "BLOSUM62".to_string(),
        AlignAlphabet::Nucleotide => format!(
            "Match {:+} / Mismatch {:+} (N: 0)",
            config.match_score, config.mismatch_score
        ),
    };

    let mode_label = match config.mode {
        AlignMode::Global => "Global (Needleman-Wunsch with Gotoh affine gaps)",
        AlignMode::Local => "Local (Smith-Waterman with Gotoh affine gaps)",
        AlignMode::SemiGlobal => "Semi-global (free end gaps, Gotoh affine gaps)",
    };

    let methodology = format!(
        "{}; scoring: {}; affine gap cost for k gap positions: -(gap_open + k * gap_extend) = -({} + k * {}); matrix safety ceiling: {} cells.",
        mode_label, scoring_matrix, config.gap_open, config.gap_extend, MAX_DP_CELLS
    );

    Ok(AlignReport {
        mode: config.mode,
        alphabet: config.alphabet,
        scoring_matrix,
        gap_open: config.gap_open,
        gap_extend: config.gap_extend,
        score: final_score,
        query_length: m,
        target_length: n,
        aligned_length,
        query_start,
        query_end,
        target_start,
        target_end,
        identities,
        positives,
        mismatches,
        gaps,
        gap_opens,
        identity_pct,
        similarity_pct,
        gap_pct,
        aligned_query: String::from_utf8(rev_q).unwrap_or_default(),
        midline: String::from_utf8(rev_mid).unwrap_or_default(),
        aligned_target: String::from_utf8(rev_t).unwrap_or_default(),
        methodology,
    })
}

fn pick_max3(m_val: i32, x_val: i32, y_val: i32) -> (i32, u8) {
    if m_val >= x_val && m_val >= y_val {
        (m_val, FROM_M)
    } else if x_val >= y_val {
        (x_val, FROM_X)
    } else {
        (y_val, FROM_Y)
    }
}

fn midline_char(qa: u8, tb: u8, config: &AlignConfig) -> u8 {
    if qa == tb {
        b'|'
    } else if score_pair(qa, tb, config) > 0 {
        b':'
    } else {
        b'.'
    }
}
