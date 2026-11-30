//! NT2 (30/11/2026): thân vỏ Tauri dùng CHUNG cho mọi nền. Android / iOS gọi `run()` qua `mobile_entry_point`,
//! Windows / macOS / Linux gọi từ `main.rs`.
//!
//! NT3 sẽ thêm giao thức `tg://` (đọc khối đã mã hóa trong `tn.pak`) + kiểm toàn vẹn Merkle BLAKE3 ở đây.
//! NT5 thêm pin SPKI cho lớp HTTP, NT6 thêm bộ cập nhật ký Ed25519.

/// Phiên bản vỏ - đọc từ Cargo (tauri.conf.json lấy phiên bản thật từ package.json).
#[tauri::command]
fn phien_ban_vo() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![phien_ban_vo])
        .run(tauri::generate_context!())
        .expect("khong khoi dong duoc vo Tauri");
}
