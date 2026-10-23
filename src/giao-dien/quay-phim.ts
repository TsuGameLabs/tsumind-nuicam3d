/**
 * CHẾ ĐỘ QUAY PHIM (đợt 4, Phase F2). Nạp TRỄ (phím R / nút trong chế độ ảnh). Thế giới VẪN CHẠY (khác chế độ ảnh).
 *  - Đường camera: theo góc nhìn trò chơi · quỹ đạo 360 độ · đẩy vào · cần cẩu · dolly qua các ĐIỂM KHOÁ (Catmull-Rom).
 *  - Ghi bằng MediaRecorder trên canvas trò chơi (giao diện là DOM nên không lọt vào phim) + âm thanh môi trường của trò chơi.
 *    Ưu tiên MP4 / H.264 (phát được trên iPhone; Chrome 126+, Safari ghi MP4 sẵn), không được thì WebM. KHÔNG thêm thư viện
 *    (`mp4-muxer` của kế hoạch không cần khi trình duyệt đã ghi MP4 - giữ 0 phụ thuộc mới).
 *  - Trần 30 s (Cao / Vừa) / 15 s (Thấp), tự dừng. Ghi theo khúc 1 s xuống OPFS khi trình duyệt có (không giữ cả tệp trong RAM).
 *  - Lưu: tải về · Web Share (iOS "Lưu vào Ảnh") · thư mục thật (File System Access). Không gửi gì lên máy chủ.
 */
import * as THREE from 'three';

export type DuongCam = 'tro-choi' | 'quy-dao' | 'day-vao' | 'can-cau' | 'dolly';
export const NHAN_DUONG_CAM: Record<DuongCam, string> = {
  'tro-choi': 'Theo góc nhìn trò chơi', 'quy-dao': 'Quỹ đạo 360 độ', 'day-vao': 'Đẩy vào', 'can-cau': 'Cần cẩu', dolly: 'Dolly qua điểm khóa',
};
export interface DiemKhoa { vt: [number, number, number]; nhin: [number, number, number] }

/**
 * Vị trí + điểm nhìn của camera phim tại tiến độ `u` (0..1) - THUẦN. `tam` = nhân vật, `huong` = góc ngang camera lúc bắt đầu
 * (để đẩy vào / cần cẩu bắt đầu từ chỗ người chơi đang nhìn). `null` = để camera trò chơi tự lo.
 */
export const camTai = (dc: DuongCam, u: number, tam: THREE.Vector3, huong: number, diem: readonly DiemKhoa[]): { vt: THREE.Vector3; nhin: THREE.Vector3 } | null => {
  const k = Math.max(0, Math.min(1, u));
  const muot = k * k * (3 - 2 * k);
  const nhin = tam.clone().add(new THREE.Vector3(0, 1.2, 0));
  const quanh = (goc: number, r: number, h: number) => tam.clone().add(new THREE.Vector3(Math.sin(goc) * r, h, Math.cos(goc) * r));
  if (dc === 'quy-dao') return { vt: quanh(huong + k * Math.PI * 2, 9, 3), nhin };
  if (dc === 'day-vao') return { vt: quanh(huong, 26 - 22 * muot, 4 - 2.4 * muot), nhin };
  if (dc === 'can-cau') return { vt: quanh(huong + muot * Math.PI / 2, 6 + 16 * muot, 1 + 26 * muot), nhin };
  if (dc === 'dolly' && diem.length >= 2) {
    const c1 = new THREE.CatmullRomCurve3(diem.map((d) => new THREE.Vector3(...d.vt)));
    const c2 = new THREE.CatmullRomCurve3(diem.map((d) => new THREE.Vector3(...d.nhin)));
    return { vt: c1.getPoint(muot), nhin: c2.getPoint(muot) };
  }
  return null;
};

/** Định dạng ghi tốt nhất trình duyệt hỗ trợ: MP4 (H.264) trước, WebM sau. */
export const chonDinhDang = (hoTro: (m: string) => boolean): { mime: string; duoi: 'mp4' | 'webm' } | null => {
  for (const mime of ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']) {
    if (hoTro(mime)) return { mime, duoi: mime.startsWith('video/mp4') ? 'mp4' : 'webm' };
  }
  return null;
};

export interface PhuThuocPhim {
  ve: THREE.WebGLRenderer; may: THREE.PerspectiveCamera; vung: HTMLElement; tam: () => THREE.Vector3; huong: () => number;
  luongAm: () => MediaStream | null; tranGiay: number; t: (s: string) => string; bao: (s: string) => void; thoat: () => void;
  /** Kế hoạch B1: thủy vân đang hiện -> phim ghi từ canvas 2D ghép (khung trò chơi + thủy vân vẽ sẵn), không từ canvas WebGL. */
  thuyVan?: () => { veLen: (g: CanvasRenderingContext2D, w: number, h: number) => void } | null;
}

export const moQuayPhim = (d: PhuThuocPhim) => {
  const { t } = d;
  let dc: DuongCam = 'quy-dao';
  let dai = Math.min(10, d.tranGiay);
  const diem: DiemKhoa[] = [];
  let ghi: MediaRecorder | null = null;
  let batDau = 0; let huong0 = 0; let tam0 = new THREE.Vector3();
  let ketQua: { blob: Blob; ten: string } | null = null;
  let hen: number | null = null;
  let ghep: { c: HTMLCanvasElement; g: CanvasRenderingContext2D; lop: HTMLCanvasElement } | null = null;

  const bang = document.createElement('div');
  bang.id = 'bang-phim'; bang.dataset.anh = '1';
  const tao = <K extends keyof HTMLElementTagNameMap>(the: K, chu = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(the); if (chu) e.textContent = chu; return e; };
  const nut = (chu: string, f: () => void) => { const b = tao('button', t(chu)); b.type = 'button'; b.addEventListener('click', f); return b; };
  const chonDc = tao('select');
  for (const [k, v] of Object.entries(NHAN_DUONG_CAM)) chonDc.add(new Option(t(v), k, false, k === dc));
  chonDc.addEventListener('change', () => { dc = chonDc.value as DuongCam; veDiem(); });
  const nhanDai = tao('span'); const oDai = tao('input');
  Object.assign(oDai, { type: 'range', min: '3', max: String(d.tranGiay), step: '1', value: String(dai) });
  const veDai = () => { nhanDai.textContent = `${t('Thời lượng')}: ${dai} s (${t('tối đa')} ${d.tranGiay} s)`; };
  oDai.addEventListener('input', () => { dai = Number(oDai.value); veDai(); });
  const dongDiem = tao('p'); dongDiem.className = 'tam';
  const veDiem = () => { dongDiem.textContent = dc === 'dolly' ? `${diem.length} ${t('điểm khóa')} - ${t('di chuyển camera rồi bấm "Thêm điểm khóa" (cần ít nhất 2)')}` : ''; nutDiem.hidden = dc !== 'dolly'; };
  const nutDiem = nut('Thêm điểm khóa', () => {
    const f = new THREE.Vector3(); d.may.getWorldDirection(f);
    diem.push({ vt: d.may.position.toArray() as [number, number, number], nhin: d.may.position.clone().addScaledVector(f, 10).toArray() as [number, number, number] });
    veDiem();
  });
  const trangThai = tao('p'); trangThai.className = 'tam'; trangThai.setAttribute('role', 'status');
  const nutGhi = nut('Bắt đầu quay', () => (ghi ? dung() : bat()));
  const hangLuu = tao('div'); hangLuu.className = 'hang-nut'; hangLuu.hidden = true;
  const xem = tao('video'); xem.controls = true; xem.playsInline = true; xem.hidden = true; xem.muted = true;
  const luuTai = nut('Tải về', () => { if (!ketQua) return; const u = URL.createObjectURL(ketQua.blob); const a = tao('a'); a.href = u; a.download = ketQua.ten; a.click(); setTimeout(() => URL.revokeObjectURL(u), 3000); });
  const chiaSe = nut('Chia sẻ / Lưu vào Ảnh', async () => {
    if (!ketQua) return;
    const tep = new File([ketQua.blob], ketQua.ten, { type: ketQua.blob.type });
    try { await navigator.share({ files: [tep], title: 'Núi Cấm 3D' }); } catch { /* hủy */ }
  });
  chiaSe.hidden = !(navigator.canShare?.({ files: [new File([new Blob()], 'a.mp4', { type: 'video/mp4' })] }));
  const thuMuc = nut('Lưu vào thư mục...', async () => {
    if (!ketQua) return;
    try {
      const h = await (window as any).showSaveFilePicker({ suggestedName: ketQua.ten });
      const w = await h.createWritable(); await w.write(ketQua.blob); await w.close(); d.bao(t('Đã lưu phim.'));
    } catch { /* hủy */ }
  });
  thuMuc.hidden = !('showSaveFilePicker' in window);
  hangLuu.append(luuTai, chiaSe, thuMuc);
  const lbl = (chu: string, e: HTMLElement) => { const l = tao('label', t(chu)); l.append(e); return l; };
  const lDai = tao('label'); lDai.append(nhanDai, oDai);
  bang.append(tao('h2', t('Quay phim')), lbl('Đường camera', chonDc), lDai, nutDiem, dongDiem, trangThai,
    Object.assign(tao('div'), { className: 'hang-nut' }), xem, hangLuu);
  (bang.querySelector('.hang-nut') as HTMLElement).append(nutGhi, nut('Thoát', () => dong()));
  d.vung.append(bang);
  veDai(); veDiem();

  // ---- Ghi theo khúc: OPFS nếu có (không giữ cả tệp trong RAM), không thì bộ nhớ.
  let khucRam: Blob[] = [];
  let viet: FileSystemWritableFileStream | null = null;
  let tepOpfs: FileSystemFileHandle | null = null;
  const bat = async () => {
    const dd = chonDinhDang((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m));
    const canvas = d.ve.domElement as HTMLCanvasElement & { captureStream?: (fps: number) => MediaStream };
    if (!dd || !canvas.captureStream) { d.bao(t('Trình duyệt này chưa ghi được phim.')); return; }
    if (dc === 'dolly' && diem.length < 2) { d.bao(t('Cần ít nhất 2 điểm khóa.')); return; }
    // Thủy vân: vẽ SẴN một lần lên lớp riêng; mỗi khung chỉ hai lượt drawImage (`sauVe`, không cấp phát).
    const tv = d.thuyVan?.() ?? null;
    ghep = null;
    if (tv) {
      const w = canvas.width; const h = canvas.height;
      const lop = document.createElement('canvas'); lop.width = w; lop.height = h;
      const gl = lop.getContext('2d'); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      if (gl && g) { tv.veLen(gl, w, h); ghep = { c, g, lop }; }
    }
    const luong = (ghep ? ghep.c as HTMLCanvasElement & { captureStream: (fps: number) => MediaStream } : canvas).captureStream(30);
    for (const tr of d.luongAm()?.getAudioTracks() ?? []) luong.addTrack(tr);
    khucRam = []; viet = null; tepOpfs = null;
    try {
      const goc = await navigator.storage?.getDirectory?.();
      if (goc) { tepOpfs = await goc.getFileHandle(`quay-phim-tam.${dd.duoi}`, { create: true }); viet = await tepOpfs.createWritable(); }
    } catch { viet = null; }
    ghi = new MediaRecorder(luong, { mimeType: dd.mime, videoBitsPerSecond: 6_000_000 });
    ghi.ondataavailable = (e) => { if (!e.data.size) return; if (viet) void viet.write(e.data); else khucRam.push(e.data); };
    ghi.onstop = async () => {
      for (const tr of luong.getVideoTracks()) tr.stop();
      let blob: Blob;
      if (viet && tepOpfs) { await viet.close(); blob = await tepOpfs.getFile(); } else blob = new Blob(khucRam, { type: dd.mime });
      const ten = `nui-cam-3d-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${dd.duoi}`;
      // Phim rỗng (bộ mã hóa của trình duyệt không chạy - đo được ở Chromium không đầu): báo rõ, KHÔNG đưa tệp 0 byte cho người dùng.
      if (!blob.size) { trangThai.textContent = t('Trình duyệt này chưa ghi được phim.'); nutGhi.textContent = t('Quay lại'); ketQua = null; return; }
      ketQua = { blob: new Blob([blob], { type: dd.mime.split(';')[0] }), ten };
      xem.src = URL.createObjectURL(ketQua.blob); xem.hidden = false; hangLuu.hidden = false;
      trangThai.textContent = `${t('Đã quay')} ${(ketQua.blob.size / 1048576).toFixed(1)} MB (${dd.duoi.toUpperCase()})`;
      nutGhi.textContent = t('Quay lại');
    };
    ghi.start(1000);
    batDau = performance.now(); huong0 = d.huong(); tam0 = d.tam();
    nutGhi.textContent = t('Dừng quay'); hangLuu.hidden = true; xem.hidden = true;
    hen = window.setTimeout(() => dung(), dai * 1000);
  };
  const dung = () => { if (hen) clearTimeout(hen); hen = null; if (ghi && ghi.state !== 'inactive') ghi.stop(); ghi = null; };

  /** Gọi mỗi khung TRƯỚC khi vẽ: đặt camera theo đường đã chọn (khi đang ghi). */
  const ap = () => {
    if (!ghi) return;
    const u = (performance.now() - batDau) / (dai * 1000);
    trangThai.textContent = `${t('Đang quay')} ${((performance.now() - batDau) / 1000).toFixed(1)} / ${dai} s`;
    const c = camTai(dc, u, dc === 'dolly' ? tam0 : d.tam(), huong0, diem);
    if (!c) return;
    d.may.position.copy(c.vt);
    d.may.lookAt(c.nhin);
  };
  /** Gọi mỗi khung NGAY SAU lượt vẽ (cùng tác vụ - bộ đệm WebGL chưa bị xóa): chép khung + thủy vân sang canvas ghi phim. */
  const sauVe = () => {
    if (!ghi || !ghep) return;
    const cv = d.ve.domElement;
    if (ghep.c.width !== cv.width || ghep.c.height !== cv.height) return;
    ghep.g.drawImage(cv, 0, 0); ghep.g.drawImage(ghep.lop, 0, 0);
  };
  const dong = () => { dung(); bang.remove(); if (xem.src) URL.revokeObjectURL(xem.src); d.thoat(); };
  return { ap, sauVe, dong, dangGhi: () => Boolean(ghi), ketQua: () => ketQua, trangThai: () => trangThai.textContent };
};
