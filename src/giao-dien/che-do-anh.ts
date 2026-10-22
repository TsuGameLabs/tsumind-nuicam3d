/**
 * CHẾ ĐỘ CHỤP ẢNH (đợt 4, Phase F1). Nạp TRỄ khi người chơi bấm "Chế độ ảnh" / phím P (không vào gói khởi động).
 *  - Thế giới ĐÓNG BĂNG (vòng lặp chính chỉ gọi `khung` của chế độ này rồi vẽ); ẩn giao diện, tùy chọn ẩn người / xe tự động.
 *  - Camera: Quỹ đạo quanh nhân vật (kéo xoay, lăn thu phóng) hoặc Tự do (kéo + W A S D / Q E dời điểm nhìn).
 *  - Tiêu cự 20-120 mm (khổ phim 35 mm), phơi sáng, bộ lọc màu (xem trước bằng CSS filter, ảnh xuất vẽ lại với ctx.filter), lưới 1/3,
 *    tỉ lệ khung (gốc / 16:9 / 4:3 / 1:1 / 9:16), dải chữ "Núi Cấm - An Giang" (Q3).
 *  - Khẩu độ (DoF): BokehPass của three.js, NẠP TRỄ chỉ khi người chơi bật (thanh "Khẩu độ" > 0); lấy nét vào nhân vật. Áp cả khi
 *    xem trước lẫn khi dựng ảnh theo ô (mỗi ô vẽ qua bộ hậu kỳ với cùng camera đã dời tâm).
 *  - Ảnh 1x / 2x / 4x RENDER LẠI THEO Ô bằng `camera.setViewOffset` (không phóng ảnh); tự hạ hệ số khi vượt MAX_TEXTURE_SIZE / trần
 *    16,7 triệu điểm ảnh của canvas trên iOS. Xuất PNG / JPEG / WebP: tải về hoặc vào Album. Không gửi gì lên máy chủ.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { datDaiChuAnh } from '../loi/anh-chup';

export const BO_LOC: Record<string, { ten: string; css: string }> = {
  goc: { ten: 'Gốc', css: 'none' }, ruc: { ten: 'Rực rỡ', css: 'saturate(1.35) contrast(1.08)' }, am: { ten: 'Ấm', css: 'sepia(0.25) saturate(1.15)' },
  lanh: { ten: 'Lạnh', css: 'hue-rotate(-12deg) saturate(0.95) brightness(1.02)' }, trangDen: { ten: 'Trắng đen', css: 'grayscale(1) contrast(1.1)' },
  xua: { ten: 'Phim xưa', css: 'sepia(0.55) contrast(0.95) brightness(1.04)' },
};
export const TI_LE: Record<string, number | null> = { goc: null, '16:9': 16 / 9, '4:3': 4 / 3, '1:1': 1, '9:16': 9 / 16 };

/** Hệ số phóng an toàn: ảnh W x H nhân `k` không vượt cạnh tối đa của GPU và tổng điểm ảnh canvas (iOS ~16,7 triệu). THUẦN. */
export const heSoAnToan = (w: number, h: number, k: number, maxTex: number, maxDiem = 16_777_216): number => {
  let s = k;
  while (s > 1 && (w * s > maxTex || h * s > maxTex || w * h * s * s > maxDiem)) s -= 1;
  return Math.max(1, s);
};
/** Khung cắt theo tỉ lệ (giữa ảnh). THUẦN. */
export const khungCat = (w: number, h: number, tl: number | null): { x: number; y: number; w: number; h: number } => {
  if (!tl) return { x: 0, y: 0, w, h };
  return w / h > tl ? { x: Math.round((w - h * tl) / 2), y: 0, w: Math.round(h * tl), h } : { x: 0, y: Math.round((h - w / tl) / 2), w, h: Math.round(w / tl) };
};

export interface PhuThuoc {
  ve: THREE.WebGLRenderer; canh: THREE.Scene; may: THREE.PerspectiveCamera; vung: HTMLElement; tam: () => THREE.Vector3;
  anTuDong: (an: boolean) => void; t: (s: string) => string; vaoAlbum: (b: Blob, ten: string) => void; bao: (s: string) => void; thoat: () => void;
  /** Kế hoạch B1: in thủy vân (khi đang hiện) vào ảnh xuất. */
  inThuyVan?: (g: CanvasRenderingContext2D, w: number, h: number) => void;
}

export const moCheDoAnh = (d: PhuThuoc) => {
  const { ve, canh, may, vung, t } = d;
  const goc = { fov: may.fov, pos: may.position.clone(), quat: may.quaternion.clone(), near: may.near };
  vung.classList.add('an-gd', 'che-do-anh');
  const qd = new OrbitControls(may, ve.domElement);
  qd.target.copy(d.tam()).add(new THREE.Vector3(0, 1, 0));
  qd.enableDamping = true;
  qd.maxDistance = 400;
  qd.update();
  let kieu: 'quy-dao' | 'tu-do' = 'quy-dao';
  // Phơi sáng = `brightness()` của CSS filter: renderer của trò chơi không bật tone mapping nên `toneMappingExposure` vô tác dụng.
  let phoi = 1;
  const locCss = () => [BO_LOC[boLoc].css === 'none' ? '' : BO_LOC[boLoc].css, phoi !== 1 ? `brightness(${phoi})` : ''].filter(Boolean).join(' ') || 'none';
  // ---- Khẩu độ / DoF (nạp trễ). `khauDo` 0 = tắt.
  let khauDo = 0;
  let hauKy: { ve: () => void; coGian: (w: number, h: number) => void; datNet: (kc: number, kd: number) => void; huy: () => void } | null = null;
  const batHauKy = async () => {
    if (hauKy) return;
    const [{ EffectComposer }, { RenderPass }, { BokehPass }, { OutputPass }] = await Promise.all([
      import('three/examples/jsm/postprocessing/EffectComposer.js'), import('three/examples/jsm/postprocessing/RenderPass.js'),
      import('three/examples/jsm/postprocessing/BokehPass.js'), import('three/examples/jsm/postprocessing/OutputPass.js'),
    ]);
    const cp = new EffectComposer(ve);
    cp.addPass(new RenderPass(canh, may));
    const bk = new BokehPass(canh, may, { focus: 10, aperture: 0.0002, maxblur: 0.012 });
    cp.addPass(bk);
    cp.addPass(new OutputPass());
    const kt = new THREE.Vector2(); ve.getSize(kt); cp.setPixelRatio(ve.getPixelRatio()); cp.setSize(kt.x, kt.y);
    const u = bk.uniforms as unknown as Record<string, { value: number }>;
    hauKy = { ve: () => cp.render(), coGian: (w, h) => cp.setSize(w, h), datNet: (kc, kd) => { u.focus.value = kc; u.aperture.value = kd; }, huy: () => cp.dispose() };
  };
  const datNetTheoNhanVat = () => { if (hauKy) hauKy.datNet(may.position.distanceTo(d.tam()), khauDo * 0.00012); };
  let boLoc = 'goc'; let tiLe = 'goc'; let heSo = 1; let dinhDang = 'image/png'; let khungChu = true; let anTuDong = false;
  const phim = new Set<string>();
  const xuong = (e: KeyboardEvent) => { phim.add(e.key.toLowerCase()); if (e.key === 'Escape') dong(); };
  const len = (e: KeyboardEvent) => phim.delete(e.key.toLowerCase());
  addEventListener('keydown', xuong); addEventListener('keyup', len);

  // ---- Giao diện (dựng bằng JS - module nạp trễ nên HTML của trang không phình).
  const bang = document.createElement('div');
  bang.id = 'bang-anh'; bang.dataset.anh = '1';
  const luoi = document.createElement('div');
  luoi.id = 'luoi-anh'; luoi.dataset.anh = '1'; luoi.hidden = true;
  const mat = document.createElement('div');
  mat.id = 'mat-na-anh'; mat.dataset.anh = '1';
  const chon = (nhan: string, ds: Record<string, string>, dang: string, doi: (v: string) => void) => {
    const l = document.createElement('label'); l.textContent = t(nhan);
    const s = document.createElement('select');
    for (const [k, v] of Object.entries(ds)) s.add(new Option(t(v), k, false, k === dang));
    s.addEventListener('change', () => doi(s.value)); l.append(s); return l;
  };
  const truot = (nhan: string, min: number, max: number, buoc: number, gt: number, doi: (v: number) => void) => {
    const l = document.createElement('label'); const s = document.createElement('span'); s.textContent = `${t(nhan)}: ${gt}`;
    const r = document.createElement('input'); Object.assign(r, { type: 'range', min: String(min), max: String(max), step: String(buoc), value: String(gt) });
    r.addEventListener('input', () => { s.textContent = `${t(nhan)}: ${r.value}`; doi(Number(r.value)); }); l.append(s, r); return l;
  };
  const oDanh = (nhan: string, dang: boolean, doi: (v: boolean) => void) => {
    const l = document.createElement('label'); l.className = 'dong'; const c = document.createElement('input'); c.type = 'checkbox'; c.checked = dang;
    c.addEventListener('change', () => doi(c.checked)); l.append(c, ` ${t(nhan)}`); return l;
  };
  const nut = (nhan: string, f: () => void, chinh = false) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t(nhan); if (chinh) b.className = 'nut-chinh'; b.addEventListener('click', f); return b; };
  const apTiLe = () => {
    const tl = TI_LE[tiLe]; const w = vung.clientWidth; const h = vung.clientHeight; const k = khungCat(w, h, tl);
    mat.style.setProperty('--x', `${k.x}px`); mat.style.setProperty('--y', `${k.y}px`); mat.style.setProperty('--w', `${k.w}px`); mat.style.setProperty('--h', `${k.h}px`);
    mat.hidden = !tl; Object.assign(luoi.style, { left: `${k.x}px`, top: `${k.y}px`, width: `${k.w}px`, height: `${k.h}px` });
  };
  const tieuCu = () => Math.round(may.getFocalLength());
  bang.append(
    Object.assign(document.createElement('h2'), { textContent: t('Chế độ chụp ảnh') }),
    chon('Camera', { 'quy-dao': 'Quỹ đạo quanh nhân vật', 'tu-do': 'Tự do (W A S D, Q E)' }, kieu, (v) => { kieu = v as typeof kieu; }),
    truot('Tiêu cự (mm)', 20, 120, 1, Math.min(120, Math.max(20, tieuCu())), (v) => { may.setFocalLength(v); may.updateProjectionMatrix(); }),
    truot('Phơi sáng', 0.4, 2, 0.05, 1, (v) => { phoi = v; ve.domElement.style.filter = locCss(); }),
    truot('Khẩu độ (mờ hậu cảnh)', 0, 10, 1, 0, (v) => { khauDo = v; if (v > 0) void batHauKy().then(datNetTheoNhanVat); }),
    chon('Bộ lọc màu', Object.fromEntries(Object.entries(BO_LOC).map(([k, v]) => [k, v.ten])), boLoc, (v) => { boLoc = v; ve.domElement.style.filter = locCss(); }),
    chon('Tỉ lệ khung', { goc: 'Theo màn hình', '16:9': '16:9', '4:3': '4:3', '1:1': '1:1 (vuông)', '9:16': '9:16 (dọc)' }, tiLe, (v) => { tiLe = v; apTiLe(); }),
    oDanh('Lưới 1/3', false, (v) => { luoi.hidden = !v; }),
    oDanh('Ẩn người và xe tự động', false, (v) => { anTuDong = v; d.anTuDong(v); }),
    oDanh('Dải chữ "Núi Cấm - An Giang"', true, (v) => { khungChu = v; }),
    chon('Độ phân giải', { 1: 'Như màn hình', 2: 'Gấp 2 (dựng lại)', 4: 'Gấp 4 (dựng lại)' }, '1', (v) => { heSo = Number(v); }),
    chon('Định dạng', { 'image/png': 'PNG', 'image/jpeg': 'JPEG', 'image/webp': 'WebP' }, dinhDang, (v) => { dinhDang = v; }),
    Object.assign(document.createElement('div'), { className: 'hang-nut' }),
  );
  const hang = bang.lastElementChild as HTMLElement;
  // Dựng ảnh SAU cú bấm (không trong trình xử lý): ảnh gấp 2 / 4 là 4-16 lượt vẽ - máy yếu chặn luồng chính nhiều giây.
  let dangDung = false;
  const bam = (album: boolean) => () => {
    if (dangDung) return;
    dangDung = true; hang.dataset.dang = '1'; d.bao(t('Đang dựng ảnh...'));
    setTimeout(() => { void chup(album).finally(() => { dangDung = false; delete hang.dataset.dang; }); }, 50);
  };
  hang.append(nut('Chụp và tải về', bam(false), true), nut('Chụp vào Album', bam(true)), nut('Quay phim', () => { dong(); dispatchEvent(new Event('che-do-anh:quay-phim')); }), nut('Thoát', () => dong()));
  vung.append(mat, luoi, bang);
  apTiLe();
  addEventListener('resize', apTiLe);

  /** Dựng ảnh: render lại theo ô ở hệ số an toàn, cắt tỉ lệ, áp bộ lọc + dải chữ. */
  const dungAnh = (): HTMLCanvasElement => {
    const cw = ve.domElement.width; const ch = ve.domElement.height;
    const gl = ve.getContext();
    const k = heSoAnToan(cw, ch, heSo, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
    const lon = document.createElement('canvas'); lon.width = cw * k; lon.height = ch * k;
    const g = lon.getContext('2d')!;
    for (let iy = 0; iy < k; iy += 1) for (let ix = 0; ix < k; ix += 1) {
      may.setViewOffset(cw * k, ch * k, ix * cw, iy * ch, cw, ch);
      veKhung();
      g.drawImage(ve.domElement, ix * cw, iy * ch);
    }
    may.clearViewOffset();
    const c = khungCat(lon.width, lon.height, TI_LE[tiLe]);
    const ra = document.createElement('canvas'); ra.width = c.w; ra.height = c.h;
    const r = ra.getContext('2d')!;
    r.filter = locCss();
    r.drawImage(lon, c.x, c.y, c.w, c.h, 0, 0, c.w, c.h);
    r.filter = 'none';
    if (khungChu) {
      const ten = 'Núi Cấm - An Giang'; const phu = t('Vị trí địa lý đang được xây dựng và phát triển');
      const bo = datDaiChuAnh(c.w, c.h, (co, dam) => { r.font = `${dam ? 600 : 400} ${co}px system-ui, sans-serif`; return (s: string) => r.measureText(s).width; }, ten, phu);
      r.fillStyle = 'rgba(15, 23, 42, 0.78)'; r.fillRect(0, c.h - bo.cao, c.w, bo.cao);
      r.fillStyle = '#f8fafc'; r.textBaseline = 'middle';
      r.font = `600 ${bo.coTen}px system-ui, sans-serif`; r.textAlign = 'left'; r.fillText(ten, bo.le, bo.yTen);
      r.font = `${bo.coPhu}px system-ui, sans-serif`; r.textAlign = bo.haiDong ? 'left' : 'right'; r.fillText(phu, bo.haiDong ? bo.le : c.w - bo.le, bo.yPhu);
    }
    d.inThuyVan?.(r, c.w, c.h);
    if (k < heSo) d.bao(`${t('Máy này chỉ dựng được gấp')} ${k}`);
    return ra;
  };
  const chup = (album: boolean): Promise<void> => new Promise((ok) => {
    const anh = dungAnh();
    const duoi = dinhDang === 'image/png' ? 'png' : dinhDang === 'image/jpeg' ? 'jpg' : 'webp';
    anh.toBlob((b) => {
      if (!b) { ok(); return; }
      const ten = `nui-cam-3d-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}`;
      if (album) { d.vaoAlbum(b, ten); d.bao(t('Đã lưu vào Album.')); ok(); return; }
      const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = `${ten}.${duoi}`; a.click();
      setTimeout(() => URL.revokeObjectURL(u), 2000); ok();
    }, dinhDang, 0.92);
  });

  /** Vẽ một khung: qua bộ hậu kỳ khi khẩu độ > 0, không thì vẽ thẳng. Vòng lặp chính gọi hàm này thay cho `ve.render`. */
  const veKhung = () => { if (khauDo > 0 && hauKy) { datNetTheoNhanVat(); hauKy.ve(); } else ve.render(canh, may); };
  const tam = new THREE.Vector3(); const phai = new THREE.Vector3(); const LEN = new THREE.Vector3(0, 1, 0);
  const khung = (dt: number) => {
    if (kieu === 'tu-do' && phim.size) {
      may.getWorldDirection(tam); tam.y = 0; tam.normalize(); phai.crossVectors(tam, LEN);
      const v = 25 * dt * (phim.has('shift') ? 3 : 1); const doi = new THREE.Vector3();
      if (phim.has('w')) doi.addScaledVector(tam, v); if (phim.has('s')) doi.addScaledVector(tam, -v);
      if (phim.has('d')) doi.addScaledVector(phai, v); if (phim.has('a')) doi.addScaledVector(phai, -v);
      if (phim.has('e')) doi.y += v; if (phim.has('q')) doi.y -= v;
      may.position.add(doi); qd.target.add(doi);
    }
    qd.update();
  };
  const dong = () => {
    removeEventListener('keydown', xuong); removeEventListener('keyup', len); removeEventListener('resize', apTiLe);
    qd.dispose(); bang.remove(); luoi.remove(); mat.remove(); hauKy?.huy(); hauKy = null;
    ve.domElement.style.filter = '';
    may.fov = goc.fov; may.position.copy(goc.pos); may.quaternion.copy(goc.quat); may.updateProjectionMatrix();
    if (anTuDong) d.anTuDong(false);
    vung.classList.remove('an-gd', 'che-do-anh');
    d.thoat();
  };
  return { khung, veKhung, dong, dungAnh, trangThai: () => ({ kieu, boLoc, tiLe, heSo, tieuCu: tieuCu(), khauDo, hauKy: Boolean(hauKy) }) };
};
