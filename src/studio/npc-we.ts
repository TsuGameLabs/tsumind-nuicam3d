/**
 * ST6 (13/11/2026) - NPC TRONG WORLD EDITOR: ghim tím (cùng hệ ghim địa danh, theo công tắc lớp "Địa danh"), kéo ghim để DỜI, bảng
 * chọn để XOAY (bước 15 độ hoặc nhập số) + "Chơi thử NPC" + mở trang quản trị. Mở `/studio?npc=<mã>` (nút ở trang quản trị NPC):
 * NPC đã đặt thì chọn + bay tới, chưa đặt thì lần bấm bản đồ kế tiếp ĐẶT nó tại đó.
 * Vị trí / hướng ghi thẳng máy chủ (`PUT /api/studio/noi-dung/npc/:id/vi-tri`) - không qua bản nháp thế giới; NPC đang chạy trong trò
 * chơi thì cần "Xuất bản lại gói" (trang quản trị > Chờ duyệt & xuất bản) để người chơi thấy chỗ mới.
 */
import { NHAN_TRANG_THAI, NHAN_VAI_NPC, type NpcNhap } from '../loi/npc-studio';
import type { CauHoi, TrangThai, VanBanLuat } from '../loi/noi-dung';
import type { Diem } from '../loi/kiem-the-gioi';
import { api } from './chung';
import { nut, tao } from './dom';
import { moChoiThu } from './choi-thu-npc';
import type { NguCanh } from './ngu-canh';

export interface NpcWe { id: string; noiDung: NpcNhap; trangThai: TrangThai; dangChay: boolean }
interface DuNd { npc: Array<{ id: string; noiDung: NpcNhap; trangThai: TrangThai; banXuatBan: unknown }>; cauHoi: Array<{ id: string; noiDung: CauHoi }>; luat: VanBanLuat[]; toi: { xuatBan: boolean } }

const DO = Math.PI / 180;

export const khoiNpcWe = (nc: NguCanh) => {
  let ds: NpcWe[] = [];
  let cauHoi: CauHoi[] = [];
  let luat: VanBanLuat[] = [];
  let xuatBan = false;
  let choDat: string | null = null;
  let daMoThamSo = false;

  const nap = async (): Promise<void> => {
    if (!nc.quyen.coMay) { ds = []; return; }
    const r = await api<DuNd>('/api/studio/noi-dung');
    if (!r.ok || !r.data) { ds = []; return; }
    ds = r.data.npc.map((h) => ({ id: h.id, noiDung: h.noiDung, trangThai: h.trangThai, dangChay: Boolean(h.banXuatBan) }));
    cauHoi = r.data.cauHoi.map((c) => ({ ...c.noiDung, id: c.id }));
    luat = r.data.luat; xuatBan = r.data.toi.xuatBan;
  };
  /** Sau lần nạp ghim đầu: xử lý `?npc=<mã>`. */
  const moThamSo = () => {
    if (daMoThamSo) return;
    daMoThamSo = true;
    const id = new URLSearchParams(location.search).get('npc');
    if (!id) return;
    const n = ds.find((x) => x.id === id);
    if (!n) { nc.bao('Không thấy NPC này (đã xóa, hoặc chưa đăng nhập studio).'); return; }
    if (n.noiDung.x !== null && n.noiDung.z !== null) { nc.datChon({ kieu: 'npc', id }, true); return; }
    if (!nc.quyen.sua) { nc.bao('Cần vai trò Biên tập để đặt NPC.'); return; }
    choDat = id;
    nc.datCongCu('chon');
    nc.bao(`Bấm lên bản đồ để ĐẶT NPC "${n.noiDung.ten}" (Esc để thôi).`);
  };
  const doiViTri = async (id: string, x: number | null, z: number | null, huong: number): Promise<void> => {
    const r = await api<{ dangChay: boolean }>(`/api/studio/noi-dung/npc/${encodeURIComponent(id)}/vi-tri`, 'PUT', { x, z, huong });
    if (!r.ok) { nc.bao(r.message ?? 'Không lưu được vị trí NPC.'); nc.veGhim(); return; }
    await nap();
    nc.veGhim();
    nc.bao(r.data?.dangChay ? 'Đã lưu. NPC đang chạy - vào trang quản trị "Chờ duyệt & xuất bản" bấm "Xuất bản lại gói" để người chơi thấy.' : 'Đã lưu vị trí NPC.');
    if (nc.chon?.kieu === 'npc' && nc.chon.id === id) nc.veBangTrai();
  };
  /** Bấm bản đồ khi đang chờ đặt NPC: đặt rồi chọn nó. Trả true nếu đã dùng lần bấm. */
  const bamDat = (xz: Diem): boolean => {
    if (!choDat) return false;
    const id = choDat; choDat = null;
    void doiViTri(id, xz[0], xz[1], 0).then(() => nc.datChon({ kieu: 'npc', id }));
    return true;
  };
  const huyDat = (): boolean => { if (!choDat) return false; choDat = null; nc.bao('Đã thôi đặt NPC.'); return true; };

  const banChon = (id: string): Array<Node | string> => {
    const n = ds.find((x) => x.id === id);
    if (!n) return [tao('p', { lop: 'tam', textContent: 'Không còn NPC này.' })];
    const d = n.noiDung;
    const goc = Math.round((d.huong / DO + 360) % 360);
    const oGoc = tao('input', { type: 'number', min: '0', max: '359', step: '15', value: String(goc), id: 'we-npc-huong' });
    oGoc.setAttribute('aria-label', 'Hướng (độ, 0 = nhìn về phía bắc của cảnh)');
    const xoay = (doi: number) => void doiViTri(id, d.x, d.z, ((((Number(oGoc.value) || 0) + doi) % 360) + 360) % 360 * DO);
    return [
      tao('h2', { textContent: d.ten }),
      tao('p', { lop: 'tam', textContent: `NPC · ${NHAN_VAI_NPC[d.vai] ?? d.vai} · ${NHAN_TRANG_THAI[n.trangThai]}${n.dangChay ? ' · đang chạy trong trò chơi' : ''}` }),
      tao('p', { textContent: d.x === null ? 'Chưa đặt vị trí.' : `Vị trí cảnh: x ${d.x}, z ${d.z} · hướng ${goc} độ` }),
      nc.quyen.sua && d.x !== null ? tao('div', { lop: 'hang' },
        nut('Xoay -15°', () => xoay(-15)), tao('label', {}, 'Hướng (độ)', oGoc), nut('Lưu hướng', () => xoay(0)), nut('Xoay +15°', () => xoay(15))) : '',
      nc.quyen.sua ? tao('p', { lop: 'tam', textContent: 'Kéo ghim tím trên bản đồ để dời NPC.' }) : '',
      nc.quyen.sua ? nut(d.x === null ? 'Đặt NPC: bấm lên bản đồ' : 'Đặt lại: bấm lên bản đồ', () => { choDat = id; nc.bao(`Bấm lên bản đồ để đặt "${d.ten}" (Esc để thôi).`); }) : '',
      tao('div', { lop: 'hang' },
        nut('Chơi thử NPC', () => void moChoiThu({ ...d, id }, cauHoi, luat, nc.bao), 'chinh'),
        tao('a', { href: `/noi-dung/npc`, textContent: 'Sửa hội thoại / tạo hình (quản trị)', target: '_blank', rel: 'noopener' })),
      n.dangChay && xuatBan ? tao('p', { lop: 'tam', textContent: 'Dời / xoay xong: trang quản trị > Nội dung trò chơi > Chờ duyệt & xuất bản > "Xuất bản lại gói".' }) : '',
    ];
  };
  return { ds: () => ds, nap, moThamSo, doiViTri, bamDat, huyDat, banChon, ten: (id: string) => ds.find((x) => x.id === id)?.noiDung.ten };
};
export type NpcWeApi = ReturnType<typeof khoiNpcWe>;
