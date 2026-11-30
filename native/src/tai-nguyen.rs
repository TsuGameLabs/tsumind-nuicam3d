//! NT3 (30/11/2026) - GIAO THỨC `tg://` phục vụ tài nguyên đã mã hóa (lớp L2 + L3 của kế hoạch native).
//!
//! Luồng: `npm run build` sinh `dist/` -> bộ đóng gói (`cargo run -p tn-pak --bin dong-goi`) gộp `dist/models` + `dist/data`
//! thành `dist/tn.pak` rồi XÓA hai thư mục đó -> Tauri nhúng `dist/` như thường, nên `tn.pak` nằm trong tài nguyên nhúng và
//! MỌI nền đọc y hệt nhau qua `asset_resolver()` (không phải mò đường dẫn tệp theo từng hệ điều hành, thứ không thể thử trên
//! máy build Linux).
//!
//! Vì vậy trong bản native KHÔNG còn tệp `.glb` / `.bin` nào nằm rõ: trò chơi gọi `tg://tn/models/cay.glb`, vỏ giải mã trong
//! Rust rồi trả byte cho WebView.
//!
//! KHÓA: `TN_PAK_BAM` là bí mật 32 byte SINH MỖI LƯỢT BUILD, nhúng vào nhị phân lúc biên dịch và truyền y nguyên cho bộ đóng
//! gói, nên hai bên khớp mà không cần băm chéo nhau.
//! ĐÃ CÂN NHẮC VÀ BỎ ý "khóa = băm của chính nhị phân" (kế hoạch mục 1 ghi vậy): nó VÒNG TRÒN - băm phải nhúng vào nhị phân,
//! mà nhúng vào thì băm đổi. Cách hội tụ được là băm nhị phân rồi lưu KỲ VỌNG trong gói (gói là tệp riêng), tức kiểm toàn vẹn
//! nhị phân chứ không phải khóa phụ thuộc nhị phân - việc đó cần đọc được tệp `.so` của chính mình lúc chạy nên phải thử trên
//! MÁY THẬT, xếp sang NT5 cùng Play Integrity. Mục 5 (L2) của kế hoạch đã được sửa lại cho đúng.
//!
//! Phân tích URI (`ten_tu_uri`) + giải `%XX` nằm ở crate THUẦN `tn-pak` để `cargo test -p tn-pak` kiểm được phần chống
//! thoát thư mục - crate vỏ này không biên dịch nổi trên máy build Linux (thiếu webkit) nên không test được ở đây.

use std::sync::OnceLock;
use tauri::http::{header, Request, Response, StatusCode};
use tauri::{Manager, Runtime, UriSchemeContext};

/// Bí mật build nhúng lúc biên dịch (hex 64). Thiếu -> bản gỡ lỗi không có gói mã hóa.
const BAM_BUILD: Option<&str> = option_env!("TN_PAK_BAM");
/// Gốc Merkle kỳ vọng, nhúng lúc biên dịch (hex 64). Thiếu -> chỉ kiểm phần trong gói.
const GOC_BUILD: Option<&str> = option_env!("TN_PAK_GOC");

struct Goi {
    byte: Vec<u8>,
    pak: tn_pak::Pak,
    khoa: [u8; 32],
}

static GOI: OnceLock<Option<Goi>> = OnceLock::new();

fn hex32(s: &str) -> Option<[u8; 32]> {
    if s.len() != 64 || !s.bytes().all(|c| c.is_ascii_hexdigit()) {
        return None;
    }
    let mut r = [0u8; 32];
    for i in 0..32 {
        r[i] = u8::from_str_radix(s.get(i * 2..i * 2 + 2)?, 16).ok()?;
    }
    Some(r)
}

/// Nạp gói MỘT lần. `None` = không có gói (bản gỡ lỗi chạy tài nguyên rõ như bản web).
fn goi<R: Runtime>(app: &tauri::AppHandle<R>) -> &'static Option<Goi> {
    GOI.get_or_init(|| {
        let bam = hex32(BAM_BUILD?)?;
        let tep = app.asset_resolver().get("tn.pak".into())?;
        let byte = tep.bytes;
        let pak = tn_pak::doc_dau(&byte).ok()?;
        let goc_nhung = GOC_BUILD.and_then(hex32);
        // TỪ CHỐI gói bị sửa chỉ mục / khác gốc đã nhúng lúc build, thay vì phục vụ tài nguyên lạ.
        tn_pak::kiem_toan_ven(&pak, goc_nhung.as_ref()).ok()?;
        let khoa = tn_pak::khoa(&bam, &pak.muoi);
        Some(Goi { byte, pak, khoa })
    })
}

fn tra(ma: StatusCode, chu: &'static str) -> Response<Vec<u8>> {
    Response::builder()
        .status(ma)
        .header(header::CONTENT_TYPE, "text/plain; charset=utf-8")
        .body(chu.as_bytes().to_vec())
        .expect("phan hoi tinh luon hop le")
}

/// Xử lý một yêu cầu `tg://`.
pub fn phuc_vu<R: Runtime>(ctx: UriSchemeContext<'_, R>, req: Request<Vec<u8>>) -> Response<Vec<u8>> {
    if req.method() != "GET" {
        return tra(StatusCode::METHOD_NOT_ALLOWED, "chi GET");
    }
    let Some(ten) = tn_pak::ten_tu_uri(&req.uri().to_string()) else {
        return tra(StatusCode::BAD_REQUEST, "duong dan tai nguyen khong hop le");
    };
    let Some(g) = goi(ctx.app_handle()) else {
        return tra(StatusCode::SERVICE_UNAVAILABLE, "ban nay khong co goi tai nguyen ma hoa");
    };
    match tn_pak::giai_ma_tep(&g.pak, &g.byte, &ten, &g.khoa) {
        Ok(byte) => Response::builder()
            .status(StatusCode::OK)
            .header(header::CONTENT_TYPE, tn_pak::kieu_mime(&ten))
            // Tài nguyên có mã băm trong tên -> cho WebView giữ đệm lâu; gói đổi là tên đổi.
            .header(header::CACHE_CONTROL, "public, max-age=31536000, immutable")
            .header("Access-Control-Allow-Origin", "*")
            .body(byte)
            .expect("phan hoi hop le"),
        Err(tn_pak::Loi::KhongCoTep) => tra(StatusCode::NOT_FOUND, "goi khong co tep nay"),
        Err(_) => tra(StatusCode::FORBIDDEN, "goi tai nguyen bi sua - tu choi phuc vu"),
    }
}
