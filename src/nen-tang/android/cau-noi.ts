/**
 * CẦU NỐI VỎ ANDROID (31/12/2026) - bản web chạy trong WebView gốc của app (`app/android/.../TroChoiWeb.kt`). Vỏ đặt sẵn đối tượng
 * `window.TsuApp`; tệp này nối nó với những thứ WebView không tự làm được:
 *   - liên kết về trang giới thiệu (`href="/"`) -> thoát ra màn chính của app;
 *   - tải ảnh / phim về máy (`<a download>` trỏ blob:) -> vỏ ghi vào thư viện của máy;
 *   - phím Quay lại của máy: đóng lớp nổi trên cùng, không có lớp nào thì mở Cài đặt (nơi có nút Thoát trò chơi).
 */
interface VoApp {
  thoat: () => void;
  /** Ghi một tệp vào thư viện của máy. `du` là base64 không có tiền tố `data:`. */
  luuTep: (ten: string, mime: string, du: string) => void;
  /** LO-0130: ghi một dòng lỗi vào nhật ký của máy (logcat); `guiBaoLoi` ở main.ts gọi. */
  ghiLoi?: (chu: string) => void;
}

const vo = (): VoApp | null => (window as unknown as { TsuApp?: VoApp }).TsuApp ?? null;

/** Đọc blob: / data: thành base64 rồi giao cho vỏ. Lỗi thì thôi: người chơi vẫn chơi tiếp. */
const luu = async (url: string, ten: string): Promise<void> => {
  const v = vo();
  if (!v) return;
  try {
    const b = await (await fetch(url)).blob();
    const chuoi = await new Promise<string>((ok, hong) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result));
      r.onerror = () => hong(r.error);
      r.readAsDataURL(b);
    });
    v.luuTep(ten, b.type || 'application/octet-stream', chuoi.slice(chuoi.indexOf(',') + 1));
  } catch { /* không đọc được blob */ }
};

/** Phím Quay lại của máy. */
const quayLai = (): void => {
  const hop = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].pop();
  if (hop) {
    // Như trình duyệt làm với phím Esc: hộp nào chặn `cancel` thì giữ nguyên.
    if (hop.dispatchEvent(new Event('cancel', { cancelable: true }))) hop.close();
    return;
  }
  // Menu, bảng nhỏ, chế độ chụp ảnh, giao diện đang ẩn: đều đóng bằng Esc. Có gì đổi thì coi như đã xử lý.
  const dem = (): string => [...document.querySelectorAll('#vung, #vung > *')].map((e) => `${e.className}|${(e as HTMLElement).hidden}`).join();
  const truoc = dem();
  const e = new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true });
  (document.activeElement ?? document.body).dispatchEvent(e);
  window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', code: 'Escape' }));
  if (!e.defaultPrevented && dem() === truoc) document.querySelector<HTMLButtonElement>('#mo-cai-dat')?.click();
};

export const caiCauNoi = (): void => {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href="/"]');
    if (a) { e.preventDefault(); vo()?.thoat(); }
  }, true);
  const goc = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    if (this.download && /^(blob|data):/.test(this.href)) void luu(this.href, this.download);
    else goc.call(this);
  };
  (window as unknown as { __tsuQuayLai: () => void }).__tsuQuayLai = quayLai;
};
