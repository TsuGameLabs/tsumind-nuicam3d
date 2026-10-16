/**
 * STUDIO THẾ GIỚI (đợt 4, Phase D2): khung nhìn quỹ đạo trên CHÍNH địa hình / đường / nhà của trò chơi (`src/the-gioi`), đặt mô hình
 * từ thư viện (manifest), chọn + gizmo (W di chuyển / E xoay / R co giãn), bám mặt đất, ẩn nhà sinh, hoàn tác / làm lại, tự lưu nháp,
 * tải JSON, "Chơi thử" (trò chơi đọc bản nháp khi mở với `?nhap=1`). Chưa có quyền xuất bản - xem PHIẾU D2 / C3.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from '../loi/dia-hinh';
import { apPatch, maNha, type ThaoTac } from '../loi/the-gioi-patch';
import { dungCanh, dungDiaHinh, napAnhVeTinh } from '../the-gioi/canh';
import { dungDuong, dungNha, type Duong, type Nha } from '../the-gioi/duong-nha';
import { khoiTao, lay } from '../tai-nguyen/quan-ly';
import { LichSu, docNhap, doiMoHinh, hienLai, luuNhap, themMoHinh, xoaDoiTuong, xuatPatch } from './trinh-sua';

const hoi = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const kho = ((): Storage | null => { try { return window.localStorage; } catch { return null; } })();

const trongDaGiac = (x: number, z: number, v: Array<[number, number]>): boolean => {
  let trong = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [xi, zi] = v[i]; const [xj, zj] = v[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) trong = !trong;
  }
  return trong;
};

const khoiDong = async (): Promise<void> => {
  const [mt, bin, dlDuong, dlNha, anh, mf] = await Promise.all([
    fetch('/data/dia-hinh.json').then((r) => r.json() as Promise<MoTaDiaHinh>),
    fetch('/data/dia-hinh.bin').then((r) => r.arrayBuffer()),
    fetch('/data/duong.json').then((r) => r.json() as Promise<{ duong: Duong[] }>),
    fetch('/data/nha.json').then((r) => r.json() as Promise<{ nha: Nha[] }>),
    napAnhVeTinh('/data/ve-tinh.webp'),
    fetch('/models/manifest.json').then((r) => r.json() as Promise<{ tep: Record<string, { tamGiac: number }> }>),
  ]);
  const d = taoDiaHinh(mt, new Int16Array(bin));
  const cao = (x: number, z: number) => caoTai(d, x, z);

  const khung = hoi('#khung');
  const ve = new THREE.WebGLRenderer({ antialias: true });
  ve.setPixelRatio(Math.min(2, devicePixelRatio));
  khung.append(ve.domElement);
  await khoiTao(ve);
  const { canh } = dungCanh();
  canh.fog = null;
  const may = new THREE.PerspectiveCamera(50, 1, 1, 30000);
  may.position.set(-1700, 600, -1200);
  const quyDao = new OrbitControls(may, ve.domElement);
  quyDao.target.set(-1900, cao(-1900, -1580), -1580);
  quyDao.maxPolarAngle = Math.PI * 0.49;
  quyDao.update();
  const diaHinh = dungDiaHinh(d, anh);
  canh.add(diaHinh);
  canh.add(dungDuong(dlDuong.duong, d));

  // ---- Trạng thái: danh sách thao tác + lịch sử.
  let ds: ThaoTac[] = docNhap(kho);
  const lichSu = new LichSu<ThaoTac[]>(ds);
  let daDung = 0;
  let nhaLuoi: THREE.Mesh | null = null;
  const nhomThem = new THREE.Group();
  canh.add(nhomThem);
  const vatThe = new Map<string, THREE.Object3D>();
  let chon: string | null = null;
  let moDangChon: string | null = null;

  const gizmo = new TransformControls(may, ve.domElement);
  canh.add(gizmo.getHelper());
  gizmo.addEventListener('dragging-changed', (e) => {
    quyDao.enabled = !(e as unknown as { value: boolean }).value;
    if (!(e as unknown as { value: boolean }).value && chon && vatThe.has(chon)) {
      const o = vatThe.get(chon)!;
      // Bám mặt đất: thả gizmo xong thì y về mặt đất tại chỗ mới (gói không lưu y - trò chơi tự bám mặt đi).
      o.position.y = cao(o.position.x, o.position.z);
      apLenh(doiMoHinh(ds, chon, { x: o.position.x, z: o.position.z, xoay: o.rotation.y, co: o.scale.x }));
    }
  });
  gizmo.addEventListener('objectChange', () => {
    const o = gizmo.object;
    if (!o) return;
    if (gizmo.getMode() === 'scale') { const s = o.scale.x; o.scale.set(s, s, s); }
    if (gizmo.getMode() === 'rotate') { o.rotation.x = 0; o.rotation.z = 0; }
  });

  const veNha = () => {
    if (nhaLuoi) { canh.remove(nhaLuoi); nhaLuoi.geometry.dispose(); }
    const kq = apPatch(xuatPatch(ds).patch, dlNha.nha, dlDuong.duong);
    nhaLuoi = kq.nha.length ? dungNha(kq.nha, d) : null;
    if (nhaLuoi) canh.add(nhaLuoi);
  };
  const veThem = async () => {
    const con = new Set<string>();
    for (const t of ds) {
      if (t.loai !== 'them') continue;
      con.add(t.id);
      let o = vatThe.get(t.id);
      if (!o) {
        const g = await lay(t.mo);
        o = g ? g.scene.clone(true) : new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial({ color: '#f59e0b' }));
        o.userData.idThem = t.id;
        o.traverse((x) => { x.userData.idThem = t.id; });
        vatThe.set(t.id, o);
        nhomThem.add(o);
      }
      if (gizmo.object !== o || !gizmo.dragging) {
        o.position.set(t.x, t.y ?? cao(t.x, t.z), t.z);
        o.rotation.set(0, t.xoay, 0);
        o.scale.setScalar(t.co);
      }
    }
    for (const [id, o] of vatThe) if (!con.has(id)) { nhomThem.remove(o); vatThe.delete(id); if (chon === id) chonDoiTuong(null); }
  };
  const capNhatBang = () => {
    hoi<HTMLButtonElement>('#hoan-tac').disabled = !lichSu.coHoanTac;
    hoi<HTMLButtonElement>('#lam-lai').disabled = !lichSu.coLamLai;
    const n = { them: 0, an: 0 };
    for (const t of ds) if (t.loai === 'them') n.them += 1; else if (t.loai === 'an') n.an += 1;
    hoi('#thong-ke').textContent = `${n.them} mô hình thêm, ${n.an} đối tượng ẩn. Đã lưu nháp trên máy này.`;
  };
  const apDs = (moi: ThaoTac[]) => {
    ds = moi;
    luuNhap(kho, ds);
    veNha();
    void veThem();
    capNhatBang();
  };
  const apLenh = (moi: ThaoTac[]) => { lichSu.them(moi); apDs(moi); };

  const chonDoiTuong = (id: string | null) => {
    chon = id;
    const o = id ? vatThe.get(id) : undefined;
    if (o) gizmo.attach(o); else gizmo.detach();
    const t = ds.find((x) => x.id === id);
    hoi('#dang-chon').textContent = !id ? 'Chưa chọn. Bấm vào mô hình đã đặt hoặc vào một ngôi nhà.' : t?.loai === 'them' ? `Mô hình "${t.mo}" (${id})` : `Nhà sinh từ bản đồ (${id})`;
    hoi<HTMLButtonElement>('#hien-lai').disabled = !(id && ds.some((x) => x.loai === 'an' && x.id === id));
  };

  // ---- Thư viện.
  const thuVien = hoi('#thu-vien');
  for (const [ma, tt] of Object.entries(mf.tep)) {
    if (ma.startsWith('nhan-vat') || ma.startsWith('xe-') || ma === 'o-to') continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = ma;
    b.title = `${tt.tamGiac.toLocaleString('vi-VN')} tam giác`;
    b.dataset.mo = ma;
    b.addEventListener('click', () => {
      moDangChon = moDangChon === ma ? null : ma;
      for (const x of thuVien.querySelectorAll('button')) x.setAttribute('aria-pressed', String(x.dataset.mo === moDangChon));
    });
    thuVien.append(b);
  }

  // ---- Bấm trên khung nhìn: đặt mô hình / chọn mô hình / chọn nhà.
  const tia = new THREE.Raycaster();
  const chuot = new THREE.Vector2();
  let xuong: { x: number; y: number } | null = null;
  ve.domElement.addEventListener('pointerdown', (e) => { xuong = { x: e.clientX, y: e.clientY }; });
  ve.domElement.addEventListener('pointerup', (e) => {
    if (!xuong || Math.hypot(e.clientX - xuong.x, e.clientY - xuong.y) > 5 || gizmo.dragging) return; // kéo xoay camera, không phải bấm
    const r = ve.domElement.getBoundingClientRect();
    chuot.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    tia.setFromCamera(chuot, may);
    const trungThem = tia.intersectObjects(nhomThem.children, true)[0];
    if (trungThem && !moDangChon) { chonDoiTuong(trungThem.object.userData.idThem as string); return; }
    const trungDat = tia.intersectObjects([diaHinh, ...(nhaLuoi ? [nhaLuoi] : [])], true)[0];
    if (!trungDat) return;
    const { x, z } = trungDat.point;
    if (moDangChon) {
      const kq = themMoHinh(ds, moDangChon, x, z, daDung);
      daDung = Number(kq.id.slice(5));
      apLenh(kq.ds);
      void veThem().then(() => chonDoiTuong(kq.id));
      return;
    }
    const nha = dlNha.nha.find((n) => trongDaGiac(x, z, n.vong));
    chonDoiTuong(nha ? maNha(nha) : null);
  });

  const datCheDo = (m: 'translate' | 'rotate' | 'scale') => {
    gizmo.setMode(m);
    if (m === 'translate') gizmo.showY = false; else gizmo.showY = m === 'rotate';
    gizmo.showX = m !== 'rotate'; gizmo.showZ = m !== 'rotate';
    for (const [id, mm] of [['#di-chuyen', 'translate'], ['#xoay', 'rotate'], ['#co-gian', 'scale']] as const) hoi(id).setAttribute('aria-pressed', String(mm === m));
  };
  datCheDo('translate');
  hoi('#di-chuyen').addEventListener('click', () => datCheDo('translate'));
  hoi('#xoay').addEventListener('click', () => datCheDo('rotate'));
  hoi('#co-gian').addEventListener('click', () => datCheDo('scale'));
  const xoa = () => { if (!chon) return; const id = chon; chonDoiTuong(null); apLenh(xoaDoiTuong(ds, id)); };
  hoi('#xoa').addEventListener('click', xoa);
  hoi('#hien-lai').addEventListener('click', () => { if (chon) { apLenh(hienLai(ds, chon)); chonDoiTuong(chon); } });
  const hoanTac = () => { const x = lichSu.hoanTac(); if (x) apDs(x); };
  const lamLai = () => { const x = lichSu.lamLai(); if (x) apDs(x); };
  hoi('#hoan-tac').addEventListener('click', hoanTac);
  hoi('#lam-lai').addEventListener('click', lamLai);
  addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z' && !e.shiftKey) { e.preventDefault(); hoanTac(); }
    else if ((e.ctrlKey || e.metaKey) && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); lamLai(); }
    else if (k === 'w') datCheDo('translate'); else if (k === 'e') datCheDo('rotate'); else if (k === 'r') datCheDo('scale');
    else if (k === 'delete' || k === 'backspace') xoa();
    else if (k === 'escape') { moDangChon = null; for (const x of thuVien.querySelectorAll('button')) x.setAttribute('aria-pressed', 'false'); chonDoiTuong(null); }
  });
  hoi('#xuat').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(xuatPatch(ds).patch, null, 1)], { type: 'application/json' }));
    a.download = 'the-gioi-nhap.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  hoi('#choi-thu').addEventListener('click', () => {
    const t = quyDao.target;
    window.open(`/tham-quan.html?nhap=1&x=${Math.round(t.x)}&z=${Math.round(t.z)}`, '_blank', 'noopener');
  });

  const coGian = () => {
    const w = khung.clientWidth; const h = khung.clientHeight;
    ve.setSize(w, h, false);
    ve.domElement.style.width = `${w}px`; ve.domElement.style.height = `${h}px`;
    may.aspect = w / Math.max(1, h);
    may.updateProjectionMatrix();
  };
  addEventListener('resize', coGian);
  coGian();
  apDs(ds);
  chonDoiTuong(null);
  ve.setAnimationLoop(() => { quyDao.update(); ve.render(canh, may); });
  (window as unknown as Record<string, unknown>).__studio = { ds: () => ds, chon: () => chon, may, quyDao, canh };
};

void khoiDong();
