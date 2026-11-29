// Bản Windows: KHÔNG mở cửa sổ console kèm theo.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    nuicam3d_lib::run()
}
