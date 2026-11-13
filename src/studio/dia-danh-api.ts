/** ĐỊA DANH / ĐƠN VỊ qua API studio (lưu thẳng máy chủ, không qua nháp): biểu mẫu, đổi vị trí ghim. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { thanDiaDanh } from './bo-cuc-cvn';
import * as THREE from 'three';
import { chuToaDo, sangLonLat } from '../loi/toa-do';
import { type Diem } from '../loi/kiem-the-gioi';
import { hoi, nut, tao } from './dom';
import { dungFormDong } from './form-dong';
import { dmCua, ldCua } from '../loi/luoc-do-form';
import { api, type KetQuaApi } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiDiaDanhApi = (nc: NguCanh) => {
  // ================================================================ địa danh qua API (lưu thẳng máy chủ, không qua nháp)
  const doiViTriGhim = async (khoa: string, p: THREE.Vector3 | null) => {
    if (!p) { nc.veGhim(); return; }
    if (khoa.startsWith('npc:')) { const n = nc.npcWe.ds().find((x) => x.id === khoa.slice(4)); if (n) await nc.npcWe.doiViTri(n.id, Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100, n.noiDung.huong); return; }
    const [kinh, vi] = sangLonLat(p.x, p.z, nc.gocUtm);
    const ma = khoa.slice(3);
    let r: KetQuaApi<unknown>;
    if (khoa.startsWith('dd:')) {
      const g = nc.diaDanh.find((x) => x.ma === ma)!;
      // CT2a: đủ mọi trường (Worker ghi đè cả ảnh / nhãn / thuộc tính - gửi thiếu là xóa mất).
      r = await api(`/api/studio/dia-danh/${encodeURIComponent(ma)}`, 'PUT', thanDiaDanh(g, { viDo: vi, kinhDo: kinh }));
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
    // ST7: form ĐỘNG theo lược đồ Địa danh (tọa độ điền sẵn chỗ vừa bấm; ảnh / nhãn thêm sau ở bảng sửa).
    const fd = dungFormDong(ldCua(nc.luocDo, 'dia-danh'), dmCua(nc.luocDo), { viDo: vi, kinhDo: kinh }, { laMoi: true, motCot: true, tienTo: 'we-dd-moi' });
    const loi = tao('p', { lop: 'loi', role: 'alert' } as Partial<HTMLParagraphElement>);
    const b = hoi('#bang-trai');
    b.replaceChildren(
      tao('h2', { textContent: 'Địa danh mới' }), tao('p', { lop: 'tam', textContent: chuToaDo(kinh, vi) }),
      fd.el, loi,
      tao('div', { lop: 'hang' }, nut('Lưu địa danh', async () => {
        const l = fd.kiem(); if (l) { loi.textContent = l; return; }
        const v = fd.lay();
        const r = await api<{ ma: string }>('/api/studio/dia-danh', 'POST', v);
        if (!r.ok || !r.data) { loi.textContent = r.message ?? 'Không lưu được.'; return; }
        await nc.napGhim(); nc.bao(`Đã thêm "${String(v.ten ?? '')}".`); nc.datCongCu('chon'); nc.datChon({ kieu: 'dia-danh', id: r.data.ma });
      }, 'chinh'), nut('Hủy', () => nc.veBangTrai())),
    );
    (b.querySelector('input') as HTMLInputElement | null)?.focus();
  };
  return { doiViTriGhim, moFormDiaDanhMoi };
};
