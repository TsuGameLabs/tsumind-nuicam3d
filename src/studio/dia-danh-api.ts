/** ĐỊA DANH / ĐƠN VỊ qua API studio (lưu thẳng máy chủ, không qua nháp): biểu mẫu, đổi vị trí ghim. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { chuToaDo, sangLonLat } from '../loi/toa-do';
import { type Diem } from '../loi/kiem-the-gioi';
import { hoi, nut, oChon, oChu, tao } from './dom';
import { api, NHAN_LOAI_DD, type KetQuaApi } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiDiaDanhApi = (nc: NguCanh) => {
  // ================================================================ địa danh qua API (lưu thẳng máy chủ, không qua nháp)
  const doiViTriGhim = async (khoa: string, p: THREE.Vector3 | null) => {
    if (!p) { nc.veGhim(); return; }
    const [kinh, vi] = sangLonLat(p.x, p.z, nc.gocUtm);
    const ma = khoa.slice(3);
    let r: KetQuaApi<unknown>;
    if (khoa.startsWith('dd:')) {
      const g = nc.diaDanh.find((x) => x.ma === ma)!;
      r = await api(`/api/studio/dia-danh/${encodeURIComponent(ma)}`, 'PUT', { ten: g.ten, loai: g.loai, viDo: vi, kinhDo: kinh, moTa: g.moTa, lienKet: g.lienKet, hienThi: g.hienThi === 1, thuTu: g.thuTu });
    } else {
      const g = nc.donVi.find((x) => x.ma === ma)!;
      r = await api(`/api/studio/don-vi/${encodeURIComponent(ma)}`, 'PUT', { ...g, viDo: vi, kinhDo: kinh, hienThi: g.hienThi === 1, kieu: g.kieu ?? '' });
    }
    nc.bao(r.ok ? `Đã dời tới ${chuToaDo(kinh, vi)} - trò chơi nhận trong vài phút.` : r.message ?? 'Không lưu được.');
    await nc.napGhim(); nc.veBangTrai();
  };
  const moFormDiaDanhMoi = (xz: Diem) => {
    if (!nc.quyen.sua) { nc.bao(nc.quyen.coMay ? 'Cần vai trò Biên tập để thêm địa danh.' : 'Chưa nối máy chủ studio - không thêm địa danh được.'); return; }
    const [kinh, vi] = sangLonLat(xz[0], xz[1], nc.gocUtm);
    const gt = { ten: '', loai: 'tham-quan', moTa: '' };
    const loi = tao('p', { lop: 'loi', role: 'alert' } as Partial<HTMLParagraphElement>);
    const b = hoi('#bang-trai');
    b.replaceChildren(
      tao('h2', { textContent: 'Địa danh mới' }), tao('p', { lop: 'tam', textContent: chuToaDo(kinh, vi) }),
      oChu('Tên', '', (v) => { gt.ten = v; }, 200), oChon('Loại', 'tham-quan', NHAN_LOAI_DD, (v) => { gt.loai = v; }), oChu('Mô tả ngắn', '', (v) => { gt.moTa = v; }, 2000), loi,
      tao('div', { lop: 'hang' }, nut('Lưu địa danh', async () => {
        const r = await api<{ ma: string }>('/api/studio/dia-danh', 'POST', { ten: gt.ten, loai: gt.loai, viDo: vi, kinhDo: kinh, moTa: gt.moTa || null, hienThi: true });
        if (!r.ok || !r.data) { loi.textContent = r.message ?? 'Không lưu được.'; return; }
        await nc.napGhim(); nc.bao(`Đã thêm "${gt.ten}".`); nc.datCongCu('chon'); nc.datChon({ kieu: 'dia-danh', id: r.data.ma });
      }, 'chinh'), nut('Hủy', () => nc.veBangTrai())),
    );
    (b.querySelector('input') as HTMLInputElement | null)?.focus();
  };
  return { doiViTriGhim, moFormDiaDanhMoi };
};
