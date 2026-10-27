/** CHÉP / DÁN có BÓNG MỜ (E0 + E2c): di chuyển, sao chép, chế độ đặt bản dán theo con trỏ (bắt cả mái nhà), xoay R. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { type ThaoTac } from '../loi/the-gioi-patch';
import * as DB from '../loi/dan-bong';
import { tamDaGiac, type Diem } from '../loi/kiem-the-gioi';
import * as TS from './trinh-sua';
import { tao } from './dom';
import type { NguCanh } from './ngu-canh';

export const khoiDanBong = (nc: NguCanh) => {
  const batDauDiChuyen = () => {
    const h = nc.hinhChon();
    if (!nc.chon || nc.chon.kieu !== 'tao' || !h) { nc.bao('Chọn một đường mới, nhà mới hoặc vùng để di chuyển (mô hình 3D thì kéo tay cầm).'); return; }
    const tu: Diem = nc.conTro ? [nc.conTro.x, nc.conTro.z] : tamDaGiac(h);
    nc.diChuyen = { id: nc.chon.id, hinh: [...h], tu };
    nc.goiY('Di chuyển: rê chuột tới chỗ mới rồi bấm để đặt; Esc hủy.');
  };
  // E0: CHÉP mọi đối tượng đang chọn (kể cả chọn nhiều, đường / nhà sinh từ OSM -> bản sao vẽ mới); luôn báo kết quả.
  const saoChep = () => {
    const mau: ThaoTac[] = []; const boQua: string[] = [];
    for (const c of [nc.chon, ...nc.chonThem]) {
      if (c?.kieu === 'tao') { const t = nc.opCua(c.id); const ly = t ? TS.lyDoKhongChep(t) : null; if (t && ly) boQua.push(`${TS.NHAN_LOAI[t.loai]}: ${ly}`); else if (t) mau.push(t); }
      else if (c?.kieu === 'duong-sinh') { const x = nc.duongHien.find((q) => q.id === c.id); if (x) mau.push(TS.mauDuongSinh(x.d)); }
      else if (c?.kieu === 'nha-sinh') { const x = nc.nhaHien.find((q) => q.id === c.id); if (x) mau.push(TS.mauNhaSinh(x.n)); }
    }
    const chuBo = boQua.length ? ` (bỏ qua ${boQua.length}: ${boQua.join('; ')})` : '';
    if (!mau.length) { nc.bao(boQua.length ? `Không chép được${chuBo}.` : 'Chọn đối tượng rồi Ctrl+C để sao chép.'); return; }
    nc.banSao = mau;
    // E2c: điểm gốc = điểm con trỏ lúc chép nếu nó nằm TRÊN phần chọn, không thì tâm nhóm; rồi vào chế độ đặt (bóng mờ theo chuột).
    const q = nc.troTrenKhung && nc.suKienCuoi ? diemTro(nc.suKienCuoi.clientX, nc.suKienCuoi.clientY) : null;
    nc.gocSao = DB.gocBanSao(mau, q ? [q.x, q.z] : null);
    const luu = TS.luuBanSao(nc.khoPhien, mau);
    nc.datDan = null; vaoDatDan();
    nc.bao(`Đã sao chép ${mau.length} đối tượng${chuBo} - rê chuột để thấy bóng, bấm / Ctrl+V để dán.${luu ? '' : ' Bộ nhớ tạm của trình duyệt không ghi được - bản sao mất khi tải lại.'}`);
  };
  // E2c: con trỏ cho DÁN - bắt cả MÁI nhà (tia chỉ trúng địa hình thì trỏ vào mái lại ra điểm đất PHÍA SAU nhà ở góc nghiêng).
  const diemTro = (cx: number, cy: number): THREE.Vector3 | null => {
    nc.tia.setFromCamera(nc.ndc(cx, cy), nc.may);
    const ds0: THREE.Object3D[] = [nc.diaHinh]; if (nc.vanhStudio) ds0.push(nc.vanhStudio.diaHinh); if (nc.nhaLuoi?.visible) ds0.push(nc.nhaLuoi);
    return nc.tia.intersectObjects(ds0, true)[0]?.point ?? null;
  };
  const nhomBong = new THREE.Group(); nc.canh.add(nhomBong);
  const vlBongNet = new THREE.LineBasicMaterial({ color: '#38bdf8', depthTest: false, transparent: true, opacity: 0.85 });
  const vlBongMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', depthTest: false, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
  // BÓNG MỜ: hình chiếu ~40% của cả nhóm tại điểm đặt (cùng phép `datOp` với bản dán thật).
  const veBong = () => {
    nc.huy(nhomBong);
    const goc = nc.gocSao ?? DB.tamNhom(nc.banSao);
    if (!nc.datDan?.tai || !goc) return;
    for (const h of DB.hinhBong(nc.banSao, goc, nc.datDan.tai, nc.datDan.quay)) {
      const v = h.diem.map(([x, z]) => new THREE.Vector3(x, nc.cao(x, z) + 2, z));
      const l = h.khep ? new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(v), vlBongNet) : new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), vlBongNet);
      l.renderOrder = 11; nhomBong.add(l);
      if (!h.khep || v.length < 3) continue;
      const tg = THREE.ShapeUtils.triangulateShape(h.diem.map(([x, z]) => new THREE.Vector2(x, z)), []);
      const g = new THREE.BufferGeometry().setFromPoints(v); g.setIndex(tg.flat());
      const m = new THREE.Mesh(g, vlBongMat); m.renderOrder = 11; nhomBong.add(m);
    }
  };
  const goiYDan = () => nc.goiY(`Dán ${nc.banSao.length} đối tượng${nc.datDan?.quay ? ` (xoay ${(((-nc.datDan.quay % 4) + 4) % 4) * 90}° theo kim đồng hồ)` : ''}: rê chuột trên bản đồ rồi bấm hoặc Ctrl+V để đặt (dán liên tiếp được); R / Shift+R xoay 90°; Esc thôi.`);
  const vaoDatDan = () => {
    if (!nc.banSao.length) { nc.bao('Chưa có gì để dán - chọn đối tượng rồi Ctrl+C.'); return; }
    nc.datDan ??= { quay: 0, tai: null };
    nc.khung.classList.add('dat-dan');
    goiYDan();
  };
  const thoatDatDan = () => { nc.datDan = null; nc.huy(nhomBong); nc.khung.classList.remove('dat-dan'); nc.goiY(null); nc.capNhatGoiY(); };
  // E0 + E2c: ĐẶT bản dán tại `tai` (điểm gốc trùng `tai`, xoay theo R); cả nhóm = MỘT bước hoàn tác; chọn sẵn các bản dán; ở lại chế độ đặt.
  const datBanDan = (tai: Diem) => {
    const r = TS.danNhieu(nc.ds, nc.banSao, tai, nc.gocSao, nc.datDan?.quay ?? 0);
    const chuBo = r.boQua.length ? ` (bỏ qua ${r.boQua.length}: ${r.boQua.join('; ')})` : '';
    if (!r.moi.length) { nc.bao(`Không dán được${chuBo}.`); return; }
    if (!nc.apLenh(r.ds)) return;
    nc.chonNhieu(r.moi);
    vaoDatDan();
    nc.bao(`Đã dán ${r.moi.length} đối tượng tại con trỏ${chuBo} - bấm tiếp để dán nữa, Esc thôi.`);
  };
  // Ctrl+V: con trỏ đang trên bản đồ -> đặt ngay ở đó; không thì vào chế độ đặt (KHÔNG dán giữa khung - E2c).
  const dan = () => {
    if (!nc.banSao.length) { nc.bao('Chưa có gì để dán - chọn đối tượng rồi Ctrl+C.'); return; }
    const q = nc.troTrenKhung && nc.suKienCuoi ? diemTro(nc.suKienCuoi.clientX, nc.suKienCuoi.clientY) : null;
    const tai = nc.datDan?.tai ?? (q ? nc.bam([q.x, q.z], nc.suKienCuoi!) : null);
    if (tai) datBanDan(tai); else { vaoDatDan(); nc.bao('Rê chuột lên bản đồ để thấy bóng bản dán, bấm để đặt.'); }
  };
  return { batDauDiChuyen, saoChep, diemTro, nhomBong, veBong, goiYDan, vaoDatDan, thoatDatDan, datBanDan, dan };
};
