/**
 * ST6 (13/11/2026) - TRANG QUẢN TRỊ NPC / CÂU HỎI / VĂN BẢN LUẬT (thẻ con của "Nội dung trò chơi": `/noi-dung/npc`, `/noi-dung/cau-hoi`,
 * `/noi-dung/luat`, `/noi-dung/cho-duyet`). Lõi `src/loi/npc-studio.ts`, tuyến `workers/api/src/noi-dung-studio.ts`.
 *
 * - NPC: tên, vai, tạo hình (hồ sơ nhân vật v2 - cùng bộ dựng người chơi / người qua lại), luật gắn, TRÌNH SOẠN CÂY HỘI THOẠI (nút câu
 *   nói / câu hỏi / rẽ nhánh, kiểm vòng + mồ côi ngay khi gõ), "Chơi thử NPC". Vị trí / hướng đặt trong World Editor (nút "Đặt trong
 *   World Editor" mở `/studio?npc=<mã>`).
 * - Câu hỏi: soạn + nhập / xuất CSV thẳng D1 (bỏ bản nháp localStorage cũ của World Editor).
 * - Mọi bản ghi đi qua quy trình duyệt; "Xuất bản" / "Gỡ" ghi ngay vào gói nội dung (trò chơi nhận sau tối đa 5 phút).
 */
import {
  HANH_DONG, kiemCayThoai, loaiNut, NHAN_HANH_DONG, NHAN_LOAI_NUT, NHAN_TRANG_THAI, NHAN_VAI_NPC, nhanChuDe, TRAN,
  type HangDuyet, type NpcNhap,
} from '../loi/npc-studio';
import { COT_CSV, NHAN_CHU_DE, xuatCsvCauHoi, type CauHoi, type HanhDong, type NutThoai, type VanBanLuat } from '../loi/noi-dung';
import { MAU_AO, MAU_DA, NHAN_DANG, NHAN_GIOI_TINH, NHAN_TOC, NHAN_TRANG_PHUC, type GioiTinh } from '../loi/nhan-vat';
import { chuanHoaV2, NHAN_BIEU_CAM, TOC_THEO_GIOI, type HoSoV2 } from '../loi/nhan-vat-v2';
import { hoSoNpc } from '../loi/nhan-vat-npc';
import { ngayHienThi } from '../loi/gia-dich-vu';
import { moChoiThu } from './choi-thu-npc';

export interface PhuThuocNd {
  api: <T>(duong: string, phuongThuc?: string, than?: unknown) => Promise<T>;
  moHop: (tieuDe: string, than: HTMLElement, luu: (f: HTMLFormElement) => Promise<void>, nhanLuu?: string) => void;
  thongBao: (chu: string, loi?: boolean) => void;
  bang: (cot: string[], dong: Array<Array<Node | string>>) => HTMLElement;
  kpi: (ds: Array<[nhan: string, gt: number | string, mau?: 'xanh' | 'do' | 'vang']>) => HTMLElement;
  veLai: () => Promise<void>;
}
type Hang<T> = HangDuyet<T> & { id: string; hanhDong: HanhDong[] };
interface DuNd {
  homNay: string; toi: { email: string; vaiTro: string[]; sua: boolean; suaLuat: boolean; xuatBan: boolean };
  luat: VanBanLuat[]; cauHoi: Array<Hang<CauHoi>>; npc: Array<Hang<NpcNhap>>;
  goi: { bam: string; luc: string; nguoi: string } | null;
}

const tao = <K extends keyof HTMLElementTagNameMap>(the: K, o: Partial<HTMLElementTagNameMap[K]> & { lop?: string } = {}, ...con: Array<Node | string | null | false>): HTMLElementTagNameMap[K] => {
  const { lop, ...tt } = o;
  const e = Object.assign(document.createElement(the), tt);
  if (lop) e.className = lop;
  for (const c of con) if (c !== null && c !== false) e.append(c);
  return e;
};
const nut = (nhan: string, bam: () => void, lop = '') => { const b = tao('button', { type: 'button', textContent: nhan, lop }); b.addEventListener('click', bam); return b; };
const o = (nhan: string, gt: string, doi: (v: string) => void, them: Partial<HTMLInputElement> = {}) => {
  const i = tao('input', { value: gt, ...them }); i.addEventListener('input', () => doi(i.value));
  return tao('label', {}, nhan, i);
};
const vung = (nhan: string, gt: string, doi: (v: string) => void, them: Partial<HTMLTextAreaElement> = {}) => {
  const i = tao('textarea', { value: gt, rows: 3, ...them }); i.addEventListener('input', () => doi(i.value));
  return tao('label', {}, nhan, i);
};
const chon = (nhan: string, gt: string, ds: Record<string, string> | Array<[string, string]>, doi: (v: string) => void, id?: string) => {
  const s = tao('select', id ? { id } : {});
  for (const [k, v] of Array.isArray(ds) ? ds : Object.entries(ds)) s.append(tao('option', { value: k, textContent: v, selected: k === gt }));
  s.addEventListener('change', () => doi(s.value));
  return tao('label', {}, nhan, s);
};
/** Danh sách ô tick chọn nhiều mã. */
const tichNhieu = (nhan: string, ds: Array<[string, string]>, gt: readonly string[], doi: (v: string[]) => void, rong: string) => {
  const chonDs = new Set(gt);
  const khung = tao('fieldset', { lop: 'nd-tich' }, tao('legend', { textContent: nhan }));
  if (!ds.length) khung.append(tao('p', { lop: 'tam', textContent: rong }));
  for (const [ma, ten] of ds) {
    const i = tao('input', { type: 'checkbox', checked: chonDs.has(ma), value: ma });
    i.addEventListener('change', () => { if (i.checked) chonDs.add(ma); else chonDs.delete(ma); doi([...chonDs]); });
    khung.append(tao('label', { lop: 'dong' }, i, ten));
  }
  return khung;
};
const nhanTt = (h: Pick<HangDuyet<unknown>, 'trangThai' | 'banXuatBan' | 'phienBan' | 'phienBanXuatBan'>) => tao('span', {},
  tao('span', { lop: `nhan${h.trangThai === 'xuat-ban' ? ' xanh' : h.trangThai === 'soan' || h.trangThai === 'luu-tru' ? '' : ' vang'}`, textContent: `${NHAN_TRANG_THAI[h.trangThai]} · bản ${h.phienBan}` }),
  h.banXuatBan && h.trangThai !== 'xuat-ban' ? tao('span', { lop: 'nhan xanh', textContent: `Đang chạy bản ${h.phienBanXuatBan}` }) : '');
const ganNhat = (h: HangDuyet<unknown>) => { const x = h.lichSu[h.lichSu.length - 1]; return x ? `${x.hanhDong} · ${x.nguoi} · ${ngayHienThi(x.luc)}${x.ghiChu ? ` · "${x.ghiChu}"` : ''}` : ''; };

/** Nút hành động duyệt của một bản ghi (máy chủ trả sẵn danh sách hành động vai mình làm được). */
const nutDuyet = (d: PhuThuocNd, loai: 'npc' | 'cau-hoi', h: Hang<unknown>, ten: string) => tao('span', { lop: 'hang' }, ...h.hanhDong.map((hd) => nut(NHAN_HANH_DONG[hd], () => {
  let ghiChu = '';
  const than = tao('div', {},
    tao('p', { textContent: `${NHAN_HANH_DONG[hd]}: "${ten}" (bản ${h.phienBan}).${hd === 'xuat-ban' ? ' Người chơi thấy sau tối đa 5 phút.' : hd === 'go' ? ' Bản đang chạy rời khỏi trò chơi; bản nháp vẫn giữ.' : ''}` }),
    vung(hd === 'tra-lai' ? 'Lý do trả lại *' : 'Ghi chú (tùy chọn)', '', (v) => { ghiChu = v; }, { maxLength: 300, id: 'nd-ghi-chu' }));
  d.moHop(NHAN_HANH_DONG[hd], than, async () => {
    if (hd === 'tra-lai' && !ghiChu.trim()) throw new Error('Ghi lý do trả lại để người soạn biết sửa gì.');
    const r = await d.api<{ goi: { canhBao: string[] } | null }>(`noi-dung/${loai}/${encodeURIComponent(h.id)}/hanh-dong`, 'POST', { hanhDong: hd, ghiChu });
    if (r.goi?.canhBao.length) d.thongBao(`Đã ghi gói nội dung. Cảnh báo: ${r.goi.canhBao.join(' ')}`);
    await d.veLai();
  }, NHAN_HANH_DONG[hd]);
}, hd === 'go' ? 'nguy' : hd === 'xuat-ban' ? 'chinh' : '')));

// ------------------------------------------------------------------------------------------------ tạo hình
const veTaoHinh = (gt: HoSoV2, doi: (h: HoSoV2) => void): HTMLElement => {
  let h = gt;
  const khung = tao('fieldset', { lop: 'nd-tao-hinh', id: 'nd-tao-hinh' });
  const ve = () => {
    const dat = (k: keyof HoSoV2, v: unknown) => { h = chuanHoaV2({ ...h, [k]: v }); doi(h); ve(); };
    const mau = (ds: readonly string[], cs: number, k: keyof HoSoV2, nhan: string) => tao('fieldset', { lop: 'nd-mau' }, tao('legend', { textContent: nhan }),
      ...ds.map((m, i) => { const b = nut('', () => dat(k, i)); b.style.background = m; b.title = `${nhan} ${i + 1}`; b.setAttribute('aria-label', `${nhan} ${i + 1}`); b.setAttribute('aria-pressed', String(i === cs)); return b; }));
    khung.replaceChildren(
      tao('legend', { textContent: 'Tạo hình (hồ sơ nhân vật v2)' }),
      chon('Giới tính', h.gioiTinh, NHAN_GIOI_TINH, (v) => dat('gioiTinh', v)),
      chon('Dáng', h.dang, NHAN_DANG, (v) => dat('dang', v)),
      o('Chiều cao (m, 1,50 - 1,85)', String(h.cao), (v) => { const n = Number(v.replace(',', '.')); if (Number.isFinite(n)) { h = chuanHoaV2({ ...h, cao: n }); doi(h); } }, { inputMode: 'decimal' }),
      chon('Kiểu tóc', h.toc, TOC_THEO_GIOI[h.gioiTinh as GioiTinh].map((t): [string, string] => [t, NHAN_TOC[t]]), (v) => dat('toc', v)),
      chon('Trang phục (công an luôn mặc sắc phục trong trò chơi)', h.trangPhuc, NHAN_TRANG_PHUC, (v) => dat('trangPhuc', v)),
      chon('Biểu cảm', h.bieuCam, NHAN_BIEU_CAM, (v) => dat('bieuCam', v)),
      mau(MAU_DA, h.da, 'da', 'Màu da'), mau(MAU_AO, h.mauAo, 'mauAo', 'Màu áo'),
      nut('Ngẫu nhiên', () => { h = hoSoNpc(Math.floor(Math.random() * 997), Math.floor(Math.random() * 9)); doi(h); ve(); }),
    );
  };
  ve();
  return khung;
};

// ------------------------------------------------------------------------------------------------ trình soạn cây hội thoại
const veCayThoai = (gt: NutThoai[], cauHoi: Array<Hang<CauHoi>>, doi: (t: NutThoai[]) => void): HTMLElement => {
  const ds: NutThoai[] = gt.length ? structuredClone(gt) : [{ id: 'chao', chu: '', tiep: [] }];
  const khung = tao('div', { lop: 'nd-cay', id: 'nd-cay' });
  const kq = tao('div', { lop: 'nd-kiem', role: 'status', id: 'nd-kiem' });
  const coCau = new Set(cauHoi.map((c) => c.id));
  const kiem = () => {
    doi(ds);
    const k = kiemCayThoai(ds, coCau);
    kq.replaceChildren(
      k.loi.length ? tao('div', {}, ...k.loi.map((l) => tao('p', { lop: 'nhan do', textContent: l }))) : tao('p', { lop: 'nhan xanh', textContent: 'Cây hội thoại hợp lệ.' }),
      ...k.canhBao.map((l) => tao('p', { lop: 'tam', textContent: l })),
    );
  };
  const maMoi = () => { let i = ds.length + 1; while (ds.some((n) => n.id === `n${i}`)) i += 1; return `n${i}`; };
  const ve = () => {
    khung.replaceChildren();
    ds.forEach((n, i) => {
      const fs = tao('fieldset', { lop: 'nd-nut', id: `nd-nut-${n.id}` });
      const nhan = tao('legend', { textContent: `${i === 0 ? 'Gốc · ' : ''}${n.id} · ${NHAN_LOAI_NUT[loaiNut(n)]}` });
      const capNhan = () => { nhan.textContent = `${i === 0 ? 'Gốc · ' : ''}${n.id} · ${NHAN_LOAI_NUT[loaiNut(n)]}`; kiem(); };
      fs.append(nhan, vung('Lời NPC nói *', n.chu, (v) => { n.chu = v; kiem(); }, { maxLength: TRAN.chu, id: `nd-chu-${n.id}` }));
      fs.append(tichNhieu(`Câu hỏi hỏi người chơi ở nút này (tối đa ${TRAN.cauHoiMoiNut})`, cauHoi.map((c) => [c.id, `${c.id} - ${c.noiDung.cauHoi.slice(0, 70)}`]), n.cauHoiIds ?? [],
        (v) => { if (v.length) n.cauHoiIds = v.slice(0, TRAN.cauHoiMoiNut); else delete n.cauHoiIds; capNhan(); }, 'Chưa có câu hỏi - soạn ở thẻ "Câu hỏi".'));
      const dsLc = tao('div', { lop: 'nd-lua-chon' });
      n.tiep.forEach((t, k) => {
        const den = tao('select', { id: `nd-den-${n.id}-${k}` });
        den.setAttribute('aria-label', `Lựa chọn ${k + 1} dẫn tới nút`);
        for (const m of ds) den.append(tao('option', { value: m.id, textContent: m.id, selected: m.id === t.den }));
        if (!ds.some((m) => m.id === t.den)) den.append(tao('option', { value: t.den, textContent: `${t.den || '(chưa chọn)'} - không có`, selected: true }));
        den.addEventListener('change', () => { t.den = den.value; kiem(); });
        const nhanLc = tao('input', { value: t.nhan, maxLength: TRAN.nhan, id: `nd-lc-${n.id}-${k}`, placeholder: 'Người chơi chọn...' });
        nhanLc.setAttribute('aria-label', `Chữ lựa chọn ${k + 1}`);
        nhanLc.addEventListener('input', () => { t.nhan = nhanLc.value; kiem(); });
        dsLc.append(tao('div', { lop: 'hang' }, nhanLc, tao('span', { textContent: '->' }), den, nut('Bỏ', () => { n.tiep.splice(k, 1); ve(); kiem(); }, 'nho')));
      });
      fs.append(tao('span', { textContent: n.tiep.length ? 'Lựa chọn của người chơi' : 'Không có lựa chọn = nút kết thúc (nút "Tạm biệt").' }), dsLc,
        tao('div', { lop: 'hang' },
          n.tiep.length < TRAN.tiep && ds.length < TRAN.nut ? nut('Thêm lựa chọn -> nút mới', () => { const id = maMoi(); ds.push({ id, chu: '', tiep: [] }); n.tiep.push({ nhan: '', den: id }); ve(); kiem(); }) : null,
          n.tiep.length < TRAN.tiep && ds.length > 1 ? nut('Thêm lựa chọn -> nút có sẵn', () => { n.tiep.push({ nhan: '', den: ds[0].id }); ve(); kiem(); }) : null,
          i > 0 ? nut('Xóa nút', () => { ds.splice(i, 1); for (const m of ds) m.tiep = m.tiep.filter((t) => t.den !== n.id); ve(); kiem(); }, 'nguy') : null));
      khung.append(fs);
    });
    if (ds.length < TRAN.nut) khung.append(nut('Thêm nút rời', () => { ds.push({ id: maMoi(), chu: '', tiep: [] }); ve(); kiem(); }));
  };
  ve(); kiem();
  return tao('div', {}, tao('h3', { textContent: 'Cây hội thoại' }), tao('p', { lop: 'tam', textContent: 'Nút đầu là gốc (lời chào). Nút có câu hỏi: hỏi xong mới hiện lựa chọn. Rẽ nhánh = nhiều lựa chọn.' }), kq, khung);
};

// ------------------------------------------------------------------------------------------------ trang
export const veTrangNd = async (khung: HTMLElement, d: PhuThuocNd, con: string): Promise<void> => {
  const du = await d.api<DuNd>('noi-dung');
  const dsLuat: Array<[string, string]> = du.luat.map((l) => [l.id, `${l.soHieu}${l.dieuKhoan ? `, ${l.dieuKhoan}` : ''}${l.hieuLucDen && l.hieuLucDen < du.homNay ? ' (HẾT HIỆU LỰC)' : ''}`]);
  const ghiChu = tao('p', { lop: 'tam', textContent: `Quy trình: Đang soạn -> Gửi duyệt -> Duyệt (người khác người soạn) -> nội dung gắn luật phải Thẩm định pháp lý -> Xuất bản (vào gói, người chơi thấy sau tối đa 5 phút). Sửa bản đang chạy tạo bản nháp mới, bản đang chạy giữ tới lần xuất bản sau.${du.goi ? ` Gói hiện tại: ${ngayHienThi(du.goi.luc.slice(0, 10))}, ${du.goi.nguoi}.` : ''}` });
  if (con === 'luat') return veLuat(khung, d, du, ghiChu);
  if (con === 'cau-hoi') return veCauHoi(khung, d, du, dsLuat, ghiChu);
  if (con === 'cho-duyet') return veChoDuyet(khung, d, du);

  // ---- NPC
  const moForm = (h: Hang<NpcNhap> | null) => {
    const n: NpcNhap = h ? structuredClone(h.noiDung) : { ten: '', vai: 'huong-dan-vien', x: null, z: null, huong: 0, hoSo: hoSoNpc(Math.floor(Math.random() * 997), 3), thoai: [], luatIds: [] };
    const than = tao('div', { lop: 'nd-form' },
      o('Tên NPC *', n.ten, (v) => { n.ten = v; }, { maxLength: TRAN.ten, id: 'nd-ten', required: true }),
      chon('Vai', n.vai, NHAN_VAI_NPC, (v) => { n.vai = v as NpcNhap['vai']; }, 'nd-vai'),
      tao('p', { lop: 'tam', textContent: n.x === null ? 'Vị trí: chưa đặt - lưu rồi bấm "Đặt trong World Editor".' : `Vị trí cảnh: x ${n.x}, z ${n.z}, hướng ${Math.round((n.huong * 180) / Math.PI)} độ (dời / xoay trong World Editor).` }),
      veTaoHinh(n.hoSo, (v) => { n.hoSo = v; }),
      tichNhieu('Văn bản luật NPC trích dẫn (gắn luật = phải thẩm định pháp lý)', dsLuat, n.luatIds, (v) => { n.luatIds = v; }, 'Thư viện luật trống.'),
      veCayThoai(n.thoai, du.cauHoi, (t) => { n.thoai = t; }),
      tao('div', { lop: 'hang' }, nut('Chơi thử NPC', () => void moChoiThu({ ...n, id: h?.id ?? 'npc-thu' }, du.cauHoi.map((c) => ({ ...c.noiDung, id: c.id })), du.luat, d.thongBao), 'chinh')),
    );
    d.moHop(h ? `Sửa NPC: ${h.noiDung.ten}` : 'Thêm NPC', than, async () => {
      if (!n.ten.trim()) throw new Error('Nhập tên NPC.');
      const r = await d.api<{ id: string }>(h ? `noi-dung/npc/${h.id}` : 'noi-dung/npc', h ? 'PUT' : 'POST', n);
      if (!h) d.thongBao(`Đã tạo NPC ${r.id} - bấm "Đặt trong World Editor" để đặt vị trí.`);
      await d.veLai();
    });
  };
  const ds = du.npc;
  khung.append(
    d.kpi([['NPC', ds.length], ['Đang chạy', ds.filter((h) => h.banXuatBan).length, 'xanh'], ['Chờ duyệt / thẩm định', ds.filter((h) => h.trangThai === 'cho-duyet' || h.trangThai === 'cho-tham-dinh').length, 'vang'], ['Chưa đặt vị trí', ds.filter((h) => h.noiDung.x === null).length]]),
    tao('div', { lop: 'hang' }, tao('h2', { textContent: `NPC (${ds.length})` }), du.toi.sua ? nut('Thêm NPC', () => moForm(null)) : null),
    ghiChu,
    d.bang(['Tên', 'Vai', 'Hội thoại', 'Vị trí', 'Trạng thái', 'Gần nhất', ''], ds.map((h) => {
      const k = kiemCayThoai(h.noiDung.thoai, new Set(du.cauHoi.map((c) => c.id)));
      return [
        tao('span', { textContent: h.noiDung.ten, title: h.id }), NHAN_VAI_NPC[h.noiDung.vai] ?? h.noiDung.vai,
        tao('span', { lop: k.loi.length ? 'nhan do' : '', textContent: `${h.noiDung.thoai.length} nút${k.loi.length ? `, ${k.loi.length} lỗi` : ''}` }),
        h.noiDung.x === null ? tao('span', { lop: 'nhan vang', textContent: 'Chưa đặt' }) : `${h.noiDung.x}, ${h.noiDung.z}`,
        nhanTt(h), ganNhat(h),
        tao('div', { lop: 'hang' },
          du.toi.sua ? nut('Sửa', () => moForm(h)) : nut('Xem', () => moForm(h)),
          tao('a', { href: `/studio?npc=${encodeURIComponent(h.id)}`, textContent: h.noiDung.x === null ? 'Đặt trong World Editor' : 'Xem trong World Editor', lop: 'nut-lien-ket' }),
          nut('Chơi thử', () => void moChoiThu({ ...h.noiDung, id: h.id }, du.cauHoi.map((c) => ({ ...c.noiDung, id: c.id })), du.luat, d.thongBao)),
          nutDuyet(d, 'npc', h, h.noiDung.ten),
          du.toi.sua && !h.banXuatBan ? nut('Xóa', () => d.moHop('Xóa NPC', tao('p', { textContent: `Xóa NPC "${h.noiDung.ten}"?` }), async () => { await d.api(`noi-dung/npc/${h.id}`, 'DELETE', {}); await d.veLai(); }, 'Xóa'), 'nguy') : null),
      ];
    })),
  );
};

const veCauHoi = (khung: HTMLElement, d: PhuThuocNd, du: DuNd, dsLuat: Array<[string, string]>, ghiChu: HTMLElement) => {
  const moForm = (h: Hang<CauHoi> | null) => {
    const c: CauHoi = h ? { ...structuredClone(h.noiDung), id: h.id } : { id: '', chuDe: 'ttatgt', doKho: 1, cauHoi: '', luaChon: ['', '', '', ''], dapAn: 0, giaiThich: '', luatIds: [] };
    const lc = [0, 1, 2, 3, 4, 5].map((i) => c.luaChon[i] ?? '');
    const than = tao('div', { lop: 'nd-form' },
      h ? tao('p', { lop: 'tam', textContent: `Mã: ${h.id}` }) : o('Mã câu hỏi * (chữ thường không dấu, số, gạch nối)', '', (v) => { c.id = v.trim(); }, { id: 'nd-ma-cau', maxLength: 64, required: true }),
      chon('Chủ đề', c.chuDe, NHAN_CHU_DE, (v) => { c.chuDe = v as CauHoi['chuDe']; }),
      chon('Độ khó', String(c.doKho), { 1: 'Dễ (10 điểm)', 2: 'Vừa (20 điểm)', 3: 'Khó (30 điểm)' }, (v) => { c.doKho = Number(v) as 1; }),
      vung('Câu hỏi *', c.cauHoi, (v) => { c.cauHoi = v; }, { maxLength: 500, id: 'nd-cau' }),
      ...lc.map((v, i) => o(`Lựa chọn ${'ABCDEF'[i]}${i < 2 ? ' *' : ''}`, v, (x) => { lc[i] = x; }, { maxLength: 200, id: `nd-lc-${i}` })),
      chon('Đáp án đúng', String(c.dapAn), lc.map((_, i): [string, string] => [String(i), 'ABCDEF'[i]]), (v) => { c.dapAn = Number(v); }, 'nd-dap-an'),
      vung('Giải thích (hiện sau khi trả lời) *', c.giaiThich, (v) => { c.giaiThich = v; }, { maxLength: 1000 }),
      tichNhieu('Văn bản luật trích dẫn (gắn luật = phải thẩm định pháp lý)', dsLuat, c.luatIds, (v) => { c.luatIds = v; }, 'Thư viện luật trống.'),
    );
    d.moHop(h ? `Sửa câu hỏi ${h.id}` : 'Thêm câu hỏi', than, async () => {
      // Lựa chọn trống bị bỏ, đáp án dời theo.
      const giu = lc.map((x, i) => [x.trim(), i] as const).filter(([x]) => x);
      const than2 = { ...c, luaChon: giu.map(([x]) => x), dapAn: giu.findIndex(([, i]) => i === c.dapAn) };
      await d.api(h ? `noi-dung/cau-hoi/${h.id}` : 'noi-dung/cau-hoi', h ? 'PUT' : 'POST', than2);
      await d.veLai();
    });
  };
  const nhapCsv = () => {
    const vb = tao('textarea', { rows: 8, spellcheck: false, id: 'nd-csv' });
    const tep = tao('input', { type: 'file', accept: '.csv,text/csv' });
    tep.addEventListener('change', async () => { const f = tep.files?.[0]; if (f) vb.value = await f.text(); });
    d.moHop('Nhập câu hỏi từ CSV', tao('div', {}, tao('p', { lop: 'tam', textContent: `Cột: ${COT_CSV.join(', ')}. Mã đã có = sửa bản nháp (về "Đang soạn"). Dòng lỗi bị bỏ, báo đúng số dòng.` }), tao('label', {}, 'Tệp CSV', tep), tao('label', {}, 'Hoặc dán nội dung', vb)), async () => {
      const r = await d.api<{ them: number; sua: number; loi: Array<{ dong: number; loi: string }> }>('noi-dung/cau-hoi/nhap-csv', 'POST', { csv: vb.value });
      d.thongBao(`Thêm ${r.them}, sửa ${r.sua} câu.${r.loi.length ? ` Bỏ ${r.loi.length} dòng lỗi: ${r.loi.slice(0, 5).map((l) => `dòng ${l.dong}: ${l.loi}`).join('; ')}` : ''}`, r.loi.length > 0);
      await d.veLai();
    }, 'Nhập');
  };
  const taiCsv = () => {
    const a = tao('a', { href: URL.createObjectURL(new Blob([`﻿${xuatCsvCauHoi(du.cauHoi.map((h) => ({ ...h.noiDung, id: h.id })))}`], { type: 'text/csv;charset=utf-8' })), download: 'cau-hoi.csv' });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const ds = du.cauHoi;
  const npcDung = (id: string) => du.npc.filter((n) => n.noiDung.thoai.some((t) => t.cauHoiIds?.includes(id))).map((n) => n.noiDung.ten);
  khung.append(
    d.kpi([['Câu hỏi', ds.length], ['Đang chạy', ds.filter((h) => h.banXuatBan).length, 'xanh'], ['Chờ duyệt / thẩm định', ds.filter((h) => h.trangThai === 'cho-duyet' || h.trangThai === 'cho-tham-dinh').length, 'vang'], ['Gắn luật', ds.filter((h) => h.noiDung.luatIds.length).length]]),
    tao('div', { lop: 'hang' }, tao('h2', { textContent: `Câu hỏi (${ds.length})` }), du.toi.sua ? nut('Thêm câu hỏi', () => moForm(null)) : null, du.toi.sua ? nut('Nhập CSV', nhapCsv) : null, nut('Tải CSV', taiCsv)),
    ghiChu,
    d.bang(['Mã', 'Chủ đề', 'Khó', 'Câu hỏi', 'NPC dùng', 'Trạng thái', 'Gần nhất', ''], ds.map((h) => [
      h.id, nhanChuDe(h.noiDung.chuDe), String(h.noiDung.doKho), h.noiDung.cauHoi, npcDung(h.id).join(', '), nhanTt(h), ganNhat(h),
      tao('div', { lop: 'hang' },
        du.toi.sua ? nut('Sửa', () => moForm(h)) : null,
        nutDuyet(d, 'cau-hoi', h, h.id),
        du.toi.sua && !h.banXuatBan ? nut('Xóa', () => d.moHop('Xóa câu hỏi', tao('p', { textContent: `Xóa câu hỏi "${h.id}"?` }), async () => { await d.api(`noi-dung/cau-hoi/${h.id}`, 'DELETE', {}); await d.veLai(); }, 'Xóa'), 'nguy') : null),
    ])),
  );
};

const veLuat = (khung: HTMLElement, d: PhuThuocNd, du: DuNd, ghiChu: HTMLElement) => {
  const moForm = (l: VanBanLuat | null) => {
    const v: VanBanLuat = l ? { ...l } : { id: '', soHieu: '', ten: '', dieuKhoan: '', trich: '', hieuLucTu: du.homNay, hieuLucDen: null, nguon: 'https://' };
    const than = tao('div', { lop: 'nd-form' },
      l ? tao('p', { lop: 'tam', textContent: `Mã: ${l.id}` }) : o('Mã văn bản * (vd nd168-2024-d7k1)', '', (x) => { v.id = x.trim(); }, { maxLength: 64, id: 'nd-ma-luat', required: true }),
      o('Số hiệu * (vd 168/2024/NĐ-CP)', v.soHieu, (x) => { v.soHieu = x; }, { maxLength: 60, id: 'nd-so-hieu' }),
      o('Tên văn bản *', v.ten, (x) => { v.ten = x; }, { maxLength: 300 }),
      o('Điều / khoản / điểm', v.dieuKhoan, (x) => { v.dieuKhoan = x; }, { maxLength: 120 }),
      vung('Trích nguyên văn đoạn áp dụng *', v.trich, (x) => { v.trich = x; }, { maxLength: 2000, rows: 5 }),
      o('Có hiệu lực từ *', v.hieuLucTu, (x) => { v.hieuLucTu = x; }, { type: 'date' }),
      o('Hết hiệu lực (trống = còn hiệu lực)', v.hieuLucDen ?? '', (x) => { v.hieuLucDen = x || null; }, { type: 'date' }),
      o('Nguồn chính thức (http/https) *', v.nguon, (x) => { v.nguon = x; }, { maxLength: 500, type: 'url' }),
    );
    d.moHop(l ? `Sửa văn bản ${l.soHieu}` : 'Thêm văn bản luật', than, async () => {
      await d.api(l ? `noi-dung/luat/${l.id}` : 'noi-dung/luat', l ? 'PUT' : 'POST', v);
      await d.veLai();
    });
  };
  const dung = (id: string) => du.cauHoi.filter((h) => h.noiDung.luatIds.includes(id)).length + du.npc.filter((h) => h.noiDung.luatIds.includes(id)).length;
  khung.append(
    tao('div', { lop: 'hang' }, tao('h2', { textContent: `Văn bản luật (${du.luat.length})` }), du.toi.suaLuat ? nut('Thêm văn bản', () => moForm(null)) : null),
    tao('p', { lop: 'tam', textContent: du.toi.suaLuat ? 'Chỉ Quản trị / Thẩm định pháp lý sửa thư viện. Văn bản hết hiệu lực chặn xuất bản nội dung gắn nó.' : 'Chỉ xem - thư viện do Thẩm định pháp lý quản lý.' }),
    ghiChu,
    d.bang(['Số hiệu', 'Tên', 'Điều khoản', 'Hiệu lực', 'Nội dung gắn', ''], du.luat.map((l) => [
      tao('a', { href: l.nguon, textContent: l.soHieu, target: '_blank', rel: 'noopener noreferrer' }), l.ten, l.dieuKhoan,
      tao('span', { lop: l.hieuLucDen && l.hieuLucDen < du.homNay ? 'nhan do' : '', textContent: `${ngayHienThi(l.hieuLucTu)} - ${l.hieuLucDen ? ngayHienThi(l.hieuLucDen) : 'nay'}` }),
      String(dung(l.id)),
      du.toi.suaLuat ? tao('div', { lop: 'hang' }, nut('Sửa', () => moForm(l)),
        nut('Xóa', () => d.moHop('Xóa văn bản', tao('p', { textContent: `Xóa "${l.soHieu}"?` }), async () => { await d.api(`noi-dung/luat/${l.id}`, 'DELETE', {}); await d.veLai(); }, 'Xóa'), 'nguy')) : '',
    ])),
  );
};

interface XemTruoc { hienTai: { bam: string; luc: string; nguoi: string } | null; dem: { cauHoi: number; npc: number; luat: number }; so: Record<'cauHoi' | 'npc' | 'luat', { them: number; bo: number; doi: number }>; canhBao: string[] }
const veChoDuyet = async (khung: HTMLElement, d: PhuThuocNd, du: DuNd) => {
  const x = await d.api<XemTruoc>('noi-dung/xuat-ban');
  const dong = [
    ...du.npc.map((h) => ({ loai: 'npc' as const, h: h as Hang<unknown>, ten: h.noiDung.ten })),
    ...du.cauHoi.map((h) => ({ loai: 'cau-hoi' as const, h: h as Hang<unknown>, ten: `${h.id}: ${h.noiDung.cauHoi.slice(0, 60)}` })),
  ].filter((r) => r.h.trangThai === 'cho-duyet' || r.h.trangThai === 'cho-tham-dinh' || r.h.trangThai === 'da-duyet');
  const cuaToi = dong.filter((r) => r.h.hanhDong.some((hd) => hd !== 'tra-lai' && hd !== 'go'));
  const NHAN = { npc: 'NPC', cauHoi: 'Câu hỏi', luat: 'Văn bản luật' } as const;
  const coDoi = Object.values(x.so).some((s) => s.them || s.bo || s.doi);
  khung.append(
    d.kpi([['Chờ xử lý', dong.length, dong.length ? 'vang' : 'xanh'], ['Phần của bạn', cuaToi.length, cuaToi.length ? 'vang' : undefined], ['NPC trong gói', x.dem.npc], ['Câu hỏi trong gói', x.dem.cauHoi]]),
    tao('h2', { textContent: 'Chờ duyệt / thẩm định / xuất bản' }),
    tao('p', { lop: 'tam', textContent: `Vai của bạn: ${du.toi.vaiTro.join(', ')}. Không ai duyệt / thẩm định nội dung do chính mình soạn.` }),
    dong.length ? d.bang(['Loại', 'Nội dung', 'Trạng thái', 'Người soạn', 'Gần nhất', ''], dong.map((r) => [
      r.loai === 'npc' ? 'NPC' : 'Câu hỏi', r.ten, nhanTt(r.h), r.h.nguoiSoan, ganNhat(r.h), nutDuyet(d, r.loai, r.h, r.ten),
    ])) : tao('p', { lop: 'tam', textContent: 'Không có gì đang chờ.' }),
    tao('h3', { textContent: 'Gói nội dung đang phục vụ' }),
    tao('p', { lop: 'tam', textContent: `${x.hienTai ? `Xuất bản ${x.hienTai.luc} bởi ${x.hienTai.nguoi}.` : 'Chưa có gói.'} Xuất bản / gỡ từng bản ghi tự ghi gói. Dời NPC trong World Editor hoặc sửa văn bản luật thì cần "Xuất bản lại gói" để người chơi thấy.` }),
    d.bang(['Loại', 'Thêm', 'Bỏ', 'Đổi'], (Object.keys(NHAN) as Array<keyof typeof NHAN>).map((k) => [NHAN[k], String(x.so[k].them), String(x.so[k].bo), String(x.so[k].doi)])),
    ...x.canhBao.map((l) => tao('p', { lop: 'nhan vang', textContent: l })),
    du.toi.xuatBan ? tao('div', { lop: 'hang cuoi' }, nut(coDoi ? 'Xuất bản lại gói' : 'Gói đã khớp - xuất bản lại', () => d.moHop('Xuất bản lại gói nội dung', tao('p', { textContent: 'Dựng lại gói từ mọi bản đang chạy (giữ phần tài sản & nhiệm vụ).' }), async () => {
      await d.api('noi-dung/xuat-ban', 'POST', {}); await d.veLai();
    }, 'Xuất bản'), coDoi ? 'chinh' : '')) : tao('p', { lop: 'tam', textContent: 'Cần vai Quản trị / Xuất bản để xuất bản lại gói.' }),
  );
};

/** Hành động hiển thị theo thứ tự cố định (dùng ở bài thử). */
export const THU_TU_HANH_DONG = HANH_DONG;
