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
import { dungCanh, dungDiaHinh, dungMatNuoc, dungRanhGioi, napAnhVeTinh } from './the-gioi/canh';
import { dungDiaDanh } from './the-gioi/dia-danh';
import { dungNhanVatTam } from './the-gioi/nhan-vat';
import { taoBanDoNho } from './ban-do-nho';
import { ganDieuKhien } from './dieu-khien';

const hoi = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s) as T;
const baoTai = (chu: string) => { hoi('#tai-chu').textContent = chu; };
const layJson = <T,>(duong: string, macDinh: T): Promise<T> =>
  fetch(duong).then((r) => (r.ok ? (r.json() as Promise<T>) : macDinh)).catch(() => macDinh);

const khoiDong = async (): Promise<void> => {
  baoTai('Đang tải địa hình xã Núi Cấm...');
  const [mt, bin, ranh, dlNuoc, dlPoi, anh] = await Promise.all([
    fetch('/data/dia-hinh.json').then((r) => r.json() as Promise<MoTaDiaHinh>),
    fetch('/data/dia-hinh.bin').then((r) => r.arrayBuffer()),
    fetch('/data/ranh-gioi.json').then((r) => r.json() as Promise<RanhGioi>),
    // Hai lớp dưới là TUỲ CHỌN: thiếu thì cảnh vẫn chạy, chỉ không có hồ / địa danh.
    layJson<{ ho: Ho[] }>('/data/nuoc.json', { ho: [] }),
    layJson<{ diem: Poi[] }>('/data/poi.json', { diem: [] }),
    napAnhVeTinh('/data/ve-tinh.webp'),
  ]);
  const d = taoDiaHinh(mt, new Int16Array(bin));
  khoetLongHo(d, dlNuoc.ho);
  const nuoc = taoLopNuoc(dlNuoc.ho);
  const poi = dlPoi.diem;

  const khung = hoi<HTMLCanvasElement>('#canh');
  const ve = new THREE.WebGLRenderer({ canvas: khung, antialias: true, powerPreference: 'high-performance' });
  ve.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const { canh } = dungCanh();
  canh.add(dungDiaHinh(d, anh));
  canh.add(dungMatNuoc(dlNuoc.ho));
  canh.add(dungRanhGioi(ranh, d));
  const diaDanh = dungDiaDanh(poi);
  canh.add(diaDanh.nhom);
  const nv = dungNhanVatTam();
  canh.add(nv);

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

  let truoc = performance.now();
  let khung1s = 0;
  let moc1s = truoc;
  let trongLanCuoi = { x: bx, z: bz };
  let poiDangHien: Poi | null = null;

  const vong = (bayGio: number) => {
    const dt = Math.min(0.1, (bayGio - truoc) / 1000);
    truoc = bayGio;

    // Hướng đi theo CAMERA: tiến = hướng camera đang nhìn (chiếu xuống mặt đất). Hộp dịch chuyển mở thì đứng yên.
    const sin = Math.sin(dk.xoay);
    const cos = Math.cos(dk.xoay);
    const dung = hop.open;
    const huong = dung ? { x: 0, z: 0 } : { x: dk.ngang * cos - dk.doc * sin, z: -dk.ngang * sin - dk.doc * cos };
    vl.buoc(dt, huong, dk.chay, !dung && dk.nhay);
    let p = vl.viTri();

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
    const huongNv = Math.hypot(huong.x, huong.z) > 0.05 ? Math.atan2(-huong.x, -huong.z) : nv.rotation.y;
    nv.rotation.y = huongNv;
    // Bơi: thân ngả về trước.
    nv.rotation.x = vl.dangBoi() ? -1.1 : 0;
    nv.rotation.order = 'YXZ';

    // Camera góc nhìn thứ ba, không chui xuống đất / xuống nước.
    const kc = dk.khoangCach;
    const cx = p.x + Math.sin(dk.xoay) * Math.cos(dk.ngang90) * kc;
    const cz = p.z + Math.cos(dk.xoay) * Math.cos(dk.ngang90) * kc;
    const san = Math.max(caoTai(d, cx, cz), nuoc.mucTai(cx, cz) ?? -Infinity);
    const cy = Math.max(san + 0.6, p.y + 0.6 + Math.sin(dk.ngang90) * kc);
    may.position.set(cx, cy, cz);
    may.lookAt(p.x, p.y + 0.5, p.z);
    diaDanh.capNhat(may.position);

    // Tới gần một địa danh (30 m) thì hiện bảng thông tin.
    const gan = poiGanNhat(poi, p.x, p.z, 30);
    if (gan !== poiDangHien) {
      poiDangHien = gan;
      bang.hidden = !gan;
      if (gan) {
        bangTen.textContent = gan.ten;
        bangLoai.textContent = `${NHAN_LOAI[gan.loai]} · độ cao khoảng ${Math.round(gan.doCao ?? gan.cao)} m`;
      }
    }
    trangThai.hidden = !vl.dangBoi();

    ve.render(canh, may);
    banDo.ve(p.x, p.z, huongNv);

    khung1s += 1;
    if (bayGio - moc1s >= 1000) {
      const fps = Math.round((khung1s * 1000) / (bayGio - moc1s));
      khung1s = 0;
      moc1s = bayGio;
      const tt = ve.info.render;
      hud.textContent = `${fps} khung/giây · ${tt.triangles.toLocaleString('vi')} tam giác · cao ${vl.chan().toFixed(0)} m`;
      (window as any).__do = {
        fps, tamGiac: tt.triangles, luotVe: tt.calls, cao: vl.chan(), x: p.x, z: p.z, dungDat: vl.dangDungDat(), boi: vl.dangBoi(),
        coAnh: Boolean(anh), soHo: dlNuoc.ho.length, soPoi: poi.length, poiGan: gan?.ten ?? null,
      };
    }
    requestAnimationFrame(vong);
  };

  // Lối cho phép thử tự động và cho gỡ lỗi: dịch chuyển tới một toạ độ cảnh.
  (window as any).__den = (x: number, z: number) => vl.dichChuyen(x, caoTai(d, x, z), z);

  hoi('#tai').hidden = true;
  requestAnimationFrame(vong);
};

khoiDong().catch((e) => {
  baoTai(`Không khởi động được bản đồ 3D: ${e?.message ?? e}. Trình duyệt cần hỗ trợ WebGL 2.`);
});
