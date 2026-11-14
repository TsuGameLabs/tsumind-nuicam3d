/** CHỌN ĐỐI TƯỢNG: đặt phần chọn, vẽ khung chọn, gizmo theo phần chọn. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { tamDaGiac, type Diem, type VanDe } from '../loi/kiem-the-gioi';
import * as TS from './trinh-sua';
import { tao } from './dom';
import { type Chon } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiChonDoiTuong = (nc: NguCanh) => {
  // ================================================================ chọn đối tượng
  const viTriCua = (c: NonNullable<Chon>): Diem | null => {
    if (c.kieu === 'dia-danh' || c.kieu === 'don-vi') { const p = nc.ghimViTri.get(`${c.kieu === 'dia-danh' ? 'dd' : 'dv'}:${c.id}`); return p ? [p.x, p.z] : null; }
    if (c.kieu === 'npc') { const p = nc.ghimViTri.get(`npc:${c.id}`); return p ? [p.x, p.z] : null; }
    if (c.kieu === 'duong-sinh') { const x = nc.duongHien.find((q) => q.id === c.id); return x ? x.d.diem[Math.floor(x.d.diem.length / 2)] : null; }
    if (c.kieu === 'nha-sinh') { const x = nc.nhaHien.find((q) => q.id === c.id); return x ? tamDaGiac(x.n.vong) : null; }
    if (c.kieu === 'cong-trinh') return nc.kv?.viTri(c.id) ?? null;
    if (c.kieu === 'ban-the') return nc.banThe.viTri(c.id);
    if (c.kieu === 'ho') return nc.dlHo.ho.find((h) => `ho:${h.osm}` === c.id)?.tam ?? null;
    const t = nc.opCua(c.id) ?? nc.gocHt.ds.find((q) => q.id === c.id);
    if (!t) return null;
    if (t.loai === 'them' || t.loai === 'do-cao' || t.loai === 'bien-bao' || t.loai === 'hu-hong' || t.loai === 'cong-trinh-ts') return [t.x, t.z];
    const h = TS.hinhCua(t);
    return h ? tamDaGiac(h) : null;
  };
  const datChon = (c: Chon, bay = false, giuThem = false) => {
    if (nc.kv?.dangSua() && !(c?.kieu === 'cong-trinh' && c.id === nc.kv.dangSua())) nc.kv.thoatSua();
    nc.chon = c; nc.dinhChon = -1; nc.doanChon = -1; nc.cheDoTP = null; nc.tpDinh = []; nc.tpCanh = [];
    // Chọn MỘT đối tượng (bấm, Cây đối tượng, tìm) bỏ các đối tượng chọn thêm; Ctrl + bấm bỏ một thì giữ phần còn lại.
    if (!c || !giuThem) nc.chonThem = [];
    // Đợt 9 Q15: bản đang chọn của mẫu dùng instancing phải tách ra vật thể thật.
    // ST3 (b): đang ĐẶT (công cụ Mô hình + mẫu đang chọn) thì KHÔNG gắn tay cầm - tay cầm nằm đúng chỗ bấm tiếp sẽ nuốt cú bấm
    // xếp chồng; kéo / xoay ở công cụ Chọn (như `keo-mo-hinh`, vốn cũng tắt khi đang đặt).
    if ((c?.kieu === 'tao' && nc.opCua(c.id)?.loai === 'them') || nc.instTheo.size) void nc.veThem().then(() => { if (!c) return; const o = nc.vatThe.get(c.id); if (o && nc.chon?.id === c.id) { if (nc.cc === 'mo-hinh' && nc.moDangChon) nc.gizmo.detach(); else nc.gizmo.attach(o); } nc.veVien(); });
    // Đợt 9 Q18: KHÓA MỀM - người khác đang chọn đối tượng này thì nhắc (vẫn cho sửa, tránh hai người ghi đè nhau).
    if (c) { const ai2 = nc.khoaMemCua(c.id); if (ai2) nc.bao(`${ai2} đang sửa đối tượng này (khóa mềm) - phối hợp trước khi sửa.`); if (nc.quyen.coMay) void nc.baoHienDien(); }
    nc.veChon(); nc.veBangTrai(); nc.banThe.hen();
    if (bay && c) { const p = viTriCua(c); if (p) nc.kn.bayToi(p[0], p[1]); }
  };
  const bayToiVanDe = (v: VanDe) => {
    nc.kn.bayToi(v.x, v.z, 180);
    if (/^d[dv]:/.test(v.id)) { datChon({ kieu: v.id.startsWith('dv:') ? 'don-vi' : 'dia-danh', id: v.id.slice(3) }); return; }
    if (nc.opCua(v.id)) datChon({ kieu: 'tao', id: v.id });
    else if (nc.duongHien.some((x) => x.id === v.id)) datChon({ kieu: 'duong-sinh', id: v.id });
    else if (nc.nhaHien.some((x) => x.id === v.id)) datChon({ kieu: 'nha-sinh', id: v.id });
  };
  return { viTriCua, datChon, bayToiVanDe };
};
