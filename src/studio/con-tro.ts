/** CON TRỎ TRÊN BẢN ĐỒ: rê / bấm / kéo theo công cụ (chọn, vẽ, đặt, đo, gizmo). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { MAC_DINH_HH, NHAN_HH } from '../loi/hu-hong';
import * as THREE from 'three';
import { type ThaoTac } from '../loi/the-gioi-patch';
import * as BD from '../loi/bien-doi-hinh';
import * as L from '../loi/loc-chon-studio';
import { mauNha } from '../loi/dung-cong-trinh';
import { chuToaDo, sangLonLat } from '../loi/toa-do';
import { type Diem } from '../loi/kiem-the-gioi';
import { dichHinh } from '../loi/hinh-hoc-duong';
import * as TS from './trinh-sua';
import { hoi, tao } from './dom';
import type { NguCanh } from './ngu-canh';
import { SO_DIEM_VK } from '../loi/vach-ke-mat';

export const khoiConTro = (nc: NguCanh) => {
  // ================================================================ con trỏ trên bản đồ
  const lechLuoi = (v: number) => (nc.batLuoi ? Math.round(v) : v);
  const dichNhom = (k: NonNullable<typeof nc.keo>, p: THREE.Vector3) => BD.dichDinh(k.hinh!, k.chiSo!, lechLuoi(p.x - k.tu![0]), lechLuoi(p.z - k.tu![1]), nc.khepChon());
  const nhanNoi = tao('div', { lop: 'nhan-noi', hidden: true });
  nc.khung.append(nhanNoi);
  let khungCho = 0;
  const xuLyDi = () => {
    khungCho = 0;
    const e = nc.suKienCuoi;
    if (!e) return;
    const p = nc.diemDat(e.clientX, e.clientY);
    nc.conTro = p;
    if (p) { const [kinh, vi] = sangLonLat(p.x, p.z, nc.gocUtm); hoi('#toa-do').textContent = `${chuToaDo(kinh, vi)} · cao ${Math.round(p.y)} m · x ${Math.round(p.x)} z ${Math.round(p.z)}`; }
    if (nc.keo && p) {
      if (nc.keo.kieu === 'ghim') { const k = nc.keo.khoa; const s = nc.nhomGhim.children.find((o) => o.userData.khoa === k); s?.position.set(p.x, p.y + 6, p.z); return; }
      if (nc.keo.kieu === 'nhom') { const r = dichNhom(nc.keo, p); nc.huy(nc.nhomVe); nc.nhomVe.add(nc.net(r.hinh ?? nc.keo.hinh!, r.loi ? '#f43f5e' : '#f8fafc', nc.khepChon(), 2.5)); return; }
      const h = nc.keo.hinh!;
      h[nc.keo.i] = nc.bam([p.x, p.z], e, undefined, nc.chon?.id);
      nc.veBat(nc.batCuoi);
      nc.huy(nc.nhomVe);
      nc.nhomVe.add(nc.net(h, '#f8fafc', nc.khepChon(), 2.5));
      return;
    }
    if (p && (nc.cc === 'duong' || nc.cc === 'vung' || nc.cc === 'nha' || nc.cc === 'ha-tang' || nc.cc === 'vach-ke' || nc.cc === 'cau-thang' || nc.veDaGiac())) {
      const q = nc.bam([p.x, p.z], e, nc.dangVe[nc.dangVe.length - 1]);
      nc.conTro = new THREE.Vector3(q[0], nc.cao(q[0], q[1]), q[1]);
      nc.veBat(nc.batCuoi);
      nc.capNhatGoiY();
    } else if (!nc.keo) nc.veBat(null);
    if (nc.layDiem?.viec === 'lat' && nc.layDiem.diem.length === 1 && p) {
      const q = nc.bam([p.x, p.z], e, nc.layDiem.diem[0]);
      nc.veBat(nc.batCuoi); nc.huy(nc.nhomVe); nc.nhomVe.add(nc.net([nc.layDiem.diem[0], q], '#fb923c', false, 3));
    }
    if (nc.datDan) {
      const q = nc.diemTro(e.clientX, e.clientY);
      nc.datDan.tai = q ? nc.bam([q.x, q.z], e) : null;
      nc.veBat(q ? nc.batCuoi : null);
      nc.veBong();
    }
    if (nc.diChuyen && p) {
      const t = nc.opCua(nc.diChuyen.id); const h0 = nc.diChuyen.hinh;
      nc.huy(nc.nhomVe);
      if (t && h0) nc.nhomVe.add(nc.net(dichHinh(h0, p.x - nc.diChuyen.tu[0], p.z - nc.diChuyen.tu[1]), '#f8fafc', t.loai !== 'them-duong', 2.5));
    }
    if (nc.dangVe.length) nc.veDangVe();
    const g = nc.trungGhim(e.clientX, e.clientY);
    // Đợt 9 Q16 (P8): nhãn TÊN khi rê chuột - ghim, hoặc đối tượng dưới con trỏ ở chế độ Chọn.
    const duoi = !g && nc.cc === 'chon' && p && !nc.keo ? nc.nhat(e.clientX, e.clientY, p) : null;
    const tDuoi = duoi?.kieu === 'tao' ? nc.opCua(duoi.id) : undefined;
    const tenGhim = g ? (g.startsWith('npc:') ? `NPC ${nc.npcWe.ten(g.slice(4)) ?? ''}` : g.startsWith('dd:') ? nc.diaDanh.find((x) => `dd:${x.ma}` === g)?.ten : nc.donVi.find((x) => `dv:${x.ma}` === g)?.ten) : tDuoi ? `${nc.tenOp(tDuoi)} · ${TS.NHAN_LOAI[tDuoi.loai]}` : duoi?.kieu === 'duong-sinh' ? (nc.duongHien.find((x) => x.id === duoi.id)?.d.ten ?? 'Đường (OSM)') : undefined;
    nhanNoi.hidden = !tenGhim;
    if (tenGhim) { const r = nc.khung.getBoundingClientRect(); nhanNoi.textContent = tenGhim; nhanNoi.style.left = `${e.clientX - r.left}px`; nhanNoi.style.top = `${e.clientY - r.top}px`; }
    nc.khung.classList.toggle('tren-diem', Boolean(g || (nc.cc === 'chon' && nc.trungDinh(e.clientX, e.clientY))));
  };
  const bamBanDo = (e: PointerEvent) => {
    const p = nc.diemDat(e.clientX, e.clientY);
    if (nc.datDan) { const q = nc.diemTro(e.clientX, e.clientY); if (q) nc.datBanDan(nc.bam([q.x, q.z], e)); return; }
    if (p && nc.npcWe.bamDat([p.x, p.z])) return; // ST6: đang chờ đặt NPC (`?npc=`)
    if (nc.layDiem) { if (p) nc.xongLayDiem(nc.bam([p.x, p.z], e, nc.layDiem.diem[0])); return; }
    if (nc.ganCho) { nc.xongGan(nc.nhat(e.clientX, e.clientY, p)); return; }
    if (nc.diChuyen) {
      if (p) nc.apLenh(TS.thayHinh(nc.ds, nc.diChuyen.id, dichHinh(nc.diChuyen.hinh, p.x - nc.diChuyen.tu[0], p.z - nc.diChuyen.tu[1])));
      nc.diChuyen = null; nc.huy(nc.nhomVe); nc.capNhatGoiY();
      return;
    }
    if (nc.cc === 'chon' && nc.nhomCum.children.length) {
      for (const sp of nc.nhomCum.children) { const s2 = nc.raManHinh(sp.position.x, sp.position.y, sp.position.z); if (s2 && Math.hypot(s2[0] - e.clientX, s2[1] - e.clientY) < 16) { nc.kn.bayToi(sp.position.x, sp.position.z, Math.max(80, nc.may.position.distanceTo(nc.dk.target) / 3)); return; } }
    }
    if (nc.cc === 'chon' && nc.kv?.dangSua()) { nc.kv.chonPhan(nc.kv.nhatPhan(nc.ndc(e.clientX, e.clientY))); return; }
    if (nc.tpBat()) {
      // E2b: bấm ngoài đỉnh / cạnh = bỏ phần chọn thành phần (Shift giữ); bấm trong hình ở chế độ Mặt = chọn cả mặt. Bấm đối tượng KHÁC thì
      // chọn nó như thường (thoát chế độ thành phần).
      if (nc.trungDinh(e.clientX, e.clientY)) return;
      const c = nc.nhat(e.clientX, e.clientY, p);
      if (!c || c.id === nc.chon?.id) {
        if (nc.cheDoTP === 'mat') nc.tpDinh = c ? nc.hinhChon()!.map((_, i) => i) : [];
        else if (!e.shiftKey) { nc.tpDinh = []; nc.tpCanh = []; }
        nc.veChon(); nc.veBangTrai(); return;
      }
    }
    if (nc.cc === 'chon') {
      const c = nc.nhat(e.clientX, e.clientY, p);
      // Đợt 9 Q10 (Z5): Shift + bấm tuyến khác = chọn THÊM; Ctrl + bấm tuyến đang chọn = bỏ chọn tuyến đó.
      if (e.shiftKey && nc.chon && c && c.id !== nc.chon.id && ((nc.laTuyen(nc.chon) && nc.laTuyen(c)) || (nc.chon.kieu === 'tao' && c.kieu === 'tao'))) {
        if (!nc.chonThem.some((x) => x?.id === c.id)) nc.chonThem.push(c);
        nc.veChon(); nc.veBangTrai(); return;
      }
      if ((e.ctrlKey || e.metaKey) && c && (c.id === nc.chon?.id || nc.chonThem.some((x) => x?.id === c.id))) {
        if (c.id === nc.chon?.id) { const ke = nc.chonThem.shift() ?? null; nc.datChon(ke, false, true); } else { nc.chonThem = nc.chonThem.filter((x) => x?.id !== c.id); nc.veChon(); nc.veBangTrai(); }
        return;
      }
      nc.chonThem = [];
      nc.datChon(c); return;
    }
    if (!p) return;
    const xz: Diem = [p.x, p.z];
    if (nc.cc === 'duong' || nc.cc === 'vung' || nc.cc === 'nha' || nc.cc === 'ha-tang' || nc.cc === 'vach-ke' || nc.cc === 'cau-thang' || nc.veDaGiac()) {
      const laTuyen = nc.cc === 'duong' || nc.cc === 'ha-tang' || nc.cc === 'cau-thang' || (nc.cc === 'vach-ke' && !nc.veDaGiac());
      if (laTuyen && nc.dangVe.length >= 2 && nc.gan(e.clientX, e.clientY, ...nc.dangVe[nc.dangVe.length - 1])) { nc.xongVe(); return; }
      if (!laTuyen && nc.dangVe.length >= 3 && nc.gan(e.clientX, e.clientY, ...nc.dangVe[0])) { nc.xongVe(); return; }
      const q = nc.bam(xz, e, nc.dangVe[nc.dangVe.length - 1]);
      nc.dangVe.push(q); nc.dangVeBat.push(nc.batCuoi && nc.batCuoi.id !== '_dang-ve' ? { ...nc.batCuoi } : null);
      // ST4: vạch kẻ số điểm cố định (ô đỗ, mũi tên, tròn...) tự xong khi đủ điểm.
      if (nc.cc === 'vach-ke' && SO_DIEM_VK[nc.tuyChon.vk.kieu] && nc.dangVe.length >= SO_DIEM_VK[nc.tuyChon.vk.kieu]) { nc.xongVe(); return; }
      nc.veDangVe(); nc.capNhatGoiY(); return;
    }
    if (nc.cc === 'mo-hinh') {
      if (!nc.moDangChon) { const c = nc.nhat(e.clientX, e.clientY, p); if (c?.kieu === 'tao' && nc.opCua(c.id)?.loai === 'them') nc.datChon(c); else nc.thuVien.moHopDat(); return; }
      // ST3 (b): "Xếp chồng" -> đặt lên đỉnh bao mô hình bên dưới (bấm nhiều lần cùng chỗ = chồng lên nhau).
      const mo = nc.moDangChon;
      void nc.yDatMoi(mo, p.x, p.z).then((y) => {
        const kq = TS.themMoHinh(nc.ds, mo, p.x, p.z);
        nc.apLenh(y === undefined ? kq.ds : TS.doiMoHinh(kq.ds, kq.id, { y }));
        return nc.veThem().then(() => nc.datChon({ kieu: 'tao', id: kq.id }));
      });
      return;
    }
    if (nc.cc === 'dia-hinh' && nc.tuyChon.co.kieu === 'cham') { nc.apLenh(TS.themDoCao(nc.ds, p.x, p.z, nc.tuyChon.banKinh, nc.tuyChon.doi)); return; }
    if (nc.cc === 'dia-hinh') return; // nét cọ / sơn: xử lý ở `pointerdown` riêng
    if (nc.cc === 'cong-trinh' && nc.tuyChon.mauNhanh !== 'nha') {
      // Đợt 9 Q14 (đợt 8 P12): MẪU NHANH - sinh sẵn các thao tác thường dùng, sửa tiếp như đối tượng vẽ tay.
      const [x, z] = [p.x, p.z];
      let ds2: ThaoTac[] = [...nc.ds]; let id = '';
      if (nc.tuyChon.mauNhanh === 'vong-xoay') {
        const R = 14;
        const vong: Diem[] = Array.from({ length: 25 }, (_, i): Diem => [x + Math.cos((i / 24) * Math.PI * 2) * R, z + Math.sin((i / 24) * Math.PI * 2) * R]);
        vong[24] = [...vong[0]] as Diem;
        const r = TS.themDuongMoi(ds2, vong, 'tertiary', 'Vòng xoay'); ds2 = TS.suaThuocTinh(r.ds, r.id, { rong: 8, motChieu: true, tocDo: 30 }); id = r.id;
        ds2 = TS.themVung(ds2, 'vuon-cay', Array.from({ length: 16 }, (_, i): Diem => [x + Math.cos((i / 16) * Math.PI * 2) * (R - 5.5), z + Math.sin((i / 16) * Math.PI * 2) * (R - 5.5)]));
      } else if (nc.tuyChon.mauNhanh === 'cong-vien') {
        const a = 22;
        ds2 = TS.themVung(ds2, 'vuon-cay', [[x - a, z - a], [x + a, z - a], [x + a, z + a], [x - a, z + a]]);
        id = ds2[ds2.length - 1].id;
        for (const [p0, p1] of [[[x - a, z], [x + a, z]], [[x, z - a], [x, z + a]]] as Array<[Diem, Diem]>) { const r = TS.themDuongMoi(ds2, [p0, p1], 'path', 'Lối đi công viên'); ds2 = TS.suaThuocTinh(r.ds, r.id, { mat: 'gach', rong: 2 }); }
        ds2 = TS.themSuaDat(ds2, { loai: 'son-dat', lop: 'co', diem: [[x - a + 4, z], [x + a - 4, z]], banKinh: a - 2 }).ds;
      } else if (nc.tuyChon.mauNhanh === 'pin-mat-troi') {
        for (let k = 0; k < 4; k += 1) { const r = TS.themHaTang(ds2, 'pin-mat-troi', [[x - 15, z + k * 4.5], [x + 15, z + k * 4.5]]); ds2 = r.ds; id ||= r.id; }
      } else {
        const r = TS.themMoHinh(ds2, 'cong-chao', x, z); ds2 = r.ds; id = r.id;
      }
      nc.apLenh(ds2); nc.datCongCu('chon'); if (id) nc.datChon({ kieu: 'tao', id });
      return;
    }
    if (nc.cc === 'cong-trinh') { const o = nc.tuyChon.ct; const r = TS.themCongTrinhTs(nc.ds, p.x, p.z, 0, mauNha({ rong: o.rong, sau: o.sau, soTang: o.soTang, mai: o.mai, thang: o.thang }), { rong: o.rong, sau: o.sau, soTang: o.soTang }); nc.apLenh(r.ds); nc.datCongCu('chon'); nc.datChon({ kieu: 'tao', id: r.id }); return; }
    if (nc.cc === 'hu-hong') { const md = MAC_DINH_HH[nc.tuyChon.kieuHh]; const r = TS.themHuHong(nc.ds, nc.tuyChon.kieuHh, p.x, p.z, md.r, md.sau); nc.apLenh(r.ds); nc.capNhatGoiY(); nc.bao(`Đã đặt ${NHAN_HH[nc.tuyChon.kieuHh].toLowerCase()} - đặt tiếp, hoặc V để sửa.`); return; }
    if (nc.cc === 'do') { nc.diemDo.push(xz); nc.veDo(); nc.veBangTrai(); nc.capNhatGoiY(); return; }
    if (nc.cc === 'rai' || nc.cc === 'co-rai') return; // rải theo nét: xử lý ở pointerdown riêng
    if (nc.cc === 'diem') nc.moFormDiaDanhMoi(xz);
  };
  nc.ve.domElement.addEventListener('pointermove', (e) => { nc.troTrenKhung = true; nc.suKienCuoi = e; if (!khungCho) khungCho = requestAnimationFrame(xuLyDi); });
  nc.ve.domElement.addEventListener('pointerleave', () => { nc.troTrenKhung = false; if (nc.datDan) { nc.datDan.tai = null; nc.huy(nc.nhomBong); } });
  nc.ve.domElement.addEventListener('pointerdown', (e) => {
    nc.xuong = { x: e.clientX, y: e.clientY };
    if (e.button !== 0 || nc.cc !== 'chon' || nc.kn.cheDo() === 'mat-dat') return;
    const td = nc.trungDinh(e.clientX, e.clientY);
    const g = !td ? nc.trungGhim(e.clientX, e.clientY) : null;
    const ghimSuaDuoc = Boolean(g && nc.quyen.sua && nc.chon && `${nc.chon.kieu === 'npc' ? 'npc' : nc.chon.kieu === 'dia-danh' ? 'dd' : 'dv'}:${nc.chon.id}` === g);
    if (!td && !ghimSuaDuoc) return;
    // Bắt sự kiện TRƯỚC MapControls (đăng ký sau nhưng chặn bằng enabled = false) để kéo đỉnh / ghim không dời bản đồ.
    nc.dk.enabled = false;
    nc.ve.domElement.setPointerCapture(e.pointerId);
    nc.khung.classList.add('keo');
    if (td && nc.tpBat()) {
      // E2b: chế độ thành phần - Shift + bấm = thêm / bỏ đỉnh (cạnh); bấm thường = chọn nó (giữ phần chọn nếu đã có) rồi kéo CẢ NHÓM.
      const h = [...nc.hinhChon()!];
      if (nc.cheDoTP === 'mat' || (nc.cheDoTP === 'dinh') !== (td.kieu === 'dinh')) { nc.dk.enabled = true; nc.ve.domElement.releasePointerCapture(e.pointerId); nc.khung.classList.remove('keo'); return; }
      // ST2 (c): Ctrl + bấm = bỏ nút (cạnh) khỏi phần chọn; Shift + bấm = thêm / bỏ; bấm thường giữ nhóm nếu nút đã chọn.
      const phim = { shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey };
      const coPhim = phim.shift || phim.ctrl;
      if (nc.cheDoTP === 'dinh') { if (coPhim || !nc.tpDinh.includes(td.i)) nc.tpDinh = L.chonNut(nc.tpDinh, td.i, phim); }
      else if (coPhim || !nc.tpCanh.includes(td.i)) nc.tpCanh = L.chonNut(nc.tpCanh, td.i, phim);
      nc.veChon(); nc.veBangTrai();
      const p0 = nc.diemDat(e.clientX, e.clientY);
      if (coPhim || !p0) { nc.dk.enabled = true; nc.khung.classList.remove('keo'); return; }
      nc.keo = { kieu: 'nhom', i: td.i, hinh: h, chiSo: nc.dinhTP(), tu: [p0.x, p0.z] };
    } else if (td && td.kieu === 'dinh' && (e.shiftKey || e.ctrlKey || e.metaKey) && nc.coTP()) {
      // ST2 (c): Shift / Ctrl + bấm nút khi chưa ở chế độ thành phần = vào chế độ Đỉnh, nút đang chọn (nếu có) + nút này.
      const cu = nc.dinhChon >= 0 ? [nc.dinhChon] : [];
      nc.datTP('dinh');
      nc.tpDinh = L.chonNut(cu, td.i, { shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey });
      nc.veChon(); nc.veBangTrai();
      nc.dk.enabled = true; nc.khung.classList.remove('keo');
      return;
    } else if (td) {
      const h = [...nc.hinhChon()!];
      if (td.kieu === 'giua') { const a = h[td.i]; const b = h[(td.i + 1) % h.length]; h.splice(td.i + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); nc.keo = { kieu: 'giua', i: td.i + 1, hinh: h }; }
      else { nc.keo = { kieu: 'dinh', i: td.i, hinh: h }; nc.dinhChon = td.i; nc.doanChon = -1; }
    } else nc.keo = { kieu: 'ghim', i: 0, khoa: g! };
  }, { capture: true });
  return { lechLuoi, dichNhom, bamBanDo };
};
