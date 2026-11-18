/**
 * SỰ CỐ + ĐỘI NPC DỊCH VỤ (NPC2, 18/11/2026) - lớp trò chơi: nối lõi thuần `loi/dieu-phoi-su-co.ts` (hàng đợi, giới hạn nhân
 * sự, các pha) và `loi/duong-do-thi.ts` (đồ thị đường, A*, làn PHẢI) với DOM + lớp three.js `the-gioi/doi-dich-vu.ts`.
 *
 * Đường đi của một sự cố: người chơi tông cột -> modal "Xử lý thế nào?" (nội dung theo trạng thái THẬT của đội) -> chọn ->
 * sự cố vào hàng đợi -> đội rảnh nhận -> xe vào xã từ ĐỈNH NGOÀI RANH GIỚI gần nhất, chạy trên làn phải tới nơi, đặt biển hai
 * đầu, sửa, dọn -> còn việc thì chạy tiếp việc kế (không ra ranh giới), hết việc mới ra.
 * Đồ thị đường + lớp hình dựng TRỄ (ở sự cố đầu tiên) - gói khởi động sát trần.
 */
import {
  NHAN_CHON, NHAN_SU_CO, TOC_XE_DICH_VU, buocDoi, cauTrangThai, coiDichVu, daSua, dieuPhoi, doiCuaSuCo,
  dungDoi, giaySua, hieuQuaChon, laTuanTra, mocSanSang, ngheCan, nhanNghe, quangVongTuan, sapHangDoi, uocCho,
  type ChonSuCo, type DoiDichVu, type LoaiSuCo, type SuCo,
} from '../loi/dieu-phoi-su-co';
import { daiTuyenXe, diemCuaTuyen, diemVaoXa, dinhGan, dungDoThiDuong, lanPhai, timTuyenDuong, vongTuanTra, type DoanTuyen } from '../loi/duong-do-thi';
import { nhanSuGoc, type NhanSuDichVu } from '../loi/gia-dich-vu';
import { diemTrenTuyen } from '../loi/tuyen-duong';
import { t } from '../loi/ngon-ngu';
import type { VeDoi } from '../the-gioi/doi-dich-vu';
import type { NguCanh } from './ngu-canh';

/** Giây giữ một sự cố đã sửa xong trong bảng (để người chơi còn thấy "đã sửa xong"). */
const GIU_XONG = 45;

/** Tuyến đã tính cho một đội: điểm làn phải + dài + chỗ sự cố. */
interface TuyenDoi { diem: Array<[number, number]>; dai: number; viec: VeDoi['viec'] }

export const khoiSuCo = (nc: NguCanh) => {
  const { hoi, ranh, dlDuong, matDuong, nhieuNguoi, quanLop } = nc;
  /**
   * Đóng hộp QUA NGĂN LỚP, không gọi `dialog.close()` trực tiếp: sự kiện `close` của `<dialog>` phát KHÔNG đồng bộ (xem
   * `loi/lop-noi.ts`), nên nếu mở lại hộp đó trong vài trăm mili giây thì sự kiện cũ tới sau sẽ ĐÓNG mất hộp vừa mở
   * (đo 18/11 bằng `dot-npc2.mjs`: modal cột đèn mở rồi tắt ngay). Qua ngăn lớp thì mã hộp rời ngăn NGAY, sự kiện cũ thành vô hại.
   */
  const dongHop = (h: HTMLDialogElement) => { if (h.open) quanLop.dong(h); };
  const hop = hoi<HTMLDialogElement>('#hop-su-co');
  const oChu = hoi('#sc-chu');
  const oTrangThai = hoi('#sc-trang-thai');
  const oNut = hoi('#sc-nut');
  let nhanSu: NhanSuDichVu = nhanSuGoc();
  let doi: DoiDichVu[] = dungDoi(nhanSu);
  const ds: SuCo[] = [];
  const tuyen = new Map<string, TuyenDoi>();
  const vong = new Map<string, { diem: Array<[number, number]>; dai: number }>();
  let dt: ReturnType<typeof dungDoThiDuong> | null = null;
  let lop: import('../the-gioi/doi-dich-vu').LopDoiDichVu | null = null;
  let napLop: Promise<unknown> | null = null;
  let dem = 0;
  /** Bể `VeDoi` dùng LẠI theo mã đội - vòng lặp khung không được cấp phát. */
  const beVe = new Map<string, VeDoi>();
  const veDs: VeDoi[] = [];
  const diem = { x: 0, z: 0, huong: 0 };
  /** Điều phối + bước pha chỉ cần 4 lần / giây (hoạt cảnh vẫn vẽ mỗi khung). */
  let demNhip = 0;

  /** Bảng nhân sự của studio (ST8) - lỗi mạng thì dùng mặc định trong mã. */
  const docNhanSu = async () => {
    try {
      const r = await fetch('/api/gia-dich-vu', { credentials: 'same-origin' });
      const j = await r.json() as { data?: unknown };
      const { docGoiDichVu } = await import('../loi/gia-dich-vu');
      const g = docGoiDichVu(j?.data ?? j);
      if (g) { nhanSu = g.nhanSu; doi = dungDoi(nhanSu); }
    } catch { /* ngoại tuyến: giữ bảng mặc định */ }
  };
  void docNhanSu();

  const doThi = () => {
    dt ??= dungDoThiDuong(dlDuong.duong.map((d) => ({ diem: d.diem, rong: d.rong, cap: d.cap, ten: d.ten })));
    return dt;
  };
  const napHinh = () => {
    napLop ??= import('../the-gioi/doi-dich-vu').then((m) => { lop = m.dungDoiDichVu({ canh: nc.canh, caoMat: nc.caoMat }); });
    return napLop;
  };

  /** Hướng đường tại chỗ sự cố (cho biển hai đầu). */
  const huongDuongTai = (x: number, z: number): { fx: number; fz: number; rong: number } => {
    const g = matDuong.gan(x, z, 30);
    return g ? { fx: g.fx, fz: g.fz, rong: g.rong } : { fx: 1, fz: 0, rong: 6 };
  };

  /** Tuyến làn PHẢI từ chỗ đội (hoặc điểm vào xã) tới sự cố. */
  const tinhTuyen = (d: DoiDichVu, s: SuCo): TuyenDoi | null => {
    const g = doThi();
    const tu = d.trongXa ? dinhGan(g, choDoi(d).x, choDoi(d).z, 300) : diemVaoXa(g, ranh, s.x, s.z);
    const den = dinhGan(g, s.x, s.z, 200);
    const tim = tu >= 0 && den >= 0 ? timTuyenDuong(g, tu, den) : null;
    if (!tim) return null;
    const lan = lanPhai(tim);
    const h = huongDuongTai(s.x, s.z);
    return { diem: diemCuaTuyen(lan), dai: daiTuyenXe(lan), viec: { x: s.x, z: s.z, fx: h.fx, fz: h.fz, rong: h.rong } };
  };
  /** Tuyến RA khỏi xã (đảo chiều tuyến vào, nên vẫn ở làn phải của chiều về). */
  const tinhTuyenVe = (d: DoiDichVu): TuyenDoi | null => {
    const g = doThi();
    const p = choDoi(d);
    const tu = dinhGan(g, p.x, p.z, 300);
    const den = diemVaoXa(g, ranh, p.x, p.z);
    const tim = tu >= 0 && den >= 0 ? timTuyenDuong(g, tu, den) : null;
    if (!tim) return null;
    const lan = lanPhai(tim);
    return { diem: diemCuaTuyen(lan), dai: daiTuyenXe(lan), viec: null };
  };
  /** Vòng tuần tra của CSGT / Công an xã: một tuyến dài trong xã, đi và về mỗi chiều một làn phải. */
  const tinhVong = (d: DoiDichVu): { diem: Array<[number, number]>; dai: number } | null => {
    const g = doThi();
    const [cx, cz] = [nc.nv.position.x, nc.nv.position.z];
    const tu = dinhGan(g, cx, cz, 600);
    if (tu < 0) return null;
    // Đỉnh xa nhất trong 900 m để vòng tuần tra đi qua nhiều tuyến.
    let den = -1; let xa = 0;
    for (let i = 0; i < g.soDinh; i += 1) {
      const kc = Math.hypot(g.dinh[i * 2] - cx, g.dinh[i * 2 + 1] - cz);
      if (kc > xa && kc < 900) { xa = kc; den = i; }
    }
    const tim = den >= 0 ? timTuyenDuong(g, tu, den) : null;
    if (!tim || tim.length < 2) return null;
    const v: DoanTuyen[] = vongTuanTra(tim);
    return { diem: diemCuaTuyen(v), dai: daiTuyenXe(v) };
  };

  /** Chỗ hiện tại của một đội (để điều phối chọn việc gần nhất). */
  const choDoi = (d: DoiDichVu): { x: number; z: number } => {
    const tu = tuyen.get(d.ma);
    if (tu && tu.diem.length) { const p = tu.diem[tu.diem.length - 1]; return { x: p[0], z: p[1] }; }
    const v = vong.get(d.ma);
    if (v && v.diem.length) { const p = v.diem[0]; return { x: p[0], z: p[1] }; }
    return { x: nc.nv.position.x, z: nc.nv.position.z };
  };

  /** Thêm một sự cố (người chơi báo). `ngoaiXa` = đơn vị ngoài xã (điện lực) nên chờ thêm. */
  const themSuCo = (loai: LoaiSuCo, x: number, z: number, ngoaiXa = false): SuCo => {
    dem += 1;
    const bay = nhieuNguoi.dongHo();
    const g = matDuong.gan(x, z, 40);
    const s: SuCo = { ma: `sc${dem}`, loai, x, z, luc: bay, noi: g?.ten ?? null, sanSang: mocSanSang(bay, ngoaiXa) };
    ds.push(s);
    void napHinh();
    return s;
  };

  // ---- MODAL khi tông cột (yêu cầu người dùng): nội dung theo TRẠNG THÁI THẬT của đội, có Chờ / Bỏ đi.
  let cotDang: { loai: LoaiSuCo; x: number; z: number } | null = null;
  const nut = (nhan: string, khi: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    Object.assign(b, { type: 'button', textContent: nhan });
    b.addEventListener('click', khi);
    return b;
  };
  const chon = (c: ChonSuCo) => {
    const cot = cotDang;
    dongHop(hop);
    cotDang = null;
    if (!cot) return;
    const h = hieuQuaChon(c);
    if (h.moi) {
      themSuCo(h.moi, cot.x, cot.z, h.ngoaiXa);
      nc.bao(t(h.ngoaiXa ? 'Đã báo công ty điện lực (đơn vị ngoài xã), chờ lâu hơn.' : 'Đã báo - đội dịch vụ đang trên đường tới.'));
      return;
    }
    if (h.cho) { themSuCo(cot.loai, cot.x, cot.z); nc.bao(t('Bạn đứng chờ đội dịch vụ tới.')); return; }
    themSuCo(cot.loai, cot.x, cot.z);
    nc.bao(t('Bạn bỏ đi - sự cố vẫn được báo cho xã.'));
  };
  /** Vòng lặp gọi khi người chơi tông đổ một cột (đèn / điện). */
  const tongCot = (loai: 'den' | 'cot', x: number, z: number) => {
    if (hop.open) return;
    const l: LoaiSuCo = loai === 'cot' ? 'cot-dien' : 'cot-den';
    cotDang = { loai: l, x, z };
    const bay = nhieuNguoi.dongHo();
    oChu.textContent = t('Bạn vừa tông đổ một cột. Xử lý thế nào?');
    oTrangThai.replaceChildren(...[l, 'bao-tin' as LoaiSuCo].map((k) => {
      const li = document.createElement('li');
      li.textContent = cauTrangThai(doi, ds, k, bay, t);
      return li;
    }));
    const cs: ChonSuCo[] = l === 'cot-dien' ? ['tho-dien', 'dien-luc', 'cong-an', 'cho', 'bo-di'] : ['tho-dien', 'cong-an', 'cho', 'bo-di'];
    oNut.replaceChildren(...cs.map((c) => nut(t(NHAN_CHON[c]), () => chon(c))));
    nc.moHop(hop);
  };
  hoi('#dong-su-co').addEventListener('click', () => { dongHop(hop); cotDang = null; });

  // ---- Bảng "Sự cố đang xử lý" (nút ở thanh trên, ẩn khi không có sự cố nào).
  const nutBang = hoi<HTMLButtonElement>('#mo-su-co');
  const hopBang = hoi<HTMLDialogElement>('#hop-doi-dich-vu');
  const oBang = hoi('#sc-bang');
  const NHAN_PHA: Record<DoiDichVu['pha'], string> = {
    ranh: 'đang rảnh', toi: 'đang tới', 'dat-bien': 'đang đặt biển cảnh báo', sua: 'đang sửa', don: 'đang dọn', ve: 'đang ra khỏi xã',
  };
  const veBang = () => {
    const bay = nhieuNguoi.dongHo();
    const hang = sapHangDoi(ds);
    const dong: HTMLElement[] = [];
    for (const s of hang) {
      const li = document.createElement('li');
      const d = doiCuaSuCo(doi, s.ma);
      const phut = uocCho(doi, ds, s.loai, bay);
      li.textContent = `${t(NHAN_SU_CO[s.loai])}${s.noi ? ` - ${s.noi}` : ''}: ${d ? `${t(nhanNghe(d.nghe))} ${t(NHAN_PHA[d.pha])}` : `${t('ước chờ')} ~${phut ?? '?'} ${t('phút')}`}`;
      dong.push(li);
    }
    if (!dong.length) { const li = document.createElement('li'); li.textContent = t('Chưa có sự cố nào.'); dong.push(li); }
    for (const d of doi) {
      const li = document.createElement('li');
      li.className = 'sc-doi';
      li.textContent = `${t(nhanNghe(d.nghe))} (${d.so}): ${t(NHAN_PHA[d.pha])}`;
      dong.push(li);
    }
    oBang.replaceChildren(...dong);
  };
  nutBang.addEventListener('click', () => { veBang(); nc.moHop(hopBang); });
  hoi('#dong-doi-dich-vu').addEventListener('click', () => dongHop(hopBang));

  const layVe = (ma: string): VeDoi => {
    const co = beVe.get(ma);
    if (co) return co;
    const o: VeDoi = { ma, nghe: '', pha: 'ranh', x: 0, z: 0, huong: 0, viec: null, k: 0 };
    beVe.set(ma, o);
    return o;
  };
  /** Trạng thái vẽ của một đội tại `bay` (ghi vào bể, không cấp phát). */
  const veDoi = (d: DoiDichVu, bay: number): VeDoi | null => {
    const s = d.viec ? ds.find((v) => v.ma === d.viec) ?? null : null;
    const tu = tuyen.get(d.ma);
    const troi = Math.max(0, bay - d.tuLuc);
    if (d.pha === 'ranh' && laTuanTra(d.nghe)) {
      const v = vong.get(d.ma) ?? tinhVong(d) ?? null;
      if (!v) return null;
      vong.set(d.ma, v);
      diemTrenTuyen(v.diem, quangVongTuan(bay * TOC_XE_DICH_VU * 0.55, v.dai), diem);
      const o = layVe(d.ma);
      Object.assign(o, { nghe: d.nghe, pha: 'ranh' as const, x: diem.x, z: diem.z, huong: diem.huong, viec: null, k: 0 });
      return o;
    }
    if (d.pha === 'ranh') return null;
    if (!tu) return null;
    const chay = d.pha === 'toi' || d.pha === 've';
    const s0 = chay ? Math.min(tu.dai, troi * TOC_XE_DICH_VU) : tu.dai;
    diemTrenTuyen(tu.diem, s0, diem);
    const k = d.pha === 'sua' && s ? Math.min(1, troi / giaySua(s.loai)) : Math.min(1, troi / 12);
    const o = layVe(d.ma);
    Object.assign(o, { nghe: d.nghe, pha: d.pha, x: diem.x, z: diem.z, huong: diem.huong, viec: tu.viec, k });
    return o;
  };

  return {
    tongCot,
    themSuCo,
    /** Đọc trạng thái (phép thử + bảng). */
    soDo: () => ({ doi: doi.map((d) => ({ ma: d.ma, nghe: d.nghe, so: d.so, pha: d.pha, viec: d.viec, trongXa: d.trongXa })), suCo: ds.map((s) => ({ ...s })), nhanSu, veDs: veDs.map((v) => ({ ...v })) }),
    /** Mỗi khung: điều phối + bước pha + vẽ. `bay` = đồng hồ chung (giây). */
    nhip: (bay: number, dtKhung: number) => {
      const conSuCo = ds.some((s) => !s.huy && !daSua(doi, s.ma));
      nutBang.hidden = !conSuCo && !ds.length;
      if (!ds.length && !doi.some((d) => d.pha !== 'ranh')) {
        // Không có việc: chỉ xe tuần tra chạy (nếu lớp hình đã nạp).
        if (lop) { veDs.length = 0; for (const d of doi) { const v = veDoi(d, bay); if (v) veDs.push(v); } lop.capNhat(veDs, bay, dtKhung); }
        return;
      }
      void napHinh();
      demNhip -= dtKhung;
      if (demNhip > 0) {
        if (lop) { veDs.length = 0; for (const d of doi) { const v = veDoi(d, bay); if (v) veDs.push(v); } lop.capNhat(veDs, bay, dtKhung); }
        return;
      }
      demNhip = 0.25;
      const truoc = new Map(doi.map((d) => [d.ma, d.viec]));
      const kq = dieuPhoi(doi, ds, bay, choDoi);
      doi = kq.doi;
      for (const g of kq.gan) {
        const d = doi.find((x) => x.ma === g.doi)!;
        const s = ds.find((x) => x.ma === g.suCo)!;
        const tu = tinhTuyen(d, s);
        if (tu) tuyen.set(d.ma, tu);
        else { d.pha = 'ranh'; d.viec = null; } // Không có đường tới (sự cố giữa ruộng): để hàng đợi, không bay thẳng.
      }
      doi = doi.map((d) => {
        const s = d.viec ? ds.find((v) => v.ma === d.viec) ?? null : null;
        const tu = tuyen.get(d.ma);
        const conViec = sapHangDoi(ds).some((v) => v.ma !== d.viec && ngheCan(v.loai)[0] === d.nghe);
        const moi = buocDoi(d, bay, { loai: s?.loai ?? null, metToi: tu?.dai ?? 300, metVe: tu?.dai ?? 300, conViec });
        if (moi.pha !== d.pha && moi.pha === 've') { const v = tinhTuyenVe(moi); if (v) tuyen.set(moi.ma, v); }
        if (moi.pha === 'ranh' && d.pha !== 'ranh') tuyen.delete(moi.ma);
        return moi;
      });
      // Sửa XONG = đội vừa rời pha `sua`. Giữ sự cố thêm `GIU_XONG` giây để bảng còn hiện rồi bỏ khỏi danh sách.
      for (const [ma, viec] of truoc) {
        if (viec === null) continue;
        const sau = doi.find((d) => d.ma === ma);
        const s = ds.find((v) => v.ma === viec);
        if (!s || s.xong) continue;
        if (sau && sau.viec === viec && (sau.pha === 'toi' || sau.pha === 'dat-bien' || sau.pha === 'sua')) continue;
        s.xong = true;
        s.luc = bay;
        nc.bao(t('Đội dịch vụ đã sửa xong.'));
      }
      for (let i = ds.length - 1; i >= 0; i -= 1) if (ds[i].xong && bay - ds[i].luc > GIU_XONG) ds.splice(i, 1);
      // Còi xe đang chạy tới việc gấp (dùng kênh còi NPC sẵn có).
      for (const d of doi) {
        const s = d.viec ? ds.find((v) => v.ma === d.viec) ?? null : null;
        if (coiDichVu(d.pha, s?.loai ?? null) && Math.random() < dtKhung * 0.5) nc.coiNpc = { loai: 'o-to', den: performance.now() + 220 };
      }
      if (!lop) return;
      veDs.length = 0;
      for (const d of doi) { const v = veDoi(d, bay); if (v) veDs.push(v); }
      lop.capNhat(veDs, bay, dtKhung);
    },
  };
};
