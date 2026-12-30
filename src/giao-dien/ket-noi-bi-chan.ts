/**
 * Màn "KẾT NỐI BỊ CHẶN" (kế hoạch B3): máy chủ trả 403 `{ chan: { ma, den } }` (Worker api) hoặc phòng chơi đóng WebSocket 4003
 * `chan-ip CB-<n>` khi IP / quốc gia của người chơi nằm trong danh sách chặn ở studio. Nạp trễ - chỉ người bị chặn mới tải module này.
 * Phủ toàn màn trên mọi lớp (kể cả thủy vân) và phát sự kiện `ket-noi-bi-chan` để trò chơi dừng vẽ + tắt âm.
 * Không hiện lý do chặn (ghi chú nội bộ của quản trị) - chỉ MÃ để người chơi báo lại khi bị chặn nhầm (NAT chung cả trường / quán).
 * AN-A (12/11/2026): thêm 403 `{ chanTb: { ma, den, muc, ip } }` - chặn leo thang theo MÃ THIẾT BỊ (vượt ngưỡng request); mã hiện `#XXXX-XXXX`.
 */
export interface ThongTinChan { ma: string; den: string | null; thietBi?: boolean }

/** Thân JSON / lý do đóng WebSocket -> thông tin chặn; không phải chặn -> null. */
export const docThongTinChan = (tho: unknown): ThongTinChan | null => {
  if (typeof tho === 'string') { const m = /^chan-ip (CB-\d{1,10})$/.exec(tho); return m ? { ma: m[1], den: null } : null; }
  const tb = (tho as { chanTb?: { ma?: unknown; den?: unknown; ip?: unknown } } | null)?.chanTb;
  if (tb && typeof tb === 'object') {
    const ma = typeof tb.ma === 'string' && /^[0-9A-Z]{8}$/.test(tb.ma) ? `#${tb.ma.slice(0, 4)}-${tb.ma.slice(4)}` : tb.ip === true ? 'IP' : null;
    if (!ma) return null;
    return { ma, den: typeof tb.den === 'string' && Number.isFinite(Date.parse(tb.den)) ? tb.den : null, thietBi: true };
  }
  const c = (tho as { chan?: { ma?: unknown; den?: unknown } } | null)?.chan;
  if (!c || typeof c.ma !== 'string' || !/^CB-\d{1,10}$/.test(c.ma)) return null;
  return { ma: c.ma, den: typeof c.den === 'string' && Number.isFinite(Date.parse(c.den)) ? c.den : null };
};

let daHien = false;

export const hienKetNoiBiChan = (tt: ThongTinChan, t: (s: string) => string = (s) => s): void => {
  if (daHien) return;
  daHien = true;
  const el = document.createElement('div');
  el.id = 'ket-noi-bi-chan';
  el.setAttribute('role', 'alertdialog');
  el.setAttribute('aria-live', 'assertive');
  el.setAttribute('aria-labelledby', 'kn-chan-tieu-de');
  el.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0b0f17;color:#e8e8e8;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;text-align:center;padding:24px;font:400 16px/1.5 system-ui,sans-serif;pointer-events:auto';
  const dong = (the: string, chu: string, kieu = '') => { const p = document.createElement(the); p.textContent = chu; if (kieu) p.style.cssText = kieu; return p; };
  const den = tt.den ? new Date(tt.den).toLocaleString('vi-VN') : null;
  el.append(
    Object.assign(dong('h1', t('Kết nối bị chặn'), 'margin:0;font:700 24px/1.3 system-ui,sans-serif'), { id: 'kn-chan-tieu-de' }),
    dong('p', tt.thietBi ? t('Thiết bị này gửi quá nhiều yêu cầu tới máy chủ trong thời gian ngắn nên tạm bị chặn.') : t('Máy chủ trò chơi đang từ chối kết nối từ mạng của bạn.'), 'margin:0;max-width:30em'),
    dong('p', `${tt.thietBi ? t('Mã thiết bị') : t('Mã')}: ${tt.ma}`, 'margin:0;font:600 20px/1.4 ui-monospace,monospace;letter-spacing:.06em'),
    dong('p', den ? `${t('Tự gỡ lúc')}: ${den}` : t('Chặn không thời hạn.'), 'margin:0;opacity:.8'),
    dong('p', t('Nếu bạn cho rằng đây là nhầm lẫn (ví dụ dùng chung mạng của trường, quán), hãy liên hệ TsuMIND qua https://tsumind.com và báo mã ở trên.'), 'margin:0;max-width:30em;opacity:.8'),
  );
  document.body.append(el);
  window.dispatchEvent(new CustomEvent('ket-noi-bi-chan', { detail: tt }));
};
