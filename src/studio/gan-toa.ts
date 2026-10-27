/** GẮN ĐỊA DANH / ĐƠN VỊ VÀO TÒA NHÀ (E2d) + khối Mặt / Lật / Co giãn của bảng trái: lấy điểm trên bản đồ, khung tòa, lõi gan-toa.ts. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { type ThaoTac } from '../loi/the-gioi-patch';
import * as BD from '../loi/bien-doi-hinh';
import * as GT from '../loi/gan-toa';
import { KICH_CONG_TRINH } from '../loi/cong-trinh';
import { type Diem } from '../loi/kiem-the-gioi';
import * as TS from './trinh-sua';
import { nut, oChon, oSo, tao } from './dom';
import { type Chon } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiGanToa = (nc: NguCanh) => {
  // ================================================================ E2d: gắn địa danh / đơn vị vào TÒA NHÀ
  /** Bao lồi chân + đỉnh cao nhất của một vật thể three.js (mô hình đặt thêm) - lấy mẫu tối đa ~4000 đỉnh mỗi lưới. */
  const khungVatThe = (o: THREE.Object3D): { vong: Diem[]; dinhY: number } | null => {
    o.updateMatrixWorld(true);
    const pts: Diem[] = []; let dinhY = -Infinity; const v = new THREE.Vector3();
    o.traverse((m) => {
      const pos = (m as THREE.Mesh).isMesh ? ((m as THREE.Mesh).geometry as THREE.BufferGeometry).getAttribute('position') : undefined;
      if (!pos) return;
      const buoc = Math.max(1, Math.floor(pos.count / 4000));
      for (let i = 0; i < pos.count; i += buoc) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); pts.push([v.x, v.z]); if (v.y > dinhY) dinhY = v.y; }
    });
    const vong = GT.baoLoi(pts);
    return vong.length ? { vong, dinhY } : null;
  };
  /** Khung HIỆN TẠI của tòa `toa` (mã thao tác / mã nhà OSM / `ct:<mã khuôn viên>`); không còn -> null. Mô hình chưa tách khỏi
   *  instancing -> khung rỗng (chỉ so điểm neo). */
  const khungTheo = (toa: string): GT.KhungToa | null => {
    if (toa.startsWith('ct:')) {
      const c = nc.kv?.vtCua(toa.slice(3)); if (!c) return null;
      const k = KICH_CONG_TRINH[c.mau];
      return { toa, x: c.x, z: c.z, vong: GT.khungChuNhat(c.x, c.z, k.rong, k.sau, c.huong), cao: 10 };
    }
    const t = nc.opCua(toa);
    if (t?.loai === 'them-nha') { const [x, z] = GT.tamVong(t.vong); return { toa, x, z, vong: t.vong, cao: t.cao }; }
    if (t?.loai === 'cong-trinh-ts') { const v = nc.vienCtts.get(toa); return v ? { toa, x: t.x, z: t.z, vong: v, cao: t.ts.tang.reduce((a, q) => a + q.cao, 0) + t.ts.mai.cao } : null; }
    if (t?.loai === 'them') {
      const o = nc.vatThe.get(toa); const k = o ? khungVatThe(o) : null;
      return { toa, x: t.x, z: t.z, vong: k?.vong ?? [], cao: k ? k.dinhY - nc.cao(t.x, t.z) : 0 };
    }
    if (t) return null;
    const n = nc.nhaHien.find((q) => q.id === toa && !q.moi);
    if (!n) return null;
    const [x, z] = GT.tamVong(n.n.vong);
    return { toa, x, z, vong: n.n.vong, cao: n.n.cao };
  };
  /** Tòa của một lựa chọn trên bản đồ (mô hình / nhà mới / nhà OSM / công trình tham số / khuôn viên); khác -> null. */
  const toaCuaChon = (c: Chon): string | null => {
    if (!c) return null;
    if (c.kieu === 'nha-sinh') return c.id;
    if (c.kieu === 'cong-trinh') return `ct:${c.id}`;
    const t = c.kieu === 'tao' ? nc.opCua(c.id) : undefined;
    return t && (t.loai === 'them' || t.loai === 'them-nha' || t.loai === 'cong-trinh-ts') ? t.id : null;
  };
  const tenGhim = (kieu: GT.KieuGan, ma: string): string => (kieu === 'dv' ? nc.donVi.find((x) => x.ma === ma)?.ten : nc.diaDanh.find((x) => x.ma === ma)?.ten) ?? ma;
  const tenToa = (toa: string): string => {
    if (toa.startsWith('ct:')) { const m = toa.slice(3); return `Khuôn viên "${nc.donVi.find((x) => x.ma === m)?.ten ?? nc.diaDanh.find((x) => x.ma === m)?.ten ?? m}"`; }
    const t = nc.opCua(toa);
    return t ? nc.tenOp(t) : 'Nhà (dữ liệu OSM)';
  };
  const batDauGan = (kieu: GT.KieuGan, ma: string) => {
    if (nc.datDan) nc.thoatDatDan();
    if (nc.layDiem) nc.thoiLayDiem();
    nc.ganCho = { kieu, ma };
    nc.goiY(`Gắn "${tenGhim(kieu, ma)}": bấm vào TÒA NHÀ trên bản đồ (mô hình, nhà, công trình, khuôn viên); Esc thôi.`);
  };
  const thoiGan = () => { nc.ganCho = null; nc.goiY(null); nc.capNhatGoiY(); };
  const xongGan = (c: Chon) => {
    const g = nc.ganCho!;
    const toa = toaCuaChon(c);
    if (!toa) { nc.bao('Chỗ này không phải tòa nhà - bấm vào mô hình, khối nhà, công trình tham số hoặc khuôn viên.'); return; }
    const k = khungTheo(toa);
    if (!k) { nc.bao('Không đọc được khung tòa nhà này.'); return; }
    if (k.vong.length < 3) {
      // Mô hình còn trong instancing: tách ra rồi gắn lại (khung lấy từ lưới thật).
      void nc.veThem().then(() => { const k2 = khungTheo(toa); if (k2 && k2.vong.length >= 3) { nc.ganCho = g; xongGan(c); } else nc.bao('Mô hình chưa nạp xong - thử lại sau giây lát.'); });
      return;
    }
    thoiGan();
    nc.apLenh(GT.ganVaoToa(nc.ds, g.kieu, g.ma, k));
    nc.datChon({ kieu: g.kieu === 'dv' ? 'don-vi' : 'dia-danh', id: g.ma });
    nc.bao(`Đã gắn "${tenGhim(g.kieu, g.ma)}" vào ${tenToa(toa)} - xuất bản để trò chơi tô sáng tòa.`);
  };
  /** Khối "Tòa nhà" trong bảng của một ghim địa danh / đơn vị. */
  const khoiToaGhim = (kieu: GT.KieuGan, ma: string): Array<Node | string> => {
    const g = GT.ganCua(nc.ds, kieu, ma);
    const ra: Array<Node | string> = [tao('h3', { textContent: 'Tòa nhà' })];
    if (!g) {
      ra.push(tao('p', { lop: 'tam', textContent: kieu === 'dv' ? 'Chưa gắn tòa nhà: trò chơi chỉ thấy ghim, không tô sáng được tòa. Nhiều đơn vị gắn chung một tòa được.' : 'Chưa gắn tòa nhà (không bắt buộc với địa danh).' }),
        tao('div', { lop: 'hang' }, nut('Gắn vào tòa nhà', () => batDauGan(kieu, ma), 'chinh')));
      return ra;
    }
    const k = khungTheo(g.toa); const l = GT.lechKhung(g, k);
    const [tx, tz] = GT.tamVong(g.vong);
    const cung = GT.ganVaoCungToa(nc.ds, g.toa).filter((x) => x.id !== g.id);
    ra.push(tao('p', { textContent: `Gắn vào: ${tenToa(g.toa)}${l === 'mat' ? ' - TÒA ĐÃ XÓA / ĐÃ ẨN' : l === 'doi' ? ' - tòa đã dời / đổi hình' : ''}` }));
    if (cung.length) ra.push(tao('p', { lop: 'tam', textContent: `Cùng tòa: ${cung.map((x) => tenGhim(x.kieu, x.ma)).join(', ')}` }));
    ra.push(tao('div', { lop: 'hang' },
      nut('Bay tới tòa', () => nc.kn.bayToi(tx, tz)),
      nut('Gắn tòa khác', () => batDauGan(kieu, ma)),
      l === 'doi' && k && k.vong.length >= 3 ? nut('Cập nhật khung', () => nc.apLenh(GT.ganVaoToa(nc.ds, kieu, ma, k))) : '',
      nc.quyen.sua ? nut('Đặt ghim vào giữa tòa nhà', () => void nc.doiViTriGhim(`${kieu}:${ma}`, new THREE.Vector3(tx, nc.cao(tx, tz), tz))) : '',
      nut('Bỏ gắn', () => nc.apLenh(GT.boGan(nc.ds, kieu, ma)), 'nguy')));
    return ra;
  };
  /** Khối "Đơn vị trong tòa" khi đang chọn một tòa nhà. */
  const khoiDonViToa = (): Node | null => {
    const toa = toaCuaChon(nc.chon);
    if (!toa || nc.chonThem.length) return null;
    const trong = GT.ganVaoCungToa(nc.ds, toa);
    const ul = tao('ul', { lop: 'ds' });
    for (const g of trong) ul.append(tao('li', {}, nut(tenGhim(g.kieu, g.ma), () => nc.datChon({ kieu: g.kieu === 'dv' ? 'don-vi' : 'dia-danh', id: g.ma }), 'lien'), nut('Bỏ', () => nc.apLenh(GT.boGan(nc.ds, g.kieu, g.ma)), '', 'Bỏ gắn khỏi tòa này')));
    const chua = nc.donVi.filter((x) => !GT.ganCua(nc.ds, 'dv', x.ma));
    const tuyChonDv: Record<string, string> = { '': chua.length ? `(${chua.length} đơn vị chưa gắn)` : '(chọn đơn vị)' };
    for (const x of chua) tuyChonDv[x.ma] = x.ten;
    for (const x of nc.donVi) if (!(x.ma in tuyChonDv)) tuyChonDv[x.ma] = `${x.ten} (đang gắn tòa khác)`;
    return tao('div', {},
      tao('h3', { textContent: `Đơn vị / địa danh trong tòa (${trong.length})` }),
      trong.length ? ul : tao('p', { lop: 'tam', textContent: 'Chưa có đơn vị nào gắn vào tòa này.' }),
      nc.donVi.length ? oChon('Gắn đơn vị vào tòa này', '', tuyChonDv, (v) => {
        if (!v) return;
        const k = khungTheo(toa);
        if (!k || k.vong.length < 3) { nc.bao('Mô hình chưa tách khỏi lớp gộp - bấm lại sau giây lát.'); void nc.veThem(); return; }
        nc.apLenh(GT.ganVaoToa(nc.ds, 'dv', v, k)); nc.bao(`Đã gắn "${tenGhim('dv', v)}" vào tòa này.`);
      }) : '');
  };
  const xongLayDiem = (p: Diem) => {
    const l = nc.layDiem!; l.diem.push(p);
    if (l.viec === 'lat' && l.diem.length < 2) return;
    nc.thoiLayDiem();
    const goc = (nc.gocXoayDiem * Math.PI) / 180;
    const viec = l.viec === 'lat' ? 'lật theo đường' : `xoay ${nc.gocXoayDiem}° quanh điểm`;
    if (nc.tpBat() && nc.dinhTP().length) { nc.bienDoiTP((h, i, k) => (l.viec === 'lat' ? BD.latDinhTruc(h, i, l.diem[0], l.diem[1], k) : BD.xoayDinh(h, i, goc, k, p)), viec); return; }
    const ids = nc.idDangChon();
    nc.apBienDoi(l.viec === 'lat' ? BD.latNhieuTruc(nc.ds, ids, l.diem[0], l.diem[1]) : BD.xoayNhieuQuanh(nc.ds, ids, p, goc), viec);
  };
  /**
   * E2c: khối "Mặt (đẩy)" - nhà mới / vùng (vòng kín) / công trình tham số. Mặt bằng = đổi cao nhà; mặt đứng = dời một cạnh theo
   * pháp tuyến ngoài (`dayCanh`; nhà / vùng chọn sẵn cạnh đó ở chế độ Cạnh để thấy trên bản đồ).
   */
  const khoiMat = (t: ThaoTac): HTMLElement | '' => {
    const ct = t.loai === 'cong-trinh-ts';
    const h = ct ? t.ts.vien : t.loai === 'them-nha' || t.loai === 'vung' ? t.vong : null;
    if (!h || h.length < 3) return '';
    const xoay = ct ? t.huong : 0;
    const o = { i: !ct && nc.tpBat() && nc.cheDoTP === 'canh' && nc.tpCanh.length === 1 ? nc.tpCanh[0] : 0, d: 1, cao: 1 };
    const chonMat = (i: number) => { o.i = i; if (!ct && nc.coTP()) { if (nc.cheDoTP !== 'canh') nc.datTP('canh'); nc.tpCanh = [i]; nc.tpDinh = []; nc.veChon(); nc.veBangTrai(); } };
    const day = (d: number) => {
      if (ct) { const r = BD.dayMatCt(t, o.i, d); if (!r.op) { nc.bao(`Không đẩy được: ${r.loi}.`); return; } if (nc.apLenh(nc.ds.map((x) => (x.id === t.id ? r.op : x)))) nc.bao(`Đã ${d > 0 ? 'đẩy' : 'lùi'} mặt ${BD.huongMat(h, o.i, xoay)} ${Math.abs(d)} m.`); return; }
      const r = BD.dayCanh(h, o.i, d, true);
      if (!r.hinh) { nc.bao(`Không đẩy được: ${r.loi}.`); return; }
      if (nc.apLenh(TS.thayHinh(nc.ds, t.id, r.hinh))) nc.bao(`Đã ${d > 0 ? 'đẩy' : 'lùi'} mặt ${BD.huongMat(h, o.i, xoay)} ${Math.abs(d)} m.`);
    };
    const nhanMat = Object.fromEntries(h.map((_, i) => [String(i), `Mặt ${i + 1} - hướng ${BD.huongMat(h, i, xoay)} - dài ${Math.hypot(h[(i + 1) % h.length][0] - h[i][0], h[(i + 1) % h.length][1] - h[i][1]).toFixed(1)} m`]));
    return tao('details', { lop: 'day-mat', open: !ct && nc.tpBat() && nc.cheDoTP === 'canh' && nc.tpCanh.length === 1 }, tao('summary', { textContent: 'Mặt (đẩy / lùi)' }),
      t.loai === 'them-nha' ? tao('div', { lop: 'hang' },
        oSo('Mặt bằng: đổi cao (m)', o.cao, (v) => { o.cao = v; }, { buoc: 0.5 }),
        nut('Đẩy mặt bằng', () => { const m = BD.dayMatBang(t, o.cao); if (m && nc.apLenh(nc.ds.map((x) => (x.id === t.id ? m : x)))) nc.bao(`Cao nhà: ${m.loai === 'them-nha' ? m.cao : ''} m.`); }, 'nho')) : '',
      tao('div', { lop: 'luoi-2' },
        oChon('Mặt đứng', String(o.i), nhanMat, (v) => chonMat(Number(v))),
        oSo('Khoảng (m, + ra ngoài)', o.d, (v) => { o.d = v; }, { buoc: 0.5 })),
      tao('div', { lop: 'hang' }, nut('Đẩy ra', () => day(Math.abs(o.d)), 'nho'), nut('Lùi vào', () => day(-Math.abs(o.d)), 'nho')),
      tao('p', { lop: 'tam', textContent: ct ? 'Dời một mặt đứng của viền công trình theo pháp tuyến; cửa / cột giữ chỗ cũ - kiểm lại cảnh báo.' : 'Cạnh kề vuông góc thì vẫn vuông góc. Mặt bằng tự cắt / lộn ngược bị chặn.' }));
  };
  const latChon = (kieu: BD.KieuLat) => nc.apBienDoi(BD.latNhieu(nc.ds, nc.idDangChon(), kieu), kieu === 'dong-tay' ? 'lật đông-tây' : 'lật bắc-nam');
  /** Khối "Lật / co giãn" dùng chung bảng một đối tượng + bảng nhiều đối tượng. */
  const khoiLatCoGian = (): HTMLElement => {
    const o = { sx: 100, sz: 100, neo: 'tam' as BD.Neo };
    return tao('details', { lop: 'bien-doi' }, tao('summary', { textContent: 'Lật / co giãn' }),
      tao('div', { lop: 'hang' }, nut('Lật đông-tây', () => latChon('dong-tay')), nut('Lật bắc-nam', () => latChon('bac-nam')), nut('Lật theo đường...', () => nc.batDauLayDiem('lat'))),
      tao('div', { lop: 'hang' }, oSo('Góc xoay (độ)', nc.gocXoayDiem, (v) => { nc.gocXoayDiem = v; }, { buoc: 15 }), nut('Xoay quanh điểm...', () => nc.batDauLayDiem('xoay'))),
      tao('div', { lop: 'luoi-2' },
        oSo('Tỉ lệ đông-tây (%)', o.sx, (v) => { o.sx = v; }, { min: 1, max: 1000, buoc: 5 }),
        oSo('Tỉ lệ bắc-nam (%)', o.sz, (v) => { o.sz = v; }, { min: 1, max: 1000, buoc: 5 }),
        oChon('Điểm neo', o.neo, BD.NHAN_NEO, (v) => { o.neo = v as BD.Neo; })),
      nut('Co giãn', () => nc.apBienDoi(BD.coGianNhieu(nc.ds, nc.idDangChon(), o.sx / 100, o.sz / 100, o.neo), 'co giãn')),
      tao('p', { lop: 'tam', textContent: 'Quanh khung bao chung của phần chọn. Co đều thì mô hình đổi cỡ theo; bề rộng đường, bán kính cọ giữ nguyên.' }));
  };
  const moKhoi = (lop: string, ten: string) => {
    const k = document.querySelector<HTMLDetailsElement>(`#bang-trai details.${lop}`);
    if (!k) { nc.bao(`Chọn đối tượng trước để ${ten}.`); return; }
    k.open = true; k.scrollIntoView({ block: 'nearest' });
  };
  return { khungTheo, thoiGan, xongGan, khoiToaGhim, khoiDonViToa, xongLayDiem, khoiMat, latChon, khoiLatCoGian, moKhoi };
};
