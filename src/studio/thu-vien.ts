/**
 * THƯ VIỆN TÀI NGUYÊN của studio (đợt 9 Q12 = đợt 8 P9, Y9, Y12 thẻ phân loại, W4.3) - bảng trái của công cụ "Mô hình":
 *   - thẻ NHÓM (Nhà / Công trình công cộng / Thực vật / Hàng rào / Phương tiện / Người / Biển báo / Đèn / Tiện ích / Tùy chỉnh) + ô tìm +
 *     lọc theo thẻ; mỗi mẫu một ô có ẢNH XEM TRƯỚC (dựng sẵn: chụp tại máy, nhớ theo mã băm tệp; nhập: ảnh trên R2), số tam giác,
 *     số bản đang đặt; KÉO THẢ ô vào khung 3D để đặt (hoặc chọn ô rồi bấm mặt đất như cũ).
 *   - các BẢN ĐÃ ĐẶT của mẫu đang chọn (bay tới / chọn để sửa).
 *   - NHẬP mô hình (GLB / glTF / OBJ + MTL / FBX / DAE) -> báo cáo tối ưu -> tải lên; SỬA tên / nhóm / thẻ / tỉ lệ, PHIÊN BẢN mới, ẨN
 *     (cảnh báo nơi đang dùng). Dung lượng + số lần dùng.
 */
import { laMaTn, NHAN_NHOM, NHOM_TN, nhomCuaMau, soLanDung, type NhomTn } from '../loi/thu-vien';
import type { ThaoTac } from '../loi/the-gioi-patch';
import { nut, oChon, oChu, oSo, tao } from './dom';

export interface TaiNguyenMay { ma: string; ten: string; nhom: NhomTn; the: string[]; tep: string; anh: string | null; tamGiac: number; kichThuoc: number; tiLe: number; phienBan: number; nguon: string | null; nguoi: string; capNhatLuc: string; an: number }
export interface MauThuVien { ma: string; ten: string; nhom: NhomTn; the: string[]; tamGiac: number; anh: string | null; may: TaiNguyenMay | null }
interface KetQuaApi<T> { ok: boolean; status: number; data?: T; message?: string }

export interface NguCanhThuVien {
  tep: Record<string, { tamGiac: number; duong?: string }>;
  api: <T>(duong: string, phuongThuc?: string, than?: unknown) => Promise<KetQuaApi<T>>;
  coMay: () => boolean;
  sua: () => boolean;
  ds: () => readonly ThaoTac[];
  dangChon: () => string | null;
  chonMau: (ma: string | null) => void;
  chonBan: (id: string) => void;
  bayToi: (x: number, z: number) => void;
  bao: (s: string) => void;
  /** Vẽ lại bảng trái (sau khi danh mục / bộ lọc đổi). */
  veLai: () => void;
  /** Danh mục nhập đổi -> nạp lại mô hình ngoài (đăng ký đường dẫn R2). */
  khiDanhMuc: (ds: TaiNguyenMay[]) => void;
  /** Ảnh xem trước của mẫu dựng sẵn (nạp + chụp). */
  chupMau: (ma: string) => Promise<Blob | null>;
}

const KHOA_ANH = 'ban-do-3d.anh-mau.';
const BO_QUA = (ma: string) => ma.startsWith('nhan-vat') || ma.startsWith('xe-') || ma === 'o-to';

export const taoThuVien = (ng: NguCanhThuVien) => {
  let may: TaiNguyenMay[] = [];
  let nhom: NhomTn | 'tat-ca' = 'tat-ca';
  let tim = '';
  let the: string | null = null;
  let suaMa: string | null = null;
  const anh = new Map<string, string>();
  const dangChup = new Set<string>();
  const hangChup: string[] = [];
  let chupChay = false;

  const dsMau = (): MauThuVien[] => [
    ...Object.entries(ng.tep).filter(([ma]) => !BO_QUA(ma)).map(([ma, t]): MauThuVien => ({ ma, ten: ma, nhom: nhomCuaMau(ma), the: [], tamGiac: t.tamGiac, anh: null, may: null })),
    ...may.filter((x) => !x.an).map((x): MauThuVien => ({ ma: x.ma, ten: x.ten, nhom: x.nhom, the: x.the, tamGiac: x.tamGiac, anh: x.anh ? `/api/tep/${x.anh}` : null, may: x })),
  ];
  const tenCua = (ma: string) => may.find((x) => x.ma === ma)?.ten ?? ma;

  /** Ảnh dựng sẵn: chụp lần lượt (một renderer tạm mỗi lần), nhớ trong localStorage theo đường dẫn có mã băm. */
  const anhCua = (m: MauThuVien): string | null => {
    if (m.anh) return m.anh;
    const k = `${KHOA_ANH}${ng.tep[m.ma]?.duong ?? m.ma}`;
    const c = anh.get(m.ma) ?? (() => { try { return localStorage.getItem(k); } catch { return null; } })();
    if (c) { anh.set(m.ma, c); return c; }
    if (!dangChup.has(m.ma)) { dangChup.add(m.ma); hangChup.push(m.ma); void chayChup(); }
    return null;
  };
  const chayChup = async () => {
    if (chupChay) return;
    chupChay = true;
    while (hangChup.length) {
      const ma = hangChup.shift()!;
      const b = await ng.chupMau(ma).catch(() => null);
      if (!b) continue;
      const url = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b); });
      anh.set(ma, url);
      try { localStorage.setItem(`${KHOA_ANH}${ng.tep[ma]?.duong ?? ma}`, url); } catch { /* đầy - chỉ giữ trong phiên */ }
      const img = document.querySelector<HTMLImageElement>(`.the-tn[data-ma="${ma}"] img`);
      if (img) { img.src = url; img.hidden = false; }
    }
    chupChay = false;
  };

  const napMay = async () => {
    if (!ng.coMay()) return;
    const r = await ng.api<TaiNguyenMay[]>('/api/studio/tai-nguyen');
    if (r.ok && Array.isArray(r.data)) { may = r.data; ng.khiDanhMuc(may); }
  };

  const oTheMau = (m: MauThuVien): HTMLElement => {
    const dung = soLanDung(ng.ds(), m.ma);
    const src = anhCua(m);
    const img = tao('img', { alt: '', loading: 'lazy', width: 72, height: 72, hidden: !src, ...(src ? { src } : {}) });
    const o = tao('div', { lop: `the-tn${ng.dangChon() === m.ma ? ' dang-chon' : ''}`, draggable: true, title: `${m.ten} - ${m.tamGiac.toLocaleString('vi-VN')} tam giác${dung ? ` · đang đặt ${dung}` : ''}. Kéo thả vào bản đồ để đặt.` },
      tao('div', { lop: 'anh-tn' }, img, src ? '' : tao('span', { textContent: NHAN_NHOM[m.nhom].slice(0, 1) })),
      tao('span', { lop: 'ten-tn', textContent: m.ten }),
      tao('span', { lop: 'tam', textContent: `${(m.tamGiac / 1000).toFixed(m.tamGiac < 10000 ? 1 : 0)}k tg${dung ? ` · ${dung} bản` : ''}` }));
    o.dataset.ma = m.ma;
    o.setAttribute('role', 'button'); o.tabIndex = 0;
    o.addEventListener('dragstart', (e) => { e.dataTransfer?.setData('text/x-mau', m.ma); e.dataTransfer!.effectAllowed = 'copy'; });
    o.addEventListener('click', () => { ng.chonMau(ng.dangChon() === m.ma ? null : m.ma); });
    o.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ng.chonMau(m.ma); } });
    if (m.may && ng.sua()) o.append(nut('Sửa', () => { suaMa = m.ma; ng.veLai(); }, 'nho', 'Sửa tên / nhóm / thẻ / tỉ lệ, phiên bản mới, ẩn'));
    return o;
  };

  const bangSua = (x: TaiNguyenMay): HTMLElement => {
    const gt = { ten: x.ten, nhom: x.nhom, the: x.the.join(', '), tiLe: x.tiLe };
    const dung = soLanDung(ng.ds(), x.ma);
    const luu = async () => {
      const r = await ng.api(`/api/studio/tai-nguyen/${x.ma}`, 'PUT', { ten: gt.ten, nhom: gt.nhom, the: gt.the.split(','), tiLe: gt.tiLe });
      ng.bao(r.ok ? 'Đã lưu - trò chơi nhận trong vài phút.' : r.message ?? 'Không lưu được.');
      if (r.ok) { await napMay(); ng.veLai(); }
    };
    return tao('div', { lop: 'o' },
      tao('h3', { textContent: `Sửa "${x.ten}"` }),
      tao('p', { lop: 'tam', textContent: `Phiên bản ${x.phienBan} · ${(x.kichThuoc / 1024).toFixed(0)} kB · ${x.tamGiac.toLocaleString('vi-VN')} tam giác · đang đặt ${dung} bản · tệp gốc ${x.nguon ?? '-'} · ${x.nguoi}, ${x.capNhatLuc}` }),
      oChu('Tên', gt.ten, (v) => { gt.ten = v; }, 120),
      oChon('Nhóm', gt.nhom, NHAN_NHOM, (v) => { gt.nhom = v; }),
      oChu('Thẻ (cách nhau dấu phẩy)', gt.the, (v) => { gt.the = v; }, 400),
      oSo('Tỉ lệ (lần)', gt.tiLe, (v) => { gt.tiLe = Math.max(0.01, Math.min(100, v)); }, { min: 0.01, max: 100, buoc: 0.01 }),
      tao('div', { lop: 'hang' },
        nut('Lưu', () => void luu(), 'chinh'),
        nut('Tải phiên bản mới', () => moHopNhap(x)),
        nut('Ẩn khỏi thư viện', async () => {
          if (!window.confirm(dung ? `"${x.ten}" đang đặt ${dung} bản trong bản nháp này (và có thể trong gói đã xuất bản). Ẩn khỏi thư viện? Các bản đã đặt vẫn hiện.` : `Ẩn "${x.ten}" khỏi thư viện?`)) return;
          const r = await ng.api(`/api/studio/tai-nguyen/${x.ma}`, 'DELETE', {});
          ng.bao(r.ok ? 'Đã ẩn.' : r.message ?? 'Không ẩn được.');
          suaMa = null; await napMay(); ng.veLai();
        }, 'nguy'),
        nut('Đóng', () => { suaMa = null; ng.veLai(); })));
  };

  /** Bảng trái của công cụ Mô hình. */
  const bang = (): Array<Node | string> => {
    const ds = dsMau();
    const theCo = [...new Set(ds.flatMap((m) => m.the))].sort();
    const oTim = tao('input', { type: 'search', placeholder: 'Tìm mẫu theo tên / thẻ...', value: tim, lop: 'tim-tn' });
    oTim.addEventListener('input', () => { tim = oTim.value; const cu = document.querySelector('.luoi-tn'); cu?.replaceWith(luoi()); });
    const chip = (gt: NhomTn | 'tat-ca', nhan: string) => { const b = nut(nhan, () => { nhom = gt; ng.veLai(); }, 'chip'); b.setAttribute('aria-pressed', String(nhom === gt)); return b; };
    const luoi = () => {
      const k2 = tim.trim().toLowerCase();
      const ds2 = ds.filter((m) => (nhom === 'tat-ca' || m.nhom === nhom) && (!the || m.the.includes(the)) && (!k2 || m.ten.toLowerCase().includes(k2) || m.ma.includes(k2) || m.the.some((t) => t.includes(k2))));
      return tao('div', { lop: 'luoi-tn' }, ...ds2.map(oTheMau), ds2.length ? '' : tao('p', { lop: 'tam', textContent: 'Không có mẫu nào khớp.' }));
    };
    const dang = ng.dangChon();
    const ban = dang ? (ng.ds().filter((t) => t.loai === 'them' && t.mo === dang) as Array<Extract<ThaoTac, { loai: 'them' }>>) : [];
    const sua = suaMa ? may.find((x) => x.ma === suaMa) : undefined;
    return [
      tao('div', { lop: 'hang chip-nhom' }, chip('tat-ca', 'Tất cả'), ...NHOM_TN.filter((n) => ds.some((m) => m.nhom === n)).map((n) => chip(n, NHAN_NHOM[n]))),
      oTim,
      theCo.length ? tao('div', { lop: 'hang chip-the' }, ...theCo.map((t) => { const b = nut(`#${t}`, () => { the = the === t ? null : t; ng.veLai(); }, 'chip nho'); b.setAttribute('aria-pressed', String(the === t)); return b; })) : '',
      luoi(),
      sua ? bangSua(sua) : '',
      dang ? tao('div', { lop: 'o' },
        tao('h3', { textContent: `Đã đặt "${tenCua(dang)}": ${ban.length} bản` }),
        ban.length ? tao('ul', { lop: 'ds-ban' }, ...ban.slice(0, 50).map((t) => tao('li', {}, `${t.id} (${Math.round(t.x)}, ${Math.round(t.z)}) `, nut('Bay tới', () => ng.bayToi(t.x, t.z), 'nho'), nut('Sửa', () => ng.chonBan(t.id), 'nho')))) : tao('p', { lop: 'tam', textContent: 'Bấm lên mặt đất (hoặc kéo thả ô mẫu) để đặt.' })) : '',
      tao('div', { lop: 'hang' },
        nut('Nhập mô hình...', () => moHopNhap(null), 'chinh', 'GLB / glTF / OBJ + MTL / FBX / DAE - tối ưu ngay trong trình duyệt'),
        ng.coMay() ? nut('Nạp lại thư viện', () => void napMay().then(ng.veLai)) : ''),
      tao('p', { lop: 'tam', textContent: ng.coMay() ? 'Kéo thả một ô vào bản đồ để đặt; bấm ô rồi bấm mặt đất cũng được. Mô hình nhập dùng được ngay trong bản nháp sau khi tải lên.' : 'Chưa nối máy chủ studio: chỉ có mẫu dựng sẵn (nhập mô hình cần máy chủ).' }),
    ];
  };

  // ---- Hộp NHẬP (tạo mới hoặc phiên bản mới của `goc`).
  const moHopNhap = (goc: TaiNguyenMay | null) => {
    if (!ng.coMay() || !ng.sua()) { ng.bao(ng.coMay() ? 'Cần vai trò Biên tập để nhập mô hình.' : 'Chưa nối máy chủ studio - không tải lên được.'); return; }
    const hop = tao('dialog', { lop: 'hop', id: 'hop-nhap-mo-hinh' });
    const gt = { ten: goc?.ten ?? '', nhom: (goc?.nhom ?? 'tuy-chinh') as NhomTn, the: goc?.the.join(', ') ?? '', donVi: 'tu-dong' as 'tu-dong' | 'm' | 'cm' | 'mm' | 'inch' | 'ft', zLen: false };
    const chonTep = tao('input', { type: 'file', multiple: true, accept: '.glb,.gltf,.bin,.obj,.mtl,.fbx,.dae,.3dm,.png,.jpg,.jpeg,.webp' });
    const baoCao = tao('div', { lop: 'bao-cao-nhap', 'aria-live': 'polite' } as Partial<HTMLDivElement>);
    let kq: Awaited<ReturnType<typeof import('./nhap-mo-hinh').nhapMoHinh>> | null = null;
    const nutTai = nut(goc ? 'Tải phiên bản mới' : 'Tải lên thư viện', async () => {
      if (!kq) return;
      nutTai.disabled = true;
      const { sangBase64 } = await import('./nhap-mo-hinh');
      const than = { ten: gt.ten || kq.tenGoc.replace(/\.[^.]+$/, ''), nhom: gt.nhom, the: gt.the.split(','), tiLe: 1, tep: sangBase64(kq.glb), anh: kq.anh ? sangBase64(kq.anh) : undefined, tamGiac: kq.tamGiac, nguon: kq.tenGoc };
      const r = goc ? await ng.api<{ ma: string }>(`/api/studio/tai-nguyen/${goc.ma}/phien-ban`, 'POST', than) : await ng.api<{ ma: string }>('/api/studio/tai-nguyen', 'POST', than);
      nutTai.disabled = false;
      if (!r.ok) { baoCao.append(tao('p', { lop: 'loi', role: 'alert', textContent: r.message ?? 'Không tải lên được.' } as Partial<HTMLParagraphElement>)); return; }
      hop.close(); hop.remove();
      await napMay();
      ng.bao(goc ? `Đã lên phiên bản mới của "${goc.ten}".` : `Đã thêm "${than.ten}" vào thư viện.`);
      if (r.data?.ma && laMaTn(r.data.ma)) ng.chonMau(r.data.ma); else ng.veLai();
    }, 'chinh');
    nutTai.disabled = true;
    const phanTich = nut('Phân tích + tối ưu', async () => {
      const ds = [...(chonTep.files ?? [])];
      if (!ds.length) { baoCao.replaceChildren(tao('p', { lop: 'loi', textContent: 'Chọn tệp mô hình trước (có thể chọn kèm .bin, .mtl, ảnh).' })); return; }
      baoCao.replaceChildren(tao('p', { lop: 'tam', textContent: 'Đang đọc, chuẩn hóa, rút gọn và nén...' }));
      try {
        const { nhapMoHinh } = await import('./nhap-mo-hinh');
        kq = await nhapMoHinh(ds, { donVi: gt.donVi, zLen: gt.zLen });
        const b = kq.baoCao;
        baoCao.replaceChildren(
          kq.anh ? tao('img', { src: URL.createObjectURL(new Blob([kq.anh], { type: 'image/webp' })), alt: 'Ảnh xem trước', width: 160, height: 160 }) : '',
          tao('table', {},
            tao('tr', {}, tao('th', { textContent: 'Kích thước' }), tao('td', { textContent: `${kq.kich.map((v) => v.toFixed(2)).join(' x ')} m (đơn vị tệp: ${kq.donVi})` })),
            tao('tr', {}, tao('th', { textContent: 'Tam giác' }), tao('td', { textContent: `${b.tamGiacTruoc.toLocaleString('vi-VN')} -> ${b.tamGiacSau.map((v) => v.toLocaleString('vi-VN')).join(' / ')} (3 mức chi tiết)` })),
            tao('tr', {}, tao('th', { textContent: 'Dung lượng' }), tao('td', { textContent: `${(b.coTruoc / 1024).toFixed(0)} kB -> ${(b.coSau / 1024).toFixed(0)} kB (Meshopt)` }))),
          ...b.canhBao.map((c) => tao('p', { lop: 'canh-bao', textContent: c })),
        );
        nutTai.disabled = b.coSau > 8 * 1024 * 1024;
        if (!gt.ten) { gt.ten = kq.tenGoc.replace(/\.[^.]+$/, ''); (hop.querySelector('input:not([type])') as HTMLInputElement | null)?.setAttribute('value', gt.ten); }
      } catch (e) { kq = null; nutTai.disabled = true; baoCao.replaceChildren(tao('p', { lop: 'loi', role: 'alert', textContent: (e as Error).message || 'Không đọc được tệp.' } as Partial<HTMLParagraphElement>)); }
    });
    hop.append(
      tao('h2', { textContent: goc ? `Phiên bản mới: ${goc.ten}` : 'Nhập mô hình vào thư viện' }),
      tao('p', { lop: 'tam', textContent: 'GLB / glTF (kèm .bin, ảnh), OBJ (kèm .mtl, ảnh), FBX, DAE, Rhino .3dm. AutoCAD / SketchUp: xuất GLB, OBJ, FBX hoặc DAE rồi nhập ở đây (DWG / SKP cần phần mềm có bản quyền để chuyển). Mọi bước chạy trên máy này.' }),
      tao('label', {}, 'Tệp', chonTep),
      goc ? '' : oChu('Tên', gt.ten, (v) => { gt.ten = v; }, 120),
      goc ? '' : oChon('Nhóm', gt.nhom, NHAN_NHOM, (v) => { gt.nhom = v; }),
      goc ? '' : oChu('Thẻ (cách nhau dấu phẩy)', gt.the, (v) => { gt.the = v; }, 400),
      oChon('Đơn vị trong tệp', gt.donVi, { 'tu-dong': 'Tự đoán theo kích thước', m: 'Mét', cm: 'Xăng-ti-mét', mm: 'Mi-li-mét', inch: 'Inch', ft: 'Foot' }, (v) => { gt.donVi = v; }),
      tao('label', { lop: 'tich' }, (() => { const i = tao('input', { type: 'checkbox' }); i.addEventListener('change', () => { gt.zLen = i.checked; }); return i; })(), 'Tệp dùng trục Z hướng lên (Rhino .3dm, 3ds Max, AutoCAD, SketchUp xuất OBJ)'),
      tao('div', { lop: 'hang' }, phanTich),
      baoCao,
      tao('div', { lop: 'hang' }, nutTai, nut('Đóng', () => { hop.close(); hop.remove(); })),
    );
    document.body.append(hop);
    hop.showModal();
  };

  return { bang, napMay, dsMay: () => may, tenCua, moHopNhap, dsMau, datNhom: (n: NhomTn | 'tat-ca') => { nhom = n; } };
};
