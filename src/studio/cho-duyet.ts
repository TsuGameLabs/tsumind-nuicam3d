/** BẢN ĐANG CHỜ DUYỆT của chính mình + danh sách chờ duyệt cho người duyệt (đợt 9 Q9). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { diTruPatch } from '../loi/the-gioi-patch';
import { api, type DongGuiDuyet } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiChoDuyet = async (nc: NguCanh) => {
  // ---- Đợt 9 Q9 (Z9): bản ĐANG CHỜ DUYỆT của chính mình (so trạng thái từng thay đổi) + danh sách chờ duyệt (người duyệt xem).
  const napGuiDuyet = async () => {
    const r = await api<DongGuiDuyet[]>('/api/studio/gui-duyet');
    nc.dsGuiDuyet = r.ok && r.data ? r.data : [];
    const cua = nc.dsGuiDuyet.find((g) => g.nguoi === nc.toi.data?.email && g.trangThai === 'cho' && g.noiDung);
    nc.choCuaToi = cua?.noiDung ? Object.values(diTruPatch(JSON.parse(cua.noiDung))?.patch.o ?? {}).flat() : [];
  };
  if (nc.toi.ok) await napGuiDuyet().catch(() => undefined);
  return { napGuiDuyet };
};
