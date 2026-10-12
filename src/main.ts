/**
 * VÒNG LẶP CHÍNH của trang tham quan (Giai đoạn 1): nạp dữ liệu -> khoét lòng hồ -> dựng cảnh + vật lý -> điều khiển nhân
 * vật trên địa hình thật của xã, trong viền ranh giới; địa danh có bảng thông tin và dịch chuyển nhanh; bản đồ nhỏ.
 * `window.__do` giữ số đo mỗi giây (khung hình, tam giác, vị trí) cho phép thử tự động và báo cáo hiệu năng.
 */
import * as THREE from 'three';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from './loi/dia-hinh';
import { tamXa, trongXa, type RanhGioi } from './loi/ranh-gioi';
import { khoetLongHo, taoLopNuoc, type Ho } from './loi/nuoc';
import { NHAN_LOAI, diemXuatPhat, poiGanNhat, type Poi } from './loi/poi';
import { taoVatLy } from './loi/vat-ly';
import { NHAN_MUC, THAM_SO, doanMuc, hopLe, taoBoTuDong, type LuaChon, type MucDoHoa } from './loi/chat-luong';
import { datHeSoLod, dungCanh, dungDiaHinh, dungMatNuoc, dungRanhGioi, napAnhVeTinh, taoBoLayMau } from './the-gioi/canh';
import { dungCay } from './the-gioi/cay';
import { dungDuong, dungNha, type Duong, type Nha } from './the-gioi/duong-nha';
import { doRung } from './loi/cay';
import { taoAmThanh } from './am-thanh';
import { tuMayChu } from './loi/dia-danh-may-chu';
import { dungDiaDanh } from './the-gioi/dia-danh';
import { dungNhanVat, dungXe, type NhanVat } from './the-gioi/nhan-vat';
import { HE_SO_TOC, NHAN_PT, hieuLuc, keTiep, type PhuongTien } from './loi/phuong-tien';
import { taoTour, xepTuyen, type Tour } from './loi/tour';
import { NHAN_THOI_TIET, taoThoiTiet, type ThoiTiet } from './the-gioi/thoi-tiet';
import { dungNguoiQuaLai } from './the-gioi/nguoi-qua-lai';
import { taoBauTroi } from './the-gioi/troi';
import {
  MAC_DINH, MAU_AO, MAU_DA, MAU_TOC, NHAN_DANG, NHAN_GIOI_TINH, NHAN_TOC, NHAN_TRANG_PHUC, chuanHoa, docNhanVat, luuNhanVat,
  type CauHinhNhanVat,
} from './loi/nhan-vat';
import { chuGio, chuanGio } from './loi/thoi-gian';
import { taoBanDoNho } from './ban-do-nho';
import { ganDieuKhien } from './dieu-khien';

const hoi = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s) as T;
const baoTai = (chu: string) => { hoi('#tai-chu').textContent = chu; };
const layJson = <T,>(duong: string, macDinh: T): Promise<T> =>
  fetch(duong).then((r) => (r.ok ? (r.json() as Promise<T>) : macDinh)).catch(() => macDinh);

const KHOA_LUU = 'ban-do-3d.do-hoa';
const docLuaChon = (): LuaChon => {
  try { const x = localStorage.getItem(KHOA_LUU); return hopLe(x) ? x : 'tu-dong'; } catch { return 'tu-dong'; }
};
const luuLuaChon = (x: LuaChon): void => { try { localStorage.setItem(KHOA_LUU, x); } catch { /* chế độ riêng tư: bỏ qua */ } };

/** Trình duyệt có dựng được cảnh 3D không (WebGL 2). */
const coWebgl2 = (): boolean => {
  try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; }
};

const khoiDong = async (): Promise<void> => {
  baoTai('Đang tải địa hình xã Núi Cấm...');
  const [mt, bin, ranh, dlNuoc, dlPoi, anh, dlDuong, dlNha, dlMayChu] = await Promise.all([
    fetch('/data/dia-hinh.json').then((r) => r.json() as Promise<MoTaDiaHinh>),
    fetch('/data/dia-hinh.bin').then((r) => r.arrayBuffer()),
    fetch('/data/ranh-gioi.json').then((r) => r.json() as Promise<RanhGioi>),
    // Hai lớp dưới là TUỲ CHỌN: thiếu thì cảnh vẫn chạy, chỉ không có hồ / địa danh.
    layJson<{ ho: Ho[] }>('/data/nuoc.json', { ho: [] }),
    layJson<{ diem: Poi[] }>('/data/poi.json', { diem: [] }),
    napAnhVeTinh('/data/ve-tinh.webp'),
    layJson<{ duong: Duong[] }>('/data/duong.json', { duong: [] }),
    layJson<{ nha: Nha[] }>('/data/nha.json', { nha: [] }),
    // Danh sách CHÍNH THỨC do cán bộ quản lý (quantri./cms/map-3d). Hỏng / rỗng thì dùng tệp tạm `poi.json` ở trên.
    layJson<unknown>('/api/ban-do-3d/public', null),
  ]);
  const d = taoDiaHinh(mt, new Int16Array(bin));
  khoetLongHo(d, dlNuoc.ho);
  const nuoc = taoLopNuoc(dlNuoc.ho);
  const tuMay = tuMayChu(dlMayChu, { goc: mt.gocUtm, caoTai: (x, z) => caoTai(d, x, z), trongXa: (x, z) => trongXa(ranh, x, z) });
  const poi = tuMay.length ? tuMay : dlPoi.diem;
  const nguonPoi = tuMay.length ? 'may-chu' : 'tep-tam';

  // ---- PHƯƠNG ÁN DỰ PHÒNG (mục 10.3): máy không có WebGL 2 thì KHÔNG để trang trắng - hiện bản đồ 2D + danh sách địa danh.
  if (!coWebgl2()) {
    hoi('#tai').hidden = true;
    hoi('#du-phong').hidden = false;
    taoBanDoNho(hoi<HTMLCanvasElement>('#du-phong-ban-do'), d, ranh, dlNuoc.ho, poi).ve(1e9, 1e9, 0);
    const dsDp = hoi('#du-phong-ds');
    for (const p of poi) {
      const li = document.createElement('li');
      li.textContent = `${p.ten} - ${NHAN_LOAI[p.loai]}, độ cao khoảng ${Math.round(p.doCao ?? p.cao)} m`;
      dsDp.append(li);
    }
    (window as any).__do = { duPhong: true, soPoi: poi.length };
    return;
  }

  // ---- MỨC ĐỒ HOẠ: lựa chọn đã lưu, hoặc "Tự động" (đoán theo máy rồi tự hạ khi chậm).
  let luaChon = docLuaChon();
  const boTuDong = taoBoTuDong(doanMuc({
    soLoi: navigator.hardwareConcurrency,
    boNhoGb: (navigator as any).deviceMemory,
    camUng: window.matchMedia('(pointer: coarse)').matches,
  }));
  let muc: MucDoHoa = luaChon === 'tu-dong' ? boTuDong.muc() : luaChon;

  const khung = hoi<HTMLCanvasElement>('#canh');
  // Khử răng cưa chỉ chọn được lúc TẠO bộ dựng hình: bật trừ khi mức khởi đầu là "thấp".
  const ve = new THREE.WebGLRenderer({ canvas: khung, antialias: muc !== 'thap', powerPreference: 'high-performance' });
  const { canh, matTroi, moiTruong } = dungCanh();
  const bauTroi = taoBauTroi(canh, matTroi, moiTruong);
  const diaHinh = dungDiaHinh(d, anh);
  canh.add(diaHinh);
  const apMuc = (m: MucDoHoa) => {
    muc = m;
    const ts = THAM_SO[m];
    ve.setPixelRatio(Math.min(window.devicePixelRatio, ts.tiLeDiemAnh));
    datHeSoLod(diaHinh, ts.heSoLod);
    if (canh.fog instanceof THREE.Fog) { canh.fog.far = ts.tamNhin; canh.fog.near = ts.tamNhin * 0.1; }
  };
  apMuc(muc);
  canh.add(dungMatNuoc(dlNuoc.ho));
  canh.add(dungRanhGioi(ranh, d));
  if (dlDuong.duong.length) canh.add(dungDuong(dlDuong.duong, d));
  if (dlNha.nha.length) canh.add(dungNha(dlNha.nha, d));
  // Cây tự sinh theo ảnh vệ tinh (không có ảnh / không đọc được điểm ảnh thì không có cây - cảnh vẫn chạy).
  const layMau = anh ? taoBoLayMau(anh, d) : null;
  const cay = layMau ? dungCay({
    d,
    trongXa: (x, z) => trongXa(ranh, x, z),
    trongNuoc: (x, z) => nuoc.mucTai(x, z) !== null,
    rung: (x, z) => { const [r, g, b] = layMau(x, z); return doRung(r, g, b); },
  }) : null;
  if (cay) canh.add(cay.nhom);
  const amThanh = taoAmThanh();
  const thoiTiet = taoThoiTiet(canh, matTroi, moiTruong);
  const nguoi = dungNguoiQuaLai(poi);
  canh.add(nguoi.nhom);
  // Phương tiện: hai mô hình xe tạm, gắn theo nhân vật khi đang dùng.
  const xe: Record<Exclude<PhuongTien, 'di-bo'>, THREE.Group> = { 'xe-dap': dungXe(false), 'xe-may': dungXe(true) };
  for (const x of Object.values(xe)) { x.visible = false; canh.add(x); }
  let phuongTien: PhuongTien = 'di-bo';
  let tour: Tour | null = null;
  const diaDanh = dungDiaDanh(poi);
  canh.add(diaDanh.nhom);
  // Nhân vật: cấu hình đã lưu ở máy, chưa có thì dùng mặc định và mở màn tạo nhân vật sau khi cảnh sẵn sàng.
  const daLuu = docNhanVat(window.localStorage);
  let cauHinhNv: CauHinhNhanVat = daLuu ?? MAC_DINH;
  let nhanVat: NhanVat = dungNhanVat(cauHinhNv);
  let nv = nhanVat.nhom;
  canh.add(nv);
  const doiNhanVat = (c: CauHinhNhanVat) => {
    const vt = nv.position.clone();
    const xoay = nv.rotation.y;
    canh.remove(nv);
    nhanVat.huy();
    cauHinhNv = chuanHoa(c);
    nhanVat = dungNhanVat(cauHinhNv);
    nv = nhanVat.nhom;
    nv.position.copy(vt);
    nv.rotation.y = xoay;
    canh.add(nv);
  };

  const xp = diemXuatPhat(poi);
  // Lùi 12 m về phía đông của cột mốc: đứng TRONG cột thì cả màn hình phủ màu của nó.
  const [bx, bz] = xp ? [xp.x + 12, xp.z] : tamXa(ranh);
  baoTai('Đang khởi động vật lý...');
  const vl = await taoVatLy(d, { x: bx, z: bz, cao: caoTai(d, bx, bz) }, nuoc);

  const may = new THREE.PerspectiveCamera(60, 1, 0.3, 30000);
  const dk = ganDieuKhien(hoi('#vung'));
  // Nhìn về phía TÂY (núi Cấm) lúc bắt đầu: camera đứng phía đông của nhân vật.
  dk.xoay = Math.PI / 2;
  const doiCo = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ve.setSize(w, h, false);
    may.aspect = w / h;
    may.updateProjectionMatrix();
  };
  window.addEventListener('resize', doiCo);
  doiCo();

  // ---- Giao diện: bảng địa danh, danh sách dịch chuyển nhanh, bản đồ nhỏ.
  const hud = hoi('#hud');
  const canhBao = hoi('#canh-bao');
  const bang = hoi('#dia-danh');
  const bangTen = hoi('#dia-danh-ten');
  const bangLoai = hoi('#dia-danh-loai');
  const bangMoTa = hoi('#dia-danh-mo-ta');
  const bangLienKet = hoi<HTMLAnchorElement>('#dia-danh-lien-ket');
  const bangTam = hoi('#dia-danh-tam');
  bangTam.hidden = nguonPoi === 'may-chu';
  const trangThai = hoi('#trang-thai');
  const banDo = taoBanDoNho(hoi<HTMLCanvasElement>('#ban-do'), d, ranh, dlNuoc.ho, poi);
  const hop = hoi<HTMLDialogElement>('#dich-chuyen');
  const ds = hoi('#dich-chuyen-ds');
  for (const p of poi) {
    const nut = document.createElement('button');
    nut.type = 'button';
    nut.textContent = `${p.ten} · ${NHAN_LOAI[p.loai]} · ${Math.round(p.cao)} m`;
    nut.addEventListener('click', () => {
      // Đặt xuống cách cột mốc vài mét về phía đông để không đứng trong cột.
      vl.dichChuyen(p.x + 4, caoTai(d, p.x + 4, p.z), p.z);
      hop.close();
    });
    const li = document.createElement('li');
    li.append(nut);
    ds.append(li);
  }
  hoi('#mo-dich-chuyen').hidden = poi.length === 0;
  hoi('#mo-dich-chuyen').addEventListener('click', () => hop.showModal());
  hoi('#dong-dich-chuyen').addEventListener('click', () => hop.close());

  // Cài đặt: mức đồ hoạ.
  const hopCaiDat = hoi<HTMLDialogElement>('#cai-dat');
  const chonMuc = hoi<HTMLSelectElement>('#chon-muc');
  const ghiChuMuc = hoi('#muc-dang-dung');
  for (const k of Object.keys(NHAN_MUC) as LuaChon[]) chonMuc.add(new Option(NHAN_MUC[k], k));
  const capNhatGhiChu = () => { ghiChuMuc.textContent = luaChon === 'tu-dong' ? `Đang dùng mức: ${NHAN_MUC[muc]}` : ''; };
  chonMuc.value = luaChon;
  capNhatGhiChu();
  chonMuc.addEventListener('change', () => {
    luaChon = hopLe(chonMuc.value) ? chonMuc.value : 'tu-dong';
    luuLuaChon(luaChon);
    apMuc(luaChon === 'tu-dong' ? boTuDong.muc() : luaChon);
    doiCo();
    capNhatGhiChu();
  });
  hoi<HTMLInputElement>('#am-thanh').addEventListener('change', (e) => amThanh.bat((e.target as HTMLInputElement).checked));
  hoi('#mo-cai-dat').addEventListener('click', () => hopCaiDat.showModal());
  hoi('#dong-cai-dat').addEventListener('click', () => hopCaiDat.close());

  // ---- Giờ trong ngày: tự chạy (một ngày trong game = 24 phút thật) hoặc cố định bằng thanh trượt.
  let gio = 8;
  const oGio = hoi<HTMLInputElement>('#gio');
  const oTuChay = hoi<HTMLInputElement>('#gio-tu-chay');
  const nhanGio = hoi('#gio-nhan');
  oGio.addEventListener('input', () => { gio = Number(oGio.value); oTuChay.checked = false; });

  // ---- Tạo / đổi nhân vật: các ô chọn dựng từ bảng lựa chọn ở `loi/nhan-vat.ts`; đổi ô nào là nhân vật đổi ngay.
  const hopNv = hoi<HTMLDialogElement>('#tao-nhan-vat');
  const them = (id: string, ds: Record<string, string>) => {
    const o = hoi<HTMLSelectElement>(id);
    for (const [k, n] of Object.entries(ds)) o.add(new Option(n, k));
    return o;
  };
  const mauO = (id: string, ds: string[], ten: string) => {
    const o = hoi<HTMLSelectElement>(id);
    ds.forEach((_, i) => o.add(new Option(`${ten} ${i + 1}`, String(i))));
    return o;
  };
  const o = {
    gioiTinh: them('#nv-gioi-tinh', NHAN_GIOI_TINH), dang: them('#nv-dang', NHAN_DANG), toc: them('#nv-toc', NHAN_TOC),
    trangPhuc: them('#nv-trang-phuc', NHAN_TRANG_PHUC), da: mauO('#nv-da', MAU_DA, 'Tông da'), mauToc: mauO('#nv-mau-toc', MAU_TOC, 'Màu tóc'),
    mauAo: mauO('#nv-mau-ao', MAU_AO, 'Màu áo'), cao: hoi<HTMLInputElement>('#nv-cao'),
  };
  const nhanCao = hoi('#nv-cao-nhan');
  const doVaoO = () => {
    o.gioiTinh.value = cauHinhNv.gioiTinh; o.dang.value = cauHinhNv.dang; o.toc.value = cauHinhNv.toc; o.trangPhuc.value = cauHinhNv.trangPhuc;
    o.da.value = String(cauHinhNv.da); o.mauToc.value = String(cauHinhNv.mauToc); o.mauAo.value = String(cauHinhNv.mauAo);
    o.cao.value = String(Math.round(cauHinhNv.cao * 100));
    nhanCao.textContent = `${Math.round(cauHinhNv.cao * 100)} cm`;
  };
  const docTuO = () => {
    doiNhanVat({
      gioiTinh: o.gioiTinh.value, dang: o.dang.value, toc: o.toc.value, trangPhuc: o.trangPhuc.value,
      da: Number(o.da.value), mauToc: Number(o.mauToc.value), mauAo: Number(o.mauAo.value), cao: Number(o.cao.value) / 100,
    } as CauHinhNhanVat);
    nhanCao.textContent = `${Math.round(cauHinhNv.cao * 100)} cm`;
  };
  for (const x of Object.values(o)) x.addEventListener('input', docTuO);
  let kcTruocKhiTao = dk.khoangCach;
  const moTaoNv = () => { doVaoO(); kcTruocKhiTao = dk.khoangCach; dk.khoangCach = 4.2; dk.ngang90 = 0.2; hopNv.showModal(); };
  hoi('#mo-nhan-vat').addEventListener('click', moTaoNv);
  hopNv.addEventListener('close', () => { luuNhanVat(window.localStorage, cauHinhNv); dk.khoangCach = kcTruocKhiTao; });
  hoi('#xong-nhan-vat').addEventListener('click', () => hopNv.close());

  // ---- Phương tiện: nút "Xe" hoặc phím F đổi vòng đi bộ -> xe đạp -> xe máy.
  const nutXe = hoi('#doi-xe');
  const doiXe = () => { phuongTien = keTiep(phuongTien); nutXe.textContent = NHAN_PT[phuongTien]; };
  nutXe.addEventListener('click', doiXe);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat && !(e.target instanceof HTMLInputElement)) doiXe(); });

  // ---- Thời tiết (Cài đặt).
  const chonThoiTiet = hoi<HTMLSelectElement>('#thoi-tiet');
  for (const k of Object.keys(NHAN_THOI_TIET) as ThoiTiet[]) chonThoiTiet.add(new Option(NHAN_THOI_TIET[k], k));
  chonThoiTiet.addEventListener('change', () => thoiTiet.dat(chonThoiTiet.value as ThoiTiet));

  // ---- Tham quan tự động: lần lượt đưa người chơi tới từng địa danh, camera xoay chậm quanh; bấm lại nút để dừng.
  const nutTour = hoi('#tour');
  const tienDoTour = hoi('#tour-tien-do');
  const dungTour = () => { tour = null; nutTour.textContent = 'Tham quan tự động'; tienDoTour.hidden = true; };
  nutTour.hidden = poi.length === 0;
  nutTour.addEventListener('click', () => {
    if (tour) { dungTour(); return; }
    const q = vl.viTri();
    tour = taoTour(xepTuyen(poi, { x: q.x, z: q.z }));
    nutTour.textContent = 'Dừng tham quan';
    tienDoTour.hidden = false;
  });

  // ---- Chụp ảnh (mục 7.6): ẩn giao diện, dựng một khung hình rồi lưu NGAY trong cùng lượt (bộ đệm vẽ chưa bị xoá).
  let chupAnh = false;
  hoi('#chup-anh').addEventListener('click', () => { chupAnh = true; });

  // Bản đồ lớn: bấm vào bản đồ nhỏ để mở; bấm một điểm TRONG xã để dịch chuyển tới đó.
  const hopBanDo = hoi<HTMLDialogElement>('#ban-do-lon');
  const khungLon = hoi<HTMLCanvasElement>('#ban-do-lon-anh');
  const banDoLon = taoBanDoNho(khungLon, d, ranh, dlNuoc.ho, poi);
  const baoBanDo = hoi('#ban-do-lon-bao');
  hoi('#ban-do').addEventListener('click', () => { baoBanDo.textContent = ''; hopBanDo.showModal(); });
  hoi('#dong-ban-do-lon').addEventListener('click', () => hopBanDo.close());
  khungLon.addEventListener('click', (e) => {
    const o = khungLon.getBoundingClientRect();
    const [x, z] = banDoLon.tuDiemAnh(((e.clientX - o.left) / o.width) * khungLon.width, ((e.clientY - o.top) / o.height) * khungLon.height);
    if (!trongXa(ranh, x, z)) { baoBanDo.textContent = 'Điểm đó nằm ngoài ranh giới xã.'; return; }
    vl.dichChuyen(x, Math.max(caoTai(d, x, z), nuoc.mucTai(x, z) ?? -Infinity), z);
    hopBanDo.close();
  });

  // Mốc khung hình trước: lấy ở KHUNG ĐẦU TIÊN, không lấy `performance.now()` ở đây. Mốc `requestAnimationFrame` truyền vào là
  // lúc BẮT ĐẦU khung hình - trên máy chậm nó SỚM hơn `performance.now()` lấy lúc khởi động, cho bước thời gian ÂM (đo thật:
  // -290 ms) và nhân vật bị đẩy xuyên mặt đất ngay khung đầu.
  let truoc = -1;
  let khung1s = 0;
  let moc1s = performance.now();
  let trongLanCuoi = { x: bx, z: bz };
  let poiDangHien: Poi | null = null;
  /** 40 khung hình đầu: [dt, chân, mặt đất] - cho phép thử dò lỗi lúc khởi động. */
  const nhatKy: Array<[number, number, number]> = [];
  let phaBuoc = 0;
  let bienDoBuoc = 0;

  const vong = (bayGio: number) => {
    const dt = truoc < 0 ? 0 : Math.min(0.1, Math.max(0, (bayGio - truoc) / 1000));
    truoc = bayGio;

    // Hướng đi theo CAMERA: tiến = hướng camera đang nhìn (chiếu xuống mặt đất). Hộp dịch chuyển mở thì đứng yên.
    const sin = Math.sin(dk.xoay);
    const cos = Math.cos(dk.xoay);
    const dung = hop.open || hopCaiDat.open || hopBanDo.open || hopNv.open;
    if (oTuChay.checked) { gio = chuanGio(gio + dt / 60); oGio.value = gio.toFixed(2); }
    nhanGio.textContent = chuGio(gio);
    const huong = dung ? { x: 0, z: 0 } : { x: dk.ngang * cos - dk.doc * sin, z: -dk.ngang * sin - dk.doc * cos };
    // Tham quan tự động: tới giờ thì nhảy sang địa danh kế; trong lúc đó camera tự xoay, người chơi không điều khiển.
    if (tour) {
      const kq = tour.buoc(dt);
      if (kq === 'het') dungTour();
      else if (kq) { vl.dichChuyen(kq.x + 5, caoTai(d, kq.x + 5, kq.z), kq.z); dk.khoangCach = 16; dk.ngang90 = 0.3; }
      if (tour) {
        dk.xoay += dt * 0.28;
        const v = tour.viTri();
        tienDoTour.textContent = `Điểm ${v.so} / ${v.tong}`;
      }
    }
    const ptDung = hieuLuc(phuongTien, vl.dangBoi());
    vl.buoc(dt, tour ? { x: 0, z: 0 } : huong, dk.chay, !dung && !tour && dk.nhay && ptDung === 'di-bo', HE_SO_TOC[ptDung]);
    let p = vl.viTri();
    if (nhatKy.length < 40) nhatKy.push([Math.round(dt * 1000), Math.round(vl.chan() * 100) / 100, Math.round(caoTai(d, p.x, p.z) * 100) / 100]);

    // Rời xã (mục 3.1): đưa về điểm cuối cùng còn trong ranh giới + cảnh báo.
    if (trongXa(ranh, p.x, p.z)) {
      trongLanCuoi = { x: p.x, z: p.z };
      canhBao.hidden = true;
    } else {
      vl.dichChuyen(trongLanCuoi.x, caoTai(d, trongLanCuoi.x, trongLanCuoi.z), trongLanCuoi.z);
      p = vl.viTri();
      canhBao.hidden = false;
    }

    nv.position.set(p.x, vl.chan(), p.z);
    const dangDi = Math.hypot(huong.x, huong.z) > 0.05;
    // Mở màn tạo nhân vật thì quay mặt về phía camera để người dùng thấy mặt trước.
    const huongNv = hopNv.open ? dk.xoay + Math.PI : dangDi ? Math.atan2(-huong.x, -huong.z) : nv.rotation.y;
    nv.rotation.order = 'YXZ';
    nv.rotation.y = huongNv;
    // Bơi: thân ngả về trước.
    nv.rotation.x = vl.dangBoi() ? -1.1 : 0;
    // Hoạt ảnh: pha bước tăng theo tốc độ; đứng yên thì tay chân về thẳng.
    phaBuoc += dt * (vl.dangBoi() ? 5 : dk.chay ? 13 : 8.5) * (dangDi || vl.dangBoi() ? 1 : 0);
    bienDoBuoc += ((dangDi ? (dk.chay ? 0.95 : 0.6) : 0) - bienDoBuoc) * Math.min(1, dt * 10);
    nhanVat.ngoiXe(ptDung !== 'di-bo');
    nhanVat.hoatAnh(phaBuoc, bienDoBuoc, vl.dangBoi());
    for (const [k, x] of Object.entries(xe) as Array<[PhuongTien, THREE.Group]>) {
      x.visible = k === ptDung;
      if (x.visible) { x.position.copy(nv.position); x.rotation.y = huongNv; }
    }
    // Ngồi xe: nhấc thân lên yên một chút.
    if (ptDung !== 'di-bo') nv.position.y += 0.12;
    bauTroi.dat(gio, nv.position);
    if (canh.fog instanceof THREE.Fog) { canh.fog.far = THAM_SO[muc].tamNhin; canh.fog.near = THAM_SO[muc].tamNhin * 0.1; }

    // Camera góc nhìn thứ ba, không chui xuống đất / xuống nước.
    const kc = dk.khoangCach;
    const cx = p.x + Math.sin(dk.xoay) * Math.cos(dk.ngang90) * kc;
    const cz = p.z + Math.cos(dk.xoay) * Math.cos(dk.ngang90) * kc;
    const san = Math.max(caoTai(d, cx, cz), nuoc.mucTai(cx, cz) ?? -Infinity);
    const cy = Math.max(san + 0.6, p.y + 0.6 + Math.sin(dk.ngang90) * kc);
    may.position.set(cx, cy, cz);
    may.lookAt(p.x, p.y + 0.5, p.z);
    diaDanh.capNhat(may.position, THAM_SO[muc].tamNhan);
    cay?.capNhat(may.position, THAM_SO[muc].tamCay);
    thoiTiet.capNhat(dt, may.position, THAM_SO[muc].tamNhin);
    nguoi.capNhat(dt, nv.position, (x, z) => caoTai(d, x, z), (x, z) => nuoc.mucTai(x, z) !== null);
    // Gần nước: đang bơi = 1; đứng trong tầm 60 m quanh hồ thì nghe nhỏ dần.
    amThanh.capNhat(p.y, vl.dangBoi() ? 1 : dlNuoc.ho.some((h) => Math.hypot(h.tam[0] - p.x, h.tam[1] - p.z) < 160) ? 0.4 : 0);

    // Tới gần một địa danh (30 m) thì hiện bảng thông tin.
    const gan = poiGanNhat(poi, p.x, p.z, 30);
    if (gan !== poiDangHien) {
      poiDangHien = gan;
      bang.hidden = !gan;
      if (gan) {
        bangTen.textContent = gan.ten;
        bangLoai.textContent = `${NHAN_LOAI[gan.loai]} · độ cao khoảng ${Math.round(gan.doCao ?? gan.cao)} m`;
        // Chữ trơn qua `textContent` - nội dung do cán bộ nhập không bao giờ được dựng thành HTML.
        bangMoTa.textContent = gan.moTa ?? '';
        bangMoTa.hidden = !gan.moTa;
        bangLienKet.hidden = !gan.lienKet;
        if (gan.lienKet) bangLienKet.href = gan.lienKet;
      }
    }
    trangThai.hidden = !vl.dangBoi();

    ve.render(canh, may);
    if (chupAnh) {
      chupAnh = false;
      khung.toBlob((tep) => {
        if (!tep) return;
        const url = URL.createObjectURL(tep);
        const a = document.createElement('a');
        a.href = url;
        a.download = `nui-cam-3d-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      }, 'image/png');
    }
    banDo.ve(p.x, p.z, huongNv);
    if (hopBanDo.open) banDoLon.ve(p.x, p.z, huongNv);

    khung1s += 1;
    if (bayGio - moc1s >= 1000) {
      const fps = Math.round((khung1s * 1000) / (bayGio - moc1s));
      khung1s = 0;
      moc1s = bayGio;
      const tt = ve.info.render;
      // Tự động: máy chậm thì hạ một bậc (chỉ khi trang đang hiện - thẻ nền bị trình duyệt bóp khung hình).
      if (luaChon === 'tu-dong' && document.visibilityState === 'visible') {
        const ha = boTuDong.ghi(fps);
        if (ha) { apMuc(ha); doiCo(); capNhatGhiChu(); }
      }
      hud.textContent = `${fps} khung/giây · ${tt.triangles.toLocaleString('vi')} tam giác · cao ${vl.chan().toFixed(0)} m`;
      (window as any).__do = {
        fps, tamGiac: tt.triangles, luotVe: tt.calls, cao: vl.chan(), x: p.x, z: p.z, dungDat: vl.dangDungDat(), boi: vl.dangBoi(),
        coAnh: Boolean(anh), soHo: dlNuoc.ho.length, soPoi: poi.length, nguonPoi, poiGan: gan?.ten ?? null, muc, luaChon,
        phuongTien: ptDung, thoiTiet: thoiTiet.dang(), tour: tour ? tour.viTri() : null, soNguoi: nguoi.soNguoi,
        soCay: cay?.tongCay ?? 0, soDuong: dlDuong.duong.length, soNha: dlNha.nha.length,
        gio, nhanVat: cauHinhNv, soKhoiNhanVat: nv.children[0]?.children.length ?? 0,
      };
    }
    requestAnimationFrame(vong);
  };

  // Lối cho phép thử tự động và cho gỡ lỗi: dịch chuyển tới một toạ độ cảnh.
  (window as any).__den = (x: number, z: number) => vl.dichChuyen(x, caoTai(d, x, z), z);
  (window as any).__vl = { chan: () => vl.chan(), dat: () => { const q = vl.viTri(); return caoTai(d, q.x, q.z); }, dungDat: () => vl.dangDungDat(), nhatKy };

  hoi('#tai').hidden = true;
  requestAnimationFrame(vong);
  // Lần đầu vào (chưa từng lưu nhân vật): mở màn tạo nhân vật (mục 5.1).
  if (!daLuu) moTaoNv();
};

khoiDong().catch((e) => {
  baoTai(`Không khởi động được bản đồ 3D: ${e?.message ?? e}. Trình duyệt cần hỗ trợ WebGL 2.`);
});
