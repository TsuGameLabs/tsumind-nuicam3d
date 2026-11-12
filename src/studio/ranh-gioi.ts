/**
 * TRANG RANH GIỚI 7 ẤP của studio (kế hoạch M, 20/10/2026) - `ranh-gioi.html`, sau Cloudflare Access như World Editor.
 *
 * Công cụ: Chọn (V) · Sửa đỉnh (E: kéo đỉnh - đỉnh chung dời ở MỌI ấp, đỉnh giữa cạnh ranh xã chỉ trượt trên cạnh đó, đỉnh trùng góc
 * ranh xã bị khóa; bấm đúp cạnh thêm
 * đỉnh; Delete xóa; giữ Alt khi kéo = không bắt dính / không ràng buộc) · Gán vùng (A: vẽ đa giác, đất bên trong chuyển sang ấp đang chọn, trừ khỏi ấp khác). 2D / 3D dùng chung một dữ liệu.
 * Mọi phép sửa là hàm THUẦN của `src/loi/ranh-ap.ts`; trang này chỉ nối chuột / phím / máy chủ. Kiểm (hở / chồng / tự cắt / ngoài
 * xã) chạy lại sau mỗi lần sửa; máy chủ kiểm lại khi lưu, bản còn lỗi không gửi duyệt / công bố được.
 * Vòng đời trên máy chủ: Lưu bản -> Gửi duyệt -> Duyệt (căn cứ pháp lý) | Trả lại; "Công bố TẠM" cho web nhúng xem bản chưa duyệt.
 */
import * as THREE from 'three';
import proj4 from 'proj4';
import { hoi, nut, tao } from './dom';
import { taoKhungNhin } from '../ban-do/khung-nhin';
import { taoLopAp } from '../ban-do/lop-ap';
import { dungCanhNen, napNen, taoBoChiDat, taoNhanAp } from '../ban-do/nen';
import {
  apTai, batDinhVong, canhChua, canhGanNhat, chieuLenCanh, DANH_MUC_AP, diemNhan, dichDinh, docBanRanh, ganVung, hopBao, kiemRanh, maAp, sangGeoJson,
  themDinh, thongKe, thongTinAp, trung, xoaDinh, type BanRanhAp, type Diem, type MaAp, type VanDeRanh,
} from '../loi/ranh-ap';
import { docGeoJson } from '../loi/nhap-gis';
import { gocTroChoiCho } from '../loi/ten-mien';
import { sangCanh, sangLonLat } from '../loi/toa-do';
import { PROJ4_VN2000_AN_GIANG, sangVn2000AnGiang } from '../loi/vn2000';
import { MOI_LOP, vietCauHinhUrl, type CauHinhNhung, type LopNhung } from '../loi/nhung';
import { apChuDeDaLuu, ganNutChuDe } from '../chung/chu-de';
import { ghiStudio } from '../chung/studio-ghi';

// X1: chủ đề Sáng / Tối đã nhớ - đặt TRƯỚC khi dựng giao diện (giảm nháy màu).
apChuDeDaLuu();
const nutChuDe = document.querySelector<HTMLButtonElement>('#nut-chu-de');
if (nutChuDe) ganNutChuDe(nutChuDe);

type CongCu = 'chon' | 'dinh' | 'gan';
interface KetQua<T> { ok: boolean; status: number; data?: T; message?: string }
interface DongBan { id: number; bam: string; trangThai: 'nhap' | 'cho-duyet' | 'da-duyet' | 'tra-lai'; congBo: number; ghiChu: string; soLoi: number; soCanhBao: number; taoBoi: string; taoLuc: string; xuLyBoi: string | null; lyDo: string | null; canCu: string | null }

/** Gốc trang nhúng cùng thế hệ tên miền với studio đang mở (`src/loi/ten-mien.ts`). */
const GOC_NHUNG = gocTroChoiCho(typeof location === 'undefined' ? '' : location.origin);
const KHOA_NHAP = 'ranh-ap.nhap';
const api = async <T>(duong: string, phuongThuc = 'GET', than?: unknown): Promise<KetQua<T>> => {
  try {
    const tt = than === undefined ? undefined : JSON.stringify(than);
    const r = phuongThuc === 'GET' ? await fetch(`/api/studio/${duong}`, { credentials: 'same-origin' }) : await ghiStudio(`/api/studio/${duong}`, phuongThuc, tt);
    const b = await r.json().catch(() => null) as { data?: T; message?: string } | null;
    return { ok: r.ok && !!b, status: r.status, data: b?.data, message: b?.message };
  } catch { return { ok: false, status: 0, message: 'Không tới được máy chủ.' }; }
};
const kho = (() => { try { return localStorage; } catch { return null; } })();
const taiVe = (ten: string, noiDung: string, kieu = 'application/geo+json') => {
  const a = tao('a', { href: URL.createObjectURL(new Blob([noiDung], { type: kieu })), download: ten });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
const NHAN_TT: Record<DongBan['trangThai'], [string, string]> = { nhap: ['Nháp', 'gd-rut'], 'cho-duyet': ['Chờ duyệt', 'gd-cho'], 'da-duyet': ['Đã duyệt', 'gd-da-duyet'], 'tra-lai': ['Trả lại', 'gd-tra-lai'] };

const khoiDong = async () => {
  const { d, cao, anh, nen, gocUtm } = await napNen();
  const vongXa = nen.ranhXa ?? [];
  const khung = hoi<HTMLElement>('#khung');
  const goiY = hoi<HTMLDivElement>('#goi-y');
  let henGoiY = 0;
  const nhac = (chu: string, giu = 3500) => { goiY.textContent = chu; goiY.hidden = false; clearTimeout(henGoiY); if (giu) henGoiY = window.setTimeout(() => { goiY.hidden = true; }, giu); };
  const trangThai = hoi<HTMLSpanElement>('#trang-thai');

  // ---- Máy chủ: vai trò, danh sách bản, bản đang công bố.
  const toi = await api<{ email: string; vaiTro: string[] }>('toi');
  const vaiTro = toi.data?.vaiTro ?? [];
  const quyen = { coMay: toi.ok, sua: vaiTro.includes('quan-tri') || vaiTro.includes('bien-tap'), xuatBan: vaiTro.includes('quan-tri') || vaiTro.includes('xuat-ban') };
  let dsBan: DongBan[] = [];
  let congBo: { bam: string; trangThai: string; nguonDuLieu: string } | null = null;
  const napDs = async () => {
    const r = await api<{ congBo: typeof congBo; ds: DongBan[] }>('ranh-ap');
    if (r.ok && r.data) { dsBan = r.data.ds; congBo = r.data.congBo; }
  };

  // ---- Bản đang sửa: nháp ở máy > bản mới nhất trên máy chủ > bản TẠM trong gói.
  let ban: BanRanhAp | null = null;
  let nguonBan = '';
  try { const s = kho?.getItem(KHOA_NHAP); if (s) { ban = docBanRanh(JSON.parse(s)); nguonBan = 'nháp lưu ở máy này'; } } catch { /* bỏ nháp hỏng */ }
  if (quyen.coMay) await napDs();
  if (!ban && dsBan[0]) { const r = await api<{ ban: unknown }>(`ranh-ap/${dsBan[0].id}`); ban = docBanRanh(r.data?.ban); nguonBan = `bản #${dsBan[0].id} trên máy chủ`; }
  if (!ban) { ban = docBanRanh(await (await fetch('/data/ranh-ap.json')).json()); nguonBan = 'bản TẠM dựng từ OpenStreetMap'; }
  if (!ban) throw new Error('Không đọc được ranh giới.');
  let b: BanRanhAp = ban;

  // ---- Cảnh.
  const bao = hopBao(b.ap.flatMap((a) => a.hinh));
  const tam = { x: (bao[0] + bao[2]) / 2, z: (bao[1] + bao[3]) / 2 };
  const kn = taoKhungNhin(khung, cao, tam);
  const { may, dk } = kn;
  const lop = taoLopAp(d, anh, nen, cao);
  const { canh } = dungCanhNen(d, lop.anh);
  canh.add(lop.nhom);
  lop.datHien({ duong: true, nha: true });
  const chiDat = taoBoChiDat(may, kn.ve.domElement, cao);
  const nhanAp = taoNhanAp(hoi('#nhan'), may, kn.ve.domElement, cao, (ma) => chonAp(ma));

  // Tay nắm đỉnh (ấp đang chọn), đỉnh đang chọn, đa giác đang vẽ.
  const vlDinh = new THREE.PointsMaterial({ color: 0xffffff, size: 9, sizeAttenuation: false, depthTest: false });
  const vlDinhChon = new THREE.PointsMaterial({ color: 0xf43f5e, size: 14, sizeAttenuation: false, depthTest: false });
  const dinhTay = new THREE.Points(new THREE.BufferGeometry(), vlDinh); dinhTay.renderOrder = 10; canh.add(dinhTay);
  const dinhNoi = new THREE.Points(new THREE.BufferGeometry(), vlDinhChon); dinhNoi.renderOrder = 11; canh.add(dinhNoi);
  const veTam = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x38bdf8, depthTest: false })); veTam.renderOrder = 12; canh.add(veTam);
  const diemVe = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0x38bdf8, size: 9, sizeAttenuation: false, depthTest: false })); diemVe.renderOrder = 12; canh.add(diemVe);
  const datDiem = (o: THREE.Points | THREE.Line, ds: Diem[], nang = 3, dong = false) => {
    const a = new Float32Array((ds.length + (dong && ds.length > 2 ? 1 : 0)) * 3);
    ds.forEach(([x, z], i) => a.set([x, cao(x, z) + nang, z], i * 3));
    if (dong && ds.length > 2) a.set([ds[0][0], cao(ds[0][0], ds[0][1]) + nang, ds[0][1]], ds.length * 3);
    o.geometry.dispose(); o.geometry = new THREE.BufferGeometry(); o.geometry.setAttribute('position', new THREE.BufferAttribute(a, 3));
  };

  // ---- Trạng thái sửa.
  let cc: CongCu = 'chon';
  let apChon: MaAp | null = null;
  let dinhChon: Diem | null = null;
  let veVung: Diem[] = [];
  const truoc: BanRanhAp[] = []; const sau: BanRanhAp[] = [];
  let banLuu = JSON.stringify(b.ap);
  let vanDe: VanDeRanh[] = [];

  const dinhCuaAp = (): Diem[] => { const a = b.ap.find((x) => x.ma === apChon); return a ? a.hinh.flatMap((dg) => dg.flat()) : []; };
  const veTay = () => {
    datDiem(dinhTay, cc === 'dinh' ? dinhCuaAp() : []);
    datDiem(dinhNoi, cc === 'dinh' && dinhChon ? [dinhChon] : [], 4);
    datDiem(veTam, veVung, 3, true); datDiem(diemVe, veVung);
  };
  let henKiem = 0;
  const capNhat = (luuMay = true) => {
    lop.datBan(b); nhanAp.datBan(b); nhanAp.datChon(apChon); veTay(); veDsAp();
    clearTimeout(henKiem);
    henKiem = window.setTimeout(() => { vanDe = kiemRanh(b, vongXa); veVanDe(); }, 250);
    const doi = JSON.stringify(b.ap) !== banLuu;
    hoi<HTMLButtonElement>('#nut-luu').textContent = doi ? 'Lưu bản •' : 'Lưu bản';
    if (luuMay) { try { if (doi) kho?.setItem(KHOA_NHAP, JSON.stringify(b)); else kho?.removeItem(KHOA_NHAP); } catch { /* đầy bộ nhớ: bỏ qua */ } }
  };
  const apDung = (moi: BanRanhAp | null, loiNeuNull = '') => {
    if (!moi) { if (loiNeuNull) nhac(loiNeuNull); return; }
    truoc.push(b); if (truoc.length > 200) truoc.shift(); sau.length = 0;
    b = moi; capNhat();
  };
  const hoanTac = () => { const x = truoc.pop(); if (!x) return; sau.push(b); b = x; dinhChon = null; capNhat(); };
  const lamLai = () => { const x = sau.pop(); if (!x) return; truoc.push(b); b = x; capNhat(); };

  const chonAp = (ma: MaAp | null, bay = false) => {
    apChon = ma; dinhChon = null; lop.datChon(ma); nhanAp.datChon(ma); veTay(); veDsAp();
    if (bay && ma) { const a = b.ap.find((x) => x.ma === ma); if (a) { const [x0, z0, x1, z1] = hopBao(a.hinh); const [x, z] = diemNhan(a.hinh); kn.bayToi(x, z, Math.max(1500, Math.hypot(x1 - x0, z1 - z0) * 1.3)); } }
  };
  const datCongCu = (m: CongCu) => {
    cc = m; veVung = []; dinhChon = null;
    for (const x of document.querySelectorAll<HTMLButtonElement>('#cong-cu button')) x.setAttribute('aria-pressed', String(x.dataset.cc === m));
    khung.classList.toggle('dang-ve', m === 'gan');
    // Đang sửa đỉnh / vẽ: nhãn ấp (nút DOM) không được chặn chuột trên tay nắm đỉnh nằm dưới nó.
    khung.classList.toggle('dang-sua', m !== 'chon');
    if (m === 'dinh' && !apChon) nhac('Chọn một ấp (bấm vào ấp hoặc danh sách bên trái) để hiện các đỉnh.');
    if (m === 'gan') nhac(apChon ? `Bấm từng điểm bao phần đất cần chuyển sang ấp ${thongTinAp(apChon).ten}; bấm đúp hoặc Enter để xong, Esc để hủy.` : 'Chọn ấp nhận đất trước, rồi vẽ.', 0);
    else goiY.hidden = true;
    veTay();
  };

  // ---- Chuột: chọn ấp / đỉnh, kéo đỉnh, vẽ vùng.
  const mpx = () => { const kc = may.position.distanceTo(dk.target); return (2 * kc * Math.tan(THREE.MathUtils.degToRad(may.fov / 2))) / Math.max(1, kn.ve.domElement.clientHeight); };
  const v3 = new THREE.Vector3();
  const dinhGanManHinh = (cx: number, cy: number, ds: Diem[], banKinhPx: number): Diem | null => {
    const r = kn.ve.domElement.getBoundingClientRect();
    let tot: Diem | null = null; let m = banKinhPx;
    for (const p of ds) {
      v3.set(p[0], cao(p[0], p[1]) + 3, p[1]).project(may);
      if (v3.z > 1) continue;
      const dx = r.left + ((v3.x + 1) / 2) * r.width - cx; const dy = r.top + ((1 - v3.y) / 2) * r.height - cy;
      const kc = Math.hypot(dx, dy);
      if (kc < m) { m = kc; tot = p; }
    }
    return tot;
  };
  /** Bắt dính: đỉnh của ấp khác (trong 10 px) > cạnh ranh xã (trong 10 px). `bo` = đỉnh đang kéo (không bắt vào chính nó). */
  const batDinh = (x: number, z: number, bo: Diem | null, tat: boolean): Diem => {
    if (tat) return [x, z];
    const r = mpx() * 10;
    let tot: Diem | null = null; let m = r;
    for (const a of b.ap) for (const dg of a.hinh) for (const v of dg) for (const p of v) {
      if (bo && trung(p, bo)) continue;
      const kc = Math.hypot(p[0] - x, p[1] - z); if (kc < m) { m = kc; tot = p; }
    }
    if (tot) return [tot[0], tot[1]];
    const x2 = batDinhVong(vongXa, x, z, r);
    return x2 ?? [x, z];
  };

  /**
   * `canhXa`: các cạnh ranh XÃ chứa đỉnh. Một cạnh -> chỉ TRƯỢT trên cạnh đó, dừng ở đầu cạnh; hai cạnh (đỉnh trùng GÓC ranh xã) ->
   * khóa. Kéo ra ngoài / cắt góc = hở, tràn ngoài xã. Rỗng = kéo tự do. Giữ Alt để bỏ ràng buộc.
   */
  let keo: { goc: Diem; hienTai: Diem; banDau: BanRanhAp; canhXa: Array<[Diem, Diem]> } | null = null;
  let xuong: { x: number; y: number } | null = null;
  const cv = kn.ve.domElement;
  cv.addEventListener('pointerdown', (e) => {
    xuong = { x: e.clientX, y: e.clientY };
    if (e.button !== 0 || cc !== 'dinh' || !apChon || !quyenSua()) return;
    const p = dinhGanManHinh(e.clientX, e.clientY, dinhCuaAp(), 10);
    if (!p) return;
    dinhChon = p; keo = { goc: p, hienTai: p, banDau: b, canhXa: canhChua(vongXa, p) };
    dk.enabled = false; cv.setPointerCapture(e.pointerId); veTay();
  });
  let henKeo = 0;
  cv.addEventListener('pointermove', (e) => {
    const p = chiDat(e.clientX, e.clientY);
    if (p) { const [lon, lat] = sangLonLat(p.x, p.z, gocUtm); hoi('#toa-do').textContent = `${lat.toFixed(6)}° B, ${lon.toFixed(6)}° Đ · x ${p.x.toFixed(1)} z ${p.z.toFixed(1)}${apTai(b, p.x, p.z) ? ` · Ấp ${thongTinAp(apTai(b, p.x, p.z)!).ten}` : ''}`; }
    if (!keo || !p) return;
    // Trùng GÓC ranh xã (hai cạnh) -> khóa; giữa một cạnh -> trượt trên cạnh đó; không trên ranh xã -> tự do + bắt dính.
    if (keo.canhXa.length > 1 && !e.altKey) { if (goiY.hidden || !goiY.textContent?.startsWith('Đỉnh này')) nhac('Đỉnh này trùng góc ranh xã - giữ nguyên để không mất đất. Giữ Alt nếu thật sự cần dời.'); return; }
    const moi = keo.canhXa.length && !e.altKey ? (chieuLenCanh(keo.canhXa, p.x, p.z) ?? [p.x, p.z]) : batDinh(p.x, p.z, keo.goc, e.altKey);
    cancelAnimationFrame(henKeo);
    henKeo = requestAnimationFrame(() => {
      if (!keo) return;
      b = dichDinh(keo.banDau, keo.goc, moi); keo.hienTai = moi; dinhChon = moi;
      lop.datBan(b); veTay();
    });
  });
  cv.addEventListener('pointerup', (e) => {
    const bam = xuong && Math.hypot(e.clientX - xuong.x, e.clientY - xuong.y) < 5; xuong = null;
    if (keo) {
      cancelAnimationFrame(henKeo);
      const { banDau, goc, hienTai } = keo; keo = null; dk.enabled = true;
      if (!trung(goc, hienTai)) { b = banDau; apDung(dichDinh(banDau, goc, hienTai)); dinhChon = hienTai; veTay(); }
      return;
    }
    if (!bam || e.button !== 0) return;
    const p = chiDat(e.clientX, e.clientY);
    if (cc === 'gan') {
      if (!p) return;
      if (!apChon) { nhac('Chọn ấp nhận đất trước (bấm tên ấp ở bảng trái).'); return; }
      veVung.push(batDinh(p.x, p.z, null, e.altKey)); veTay(); return;
    }
    if (cc === 'dinh' && apChon) {
      const q = dinhGanManHinh(e.clientX, e.clientY, dinhCuaAp(), 10);
      if (q) { dinhChon = q; veTay(); return; }
    }
    chonAp(p ? apTai(b, p.x, p.z) : null);
  });
  cv.addEventListener('dblclick', (e) => {
    const p = chiDat(e.clientX, e.clientY);
    if (!p) return;
    if (cc === 'gan') { ketThucVe(); return; }
    if (cc !== 'dinh' || !quyenSua()) return;
    const c = canhGanNhat(b, p.x, p.z, mpx() * 10);
    if (!c) { nhac('Bấm đúp NGAY TRÊN một cạnh ranh để thêm đỉnh.'); return; }
    // Không làm tròn 0,1 m: đỉnh mới phải nằm ĐÚNG trên cạnh (xem `tron` ở src/loi/ranh-ap.ts).
    const q: Diem = [Math.round(c.p[0] * 1e4) / 1e4, Math.round(c.p[1] * 1e4) / 1e4];
    apDung(themDinh(b, c.a, c.c, q)); dinhChon = q; veTay();
  });
  const ketThucVe = () => {
    if (veVung.length < 3 || !apChon) { nhac('Cần ít nhất 3 điểm.'); return; }
    const ten = thongTinAp(apChon).ten;
    apDung(ganVung(b, apChon, veVung, vongXa)); veVung = []; veTay();
    nhac(`Đã chuyển phần đất đã vẽ sang ấp ${ten}.`);
  };
  const xoaDinhChon = () => {
    if (!dinhChon || !quyenSua()) return;
    apDung(xoaDinh(b, dinhChon), 'Không xóa được: vòng còn dưới 3 đỉnh.'); dinhChon = null; veTay();
  };
  const quyenSua = () => { if (quyen.coMay && !quyen.sua) { nhac('Vai trò của bạn chỉ xem được.'); return false; } return true; };

  // ---- Phím.
  addEventListener('keyup', (e) => kn.nhanPhim(e, false));
  addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).closest('input, textarea, select, dialog')) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) lamLai(); else hoanTac(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); lamLai(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); void luuBan(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'v') datCongCu('chon'); else if (k === 'e') datCongCu('dinh'); else if (k === 'a') datCongCu('gan');
    else if (k === 'escape') { if (veVung.length) { veVung = []; veTay(); } else if (!hoi('#phai').hidden) hoi('#phai').hidden = true; else chonAp(null); }
    else if (k === 'enter' && cc === 'gan') ketThucVe();
    else if (k === 'backspace' && cc === 'gan' && veVung.length) { veVung.pop(); veTay(); }
    else if ((k === 'delete' || k === 'backspace') && cc === 'dinh') xoaDinhChon();
    else if (k === 'd') doiCheDo(); else if (k === 'n') kn.veBac(); else if (k === 'home') xemToanXa();
    else if (k === '+' || k === '=') kn.phong(0.8); else if (k === '-') kn.phong(1.25);
    else if (k.startsWith('arrow')) kn.nhanPhim(e, true); // T1: giữ = trôi mượt
    else return;
    e.preventDefault();
  });
  hoi('#cong-cu').addEventListener('click', (e) => { const m = (e.target as HTMLElement).closest<HTMLButtonElement>('button')?.dataset.cc as CongCu | undefined; if (m) datCongCu(m); });
  hoi('#hoan-tac').addEventListener('click', hoanTac);
  hoi('#lam-lai').addEventListener('click', lamLai);
  const xemToanXa = () => kn.bayToi(tam.x, tam.z, Math.hypot(bao[2] - bao[0], bao[3] - bao[1]) * 0.85);
  const doiCheDo = () => { const m = kn.cheDo() === '2d' ? '3d' : '2d'; kn.datCheDo(m); lop.datCheDo(m); hoi('#che-do-nhin').textContent = m === '2d' ? '3D' : '2D'; };
  hoi('#phong-to').addEventListener('click', () => kn.phong(0.7));
  hoi('#thu-nho').addEventListener('click', () => kn.phong(1.4));
  hoi('#la-ban').addEventListener('click', () => kn.veBac());
  hoi('#che-do-nhin').addEventListener('click', doiCheDo);
  hoi('#toan-xa').addEventListener('click', xemToanXa);
  let xam = false;
  hoi('#nen-xam').addEventListener('click', () => { xam = !xam; lop.datTong(xam ? 'xam' : 'sang'); hoi('#nen-xam').textContent = xam ? 'Ảnh vệ tinh' : 'Nền xám'; });

  // ---- Bảng trái.
  const veDsAp = () => {
    const tk = thongKe(b);
    hoi('#ds-ap').replaceChildren(...DANH_MUC_AP.map((dm) => {
      const t = tk.find((x) => x.ma === dm.ma);
      const li = tao('li', { lop: `dong-ap${apChon === dm.ma ? ' chon' : ''}` },
        (() => { const o = tao('span', { lop: 'o-mau' }); o.style.background = dm.mau; return o; })(),
        tao('span', { lop: 'ten-ap', textContent: `${dm.so}. Ấp ${dm.ten}` }),
        tao('span', { lop: 'so-ap', textContent: t ? `${t.dienTichHa.toLocaleString('vi-VN')} ha · ${t.soDinh} đỉnh` : 'chưa có' }));
      li.tabIndex = 0; li.setAttribute('role', 'button');
      li.addEventListener('click', () => chonAp(dm.ma, true));
      li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chonAp(dm.ma, true); } });
      return li;
    }));
  };
  const veVanDe = () => {
    const loi = vanDe.filter((v) => v.muc === 'loi').length;
    hoi('#dem-van-de').textContent = vanDe.length ? `${loi} lỗi / ${vanDe.length - loi} cảnh báo` : '0';
    hoi('#ds-van-de').replaceChildren(...(vanDe.length ? vanDe.map((v) => {
      const li = tao('li', { lop: v.muc === 'loi' ? 'van-de-loi' : 'van-de-canh-bao', textContent: v.chu });
      if (v.diem) { li.tabIndex = 0; li.addEventListener('click', () => kn.bayToi(v.diem![0], v.diem![1], 600)); }
      return li;
    }) : [tao('li', { lop: 'tam', textContent: 'Không có lỗi: 7 ấp phủ kín xã, không hở, không chồng.' })]));
  };
  const veCongBo = () => {
    const o = hoi('#o-cong-bo');
    if (!quyen.coMay) { o.replaceChildren(tao('p', { lop: 'canh-bao', textContent: 'Chưa nối máy chủ studio (chạy ở máy dev / chưa đăng nhập Access): sửa và xuất tệp được, lưu / duyệt thì không.' }), tao('p', { lop: 'tam', textContent: `Đang sửa: ${nguonBan}.` })); return; }
    o.replaceChildren(...[
      tao('div', {}, tao('strong', { textContent: 'Đang phục vụ web nhúng: ' }), congBo ? tao('span', { lop: congBo.trangThai === 'DA_DUYET' ? 'gd-da-duyet' : 'gd-cho', textContent: congBo.nguonDuLieu === 'goi' ? 'bản TẠM từ OSM (chưa công bố bản nào)' : `${congBo.trangThai === 'DA_DUYET' ? 'ĐÃ DUYỆT' : 'TẠM'} · ${congBo.bam}` }) : '...'),
      tao('p', { lop: 'tam', textContent: `Đang sửa: ${nguonBan}. Vai trò: ${vaiTro.join(', ') || '-'}.` }),
      quyen.xuatBan && congBo?.nguonDuLieu === 'd1' ? nut('Thu hồi công bố', async () => { const r = await api('ranh-ap/thu-hoi', 'POST', {}); nhac(r.ok ? 'Đã thu hồi - web nhúng lùi về bản TẠM từ OSM.' : r.message ?? 'Lỗi.'); await napLai(); }) : null,
    ].filter((x): x is NonNullable<typeof x> => !!x));
  };
  const hoiChu = (tieuDe: string, moTa: string, nhan: string, batBuoc: boolean): Promise<string | null> => new Promise((xong) => {
    const h = hoi<HTMLDialogElement>('#hop-nhap-chu');
    hoi('#hnc-tieu-de').textContent = tieuDe; hoi('#hnc-mo-ta').textContent = moTa; hoi('#hnc-nhan').textContent = nhan;
    const o = hoi<HTMLTextAreaElement>('#hnc-o'); o.value = ''; hoi('#hnc-loi').textContent = '';
    const f = hoi<HTMLFormElement>('#form-nhap-chu');
    const dong = (v: string | null) => { f.onsubmit = null; hoi('#hnc-huy').onclick = null; h.close(); xong(v); };
    f.onsubmit = (e) => { e.preventDefault(); const v = o.value.trim(); if (batBuoc && v.length < 3) { hoi('#hnc-loi').textContent = 'Chưa nhập.'; return; } dong(v); };
    hoi('#hnc-huy').onclick = () => dong(null);
    h.showModal(); o.focus();
  });
  const hanhDong = async (id: number, viec: string, than: Record<string, unknown> = {}) => {
    const r = await api(`ranh-ap/${id}/${viec}`, 'POST', than);
    nhac(r.ok ? 'Đã xong.' : r.message ?? 'Lỗi máy chủ.'); await napLai();
  };
  const veDsBan = () => {
    const o = hoi('#ds-phien-ban');
    if (!quyen.coMay) { o.replaceChildren(); return; }
    if (!dsBan.length) { o.replaceChildren(tao('p', { lop: 'tam', textContent: 'Chưa lưu bản nào. Bấm "Lưu bản" để lưu bản đang sửa lên máy chủ.' })); return; }
    o.replaceChildren(tao('ul', { lop: 'ds ds-ban-ranh' }, ...dsBan.map((x) => {
      const [nhanTt, lopTt] = NHAN_TT[x.trangThai];
      const hang = tao('div', { lop: 'hang' },
        nut('Mở', async () => { const r = await api<{ ban: unknown }>(`ranh-ap/${x.id}`); const m = docBanRanh(r.data?.ban); if (m) { apDung(m); banLuu = JSON.stringify(m.ap); nguonBan = `bản #${x.id} trên máy chủ`; capNhat(); veCongBo(); } else nhac(r.message ?? 'Không mở được.'); }),
        quyen.sua && (x.trangThai === 'nhap' || x.trangThai === 'tra-lai') && x.soLoi === 0 ? nut('Gửi duyệt', () => void hanhDong(x.id, 'gui-duyet')) : null,
        quyen.xuatBan && x.trangThai === 'cho-duyet' ? nut('Duyệt', async () => { const c = await hoiChu(`Duyệt bản #${x.id}`, 'Bản đã duyệt được công bố ngay cho web nhúng với trạng thái ĐÃ DUYỆT.', 'Căn cứ pháp lý (số quyết định / nguồn bản đồ)', true); if (c) await hanhDong(x.id, 'duyet', { canCu: c }); }, 'chinh') : null,
        quyen.xuatBan && x.trangThai === 'cho-duyet' ? nut('Trả lại', async () => { const c = await hoiChu(`Trả lại bản #${x.id}`, '', 'Lý do', true); if (c) await hanhDong(x.id, 'tra-lai', { lyDo: c }); }) : null,
        quyen.xuatBan && !x.congBo && x.trangThai !== 'tra-lai' && x.soLoi === 0 ? nut('Công bố TẠM', () => void hanhDong(x.id, 'cong-bo-tam'), '', 'Web nhúng hiện bản này kèm dấu "TẠM - chưa duyệt"') : null,
      );
      return tao('li', { lop: 'dong-ban' },
        tao('div', {}, tao('strong', { textContent: `#${x.id} ` }), tao('span', { lop: lopTt, textContent: nhanTt }), x.congBo ? tao('span', { lop: 'gd-da-duyet', textContent: ' đang công bố' }) : null),
        tao('div', { lop: 'tam', textContent: `${x.taoLuc} · ${x.taoBoi}${x.ghiChu ? ` · ${x.ghiChu}` : ''}${x.soLoi ? ` · ${x.soLoi} lỗi` : ''}${x.lyDo ? ` · Trả lại: ${x.lyDo}` : ''}${x.canCu ? ` · Căn cứ: ${x.canCu}` : ''}` }),
        hang);
    })));
  };
  /** Nạp lại danh sách bản từ máy chủ rồi vẽ (sau mỗi thao tác vòng đời). */
  const napLai = async () => { await napDs(); veCongBo(); veDsBan(); };
  const luuBan = async () => {
    if (!quyen.coMay) { nhac('Chưa nối máy chủ - dùng "Bản nội bộ (.json)" để giữ bản đang sửa.'); return; }
    if (!quyen.sua) { nhac('Vai trò của bạn không lưu được.'); return; }
    const ghiChu = await hoiChu('Lưu bản ranh giới mới', 'Mỗi lần lưu là một bản BẤT BIẾN trên máy chủ (có mã băm); bản cũ vẫn giữ để so sánh / mở lại.', 'Ghi chú (vd: chỉnh ranh An Hòa - An Lợi theo kênh)', false);
    if (ghiChu === null) return;
    const r = await api<{ id: number; vanDe: VanDeRanh[] }>('ranh-ap', 'POST', { ban: b, ghiChu });
    if (!r.ok || !r.data) { nhac(r.message ?? 'Lưu không được.'); return; }
    banLuu = JSON.stringify(b.ap); nguonBan = `bản #${r.data.id} trên máy chủ`;
    const soLoi = r.data.vanDe.filter((v) => v.muc === 'loi').length;
    nhac(soLoi ? `Đã lưu bản #${r.data.id} - còn ${soLoi} lỗi, sửa hết mới gửi duyệt được.` : `Đã lưu bản #${r.data.id}.`);
    capNhat(); await napLai();
  };
  hoi('#nut-luu').addEventListener('click', () => void luuBan());

  // ---- Nhập / xuất.
  const DEF: Record<string, string | null> = { wgs84: null, vn2000: PROJ4_VN2000_AN_GIANG, utm48: '+proj=utm +zone=48 +datum=WGS84 +units=m +no_defs' };
  hoi<HTMLInputElement>('#tep-nhap').addEventListener('change', async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0]; (e.target as HTMLInputElement).value = '';
    if (!f) return;
    const baoNhap = hoi('#bao-nhap');
    try {
      const { ds, crs } = docGeoJson(JSON.parse(await f.text()));
      let he = hoi<HTMLSelectElement>('#crs-nhap').value;
      if (he === 'tu-dong') {
        const p0 = ds.find((x) => x.kieu === 'vung')?.toaDo[0];
        he = crs && /3405|9210|vn.?2000/i.test(crs) ? 'vn2000' : crs && /32648/.test(crs) ? 'utm48' : p0 && Math.abs(p0[0]) <= 180 ? 'wgs84' : 'vn2000';
      }
      const def = DEF[he];
      const doi = (p: [number, number]): Diem => { const [lon, lat] = def ? proj4(def, 'EPSG:4326', p) as [number, number] : p; const [x, z] = sangCanh(lon, lat, gocUtm); return [Math.round(x * 1e3) / 1e3, Math.round(z * 1e3) / 1e3]; };
      const theoAp = new Map<MaAp, Diem[][][]>();
      let bo = 0;
      for (const x of ds) {
        if (x.kieu !== 'vung') continue;
        const ma = Object.values(x.thuocTinh).map((v) => maAp(v)).find((m): m is MaAp => !!m);
        if (!ma) { bo += 1; continue; }
        const ds2 = theoAp.get(ma) ?? [];
        ds2.push([x.toaDo.map(doi), ...(x.lo ?? []).map((l) => l.map(doi))]);
        theoAp.set(ma, ds2);
      }
      if (!theoAp.size) { baoNhap.textContent = 'Không có vùng nào mang tên / mã ấp nhận ra được (thuộc tính ma, ten, name...).'; return; }
      const moi = docBanRanh({ ...b, ap: [...b.ap.filter((a) => !theoAp.has(a.ma)), ...[...theoAp].map(([ma, hinh]) => ({ ma, hinh }))] });
      if (!moi) { baoNhap.textContent = 'Tệp có vòng hỏng (dưới 3 đỉnh / tọa độ lạ).'; return; }
      apDung(moi);
      baoNhap.textContent = `Đã nhập ${theoAp.size} ấp (${[...theoAp.keys()].map((m) => thongTinAp(m).ten).join(', ')}) theo hệ ${he.toUpperCase()}${bo ? `; bỏ ${bo} vùng không nhận ra ấp` : ''}. Xem bảng Vấn đề.`;
    } catch (x) { baoNhap.textContent = `Không đọc được tệp: ${(x as Error).message}`; }
  });
  const ngay = new Date().toISOString().slice(0, 10);
  hoi('#xuat-wgs').addEventListener('click', () => taiVe(`ranh-gioi-ap-wgs84-${ngay}.geojson`, JSON.stringify(sangGeoJson(b, (x, z) => sangLonLat(x, z, gocUtm), 7))));
  hoi('#xuat-vn').addEventListener('click', () => {
    const fc = sangGeoJson(b, (x, z) => { const [l, t] = sangLonLat(x, z, gocUtm); return sangVn2000AnGiang(l, t); }, 2) as Record<string, unknown>;
    fc.crs = { type: 'name', properties: { name: 'VN-2000 / An Giang 104°45\'', proj4: PROJ4_VN2000_AN_GIANG } };
    taiVe(`ranh-gioi-ap-vn2000-${ngay}.geojson`, JSON.stringify(fc));
  });
  hoi('#xuat-noi-bo').addEventListener('click', () => taiVe(`ranh-gioi-ap-noi-bo-${ngay}.json`, JSON.stringify(b), 'application/json'));

  // ---- Chia sẻ: dựng mã nhúng + xem trước.
  const cauHinh: CauHinhNhung = { cheDo: '2d', ap: null, lop: { 'ranh-ap': true, 'vien-ap': true, 'nen-ap': true, 'nhan-ap': true, 'ranh-xa': true, duong: true, nha: true, 'lan-can': true }, nen: 'sang', nut: true, cuChi: 'nhung', choi: true };
  // `ranh-ap` = viền + nền (bí danh v1); ranh xã luôn hiện (kế hoạch P1.2) - không còn là công tắc.
  // Kế hoạch P5 (22/10/2026): + Xã lân cận (R3), + Thả nhân vật (P4) - đồng bộ với khung nhúng.
  const NHAN_LOP: Partial<Record<LopNhung, string>> = { 'vien-ap': 'Viền ranh ấp', 'nen-ap': 'Màu nền ấp', 'nhan-ap': 'Tên ấp', duong: 'Đường', nha: 'Nhà, công trình', 'lan-can': 'Xã lân cận' };
  /** Quyền iframe con cần cho chế độ chơi: toàn màn hình, tay cầm, âm thanh, con quay (điện thoại xoay ngang). */
  const CHO_PHEP = 'fullscreen; gamepad; autoplay; gyroscope; accelerometer';
  const veChiaSe = () => {
    const url = `${GOC_NHUNG}/nhung${vietCauHinhUrl(cauHinh)}`;
    const iframe = `<iframe src="${url}" title="Bản đồ địa hình xã Núi Cấm theo ấp" width="100%" height="520" style="border:0;border-radius:12px" allow="${CHO_PHEP}" loading="lazy" referrerpolicy="no-referrer"></iframe>`;
    const tuyChon = { cheDo: cauHinh.cheDo, ...(cauHinh.ap && { ap: cauHinh.ap }), ...(!cauHinh.lop['vien-ap'] && { vienAp: false }), ...(!cauHinh.lop['nen-ap'] && { nenAp: false }), ...(!cauHinh.lop['lan-can'] && { lanCan: false }), ...(cauHinh.choi === false && { choi: false }) };
    const react = [
      "import { taoBanDoXa, urlNhung } from './ban-do-xa'; // chép từ repo ban-do-3d: sdk/ban-do-xa.ts",
      '',
      'export function BanDoXa({ soLieu, onChonAp }: { soLieu?: Record<string, number>; onChonAp?: (ma: string | null) => void }) {',
      '  const ref = useRef<HTMLIFrameElement>(null);',
      '  const bd = useRef<ReturnType<typeof taoBanDoXa>>();',
      '  useEffect(() => {',
      '    const b = taoBanDoXa(ref.current!); bd.current = b;',
      "    const bo = b.on('chonAp', (e) => onChonAp?.(e.ma));",
      '    return () => { bo(); b.huy(); };',
      '  }, []);',
      "  useEffect(() => { if (soLieu) void bd.current?.toMau(soLieu, { tieuDe: 'Số liệu theo ấp' }); }, [soLieu]);",
      `  return <iframe ref={ref} src={urlNhung(${JSON.stringify(tuyChon)})} title="Bản đồ xã Núi Cấm" allow="${CHO_PHEP}" style={{ width: '100%', height: 520, border: 0 }} />;`,
      '}',
    ].join('\n');
    const curl = `curl -s ${GOC_NHUNG}/api/ban-do/v1/ap            # GeoJSON WGS84 7 ấp (thuộc tính ma, ten, so, dienTichHa, trangThai)\ncurl -s '${GOC_NHUNG}/api/ban-do/v1/ap?crs=vn2000'  # VN-2000 An Giang (mét)\ncurl -s ${GOC_NHUNG}/api/ban-do/v1/xa            # ranh xã`;
    const khoiMa = (tieuDe: string, ma: string) => tao('div', { lop: 'khoi-ma' }, tao('div', { lop: 'hang' }, tao('strong', { textContent: tieuDe }), nut('Chép', () => { void navigator.clipboard?.writeText(ma).then(() => nhac('Đã chép.'), () => nhac('Trình duyệt chặn chép - bôi đen rồi Ctrl+C.')); })), tao('pre', { textContent: ma }));
    const chonCd = tao('select', {}, tao('option', { value: '2d', textContent: '2D (bản đồ nền thế giới - mặc định)', selected: cauHinh.cheDo === '2d' }), tao('option', { value: '3d', textContent: '3D (địa hình, ảnh vệ tinh)', selected: cauHinh.cheDo === '3d' }));
    chonCd.addEventListener('change', () => { cauHinh.cheDo = chonCd.value as '2d' | '3d'; veChiaSe(); });
    const chonAp0 = tao('select', {}, tao('option', { value: '', textContent: 'Toàn xã', selected: !cauHinh.ap }), ...DANH_MUC_AP.map((a) => tao('option', { value: a.ma, textContent: `Ấp ${a.ten}`, selected: cauHinh.ap === a.ma })));
    chonAp0.addEventListener('change', () => { cauHinh.ap = (chonAp0.value || null) as MaAp | null; veChiaSe(); });
    const tich = (nhan: string, gt: boolean, doi: (v: boolean) => void) => { const i = tao('input', { type: 'checkbox', checked: gt }); i.addEventListener('change', () => { doi(i.checked); veChiaSe(); }); return tao('label', { lop: 'tich' }, i, ` ${nhan}`); };
    hoi('#phai-than').replaceChildren(
      tao('p', { lop: 'tam', textContent: `Bản đồ nhúng chạy ở ${GOC_NHUNG.replace('https://', '')}/nhung, chỉ được đặt trong iframe của các nguồn đã cho phép. Từ 22/10/2026 (kế hoạch V) bên nhúng CHỈ có 2D - 3D chỉ mở trực tiếp hoặc trong khung của studio. 3D có đủ công trình / mô hình / hạ tầng của World Editor (bỏ người, xe chạy), nhãn địa danh, ô tìm kiếm, vành đai + xã lân cận; nút "Thả nhân vật" vào chính trò chơi trong khung. Trạng thái ranh (TẠM / đã duyệt) gửi qua sự kiện sanSang - trang chủ tự quyết hiện hay không.` }),
      tao('label', {}, 'Chế độ mở đầu ', chonCd), tao('label', {}, 'Mở tại ', chonAp0),
      tao('div', { lop: 'hang' }, ...MOI_LOP.filter((l) => NHAN_LOP[l]).map((l) => tich(NHAN_LOP[l]!, cauHinh.lop[l], (v) => { cauHinh.lop[l] = v; }))),
      tao('div', { lop: 'hang' }, tich('Nền tối', cauHinh.nen === 'toi', (v) => { cauHinh.nen = v ? 'toi' : 'sang'; }), tich('Hiện nút', cauHinh.nut, (v) => { cauHinh.nut = v; }), tich('Cho thả nhân vật (chơi)', cauHinh.choi !== false, (v) => { cauHinh.choi = v; }), tich('Phóng chỉ khi giữ Ctrl (kiểu cũ)', cauHinh.cuChi === 'hop-tac', (v) => { cauHinh.cuChi = v ? 'hop-tac' : 'nhung'; })),
      tao('iframe', { lop: 'xem-truoc', src: url, title: 'Xem trước bản nhúng', loading: 'lazy' } as Partial<HTMLIFrameElement>),
      khoiMa('Mã iframe (HTML)', iframe), khoiMa('React + SDK', react), khoiMa('API dữ liệu (GeoJSON)', curl),
      tao('p', { lop: 'tam', textContent: 'Giao thức postMessage v1 (chỉ THÊM, không đổi lệnh cũ): lệnh datCheDo, bayToiAp, chonAp, toMau, xoaMau, datLop (lop / vienAp / nenAp / lanCan), xemToanXa, chupAnh, timKiem, thaNhanVat, veBanDo; sự kiện sanSang, chonAp (chỉ 2D), reChuot, cheDo, lop, chonDiaDanh, choi, loi. Thêm khách nhúng mới = sửa NGUON_NHUNG_NGOAI (src/loi/ten-mien.ts) rồi phát hành - frame-ancestors của /nhung VÀ /nhung-choi sinh từ đó lúc build.' }),
    );
  };
  hoi('#nut-chia-se').addEventListener('click', () => { const p = hoi('#phai'); p.hidden = !p.hidden; if (!p.hidden) veChiaSe(); kn.coGian(); });
  hoi('#phai-dong').addEventListener('click', () => { hoi('#phai').hidden = true; kn.coGian(); });

  // ---- Chạy.
  new ResizeObserver(() => kn.coGian()).observe(khung);
  kn.coGian();
  datCongCu('chon');
  capNhat(false);
  veCongBo(); veDsBan();
  vanDe = kiemRanh(b, vongXa); veVanDe();
  xemToanXa();
  trangThai.textContent = `Ranh giới: ${b.trangThai === 'TAM' ? 'TẠM' : b.trangThai} · nguồn ${b.nguon.slice(0, 80)}`;
  let t0 = performance.now();
  const vong = (t: number) => {
    requestAnimationFrame(vong);
    kn.buoc(Math.min(0.1, (t - t0) / 1000)); t0 = t;
    kn.ve.render(canh, may);
    nhanAp.capNhat();
  };
  requestAnimationFrame(vong);
  khung.dataset.sanSang = '1';
  // Móc cho bài thử trình duyệt (`tools/thu/ranh-gioi.mjs`) - studio nội bộ, sau Access.
  (window as unknown as { __rg: unknown }).__rg = {
    ban: () => b, chonAp, datCongCu, vanDe: () => vanDe, vongXa: () => vongXa, soTruoc: () => truoc.length, bayToi: (x: number, z: number, kc: number) => kn.bayToi(x, z, kc),
    manHinh: (x: number, z: number) => { const r = cv.getBoundingClientRect(); v3.set(x, cao(x, z) + 3, z).project(may); return { x: r.left + ((v3.x + 1) / 2) * r.width, y: r.top + ((1 - v3.y) / 2) * r.height }; },
  };
};

khoiDong().catch((e) => { const p = document.createElement('p'); p.className = 'loi'; p.textContent = `Không khởi động được trang Ranh giới: ${(e as Error).message}`; document.body.prepend(p); });
