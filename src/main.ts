/**
 * VÒNG LẶP CHÍNH của trang tham quan (Giai đoạn 0): nạp dữ liệu -> dựng cảnh + vật lý -> điều khiển nhân vật mẫu trên địa
 * hình thật của xã, trong viền ranh giới. Đo FPS và hiện lên HUD để lấy số liệu khả thi (README mục "Kết quả đo").
 */
import * as THREE from 'three';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from './loi/dia-hinh';
import { tamXa, trongXa, type RanhGioi } from './loi/ranh-gioi';
import { taoVatLy } from './loi/vat-ly';
import { dungCanh, dungDiaHinh, dungRanhGioi } from './the-gioi/canh';
import { dungNhanVatTam } from './the-gioi/nhan-vat';
import { ganDieuKhien } from './dieu-khien';

const hoi = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s) as T;
const baoTai = (chu: string) => { hoi('#tai-chu').textContent = chu; };

const khoiDong = async (): Promise<void> => {
  baoTai('Đang tải địa hình xã Núi Cấm...');
  const [mt, bin, ranh] = await Promise.all([
    fetch('/data/dia-hinh.json').then((r) => r.json() as Promise<MoTaDiaHinh>),
    fetch('/data/dia-hinh.bin').then((r) => r.arrayBuffer()),
    fetch('/data/ranh-gioi.json').then((r) => r.json() as Promise<RanhGioi>),
  ]);
  const d = taoDiaHinh(mt, new Int16Array(bin));

  const khung = hoi<HTMLCanvasElement>('#canh');
  const ve = new THREE.WebGLRenderer({ canvas: khung, antialias: true, powerPreference: 'high-performance' });
  ve.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const { canh } = dungCanh();
  canh.add(dungDiaHinh(d));
  canh.add(dungRanhGioi(ranh, d));
  const nv = dungNhanVatTam();
  canh.add(nv);

  const [bx, bz] = tamXa(ranh);
  baoTai('Đang khởi động vật lý...');
  const vl = await taoVatLy(d, { x: bx, z: bz, cao: caoTai(d, bx, bz) });

  const may = new THREE.PerspectiveCamera(60, 1, 0.3, 30000);
  const dk = ganDieuKhien(hoi('#vung'));
  const doiCo = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ve.setSize(w, h, false);
    may.aspect = w / h;
    may.updateProjectionMatrix();
  };
  window.addEventListener('resize', doiCo);
  doiCo();

  const hud = hoi('#hud');
  const canhBao = hoi('#canh-bao');
  let truoc = performance.now();
  let khung1s = 0;
  let moc1s = truoc;
  let fps = 0;
  let trongLanCuoi = { x: bx, z: bz };

  const vong = (bayGio: number) => {
    const dt = Math.min(0.1, (bayGio - truoc) / 1000);
    truoc = bayGio;

    // Hướng đi theo CAMERA: tiến = hướng camera đang nhìn (chiếu xuống mặt đất).
    const sin = Math.sin(dk.xoay);
    const cos = Math.cos(dk.xoay);
    const huong = { x: dk.ngang * cos - dk.doc * sin, z: -dk.ngang * sin - dk.doc * cos };
    vl.buoc(dt, huong, dk.chay, dk.nhay);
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
    if (Math.hypot(huong.x, huong.z) > 0.05) nv.rotation.y = Math.atan2(-huong.x, -huong.z);

    // Camera góc nhìn thứ ba, không chui xuống đất.
    const kc = dk.khoangCach;
    const cx = p.x + Math.sin(dk.xoay) * Math.cos(dk.ngang90) * kc;
    const cz = p.z + Math.cos(dk.xoay) * Math.cos(dk.ngang90) * kc;
    const cy = Math.max(caoTai(d, cx, cz) + 0.6, p.y + 0.6 + Math.sin(dk.ngang90) * kc);
    may.position.set(cx, cy, cz);
    may.lookAt(p.x, p.y + 0.5, p.z);

    ve.render(canh, may);

    khung1s += 1;
    if (bayGio - moc1s >= 1000) {
      fps = Math.round((khung1s * 1000) / (bayGio - moc1s));
      khung1s = 0;
      moc1s = bayGio;
      const tt = ve.info.render;
      hud.textContent = `${fps} khung/giây · ${tt.triangles.toLocaleString('vi')} tam giác · cao ${vl.chan().toFixed(0)} m · x ${p.x.toFixed(0)} z ${p.z.toFixed(0)}`;
      (window as any).__do = { fps, tamGiac: tt.triangles, cao: vl.chan(), x: p.x, z: p.z, dungDat: vl.dangDungDat() };
    }
    requestAnimationFrame(vong);
  };

  hoi('#tai').hidden = true;
  requestAnimationFrame(vong);
};

khoiDong().catch((e) => {
  baoTai(`Không khởi động được bản đồ 3D: ${e?.message ?? e}. Trình duyệt cần hỗ trợ WebGL 2.`);
});
