/** CHƠI NHÚNG (P4): điểm thả từ khung bản đồ, nút Về bản đồ. Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { caoTai, docTai } from '../loi/dia-hinh';
import { trongVungChoi } from '../loi/ranh-gioi';
import { type ThoiTiet } from '../the-gioi/thoi-tiet';
import { diemThaAnToan, docLenhChoi, goiChoi } from '../loi/choi-nhung';
import { t } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';

export const khoiChoiNhung = (nc: NguCanh) => {
  const { nhungChoi, ranh, d, nuoc, caoMat, thoiTiet, vl, vung, dk, denNoi } = nc;
  // ---- CHƠI NHÚNG (P4): nhận điểm thả từ khung bản đồ (CÙNG NGUỒN), nút "Về bản đồ" trả vị trí + hướng về khung cha.
  if (nhungChoi) {
    if (thoiTiet.dang() !== 'quang') thoiTiet.dat('quang' as ThoiTiet);
    const guiCha = (o: object) => { if (window.parent !== window) window.parent.postMessage(goiChoi(o), window.location.origin); };
    const nutVe = document.createElement('button');
    nutVe.type = 'button'; nutVe.id = 've-ban-do'; nutVe.className = 'nut-ve-ban-do'; nutVe.textContent = t('Về bản đồ');
    nutVe.setAttribute('aria-label', t('Về bản đồ (thoát chế độ chơi)'));
    nutVe.addEventListener('click', () => { const q = vl.viTri(); guiCha({ su: 'veBanDo', x: q.x, z: q.z, huong: dk.xoay }); });
    vung.append(nutVe);
    /** Đứng được: trong xã, không phải mặt nước, không quá dốc, không trên mái / trong nhà (mặt trên cùng sát mặt đất). */
    const dungDuoc = (x: number, z: number) => trongVungChoi(ranh, x, z) && nuoc.mucTai(x, z) === null && docTai(d, x, z) < 0.55
      && vl.matDuoi(x, z, caoTai(d, x, z) + 80) < caoMat(x, z) + 0.8;
    window.addEventListener('message', (e) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const l = docLenhChoi(e.data);
      if (!l || l.lenh !== 'vaoDiem') return;
      const q = diemThaAnToan(l.x, l.z, dungDuoc, 3, 400) ?? { x: l.x, z: l.z };
      denNoi(q.x, q.z);
      if (l.huong !== undefined) { nc.nv.rotation.y = l.huong; dk.xoay = l.huong + Math.PI; }
      const v = vl.viTri();
      guiCha({ su: 'daVao', x: v.x, z: v.z });
      (window as any).__daVao = { x: v.x, z: v.z, yeuCau: [l.x, l.z] };
    });
    guiCha({ su: 'sanSang' });
  }
};
