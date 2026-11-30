//! NT3 (30/11/2026) - BỘ ĐÓNG GÓI `tn.pak`. Chạy trong chuỗi build của vỏ native:
//!
//! ```sh
//! cargo run -q -p tn-pak --bin dong-goi -- --ra <tệp> --goc <dist> --vao models --vao data --bam <hex 64 | đường dẫn> [--muoi <hex>]
//! ```
//!
//! Chỉ đóng gói THƯ MỤC NẶNG (`models`, `data`); HTML / JS / CSS vẫn do Tauri nhúng như thường để vỏ còn khởi động được.
//! Tên trong gói là đường dẫn TƯƠNG ĐỐI theo `--goc`, nên `dist/models/cay.glb` -> `models/cay.glb` khớp URL của bản web.
//!
//! `--bam` là BLAKE3 của CHÍNH nhị phân sẽ chạy (vá nhị phân là mất khóa - xem `tn_pak::khoa`). Đưa đường dẫn thì tự băm tệp đó.
//! `--muoi` chỉ dùng khi cần gói TÁI LẬP ĐƯỢC (NT7 so mã băm hai máy); không đưa thì lấy ngẫu nhiên của hệ điều hành.
use std::fs;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

fn hex32(s: &str) -> Option<[u8; 32]> {
    if s.len() != 64 || !s.bytes().all(|c| c.is_ascii_hexdigit()) {
        return None;
    }
    let mut r = [0u8; 32];
    for i in 0..32 {
        r[i] = u8::from_str_radix(&s[i * 2..i * 2 + 2], 16).ok()?;
    }
    Some(r)
}

fn duyet(goc: &Path, d: &Path, ra: &mut Vec<PathBuf>) -> std::io::Result<()> {
    for e in fs::read_dir(d)? {
        let p = e?.path();
        if p.is_dir() {
            duyet(goc, &p, ra)?;
        } else if p.is_file() {
            ra.push(p);
        }
    }
    let _ = goc;
    Ok(())
}

fn main() -> ExitCode {
    let a: Vec<String> = std::env::args().skip(1).collect();
    let lay = |ten: &str| -> Option<String> { a.iter().position(|x| x == ten).and_then(|i| a.get(i + 1)).cloned() };
    let lay_nhieu = |ten: &str| -> Vec<String> {
        a.iter().enumerate().filter(|(_, x)| *x == ten).filter_map(|(i, _)| a.get(i + 1).cloned()).collect()
    };
    let (Some(ra_s), Some(goc_s)) = (lay("--ra"), lay("--goc")) else {
        eprintln!("Cần: dong-goi --ra <tệp> --goc <dist> --vao <thư mục con> [--vao ...] --bam <hex|đường dẫn> [--muoi <hex>]");
        return ExitCode::FAILURE;
    };
    let ra_duong = PathBuf::from(&ra_s);
    let goc = PathBuf::from(&goc_s);
    let con = lay_nhieu("--vao");
    if con.is_empty() {
        eprintln!("Cần ít nhất một --vao (thư mục con của --goc).");
        return ExitCode::FAILURE;
    }

    let bam = match lay("--bam") {
        None => {
            eprintln!("Thiếu --bam: BLAKE3 của nhị phân sẽ chạy (hoặc đường dẫn tới nhị phân đó).");
            return ExitCode::FAILURE;
        }
        Some(s) => match hex32(&s) {
            Some(b) => b,
            None => match fs::read(&s) {
                Ok(b) => *blake3::hash(&b).as_bytes(),
                Err(e) => {
                    eprintln!("--bam không phải hex 64 ký tự và cũng không đọc được như tệp: {s} ({e})");
                    return ExitCode::FAILURE;
                }
            },
        },
    };
    let muoi = match lay("--muoi") {
        Some(s) => match hex32(&s) {
            Some(m) => m,
            None => {
                eprintln!("--muoi phải là hex 64 ký tự.");
                return ExitCode::FAILURE;
            }
        },
        None => {
            let mut m = [0u8; 32];
            if let Err(e) = getrandom::getrandom(&mut m) {
                eprintln!("Không lấy được số ngẫu nhiên của hệ điều hành: {e}");
                return ExitCode::FAILURE;
            }
            m
        }
    };
    let mut tien_to = [0u8; 4];
    if let Err(e) = getrandom::getrandom(&mut tien_to) {
        eprintln!("Không lấy được số ngẫu nhiên của hệ điều hành: {e}");
        return ExitCode::FAILURE;
    }

    let mut duong = Vec::new();
    for c in &con {
        let d = goc.join(c);
        if let Err(e) = duyet(&goc, &d, &mut duong) {
            eprintln!("Không đọc được thư mục {}: {e}", d.display());
            return ExitCode::FAILURE;
        }
    }
    let mut tep = Vec::with_capacity(duong.len());
    let mut co_ro: u64 = 0;
    for p in &duong {
        let noi_dung = match fs::read(p) {
            Ok(b) => b,
            Err(e) => {
                eprintln!("Không đọc được {}: {e}", p.display());
                return ExitCode::FAILURE;
            }
        };
        co_ro += noi_dung.len() as u64;
        let ten = p.strip_prefix(&goc).unwrap_or(p).to_string_lossy().replace('\\', "/");
        tep.push(tn_pak::TepVao { ten, noi_dung });
    }
    if tep.is_empty() {
        eprintln!("Không có tệp nào trong {con:?} của {} - gói rỗng là lỗi cấu hình, không đóng.", goc.display());
        return ExitCode::FAILURE;
    }

    let goi = tn_pak::dong_goi(&mut tep, &bam, muoi, tien_to);
    let pak = match tn_pak::doc_dau(&goi) {
        Ok(p) => p,
        Err(e) => {
            eprintln!("Gói vừa ghi mà đọc lại không được: {e}");
            return ExitCode::FAILURE;
        }
    };
    if let Some(d) = ra_duong.parent() {
        let _ = fs::create_dir_all(d);
    }
    if let Err(e) = fs::write(&ra_duong, &goi) {
        eprintln!("Không ghi được {}: {e}", ra_duong.display());
        return ExitCode::FAILURE;
    }
    let goc_hex: String = pak.goc.iter().map(|b| format!("{b:02x}")).collect();
    println!(
        "✓ {} <- {} tệp, {:.1} MB rõ -> {:.1} MB gói\n  gốc Merkle: {goc_hex}",
        ra_duong.display(),
        tep.len(),
        co_ro as f64 / 1_048_576.0,
        goi.len() as f64 / 1_048_576.0
    );
    ExitCode::SUCCESS
}
