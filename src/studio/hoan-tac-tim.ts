/** HOÀN TÁC / LÀM LẠI, NÚT BẢN ĐỒ (2D / 3D / mặt đất), TÌM KIẾM đối tượng + tọa độ. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { type CapDuong } from '../loi/the-gioi-patch';
import { docToaDo, sangCanh } from '../loi/toa-do';
import { hoi, tao } from './dom';
import { NHAN_CAP, type Chon } from './chung';
import { nhanMuc } from '../loi/luoc-do-form';
import type { NguCanh } from './ngu-canh';

export const khoiHoanTacTim = (nc: NguCanh) => {
  // ================================================================ hoàn tác, nút bản đồ, tìm kiếm
  const hoanTac = () => { const x = nc.lichSu.hoanTac(); if (x) nc.apDs(x); };
  const lamLai = () => { const x = nc.lichSu.lamLai(); if (x) nc.apDs(x); };
  hoi('#hoan-tac').addEventListener('click', hoanTac);
  hoi('#lam-lai').addEventListener('click', lamLai);
  hoi('#phong-to').addEventListener('click', () => nc.kn.phong(0.6));
  hoi('#thu-nho').addEventListener('click', () => nc.kn.phong(1.6));
  hoi('#la-ban').addEventListener('click', () => nc.kn.veBac());
  hoi('#che-do-nhin').addEventListener('click', () => { nc.kn.datCheDo(nc.kn.cheDo() === '2d' ? '3d' : '2d'); nc.capNhatCheDo(); });
  hoi('#mat-dat').addEventListener('click', () => { nc.kn.datCheDo(nc.kn.cheDo() === 'mat-dat' ? '3d' : 'mat-dat'); nc.capNhatCheDo(); });

  const oTim = hoi<HTMLInputElement>('#o-tim'); const kqTim = hoi<HTMLUListElement>('#kq-tim');
  let dsTim: Array<{ ten: string; phu: string; x: number; z: number; chon?: Chon }> = [];
  let iTim = 0;
  const boDau = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const timKiem = () => {
    const q = oTim.value.trim();
    dsTim = [];
    if (q) {
      const xz = docToaDo(q, nc.gocUtm);
      if (xz) dsTim.push({ ten: `Tọa độ ${q}`, phu: `x ${Math.round(xz[0])} z ${Math.round(xz[1])}`, x: xz[0], z: xz[1] });
      const k = boDau(q);
      for (const g of nc.diaDanh) if (boDau(g.ten).includes(k)) { const [x, z] = sangCanh(g.kinhDo, g.viDo, nc.gocUtm); dsTim.push({ ten: g.ten, phu: `Địa danh · ${nhanMuc(nc.luocDo, 'loai-dia-danh', g.loai)}`, x, z, chon: { kieu: 'dia-danh', id: g.ma } }); }
      for (const g of nc.donVi) if (boDau(g.ten).includes(k)) { const [x, z] = sangCanh(g.kinhDo, g.viDo, nc.gocUtm); dsTim.push({ ten: g.ten, phu: 'Cơ quan, đơn vị', x, z, chon: { kieu: 'don-vi', id: g.ma } }); }
      const daCo = new Set<string>();
      for (const x of nc.duongHien) if (x.d.ten && boDau(x.d.ten).includes(k) && !daCo.has(x.d.ten)) { daCo.add(x.d.ten); const p = x.d.diem[Math.floor(x.d.diem.length / 2)]; dsTim.push({ ten: x.d.ten, phu: `Đường · ${NHAN_CAP[x.d.cap as CapDuong] ?? x.d.cap}`, x: p[0], z: p[1], chon: { kieu: x.moi ? 'tao' : 'duong-sinh', id: x.id } }); }
    }
    dsTim = dsTim.slice(0, 30); iTim = 0;
    kqTim.replaceChildren(...dsTim.map((r, i) => { const li = tao('li', { role: 'option' } as Partial<HTMLLIElement>, r.ten, tao('small', { textContent: r.phu })); li.setAttribute('aria-selected', String(i === iTim)); li.addEventListener('mousedown', (e) => { e.preventDefault(); denKq(i); }); return li; }));
    kqTim.hidden = !dsTim.length;
  };
  const denKq = (i: number) => { const r = dsTim[i]; if (!r) return; nc.kn.bayToi(r.x, r.z, 260); if (r.chon) { if (nc.cc !== 'chon') nc.datCongCu('chon'); nc.datChon(r.chon); } kqTim.hidden = true; oTim.blur(); };
  oTim.addEventListener('input', timKiem);
  oTim.addEventListener('blur', () => { setTimeout(() => { kqTim.hidden = true; }, 150); });
  oTim.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); iTim = (iTim + (e.key === 'ArrowDown' ? 1 : -1) + dsTim.length) % Math.max(1, dsTim.length); kqTim.querySelectorAll('li').forEach((li, i) => li.setAttribute('aria-selected', String(i === iTim))); }
    else if (e.key === 'Enter') { e.preventDefault(); denKq(iTim); }
    else if (e.key === 'Escape') { kqTim.hidden = true; oTim.blur(); }
  });
  return { hoanTac, lamLai, oTim };
};
