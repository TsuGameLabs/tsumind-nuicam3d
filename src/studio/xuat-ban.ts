/** XUẤT BẢN: hộp xuất bản (so với bản gốc, gửi duyệt / xuất bản thẳng, 409 khi gốc đổi). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as TS from './trinh-sua';
import { hoi, nut, tao } from './dom';
import { api, kho } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiXuatBan = (nc: NguCanh) => {
  // ================================================================ xuất bản
  const hop = hoi<HTMLDialogElement>('#hop-xuat-ban');
  const guiXuatBan = async (ghiDe: boolean) => {
    const loiP = hoi('#xb-loi');
    const ghiChu = hoi<HTMLTextAreaElement>('#xb-ghi-chu').value.trim();
    if (!ghiChu) { loiP.textContent = 'Nhập ghi chú phiên bản.'; return; }
    hoi<HTMLButtonElement>('#xb-gui').disabled = true;
    const r = await api<{ bam: string }>('/api/studio/the-gioi', 'POST', { patch: TS.xuatPatch(nc.ds).patch, ghiChu, goc: nc.gocHt.bam, ...(ghiDe ? { ghiDe: true } : {}) });
    hoi<HTMLButtonElement>('#xb-gui').disabled = false;
    if (r.status === 409) { loiP.textContent = r.message ?? 'Có người vừa xuất bản.'; hoi('#xb-ghi-de').hidden = false; return; }
    if (!r.ok || !r.data) { loiP.textContent = r.message ?? `Lỗi ${r.status}.`; return; }
    nc.gocHt = { bam: r.data.bam, ds: [...nc.ds] };
    TS.luuGoc(kho, nc.gocHt.bam, nc.gocHt.ds);
    hoi<HTMLTextAreaElement>('#xb-ghi-chu').value = '';
    hop.close(); nc.capNhatDem();
    hoi('#canh-goc').hidden = true;
    if (nc.bangPhai === 'thay-doi') nc.veBangPhai();
    nc.bao(`Đã xuất bản (mã ${r.data.bam.slice(0, 8)}). Trò chơi nhận trong tối đa 5 phút.`);
  };
  // Đợt 9 Q9 (Z9): GỬI DUYỆT - biên tập viên không có quyền xuất bản gửi bản nháp cho người duyệt; người duyệt xem / duyệt ở bảng Thay đổi.
  const guiDuyet = async () => {
    const loiP = hoi('#xb-loi');
    const ghiChu = hoi<HTMLTextAreaElement>('#xb-ghi-chu').value.trim();
    if (!ghiChu) { loiP.textContent = 'Nhập ghi chú cho người duyệt.'; return; }
    const than = { patch: TS.xuatPatch(nc.ds).patch, ghiChu, goc: nc.gocHt.bam };
    const r = await api('/api/studio/gui-duyet', 'POST', than);
    if (!r.ok && r.status === 0) { await nc.hangCho.them(than); hop.close(); nc.bao('Đang NGOẠI TUYẾN - bản gửi duyệt đã xếp hàng, có mạng sẽ tự gửi.'); return; }
    if (!r.ok) { loiP.textContent = r.message ?? `Lỗi ${r.status}.`; return; }
    hoi<HTMLTextAreaElement>('#xb-ghi-chu').value = '';
    hop.close();
    await nc.napGuiDuyet();
    nc.veTrangThai();
    if (nc.bangPhai === 'thay-doi') nc.veBangPhai();
    nc.bao('Đã gửi duyệt - thay đổi chuyển sang màu xanh (chờ duyệt).');
  };
  hoi('#xb-gui-duyet').addEventListener('click', () => void guiDuyet());
  const moXuatBan = () => {
    const td = TS.soSanhGoi(nc.gocHt.ds, nc.ds);
    if (!td.length) { nc.bao('Không có thay đổi nào để xuất bản.'); return; }
    if (!nc.quyen.coMay) { nc.bao('Chưa nối máy chủ studio (máy dev) - chỉ tải JSON nháp được.'); return; }
    hoi('#xb-gui').hidden = !nc.quyen.xuatBan;
    hoi('#xb-gui-duyet').hidden = !nc.quyen.sua;
    const loi = nc.vanDe.filter((v) => v.muc === 'loi'); const cb = nc.vanDe.filter((v) => v.muc === 'canh-bao');
    const dem = (k: string) => td.filter((x) => x.kieu === k).length;
    hoi('#xb-tom-tat').replaceChildren(
      tao('p', { textContent: `${td.length} thay đổi: ${dem('moi')} mới, ${dem('doi')} đổi, ${dem('bo')} bỏ.` }),
      loi.length ? tao('div', { lop: 'canh-bao' }, `${loi.length} LỖI phải sửa trước khi xuất bản (bảng Vấn đề):`, tao('ul', {}, ...loi.slice(0, 8).map((v) => tao('li', { textContent: v.tb })))) : '',
      cb.length ? tao('p', { lop: 'tam', textContent: `${cb.length} cảnh báo (xem bảng Vấn đề) - vẫn xuất bản được.` }) : '',
    );
    hoi('#xb-loi').textContent = '';
    hoi('#xb-ghi-de').hidden = true;
    hoi<HTMLButtonElement>('#xb-gui').disabled = loi.length > 0;
    hop.showModal();
  };
  hoi('#nut-xuat-ban').addEventListener('click', moXuatBan);
  hoi('#form-xuat-ban').addEventListener('submit', (e) => { e.preventDefault(); void guiXuatBan(false); });
  hoi('#xb-ghi-de').addEventListener('click', () => { if (window.confirm('Ghi đè bản người khác vừa xuất bản? Thay đổi của họ sẽ mất khỏi trò chơi (vẫn quay lại được ở trang quản trị, mục Thế giới).')) void guiXuatBan(true); });
  hoi('#xb-huy').addEventListener('click', () => hop.close());
  return { hop, moXuatBan };
};
