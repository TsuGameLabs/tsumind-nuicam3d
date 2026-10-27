/** TƯƠNG TÁC (đợt 9 Q16): gizmo / chọn, Outliner, camera. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { type ThaoTac } from '../loi/the-gioi-patch';
import * as BD from '../loi/bien-doi-hinh';
import * as TS from './trinh-sua';
import { tao } from './dom';
import { type Chon } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiTuongTac = (nc: NguCanh) => {
  // ================================================================ đợt 9 Q16: TƯƠNG TÁC (W4.3 gizmo / chọn, W4.4 Outliner / camera / phím)
  const idDangChon = (): string[] => [nc.chon, ...nc.chonThem].filter((c): c is NonNullable<Chon> => Boolean(c) && c!.kieu === 'tao').map((c) => c.id);
  const tenOp = (t: ThaoTac): string => {
    const o = t as ThaoTac & { ten?: string | null; mo?: string; kieu?: string };
    return o.ten || (t.loai === 'them' ? nc.thuVien.tenCua(o.mo ?? '') : '') || `${TS.NHAN_LOAI[t.loai]} ${t.id}`;
  };
  const chonNhieu = (ids: string[]) => {
    const co = ids.filter((id) => nc.opCua(id) && !nc.khoaDT.has(id));
    if (!co.length) { nc.datChon(null); return; }
    nc.chonThem = co.slice(1).map((id) => ({ kieu: 'tao', id }));
    nc.datChon({ kieu: 'tao', id: co[0] }, false, true);
    nc.veChon(); nc.veBangTrai();
  };
  /** E2a: áp lật / co giãn lên phần chọn = MỘT bước hoàn tác; báo số đã đổi + lý do bỏ qua. */
  const apBienDoi = (r: BD.KetQuaBienDoi, viec: string) => {
    if (!r.doi.length) { nc.bao(r.bo.length ? `Không ${viec} được: ${r.bo[0].lyDo}.` : 'Chọn đối tượng trước.'); return; }
    if (!nc.apLenh(r.ds)) return;
    nc.bao(`Đã ${viec} ${r.doi.length} đối tượng${r.bo.length ? `; bỏ qua ${r.bo.length} (${r.bo[0].lyDo})` : ''}.`);
  };
  // E2c: LẬT theo đường tự vẽ / XOAY quanh điểm bấm - đỉnh chọn (chế độ thành phần) hoặc các đối tượng chọn; một bước hoàn tác.
  const batDauLayDiem = (viec: 'lat' | 'xoay') => {
    if (!idDangChon().length) { nc.bao('Chọn đối tượng (hoặc đỉnh ở chế độ thành phần) trước.'); return; }
    if (nc.datDan) nc.thoatDatDan();
    nc.layDiem = { viec, diem: [] };
    nc.goiY(viec === 'lat' ? 'Lật theo đường: bấm HAI điểm trên bản đồ làm trục (bắt điểm như vẽ; Shift: góc 15°); Esc thôi.' : `Xoay quanh điểm: bấm MỘT điểm làm tâm - xoay ${nc.gocXoayDiem}° (dương = theo kim đồng hồ; đổi ở khối Lật / co giãn); Esc thôi.`);
  };
  const thoiLayDiem = () => { nc.layDiem = null; nc.huy(nc.nhomVe); nc.goiY(null); nc.capNhatGoiY(); };
  return { idDangChon, tenOp, chonNhieu, apBienDoi, batDauLayDiem, thoiLayDiem };
};
