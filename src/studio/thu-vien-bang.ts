/** Bảng THƯ VIỆN TÀI NGUYÊN của công cụ Mô hình (đợt 9 Q12) - lõi ở thu-vien.ts. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { type KieuHt } from '../loi/ha-tang-tuyen';
import { type CapDuong } from '../loi/the-gioi-patch';
import { banSaoMau, datNgoai, lay } from '../tai-nguyen/quan-ly';
import { taoThuVien } from './thu-vien';
import { dungRibbon } from './ribbon';
import type { HanhDongRibbon, LenhSua, LenhTP } from './ribbon-ds';
import { anhXemTruoc } from './anh-xem';
import * as TS from './trinh-sua';
import { hoi, nut, tao } from './dom';
import { api, kho } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiThuVienBang = (nc: NguCanh) => {
  // ---- Đợt 9 Q12: THƯ VIỆN TÀI NGUYÊN (bảng của công cụ Mô hình) - xem `thu-vien.ts`.
  const thuVien = taoThuVien({
    tep: nc.mf.tep as Record<string, { tamGiac: number; duong?: string }>, api, coMay: () => nc.quyen.coMay, sua: () => nc.quyen.sua, ds: () => nc.ds,
    dangChon: () => nc.moDangChon,
    chonMau: (ma) => { nc.moDangChon = ma; if (ma && nc.cc !== 'mo-hinh') nc.datCongCu('mo-hinh'); nc.veBangTrai(); nc.capNhatGoiY(); },
    chonBan: (id) => { nc.datCongCu('chon'); nc.datChon({ kieu: 'tao', id }, true); },
    bayToi: (x, z) => nc.kn.bayToi(x, z, 120), bao: (x) => nc.bao(x), veLai: () => nc.veBangTrai(),
    khiDanhMuc: (dm) => { datNgoai(dm); void nc.veThem(); },
    chupMau: async (ma) => { const g = await lay(ma, 9); return g ? anhXemTruoc(banSaoMau(g)) : null; },
  });
  void thuVien.napMay().then(() => { if (nc.cc === 'mo-hinh') nc.veBangTrai(); });
  // E1: ribbon dựng TRƯỚC các bộ nghe `#cong-cu button[data-cc|data-nhom]` bên dưới. Nút kiểu `phim` phát lại phím (đã đổi theo người
  // dùng) qua bộ xử lý phím chung nên hành vi y như bấm phím; bảng phụ / lệnh gọi thẳng.
  // Bật / tắt một lớp đã đổi trong `lop` (bảng Lớp + menu Lớp của ribbon).
  const apLop = (k: keyof typeof nc.lop) => {
    if (k === 'nha') { if (nc.nhaLuoi) nc.nhaLuoi.visible = nc.lop.nha; } else if (k === 'duong') { if (nc.luoiDuong) nc.luoiDuong.visible = nc.lop.duong; }
    else if (k === 'moHinh') nc.nhomThem.visible = nc.lop.moHinh; else if (k === 'vung') nc.nhomVung.visible = nc.lop.vung;
    else if (k === 'diaDanh' || k === 'donVi') nc.veGhim(); else if (k === 'net') nc.nhomNet.visible = nc.lop.net;
    else if (k === 'haTang') nc.nhomHt.visible = nc.lop.haTang; else if (k === 'nuoc') nc.veHaTang(); else if (k === 'ranh') nc.nhomRanh.visible = nc.lop.ranh;
    else if (k === 'luoi') nc.veLuoi(); else nc.kv?.hien(nc.lop.congTrinh);
  };
  const lamRibbon = (h: HanhDongRibbon) => {
    if ('bang' in h) nc.moBangPhai(h.bang);
    else if ('phim' in h) dispatchEvent(new KeyboardEvent('keydown', { key: h.ctrl ? h.phim : (nc.phimRieng[h.phim] ?? h.phim), ctrlKey: !!h.ctrl, shiftKey: !!h.shift }));
    else if ('lenh' in h) { if (h.lenh === 'an-giao-dien') document.body.classList.add('an-giao-dien'); else if (h.lenh === 'dan') nc.vaoDatDan(); else if (h.lenh === 'thu-gon-trai') thuGon(!trai.classList.contains('thu-gon')); else if (h.lenh.startsWith('tp-')) nc.lenhTP(h.lenh as LenhTP); else nc.suaRibbon(h.lenh as LenhSua); }
    // E1b: menu Đường / Nhà / Hạ tầng = công cụ vẽ kèm tùy chọn; menu Lớp = bật / tắt lớp; nút mở hộp nhóm = khối bảng trái.
    else if ('tuy' in h) {
      if (h.tuy === 'cap') { nc.tuyChon.cap = h.gt as CapDuong; nc.datCongCu('duong'); } else if (h.tuy === 'kieuHt') { nc.tuyChon.kieuHt = h.gt as KieuHt; nc.datCongCu('ha-tang'); } else { nc.tuyChon.kieuNha = h.gt as 'chua'; nc.datCongCu('nha'); }
    } else if ('lop' in h) { const k = h.lop as keyof typeof nc.lop; nc.lop[k] = !nc.lop[k]; apLop(k); if (nc.bangPhai === 'du-lieu') nc.veBangPhai(); }
    else if ('khoi' in h) nc.moKhoi(h.khoi, 'mở tùy chọn này');
    else if ('truong' in h) denTruong(h.truong);
    else if ('lien' in h) location.assign(h.lien);
  };
  // E1b: tới ô nhập đầu tiên của tiêu đề / nhãn bắt đầu bằng một trong các chữ (thẻ Định dạng nhà: Tầng, Mái).
  const denTruong = (ten: readonly string[]) => {
    const ds = [...document.querySelectorAll<HTMLElement>('#bang-trai h3, #bang-trai label')];
    const e = ten.map((x) => ds.find((d) => (d.textContent ?? '').trim().toLowerCase().startsWith(x.toLowerCase()))).find(Boolean);
    if (!e) { nc.bao(`Đối tượng đang chọn không có ô "${ten[0]}".`); return; }
    const o = e.tagName === 'LABEL' ? e.querySelector<HTMLElement>('input, select') : e.nextElementSibling?.querySelector<HTMLElement>('input, select');
    e.scrollIntoView({ block: 'nearest' }); o?.focus();
  };
  const ribbon = dungRibbon(hoi('#cong-cu'), lamRibbon, (g) => nc.phimRieng[g] ?? g, kho, (h) => ('lop' in h ? nc.lop[h.lop as keyof typeof nc.lop] : null));
  // Đợt 9 Q16 (W4.4): nút Cây / Phương tiện = công cụ Mô hình lọc sẵn nhóm.
  for (const b of document.querySelectorAll<HTMLButtonElement>('#cong-cu button[data-nhom]')) b.addEventListener('click', () => { thuVien.datNhom(b.dataset.nhom as 'thuc-vat'); nc.datCongCu('mo-hinh'); });
  // Thu gọn / mở bảng thuộc tính (nhớ trên máy). X3: bảng nằm bên phải -> » thu gọn, « mở.
  const trai = hoi('#trai');
  const thuGon = (v: boolean) => { trai.classList.toggle('thu-gon', v); try { kho?.setItem('ban-do-3d.studio-thu-gon', v ? '1' : '0'); } catch { /* riêng tư */ } requestAnimationFrame(() => nc.kn.coGian()); };
  const nutThuGon = tao('button', { type: 'button', lop: 'nut-thu-gon', title: 'Thu gọn / mở bảng thuộc tính', textContent: '»' });
  nutThuGon.addEventListener('click', () => { thuGon(!trai.classList.contains('thu-gon')); nutThuGon.textContent = trai.classList.contains('thu-gon') ? '«' : '»'; });
  trai.prepend(nutThuGon);
  try { if (kho?.getItem('ban-do-3d.studio-thu-gon') === '1') { thuGon(true); nutThuGon.textContent = '«'; } } catch { /* riêng tư */ }
  // Kéo thả một ô mẫu từ thư viện vào khung 3D = đặt mô hình tại chỗ thả.
  nc.ve.domElement.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('text/x-mau')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  nc.ve.domElement.addEventListener('drop', (e) => {
    const ma = e.dataTransfer?.getData('text/x-mau');
    if (!ma) return;
    e.preventDefault();
    const p = nc.diemDat(e.clientX, e.clientY);
    if (!p) { nc.bao('Thả lên mặt đất trong vùng bản đồ.'); return; }
    const kq = TS.themMoHinh(nc.ds, ma, p.x, p.z);
    nc.apLenh(kq.ds);
    void nc.veThem().then(() => { nc.datCongCu('chon'); nc.datChon({ kieu: 'tao', id: kq.id }); });
    nc.bao(`Đã đặt "${thuVien.tenCua(ma)}" - kéo tay cầm để dời / xoay.`);
  });
  return { thuVien, apLop, ribbon };
};
