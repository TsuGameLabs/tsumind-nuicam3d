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
import { tabThuVien } from '../loi/giao-dien-studio';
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
  /** ST11: mở trình dựng mô hình (null = mô hình mới; `doiKieu` = lưu thành phiên bản mới của chính mục đó). */
  moDung?: (mau: { ma: string; ten: string; tep: string | null; doiKieu: boolean } | null) => void;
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

  const oTheMau = (m: MauThuVien, dong?: () => void): HTMLElement => {
    const dung = soLanDung(ng.ds(), m.ma);
    const src = anhCua(m);
    const img = tao('img', { alt: '', loading: 'lazy', width: 72, height: 72, hidden: !src, ...(src ? { src } : {}) });
    const o = tao('div', { lop: `the-tn${ng.dangChon() === m.ma ? ' dang-chon' : ''}`, draggable: true, title: `${m.ten} - ${m.tamGiac.toLocaleString('vi-VN')} tam giác${dung ? ` · đang đặt ${dung}` : ''}. Kéo thả vào bản đồ để đặt.` },
      tao('div', { lop: 'anh-tn' }, img, src ? '' : tao('span', { textContent: NHAN_NHOM[m.nhom].slice(0, 1) })),
      tao('span', { lop: 'ten-tn', textContent: m.ten }),
      tao('span', { lop: 'tam', textContent: `${(m.tamGiac / 1000).toFixed(m.tamGiac < 10000 ? 1 : 0)}k tg${dung ? ` · ${dung} bản` : ''}` }));
    o.dataset.ma = m.ma;
    o.setAttribute('role', 'button'); o.tabIndex = 0;
    // Trong modal: kéo ô = đóng hộp (nền mờ không chặn chỗ thả trên bản đồ) - ô kéo vẫn sống tới khi thả.
    o.addEventListener('dragstart', (e) => { e.dataTransfer?.setData('text/x-mau', m.ma); e.dataTransfer!.effectAllowed = 'copy'; if (dong) setTimeout(dong, 0); });
    o.addEventListener('click', () => { if (dong) { dong(); ng.chonMau(m.ma); return; } ng.chonMau(ng.dangChon() === m.ma ? null : m.ma); });
    o.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dong?.(); ng.chonMau(m.ma); } });
    if (m.may && ng.sua()) o.append(nut('Sửa', (e?: Event) => { e?.stopPropagation(); dong?.(); suaMa = m.ma; ng.veLai(); }, 'nho', 'Sửa tên / nhóm / thẻ / tỉ lệ, phiên bản mới, ẩn'));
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
        ng.moDung ? nut('Đổi kiểu dáng...', () => ng.moDung!({ ma: x.ma, ten: x.ten, tep: x.tep, doiKieu: true }), '', 'Mở mẫu trong trình dựng, lưu thành phiên bản mới - mọi bản đặt dùng phiên bản đó') : '',
        nut('Tải phiên bản mới', () => moHopNhap(x)),
        nut('Ẩn khỏi thư viện', async () => {
          if (!window.confirm(dung ? `"${x.ten}" đang đặt ${dung} bản trong bản nháp này (và có thể trong gói đã xuất bản). Ẩn khỏi thư viện? Các bản đã đặt vẫn hiện.` : `Ẩn "${x.ten}" khỏi thư viện?`)) return;
          const r = await ng.api(`/api/studio/tai-nguyen/${x.ma}`, 'DELETE', {});
          ng.bao(r.ok ? 'Đã ẩn.' : r.message ?? 'Không ẩn được.');
          suaMa = null; await napMay(); ng.veLai();
        }, 'nguy'),
        nut('Đóng', () => { suaMa = null; ng.veLai(); })));
  };

  /** ST1 (e): lưới mẫu theo nhóm / thẻ / chữ tìm đang lọc (dùng trong modal "Đặt mô hình 3D"). */
  const luoiMau = (ds: MauThuVien[], dong: () => void) => {
    const k2 = tim.trim().toLowerCase();
    const ds2 = ds.filter((m) => (nhom === 'tat-ca' || m.nhom === nhom) && (!the || m.the.includes(the)) && (!k2 || m.ten.toLowerCase().includes(k2) || m.ma.includes(k2) || m.the.some((t) => t.includes(k2))));
    return tao('div', { lop: 'luoi-tn', role: 'tabpanel' } as Partial<HTMLDivElement>, ...ds2.map((m) => oTheMau(m, dong)), ds2.length ? '' : tao('p', { lop: 'tam', textContent: 'Không có mẫu nào khớp.' }));
  };

  /**
   * ST1 (e): MODAL "Đặt mô hình 3D" - MỘT chỗ chọn mẫu (thay thẻ Cây / Phương tiện của ribbon + lưới ở bảng trái): tab nhóm (Tất cả +
   * nhóm có mẫu, kèm số), tìm, thẻ, lưới ảnh; bấm ô = chọn mẫu rồi đóng (bấm mặt đất để đặt); kéo ô = đóng hộp, thả lên bản đồ để đặt.
   */
  let hopDat: HTMLDialogElement | null = null;
  const moHopDat = (nhomDau?: NhomTn | 'tat-ca') => {
    if (nhomDau) nhom = nhomDau;
    hopDat?.remove();
    const hop = tao('dialog', { lop: 'hop hop-dat-mo-hinh', id: 'hop-dat-mo-hinh' });
    hop.setAttribute('aria-labelledby', 'hop-dat-tieu-de');
    hopDat = hop;
    const dong = () => { if (hop.open) hop.close(); };
    hop.addEventListener('close', () => { hop.remove(); if (hopDat === hop) hopDat = null; });
    // Bấm nền mờ ngoài hộp = đóng.
    hop.addEventListener('click', (e) => { if (e.target === hop) dong(); });
    const than = tao('div', { lop: 'hop-dat-than' });
    const ve = () => {
      const ds = dsMau();
      const tabs = tabThuVien(ds.map((m) => m.nhom), NHOM_TN);
      if (!tabs.some((t) => t.ma === nhom)) nhom = 'tat-ca';
      const hang = tao('div', { lop: 'tab-tn', role: 'tablist', 'aria-label': 'Nhóm mô hình' } as Partial<HTMLDivElement>, ...tabs.map((t) => {
        const b = tao('button', { type: 'button', role: 'tab', lop: 'tab-tn-nut' } as Partial<HTMLButtonElement>, t.ma === 'tat-ca' ? 'Tất cả' : NHAN_NHOM[t.ma], tao('span', { lop: 'dem', textContent: String(t.so) }));
        b.dataset.nhom = t.ma;
        b.setAttribute('aria-selected', String(nhom === t.ma));
        b.tabIndex = nhom === t.ma ? 0 : -1;
        b.addEventListener('click', () => { nhom = t.ma; ve(); (than.querySelector('[aria-selected="true"]') as HTMLElement | null)?.focus(); });
        b.addEventListener('keydown', (e) => {
          const i = tabs.findIndex((x) => x.ma === nhom);
          const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -9;
          if (j === -9) return;
          e.preventDefault(); nhom = tabs[(j + tabs.length) % tabs.length].ma; ve(); (than.querySelector('[aria-selected="true"]') as HTMLElement | null)?.focus();
        });
        return b;
      }));
      const theCo = [...new Set(ds.flatMap((m) => m.the))].sort();
      const oTim = tao('input', { type: 'search', placeholder: 'Tìm mẫu theo tên / thẻ...', value: tim, lop: 'tim-tn' });
      oTim.setAttribute('aria-label', 'Tìm mẫu');
      oTim.addEventListener('input', () => { tim = oTim.value; than.querySelector('.luoi-tn')?.replaceWith(luoiMau(ds, dong)); });
      than.replaceChildren(hang, oTim,
        theCo.length ? tao('div', { lop: 'hang chip-the' }, ...theCo.map((t) => { const b = nut(`#${t}`, () => { the = the === t ? null : t; ve(); }, 'chip nho'); b.setAttribute('aria-pressed', String(the === t)); return b; })) : '',
        luoiMau(ds, dong));
    };
    ve();
    hop.append(
      tao('div', { lop: 'hop-dat-dau' }, tao('h2', { id: 'hop-dat-tieu-de', textContent: 'Đặt mô hình 3D' }), nut('×', dong, 'dong-hop', 'Đóng (Esc)')),
      than,
      tao('div', { lop: 'hang hop-dat-chan' },
        tao('p', { lop: 'tam', textContent: 'Bấm một ô để chọn rồi bấm mặt đất để đặt, hoặc kéo ô thả vào bản đồ.' }),
        nut('Nhập mô hình...', () => { dong(); moHopNhap(null); }, '', 'GLB / glTF / OBJ + MTL / FBX / DAE - tối ưu ngay trong trình duyệt'),
        ng.moDung ? nut('Dựng mô hình mới...', () => { dong(); ng.moDung!(null); }, '', 'Trình dựng: khối tham số, đẩy / kéo, khoét, sơn, dây LED') : '',
        ng.coMay() ? nut('Nạp lại thư viện', () => void napMay().then(ve)) : ''),
    );
    document.body.append(hop);
    hop.showModal();
    (hop.querySelector('[aria-selected="true"]') as HTMLElement | null)?.focus();
  };

  /** Bảng trái của công cụ Mô hình: mẫu đang chọn + nút mở modal "Đặt mô hình 3D", bản đã đặt, sửa tài nguyên nhập. */
  const bang = (): Array<Node | string> => {
    const dang = ng.dangChon();
    const mau = dang ? dsMau().find((m) => m.ma === dang) : undefined;
    const ban = dang ? (ng.ds().filter((t) => t.loai === 'them' && t.mo === dang) as Array<Extract<ThaoTac, { loai: 'them' }>>) : [];
    const sua = suaMa ? may.find((x) => x.ma === suaMa) : undefined;
    return [
      mau ? tao('div', { lop: 'hang mau-dang-chon' }, oTheMau(mau), tao('div', {}, tao('strong', { textContent: mau.ten }), tao('p', { lop: 'tam', textContent: `${NHAN_NHOM[mau.nhom]} · ${mau.tamGiac.toLocaleString('vi-VN')} tam giác` })))
        : tao('p', { lop: 'tam', textContent: 'Chưa chọn mẫu.' }),
      tao('div', { lop: 'hang' }, nut(mau ? 'Đổi mẫu...' : 'Chọn mô hình...', () => moHopDat(), 'chinh', 'Mở hộp "Đặt mô hình 3D" (tab theo nhóm)'),
        // ST11: quản trị đổi kiểu dáng mẫu đang chọn (mục thư viện -> phiên bản mới); mẫu dựng sẵn -> dựng mục MỚI từ nó.
        mau && ng.moDung && ng.sua() ? (mau.may
          ? nut('Đổi kiểu dáng...', () => ng.moDung!({ ma: mau.ma, ten: mau.ten, tep: mau.may!.tep, doiKieu: true }), '', 'Mở trong trình dựng, lưu thành phiên bản mới: mọi bản đặt dùng phiên bản đó')
          : nut('Dựng từ mẫu này...', () => ng.moDung!({ ma: mau.ma, ten: mau.ten, tep: null, doiKieu: false }), '', 'Mẫu dựng sẵn: dựng một mục thư viện MỚI từ mẫu này')) : ''),
      sua ? bangSua(sua) : '',
      dang ? tao('div', { lop: 'o' },
        tao('h3', { textContent: `Đã đặt "${tenCua(dang)}": ${ban.length} bản` }),
        ban.length ? tao('ul', { lop: 'ds-ban' }, ...ban.slice(0, 50).map((t) => tao('li', {}, `${t.id} (${Math.round(t.x)}, ${Math.round(t.z)}) `, nut('Bay tới', () => ng.bayToi(t.x, t.z), 'nho'), nut('Sửa', () => ng.chonBan(t.id), 'nho')))) : tao('p', { lop: 'tam', textContent: 'Bấm lên mặt đất để đặt. Esc: thôi đặt mẫu này.' })) : '',
      tao('p', { lop: 'tam', textContent: ng.coMay() ? 'Mô hình nhập dùng được ngay trong bản nháp sau khi tải lên.' : 'Chưa nối máy chủ studio: chỉ có mẫu dựng sẵn (nhập mô hình cần máy chủ).' }),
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

  /** ST11: tải mô hình của trình dựng lên thư viện (mục mới hoặc phiên bản mới của `goc`). Trả lỗi hoặc null. */
  const taiLenDung = async (kq: { glb: Uint8Array; anh: Uint8Array | null; tamGiac: number; ten: string; nhom: NhomTn; the: string[]; nguon: string }, goc: { ma: string } | null): Promise<string | null> => {
    if (!ng.coMay() || !ng.sua()) return ng.coMay() ? 'Cần vai trò Biên tập để lưu vào thư viện.' : 'Chưa nối máy chủ studio - không tải lên được.';
    const { sangBase64 } = await import('./nhap-mo-hinh');
    const than = { ten: kq.ten, nhom: kq.nhom, the: kq.the, tiLe: 1, tep: sangBase64(kq.glb), anh: kq.anh ? sangBase64(kq.anh) : undefined, tamGiac: kq.tamGiac, nguon: kq.nguon };
    const r = goc ? await ng.api<{ ma: string }>(`/api/studio/tai-nguyen/${goc.ma}/phien-ban`, 'POST', than) : await ng.api<{ ma: string }>('/api/studio/tai-nguyen', 'POST', than);
    if (!r.ok) return r.message ?? 'Không tải lên được.';
    await napMay();
    if (r.data?.ma && laMaTn(r.data.ma)) ng.chonMau(r.data.ma); else ng.veLai();
    return null;
  };

  return { bang, napMay, dsMay: () => may, tenCua, moHopNhap, moHopDat, dsMau, taiLenDung, dangMoHop: () => Boolean(hopDat?.open) };
};
