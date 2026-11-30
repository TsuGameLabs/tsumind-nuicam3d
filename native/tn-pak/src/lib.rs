//! NT3 (30/11/2026) - ĐỌC GÓI TÀI NGUYÊN MÃ HÓA `tn.pak` (lớp L2 + L3 của kế hoạch native).
//!
//! Crate này THUẦN: không tauri, không webkit, nên `cargo test -p tn-pak` chạy ở mọi máy build.
//! GHI và ĐỌC cùng ở crate này (`dong_goi` / `doc_dau` + `giai_ma_tep`) nên định dạng chỉ có MỘT hiện thực - không có nguy cơ
//! bộ ghi JS và bộ đọc Rust hiểu khác nhau. Bộ đóng gói của chuỗi build là `cargo run -p tn-pak --bin dong-goi` (Node cũng
//! không có BLAKE3 sẵn nên viết bằng JS vừa trùng lặp vừa phải thêm phụ thuộc).
//!
//! ĐỊNH DẠNG (little-endian, phiên bản 1):
//! ```text
//!   0  8   "TNPAK\0\0\x01"        ký hiệu + phiên bản định dạng
//!   8  32  muối                   ngẫu nhiên mỗi lần đóng gói (vào HKDF)
//!  40  4   tiền tố nonce          ngẫu nhiên mỗi gói; nonce = tiềnTố(4) || chỉSốKhốiToànGói(8)
//!  44  32  gốc Merkle             BLAKE3 của cây băm nội dung RÕ từng tệp
//!  76  4   số tệp (u32)
//!      ... chỉ mục, mỗi tệp: dàiTên(2) tên(dàiTên) cỡRõ(4) viTríKhối(8) sốKhối(4) bămRõ(32)
//!      ... vùng dữ liệu: mỗi khối = ciphertext(<= 1 MiB) || tag(16)
//! ```
//! Mỗi khối mã hóa AES-256-GCM với AAD = `tên || chỉSốKhốiTrongTệp(4)`, nên không thể đổi khối giữa hai tệp hay đảo thứ tự
//! khối mà vẫn giải được. Khóa KHÔNG nằm trong gói: xem `khoa()`.

use aes_gcm::aead::{Aead, KeyInit, Payload};
use aes_gcm::{Aes256Gcm, Key, Nonce};
use hkdf::Hkdf;
use sha2::Sha256;
use zeroize::Zeroize;

pub const KY_HIEU: &[u8; 8] = b"TNPAK\0\0\x01";
pub const CO_KHOI: usize = 1 << 20; // 1 MiB nội dung rõ mỗi khối
pub const CO_TAG: usize = 16;
const DAU_CHI_MUC: usize = 80;

#[derive(Debug, PartialEq, Eq)]
pub enum Loi {
    KhongPhaiPak,
    HongDau,
    KhongCoTep,
    GiaiMaThatBai,
    BamSai,
    GocSai,
}

impl core::fmt::Display for Loi {
    fn fmt(&self, f: &mut core::fmt::Formatter<'_>) -> core::fmt::Result {
        let s = match self {
            Loi::KhongPhaiPak => "khong phai goi tn.pak",
            Loi::HongDau => "dau goi hong / cat ngan",
            Loi::KhongCoTep => "goi khong co tep nay",
            Loi::GiaiMaThatBai => "giai ma that bai (khoa sai hoac goi bi sua)",
            Loi::BamSai => "noi dung giai ra khong khop bam",
            Loi::GocSai => "goc Merkle khong khop ban nhung luc build",
        };
        f.write_str(s)
    }
}

impl std::error::Error for Loi {}

#[derive(Debug, Clone)]
pub struct ChiMuc {
    pub ten: String,
    pub co: u32,
    pub vi_tri: u64,
    pub so_khoi: u32,
    pub bam: [u8; 32],
}

#[derive(Debug, Clone)]
pub struct Pak {
    pub muoi: [u8; 32],
    pub tien_to_nonce: [u8; 4],
    pub goc: [u8; 32],
    pub muc: Vec<ChiMuc>,
    /// Vị trí byte đầu của vùng dữ liệu (ngay sau chỉ mục).
    pub dau_du_lieu: usize,
}

fn u16_le(b: &[u8], i: usize) -> Option<u16> {
    Some(u16::from_le_bytes(b.get(i..i + 2)?.try_into().ok()?))
}
fn u32_le(b: &[u8], i: usize) -> Option<u32> {
    Some(u32::from_le_bytes(b.get(i..i + 4)?.try_into().ok()?))
}
fn u64_le(b: &[u8], i: usize) -> Option<u64> {
    Some(u64::from_le_bytes(b.get(i..i + 8)?.try_into().ok()?))
}

/// Đọc ký hiệu + muối + gốc + chỉ mục. KHÔNG giải mã gì (gói có thể rất lớn, đọc theo yêu cầu).
pub fn doc_dau(b: &[u8]) -> Result<Pak, Loi> {
    if b.len() < DAU_CHI_MUC {
        return Err(Loi::HongDau);
    }
    if &b[0..8] != KY_HIEU {
        return Err(Loi::KhongPhaiPak);
    }
    let muoi: [u8; 32] = b[8..40].try_into().map_err(|_| Loi::HongDau)?;
    let tien_to_nonce: [u8; 4] = b[40..44].try_into().map_err(|_| Loi::HongDau)?;
    let goc: [u8; 32] = b[44..76].try_into().map_err(|_| Loi::HongDau)?;
    let so_tep = u32_le(b, 76).ok_or(Loi::HongDau)? as usize;
    let mut i = DAU_CHI_MUC;
    let mut muc = Vec::with_capacity(so_tep.min(10_000));
    for _ in 0..so_tep {
        let dai = u16_le(b, i).ok_or(Loi::HongDau)? as usize;
        i += 2;
        let ten = core::str::from_utf8(b.get(i..i + dai).ok_or(Loi::HongDau)?)
            .map_err(|_| Loi::HongDau)?
            .to_string();
        i += dai;
        let co = u32_le(b, i).ok_or(Loi::HongDau)?;
        let vi_tri = u64_le(b, i + 4).ok_or(Loi::HongDau)?;
        let so_khoi = u32_le(b, i + 12).ok_or(Loi::HongDau)?;
        let bam: [u8; 32] = b
            .get(i + 16..i + 48)
            .ok_or(Loi::HongDau)?
            .try_into()
            .map_err(|_| Loi::HongDau)?;
        i += 48;
        muc.push(ChiMuc { ten, co, vi_tri, so_khoi, bam });
    }
    Ok(Pak { muoi, tien_to_nonce, goc, muc, dau_du_lieu: i })
}

/// Gốc Merkle của danh sách băm lá (BLAKE3). Lá lẻ ở mỗi tầng được ĐƯA LÊN nguyên vẹn.
/// Nút trong = BLAKE3(0x01 || trái || phải) - tiền tố 0x01 chống nhầm lá với nút (tấn công đổi hình cây).
pub fn goc_merkle(la: &[[u8; 32]]) -> [u8; 32] {
    if la.is_empty() {
        return *blake3::hash(b"tn-pak rong").as_bytes();
    }
    let mut tang: Vec<[u8; 32]> = la.to_vec();
    while tang.len() > 1 {
        let mut tren = Vec::with_capacity((tang.len() + 1) / 2);
        for doi in tang.chunks(2) {
            if doi.len() == 2 {
                let mut h = blake3::Hasher::new();
                h.update(&[0x01]);
                h.update(&doi[0]);
                h.update(&doi[1]);
                tren.push(*h.finalize().as_bytes());
            } else {
                tren.push(doi[0]);
            }
        }
        tang = tren;
    }
    tang[0]
}

/// Gốc Merkle tính LẠI từ chỉ mục của gói - so với `pak.goc` để biết chỉ mục có bị sửa không.
pub fn goc_tu_chi_muc(pak: &Pak) -> [u8; 32] {
    let la: Vec<[u8; 32]> = pak.muc.iter().map(|m| m.bam).collect();
    goc_merkle(&la)
}

/// Khóa AES-256 = HKDF-SHA256(ikm = bămNhịPhân || muối, salt = ký hiệu, info = "tn-pak v1 khoa").
///
/// `bam_nhi_phan` là BLAKE3 của CHÍNH tệp nhị phân đang chạy (bước đóng gói hai lượt của NT8 truyền vào bộ ghi).
/// Nhờ vậy VÁ NHỊ PHÂN LÀ MẤT KHÓA: băm đổi -> khóa đổi -> không giải mã được, nên toàn vẹn và mã hóa khóa vào nhau
/// bằng MỘT cơ chế chứ không phải hai lớp rời.
pub fn khoa(bam_nhi_phan: &[u8; 32], muoi: &[u8; 32]) -> [u8; 32] {
    let mut ikm = [0u8; 64];
    ikm[..32].copy_from_slice(bam_nhi_phan);
    ikm[32..].copy_from_slice(muoi);
    let hk = Hkdf::<Sha256>::new(Some(KY_HIEU), &ikm);
    let mut k = [0u8; 32];
    hk.expand(b"tn-pak v1 khoa", &mut k).expect("32 byte luon hop le");
    ikm.zeroize();
    k
}

fn nonce_khoi(tien_to: &[u8; 4], chi_so_toan_goi: u64) -> [u8; 12] {
    let mut n = [0u8; 12];
    n[..4].copy_from_slice(tien_to);
    n[4..].copy_from_slice(&chi_so_toan_goi.to_le_bytes());
    n
}

/// Giải mã TOÀN BỘ một tệp trong gói rồi kiểm băm nội dung rõ.
/// Trả `BamSai` khi giải ra được nhưng nội dung khác băm trong chỉ mục (gói bị thay khối giữa hai bản).
pub fn giai_ma_tep(pak: &Pak, goi: &[u8], ten: &str, k: &[u8; 32]) -> Result<Vec<u8>, Loi> {
    let (chi_so_tep, m) = pak
        .muc
        .iter()
        .enumerate()
        .find(|(_, m)| m.ten == ten)
        .ok_or(Loi::KhongCoTep)?;
    let may = Aes256Gcm::new(Key::<Aes256Gcm>::from_slice(k));
    let mut ra = Vec::with_capacity(m.co as usize);
    // Chỉ số khối TOÀN GÓI (để nonce không bao giờ lặp) = số khối của các tệp đứng trước + chỉ số trong tệp.
    let truoc: u64 = pak.muc[..chi_so_tep].iter().map(|x| x.so_khoi as u64).sum();
    let mut o = pak.dau_du_lieu + m.vi_tri as usize;
    for k_i in 0..m.so_khoi {
        let con = m.co as usize - ra.len();
        let ro = con.min(CO_KHOI);
        let het = o + ro + CO_TAG;
        let khoi = goi.get(o..het).ok_or(Loi::HongDau)?;
        let mut aad = Vec::with_capacity(ten.len() + 4);
        aad.extend_from_slice(ten.as_bytes());
        aad.extend_from_slice(&k_i.to_le_bytes());
        let n = nonce_khoi(&pak.tien_to_nonce, truoc + k_i as u64);
        let mo = may
            .decrypt(Nonce::from_slice(&n), Payload { msg: khoi, aad: &aad })
            .map_err(|_| Loi::GiaiMaThatBai)?;
        ra.extend_from_slice(&mo);
        o = het;
    }
    if ra.len() != m.co as usize || blake3::hash(&ra).as_bytes() != &m.bam {
        return Err(Loi::BamSai);
    }
    Ok(ra)
}

/// Kiểm TOÀN VẸN gói trước khi dùng: chỉ mục chưa bị sửa (gốc tính lại khớp `pak.goc`) và gốc khớp bản
/// đã nhúng vào nhị phân lúc build (`goc_nhung`). `None` = chưa nhúng (bản gỡ lỗi) -> chỉ kiểm phần trong gói.
pub fn kiem_toan_ven(pak: &Pak, goc_nhung: Option<&[u8; 32]>) -> Result<(), Loi> {
    if goc_tu_chi_muc(pak) != pak.goc {
        return Err(Loi::GocSai);
    }
    match goc_nhung {
        Some(g) if g != &pak.goc => Err(Loi::GocSai),
        _ => Ok(()),
    }
}

/// Một tệp đưa vào gói.
pub struct TepVao {
    pub ten: String,
    pub noi_dung: Vec<u8>,
}

/**
ĐÓNG GÓI. Một hiện thực DUY NHẤT của định dạng (bộ ghi và bộ đọc cùng crate) nên không có nguy cơ hai ngôn ngữ hiểu khác
nhau - bộ đóng gói của chuỗi build là `cargo run -p tn-pak --bin dong-goi`, không phải mã JS viết lại định dạng.
Tệp được SẮP theo tên để gói tái lập được (cùng đầu vào + cùng muối -> cùng byte).
*/
pub fn dong_goi(tep: &mut Vec<TepVao>, bam_nhi_phan: &[u8; 32], muoi: [u8; 32], tien_to_nonce: [u8; 4]) -> Vec<u8> {
    tep.sort_by(|a, b| a.ten.cmp(&b.ten));
    let k = khoa(bam_nhi_phan, &muoi);
    let may = Aes256Gcm::new(Key::<Aes256Gcm>::from_slice(&k));

    let mut muc: Vec<ChiMuc> = Vec::with_capacity(tep.len());
    let mut du_lieu: Vec<u8> = Vec::new();
    let mut chi_so_toan_goi: u64 = 0;
    for t in tep.iter() {
        let vi_tri = du_lieu.len() as u64;
        let so_khoi = ((t.noi_dung.len() + CO_KHOI - 1) / CO_KHOI).max(1) as u32;
        for (k_i, khoi) in t.noi_dung.chunks(CO_KHOI).chain(if t.noi_dung.is_empty() { Some(&[][..]) } else { None }).enumerate() {
            let mut aad = Vec::with_capacity(t.ten.len() + 4);
            aad.extend_from_slice(t.ten.as_bytes());
            aad.extend_from_slice(&(k_i as u32).to_le_bytes());
            let n = nonce_khoi(&tien_to_nonce, chi_so_toan_goi);
            let ma = may
                .encrypt(Nonce::from_slice(&n), Payload { msg: khoi, aad: &aad })
                .expect("ma hoa khong the that bai voi khoa / nonce hop le");
            du_lieu.extend_from_slice(&ma);
            chi_so_toan_goi += 1;
        }
        muc.push(ChiMuc {
            ten: t.ten.clone(),
            co: t.noi_dung.len() as u32,
            vi_tri,
            so_khoi,
            bam: *blake3::hash(&t.noi_dung).as_bytes(),
        });
    }

    let goc = goc_merkle(&muc.iter().map(|m| m.bam).collect::<Vec<_>>());
    let mut ra: Vec<u8> = Vec::with_capacity(DAU_CHI_MUC + du_lieu.len());
    ra.extend_from_slice(KY_HIEU);
    ra.extend_from_slice(&muoi);
    ra.extend_from_slice(&tien_to_nonce);
    ra.extend_from_slice(&goc);
    ra.extend_from_slice(&(muc.len() as u32).to_le_bytes());
    for m in &muc {
        ra.extend_from_slice(&(m.ten.len() as u16).to_le_bytes());
        ra.extend_from_slice(m.ten.as_bytes());
        ra.extend_from_slice(&m.co.to_le_bytes());
        ra.extend_from_slice(&m.vi_tri.to_le_bytes());
        ra.extend_from_slice(&m.so_khoi.to_le_bytes());
        ra.extend_from_slice(&m.bam);
    }
    ra.extend_from_slice(&du_lieu);
    ra
}

/// Giải `%XX` trong đường dẫn URI. Gặp rác thì GIỮ NGUYÊN ký tự thay vì đổ lỗi.
pub fn percent_giai(s: &str) -> String {
    let b = s.as_bytes();
    let mut ra = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                ra.push(v);
                i += 3;
                continue;
            }
        }
        ra.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&ra).into_owned()
}

/// Tên tệp trong gói từ URI `tg://tn/<đường dẫn>` (Android / Linux) hoặc `http://tg.localhost/tn/<đường dẫn>` (Windows).
/// `None` = KHÔNG phục vụ: thiếu đoạn `/tn/`, rỗng, có `..`, có đoạn rỗng, hay bắt đầu bằng `/` (chống thoát khỏi gói).
pub fn ten_tu_uri(uri: &str) -> Option<String> {
    let sau = uri.split("/tn/").nth(1)?;
    let khong_truy_van = sau.split(['?', '#']).next()?;
    let ten = percent_giai(khong_truy_van);
    if ten.is_empty() || ten.starts_with('/') || ten.split('/').any(|x| x == ".." || x.is_empty()) {
        return None;
    }
    Some(ten)
}

/// Kiểu MIME theo đuôi tệp - vỏ cần trả đúng `Content-Type` cho WebView khi phục vụ `tg://`.
pub fn kieu_mime(ten: &str) -> &'static str {
    match ten.rsplit('.').next().unwrap_or("") {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" | "webmanifest" => "application/json; charset=utf-8",
        "wasm" => "application/wasm",
        "glb" => "model/gltf-binary",
        "bin" => "application/octet-stream",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "ktx2" => "image/ktx2",
        "mp3" => "audio/mpeg",
        "ogg" => "audio/ogg",
        "woff2" => "font/woff2",
        "ico" => "image/vnd.microsoft.icon",
        "txt" | "md" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

#[cfg(test)]
mod thu {
    use super::*;

    #[test]
    fn merkle_la_le_duoc_dua_len_va_doi_mot_la_la_doi_goc() {
        let a = [1u8; 32];
        let b = [2u8; 32];
        let c = [3u8; 32];
        assert_eq!(goc_merkle(&[a]), a, "mot la thi goc = chinh la");
        let g2 = goc_merkle(&[a, b]);
        assert_ne!(g2, a);
        let g3 = goc_merkle(&[a, b, c]);
        assert_ne!(g3, g2);
        let mut d = c;
        d[0] ^= 1;
        assert_ne!(goc_merkle(&[a, b, d]), g3, "doi mot la phai doi goc");
    }

    #[test]
    fn khoa_doi_khi_bam_nhi_phan_doi() {
        let muoi = [7u8; 32];
        let k1 = khoa(&[0u8; 32], &muoi);
        let mut bam = [0u8; 32];
        bam[31] = 1;
        let k2 = khoa(&bam, &muoi);
        assert_ne!(k1, k2, "va nhi phan phai lam doi khoa");
        assert_ne!(k1, khoa(&[0u8; 32], &[8u8; 32]), "muoi khac thi khoa khac");
    }

    #[test]
    fn doc_dau_tu_choi_rac() {
        assert_eq!(doc_dau(&[]).unwrap_err(), Loi::HongDau);
        assert_eq!(doc_dau(&[0u8; 100]).unwrap_err(), Loi::KhongPhaiPak);
        let mut b = vec![0u8; 100];
        b[..8].copy_from_slice(KY_HIEU);
        b[76..80].copy_from_slice(&9999u32.to_le_bytes()); // khai 9999 tep ma khong co du lieu
        assert_eq!(doc_dau(&b).unwrap_err(), Loi::HongDau);
    }

    fn mau() -> Vec<TepVao> {
        vec![
            TepVao { ten: "index.html".into(), noi_dung: b"<!doctype html><title>Nui Cam</title>".to_vec() },
            TepVao { ten: "models/cay.glb".into(), noi_dung: (0..(CO_KHOI + 777) as u32).map(|i| (i % 251) as u8).collect() },
            TepVao { ten: "data/rong.bin".into(), noi_dung: Vec::new() },
        ]
    }
    const BAM: [u8; 32] = [9u8; 32];

    #[test]
    fn khu_hoi_doc_lai_dung_tung_byte_ke_ca_tep_rong_va_tep_nhieu_khoi() {
        let mut t = mau();
        let goi = dong_goi(&mut t, &BAM, [3u8; 32], [1, 2, 3, 4]);
        let pak = doc_dau(&goi).unwrap();
        assert_eq!(pak.muc.len(), 3);
        assert_eq!(pak.muc.iter().map(|m| m.ten.as_str()).collect::<Vec<_>>(), ["data/rong.bin", "index.html", "models/cay.glb"], "chi muc sap theo ten");
        let k = khoa(&BAM, &pak.muoi);
        for x in &t {
            assert_eq!(giai_ma_tep(&pak, &goi, &x.ten, &k).unwrap(), x.noi_dung, "tep {} khong khop", x.ten);
        }
        assert!(giai_ma_tep(&pak, &goi, "khong-co.glb", &k).is_err());
        assert_eq!(giai_ma_tep(&pak, &goi, "khong-co.glb", &k).unwrap_err(), Loi::KhongCoTep);
    }

    #[test]
    fn goi_tai_lap_duoc_va_doi_muoi_la_doi_byte() {
        let goi1 = dong_goi(&mut mau(), &BAM, [3u8; 32], [1, 2, 3, 4]);
        let goi2 = dong_goi(&mut mau(), &BAM, [3u8; 32], [1, 2, 3, 4]);
        assert_eq!(goi1, goi2, "cung dau vao + cung muoi phai ra cung byte (build tai lap - NT7)");
        assert_ne!(goi1, dong_goi(&mut mau(), &BAM, [4u8; 32], [1, 2, 3, 4]));
    }

    #[test]
    fn khoa_sai_thi_khong_giai_duoc() {
        let mut t = mau();
        let goi = dong_goi(&mut t, &BAM, [3u8; 32], [1, 2, 3, 4]);
        let pak = doc_dau(&goi).unwrap();
        let mut bam_khac = BAM;
        bam_khac[0] ^= 1; // VA NHI PHAN -> bam doi -> khoa doi
        let k = khoa(&bam_khac, &pak.muoi);
        assert_eq!(giai_ma_tep(&pak, &goi, "index.html", &k).unwrap_err(), Loi::GiaiMaThatBai);
    }

    #[test]
    fn sua_mot_byte_du_lieu_thi_tag_GCM_do() {
        let mut t = mau();
        let mut goi = dong_goi(&mut t, &BAM, [3u8; 32], [1, 2, 3, 4]);
        let pak = doc_dau(&goi).unwrap();
        let k = khoa(&BAM, &pak.muoi);
        let m = pak.muc.iter().find(|m| m.ten == "index.html").unwrap();
        let o = pak.dau_du_lieu + m.vi_tri as usize;
        goi[o] ^= 1;
        let pak2 = doc_dau(&goi).unwrap();
        assert_eq!(giai_ma_tep(&pak2, &goi, "index.html", &k).unwrap_err(), Loi::GiaiMaThatBai);
    }

    #[test]
    fn sua_chi_muc_thi_goc_Merkle_do() {
        let mut t = mau();
        let mut goi = dong_goi(&mut t, &BAM, [3u8; 32], [1, 2, 3, 4]);
        let pak = doc_dau(&goi).unwrap();
        assert!(kiem_toan_ven(&pak, None).is_ok());
        assert!(kiem_toan_ven(&pak, Some(&pak.goc)).is_ok());
        assert_eq!(kiem_toan_ven(&pak, Some(&[0u8; 32])).unwrap_err(), Loi::GocSai, "goc nhung luc build khac = tu choi khoi dong");
        // Sua bam cua MOT muc trong chi muc (vi tri bam cua muc dau: sau dai+ten+co+viTri+soKhoi).
        let dau_muc = 80usize;
        let dai_ten = u16::from_le_bytes([goi[dau_muc], goi[dau_muc + 1]]) as usize;
        let o_bam = dau_muc + 2 + dai_ten + 16;
        goi[o_bam] ^= 1;
        let pak2 = doc_dau(&goi).unwrap();
        assert_eq!(kiem_toan_ven(&pak2, None).unwrap_err(), Loi::GocSai);
    }

    #[test]
    fn doi_khoi_giua_hai_tep_thi_AAD_chan_lai() {
        // Hai tep CUNG CO -> doi nguyen khoi cho nhau; AAD co ten tep nen GCM phai tu choi.
        let mut t = vec![
            TepVao { ten: "a.bin".into(), noi_dung: vec![7u8; 100] },
            TepVao { ten: "b.bin".into(), noi_dung: vec![8u8; 100] },
        ];
        let mut goi = dong_goi(&mut t, &BAM, [3u8; 32], [1, 2, 3, 4]);
        let pak = doc_dau(&goi).unwrap();
        let k = khoa(&BAM, &pak.muoi);
        let a = pak.muc.iter().find(|m| m.ten == "a.bin").unwrap().clone();
        let b = pak.muc.iter().find(|m| m.ten == "b.bin").unwrap().clone();
        let n = 100 + CO_TAG;
        let oa = pak.dau_du_lieu + a.vi_tri as usize;
        let ob = pak.dau_du_lieu + b.vi_tri as usize;
        let tam: Vec<u8> = goi[oa..oa + n].to_vec();
        for i in 0..n {
            goi[oa + i] = goi[ob + i];
            goi[ob + i] = tam[i];
        }
        let pak2 = doc_dau(&goi).unwrap();
        assert_eq!(giai_ma_tep(&pak2, &goi, "a.bin", &k).unwrap_err(), Loi::GiaiMaThatBai);
    }

    #[test]
    fn ten_tu_uri_chan_thoat_goi() {
        assert_eq!(ten_tu_uri("tg://tn/models/cay.glb").as_deref(), Some("models/cay.glb"));
        assert_eq!(ten_tu_uri("http://tg.localhost/tn/data/dia-hinh.bin?v=2").as_deref(), Some("data/dia-hinh.bin"));
        assert_eq!(ten_tu_uri("tg://tn/models/c%C3%A2y.glb").as_deref(), Some("models/cây.glb"));
        for x in ["tg://tn/", "tg://tn//a", "tg://tn/../bi-mat", "tg://tn/a/../../b", "tg://khac/a", "tg://tn//", "tg://tn/%2F"] {
            assert!(ten_tu_uri(x).is_none(), "phai tu choi {x}");
        }
    }

    #[test]
    fn percent_giai_gap_rac_thi_giu_nguyen() {
        assert_eq!(percent_giai("a%2Fb"), "a/b");
        assert_eq!(percent_giai("a%zz"), "a%zz");
        assert_eq!(percent_giai("a%"), "a%");
    }

    #[test]
    fn mime_theo_duoi() {
        assert_eq!(kieu_mime("a/b.glb"), "model/gltf-binary");
        assert_eq!(kieu_mime("x.wasm"), "application/wasm");
        assert_eq!(kieu_mime("khong-duoi"), "application/octet-stream");
    }
}
