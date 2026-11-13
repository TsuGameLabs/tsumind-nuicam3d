/** NÉT CỌ / SƠN địa hình (đợt 9 Q14): kéo giữ chuột (bút theo áp lực), thả = một thao tác hoàn tác được. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { chieuLenDoan, type Diem } from '../loi/kiem-the-gioi';
import { batDiem } from '../loi/hinh-hoc-duong';
import { chenDinh } from '../loi/the-gioi-patch';
import * as TS from './trinh-sua';
import { tao } from './dom';
import type { NguCanh } from './ngu-canh';

export const khoiNetCo = (nc: NguCanh) => {
  // ---- Đợt 9 Q14 (TER-01..03, 06): NÉT CỌ / SƠN - kéo giữ chuột (bút: theo áp lực) trên bản đồ; thả = một thao tác hoàn tác được.
  let netCo: { diem: Diem[]; apLuc: number[] } | null = null;
  nc.ve.domElement.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || nc.kn.cheDo() === 'mat-dat' || !((nc.cc === 'dia-hinh' && nc.tuyChon.co.kieu !== 'cham') || (nc.cc === 'rai' && nc.tuyChon.rai.cheDo === 'net') || nc.cc === 'co-rai')) return;
    const p = nc.diemDat(e.clientX, e.clientY);
    if (!p) return;
    nc.dk.enabled = false;
    nc.ve.domElement.setPointerCapture(e.pointerId);
    netCo = { diem: [[p.x, p.z]], apLuc: [e.pointerType === 'pen' && nc.tuyChon.co.apLuc ? e.pressure || 0.5 : 1] };
  }, { capture: true });
  nc.ve.domElement.addEventListener('pointermove', (e) => {
    if (!netCo) return;
    const p = nc.diemDat(e.clientX, e.clientY);
    if (!p) return;
    const cuoi = netCo.diem[netCo.diem.length - 1];
    const r = nc.cc === 'co-rai' ? nc.tuyChon.coRai.banKinh : nc.cc === 'rai' ? nc.tuyChon.rai.banKinh : nc.tuyChon.co.kieu === 'son' ? nc.tuyChon.co.banKinhSon : nc.tuyChon.co.banKinh;
    if (Math.hypot(p.x - cuoi[0], p.z - cuoi[1]) < Math.max(0.5, r / 4) || netCo.diem.length >= 500) return;
    // ST5: cọ cỏ vẽ nét xanh rộng đúng bán kính (thấy trước vùng sẽ phủ).
    netCo.diem.push([p.x, p.z]); netCo.apLuc.push(e.pointerType === 'pen' && nc.tuyChon.co.apLuc ? e.pressure || 0.5 : 1);
    nc.huy(nc.nhomVe); nc.nhomVe.add(netCo.diem.length > 1 ? nc.net(netCo.diem, nc.cc === 'co-rai' ? '#4ade80' : nc.tuyChon.co.kieu === 'son' ? '#a3e635' : '#f97316', false, 3) : new THREE.Group());
  });
  const ketNet = () => {
    if (!netCo) return;
    const n = netCo; netCo = null; nc.dk.enabled = true; nc.huy(nc.nhomVe);
    if (nc.cc === 'rai') { nc.taoRai({ diem: n.diem }); return; }
    if (nc.cc === 'co-rai') { const o = nc.tuyChon.coRai; nc.apLenh(TS.themCoRai(nc.ds, n.diem, { banKinh: o.banKinh, matDo: o.matDo, ...(o.kieu !== 'co' ? { kieu: o.kieu } : {}) }).ds); nc.bao('Đã rải cỏ - tô lại chỗ cũ không dày thêm; mỗi nét một bước hoàn tác.'); return; }
    const o = nc.tuyChon.co;
    if (o.kieu === 'son') { nc.apLenh(TS.themSuaDat(nc.ds, { loai: 'son-dat', lop: o.lop, diem: n.diem, banKinh: o.banKinhSon, ...(o.tuDong ? { tuDong: true } : {}) }).ds); return; }
    if (o.kieu === 'cham') return;
    const coApLuc = n.apLuc.some((v) => v !== 1);
    nc.apLenh(TS.themSuaDat(nc.ds, { loai: 'net-co', kieu: o.kieu, diem: n.diem, banKinh: o.banKinh, cuong: o.kieu === 'phang' || o.kieu === 'muot' ? Math.min(1, o.cuong) : o.cuong, falloff: o.falloff, ...(coApLuc ? { apLuc: n.apLuc.map((v) => Math.round(v * 100) / 100) } : {}), ...(o.kieu === 'phang' && o.muc !== null ? { muc: o.muc } : {}) }).ds);
  };
  nc.ve.domElement.addEventListener('pointerup', ketNet);
  nc.ve.domElement.addEventListener('pointercancel', ketNet);
  nc.ve.domElement.addEventListener('pointerup', (e) => {
    const laBam = Boolean(nc.xuong && Math.hypot(e.clientX - nc.xuong.x, e.clientY - nc.xuong.y) <= 5);
    if (nc.keo) {
      nc.dk.enabled = true; nc.khung.classList.remove('keo');
      const k = nc.keo; nc.keo = null; nc.huy(nc.nhomVe);
      // Vị trí CUỐI lấy từ chính sự kiện thả: `pointermove` xử lý theo khung hình - máy chậm (1-3 khung/giây) thả chuột trước khi
      // khung kịp chạy thì cú kéo bị mất (đo 17/10 trên Chromium không card đồ họa).
      const pTha = nc.diemDat(e.clientX, e.clientY);
      if (k.kieu === 'ghim') { if (!laBam) void nc.doiViTriGhim(k.khoa!, pTha ?? nc.conTro); else nc.veGhim(); return; }
      if (k.kieu === 'nhom') {
        if (laBam || !pTha) { nc.veChon(); return; }
        const r = nc.dichNhom(k, pTha);
        if (!r.hinh) { nc.bao(`Không dời được: ${r.loi}.`); nc.veChon(); return; }
        nc.apLenh(TS.thayHinh(nc.ds, nc.chon!.id, r.hinh));
        return;
      }
      if (pTha && !laBam) k.hinh![k.i] = nc.bam([pTha.x, pTha.z], e, undefined, nc.chon?.id);
      const batTha = nc.batCuoi;
      nc.veBat(null);
      // E0: BẤM (không kéo) chấm giữa đoạn của TUYẾN = chọn đoạn đó (Xóa đoạn -> hai tuyến); kéo = thêm đỉnh như cũ.
      if (laBam && k.kieu === 'giua' && !nc.khepChon()) { nc.doanChon = k.i - 1; nc.dinhChon = -1; nc.veChon(); nc.veBangTrai(); return; }
      if (!laBam || k.kieu === 'giua') {
        let ds2 = TS.thayHinh(nc.ds, nc.chon!.id, k.hinh!);
        // Kéo đỉnh của đường mới vào THÂN đường khác = nối thành nút giao (chèn đỉnh vào đường đó).
        if (nc.opCua(nc.chon!.id)?.loai === 'them-duong' && batTha?.kieu === 'canh') ds2 = TS.noiVaoDuong(ds2, [batTha], [k.hinh![k.i]], (d0, q) => chenDinh(d0, q, 0.5));
        nc.apLenh(ds2);
      }
      else { nc.veChon(); nc.veBangTrai(); }
      return;
    }
    if (!laBam || nc.gizmo.dragging || nc.kv?.dangKeo() || e.button !== 0) return;
    if (e.pointerType === 'touch') {
      const t = performance.now();
      if (chamTruoc && t - chamTruoc.t < 320 && Math.hypot(e.clientX - chamTruoc.x, e.clientY - chamTruoc.y) < 14) { chamTruoc = null; nhapDup(e.clientX, e.clientY); return; }
      chamTruoc = { x: e.clientX, y: e.clientY, t };
    }
    nc.bamBanDo(e);
  });
  /**
   * NHẤP ĐÚP (chuột) / CHẠM ĐÚP (ngón tay): đang vẽ = xong; trên ĐỈNH của đối tượng đang chọn = xóa đỉnh; trên CẠNH = thêm đỉnh ở đó;
   * trên đường sinh đang chọn = thêm điểm vào đường (làm điểm nối) mà không phải tạo bản sao.
   */
  /** Đợt 9 Q10 (Z3): nhấp đúp lên ĐƯỜNG SINH (OSM) = vào "Sửa hình dạng" (bản sao kéo đỉnh được); Shift + nhấp đúp = chèn điểm nối. */
  const suaHinhDuongSinh = (id: string) => {
    const x = nc.duongHien.find((q) => q.id === id);
    if (!x) return false;
    const r = TS.saoDuongSinh(nc.ds, { id, ...x.d });
    nc.apLenh(r.ds); nc.datChon({ kieu: 'tao', id: r.id });
    nc.bao('Đang sửa hình dạng: kéo đỉnh, nhấp đúp lên đường để thêm đỉnh (bản gốc đã ẩn).');
    return true;
  };
  const nhapDup = (cx: number, cy: number, shift = false) => {
    if (nc.dangVe.length) { nc.dangVe.pop(); nc.dangVeBat.pop(); nc.xongVe(); return; }
    if (nc.cc === 'chon' && !nc.chon && !nc.kv?.dangSua()) {
      const p0 = nc.diemDat(cx, cy);
      const c0 = p0 ? nc.nhat(cx, cy, p0) : null;
      if (c0?.kieu === 'duong-sinh') { suaHinhDuongSinh(c0.id); return; }
    }
    if (nc.cc !== 'chon' || !nc.chon || nc.kv?.dangSua()) return;
    const h = nc.hinhChon();
    const td = nc.trungDinh(cx, cy);
    if (h && td?.kieu === 'dinh') { nc.dinhChon = td.i; nc.xoaDinhChon(); return; }
    const p = nc.diemDat(cx, cy);
    if (!p) return;
    if (h) {
      const khep = nc.khepChon();
      let tot = -1; let kc = 12;
      for (let i = 0; i < h.length - (khep ? 0 : 1); i += 1) { const l = nc.kcManHinhDoan(cx, cy, h[i], h[(i + 1) % h.length]); if (l < kc) { kc = l; tot = i; } }
      if (tot < 0) return;
      const q = chieuLenDoan([p.x, p.z], h[tot], h[(tot + 1) % h.length]).diem;
      const moi = [...h]; moi.splice(tot + 1, 0, [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100]);
      nc.dinhChon = tot + 1;
      nc.apLenh(TS.thayHinh(nc.ds, nc.chon.id, moi));
      nc.bao('Đã thêm đỉnh. Nhấp đúp lên đỉnh để xóa.');
      return;
    }
    if (nc.chon.kieu === 'duong-sinh') {
      const x = nc.duongHien.find((q) => q.id === nc.chon!.id);
      const b = x ? batDiem([p.x, p.z], [{ id: x.id, diem: x.d.diem }], 30) : null;
      if (b?.kieu === 'canh' && !shift) { suaHinhDuongSinh(nc.chon.id); return; }
      if (b?.kieu === 'canh') { nc.apLenh(TS.noiVaoDuong(nc.ds, [b], [b.diem], (d0, q) => chenDinh(d0, q, 0.5))); nc.bao('Đã thêm điểm vào đường (bắt vào đó để nối đường mới thành nút giao).'); }
    }
  };
  nc.ve.domElement.addEventListener('dblclick', (e) => { e.preventDefault(); nhapDup(e.clientX, e.clientY, e.shiftKey); });
  let chamTruoc: { x: number; y: number; t: number } | null = null;
  nc.ve.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
};
