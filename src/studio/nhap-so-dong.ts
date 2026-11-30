/**
 * E6 (30/11/2026) - Ô NHẬP SỐ ĐỘNG cạnh con trỏ (chính xác kiểu AutoCAD). Đang vẽ tuyến / vùng mà gõ một chữ SỐ (hoặc `@`, `.`,
 * `-`) thì mở ô nhập ngay cạnh con trỏ thay vì đổi công cụ; Enter đặt điểm ĐÚNG số đã gõ, ô vẫn mở để gõ tiếp đoạn sau
 * (như dòng lệnh AutoCAD), Esc đóng ô mà KHÔNG hủy hình đang vẽ.
 * Các dạng gõ được do `docNhapSo` (`src/loi/hinh-hoc-cad.ts`) quyết định - ở đây chỉ dựng ô, đặt vị trí và đẩy điểm vào `dangVe`.
 * KHÔNG bật cho công cụ `vach-ke`: vạch kẻ có số điểm cố định và tự xong khi đủ điểm (ST4), đẩy điểm bằng tay sẽ lệch luồng đó.
 */
import { docNhapSo } from '../loi/hinh-hoc-cad';
import { huongDo, type Diem } from '../loi/hinh-hoc-duong';
import { tao } from './dom';
import type { NguCanh } from './ngu-canh';

const GOI_Y = '35 · 35<120 · 1200,-350 · @30,-10';

export const khoiNhapSoDong = (nc: NguCanh) => {
  let o: HTMLInputElement | null = null;

  const dong = () => { o?.remove(); o = null; };

  /** Vị trí trên màn hình: ưu tiên con trỏ, không có thì điểm vừa vẽ. */
  const viTri = (): [number, number] | null => {
    if (nc.conTro) { const r = nc.raManHinh(nc.conTro.x, nc.conTro.y, nc.conTro.z); if (r) return r; }
    const l = nc.dangVe[nc.dangVe.length - 1];
    return l ? nc.raManHinh(l[0], nc.cao(l[0], l[1]), l[1]) : null;
  };

  const them = (d: Diem) => {
    nc.dangVe.push(d);
    nc.dangVeBat.push(null);
    nc.veDangVe();
    nc.capNhatGoiY();
    const v = viTri();
    if (o && v) { o.style.left = `${v[0] + 14}px`; o.style.top = `${v[1] + 14}px`; }
  };

  const nhan = () => {
    if (!o) return;
    const truoc = nc.dangVe[nc.dangVe.length - 1];
    if (!truoc) { dong(); return; }
    const huong = nc.conTro ? huongDo(truoc, [nc.conTro.x, nc.conTro.z]) : undefined;
    const r = docNhapSo(o.value, { truoc, huong });
    if (!r) {
      o.classList.add('loi');
      nc.bao(`Không đọc được "${o.value}". Gõ: 35 (dài theo hướng con trỏ) · 35<120 (dài + góc) · 1200,-350 (tọa độ) · @30,-10 (tương đối). Dấu thập phân là dấu CHẤM.`);
      return;
    }
    o.classList.remove('loi');
    them(r.diem);
    o.value = '';
  };

  const mo = (dau: string) => {
    dong();
    const v = viTri();
    o = tao('input', { type: 'text', lop: 'nhap-so-dong', value: dau, placeholder: GOI_Y, title: `Nhập số động: ${GOI_Y} - Enter để đặt điểm, Esc để đóng` });
    o.style.left = `${(v?.[0] ?? 80) + 14}px`;
    o.style.top = `${(v?.[1] ?? 80) + 14}px`;
    o.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); nhan(); return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dong(); return; }
      // Enter / Esc của ô là của riêng ô; các phím khác không được rơi xuống phím tắt studio.
      e.stopPropagation();
    });
    o.addEventListener('input', () => o?.classList.remove('loi'));
    document.body.append(o);
    o.focus();
    o.setSelectionRange(dau.length, dau.length);
  };

  /** Gọi từ `ban-phim.ts` TRƯỚC các lối tắt một phím. Trả `true` = đã nhận phím này. */
  const go = (e: KeyboardEvent): boolean => {
    if (o || e.ctrlKey || e.metaKey || e.altKey) return false;
    if (!nc.dangVe.length || nc.cc === 'vach-ke') return false;
    if (!/^[0-9@.-]$/.test(e.key)) return false;
    e.preventDefault();
    mo(e.key);
    return true;
  };

  return { go, dong, dangMo: () => o !== null };
};
