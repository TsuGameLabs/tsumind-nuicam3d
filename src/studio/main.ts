/**
 * STUDIO THẾ GIỚI (đợt 4, Phase D2): khung nhìn quỹ đạo trên CHÍNH địa hình / đường / nhà của trò chơi (`src/the-gioi`), đặt mô hình
 * từ thư viện (manifest), chọn + gizmo (W di chuyển / E xoay / R co giãn), bám mặt đất, ẩn nhà sinh, hoàn tác / làm lại, tự lưu nháp,
 * tải JSON, "Chơi thử" (trò chơi đọc bản nháp khi mở với `?nhap=1`). Chưa có quyền xuất bản - xem PHIẾU D2 / C3.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from '../loi/dia-hinh';
import { apDoCao, apPatch, maDuong, maNha, type KieuVung, type ThaoTac } from '../loi/the-gioi-patch';
import { dungCanh, dungDiaHinh, napAnhVeTinh } from '../the-gioi/canh';
import { dungDuong, dungNha, type Duong, type Nha } from '../the-gioi/duong-nha';
import { khoiTao, lay } from '../tai-nguyen/quan-ly';
import { chuanBiDuong, taoChiMucDuong } from '../loi/mat-duong';
import { kiemDeXuat } from '../loi/vung-the-gioi';
import { nhapCsvCauHoi, xuatCsvCauHoi, type CauHoi } from '../loi/noi-dung';
import { LichSu, docNhap, doiMoHinh, duongGanNhat, hienLai, luuNhap, suaDuong, themDoCao, themMoHinh, themVung, xoaDoiTuong, xuatPatch } from './trinh-sua';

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
  // Địa hình + đường DỰNG LẠI khi nét bút địa hình đổi (đợt 4 Phase D3): lưới gốc giữ riêng, mỗi lần áp lại toàn bộ nét.
  const caoGoc = d.cao.slice();
  let diaHinh = dungDiaHinh(d, anh);
  let luoiDuong = dungDuong(dlDuong.duong, d);
  canh.add(diaHinh, luoiDuong);
  let khoaDat = '';
  const veDat = (ops: ThaoTac[]) => {
    const dc = ops.filter((t): t is Extract<ThaoTac, { loai: 'do-cao' }> => t.loai === 'do-cao');
    const k = JSON.stringify(dc);
    if (k === khoaDat) return;
    khoaDat = k;
    d.cao.set(caoGoc);
    apDoCao(d, dc);
    for (const o of [diaHinh, luoiDuong]) { canh.remove(o); o.traverse((x) => (x as THREE.Mesh).geometry?.dispose()); }
    diaHinh = dungDiaHinh(d, anh);
    luoiDuong = dungDuong(dlDuong.duong, d);
    canh.add(diaHinh, luoiDuong);
  };
  const nhomVung = new THREE.Group();
  const nhomPhu = new THREE.Group(); // đường đang chọn + vùng đang vẽ
  canh.add(nhomVung, nhomPhu);
  const MAU_VUNG: Record<KieuVung, string> = { 'khu-cam': '#ef4444', 'ruong-lua': '#84cc16', 'hang-rao': '#a16207', 'khu-dan-cu': '#f97316', 'vuon-cay': '#22c55e', 'bai-do': '#94a3b8' };
  const duongVien = (v: Array<[number, number]>, mau: string, khep: boolean) => {
    const g = new THREE.BufferGeometry().setFromPoints(v.map(([x, z]) => new THREE.Vector3(x, cao(x, z) + 1.5, z)));
    const l = khep ? new THREE.LineLoop(g, new THREE.LineBasicMaterial({ color: mau, depthTest: false })) : new THREE.Line(g, new THREE.LineBasicMaterial({ color: mau, depthTest: false }));
    l.renderOrder = 10;
    return l;
  };
  const veVung = (ops: ThaoTac[]) => {
    for (const o of [...nhomVung.children]) { nhomVung.remove(o); (o as THREE.Line).geometry.dispose(); }
    for (const t of ops) if (t.loai === 'vung') nhomVung.add(duongVien(t.vong, MAU_VUNG[t.kieu], true));
  };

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
    const n: Record<string, number> = {};
    for (const t of ds) n[t.loai] = (n[t.loai] ?? 0) + 1;
    hoi('#thong-ke').textContent = `${n.them ?? 0} mô hình thêm, ${n.an ?? 0} đối tượng ẩn, ${n['sua-duong'] ?? 0} đường sửa, ${n['do-cao'] ?? 0} nét địa hình, ${n.vung ?? 0} vùng. Đã lưu nháp trên máy này.`;
  };
  const apDs = (moi: ThaoTac[]) => {
    ds = moi;
    luuNhap(kho, ds);
    veDat(ds);
    veVung(ds);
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
    if (trungThem && !moDangChon && cc === 'chon') { chonDoiTuong(trungThem.object.userData.idThem as string); return; }
    const trungDat = tia.intersectObjects([diaHinh, luoiDuong, ...(nhaLuoi ? [nhaLuoi] : [])], true)[0];
    if (!trungDat) return;
    const { x, z } = trungDat.point;
    if (cc === 'duong') { chonDuong(duongGanNhat(dlDuong.duong, x, z)); return; }
    if (cc === 'dia-hinh') { apLenh(themDoCao(ds, x, z, Number(hoi<HTMLInputElement>('#but-ban-kinh').value) || 60, Number(hoi<HTMLInputElement>('#but-doi').value) || 0)); return; }
    if (cc === 'vung') { dinhVung.push([x, z]); veDinhVung(); return; }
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

  // ---- Công cụ (đợt 4 Phase D3).
  let cc: 'chon' | 'duong' | 'dia-hinh' | 'vung' = 'chon';
  const dinhVung: Array<[number, number]> = [];
  let duongChon = -1;
  const veDinhVung = () => {
    for (const o of [...nhomPhu.children]) if (o.name === 'dinh-vung') { nhomPhu.remove(o); (o as THREE.Line).geometry.dispose(); }
    if (dinhVung.length >= 2) { const l = duongVien(dinhVung, '#facc15', false); l.name = 'dinh-vung'; nhomPhu.add(l); }
    hoi('#vung-dem').textContent = dinhVung.length ? `${dinhVung.length} đỉnh` : '';
  };
  const chonDuong = (i: number) => {
    duongChon = i;
    for (const o of [...nhomPhu.children]) if (o.name === 'duong-chon') { nhomPhu.remove(o); (o as THREE.Line).geometry.dispose(); }
    const goc = dlDuong.duong[i];
    hoi('#duong-chon').textContent = goc ? `${goc.ten ?? 'Đường chưa có tên'} (${goc.cap}, ${maDuong(goc)})` : 'Bấm gần một con đường để chọn.';
    if (!goc) return;
    const l = duongVien(goc.diem, '#38bdf8', false); l.name = 'duong-chon'; nhomPhu.add(l);
    const da = apPatch(xuatPatch(ds).patch, [], dlDuong.duong).duong.find((x) => maDuong(x) === maDuong(goc)) ?? goc;
    hoi<HTMLInputElement>('#duong-ten').value = da.ten ?? '';
    hoi<HTMLSelectElement>('#duong-mat').value = (da as { mat?: string }).mat ?? '';
    hoi<HTMLInputElement>('#duong-rong').value = String(da.rong);
    hoi<HTMLInputElement>('#duong-toc-do').value = String((da as { tocDo?: number }).tocDo ?? '');
    hoi<HTMLInputElement>('#duong-mot-chieu').checked = Boolean((da as { motChieu?: boolean }).motChieu);
  };
  hoi('#o-duong').addEventListener('submit', (e) => {
    e.preventDefault();
    const goc = dlDuong.duong[duongChon];
    if (!goc) return;
    const ten = hoi<HTMLInputElement>('#duong-ten').value.trim();
    const mat = hoi<HTMLSelectElement>('#duong-mat').value;
    const rong = Number(hoi<HTMLInputElement>('#duong-rong').value);
    const tocDo = Number(hoi<HTMLInputElement>('#duong-toc-do').value);
    apLenh(suaDuong(ds, maDuong(goc), {
      ten: ten || null, ...(mat ? { mat: mat as 'nhua' } : {}), ...(rong ? { rong } : {}), ...(tocDo ? { tocDo } : {}),
      motChieu: hoi<HTMLInputElement>('#duong-mot-chieu').checked,
    }));
  });
  const khepVung = () => {
    if (dinhVung.length < 3) return;
    apLenh(themVung(ds, hoi<HTMLSelectElement>('#vung-kieu').value as KieuVung, [...dinhVung]));
    dinhVung.length = 0; veDinhVung();
  };
  hoi('#vung-khep').addEventListener('click', khepVung);
  hoi('#vung-huy').addEventListener('click', () => { dinhVung.length = 0; veDinhVung(); });
  const datCongCu = (m: typeof cc) => {
    cc = m;
    for (const b of document.querySelectorAll<HTMLButtonElement>('#cong-cu button')) b.setAttribute('aria-pressed', String(b.dataset.cc === m));
    hoi('#o-duong').hidden = m !== 'duong'; hoi('#o-dia-hinh').hidden = m !== 'dia-hinh'; hoi('#o-vung').hidden = m !== 'vung';
    if (m !== 'chon') { moDangChon = null; for (const x of thuVien.querySelectorAll('button')) x.setAttribute('aria-pressed', 'false'); chonDoiTuong(null); }
    if (m !== 'duong') chonDuong(-1);
  };
  for (const b of document.querySelectorAll<HTMLButtonElement>('#cong-cu button')) b.addEventListener('click', () => datCongCu(b.dataset.cc as typeof cc));

  // ---- Đề xuất của agent (đợt 4 Phase D4): cùng bộ kiểm với tools/studio-cli.
  const chiMucDuong = taoChiMucDuong(chuanBiDuong(dlDuong.duong, new Set()));
  let deXuatNhan: ThaoTac[] = [];
  hoi('#dx-xem').addEventListener('click', () => {
    let tho: unknown;
    try { tho = JSON.parse(hoi<HTMLTextAreaElement>('#de-xuat').value); } catch { hoi('#dx-kq').textContent = 'JSON không hợp lệ.'; return; }
    const kq = kiemDeXuat(tho, {
      moHinh: Object.fromEntries(Object.entries(mf.tep).filter(([k]) => !k.startsWith('nhan-vat')).map(([k, v]) => [k, v.tamGiac])),
      trenDuong: (x, z, le) => chiMucDuong.tren(x, z, le), nha: dlNha.nha,
    }, ds);
    deXuatNhan = kq.nhan;
    hoi('#dx-kq').textContent = [`Nhận ${kq.nhan.length} thao tác (${kq.tamGiac.toLocaleString('vi-VN')} tam giác).`, ...kq.loi.map((l) => `Lỗi: ${l}`)].join('\n');
    hoi<HTMLButtonElement>('#dx-ap').disabled = !kq.nhan.length;
    hoi<HTMLButtonElement>('#dx-bac').disabled = false;
    veVung([...ds, ...kq.nhan]); // xem trước viền vùng
  });
  hoi('#dx-ap').addEventListener('click', () => { apLenh([...ds, ...deXuatNhan]); deXuatNhan = []; hoi<HTMLButtonElement>('#dx-ap').disabled = true; hoi<HTMLButtonElement>('#dx-bac').disabled = true; hoi('#dx-kq').textContent = 'Đã áp dụng vào bản nháp.'; });
  hoi('#dx-bac').addEventListener('click', () => { deXuatNhan = []; veVung(ds); hoi<HTMLButtonElement>('#dx-ap').disabled = true; hoi<HTMLButtonElement>('#dx-bac').disabled = true; hoi('#dx-kq').textContent = 'Đã bác đề xuất.'; });

  // ---- Ngân hàng câu hỏi (đợt 4 Phase D5): nháp trên máy; quy trình duyệt cần danh tính (C3).
  const KHOA_CH = 'ban-do-3d.studio-cau-hoi';
  let cauHoi: CauHoi[] = (() => { try { return nhapCsvCauHoi(kho?.getItem(KHOA_CH) ?? '').cauHoi; } catch { return []; } })();
  const veCh = (them = '') => { hoi('#csv-kq').textContent = `${cauHoi.length} câu hỏi trong bản nháp.${them}`; };
  veCh();
  hoi('#csv-nhap').addEventListener('click', () => {
    const r = nhapCsvCauHoi(hoi<HTMLTextAreaElement>('#csv-cau-hoi').value);
    const moi = new Map(cauHoi.map((c) => [c.id, c]));
    for (const c of r.cauHoi) moi.set(c.id, c);
    cauHoi = [...moi.values()];
    try { kho?.setItem(KHOA_CH, xuatCsvCauHoi(cauHoi)); } catch { /* đầy / riêng tư */ }
    veCh(['', `Nhận ${r.cauHoi.length} dòng.`, ...r.loi.map((l) => `Dòng ${l.dong}: ${l.loi}`)].join('\n'));
  });
  hoi('#csv-tai').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`\uFEFF${xuatCsvCauHoi(cauHoi)}`], { type: 'text/csv;charset=utf-8' }));
    a.download = 'cau-hoi.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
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
    else if (k === 'enter' && cc === 'vung') khepVung();
    else if (k === 'escape') { moDangChon = null; for (const x of thuVien.querySelectorAll('button')) x.setAttribute('aria-pressed', 'false'); chonDoiTuong(null); }
  });
  hoi('#xuat').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(xuatPatch(ds).patch, null, 1)], { type: 'application/json' }));
    a.download = 'the-gioi-nhap.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  // Đợt 4 Phase C3: xuất bản gói lên D1 qua `/api/studio/the-gioi` - chỉ hiện khi máy chủ xác nhận vai trò (Worker kiểm lại lần nữa).
  void fetch('/api/studio/toi', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null)).then((b: { data?: { vaiTro?: string[] } } | null) => {
    const vt = b?.data?.vaiTro ?? [];
    if (vt.includes('quan-tri') || vt.includes('xuat-ban')) hoi('#o-xuat-ban').hidden = false;
    else hoi('#xb-kq').textContent = b ? 'Bạn chưa có vai trò Xuất bản - chỉ soạn nháp được.' : 'Chưa nối máy chủ studio (máy dev) - chỉ soạn nháp được.';
  }).catch(() => { hoi('#xb-kq').textContent = 'Chưa nối máy chủ studio - chỉ soạn nháp được.'; });
  hoi('#xuat-ban').addEventListener('click', async () => {
    const kq = hoi('#xb-kq');
    const nutXb = hoi<HTMLButtonElement>('#xuat-ban');
    if (!window.confirm('Xuất bản bản nháp này cho mọi người chơi? (Quay lại bản cũ được ở trang quản trị, mục Thế giới.)')) return;
    nutXb.disabled = true;
    try {
      const r = await fetch('/api/studio/the-gioi', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-studio': '1' }, body: JSON.stringify({ patch: xuatPatch(ds).patch, ghiChu: hoi<HTMLInputElement>('#xb-ghi-chu').value }) });
      const b = await r.json().catch(() => null) as { data?: { bam: string }; message?: string } | null;
      kq.textContent = r.ok && b?.data ? `Đã xuất bản (mã ${b.data.bam.slice(0, 8)}). Trò chơi nhận trong tối đa 5 phút.` : b?.message ?? `Lỗi ${r.status}.`;
    } catch { kq.textContent = 'Không gửi được - kiểm tra mạng.'; } finally { nutXb.disabled = false; }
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
  (window as unknown as Record<string, unknown>).__studio = { ds: () => ds, chon: () => chon, may, quyDao, canh, caoTai: (x: number, z: number) => cao(x, z), duongChon: () => duongChon };
};

void khoiDong();
