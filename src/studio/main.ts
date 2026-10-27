/**
 * WORLD EDITOR (đợt 6 - viết lại theo cách làm của iD / RapiD / JOSM trong video tham khảo `nang-cap-studio3d.xanuicam.vn-studio/`).
 *   Thanh trên: công cụ Chọn / Điểm / Đường / Vùng / Nhà / Mô hình / Địa hình, Hoàn tác, Làm lại, Xuất bản (số thay đổi).
 *   Bảng trái: tìm kiếm + "Sửa đối tượng" theo loại (trường thuộc tính, đo đạc, xem dạng văn bản) hoặc tùy chọn của công cụ đang vẽ.
 *   Bản đồ: kéo trái dời, phải xoay, cuộn phóng theo con trỏ (`khung-nhin.ts`); 2D / 3D / Mặt đất; bản đồ nhỏ, thước, tọa độ.
 *   Bảng phải: Nền, Lớp dữ liệu, Vấn đề (bộ kiểm `loi/kiem-the-gioi.ts`), Thay đổi (so với bản đang phát hành), Phím tắt, Khác.
 * Bản nháp DỰA TRÊN bản đang phát hành (`trinh-sua.ts` - soSanhGoi); xuất bản gửi kèm mã gói gốc để Worker chặn ghi đè (409).
 * Trạng thái = danh sách `ThaoTac` bất biến + lịch sử hoàn tác; mọi thứ vẽ ra màn hình suy ra từ danh sách đó.
 */
import { NHAN_PHAN_CACH, THONG_SO_PC, type KieuPhanCach, type PhanCach } from '../loi/dai-phan-cach';
import { NHAN_GACH, NHAN_VACH_TIM, VACH_MAC_DINH, type DoanGach, type KieuGach, type VachKe } from '../loi/vach-gach';
import { catmullRom, doDocTuyen, dungHaTang, NHAN_HT, THONG_SO_HT, type KieuHt } from '../loi/ha-tang-tuyen';
import { MAC_DINH_HH, NHAN_HH, type KieuHh } from '../loi/hu-hong';
import { NHAN_BIEN, type CotDoc, type KieuBien } from '../loi/bien-bao';
import { MAT_NEN_THI_CONG, NHAN_MAT_DUONG, TOC_MIN_CAP, chuyenDuongDat } from '../loi/loai-mat';
import { KIEU_TRANG_THAI, demTrangThai, phanTrangThai } from '../loi/trang-thai-op';
import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from '../loi/dia-hinh';
import { apSuaDat, diTruPatch, type SuaDat, maDuong, maNha, RONG_MAC_DINH, type CapDuong, type KieuVung, type SuaDuong, type ThaoTac } from '../loi/the-gioi-patch';
import { dungCanh, dungDiaHinh, napAnhVeTinh } from '../the-gioi/canh';
import { dungDuong, dungNha, type Duong, type Nha } from '../the-gioi/duong-nha';
import { banSaoMau, datNgoai, khoiTao, lay, tiLeNgoai } from '../tai-nguyen/quan-ly';
import { taoThuVien } from './thu-vien';
import { dungRibbon } from './ribbon';
import type { HanhDongRibbon, KhiNgu, LenhSua, LenhTP } from './ribbon-ds';
import { taoHangCho, taoTuLuu } from './luu-tu-dong';
import { ngoaiPhamVi, soSanhPhienBan } from '../loi/phien-ban';
import * as CN from '../loi/chon-nhieu';
import * as BD from '../loi/bien-doi-hinh';
import * as DB from '../loi/dan-bong';
import * as GT from '../loi/gan-toa';
import { KICH_CONG_TRINH } from '../loi/cong-trinh';
import { chuViCoLo, demVung, dienTichChong, dienTichCoLo, diemTuCat, NHAN_PHEP, phepVung, tachVung, type PhepVung } from '../loi/vung-hinh';
import { dinhDai, dinhDienTich, doDiem, tietDien } from '../loi/do-dac';
import { gomCum } from '../loi/gom-cum';
import { dungLopRai } from '../the-gioi/rai';
import { docTai } from '../loi/dia-hinh';
import { dungLopCongTrinhTs } from '../the-gioi/cong-trinh-ts';
import { dungLopSonDat } from '../the-gioi/son-dat';
import { NHAN_LOP_DAT } from '../loi/son-dat';
import { NHAN_CO, NHAN_FALLOFF, apLuoiNhap, docAsc, docDauPng, boLocPng, docRaw16, dongGoiPng, hangPng16, maHoaLuoi, worldFile, type Falloff, type KieuCo } from '../loi/co-dia-hinh';
import type { LopDat } from '../loi/the-gioi-patch';
import { dungCongTrinhTs, KIEU_MAI, KIEU_THANG, mauNha, type CongTrinhTs } from '../loi/dung-cong-trinh';
import { anhXemTruoc } from './anh-xem';
import { chuanBiDuong, taoChiMucDuong } from '../loi/mat-duong';
import { kiemDeXuat } from '../loi/vung-the-gioi';
import { nhapCsvCauHoi, xuatCsvCauHoi, type CauHoi } from '../loi/noi-dung';
import { chuToaDo, docToaDo, sangCanh, sangLonLat } from '../loi/toa-do';
import { trongVungChoi, type RanhGioi } from '../loi/ranh-gioi';
import { chieuDai, chieuLenDoan, chuVi, dienTich, kiemTheGioi, tamDaGiac, trongDaGiac, vuongGoc, type Diem, type VanDe } from '../loi/kiem-the-gioi';
import { type LoaiBam, batDiem, dichHinh, donGian, duongSongSong, huongDo, lamMuot, noiDuong, xoayHinh, type KetQuaBam } from '../loi/hinh-hoc-duong';
import { chenDinh } from '../loi/the-gioi-patch';
import { matCatCua } from '../loi/mat-duong';
import { tuMayChu } from '../loi/dia-danh-may-chu';
import { trongXa } from '../loi/ranh-gioi';
import { chuLoiVung, kiemVungSua } from '../loi/vung-sua';
import { taoKhuonVien, type KhuonVien } from './khuon-vien';
import * as TS from './trinh-sua';
import { hoi, nut, oChon, oChu, oSo, oTich, tao, taiVe } from './dom';
import { doDaiDep, metMoiDiemAnh, taoKhungNhin } from '../ban-do/khung-nhin';
import { chuoiNhiPhan, lonNhat, nhoNhat, noiVao } from '../loi/mang';

declare const __PHIEN_BAN__: string;
const kho = ((): Storage | null => { try { return window.localStorage; } catch { return null; } })();

type CongCu = 'chon' | 'diem' | 'duong' | 'vung' | 'nha' | 'mo-hinh' | 'dia-hinh' | 'ha-tang' | 'hu-hong' | 'cong-trinh' | 'rai' | 'do';
type Chon = { kieu: 'tao' | 'nha-sinh' | 'duong-sinh' | 'dia-danh' | 'don-vi' | 'cong-trinh' | 'ho'; id: string } | null;
interface DiaDanhMay { ma: string; ten: string; loai: string; viDo: number; kinhDo: number; moTa: string | null; lienKet: string | null; hienThi: number; thuTu: number; anh?: string | null; nhan?: string[]; thuocTinh?: Record<string, string> }
interface DonViMay { ma: string; ten: string; loai: string | null; kieu: string | null; diaChi: string | null; gioLamViec: string | null; viDo: number; kinhDo: number; moTa: string | null; sdt: string | null; hienThi: number; thuTu: number; nhanSu: unknown[] }

// Đợt 9 Q10 (Z7): + Cao tốc, Hương lộ; "Đường huyện / xã" -> "Đường xã"; "Đường đất" BỎ khỏi danh sách chọn (đường cũ tự chuyển).
const NHAN_CAP: Record<CapDuong, string> = { motorway: 'Cao tốc', primary: 'Quốc lộ / đường chính', secondary: 'Đường tỉnh', 'huong-lo': 'Hương lộ', tertiary: 'Đường xã', unclassified: 'Đường liên ấp', residential: 'Đường trong khu dân cư', service: 'Đường nội bộ / hẻm', track: 'Đường đất (cũ)', path: 'Lối đi bộ' };
const NHAN_CAP_CHON = Object.fromEntries(Object.entries(NHAN_CAP).filter(([k]) => k !== 'track')) as Record<CapDuong, string>;
const NHAN_VUNG: Record<KieuVung, string> = { 'khu-cam': 'Khu cấm đi vào', 'ruong-lua': 'Ruộng lúa', 'hang-rao': 'Hàng rào', 'khu-dan-cu': 'Khu dân cư', 'vuon-cay': 'Vườn cây', 'bai-do': 'Bãi đỗ xe', 'mat-nuoc': 'Ao / hồ / mặt nước' };
const MAU_VUNG: Record<KieuVung, string> = { 'khu-cam': '#ef4444', 'ruong-lua': '#84cc16', 'hang-rao': '#a16207', 'khu-dan-cu': '#f97316', 'vuon-cay': '#22c55e', 'bai-do': '#94a3b8', 'mat-nuoc': '#0ea5e9' };
const NHAN_LOAI_DD: Record<string, string> = { 'tham-quan': 'Tham quan', 'tin-nguong': 'Tín ngưỡng', 'dinh-nui': 'Đỉnh núi', 'diem-ngam': 'Điểm ngắm', 'di-tich': 'Di tích', moc: 'Mốc', 'tram-kiem-soat': 'Trạm kiểm soát', 'vi-tri-camera': 'Vị trí camera (chỉ studio)' };
const MAU_DD: Record<string, string> = { 'tham-quan': '#22c55e', 'tin-nguong': '#f59e0b', 'dinh-nui': '#a78bfa', 'diem-ngam': '#38bdf8', 'di-tich': '#f472b6', moc: '#94a3b8', 'tram-kiem-soat': '#ef4444', 'vi-tri-camera': '#e879f9' };
const NHAN_MAT: Record<string, string> = { '': '(theo cấp đường)', ...NHAN_MAT_DUONG };
const NHAN_MAT_NEN: Record<string, string> = Object.fromEntries(MAT_NEN_THI_CONG.map((m) => [m, NHAN_MAT_DUONG[m]]));

interface KetQuaApi<T> { ok: boolean; status: number; data?: T; message?: string }
const api = async <T>(duong: string, phuongThuc = 'GET', than?: unknown): Promise<KetQuaApi<T>> => {
  try {
    const r = await fetch(duong, { method: phuongThuc, credentials: 'same-origin', headers: phuongThuc === 'GET' ? {} : { 'content-type': 'application/json', 'x-studio': '1' }, body: than === undefined ? undefined : JSON.stringify(than) });
    const b = await r.json().catch(() => null) as { data?: T; message?: string } | null;
    return { ok: r.ok, status: r.status, data: b?.data, message: b?.message };
  } catch { return { ok: false, status: 0, message: 'Không tới được máy chủ.' }; }
};

const khoiDong = async (): Promise<void> => {
  const [mt, bin, dlDuong, dlNha, anh, mf, ranh] = await Promise.all([
    fetch('/data/dia-hinh.json').then((r) => r.json() as Promise<MoTaDiaHinh>),
    fetch('/data/dia-hinh.bin').then((r) => r.arrayBuffer()),
    fetch('/data/duong.json').then((r) => r.json() as Promise<{ duong: Duong[] }>),
    fetch('/data/nha.json').then((r) => r.json() as Promise<{ nha: Nha[] }>),
    napAnhVeTinh('/data/ve-tinh.webp'),
    fetch('/models/manifest.json').then((r) => r.json() as Promise<{ tep: Record<string, { tamGiac: number }> }>),
    fetch('/data/ranh-gioi.json').then((r) => r.json() as Promise<RanhGioi>).catch(() => null),
  ]);
  // Đợt 9 Q11 (TER-09): hồ OSM - viền xanh, chọn được để chỉnh mực nước (thao tác `sua-ho`).
  const dlHo = await fetch('/data/nuoc.json').then((r) => r.json() as Promise<{ ho: Array<{ osm: number; ten: string | null; dienTich: number; muc: number; tam: [number, number]; vong: Array<[number, number]> }> }>).catch(() => ({ ho: [] }));
  const d = taoDiaHinh(mt, new Int16Array(bin));
  // Kế hoạch R4: ngoài hộp lõi lấy độ cao VÀNH ĐAI (khi đã nạp) - đặt / sửa ngoài xã bám đúng mặt đất vành.
  let caoVanh: ((x: number, z: number) => number) | null = null;
  const xLoi1 = mt.x0 + (mt.cot - 1) * mt.buoc; const zLoi1 = mt.z0 + (mt.hang - 1) * mt.buoc;
  const cao = (x: number, z: number) => (caoVanh && (x < mt.x0 || x > xLoi1 || z < mt.z0 || z > zLoi1) ? caoVanh(x, z) : caoTai(d, x, z));
  const gocUtm = mt.gocUtm;
  const khung = hoi('#khung');
  const kn = taoKhungNhin(khung, cao, { x: -1900, z: -1580 });
  const { ve, may, dk } = kn;
  await khoiTao(ve);
  const { canh, matTroi, moiTruong } = dungCanh();
  canh.fog = null;
  let gioXem = 10;
  const apGio = () => {
    // Mặt trời đi từ đông (6 giờ) qua đỉnh (12 giờ) sang tây (18 giờ); sáng sớm / chiều tà ngả cam, đêm (< 5,5 / > 18,5) tối xanh.
    const a = ((gioXem - 6) / 12) * Math.PI; const cao2 = Math.sin(a);
    matTroi.position.set(Math.cos(a) * 4000, Math.max(200, cao2 * 5000), 1500);
    const am = Math.max(0, Math.min(1, cao2 * 1.6));
    matTroi.intensity = 0.25 + 1.4 * am; moiTruong.intensity = 0.35 + 0.8 * am;
    matTroi.color.setHSL(0.09 + 0.04 * am, 0.9 - 0.5 * am, 0.6 + 0.2 * am);
    const troi = new THREE.Color().setHSL(0.58, 0.55, 0.2 + 0.55 * am).lerp(new THREE.Color('#f59e0b'), (1 - am) * 0.25 * (cao2 > 0 ? 1 : 0));
    canh.background = troi; if (canh.fog) canh.fog.color.copy(troi);
  };

  // ================================================================ máy chủ: vai trò + bản đang phát hành
  const toi = await api<{ email: string; vaiTro: string[]; phamVi?: Array<[number, number]> | null }>('/api/studio/toi');
  const phamVi = toi.data?.phamVi ?? null;
  const vaiTro = toi.data?.vaiTro ?? [];
  const quyen = { sua: vaiTro.includes('quan-tri') || vaiTro.includes('bien-tap'), xuatBan: vaiTro.includes('quan-tri') || vaiTro.includes('xuat-ban'), coMay: toi.ok };
  const phatHanh = await api<{ bam: string; patch: unknown }>('/api/the-gioi');
  const banPhat = phatHanh.ok && phatHanh.data
    ? { bam: phatHanh.data.bam as string | null, ds: Object.values(diTruPatch(phatHanh.data.patch)?.patch.o ?? {}).flat() }
    : phatHanh.status === 404 ? { bam: null as string | null, ds: [] as ThaoTac[] } : null;
  let goc = TS.docGoc(kho);
  let ds: ThaoTac[] = TS.docNhap(kho);
  const coNhap = (() => { try { return kho?.getItem(TS.KHOA_NHAP) != null; } catch { return false; } })();
  if (!goc && banPhat) {
    // Lần đầu ở máy này (hoặc nháp từ trước đợt 6): gốc = bản đang phát hành; chưa có nháp thì nháp bắt đầu TỪ bản đó.
    goc = { bam: banPhat.bam, ds: banPhat.ds };
    TS.luuGoc(kho, goc.bam, goc.ds);
    if (!coNhap) { ds = [...banPhat.ds]; TS.luuNhap(kho, ds); }
  }
  let gocHt: { bam: string | null; ds: ThaoTac[] } = goc ?? { bam: null, ds: [] };
  // Đợt 9 Q10 (Z7): đường vẽ cũ cấp "Đường đất" TỰ CHUYỂN thành Đường xã + Đường đất cứng (giữ bề rộng); bảng Vấn đề liệt kê để rà.
  const daChuyenDat = new Set<string>();
  { const c = chuyenDuongDat(ds); if (c.doi.length) { ds = c.ds; for (const id of c.doi) daChuyenDat.add(id); TS.luuNhap(kho, ds); } }
  // Đợt 9 Q9: lịch sử 200 bước (trước: 100).
  const lichSu = new TS.LichSu<ThaoTac[]>(ds, 200);
  // ---- Đợt 9 Q9 (Z9): bản ĐANG CHỜ DUYỆT của chính mình (so trạng thái từng thay đổi) + danh sách chờ duyệt (người duyệt xem).
  type DongGuiDuyet = { id: number; nguoi: string; ghiChu: string; guiLuc: string; trangThai: string; xuLyBoi: string | null; lyDo: string | null; noiDung: string | null };
  let dsGuiDuyet: DongGuiDuyet[] = [];
  let choCuaToi: ThaoTac[] = [];
  const napGuiDuyet = async () => {
    const r = await api<DongGuiDuyet[]>('/api/studio/gui-duyet');
    dsGuiDuyet = r.ok && r.data ? r.data : [];
    const cua = dsGuiDuyet.find((g) => g.nguoi === toi.data?.email && g.trangThai === 'cho' && g.noiDung);
    choCuaToi = cua?.noiDung ? Object.values(diTruPatch(JSON.parse(cua.noiDung))?.patch.o ?? {}).flat() : [];
  };
  if (toi.ok) await napGuiDuyet().catch(() => undefined);

  // ================================================================ địa hình + lớp nền
  const caoGoc = d.cao.slice();
  let nen: 've-tinh' | 'dia-hinh' | 'xam' | 'ban-do' = 've-tinh';
  /** Đợt 9 Q17 (TER-10): độ đậm ảnh vệ tinh (trộn với xám), nền "Bản đồ" vẽ từ dữ liệu đường / nhà / nước / ranh giới của xã. */
  let doDam = 1;
  let doSang = 1;
  let diaHinh = dungDiaHinh(d, anh);
  canh.add(diaHinh);
  const apDoSang = () => diaHinh.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined; if (m?.color) m.color.setScalar(nen === 'xam' ? 0.5 * doSang : doSang); });
  let banDoNenTx: THREE.Texture | null = null;
  const banDoNen = (): THREE.Texture => {
    if (banDoNenTx) return banDoNenTx;
    const W = 4096; const H = Math.round((W * (d.hang - 1)) / (d.cot - 1));
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
    const sx = (x: number) => ((x - d.x0) / ((d.cot - 1) * d.buoc)) * W; const sz = (z: number) => ((z - d.z0) / ((d.hang - 1) * d.buoc)) * H; const k = W / ((d.cot - 1) * d.buoc);
    g.fillStyle = '#eef0e6'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#9cc7e4'; for (const h of dlHo.ho) { g.beginPath(); h.vong.forEach(([x, z], i) => (i ? g.lineTo(sx(x), sz(z)) : g.moveTo(sx(x), sz(z)))); g.closePath(); g.fill(); }
    g.fillStyle = '#d6c7b8'; g.strokeStyle = '#a8968a'; g.lineWidth = 1; for (const n of dlNha.nha) { g.beginPath(); n.vong.forEach(([x, z], i) => (i ? g.lineTo(sx(x), sz(z)) : g.moveTo(sx(x), sz(z)))); g.closePath(); g.fill(); g.stroke(); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [mau, them] of [['#8d8d8d', 1.6], ['#ffffff', 0]] as const) for (const r of dlDuong.duong) { g.strokeStyle = mau === '#ffffff' && r.rong >= 7 ? '#fde68a' : mau; g.lineWidth = Math.max(1.5, r.rong * k + them * 2); g.beginPath(); r.diem.forEach(([x, z], i) => (i ? g.lineTo(sx(x), sz(z)) : g.moveTo(sx(x), sz(z)))); g.stroke(); }
    if (ranh) { g.strokeStyle = '#b91c1c'; g.setLineDash([12, 8]); g.lineWidth = 3; for (const v of ranh.vong) { g.beginPath(); v.forEach(([x, z], i) => (i ? g.lineTo(sx(x), sz(z)) : g.moveTo(sx(x), sz(z)))); g.closePath(); g.stroke(); } g.setLineDash([]); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
    banDoNenTx = t; return t;
  };
  const anhMo = (): THREE.Texture => {
    const img = anh!.image as CanvasImageSource & { width: number; height: number };
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d')!;
    g.fillStyle = '#9ca3af'; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = doDam; g.drawImage(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.flipY = anh!.flipY;
    return t;
  };
  const dungLaiDat = () => {
    canh.remove(diaHinh); diaHinh.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
    diaHinh = dungDiaHinh(d, nen === 'dia-hinh' ? null : nen === 'ban-do' ? banDoNen() : doDam < 1 && anh ? anhMo() : anh);
    if (nen === 'xam') diaHinh.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined; if (m) m.map = null; });
    canh.add(diaHinh); apDoSang();
  };
  // ---- VÀNH ĐAI 5 KM + XÃ LÂN CẬN (kế hoạch R4): xem làm ngữ cảnh + sửa nhẹ (độ cao / vùng / rải / sơn đất); nạp trễ sau khi studio
  // mở. Nhà / đường / công trình ngoài xã bị chặn ở `apLenh` (`src/loi/vung-sua.ts`).
  let vanhStudio: import('../ban-do/vanh-dai').VanhDai | null = null;
  let nhanLcStudio: import('../ban-do/vanh-dai').NhanLanCan | null = null;
  window.setTimeout(() => {
    void import('../ban-do/vanh-dai').then(async (m) => {
      const dc = ds.filter((t): t is SuaDat => t.loai === 'do-cao' || t.loai === 'net-co' || t.loai === 'san-nen' || t.loai === 'luoi-cao');
      const v = await m.napVanhDai(d, false, dc);
      if (!v) return;
      vanhStudio = v; caoVanh = v.cao;
      canh.add(v.diaHinh);
      if (v.lanCan) {
        canh.add(m.dungRanhLanCan(v.lanCan, v.hop, cao, ranh?.vong[0] ?? null));
        const lop = document.createElement('div'); lop.className = 'lop-nhan-lan-can'; khung.append(lop);
        nhanLcStudio = m.taoNhanLanCan(lop, may, ve.domElement, cao, v.lanCan);
      }
      khung.dataset.vanh = String(v.lanCan?.xa.length ?? 0);
    }).catch(() => undefined);
  }, 1500);
  let khoaDat = '';
  let khoaDuong = '';
  const veDat = () => {
    const dc = ds.filter((t): t is SuaDat => t.loai === 'do-cao' || t.loai === 'net-co' || t.loai === 'san-nen' || t.loai === 'luoi-cao');
    const k = JSON.stringify(dc);
    if (k === khoaDat) return;
    khoaDat = k;
    d.cao.set(caoGoc);
    apSuaDat(d, dc);
    dungLaiDat();
    void vanhStudio?.apSua(dc);
    khoaDuong = ''; // đường bám địa hình - dựng lại
  };

  // ================================================================ đối tượng hiện (sinh + vẽ mới), có mã để chọn
  type DuongHien = { id: string; moi: boolean; d: Duong & SuaDuong };
  type NhaHien = { id: string; moi: boolean; n: Nha };
  let duongHien: DuongHien[] = [];
  let nhaHien: NhaHien[] = [];
  const maGoc = new Map<Duong, string>(dlDuong.duong.map((x) => [x, maDuong(x)]));
  const maNhaGoc = new Map<Nha, string>(dlNha.nha.map((x) => [x, maNha(x)]));
  const tinhHien = () => {
    const an = new Set(ds.filter((t) => t.loai === 'an').map((t) => t.id));
    const suaD = new Map<string, SuaDuong>(); const suaN = new Map<string, number>();
    const moiD = new Map<string, Extract<ThaoTac, { loai: 'them-duong' }>>(); const moiN = new Map<string, Extract<ThaoTac, { loai: 'them-nha' }>>();
    const chen = new Map<string, Array<[number, number]>>();
    for (const t of ds) {
      if (t.loai === 'sua-duong') suaD.set(t.id, { ...suaD.get(t.id), ...t.gt });
      else if (t.loai === 'sua-nha' && t.gt.cao) suaN.set(t.id, t.gt.cao);
      else if (t.loai === 'them-duong') moiD.set(t.id, t);
      else if (t.loai === 'them-nha') moiN.set(t.id, t);
      else if (t.loai === 'chen-dinh') (chen.get(t.duong) ?? chen.set(t.duong, []).get(t.duong)!).push(t.diem);
    }
    duongHien = [];
    // Cùng cách áp như `apPatch` của trò chơi: chèn đỉnh (điểm nối) rồi mới đè thuộc tính đã sửa.
    for (const g of dlDuong.duong) {
      const id = maGoc.get(g)!;
      if (an.has(id)) continue;
      const c = chen.get(id);
      duongHien.push({ id, moi: false, d: { ...g, ...(c ? { diem: c.reduce((d0, q) => chenDinh(d0, q), g.diem) } : {}), ...suaD.get(id) } });
    }
    for (const [id, t] of moiD) if (!an.has(id)) { const { loai: _l, id: _i, ...r } = t; duongHien.push({ id, moi: true, d: r }); }
    nhaHien = [];
    for (const n of dlNha.nha) { const id = maNhaGoc.get(n)!; if (!an.has(id)) nhaHien.push({ id, moi: false, n: suaN.has(id) ? { ...n, cao: suaN.get(id)! } : n }); }
    for (const [id, t] of moiN) if (!an.has(id)) nhaHien.push({ id, moi: true, n: { cao: t.cao, loai: t.kieuNha, vong: t.vong } });
  };

  const lop = { nha: true, duong: true, moHinh: true, vung: true, diaDanh: true, donVi: true, ranh: true, luoi: false, net: true, congTrinh: true, haTang: true, nuoc: true };
  let luoiDuong: THREE.Object3D | null = null;
  let chiMuc = taoChiMucDuong(chuanBiDuong(dlDuong.duong, new Set()));
  let duongVuaDoi = false;
  const veDuong = () => {
    const k = JSON.stringify(duongHien.map((x) => [x.id, x.moi ? x.d.diem : 0, x.d.rong, x.d.mat ?? '']));
    if (k === khoaDuong) return;
    khoaDuong = k;
    if (luoiDuong) { canh.remove(luoiDuong); luoiDuong.traverse((x) => (x as THREE.Mesh).geometry?.dispose()); }
    duongVuaDoi = true;
    luoiDuong = dungDuong(duongHien.map((x) => x.d), d);
    luoiDuong.visible = lop.duong;
    canh.add(luoiDuong);
    chiMuc = taoChiMucDuong(chuanBiDuong(duongHien.map((x) => x.d), new Set()));
  };
  let nhaLuoi: THREE.Mesh | null = null;
  let khoaNha = '';
  const veNha = () => {
    const k = JSON.stringify(nhaHien.map((x) => [x.id, x.n.cao, x.moi ? x.n.vong : 0]));
    if (k === khoaNha) return;
    khoaNha = k;
    if (nhaLuoi) { canh.remove(nhaLuoi); nhaLuoi.geometry.dispose(); }
    nhaLuoi = nhaHien.length ? dungNha(nhaHien.map((x) => x.n), d) : null;
    if (nhaLuoi) { nhaLuoi.visible = lop.nha; canh.add(nhaLuoi); }
  };

  // ================================================================ lớp phủ (vùng, ranh giới, lưới ô, nét địa hình, chọn, vẽ, ghim, mô hình)
  const nhomVung = new THREE.Group(); const nhomRanh = new THREE.Group(); const nhomLuoi = new THREE.Group(); const nhomNet = new THREE.Group();
  const nhomChon = new THREE.Group(); const nhomVe = new THREE.Group(); const nhomGhim = new THREE.Group(); const nhomThem = new THREE.Group();
  canh.add(nhomVung, nhomRanh, nhomLuoi, nhomNet, nhomChon, nhomVe, nhomGhim, nhomThem);
  const huy = (g: THREE.Group) => { for (const o of [...g.children]) { g.remove(o); o.traverse((x) => { (x as THREE.Mesh).geometry?.dispose(); }); } };
  const net = (v: readonly Diem[], mau: string, khep: boolean, nang = 1.5) => {
    const g = new THREE.BufferGeometry().setFromPoints(v.map(([x, z]) => new THREE.Vector3(x, cao(x, z) + nang, z)));
    const m = new THREE.LineBasicMaterial({ color: mau, depthTest: false, transparent: true });
    const l = khep ? new THREE.LineLoop(g, m) : new THREE.Line(g, m);
    l.renderOrder = 10;
    return l;
  };
  const veVung = () => {
    huy(nhomVung);
    for (const t of ds) if (t.loai === 'vung') { nhomVung.add(net(t.vong, MAU_VUNG[t.kieu], true)); for (const l of t.lo ?? []) nhomVung.add(net(l, MAU_VUNG[t.kieu], true, 1.5)); }
    nhomVung.visible = lop.vung;
  };
  if (ranh) for (const v of ranh.vong) nhomRanh.add(net(v, '#fde047', true, 3));
  const veLuoi = () => {
    huy(nhomLuoi);
    if (!lop.luoi) return;
    const x0 = mt.x0; const z0 = mt.z0; const x1 = mt.x0 + (mt.cot - 1) * mt.buoc; const z1 = mt.z0 + (mt.hang - 1) * mt.buoc;
    const y = mt.caoMax + 5;
    const p: THREE.Vector3[] = [];
    for (let x = Math.ceil(x0 / 256) * 256; x <= x1; x += 256) p.push(new THREE.Vector3(x, y, z0), new THREE.Vector3(x, y, z1));
    for (let z = Math.ceil(z0 / 256) * 256; z <= z1; z += 256) p.push(new THREE.Vector3(x0, y, z), new THREE.Vector3(x1, y, z));
    nhomLuoi.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.35, depthTest: false })));
  };
  const veNetDat = () => {
    huy(nhomNet);
    for (const t of ds) if (t.loai === 'do-cao') {
      const v: Diem[] = Array.from({ length: 32 }, (_, i) => [t.x + Math.cos((i / 32) * Math.PI * 2) * t.banKinh, t.z + Math.sin((i / 32) * Math.PI * 2) * t.banKinh]);
      nhomNet.add(net(v, t.doi >= 0 ? '#f97316' : '#0ea5e9', true, 2));
    }
    nhomNet.visible = lop.net;
  };
  // Đợt 9 Q11: HẠ TẦNG theo tuyến (dựng đúng hình như trò chơi - cùng hàm thuần) + HƯ HỎNG (vòng cam) + viền hồ OSM.
  const nhomHt = new THREE.Group();
  canh.add(nhomHt);
  const MAU_HT: Record<KieuHt, string> = { 'cau-be-tong': '#e5e7eb', 'cau-sat': '#f87171', cong: '#a8a29e', 'bo-dat': '#a16207', 'duong-ruong': '#d97706', ranh: '#9ca3af', muong: '#38bdf8', song: '#0284c7', 'day-dien': '#fde047', 'ranh-gioi': '#f43f5e', 'pin-mat-troi': '#1e3a8a' };
  const veHaTang = () => {
    huy(nhomHt);
    const c = new THREE.Color();
    for (const t of ds) {
      if (t.loai === 'ha-tang') {
        const h = dungHaTang(t, cao);
        if (h.vt.length) {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(h.vt, 3));
          g.setAttribute('color', new THREE.Float32BufferAttribute(h.mau.map((v, i, a) => (i % 3 === 0 ? (c.setRGB(a[i], a[i + 1], a[i + 2], THREE.SRGBColorSpace), c.r) : i % 3 === 1 ? c.g : c.b)), 3));
          g.computeVertexNormals();
          nhomHt.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
        }
        if (h.nuoc.length) {
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(h.nuoc, 3));
          nhomHt.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#2b6f73', transparent: true, opacity: 0.8, side: THREE.DoubleSide })));
        }
        if (h.day.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(h.day, 3)); nhomHt.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#1f2937' }))); }
        nhomHt.add(net(t.diem, MAU_HT[t.kieu], false, t.kieu === 'song' ? 3 : 2));
      } else if (t.loai === 'hu-hong') {
        nhomHt.add(net(Array.from({ length: 16 }, (_, i): Diem => [t.x + Math.cos((i / 16) * Math.PI * 2) * Math.max(1, t.r), t.z + Math.sin((i / 16) * Math.PI * 2) * Math.max(1, t.r)]), '#fb923c', true, 3));
      }
    }
    if (lop.nuoc) for (const h of dlHo.ho) nhomHt.add(net(h.vong, ds.some((t) => t.loai === 'sua-ho' && t.id === `ho:${h.osm}`) ? '#22d3ee' : '#38bdf8', true, 1.5));
    nhomHt.visible = lop.haTang;
  };
  // Đợt 9 Q13: CÔNG TRÌNH THAM SỐ - dựng đúng như trò chơi (cùng hàm); "xem tới tầng" cắt bỏ tầng trên + mái của công trình đó.
  const nhomCtts = new THREE.Group();
  canh.add(nhomCtts);
  const xemTang = new Map<string, number>();
  let canhBaoCtts = new Map<string, string[]>();
  let vienCtts = new Map<string, Diem[]>();
  const veCtts = () => {
    huy(nhomCtts);
    const dsCt = ds.filter((t): t is Extract<ThaoTac, { loai: 'cong-trinh-ts' }> => t.loai === 'cong-trinh-ts');
    if (!dsCt.length) { canhBaoCtts = new Map(); vienCtts = new Map(); return; }
    const l = dungLopCongTrinhTs(dsCt, cao, (id) => xemTang.get(id));
    nhomCtts.add(...l.nhom.children);
    canhBaoCtts = l.canhBao;
    vienCtts = new Map(dsCt.map((t, i) => [t.id, l.vien[i]]));
    nhomCtts.visible = lop.nha;
  };
  // Đợt 9 Q17: lớp RẢI (cùng hàm với trò chơi, instancing) + đường đo.
  const nhomRai = new THREE.Group(); canh.add(nhomRai);
  let khoaRai = '';
  const veRai = () => {
    const dsR = ds.filter((t): t is Extract<ThaoTac, { loai: 'rai' }> => t.loai === 'rai');
    const k = JSON.stringify(dsR) + khoaDat;
    if (k === khoaRai) return;
    khoaRai = k;
    const tren = new Set<THREE.Object3D>(nhomRai.children); for (const o of tren) nhomRai.remove(o);
    if (!dsR.length) return;
    const nhaV = nhaHien.map((x) => x.n.vong);
    void dungLopRai(dsR, { caoMat: cao, docTai: (x, z) => docTai(d, x, z), trenDuong: (x, z) => chiMuc.tren(x, z, 1.5), ganNha: (x, z) => nhaV.some((v) => trongDaGiac(x, z, v)) }, (ma) => lay(ma)).then((l) => { if (khoaRai === k) nhomRai.add(l.nhom); });
  };
  const nhomDo = new THREE.Group(); canh.add(nhomDo);
  const veDo = () => {
    huy(nhomDo);
    if (!diemDo.length) return;
    if (diemDo.length >= 2) nhomDo.add(net(diemDo, '#facc15', khepDo && diemDo.length >= 3, 2.5));
    const pd = new THREE.Points(new THREE.BufferGeometry().setFromPoints(diemDo.map(([x, z]) => new THREE.Vector3(x, cao(x, z) + 2, z))), new THREE.PointsMaterial({ size: 8, sizeAttenuation: false, color: '#facc15', depthTest: false }));
    pd.renderOrder = 30; nhomDo.add(pd);
  };
  // Đợt 9 Q14: lớp SƠN MẶT ĐẤT (cùng hàm với trò chơi).
  const nhomSon = new THREE.Group();
  canh.add(nhomSon);
  let khoaSon = '';
  const veSon = () => {
    const dsS = ds.filter((t): t is Extract<ThaoTac, { loai: 'son-dat' }> => t.loai === 'son-dat');
    const k = JSON.stringify(dsS) + khoaDat;
    if (k === khoaSon) return;
    khoaSon = k;
    huy(nhomSon);
    if (dsS.length) nhomSon.add(dungLopSonDat(dsS, cao));
  };
  // Đợt 9 Q10 (Z11): biển báo đặt - vòng đỏ 1,5 m + vạch chỉ hướng mặt biển.
  const nhomBien = new THREE.Group();
  canh.add(nhomBien);
  const veBienBao = () => {
    huy(nhomBien);
    for (const t of ds) if (t.loai === 'bien-bao') {
      nhomBien.add(net(Array.from({ length: 16 }, (_, i): Diem => [t.x + Math.cos((i / 16) * Math.PI * 2) * 1.5, t.z + Math.sin((i / 16) * Math.PI * 2) * 1.5]), '#ef4444', true, 3));
      nhomBien.add(net([[t.x, t.z], [t.x + Math.sin(t.huong) * 3, t.z + Math.cos(t.huong) * 3]], '#fde047', false, 3));
    }
  };

  // ---- Đợt 9 Q9 (Z9): lớp TRẠNG THÁI - viền màu + độ mờ theo nháp / đã gửi duyệt (bản đã xuất bản không tô) + chú giải đếm.
  const nhomTrangThai = new THREE.Group();
  canh.add(nhomTrangThai);
  const veTrangThai = () => {
    huy(nhomTrangThai);
    const tt = phanTrangThai(ds, banPhat?.ds ?? [], choCuaToi);
    const gom = new Map<keyof typeof KIEU_TRANG_THAI, number[]>();
    for (const t of ds) {
      const s = tt.get(t.id);
      if (!s || s === 'da-xuat-ban' || t.loai === 'an') continue;
      const k = KIEU_TRANG_THAI[s];
      const v = TS.hinhCua(t) ?? (t.loai === 'them' || t.loai === 'do-cao' || t.loai === 'bien-bao' || t.loai === 'hu-hong' || t.loai === 'cong-trinh-ts' ? Array.from({ length: 20 }, (_, i): Diem => [t.x + Math.cos((i / 20) * Math.PI * 2) * 3, t.z + Math.sin((i / 20) * Math.PI * 2) * 3]) : t.loai === 'sua-duong' ? duongHien.find((q) => q.id === t.id)?.d.diem ?? null : null);
      if (!v) continue;
      // Đợt 9 Q15 (W6): gom mọi viền CÙNG trạng thái thành một LineSegments (10.000 đối tượng nháp = 2 lượt vẽ thay vì 10.000).
      const khep = t.loai !== 'them-duong' && t.loai !== 'sua-duong' && t.loai !== 'ha-tang';
      const g = gom.get(s) ?? gom.set(s, []).get(s)!;
      for (let i = 0; i + 1 < v.length + (khep ? 1 : 0); i += 1) { const [a0, b0] = [v[i], v[(i + 1) % v.length]]; g.push(a0[0], cao(a0[0], a0[1]) + 4, a0[1], b0[0], cao(b0[0], b0[1]) + 4, b0[1]); }
    }
    for (const [s2, vt] of gom) {
      const k = KIEU_TRANG_THAI[s2];
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
      const l = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: k.mau, depthTest: false, transparent: true, opacity: k.mo }));
      l.renderOrder = 10; nhomTrangThai.add(l);
    }
    const d = demTrangThai(tt);
    hoi('#chu-giai-tt').replaceChildren(...(['nhap', 'cho-duyet', 'da-xuat-ban'] as const).map((x) => tao('span', { lop: `tt-${x}`, title: KIEU_TRANG_THAI[x].nhan, textContent: `${KIEU_TRANG_THAI[x].nhan}: ${d[x]}` })));
  };

  // ---- Mô hình đặt thêm + gizmo.
  let chon: Chon = null;
  const vatThe = new Map<string, THREE.Object3D>();
  const gizmo = new TransformControls(may, ve.domElement);
  canh.add(gizmo.getHelper());
  gizmo.addEventListener('dragging-changed', (e) => {
    const dangKeo = (e as unknown as { value: boolean }).value;
    dk.enabled = !dangKeo;
    if (!dangKeo && chon && vatThe.has(chon.id)) {
      const o = vatThe.get(chon.id)!;
      const mo = (opCua(chon.id) as { mo?: string } | undefined)?.mo ?? '';
      // Đợt 9 Q16 (W4.3): BÁM MẶT - thả xuống mặt cao nhất bên dưới (đất, mái, sàn công trình tham số, mặt cầu...), không chỉ mặt đất.
      let y: number | undefined;
      if (bamMat) {
        tia.set(new THREE.Vector3(o.position.x, o.position.y + 300, o.position.z), new THREE.Vector3(0, -1, 0));
        const trung = tia.intersectObjects([nhomCtts, nhomHt, ...(nhaLuoi ? [nhaLuoi] : [])], true)[0];
        if (trung && trung.point.y > cao(o.position.x, o.position.z) + 0.05) y = Math.round(trung.point.y * 100) / 100;
      }
      o.position.y = y ?? cao(o.position.x, o.position.z);
      // Cỡ lưu KHÔNG gồm tỉ lệ thư viện của mẫu (vật thể vẽ = co x tỉ lệ thư viện).
      const id0 = chon.id;
      const ds1 = TS.doiMoHinh(ds, id0, { x: o.position.x, z: o.position.z, xoay: o.rotation.y, co: o.scale.x / tiLeNgoai(mo), ...(y !== undefined ? { y } : {}) });
      apLenh(y !== undefined ? ds1 : ds1.map((t) => (t.id === id0 && t.loai === 'them' && t.y !== undefined ? (({ y: _b, ...r }) => r as ThaoTac)(t) : t)));
    }
  });
  gizmo.addEventListener('objectChange', () => {
    const o = gizmo.object;
    if (!o) return;
    if (gizmo.getMode() === 'scale') { const s = o.scale.x; o.scale.set(s, s, s); }
    if (gizmo.getMode() === 'rotate') { o.rotation.x = 0; o.rotation.z = 0; }
  });
  let bamMat = (() => { try { return kho?.getItem('ban-do-3d.studio-bam-mat') !== '0'; } catch { return true; } })();
  const datGizmo = (m: 'translate' | 'rotate' | 'scale') => { gizmo.setMode(m); gizmo.showY = m === 'rotate'; gizmo.showX = m !== 'rotate'; gizmo.showZ = m !== 'rotate'; };
  // Đợt 9 Q9 (P8): BẮT LƯỚI cho tay cầm (phím X bật / tắt): dời theo 1 m, xoay theo 15 độ, co giãn theo 0,1.
  let batLuoi = (() => { try { return kho?.getItem('ban-do-3d.studio-bat-luoi') === '1'; } catch { return false; } })();
  const apBatLuoi = () => { gizmo.setTranslationSnap(batLuoi ? 1 : null); gizmo.setRotationSnap(batLuoi ? Math.PI / 12 : null); gizmo.setScaleSnap(batLuoi ? 0.1 : null); };
  apBatLuoi();
  const doiBatLuoi = () => { batLuoi = !batLuoi; apBatLuoi(); try { kho?.setItem('ban-do-3d.studio-bat-luoi', batLuoi ? '1' : '0'); } catch { /* riêng tư */ } };
  datGizmo('translate');
  // Đợt 9 Q15 (W6 hiệu năng): mẫu có >= 40 bản đặt -> InstancedMesh (một lượt vẽ mỗi lưới của mẫu); bản đang CHỌN vẫn là vật thể
  // thật (tay cầm kéo được), bản đó bị bỏ khỏi instancing.
  const NGUONG_INST = 40;
  const instTheo = new Map<string, { khoa: string; luoi: THREE.InstancedMesh[] }>();
  const veThem = async () => {
    const con = new Set<string>();
    const theoMo = new Map<string, Array<Extract<ThaoTac, { loai: 'them' }>>>();
    for (const t of ds) if (t.loai === 'them') (theoMo.get(t.mo) ?? theoMo.set(t.mo, []).get(t.mo)!).push(t);
    const inst = new Set<string>();
    for (const [mo, ts] of theoMo) {
      if (ts.length < NGUONG_INST) continue;
      const dung = ts.filter((t) => t.id !== chon?.id);
      for (const t of dung) inst.add(t.id);
      const khoa = JSON.stringify(dung.map((t) => [t.id, t.x, t.z, t.y, t.xoay, t.co]));
      if (instTheo.get(mo)?.khoa === khoa) continue;
      for (const m of instTheo.get(mo)?.luoi ?? []) { nhomThem.remove(m); m.dispose(); }
      const g = await lay(mo);
      const luoi: THREE.InstancedMesh[] = [];
      if (g) {
        const goc = banSaoMau(g); const g0 = goc.getObjectByName('lod0') ?? goc;
        goc.updateMatrixWorld(true);
        const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const Y = new THREE.Vector3(0, 1, 0); const P = new THREE.Vector3(); const S = new THREE.Vector3();
        g0.traverse((o) => {
          const m = o as THREE.Mesh; if (!m.isMesh || m.userData.khongVaCham) return;
          const im = new THREE.InstancedMesh(m.geometry, m.material, dung.length);
          dung.forEach((t, i) => { const k = t.co * tiLeNgoai(mo); im.setMatrixAt(i, M.compose(P.set(t.x, t.y ?? cao(t.x, t.z), t.z), Q.setFromAxisAngle(Y, t.xoay), S.set(k, k, k)).multiply(m.matrixWorld)); });
          im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
          im.userData.idsInst = dung.map((t) => t.id);
          nhomThem.add(im); luoi.push(im);
        });
      }
      instTheo.set(mo, { khoa, luoi });
    }
    for (const [mo, x] of instTheo) if ((theoMo.get(mo)?.length ?? 0) < NGUONG_INST) { for (const m of x.luoi) { nhomThem.remove(m); m.dispose(); } instTheo.delete(mo); }
    for (const t of ds) {
      if (t.loai !== 'them' || inst.has(t.id)) continue;
      con.add(t.id);
      let o = vatThe.get(t.id);
      // Đợt 9 Q12: "Đổi mẫu" -> dựng lại vật thể của bản đặt đó.
      if (o && o.userData.mo !== t.mo) { if (gizmo.object === o) gizmo.detach(); nhomThem.remove(o); vatThe.delete(t.id); o = undefined; }
      if (!o) {
        const g = await lay(t.mo);
        o = g ? banSaoMau(g) : new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial({ color: '#f59e0b' }));
        o.userData.mo = t.mo;
        o.userData.idThem = t.id;
        o.traverse((x) => { x.userData.idThem = t.id; });
        vatThe.set(t.id, o);
        nhomThem.add(o);
      }
      if (gizmo.object !== o || !gizmo.dragging) { o.position.set(t.x, t.y ?? cao(t.x, t.z), t.z); o.rotation.set(0, t.xoay, 0); o.scale.setScalar(t.co * tiLeNgoai(t.mo)); }
    }
    for (const [id, o] of vatThe) if (!con.has(id)) { nhomThem.remove(o); vatThe.delete(id); }
    nhomThem.visible = lop.moHinh;
  };

  // ---- Ghim địa danh / đơn vị (D1 qua API studio; không có máy chủ studio thì bản công khai - chỉ xem).
  let diaDanh: DiaDanhMay[] = [];
  /** Đợt 9 Q17: lược đồ thuộc tính tùy biến của điểm (quản trị định nghĩa). */
  let luocDo: Array<{ khoa: string; nhan: string; kieu: string }> = [];
  let donVi: DonViMay[] = [];
  const kieuGhim = new Map<string, THREE.SpriteMaterial>();
  const vatLieuGhim = (mau: string, vuong: boolean, mo: boolean) => {
    const k = `${mau}${vuong}${mo}`;
    if (!kieuGhim.has(k)) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d')!;
      g.fillStyle = mau; g.strokeStyle = '#0f172a'; g.lineWidth = 6;
      if (vuong) { g.fillRect(10, 10, 44, 44); g.strokeRect(10, 10, 44, 44); } else { g.beginPath(); g.arc(32, 32, 24, 0, Math.PI * 2); g.fill(); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      kieuGhim.set(k, new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false, transparent: true, opacity: mo ? 0.45 : 1 }));
    }
    return kieuGhim.get(k)!;
  };
  const ghimViTri = new Map<string, THREE.Vector3>();
  // Đợt 9 Q17 (W4.2): GOM CỤM ghim khi thu nhỏ - ghim chồng nhau trên màn hình (ô 40 điểm ảnh) thành một vòng có số đếm; bấm vòng = phóng tới.
  const ghimGom = new Set<string>();
  const nhomCum = new THREE.Group(); canh.add(nhomCum);
  const vlCum = new Map<number, THREE.SpriteMaterial>();
  const vatLieuCum = (n: number) => {
    if (!vlCum.has(n)) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
      g.fillStyle = '#1d4ed8'; g.strokeStyle = '#e2e8f0'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = '700 26px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n > 99 ? '99+' : String(n), 32, 34);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      vlCum.set(n, new THREE.SpriteMaterial({ map: tx, depthTest: false, sizeAttenuation: false, transparent: true }));
    }
    return vlCum.get(n)!;
  };
  const gomGhim = () => {
    huy(nhomCum); ghimGom.clear();
    const mh = [...ghimViTri].map(([k, p]) => { const s2 = raManHinh(p.x, p.y, p.z); return s2 ? { ma: k, x: s2[0], y: s2[1] } : null; }).filter((x): x is { ma: string; x: number; y: number } => Boolean(x));
    for (const c of gomCum(mh, 40)) {
      if (c.ma.length < 2) continue;
      const pts = c.ma.map((k) => ghimViTri.get(k)!);
      const p = pts.reduce((a, q) => a.add(q), new THREE.Vector3()).multiplyScalar(1 / pts.length);
      const sp = new THREE.Sprite(vatLieuCum(c.ma.length)); sp.position.copy(p); sp.scale.setScalar(0.034); sp.renderOrder = 21; sp.userData.cum = c.ma;
      nhomCum.add(sp);
      for (const k of c.ma) ghimGom.add(k);
    }
    for (const s2 of nhomGhim.children) s2.visible = !ghimGom.has(s2.userData.khoa as string);
  };
  const veGhim = () => {
    for (const o of [...nhomGhim.children]) nhomGhim.remove(o);
    ghimViTri.clear();
    const dat = (khoa: string, kinh: number, vi: number, vl: THREE.SpriteMaterial) => {
      const [x, z] = sangCanh(kinh, vi, gocUtm);
      const p = new THREE.Vector3(x, cao(x, z) + 6, z);
      const s = new THREE.Sprite(vl); s.position.copy(p); s.scale.setScalar(0.028); s.renderOrder = 20; s.userData.khoa = khoa;
      nhomGhim.add(s); ghimViTri.set(khoa, p);
    };
    if (lop.diaDanh) for (const g of diaDanh) dat(`dd:${g.ma}`, g.kinhDo, g.viDo, vatLieuGhim(MAU_DD[g.loai] ?? '#e2e8f0', false, !g.hienThi));
    if (lop.donVi) for (const g of donVi) dat(`dv:${g.ma}`, g.kinhDo, g.viDo, vatLieuGhim('#60a5fa', true, !g.hienThi));
  };
  const napGhim = async () => {
    if (quyen.coMay) {
      const [a, b] = await Promise.all([api<DiaDanhMay[]>('/api/studio/dia-danh'), api<DonViMay[]>('/api/studio/don-vi')]);
      diaDanh = a.data ?? []; donVi = b.data ?? [];
      const ld = await api<Array<{ khoa: string; nhan: string; kieu: string }>>('/api/studio/luoc-do-diem'); luocDo = ld.data ?? [];
    } else {
      const c = await api<{ diaDanh: DiaDanhMay[]; donVi: DonViMay[] }>('/api/ban-do-3d/public?kem=don-vi');
      diaDanh = (c.data?.diaDanh ?? []).map((x) => ({ ...x, hienThi: 1, thuTu: 0 })); donVi = (c.data?.donVi ?? []).map((x) => ({ ...x, hienThi: 1, thuTu: 0 }));
    }
    veGhim();
    datKhuonVien();
  };

  // ================================================================ trạng thái chọn / vẽ
  let cc: CongCu = 'chon';
  let dinhChon = -1;
  let dangVe: Diem[] = [];
  let conTro: THREE.Vector3 | null = null;
  let moDangChon: string | null = null;
  const tuyChon = { rai: { cheDo: 'net' as 'net' | 'vung', mau: ['xoai', 'dua', 'cay-rung'], matDo: 150, coMin: 0.8, coMax: 1.25, docToiDa: 30, cachToiThieu: 4, tranhDuong: true, tranhNha: true, banKinh: 15 }, veCho: null as { kieu: 'lo' | 'tach'; id: string } | null, co: { kieu: 'cham' as KieuCo | 'cham' | 'son', banKinh: 60, cuong: 2, falloff: 'muot' as Falloff, apLuc: true, muc: null as number | null, lop: 'co' as LopDat, tuDong: false, banKinhSon: 6 }, mauNhanh: 'nha' as 'nha' | 'vong-xoay' | 'cong-vien' | 'pin-mat-troi' | 'cong-chao', ct: { rong: 6, sau: 14, soTang: 2, mai: 'doc-2' as CongTrinhTs['mai']['kieu'], thang: 'U' as NonNullable<CongTrinhTs['cauThang']>[number]['kieu'] }, kieuHt: 'cau-be-tong' as KieuHt, kieuHh: 'o-ga' as KieuHh, cap: 'residential' as CapDuong, caoNha: 4.5, kieuNha: 'nha' as 'nha' | 'chua', tuVuong: true, kieuVung: 'khu-cam' as KieuVung, banKinh: 60, doi: 5, bam: true, matCatTheoGoc: true };
  let dangVeBat: Array<KetQuaBam | null> = [];
  // Đợt 9 Q17 (W4.2): CÔNG CỤ ĐO - điểm đo riêng (không phải thao tác), khép vùng để đo diện tích.
  let diemDo: Diem[] = [];
  let khepDo = false;
  /** Công cụ đang vẽ ĐA GIÁC khép (vùng, nhà, rải theo vùng). */
  const veDaGiac = () => cc === 'vung' || cc === 'nha' || (cc === 'rai' && tuyChon.rai.cheDo === 'vung');
  /** Đợt 7: di chuyển CẢ đối tượng (phím M) và bản sao (Ctrl+C / Ctrl+V). */
  let diChuyen: { id: string; hinh: Diem[]; tu: Diem } | null = null;
  // E0: bộ nhớ tạm chép / dán NHIỀU đối tượng, sống qua tải lại trong tab (sessionStorage - không xin quyền clipboard hệ thống).
  const khoPhien = ((): Storage | null => { try { return window.sessionStorage; } catch { return null; } })();
  let banSao: ThaoTac[] = TS.docBanSao(khoPhien);
  // E2c: DÁN CHUẨN HOÁ - điểm gốc lúc Ctrl+C (null = tâm nhóm) + chế độ ĐẶT (bóng mờ theo con trỏ; bấm / Ctrl+V đặt, R xoay 90 độ, Esc thôi).
  let gocSao: Diem | null = null;
  let datDan: { quay: number; tai: Diem | null } | null = null;
  // E2c: lấy điểm trên bản đồ cho LẬT theo đường tự vẽ (2 điểm) / XOAY quanh điểm bấm (1 điểm, góc `gocXoayDiem` độ, dương = kim đồng hồ).
  let layDiem: { viec: 'lat' | 'xoay'; diem: Diem[] } | null = null;
  let gocXoayDiem = 90;
  /** E0: ĐOẠN đang chọn của tuyến (giữa đỉnh i và i+1) - bấm chấm xám giữa đoạn; -1 = không. */
  let doanChon = -1;
  /** Con trỏ đang ở trên khung bản đồ (không phải trên bảng) - Ctrl+V dán tại con trỏ, không thì giữa khung nhìn. */
  let troTrenKhung = false;
  let kv: KhuonVien | null = null;
  // E2b: CHẾ ĐỘ THÀNH PHẦN của MỘT hình đang chọn (phím 1 / 2 / 3 khi công cụ Chọn): đỉnh / cạnh chọn NHIỀU; null = sửa như cũ.
  let cheDoTP: BD.CheDoTP | null = null;
  let tpDinh: number[] = [];
  let tpCanh: number[] = [];
  let tamTP: Diem | null = null;
  const gizmoTP = tao('div', { lop: 'gizmo-tp', hidden: true },
    tao('div', { lop: 'tp-xoay', title: 'Kéo vòng để xoay các đỉnh chọn quanh tâm (bắt lưới: 15 độ)' }),
    tao('div', { lop: 'tp-doi', title: 'Kéo để dời các đỉnh chọn (bắt lưới: 1 m)' }));
  // Vòng xoay là nét SVG (chỉ NÉT nhận chuột - lòng vòng vẫn bấm được đỉnh bên dưới).
  {
    const ns = 'http://www.w3.org/2000/svg';
    const sv = document.createElementNS(ns, 'svg'); const vo = document.createElementNS(ns, 'circle');
    for (const [k, v] of [['viewBox', '0 0 68 68'], ['width', '68'], ['height', '68']]) sv.setAttribute(k, v);
    for (const [k, v] of [['cx', '34'], ['cy', '34'], ['r', '30']]) vo.setAttribute(k, v);
    sv.append(vo); gizmoTP.querySelector('.tp-xoay')!.append(sv);
  }
  khung.append(gizmoTP);
  /** Gán ở phần con trỏ (cần `raManHinh`); gọi mỗi khung khi tay cầm đang hiện. */
  let datViTriGizmoTP = () => undefined as void;

  const opCua = (id: string) => ds.find((t) => t.id === id && t.loai !== 'an' && t.loai !== 'sua-duong' && t.loai !== 'sua-nha');
  const hinhChon = (): Diem[] | null => (chon?.kieu === 'tao' ? TS.hinhCua(opCua(chon.id)) : null);
  const khepChon = () => { const t = chon?.kieu === 'tao' ? opCua(chon.id) : undefined; return t?.loai === 'them-nha' || t?.loai === 'vung'; };
  /** E2b: vào được chế độ thành phần = công cụ Chọn + đúng MỘT hình (đường / hạ tầng / nhà / vùng mới) đang chọn. */
  const coTP = () => cc === 'chon' && !chonThem.length && Boolean(hinhChon()) && !kv?.dangSua();
  const tpBat = () => cheDoTP !== null && coTP();
  /** Đỉnh mà phép biến đổi thành phần áp lên: chế độ Cạnh = hai đầu các cạnh chọn. */
  const dinhTP = (): number[] => {
    const h = hinhChon();
    if (!h || !tpBat()) return [];
    return cheDoTP === 'canh' ? BD.dinhCuaCanh(tpCanh, h.length, khepChon()) : BD.chiSoHopLe(h.length, tpDinh);
  };

  // Đợt 9 Q10 (Z5): các tuyến chọn THÊM (Shift) - tô tím; `thongTinTuyen` lấy hình + thuộc tính của một tuyến (vẽ mới / sinh).
  let chonThem: Chon[] = [];
  // ---- Đợt 9 Q16 (W4.3 khóa / ẩn / cô lập; Outliner): chỉ ở studio, nhớ trên máy - không vào gói thế giới.
  const docBo = (k: string) => { try { return new Set<string>(JSON.parse(kho?.getItem(k) ?? '[]') as string[]); } catch { return new Set<string>(); } };
  const anDT = docBo('ban-do-3d.studio-an'); const khoaDT = docBo('ban-do-3d.studio-khoa');
  const luuBo = () => { try { kho?.setItem('ban-do-3d.studio-an', JSON.stringify([...anDT])); kho?.setItem('ban-do-3d.studio-khoa', JSON.stringify([...khoaDT])); } catch { /* riêng tư */ } };
  const laTuyen = (c: Chon): boolean => Boolean(c) && (c!.kieu === 'duong-sinh' || (c!.kieu === 'tao' && opCua(c!.id)?.loai === 'them-duong'));
  const thongTinTuyen = (c: Chon) => {
    if (!c) return null;
    if (c.kieu === 'duong-sinh') {
      const x = duongHien.find((q) => q.id === c.id);
      if (!x) return null;
      const { cap, rong, ten, diem, ...con } = x.d as Duong & SuaDuong;
      return { id: c.id, moi: false, cap, rong, ten, diem, thuocTinh: Object.fromEntries(Object.entries(con).filter(([k]) => ['mat', 'matNen', 'tocDo', 'tocMin', 'motChieu', 'viaHe', 'ranh', 'sauRanh', 'cachCong', 'phanCach', 'cotDoc', 'vachKe', 'gachHe', 'gachHeDoan'].includes(k))) };
    }
    const t = opCua(c.id);
    if (t?.loai !== 'them-duong') return null;
    const { loai: _l, id: _i, cap, rong, ten, diem, ...con } = t;
    return { id: c.id, moi: true, cap, rong, ten, diem, thuocTinh: con as Record<string, unknown> };
  };
  const veChon = () => {
    huy(nhomChon);
    const ve1 = (v: readonly Diem[], khep: boolean) => nhomChon.add(net(v, '#38bdf8', khep, 2));
    for (const c of chonThem) {
      const x = thongTinTuyen(c); if (x) { nhomChon.add(net(x.diem, '#c084fc', false, 2.2)); continue; }
      const t = c ? opCua(c.id) : undefined; const v = t ? CN.viTriOp(t) : null;
      if (t && v) { const h = TS.hinhCua(t); nhomChon.add(net(h ?? Array.from({ length: 16 }, (_, i): Diem => [v[0] + Math.cos((i / 16) * Math.PI * 2) * 3, v[1] + Math.sin((i / 16) * Math.PI * 2) * 3]), '#c084fc', !h || t.loai !== 'them-duong', 2.2)); }
    }
    if (chon?.kieu === 'duong-sinh') { const id = chon.id; const x = duongHien.find((q) => q.id === id); if (x) ve1(x.d.diem, false); }
    if (chon?.kieu === 'nha-sinh') { const id = chon.id; const x = nhaHien.find((q) => q.id === id); if (x) ve1(x.n.vong, true); }
    // E2d: ghim đang chọn đã gắn tòa -> viền hổ phách quanh khung tòa + nét nối ghim -> tâm tòa.
    if (chon?.kieu === 'dia-danh' || chon?.kieu === 'don-vi') {
      const g = GT.ganCua(ds, chon.kieu === 'don-vi' ? 'dv' : 'dd', chon.id);
      const pg = ghimViTri.get(`${chon.kieu === 'don-vi' ? 'dv' : 'dd'}:${chon.id}`);
      if (g) { nhomChon.add(net(GT.noVong(g.vong, 0.8), '#f59e0b', true, 3)); if (pg) nhomChon.add(net([[pg.x, pg.z], GT.tamVong(g.vong)], '#f59e0b', false, 1.5)); }
    }
    const h = hinhChon();
    if (h) {
      const khep = khepChon();
      ve1(h, khep);
      if (!khep && doanChon >= 0 && doanChon < h.length - 1) nhomChon.add(net([h[doanChon], h[doanChon + 1]], '#f43f5e', false, 3.5));
      if (tpBat() && cheDoTP === 'canh') for (const i of BD.chiSoHopLe(BD.soCanh(h.length, khep), tpCanh)) nhomChon.add(net([h[i], h[(i + 1) % h.length]], '#f43f5e', false, 3.5));
      if (tpBat() && cheDoTP === 'mat' && tpDinh.length) nhomChon.add(net(h, '#fb923c', true, 3.5));
      const dinh = new THREE.BufferGeometry().setFromPoints(h.map(([x, z]) => new THREE.Vector3(x, cao(x, z) + 2, z)));
      const mau = new Float32Array(h.length * 3);
      const doDinh = new Set(tpBat() ? dinhTP() : [dinhChon]);
      h.forEach((_, i) => { const c = new THREE.Color(doDinh.has(i) ? '#f43f5e' : tpBat() ? '#fde68a' : '#ffffff'); mau.set([c.r, c.g, c.b], i * 3); });
      dinh.setAttribute('color', new THREE.BufferAttribute(mau, 3));
      const pd = new THREE.Points(dinh, new THREE.PointsMaterial({ size: 11, sizeAttenuation: false, vertexColors: true, depthTest: false }));
      pd.renderOrder = 30; nhomChon.add(pd);
      const giua: THREE.Vector3[] = [];
      for (let i = 0; i < h.length - (khep ? 0 : 1); i += 1) { const a = h[i]; const b = h[(i + 1) % h.length]; const x = (a[0] + b[0]) / 2; const z = (a[1] + b[1]) / 2; giua.push(new THREE.Vector3(x, cao(x, z) + 2, z)); }
      const pg = new THREE.Points(new THREE.BufferGeometry().setFromPoints(giua), new THREE.PointsMaterial({ size: 7, sizeAttenuation: false, color: '#94a3b8', depthTest: false }));
      pg.renderOrder = 29; nhomChon.add(pg);
    }
    const o = chon?.kieu === 'tao' ? vatThe.get(chon.id) : undefined;
    if (o) gizmo.attach(o); else gizmo.detach();
    // E2b: tay cầm 2D (dời + vòng xoay) ở tâm các đỉnh chọn.
    tamTP = h && tpBat() ? BD.tamDinh(h, dinhTP()) : null;
    gizmoTP.hidden = !tamTP;
    datViTriGizmoTP();
    for (const m of ['dinh', 'canh', 'mat'] as const) for (const e of document.querySelectorAll(`#cong-cu [data-r="tp-${m}"], #cong-cu [data-r="ng-tp-${m}"]`)) e.setAttribute('aria-pressed', String(tpBat() && cheDoTP === m));
  };
  const veDangVe = () => {
    huy(nhomVe);
    if (!dangVe.length) return;
    const khep = veDaGiac();
    const mau = cc === 'rai' ? '#4ade80' : cc === 'ha-tang' ? MAU_HT[tuyChon.kieuHt] : cc === 'duong' ? '#facc15' : cc === 'nha' ? '#f87171' : MAU_VUNG[tuyChon.kieuVung];
    const ds2: Diem[] = conTro ? [...dangVe, [conTro.x, conTro.z]] : dangVe;
    if (ds2.length >= 2) nhomVe.add(net(ds2, mau, khep && ds2.length >= 3, 2));
    const pd = new THREE.Points(new THREE.BufferGeometry().setFromPoints(dangVe.map(([x, z]) => new THREE.Vector3(x, cao(x, z) + 2, z))), new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, color: mau, depthTest: false }));
    pd.renderOrder = 30; nhomVe.add(pd);
  };

  // ================================================================ chữ trạng thái
  let henBao = 0;
  const bao = (chu: string) => { hoi('#trang-thai').textContent = chu; clearTimeout(henBao); henBao = window.setTimeout(() => { hoi('#trang-thai').textContent = ''; }, 6000); };
  const goiY = (chu: string | null) => { const g = hoi('#goi-y'); g.hidden = !chu; g.textContent = chu ?? ''; };

  // ================================================================ áp danh sách thao tác
  let vanDe: VanDe[] = [];
  const docToiDa = () => { try { return Number(kho?.getItem('ban-do-3d.studio-doc-toi-da')) || 12; } catch { return 12; } };
  let henKiem = 0;
  let bangPhai: string | null = null;
  // Khai báo trước (gán ở dưới) - các hàm vẽ bảng gọi chéo nhau.
  let veBangTrai: () => void = () => {};
  let veBangPhai: () => void = () => {};
  const kiemLai = () => {
    clearTimeout(henKiem);
    henKiem = window.setTimeout(() => {
      const coThat = new Set([...dlDuong.duong.map((x) => maGoc.get(x)!), ...dlNha.nha.map((x) => maNhaGoc.get(x)!), ...ds.filter((t) => t.loai === 'them' || t.loai === 'them-duong' || t.loai === 'them-nha').map((t) => t.id)]);
      vanDe = kiemTheGioi(ds, {
        duong: duongHien.map((x) => ({ id: x.id, diem: x.d.diem })), nha: nhaHien.map((x) => ({ id: x.id, vong: x.n.vong })),
        trenDuong: (x, z, le) => chiMuc.tren(x, z, le),
        trongVungChoi: ranh ? (x, z) => trongVungChoi(ranh, x, z) : undefined,
        boQua: ds.filter((t) => (t.loai === 'an' || t.loai === 'sua-duong' || t.loai === 'sua-nha') && !coThat.has(t.id)).map((t) => t.id),
      });
      for (const id of daChuyenDat) {
        const t = ds.find((x): x is Extract<ThaoTac, { loai: 'them-duong' }> => x.loai === 'them-duong' && x.id === id);
        if (t && t.cap === 'tertiary') vanDe.push({ muc: 'canh-bao', ma: 'chuyen-duong-dat', id, x: t.diem[0][0], z: t.diem[0][1], tb: `"${t.ten ?? 'Đường chưa có tên'}": đã tự chuyển "Đường đất" -> Đường xã + mặt Đường đất cứng - rà lại loại đường / mặt đường.` });
      }
      // Đợt 9 Q13: cảnh báo của công trình tham số (bậc thang ngoài 600-630 mm, cửa không vừa, cầu thang / lỗ sàn lòi ra ngoài...).
      for (const t of ds) if (t.loai === 'cong-trinh-ts') for (const tb of dungCongTrinhTs(t.ts).canhBao) vanDe.push({ muc: 'canh-bao', ma: 'cong-trinh-ts', id: t.id, x: t.x, z: t.z, tb: `${t.ten ?? 'Công trình tham số'}: ${tb}` });
      // Đợt 9 Q18: thay đổi NGOÀI phạm vi khu vực được giao (máy chủ sẽ chặn gửi duyệt / xuất bản).
      if (phamVi && banPhat) for (const id of ngoaiPhamVi(banPhat.ds, ds, phamVi).slice(0, 50)) { const t = opCua(id) ?? banPhat.ds.find((x) => x.id === id); const v = t ? CN.viTriOp(t) : null; vanDe.push({ muc: 'loi', ma: 'ngoai-pham-vi', id, x: v?.[0] ?? 0, z: v?.[1] ?? 0, tb: `${t ? tenOp(t) : id}: ngoài khu vực bạn được giao - máy chủ sẽ từ chối.` }); }
      // Đợt 9 Q17 (W4.2): vùng TỰ CẮT + CHỒNG LẤN giữa các vùng (> 1 m2).
      const dsV = ds.filter((t): t is Extract<ThaoTac, { loai: 'vung' }> => t.loai === 'vung');
      for (const v of dsV) if (diemTuCat(v.vong).length) vanDe.push({ muc: 'loi', ma: 'vung-tu-cat', id: v.id, x: v.vong[0][0], z: v.vong[0][1], tb: `Vùng "${tenOp(v)}" tự cắt - sửa đỉnh để viền không vắt chéo.` });
      for (let i = 0; i < dsV.length; i += 1) for (let j = i + 1; j < dsV.length; j += 1) {
        try { const a = dienTichChong({ vong: dsV[i].vong, lo: dsV[i].lo ?? [] }, { vong: dsV[j].vong, lo: dsV[j].lo ?? [] }); if (a > 1) vanDe.push({ muc: 'canh-bao', ma: 'vung-chong', id: dsV[i].id, x: dsV[i].vong[0][0], z: dsV[i].vong[0][1], tb: `Vùng "${tenOp(dsV[i])}" chồng lên "${tenOp(dsV[j])}" ${dinhDienTich(a)}.` }); } catch { /* đa giác hỏng: đã báo tự cắt */ }
      }
      // Đợt 9 Q11 (W4.2): đường vẽ mới DỐC quá ngưỡng (cấu hình ở bảng đường, mặc định 12%).
      for (const t of ds) if (t.loai === 'them-duong') {
        const doc = doDocTuyen(t.diem, cao);
        if (doc.lonNhat > docToiDa()) vanDe.push({ muc: 'canh-bao', ma: 'doc-qua', id: t.id, x: t.diem[0][0], z: t.diem[0][1], tb: `"${t.ten ?? 'Đường chưa có tên'}": dốc ${doc.lonNhat.toFixed(1)}% (> ${docToiDa()}%) - xe khó lên, cân nhắc đường vòng hoặc san nền.` });
      }
      // E2d: đơn vị chưa gắn tòa, liên kết trỏ tòa đã xóa / đã dời, liên kết thừa.
      const viTriGhim = (g: { kinhDo: number; viDo: number }) => { const [x, z] = sangCanh(g.kinhDo, g.viDo, gocUtm); return { x, z }; };
      noiVao(vanDe, GT.kiemGan(ds, { donVi: donVi.map((g) => ({ ma: g.ma, ten: g.ten, ...viTriGhim(g) })), diaDanh: diaDanh.map((g) => ({ ma: g.ma, ten: g.ten, ...viTriGhim(g) })) }, (toa) => (toa.startsWith('ct:') && !kv ? undefined : khungTheo(toa))));
      const soLoi = vanDe.filter((v) => v.muc === 'loi').length;
      const dem = hoi('#dem-van-de');
      dem.textContent = vanDe.length ? String(vanDe.length) : '';
      dem.style.background = soLoi ? '#b91c1c' : '';
      if (bangPhai === 'van-de') veBangPhai();
    }, 250);
  };
  const capNhatDem = () => {
    const td = TS.soSanhGoi(gocHt.ds, ds);
    hoi('#so-thay-doi').textContent = String(td.length);
    hoi<HTMLButtonElement>('#hoan-tac').disabled = !lichSu.coHoanTac;
    hoi<HTMLButtonElement>('#lam-lai').disabled = !lichSu.coLamLai;
    return td;
  };
  const apDs = (moi: ThaoTac[]) => {
    ds = anDT.size ? moi.filter((t) => !anDT.has(t.id)) : moi;
    TS.luuNhap(kho, moi);
    // Đối tượng ẨN (Outliner) không vẽ / không chọn được - vẽ từ danh sách đã lọc rồi trả lại danh sách thật.
    veDat(); tinhHien(); veDuong(); veNha(); veVung(); veNetDat(); veBienBao(); veHaTang(); veCtts(); veSon(); veRai(); void veThem(); veTrangThai();
    ds = moi;
    // Khuôn viên đặt theo đường (dời khỏi lòng đường như trò chơi) - đường đổi thì đặt lại; không thì chỉ dựng lại phần sửa.
    if (kv) { if (duongVuaDoi) datKhuonVien(); else kv.veLai(); }
    duongVuaDoi = false;
    if (chon?.kieu === 'tao' && !opCua(chon.id)) { chon = null; dinhChon = -1; }
    if (chon?.kieu === 'duong-sinh' && !duongHien.some((x) => x.id === chon!.id)) chon = null;
    veChon(); capNhatDem(); kiemLai();
    if (bangPhai === 'thay-doi' || bangPhai === 'lich-su') veBangPhai();
    veBangTrai();
  };
  // Kế hoạch R4 (22/10/2026): ngoài xã (trong vành đai 5 km) chỉ sửa độ cao / vùng / rải / sơn đất - chặn NGAY khi đặt (Worker chặn lại lần
  // nữa lúc gửi duyệt / xuất bản). Chỉ xét thao tác vừa thêm / đổi.
  // Hộp vành = lõi + 147 ô x 30 m (tools/geo/dung-vanh-dai.mjs, vanh-dai.json `loi`).
  const hopVanhSua = { x0: mt.x0 - 4410, z0: mt.z0 - 4410, x1: mt.x0 + (mt.cot - 1) * mt.buoc + 4410, z1: mt.z0 + (mt.hang - 1) * mt.buoc + 4410 };
  const apLenh = (moi: ThaoTac[]): boolean => {
    if (ranh) {
      const cu = new Map(ds.map((t) => [t.id, JSON.stringify(t)]));
      const loiVung = kiemVungSua(moi.filter((t) => cu.get(t.id) !== JSON.stringify(t)), ranh.vong[0], hopVanhSua);
      if (loiVung.length) { bao(chuLoiVung(loiVung[0])); return false; }
    }
    lichSu.them(moi); apDs(moi);
    return true;
  };

  const veCanhGoc = () => {
    const p = hoi('#canh-goc');
    const lech = Boolean(banPhat && banPhat.bam !== gocHt.bam);
    p.hidden = !lech;
    if (!lech) return;
    p.replaceChildren('Bản đang phát hành đã đổi từ khi bạn bắt đầu bản nháp (có người vừa xuất bản). ', nut('Tải bản mới vào nháp', () => napBanPhat()), ' ', nut('Giữ nháp', () => { p.hidden = true; }));
  };
  const napBanPhat = () => {
    if (!banPhat) { bao('Không đọc được bản đang phát hành.'); return; }
    if (TS.soSanhGoi(gocHt.ds, ds).length && !window.confirm('Bỏ các thay đổi chưa xuất bản trong nháp và nạp bản đang phát hành?')) return;
    gocHt = { bam: banPhat.bam, ds: banPhat.ds };
    TS.luuGoc(kho, gocHt.bam, gocHt.ds);
    apLenh([...banPhat.ds]);
    veCanhGoc();
    bao('Đã nạp bản đang phát hành vào nháp.');
  };

  // ================================================================ chọn đối tượng
  const viTriCua = (c: NonNullable<Chon>): Diem | null => {
    if (c.kieu === 'dia-danh' || c.kieu === 'don-vi') { const p = ghimViTri.get(`${c.kieu === 'dia-danh' ? 'dd' : 'dv'}:${c.id}`); return p ? [p.x, p.z] : null; }
    if (c.kieu === 'duong-sinh') { const x = duongHien.find((q) => q.id === c.id); return x ? x.d.diem[Math.floor(x.d.diem.length / 2)] : null; }
    if (c.kieu === 'nha-sinh') { const x = nhaHien.find((q) => q.id === c.id); return x ? tamDaGiac(x.n.vong) : null; }
    if (c.kieu === 'cong-trinh') return kv?.viTri(c.id) ?? null;
    if (c.kieu === 'ho') return dlHo.ho.find((h) => `ho:${h.osm}` === c.id)?.tam ?? null;
    const t = opCua(c.id) ?? gocHt.ds.find((q) => q.id === c.id);
    if (!t) return null;
    if (t.loai === 'them' || t.loai === 'do-cao' || t.loai === 'bien-bao' || t.loai === 'hu-hong' || t.loai === 'cong-trinh-ts') return [t.x, t.z];
    const h = TS.hinhCua(t);
    return h ? tamDaGiac(h) : null;
  };
  // Đợt 9 Q18: gán ở phần hiện diện (cuối khởi động) - trước đó là hàm rỗng.
  let khoaMemCua: (id: string) => string | null = () => null;
  let baoHienDien: () => Promise<void> = async () => undefined;
  const datChon = (c: Chon, bay = false, giuThem = false) => {
    if (kv?.dangSua() && !(c?.kieu === 'cong-trinh' && c.id === kv.dangSua())) kv.thoatSua();
    chon = c; dinhChon = -1; doanChon = -1; cheDoTP = null; tpDinh = []; tpCanh = [];
    // Chọn MỘT đối tượng (bấm, Cây đối tượng, tìm) bỏ các đối tượng chọn thêm; Ctrl + bấm bỏ một thì giữ phần còn lại.
    if (!c || !giuThem) chonThem = [];
    // Đợt 9 Q15: bản đang chọn của mẫu dùng instancing phải tách ra vật thể thật.
    if ((c?.kieu === 'tao' && opCua(c.id)?.loai === 'them') || instTheo.size) void veThem().then(() => { if (!c) return; const o = vatThe.get(c.id); if (o && chon?.id === c.id) gizmo.attach(o); });
    // Đợt 9 Q18: KHÓA MỀM - người khác đang chọn đối tượng này thì nhắc (vẫn cho sửa, tránh hai người ghi đè nhau).
    if (c) { const ai2 = khoaMemCua(c.id); if (ai2) bao(`${ai2} đang sửa đối tượng này (khóa mềm) - phối hợp trước khi sửa.`); if (quyen.coMay) void baoHienDien(); }
    veChon(); veBangTrai();
    if (bay && c) { const p = viTriCua(c); if (p) kn.bayToi(p[0], p[1]); }
  };
  const bayToiVanDe = (v: VanDe) => {
    kn.bayToi(v.x, v.z, 180);
    if (/^d[dv]:/.test(v.id)) { datChon({ kieu: v.id.startsWith('dv:') ? 'don-vi' : 'dia-danh', id: v.id.slice(3) }); return; }
    if (opCua(v.id)) datChon({ kieu: 'tao', id: v.id });
    else if (duongHien.some((x) => x.id === v.id)) datChon({ kieu: 'duong-sinh', id: v.id });
    else if (nhaHien.some((x) => x.id === v.id)) datChon({ kieu: 'nha-sinh', id: v.id });
  };

  // ================================================================ chiếu, tia, hit-test
  const tia = new THREE.Raycaster();
  const chuot = new THREE.Vector2();
  const ndc = (cx: number, cy: number) => { const r = ve.domElement.getBoundingClientRect(); chuot.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); return chuot; };
  const diemDat = (cx: number, cy: number): THREE.Vector3 | null => { tia.setFromCamera(ndc(cx, cy), may); return tia.intersectObjects(vanhStudio ? [diaHinh, vanhStudio.diaHinh] : [diaHinh], true)[0]?.point ?? null; };
  const raManHinh = (x: number, y: number, z: number): [number, number] | null => {
    const v = new THREE.Vector3(x, y, z).project(may);
    if (v.z > 1) return null;
    const r = ve.domElement.getBoundingClientRect();
    return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
  };
  const gan = (cx: number, cy: number, x: number, z: number, px = 10) => { const s = raManHinh(x, cao(x, z) + 2, z); return s ? Math.hypot(s[0] - cx, s[1] - cy) <= px : false; };
  const kcManHinhDoan = (cx: number, cy: number, a: Diem, b: Diem): number => {
    const sa = raManHinh(a[0], cao(a[0], a[1]), a[1]); const sb = raManHinh(b[0], cao(b[0], b[1]), b[1]);
    return sa && sb ? chieuLenDoan([cx, cy], sa, sb).kc : Infinity;
  };
  const trungDinh = (cx: number, cy: number): { kieu: 'dinh' | 'giua'; i: number } | null => {
    const h = hinhChon();
    if (!h) return null;
    for (let i = 0; i < h.length; i += 1) if (gan(cx, cy, h[i][0], h[i][1], 9)) return { kieu: 'dinh', i };
    const khep = khepChon();
    for (let i = 0; i < h.length - (khep ? 0 : 1); i += 1) { const a = h[i]; const b = h[(i + 1) % h.length]; if (gan(cx, cy, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 7)) return { kieu: 'giua', i }; }
    return null;
  };
  const trungGhim = (cx: number, cy: number): string | null => {
    let tot: string | null = null; let kc = 12;
    for (const [k, p] of ghimViTri) { if (ghimGom.has(k)) continue; const s = raManHinh(p.x, p.y, p.z); if (!s) continue; const l = Math.hypot(s[0] - cx, s[1] - cy); if (l < kc) { kc = l; tot = k; } }
    return tot;
  };
  /** Đối tượng dưới con trỏ, ưu tiên như iD: ghim > mô hình > đường mới > nhà mới > nhà sinh > vùng > đường sinh > nét địa hình. */
  // Đợt 9 Q16 (W4.4 lớp): khóa CẢ LỚP - đối tượng thuộc lớp đó không chọn được trên bản đồ.
  const khoaLop = new Set<string>();
  const lopCua = (c: NonNullable<Chon>): string => { if (c.kieu === 'duong-sinh') return 'duong'; if (c.kieu === 'nha-sinh') return 'nha'; const t = opCua(c.id); return !t ? '' : t.loai === 'them-duong' ? 'duong' : t.loai === 'them-nha' || t.loai === 'cong-trinh-ts' ? 'nha' : t.loai === 'vung' ? 'vung' : t.loai === 'them' ? 'moHinh' : t.loai === 'ha-tang' || t.loai === 'hu-hong' ? 'haTang' : ''; };
  const nhat = (cx: number, cy: number, p: THREE.Vector3 | null): Chon => { const c0 = nhat0(cx, cy, p); return c0 && (khoaDT.has(c0.id) || khoaLop.has(lopCua(c0))) ? null : c0; };
  const nhat0 = (cx: number, cy: number, p: THREE.Vector3 | null): Chon => {
    const g = trungGhim(cx, cy);
    if (g) return { kieu: g.startsWith('dd:') ? 'dia-danh' : 'don-vi', id: g.slice(3) };
    tia.setFromCamera(ndc(cx, cy), may);
    if (lop.moHinh) { const m = tia.intersectObjects(nhomThem.children, true)[0]; if (m) { const ids = m.object.userData.idsInst as string[] | undefined; const id = ids && m.instanceId !== undefined ? ids[m.instanceId] : m.object.userData.idThem as string; if (id) return { kieu: 'tao', id }; } }
    if (!p) return null;
    let duongTot: DuongHien | null = null;
    if (lop.duong) {
      let kc = 9;
      for (const x of duongHien) for (let i = 1; i < x.d.diem.length; i += 1) { const l = kcManHinhDoan(cx, cy, x.d.diem[i - 1], x.d.diem[i]); if (l < kc || (x.moi && l <= kc + 1)) { kc = l; duongTot = x; } }
      if (duongTot?.moi) return { kieu: 'tao', id: duongTot.id };
    }
    if (lop.nha) for (const [id, v] of [...vienCtts].reverse()) if (trongDaGiac(p.x, p.z, v)) return { kieu: 'tao', id };
    const nhaMoiTai = lop.nha ? nhaHien.find((x) => x.moi && trongDaGiac(p.x, p.z, x.n.vong)) : undefined;
    if (nhaMoiTai) return { kieu: 'tao', id: nhaMoiTai.id };
    const ct = lop.congTrinh ? kv?.trung(p.x, p.z) : null;
    if (ct) return { kieu: 'cong-trinh', id: ct };
    if (lop.nha) {
      const n = nhaHien.find((x) => trongDaGiac(p.x, p.z, x.n.vong));
      if (n) return { kieu: n.moi ? 'tao' : 'nha-sinh', id: n.id };
    }
    if (lop.vung) { const v = [...ds].reverse().find((t) => t.loai === 'vung' && trongDaGiac(p.x, p.z, t.vong)); if (v) return { kieu: 'tao', id: v.id }; }
    { const b = [...ds].reverse().find((t) => t.loai === 'bien-bao' && Math.hypot(t.x - p.x, t.z - p.z) < 2.5); if (b) return { kieu: 'tao', id: b.id }; }
    if (lop.haTang) {
      const hh = [...ds].reverse().find((t) => t.loai === 'hu-hong' && Math.hypot(t.x - p.x, t.z - p.z) < Math.max(1.5, t.r + 0.5));
      if (hh) return { kieu: 'tao', id: hh.id };
      let tot: string | null = null; let kc = 9;
      for (const t of ds) if (t.loai === 'ha-tang') for (let i = 1; i < t.diem.length; i += 1) { const l = kcManHinhDoan(cx, cy, t.diem[i - 1], t.diem[i]); if (l < kc) { kc = l; tot = t.id; } }
      if (tot) return { kieu: 'tao', id: tot };
    }
    if (duongTot) return { kieu: 'duong-sinh', id: duongTot.id };
    if (lop.net) { const n = ds.find((t) => t.loai === 'do-cao' && Math.hypot(t.x - p.x, t.z - p.z) < t.banKinh * 0.25); if (n) return { kieu: 'tao', id: n.id }; }
    if (lop.nuoc) { const h = dlHo.ho.find((x) => trongDaGiac(p.x, p.z, x.vong)); if (h) return { kieu: 'ho', id: `ho:${h.osm}` }; }
    return null;
  };

  // ---- Đợt 9 Q12: THƯ VIỆN TÀI NGUYÊN (bảng của công cụ Mô hình) - xem `thu-vien.ts`.
  const thuVien = taoThuVien({
    tep: mf.tep as Record<string, { tamGiac: number; duong?: string }>, api, coMay: () => quyen.coMay, sua: () => quyen.sua, ds: () => ds,
    dangChon: () => moDangChon,
    chonMau: (ma) => { moDangChon = ma; if (ma && cc !== 'mo-hinh') datCongCu('mo-hinh'); veBangTrai(); capNhatGoiY(); },
    chonBan: (id) => { datCongCu('chon'); datChon({ kieu: 'tao', id }, true); },
    bayToi: (x, z) => kn.bayToi(x, z, 120), bao: (x) => bao(x), veLai: () => veBangTrai(),
    khiDanhMuc: (dm) => { datNgoai(dm); void veThem(); },
    chupMau: async (ma) => { const g = await lay(ma, 9); return g ? anhXemTruoc(banSaoMau(g)) : null; },
  });
  void thuVien.napMay().then(() => { if (cc === 'mo-hinh') veBangTrai(); });
  // E1: ribbon dựng TRƯỚC các bộ nghe `#cong-cu button[data-cc|data-nhom]` bên dưới. Nút kiểu `phim` phát lại phím (đã đổi theo người
  // dùng) qua bộ xử lý phím chung nên hành vi y như bấm phím; bảng phụ / lệnh gọi thẳng.
  // Bật / tắt một lớp đã đổi trong `lop` (bảng Lớp + menu Lớp của ribbon).
  const apLop = (k: keyof typeof lop) => {
    if (k === 'nha') { if (nhaLuoi) nhaLuoi.visible = lop.nha; } else if (k === 'duong') { if (luoiDuong) luoiDuong.visible = lop.duong; }
    else if (k === 'moHinh') nhomThem.visible = lop.moHinh; else if (k === 'vung') nhomVung.visible = lop.vung;
    else if (k === 'diaDanh' || k === 'donVi') veGhim(); else if (k === 'net') nhomNet.visible = lop.net;
    else if (k === 'haTang') nhomHt.visible = lop.haTang; else if (k === 'nuoc') veHaTang(); else if (k === 'ranh') nhomRanh.visible = lop.ranh;
    else if (k === 'luoi') veLuoi(); else kv?.hien(lop.congTrinh);
  };
  const lamRibbon = (h: HanhDongRibbon) => {
    if ('bang' in h) moBangPhai(h.bang);
    else if ('phim' in h) dispatchEvent(new KeyboardEvent('keydown', { key: h.ctrl ? h.phim : (phimRieng[h.phim] ?? h.phim), ctrlKey: !!h.ctrl, shiftKey: !!h.shift }));
    else if ('lenh' in h) { if (h.lenh === 'an-giao-dien') document.body.classList.add('an-giao-dien'); else if (h.lenh === 'dan') vaoDatDan(); else if (h.lenh === 'thu-gon-trai') thuGon(!trai.classList.contains('thu-gon')); else if (h.lenh.startsWith('tp-')) lenhTP(h.lenh as LenhTP); else suaRibbon(h.lenh as LenhSua); }
    // E1b: menu Đường / Nhà / Hạ tầng = công cụ vẽ kèm tùy chọn; menu Lớp = bật / tắt lớp; nút mở hộp nhóm = khối bảng trái.
    else if ('tuy' in h) {
      if (h.tuy === 'cap') { tuyChon.cap = h.gt as CapDuong; datCongCu('duong'); } else if (h.tuy === 'kieuHt') { tuyChon.kieuHt = h.gt as KieuHt; datCongCu('ha-tang'); } else { tuyChon.kieuNha = h.gt as 'chua'; datCongCu('nha'); }
    } else if ('lop' in h) { const k = h.lop as keyof typeof lop; lop[k] = !lop[k]; apLop(k); if (bangPhai === 'du-lieu') veBangPhai(); }
    else if ('khoi' in h) moKhoi(h.khoi, 'mở tùy chọn này');
    else if ('truong' in h) denTruong(h.truong);
    else if ('lien' in h) location.assign(h.lien);
  };
  // E1b: tới ô nhập đầu tiên của tiêu đề / nhãn bắt đầu bằng một trong các chữ (thẻ Định dạng nhà: Tầng, Mái).
  const denTruong = (ten: readonly string[]) => {
    const ds = [...document.querySelectorAll<HTMLElement>('#bang-trai h3, #bang-trai label')];
    const e = ten.map((x) => ds.find((d) => (d.textContent ?? '').trim().toLowerCase().startsWith(x.toLowerCase()))).find(Boolean);
    if (!e) { bao(`Đối tượng đang chọn không có ô "${ten[0]}".`); return; }
    const o = e.tagName === 'LABEL' ? e.querySelector<HTMLElement>('input, select') : e.nextElementSibling?.querySelector<HTMLElement>('input, select');
    e.scrollIntoView({ block: 'nearest' }); o?.focus();
  };
  const ribbon = dungRibbon(hoi('#cong-cu'), lamRibbon, (g) => phimRieng[g] ?? g, kho, (h) => ('lop' in h ? lop[h.lop as keyof typeof lop] : null));
  // Đợt 9 Q16 (W4.4): nút Cây / Phương tiện = công cụ Mô hình lọc sẵn nhóm.
  for (const b of document.querySelectorAll<HTMLButtonElement>('#cong-cu button[data-nhom]')) b.addEventListener('click', () => { thuVien.datNhom(b.dataset.nhom as 'thuc-vat'); datCongCu('mo-hinh'); });
  // Thu gọn / mở bảng trái (nhớ trên máy).
  const trai = hoi('#trai');
  const thuGon = (v: boolean) => { trai.classList.toggle('thu-gon', v); try { kho?.setItem('ban-do-3d.studio-thu-gon', v ? '1' : '0'); } catch { /* riêng tư */ } requestAnimationFrame(() => kn.coGian()); };
  const nutThuGon = tao('button', { type: 'button', lop: 'nut-thu-gon', title: 'Thu gọn / mở bảng trái', textContent: '«' });
  nutThuGon.addEventListener('click', () => { thuGon(!trai.classList.contains('thu-gon')); nutThuGon.textContent = trai.classList.contains('thu-gon') ? '»' : '«'; });
  trai.prepend(nutThuGon);
  try { if (kho?.getItem('ban-do-3d.studio-thu-gon') === '1') { thuGon(true); nutThuGon.textContent = '»'; } } catch { /* riêng tư */ }
  // Kéo thả một ô mẫu từ thư viện vào khung 3D = đặt mô hình tại chỗ thả.
  ve.domElement.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('text/x-mau')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  ve.domElement.addEventListener('drop', (e) => {
    const ma = e.dataTransfer?.getData('text/x-mau');
    if (!ma) return;
    e.preventDefault();
    const p = diemDat(e.clientX, e.clientY);
    if (!p) { bao('Thả lên mặt đất trong vùng bản đồ.'); return; }
    const kq = TS.themMoHinh(ds, ma, p.x, p.z);
    apLenh(kq.ds);
    void veThem().then(() => { datCongCu('chon'); datChon({ kieu: 'tao', id: kq.id }); });
    bao(`Đã đặt "${thuVien.tenCua(ma)}" - kéo tay cầm để dời / xoay.`);
  });

  // ================================================================ vẽ
  // ---- BẮT ĐIỂM (đợt 7): đầu đường > đỉnh > trên cạnh (sẽ chèn đỉnh vào đường đó = nút giao thật) > góc 15 độ (Shift). Alt = không bắt.
  let batCuoi: KetQuaBam | null = null;
  const nhomBat = new THREE.Group();
  canh.add(nhomBat);
  const MAU_BAT: Record<KetQuaBam['kieu'], string> = { dau: '#22c55e', dinh: '#38bdf8', canh: '#f59e0b', goc: '#e879f9', giua: '#a3e635', giao: '#f43f5e', vuong: '#fb923c', truc: '#60a5fa', luoi: '#cbd5e1' };
  const NHAN_BAT: Record<KetQuaBam['kieu'], string> = { dau: 'đầu đường', dinh: 'đỉnh', canh: 'trên đường', goc: 'góc 15 độ', giua: 'giữa đoạn', giao: 'giao điểm', vuong: 'vuông góc', truc: 'thẳng trục X / Z', luoi: 'lưới' };
  // Đợt 9 Q16 (W4.2): bật / tắt TỪNG loại bắt điểm (bảng Lớp), nhớ trên máy.
  const loaiBam: LoaiBam = (() => { try { return { dau: true, dinh: true, canh: true, ...JSON.parse(kho?.getItem('ban-do-3d.studio-loai-bam') ?? '{}') }; } catch { return { dau: true, dinh: true, canh: true }; } })();
  const luuLoaiBam = () => { try { kho?.setItem('ban-do-3d.studio-loai-bam', JSON.stringify(loaiBam)); } catch { /* riêng tư */ } };
  const veBat = (k: KetQuaBam | null) => {
    huy(nhomBat);
    if (!k) return;
    const [x, z] = k.diem;
    const r0 = Math.max(0.8, metMoiDiemAnh(may, dk.target, khung.clientHeight) * 7);
    const v: Diem[] = Array.from({ length: 24 }, (_, i) => [x + Math.cos((i / 24) * Math.PI * 2) * r0, z + Math.sin((i / 24) * Math.PI * 2) * r0]);
    nhomBat.add(net(v, MAU_BAT[k.kieu], true, 2.5));
  };
  const moTaBat = (k: KetQuaBam | null) => (k ? ` · Bắt: ${NHAN_BAT[k.kieu]}${k.ten ? ` "${k.ten}"` : ''}` : '');
  const bam = (p: Diem, e: { altKey: boolean; shiftKey: boolean }, truoc?: Diem, bo?: string): Diem => {
    batCuoi = null;
    if (!tuyChon.bam || e.altKey) return p;
    const kcBam = Math.max(1.5, metMoiDiemAnh(may, dk.target, khung.clientHeight) * 10);
    const laDuong = cc === 'duong' || cc === 'ha-tang' || (chon?.kieu === 'tao' && (opCua(chon.id)?.loai === 'them-duong' || opCua(chon.id)?.loai === 'ha-tang'));
    const nguon = laDuong
      ? duongHien.map((x) => ({ id: x.id, ten: x.d.ten, diem: x.d.diem }))
      : nhaHien.map((x) => ({ id: x.id, diem: [...x.n.vong, x.n.vong[0]] as Diem[] }));
    if (!laDuong && dangVe.length >= 3) nguon.push({ id: '_dang-ve', diem: [dangVe[0]] });
    batCuoi = batDiem(p, nguon, kcBam, { truoc, goc: e.shiftKey, bo, loai: loaiBam });
    return batCuoi?.diem ?? p;
  };
  const capNhatGoiY = () => {
    if (kn.cheDo() === 'mat-dat') return;
    const g: Record<CongCu, string | null> = {
      chon: null,
      diem: 'Bấm lên bản đồ để đặt địa danh mới.',
      duong: dangVe.length
        ? `${dangVe.length} điểm · ${chieuDai(dangVe).toFixed(0)} m${conTro ? ` · đoạn ${Math.hypot(conTro.x - dangVe[dangVe.length - 1][0], conTro.z - dangVe[dangVe.length - 1][1]).toFixed(1)} m hướng ${huongDo(dangVe[dangVe.length - 1], [conTro.x, conTro.z]).toFixed(0)}°` : ''}${moTaBat(batCuoi)} - Enter / nhấp đúp để xong; Backspace bỏ điểm; Esc hủy; Shift: góc 15°; Alt: không bắt.`
        : `Bấm điểm đầu (bắt vào đầu / đỉnh / thân đường có sẵn để nối thành nút giao)${moTaBat(batCuoi)}.`,
      vung: dangVe.length ? `${dangVe.length} đỉnh - bấm lại đỉnh đầu hoặc Enter để khép; Esc hủy.` : 'Bấm từng đỉnh của vùng.',
      nha: dangVe.length ? `${dangVe.length} đỉnh - bấm lại đỉnh đầu hoặc Enter để xong${tuyChon.tuVuong ? ' (tự vuông góc)' : ''}; Esc hủy.` : 'Bấm từng góc nhà theo ảnh nền.',
      'mo-hinh': moDangChon ? `Bấm lên mặt đất để đặt "${moDangChon}".` : 'Chọn một mô hình ở bảng trái.',
      'ha-tang': dangVe.length ? `${NHAN_HT[tuyChon.kieuHt]}: ${dangVe.length} điểm · ${chieuDai(dangVe).toFixed(0)} m - Enter / nhấp đúp để xong; Esc hủy.` : `Bấm điểm đầu của ${NHAN_HT[tuyChon.kieuHt].toLowerCase()} (cầu: bắt hai đầu vào đường hai bên bờ).`,
      'cong-trinh': `Bấm lên mặt đất để đặt nhà ${tuyChon.ct.soTang} tầng ${tuyChon.ct.rong} x ${tuyChon.ct.sau} m.`,
      rai: tuyChon.rai.cheDo === 'net' ? 'Kéo giữ chuột để rải theo nét cọ.' : dangVe.length ? `${dangVe.length} đỉnh - bấm lại đỉnh đầu hoặc Enter để rải trong vùng.` : 'Bấm từng đỉnh của vùng rải.',
      do: diemDo.length ? `${diemDo.length} điểm - xem số đo ở bảng trái; Backspace bỏ điểm cuối, Esc xóa đo.` : 'Bấm các điểm cần đo (khoảng cách, góc, diện tích, tiết diện).',
      'hu-hong': `Bấm lên mặt đường để đặt ${NHAN_HH[tuyChon.kieuHh].toLowerCase()}.`,
      'dia-hinh': `Bấm để ${tuyChon.doi >= 0 ? 'nâng' : 'hạ'} ${Math.abs(tuyChon.doi)} m, bán kính ${tuyChon.banKinh} m.`,
    };
    goiY(g[cc]);
  };
  const huyVe = () => { dangVe = []; dangVeBat = []; veBat(null); veDangVe(); capNhatGoiY(); };
  const datCongCu = (m: CongCu) => {
    if (datDan) thoatDatDan();
    if (layDiem) thoiLayDiem();
    if (ganCho) thoiGan();
    if (dangVe.length && m !== cc) { dangVe = []; veDangVe(); }
    cc = m;
    for (const b of document.querySelectorAll<HTMLButtonElement>('#cong-cu button[data-cc]')) b.setAttribute('aria-pressed', String(b.dataset.cc === m));
    khung.classList.toggle('dang-ve', m !== 'chon');
    if (m !== 'chon' && m !== 'mo-hinh' && chon) { chon = null; dinhChon = -1; cheDoTP = null; veChon(); }
    if (m !== 'mo-hinh') moDangChon = null;
    capNhatGoiY(); veBangTrai();
  };
  for (const b of document.querySelectorAll<HTMLButtonElement>('#cong-cu button[data-cc]')) b.addEventListener('click', () => datCongCu(b.dataset.cc as CongCu));
  const taoRai = (o: { vong?: Diem[]; diem?: Diem[] }) => {
    const r = tuyChon.rai;
    if (!r.mau.length) { bao('Chọn ít nhất một mẫu để rải.'); return; }
    const id = `rai-${ds.reduce((n, t) => { const m = /^rai-(\d+)$/.exec(t.id); return m ? Math.max(n, Number(m[1])) : n; }, 0) + 1}`;
    const tron = (v: Diem[]) => v.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10] as Diem);
    apLenh([...ds, { loai: 'rai', id, mau: [...r.mau], ...(o.vong ? { vong: tron(o.vong) } : { diem: tron(o.diem!), banKinh: r.banKinh }), matDo: r.matDo, hat: Math.floor(Math.random() * 2 ** 30), coMin: r.coMin, coMax: r.coMax, docToiDa: r.docToiDa, cachToiThieu: r.cachToiThieu, tranhDuong: r.tranhDuong, tranhNha: r.tranhNha } as ThaoTac]);
    bao('Đã rải - mỗi lần rải là một thao tác hoàn tác được.');
  };
  const xongVe = () => {
    // Đợt 9 Q17: vẽ LỖ cho vùng / đường TÁCH vùng (bấm từ bảng vùng).
    const cho = tuyChon.veCho;
    if (cho && cho.kieu === 'lo' && cc === 'vung' && dangVe.length >= 3) {
      const v = opCua(cho.id); const vong = dangVe.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10] as Diem);
      tuyChon.veCho = null;
      dangVe = []; dangVeBat = []; veBat(null); veDangVe();
      if (v?.loai === 'vung') apLenh(ds.map((t) => (t.id === v.id && t.loai === 'vung' ? { ...t, lo: [...(t.lo ?? []), vong] } : t)));
      datCongCu('chon'); datChon({ kieu: 'tao', id: cho.id }); return;
    }
    if (cho && cho.kieu === 'tach' && cc === 'duong' && dangVe.length >= 2) {
      const v = opCua(cho.id); const duongCat = [...dangVe];
      tuyChon.veCho = null; dangVe = []; dangVeBat = []; veBat(null); veDangVe(); datCongCu('chon');
      if (v?.loai !== 'vung') return;
      let manh: ReturnType<typeof tachVung>;
      try { manh = tachVung({ vong: v.vong, lo: v.lo ?? [] }, duongCat); } catch { bao('Không tách được (viền vùng tự cắt?).'); return; }
      if (manh.length < 2) { bao('Đường không cắt ngang vùng - chưa tách được.'); datChon({ kieu: 'tao', id: v.id }); return; }
      let r: ThaoTac[] = ds.map((t) => (t.id === v.id ? { ...v, vong: manh[0].vong, ...(manh[0].lo.length ? { lo: manh[0].lo } : { lo: undefined }) } : t));
      for (const m of manh.slice(1)) { r = TS.themVung(r, v.kieu, m.vong); if (m.lo.length) { const id2 = r[r.length - 1].id; r = r.map((t) => (t.id === id2 && t.loai === 'vung' ? { ...t, lo: m.lo } : t)); } }
      apLenh(r); datChon({ kieu: 'tao', id: v.id }); bao(`Đã tách thành ${manh.length} vùng.`); return;
    }
    if (cc === 'rai' && tuyChon.rai.cheDo === 'vung' && dangVe.length >= 3) { const v = [...dangVe]; dangVe = []; dangVeBat = []; veBat(null); veDangVe(); taoRai({ vong: v }); return; }
    if (cc === 'duong' && dangVe.length >= 2) {
      const r = TS.themDuongMoi(ds, dangVe, tuyChon.cap);
      // Nối vào GIỮA đường có sẵn = chèn đỉnh vào đường đó (nút giao thật); mặt cắt lấy theo đường được nối đầu tiên.
      let ds2 = TS.noiVaoDuong(r.ds, dangVeBat, dangVe, (d0, q) => chenDinh(d0, q, 0.5));
      const goc = tuyChon.matCatTheoGoc ? dangVeBat.map((b) => (b?.id ? duongHien.find((x) => x.id === b.id) : undefined)).find(Boolean) : undefined;
      if (goc) ds2 = TS.suaThuocTinh(ds2, r.id, matCatCua(goc.d));
      const soNoi = dangVeBat.filter((b) => b?.id).length;
      dangVe = []; dangVeBat = []; veBat(null); veDangVe(); apLenh(ds2); datCongCu('chon'); datChon({ kieu: 'tao', id: r.id });
      if (soNoi) bao(`Đường mới nối ${soNoi} điểm vào đường có sẵn${goc ? `, mặt cắt lấy theo "${goc.d.ten ?? 'đường gốc'}"` : ''}.`);
      return;
    }
    if (cc === 'nha' && dangVe.length >= 3) {
      const v = tuyChon.tuVuong ? vuongGoc(dangVe) ?? dangVe : dangVe;
      const r = TS.themNhaMoi(ds, v, tuyChon.caoNha, tuyChon.kieuNha);
      dangVe = []; dangVeBat = []; veBat(null); veDangVe(); apLenh(r.ds); capNhatGoiY();
      bao(`Đã thêm nhà ${dienTich(v).toFixed(0)} m² - vẽ tiếp nhà kế bên, hoặc V để sửa.`);
      return; // ở lại công cụ Nhà: vẽ dãy nhà liên tiếp như trong video
    }
    if (cc === 'ha-tang' && dangVe.length >= 2) {
      const r = TS.themHaTang(ds, tuyChon.kieuHt, dangVe);
      dangVe = []; dangVeBat = []; veBat(null); veDangVe(); apLenh(r.ds); datCongCu('chon'); datChon({ kieu: 'tao', id: r.id }); return;
    }
    if (cc === 'vung' && dangVe.length >= 3) {
      const moi = TS.themVung(ds, tuyChon.kieuVung, dangVe);
      const id = moi[moi.length - 1].id;
      dangVe = []; dangVeBat = []; veBat(null); veDangVe(); apLenh(moi); datCongCu('chon'); datChon({ kieu: 'tao', id }); return;
    }
    bao(cc === 'duong' || cc === 'ha-tang' ? 'Tuyến cần ít nhất 2 điểm.' : 'Cần ít nhất 3 đỉnh.');
  };

  // ================================================================ địa danh qua API (lưu thẳng máy chủ, không qua nháp)
  const doiViTriGhim = async (khoa: string, p: THREE.Vector3 | null) => {
    if (!p) { veGhim(); return; }
    const [kinh, vi] = sangLonLat(p.x, p.z, gocUtm);
    const ma = khoa.slice(3);
    let r: KetQuaApi<unknown>;
    if (khoa.startsWith('dd:')) {
      const g = diaDanh.find((x) => x.ma === ma)!;
      r = await api(`/api/studio/dia-danh/${encodeURIComponent(ma)}`, 'PUT', { ten: g.ten, loai: g.loai, viDo: vi, kinhDo: kinh, moTa: g.moTa, lienKet: g.lienKet, hienThi: g.hienThi === 1, thuTu: g.thuTu });
    } else {
      const g = donVi.find((x) => x.ma === ma)!;
      r = await api(`/api/studio/don-vi/${encodeURIComponent(ma)}`, 'PUT', { ...g, viDo: vi, kinhDo: kinh, hienThi: g.hienThi === 1, kieu: g.kieu ?? '' });
    }
    bao(r.ok ? `Đã dời tới ${chuToaDo(kinh, vi)} - trò chơi nhận trong vài phút.` : r.message ?? 'Không lưu được.');
    await napGhim(); veBangTrai();
  };
  const moFormDiaDanhMoi = (xz: Diem) => {
    if (!quyen.sua) { bao(quyen.coMay ? 'Cần vai trò Biên tập để thêm địa danh.' : 'Chưa nối máy chủ studio - không thêm địa danh được.'); return; }
    const [kinh, vi] = sangLonLat(xz[0], xz[1], gocUtm);
    const gt = { ten: '', loai: 'tham-quan', moTa: '' };
    const loi = tao('p', { lop: 'loi', role: 'alert' } as Partial<HTMLParagraphElement>);
    const b = hoi('#bang-trai');
    b.replaceChildren(
      tao('h2', { textContent: 'Địa danh mới' }), tao('p', { lop: 'tam', textContent: chuToaDo(kinh, vi) }),
      oChu('Tên', '', (v) => { gt.ten = v; }, 200), oChon('Loại', 'tham-quan', NHAN_LOAI_DD, (v) => { gt.loai = v; }), oChu('Mô tả ngắn', '', (v) => { gt.moTa = v; }, 2000), loi,
      tao('div', { lop: 'hang' }, nut('Lưu địa danh', async () => {
        const r = await api<{ ma: string }>('/api/studio/dia-danh', 'POST', { ten: gt.ten, loai: gt.loai, viDo: vi, kinhDo: kinh, moTa: gt.moTa || null, hienThi: true });
        if (!r.ok || !r.data) { loi.textContent = r.message ?? 'Không lưu được.'; return; }
        await napGhim(); bao(`Đã thêm "${gt.ten}".`); datCongCu('chon'); datChon({ kieu: 'dia-danh', id: r.data.ma });
      }, 'chinh'), nut('Hủy', () => veBangTrai())),
    );
    (b.querySelector('input') as HTMLInputElement | null)?.focus();
  };

  // ================================================================ con trỏ trên bản đồ
  let xuong: { x: number; y: number } | null = null;
  // E2b: `nhom` = kéo CÁC ĐỈNH CHỌN (chế độ thành phần) - `tu` là điểm đất lúc nhấn, `chiSo` các đỉnh dời theo.
  let keo: { kieu: 'dinh' | 'giua' | 'ghim' | 'nhom'; i: number; khoa?: string; hinh?: Diem[]; chiSo?: number[]; tu?: Diem } | null = null;
  const lechLuoi = (v: number) => (batLuoi ? Math.round(v) : v);
  const dichNhom = (k: NonNullable<typeof keo>, p: THREE.Vector3) => BD.dichDinh(k.hinh!, k.chiSo!, lechLuoi(p.x - k.tu![0]), lechLuoi(p.z - k.tu![1]), khepChon());
  const nhanNoi = tao('div', { lop: 'nhan-noi', hidden: true });
  khung.append(nhanNoi);
  let khungCho = 0;
  let suKienCuoi: PointerEvent | null = null;
  const xuLyDi = () => {
    khungCho = 0;
    const e = suKienCuoi;
    if (!e) return;
    const p = diemDat(e.clientX, e.clientY);
    conTro = p;
    if (p) { const [kinh, vi] = sangLonLat(p.x, p.z, gocUtm); hoi('#toa-do').textContent = `${chuToaDo(kinh, vi)} · cao ${Math.round(p.y)} m · x ${Math.round(p.x)} z ${Math.round(p.z)}`; }
    if (keo && p) {
      if (keo.kieu === 'ghim') { const k = keo.khoa; const s = nhomGhim.children.find((o) => o.userData.khoa === k); s?.position.set(p.x, p.y + 6, p.z); return; }
      if (keo.kieu === 'nhom') { const r = dichNhom(keo, p); huy(nhomVe); nhomVe.add(net(r.hinh ?? keo.hinh!, r.loi ? '#f43f5e' : '#f8fafc', khepChon(), 2.5)); return; }
      const h = keo.hinh!;
      h[keo.i] = bam([p.x, p.z], e, undefined, chon?.id);
      veBat(batCuoi);
      huy(nhomVe);
      nhomVe.add(net(h, '#f8fafc', khepChon(), 2.5));
      return;
    }
    if (p && (cc === 'duong' || cc === 'vung' || cc === 'nha' || cc === 'ha-tang' || veDaGiac())) {
      const q = bam([p.x, p.z], e, dangVe[dangVe.length - 1]);
      conTro = new THREE.Vector3(q[0], cao(q[0], q[1]), q[1]);
      veBat(batCuoi);
      capNhatGoiY();
    } else if (!keo) veBat(null);
    if (layDiem?.viec === 'lat' && layDiem.diem.length === 1 && p) {
      const q = bam([p.x, p.z], e, layDiem.diem[0]);
      veBat(batCuoi); huy(nhomVe); nhomVe.add(net([layDiem.diem[0], q], '#fb923c', false, 3));
    }
    if (datDan) {
      const q = diemTro(e.clientX, e.clientY);
      datDan.tai = q ? bam([q.x, q.z], e) : null;
      veBat(q ? batCuoi : null);
      veBong();
    }
    if (diChuyen && p) {
      const t = opCua(diChuyen.id); const h0 = diChuyen.hinh;
      huy(nhomVe);
      if (t && h0) nhomVe.add(net(dichHinh(h0, p.x - diChuyen.tu[0], p.z - diChuyen.tu[1]), '#f8fafc', t.loai !== 'them-duong', 2.5));
    }
    if (dangVe.length) veDangVe();
    const g = trungGhim(e.clientX, e.clientY);
    // Đợt 9 Q16 (P8): nhãn TÊN khi rê chuột - ghim, hoặc đối tượng dưới con trỏ ở chế độ Chọn.
    const duoi = !g && cc === 'chon' && p && !keo ? nhat(e.clientX, e.clientY, p) : null;
    const tDuoi = duoi?.kieu === 'tao' ? opCua(duoi.id) : undefined;
    const tenGhim = g ? (g.startsWith('dd:') ? diaDanh.find((x) => `dd:${x.ma}` === g)?.ten : donVi.find((x) => `dv:${x.ma}` === g)?.ten) : tDuoi ? `${tenOp(tDuoi)} · ${TS.NHAN_LOAI[tDuoi.loai]}` : duoi?.kieu === 'duong-sinh' ? (duongHien.find((x) => x.id === duoi.id)?.d.ten ?? 'Đường (OSM)') : undefined;
    nhanNoi.hidden = !tenGhim;
    if (tenGhim) { const r = khung.getBoundingClientRect(); nhanNoi.textContent = tenGhim; nhanNoi.style.left = `${e.clientX - r.left}px`; nhanNoi.style.top = `${e.clientY - r.top}px`; }
    khung.classList.toggle('tren-diem', Boolean(g || (cc === 'chon' && trungDinh(e.clientX, e.clientY))));
  };
  const bamBanDo = (e: PointerEvent) => {
    const p = diemDat(e.clientX, e.clientY);
    if (datDan) { const q = diemTro(e.clientX, e.clientY); if (q) datBanDan(bam([q.x, q.z], e)); return; }
    if (layDiem) { if (p) xongLayDiem(bam([p.x, p.z], e, layDiem.diem[0])); return; }
    if (ganCho) { xongGan(nhat(e.clientX, e.clientY, p)); return; }
    if (diChuyen) {
      if (p) apLenh(TS.thayHinh(ds, diChuyen.id, dichHinh(diChuyen.hinh, p.x - diChuyen.tu[0], p.z - diChuyen.tu[1])));
      diChuyen = null; huy(nhomVe); capNhatGoiY();
      return;
    }
    if (cc === 'chon' && nhomCum.children.length) {
      for (const sp of nhomCum.children) { const s2 = raManHinh(sp.position.x, sp.position.y, sp.position.z); if (s2 && Math.hypot(s2[0] - e.clientX, s2[1] - e.clientY) < 16) { kn.bayToi(sp.position.x, sp.position.z, Math.max(80, may.position.distanceTo(dk.target) / 3)); return; } }
    }
    if (cc === 'chon' && kv?.dangSua()) { kv.chonPhan(kv.nhatPhan(ndc(e.clientX, e.clientY))); return; }
    if (tpBat()) {
      // E2b: bấm ngoài đỉnh / cạnh = bỏ phần chọn thành phần (Shift giữ); bấm trong hình ở chế độ Mặt = chọn cả mặt. Bấm đối tượng KHÁC thì
      // chọn nó như thường (thoát chế độ thành phần).
      if (trungDinh(e.clientX, e.clientY)) return;
      const c = nhat(e.clientX, e.clientY, p);
      if (!c || c.id === chon?.id) {
        if (cheDoTP === 'mat') tpDinh = c ? hinhChon()!.map((_, i) => i) : [];
        else if (!e.shiftKey) { tpDinh = []; tpCanh = []; }
        veChon(); veBangTrai(); return;
      }
    }
    if (cc === 'chon') {
      const c = nhat(e.clientX, e.clientY, p);
      // Đợt 9 Q10 (Z5): Shift + bấm tuyến khác = chọn THÊM; Ctrl + bấm tuyến đang chọn = bỏ chọn tuyến đó.
      if (e.shiftKey && chon && c && c.id !== chon.id && ((laTuyen(chon) && laTuyen(c)) || (chon.kieu === 'tao' && c.kieu === 'tao'))) {
        if (!chonThem.some((x) => x?.id === c.id)) chonThem.push(c);
        veChon(); veBangTrai(); return;
      }
      if ((e.ctrlKey || e.metaKey) && c && (c.id === chon?.id || chonThem.some((x) => x?.id === c.id))) {
        if (c.id === chon?.id) { const ke = chonThem.shift() ?? null; datChon(ke, false, true); } else { chonThem = chonThem.filter((x) => x?.id !== c.id); veChon(); veBangTrai(); }
        return;
      }
      chonThem = [];
      datChon(c); return;
    }
    if (!p) return;
    const xz: Diem = [p.x, p.z];
    if (cc === 'duong' || cc === 'vung' || cc === 'nha' || cc === 'ha-tang' || veDaGiac()) {
      if ((cc === 'duong' || cc === 'ha-tang') && dangVe.length >= 2 && gan(e.clientX, e.clientY, ...dangVe[dangVe.length - 1])) { xongVe(); return; }
      if (cc !== 'duong' && cc !== 'ha-tang' && dangVe.length >= 3 && gan(e.clientX, e.clientY, ...dangVe[0])) { xongVe(); return; }
      const q = bam(xz, e, dangVe[dangVe.length - 1]);
      dangVe.push(q); dangVeBat.push(batCuoi && batCuoi.id !== '_dang-ve' ? { ...batCuoi } : null);
      veDangVe(); capNhatGoiY(); return;
    }
    if (cc === 'mo-hinh') {
      if (!moDangChon) { const c = nhat(e.clientX, e.clientY, p); if (c?.kieu === 'tao' && opCua(c.id)?.loai === 'them') datChon(c); else bao('Chọn một mô hình ở bảng trái trước.'); return; }
      const kq = TS.themMoHinh(ds, moDangChon, p.x, p.z);
      apLenh(kq.ds);
      void veThem().then(() => datChon({ kieu: 'tao', id: kq.id }));
      return;
    }
    if (cc === 'dia-hinh' && tuyChon.co.kieu === 'cham') { apLenh(TS.themDoCao(ds, p.x, p.z, tuyChon.banKinh, tuyChon.doi)); return; }
    if (cc === 'dia-hinh') return; // nét cọ / sơn: xử lý ở `pointerdown` riêng
    if (cc === 'cong-trinh' && tuyChon.mauNhanh !== 'nha') {
      // Đợt 9 Q14 (đợt 8 P12): MẪU NHANH - sinh sẵn các thao tác thường dùng, sửa tiếp như đối tượng vẽ tay.
      const [x, z] = [p.x, p.z];
      let ds2: ThaoTac[] = [...ds]; let id = '';
      if (tuyChon.mauNhanh === 'vong-xoay') {
        const R = 14;
        const vong: Diem[] = Array.from({ length: 25 }, (_, i): Diem => [x + Math.cos((i / 24) * Math.PI * 2) * R, z + Math.sin((i / 24) * Math.PI * 2) * R]);
        vong[24] = [...vong[0]] as Diem;
        const r = TS.themDuongMoi(ds2, vong, 'tertiary', 'Vòng xoay'); ds2 = TS.suaThuocTinh(r.ds, r.id, { rong: 8, motChieu: true, tocDo: 30 }); id = r.id;
        ds2 = TS.themVung(ds2, 'vuon-cay', Array.from({ length: 16 }, (_, i): Diem => [x + Math.cos((i / 16) * Math.PI * 2) * (R - 5.5), z + Math.sin((i / 16) * Math.PI * 2) * (R - 5.5)]));
      } else if (tuyChon.mauNhanh === 'cong-vien') {
        const a = 22;
        ds2 = TS.themVung(ds2, 'vuon-cay', [[x - a, z - a], [x + a, z - a], [x + a, z + a], [x - a, z + a]]);
        id = ds2[ds2.length - 1].id;
        for (const [p0, p1] of [[[x - a, z], [x + a, z]], [[x, z - a], [x, z + a]]] as Array<[Diem, Diem]>) { const r = TS.themDuongMoi(ds2, [p0, p1], 'path', 'Lối đi công viên'); ds2 = TS.suaThuocTinh(r.ds, r.id, { mat: 'gach', rong: 2 }); }
        ds2 = TS.themSuaDat(ds2, { loai: 'son-dat', lop: 'co', diem: [[x - a + 4, z], [x + a - 4, z]], banKinh: a - 2 }).ds;
      } else if (tuyChon.mauNhanh === 'pin-mat-troi') {
        for (let k = 0; k < 4; k += 1) { const r = TS.themHaTang(ds2, 'pin-mat-troi', [[x - 15, z + k * 4.5], [x + 15, z + k * 4.5]]); ds2 = r.ds; id ||= r.id; }
      } else {
        const r = TS.themMoHinh(ds2, 'cong-chao', x, z); ds2 = r.ds; id = r.id;
      }
      apLenh(ds2); datCongCu('chon'); if (id) datChon({ kieu: 'tao', id });
      return;
    }
    if (cc === 'cong-trinh') { const o = tuyChon.ct; const r = TS.themCongTrinhTs(ds, p.x, p.z, 0, mauNha({ rong: o.rong, sau: o.sau, soTang: o.soTang, mai: o.mai, thang: o.thang }), { rong: o.rong, sau: o.sau, soTang: o.soTang }); apLenh(r.ds); datCongCu('chon'); datChon({ kieu: 'tao', id: r.id }); return; }
    if (cc === 'hu-hong') { const md = MAC_DINH_HH[tuyChon.kieuHh]; const r = TS.themHuHong(ds, tuyChon.kieuHh, p.x, p.z, md.r, md.sau); apLenh(r.ds); capNhatGoiY(); bao(`Đã đặt ${NHAN_HH[tuyChon.kieuHh].toLowerCase()} - đặt tiếp, hoặc V để sửa.`); return; }
    if (cc === 'do') { diemDo.push(xz); veDo(); veBangTrai(); capNhatGoiY(); return; }
    if (cc === 'rai') return; // rải theo nét: xử lý ở pointerdown riêng
    if (cc === 'diem') moFormDiaDanhMoi(xz);
  };
  ve.domElement.addEventListener('pointermove', (e) => { troTrenKhung = true; suKienCuoi = e; if (!khungCho) khungCho = requestAnimationFrame(xuLyDi); });
  ve.domElement.addEventListener('pointerleave', () => { troTrenKhung = false; if (datDan) { datDan.tai = null; huy(nhomBong); } });
  ve.domElement.addEventListener('pointerdown', (e) => {
    xuong = { x: e.clientX, y: e.clientY };
    if (e.button !== 0 || cc !== 'chon' || kn.cheDo() === 'mat-dat') return;
    const td = trungDinh(e.clientX, e.clientY);
    const g = !td ? trungGhim(e.clientX, e.clientY) : null;
    const ghimSuaDuoc = Boolean(g && quyen.sua && chon && `${chon.kieu === 'dia-danh' ? 'dd' : 'dv'}:${chon.id}` === g);
    if (!td && !ghimSuaDuoc) return;
    // Bắt sự kiện TRƯỚC MapControls (đăng ký sau nhưng chặn bằng enabled = false) để kéo đỉnh / ghim không dời bản đồ.
    dk.enabled = false;
    ve.domElement.setPointerCapture(e.pointerId);
    khung.classList.add('keo');
    if (td && tpBat()) {
      // E2b: chế độ thành phần - Shift + bấm = thêm / bỏ đỉnh (cạnh); bấm thường = chọn nó (giữ phần chọn nếu đã có) rồi kéo CẢ NHÓM.
      const h = [...hinhChon()!];
      if (cheDoTP === 'mat' || (cheDoTP === 'dinh') !== (td.kieu === 'dinh')) { dk.enabled = true; ve.domElement.releasePointerCapture(e.pointerId); khung.classList.remove('keo'); return; }
      if (cheDoTP === 'dinh') { if (e.shiftKey || !tpDinh.includes(td.i)) tpDinh = BD.doiChon(tpDinh, td.i, e.shiftKey); }
      else if (e.shiftKey || !tpCanh.includes(td.i)) tpCanh = BD.doiChon(tpCanh, td.i, e.shiftKey);
      veChon(); veBangTrai();
      const p0 = diemDat(e.clientX, e.clientY);
      if (e.shiftKey || !p0) { dk.enabled = true; khung.classList.remove('keo'); return; }
      keo = { kieu: 'nhom', i: td.i, hinh: h, chiSo: dinhTP(), tu: [p0.x, p0.z] };
    } else if (td) {
      const h = [...hinhChon()!];
      if (td.kieu === 'giua') { const a = h[td.i]; const b = h[(td.i + 1) % h.length]; h.splice(td.i + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); keo = { kieu: 'giua', i: td.i + 1, hinh: h }; }
      else { keo = { kieu: 'dinh', i: td.i, hinh: h }; dinhChon = td.i; doanChon = -1; }
    } else keo = { kieu: 'ghim', i: 0, khoa: g! };
  }, { capture: true });
  // ---- Đợt 9 Q16 (W4.3): CHỌN KHUNG - Shift + kéo trên bản đồ ở chế độ Chọn.
  let khungChon: { x: number; y: number; el: HTMLDivElement; keo: boolean } | null = null;
  ve.domElement.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.shiftKey || cc !== 'chon' || kv?.dangSua() || trungDinh(e.clientX, e.clientY)) return;
    dk.enabled = false;
    const el = tao('div', { lop: 'khung-chon', hidden: true });
    khung.append(el);
    khungChon = { x: e.clientX, y: e.clientY, el, keo: false };
  }, { capture: true });
  ve.domElement.addEventListener('pointermove', (e) => {
    if (!khungChon) return;
    const [x0, y0, x1, y1] = [Math.min(khungChon.x, e.clientX), Math.min(khungChon.y, e.clientY), Math.max(khungChon.x, e.clientX), Math.max(khungChon.y, e.clientY)];
    if (x1 - x0 + y1 - y0 < 8) return;
    khungChon.keo = true;
    const r = khung.getBoundingClientRect();
    Object.assign(khungChon.el.style, { left: `${x0 - r.left}px`, top: `${y0 - r.top}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` });
    khungChon.el.hidden = false;
  });
  ve.domElement.addEventListener('pointerup', (e) => {
    if (!khungChon) return;
    const k = khungChon; khungChon = null; k.el.remove(); dk.enabled = true;
    if (!k.keo) return;
    const hTP = tpBat() && cheDoTP !== 'mat' ? hinhChon() : null;
    if (hTP) {
      // E2b: khung chọn ĐỈNH (chế độ Đỉnh) / cạnh có điểm giữa trong khung (chế độ Cạnh) - cộng vào phần đang chọn.
      const n = hTP.length; const khep = khepChon();
      const pts = cheDoTP === 'dinh' ? hTP.map(([x, z]) => raManHinh(x, cao(x, z) + 2, z))
        : Array.from({ length: BD.soCanh(n, khep) }, (_, i) => { const [a, b] = [hTP[i], hTP[(i + 1) % n]]; const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return raManHinh(x, cao(x, z) + 2, z); });
      const moi = BD.trongKhung(pts, [k.x, k.y, e.clientX, e.clientY]);
      if (cheDoTP === 'dinh') tpDinh = BD.chiSoHopLe(n, [...tpDinh, ...moi]); else tpCanh = BD.chiSoHopLe(BD.soCanh(n, khep), [...tpCanh, ...moi]);
      veChon(); veBangTrai();
      bao(moi.length ? `Đã chọn thêm ${moi.length} ${cheDoTP === 'dinh' ? 'đỉnh' : 'cạnh'} trong khung.` : `Không có ${cheDoTP === 'dinh' ? 'đỉnh' : 'cạnh'} nào trong khung.`);
      return;
    }
    const ids = CN.chonKhung(ds, (x, z) => raManHinh(x, cao(x, z), z), [k.x, k.y, e.clientX, e.clientY], (t) => CN.laOpTao(t) && !khoaDT.has(t.id) && !anDT.has(t.id));
    const cu = idDangChon();
    chonNhieu([...new Set([...cu, ...ids])]);
    bao(ids.length ? `Đã chọn thêm ${ids.length} đối tượng trong khung.` : 'Không có đối tượng nào trong khung.');
  });
  // ---- E2b: TAY CẦM 2D của phần chọn thành phần - ô vuông giữa = dời, vòng = xoay quanh tâm các đỉnh chọn. Lớp DOM trên canvas (bộ
  // nghe canvas không nhận sự kiện của nó); xem trước bằng nét trắng (đỏ = sẽ tự cắt), thả = một bước hoàn tác.
  datViTriGizmoTP = () => {
    if (!tamTP) return;
    const s2 = raManHinh(tamTP[0], cao(tamTP[0], tamTP[1]) + 2, tamTP[1]);
    if (!s2) { gizmoTP.style.visibility = 'hidden'; return; }
    const r = khung.getBoundingClientRect();
    gizmoTP.style.visibility = '';
    gizmoTP.style.transform = `translate(${s2[0] - r.left}px, ${s2[1] - r.top}px)`;
  };
  let keoTP: { kieu: 'doi' | 'xoay'; hinh: Diem[]; chiSo: number[]; tam: Diem; tu: Diem } | null = null;
  const ketTP = (k: NonNullable<typeof keoTP>, p: THREE.Vector3): BD.KetQuaTP => {
    if (k.kieu === 'doi') return BD.dichDinh(k.hinh, k.chiSo, lechLuoi(p.x - k.tu[0]), lechLuoi(p.z - k.tu[1]), khepChon());
    let g = Math.atan2(p.z - k.tam[1], p.x - k.tam[0]) - Math.atan2(k.tu[1] - k.tam[1], k.tu[0] - k.tam[0]);
    if (batLuoi) g = Math.round(g / (Math.PI / 12)) * (Math.PI / 12);
    return BD.xoayDinh(k.hinh, k.chiSo, g, khepChon(), k.tam);
  };
  for (const [lop, kieu] of [['.tp-doi', 'doi'], ['.tp-xoay', 'xoay']] as const) {
    const el = gizmoTP.querySelector<HTMLElement>(lop)!;
    el.addEventListener('pointerdown', (e) => {
      const h = hinhChon(); const p = diemDat(e.clientX, e.clientY);
      if (e.button !== 0 || !h || !tamTP || !p) return;
      e.preventDefault(); e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      keoTP = { kieu, hinh: [...h], chiSo: dinhTP(), tam: tamTP, tu: [p.x, p.z] };
    });
    el.addEventListener('pointermove', (e) => {
      const p = keoTP ? diemDat(e.clientX, e.clientY) : null;
      if (!keoTP || !p) return;
      const r = ketTP(keoTP, p);
      huy(nhomVe); nhomVe.add(net(r.hinh ?? keoTP.hinh, r.loi ? '#f43f5e' : '#f8fafc', khepChon(), 2.5));
    });
    const tha = (e: PointerEvent) => {
      const k = keoTP; keoTP = null; huy(nhomVe);
      const p = k ? diemDat(e.clientX, e.clientY) : null;
      if (!k || !p || e.type === 'pointercancel') return;
      const r = ketTP(k, p);
      if (!r.hinh) { bao(`Không ${kieu === 'doi' ? 'dời' : 'xoay'} được: ${r.loi}.`); return; }
      if (JSON.stringify(r.hinh) !== JSON.stringify(k.hinh)) apLenh(TS.thayHinh(ds, chon!.id, r.hinh));
    };
    el.addEventListener('pointerup', tha);
    el.addEventListener('pointercancel', tha);
  }
  // ---- Đợt 9 Q14 (TER-01..03, 06): NÉT CỌ / SƠN - kéo giữ chuột (bút: theo áp lực) trên bản đồ; thả = một thao tác hoàn tác được.
  let netCo: { diem: Diem[]; apLuc: number[] } | null = null;
  ve.domElement.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || kn.cheDo() === 'mat-dat' || !((cc === 'dia-hinh' && tuyChon.co.kieu !== 'cham') || (cc === 'rai' && tuyChon.rai.cheDo === 'net'))) return;
    const p = diemDat(e.clientX, e.clientY);
    if (!p) return;
    dk.enabled = false;
    ve.domElement.setPointerCapture(e.pointerId);
    netCo = { diem: [[p.x, p.z]], apLuc: [e.pointerType === 'pen' && tuyChon.co.apLuc ? e.pressure || 0.5 : 1] };
  }, { capture: true });
  ve.domElement.addEventListener('pointermove', (e) => {
    if (!netCo) return;
    const p = diemDat(e.clientX, e.clientY);
    if (!p) return;
    const cuoi = netCo.diem[netCo.diem.length - 1];
    const r = cc === 'rai' ? tuyChon.rai.banKinh : tuyChon.co.kieu === 'son' ? tuyChon.co.banKinhSon : tuyChon.co.banKinh;
    if (Math.hypot(p.x - cuoi[0], p.z - cuoi[1]) < Math.max(0.5, r / 4) || netCo.diem.length >= 500) return;
    netCo.diem.push([p.x, p.z]); netCo.apLuc.push(e.pointerType === 'pen' && tuyChon.co.apLuc ? e.pressure || 0.5 : 1);
    huy(nhomVe); nhomVe.add(netCo.diem.length > 1 ? net(netCo.diem, tuyChon.co.kieu === 'son' ? '#a3e635' : '#f97316', false, 3) : new THREE.Group());
  });
  const ketNet = () => {
    if (!netCo) return;
    const n = netCo; netCo = null; dk.enabled = true; huy(nhomVe);
    if (cc === 'rai') { taoRai({ diem: n.diem }); return; }
    const o = tuyChon.co;
    if (o.kieu === 'son') { apLenh(TS.themSuaDat(ds, { loai: 'son-dat', lop: o.lop, diem: n.diem, banKinh: o.banKinhSon, ...(o.tuDong ? { tuDong: true } : {}) }).ds); return; }
    if (o.kieu === 'cham') return;
    const coApLuc = n.apLuc.some((v) => v !== 1);
    apLenh(TS.themSuaDat(ds, { loai: 'net-co', kieu: o.kieu, diem: n.diem, banKinh: o.banKinh, cuong: o.kieu === 'phang' || o.kieu === 'muot' ? Math.min(1, o.cuong) : o.cuong, falloff: o.falloff, ...(coApLuc ? { apLuc: n.apLuc.map((v) => Math.round(v * 100) / 100) } : {}), ...(o.kieu === 'phang' && o.muc !== null ? { muc: o.muc } : {}) }).ds);
  };
  ve.domElement.addEventListener('pointerup', ketNet);
  ve.domElement.addEventListener('pointercancel', ketNet);
  ve.domElement.addEventListener('pointerup', (e) => {
    const laBam = Boolean(xuong && Math.hypot(e.clientX - xuong.x, e.clientY - xuong.y) <= 5);
    if (keo) {
      dk.enabled = true; khung.classList.remove('keo');
      const k = keo; keo = null; huy(nhomVe);
      // Vị trí CUỐI lấy từ chính sự kiện thả: `pointermove` xử lý theo khung hình - máy chậm (1-3 khung/giây) thả chuột trước khi
      // khung kịp chạy thì cú kéo bị mất (đo 17/10 trên Chromium không card đồ họa).
      const pTha = diemDat(e.clientX, e.clientY);
      if (k.kieu === 'ghim') { if (!laBam) void doiViTriGhim(k.khoa!, pTha ?? conTro); else veGhim(); return; }
      if (k.kieu === 'nhom') {
        if (laBam || !pTha) { veChon(); return; }
        const r = dichNhom(k, pTha);
        if (!r.hinh) { bao(`Không dời được: ${r.loi}.`); veChon(); return; }
        apLenh(TS.thayHinh(ds, chon!.id, r.hinh));
        return;
      }
      if (pTha && !laBam) k.hinh![k.i] = bam([pTha.x, pTha.z], e, undefined, chon?.id);
      const batTha = batCuoi;
      veBat(null);
      // E0: BẤM (không kéo) chấm giữa đoạn của TUYẾN = chọn đoạn đó (Xóa đoạn -> hai tuyến); kéo = thêm đỉnh như cũ.
      if (laBam && k.kieu === 'giua' && !khepChon()) { doanChon = k.i - 1; dinhChon = -1; veChon(); veBangTrai(); return; }
      if (!laBam || k.kieu === 'giua') {
        let ds2 = TS.thayHinh(ds, chon!.id, k.hinh!);
        // Kéo đỉnh của đường mới vào THÂN đường khác = nối thành nút giao (chèn đỉnh vào đường đó).
        if (opCua(chon!.id)?.loai === 'them-duong' && batTha?.kieu === 'canh') ds2 = TS.noiVaoDuong(ds2, [batTha], [k.hinh![k.i]], (d0, q) => chenDinh(d0, q, 0.5));
        apLenh(ds2);
      }
      else { veChon(); veBangTrai(); }
      return;
    }
    if (!laBam || gizmo.dragging || kv?.dangKeo() || e.button !== 0) return;
    if (e.pointerType === 'touch') {
      const t = performance.now();
      if (chamTruoc && t - chamTruoc.t < 320 && Math.hypot(e.clientX - chamTruoc.x, e.clientY - chamTruoc.y) < 14) { chamTruoc = null; nhapDup(e.clientX, e.clientY); return; }
      chamTruoc = { x: e.clientX, y: e.clientY, t };
    }
    bamBanDo(e);
  });
  /**
   * NHẤP ĐÚP (chuột) / CHẠM ĐÚP (ngón tay): đang vẽ = xong; trên ĐỈNH của đối tượng đang chọn = xóa đỉnh; trên CẠNH = thêm đỉnh ở đó;
   * trên đường sinh đang chọn = thêm điểm vào đường (làm điểm nối) mà không phải tạo bản sao.
   */
  /** Đợt 9 Q10 (Z3): nhấp đúp lên ĐƯỜNG SINH (OSM) = vào "Sửa hình dạng" (bản sao kéo đỉnh được); Shift + nhấp đúp = chèn điểm nối. */
  const suaHinhDuongSinh = (id: string) => {
    const x = duongHien.find((q) => q.id === id);
    if (!x) return false;
    const r = TS.saoDuongSinh(ds, { id, ...x.d });
    apLenh(r.ds); datChon({ kieu: 'tao', id: r.id });
    bao('Đang sửa hình dạng: kéo đỉnh, nhấp đúp lên đường để thêm đỉnh (bản gốc đã ẩn).');
    return true;
  };
  const nhapDup = (cx: number, cy: number, shift = false) => {
    if (dangVe.length) { dangVe.pop(); dangVeBat.pop(); xongVe(); return; }
    if (cc === 'chon' && !chon && !kv?.dangSua()) {
      const p0 = diemDat(cx, cy);
      const c0 = p0 ? nhat(cx, cy, p0) : null;
      if (c0?.kieu === 'duong-sinh') { suaHinhDuongSinh(c0.id); return; }
    }
    if (cc !== 'chon' || !chon || kv?.dangSua()) return;
    const h = hinhChon();
    const td = trungDinh(cx, cy);
    if (h && td?.kieu === 'dinh') { dinhChon = td.i; xoaDinhChon(); return; }
    const p = diemDat(cx, cy);
    if (!p) return;
    if (h) {
      const khep = khepChon();
      let tot = -1; let kc = 12;
      for (let i = 0; i < h.length - (khep ? 0 : 1); i += 1) { const l = kcManHinhDoan(cx, cy, h[i], h[(i + 1) % h.length]); if (l < kc) { kc = l; tot = i; } }
      if (tot < 0) return;
      const q = chieuLenDoan([p.x, p.z], h[tot], h[(tot + 1) % h.length]).diem;
      const moi = [...h]; moi.splice(tot + 1, 0, [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100]);
      dinhChon = tot + 1;
      apLenh(TS.thayHinh(ds, chon.id, moi));
      bao('Đã thêm đỉnh. Nhấp đúp lên đỉnh để xóa.');
      return;
    }
    if (chon.kieu === 'duong-sinh') {
      const x = duongHien.find((q) => q.id === chon!.id);
      const b = x ? batDiem([p.x, p.z], [{ id: x.id, diem: x.d.diem }], 30) : null;
      if (b?.kieu === 'canh' && !shift) { suaHinhDuongSinh(chon.id); return; }
      if (b?.kieu === 'canh') { apLenh(TS.noiVaoDuong(ds, [b], [b.diem], (d0, q) => chenDinh(d0, q, 0.5))); bao('Đã thêm điểm vào đường (bắt vào đó để nối đường mới thành nút giao).'); }
    }
  };
  ve.domElement.addEventListener('dblclick', (e) => { e.preventDefault(); nhapDup(e.clientX, e.clientY, e.shiftKey); });
  let chamTruoc: { x: number; y: number; t: number } | null = null;
  ve.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

  // ================================================================ bảng trái
  const doDac = (h: Diem[], khep: boolean) => tao('p', { lop: 'tam', textContent: khep ? `Diện tích ${dienTich(h).toFixed(1)} m² · chu vi ${chuVi(h).toFixed(1)} m · ${h.length} đỉnh` : `Dài ${chieuDai(h).toFixed(1)} m · ${h.length} điểm` });
  const xemVanBan = (t: unknown) => tao('details', {}, tao('summary', { textContent: 'Xem dạng văn bản' }), tao('pre', { textContent: JSON.stringify(t, null, 1) }));
  const capNhatCheDo = () => {
    const m = kn.cheDo();
    hoi('#che-do-nhin').textContent = m === '2d' ? '3D' : '2D';
    hoi('#mat-dat').setAttribute('aria-pressed', String(m === 'mat-dat'));
    if (m === 'mat-dat') goiY('Nhìn mặt đất: kéo để nhìn quanh, W/A/S/D hoặc mũi tên để đi, Esc / G để thoát.'); else capNhatGoiY();
  };
  // E2d: bảng của một TÒA NHÀ thêm khối "Đơn vị / địa danh trong tòa" ngay trên hàng nút chung.
  const nutChung = () => tao('div', {}, khoiDonViToa() ?? '', nutChungHang());
  const nutChungHang = () => tao('div', { lop: 'hang' },
    nut('Bay tới', () => { if (chon) { const p = viTriCua(chon); if (p) kn.bayToi(p[0], p[1], 160); } }, '', 'F'),
    nut('Nhìn mặt đất', () => { const p = chon ? viTriCua(chon) : null; if (p) { kn.bayToi(p[0], p[1]); setTimeout(() => { kn.datCheDo('mat-dat'); capNhatCheDo(); }, 650); } }),
    nut('Chơi thử tại đây', () => { const p = (chon ? viTriCua(chon) : null) ?? [dk.target.x, dk.target.z]; window.open(`/tham-quan.html?nhap=1&x=${Math.round(p[0])}&z=${Math.round(p[1])}`, '_blank', 'noopener'); }),
  );
  // ---- Đợt 7: khối MẶT CẮT NGANG, ĐƯỜNG SONG SONG, CÔNG CỤ HÌNH HỌC trong bảng đường.
  type MatCatGt = { viaHe?: number; ranh?: number; sauRanh?: number; cachCong?: number; phanCach?: PhanCach | null };
  const SVG = 'http://www.w3.org/2000/svg';
  /** Sơ đồ mặt cắt (nửa phải đối xứng): lòng đường, rãnh, bó vỉa, vỉa hè - tỉ lệ thật theo bề ngang. */
  const soDoMatCat = (rong: number, mc: { viaHe: number; ranh: number; sauRanh: number }): SVGSVGElement => {
    const w = 300; const h = 70; const tong = rong + 2 * mc.viaHe; const k = (w - 20) / Math.max(tong, 1);
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('class', 'so-do-mat-cat'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `Mặt cắt: lòng đường ${rong} m, vỉa hè ${mc.viaHe} m mỗi bên, rãnh ${mc.ranh} m sâu ${mc.sauRanh} m`);
    const hcn = (x: number, y: number, ww: number, hh: number, mau: string) => { const r0 = document.createElementNS(SVG, 'rect'); for (const [a, b] of [['x', x], ['y', y], ['width', ww], ['height', hh], ['fill', mau]] as const) r0.setAttribute(a, String(b)); svg.append(r0); };
    const chu = (x: number, y: number, t: string) => { const e = document.createElementNS(SVG, 'text'); e.setAttribute('x', String(x)); e.setAttribute('y', String(y)); e.setAttribute('text-anchor', 'middle'); e.setAttribute('font-size', '10'); e.setAttribute('fill', '#cbd5e1'); e.textContent = t; svg.append(e); };
    const x0 = 10; const y0 = 30; const sauPx = Math.min(14, mc.sauRanh * 40 + 2);
    hcn(x0, y0 - 6, mc.viaHe * k, 6, '#c96d38');
    hcn(x0 + mc.viaHe * k, y0, rong * k, 8, '#4f5258');
    hcn(x0 + (mc.viaHe + rong) * k, y0 - 6, mc.viaHe * k, 6, '#c96d38');
    if (mc.ranh > 0 && mc.viaHe > 0) for (const xr of [x0 + mc.viaHe * k, x0 + (mc.viaHe + rong - mc.ranh) * k]) hcn(xr, y0, mc.ranh * k, sauPx, '#6d6b66');
    chu(w / 2, y0 + 26, `lòng đường ${rong} m`);
    if (mc.viaHe > 0) { chu(x0 + (mc.viaHe * k) / 2, y0 - 10, `hè ${mc.viaHe}`); chu(x0 + (mc.viaHe + rong + mc.viaHe / 2) * k, y0 - 10, `hè ${mc.viaHe}`); }
    if (mc.ranh > 0 && mc.viaHe > 0) chu(w / 2, y0 + 40, `rãnh ${mc.ranh} m x sâu ${mc.sauRanh} m`);
    return svg;
  };
  /** Đường khác có CHUNG một đầu / đỉnh với đường `id` (để "lấy mặt cắt theo đường đang nối"). */
  const duongDangNoi = (id: string, diem: readonly Diem[]): DuongHien | undefined => {
    const dau = [diem[0], diem[diem.length - 1]];
    return duongHien.filter((x) => x.id !== id && x.d.diem.some((q) => dau.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.15))).sort((a, b) => b.d.rong - a.d.rong)[0];
  };
  /**
   * Đợt 9 Q10 (Z12): tốc độ TỐI ĐA + TỐI THIỂU của tuyến, kèm hình biển báo xem trước (tròn viền đỏ / tròn nền xanh) - đúng hai biển
   * trò chơi hiện trên đồng hồ tốc độ khi xe chạy trên tuyến này; vi phạm tính theo hai số này.
   */
  const khoiTocDo = (tocDo: number | undefined, tocMin: number | undefined, ghi: (gt: { tocDo?: number; tocMin?: number }) => void) => {
    const bien = (so: number | undefined, min: boolean) => {
      const c = tao('span', { lop: `bien-toc ${min ? 'min' : 'max'}`, textContent: so ? String(so) : '-', title: min ? 'Biển tốc độ tối thiểu' : 'Biển tốc độ tối đa' });
      return c;
    };
    return tao('div', { lop: 'khoi-toc' },
      tao('div', { lop: 'hang' }, bien(tocDo, false), bien(tocMin, true)),
      oSo('Tốc độ tối đa (km/h, 0 = theo luật)', tocDo ?? 0, (v) => ghi({ tocDo: v >= 5 ? Math.min(120, v) : undefined }), { min: 0, max: 120, buoc: 5 }),
      oSo('Tốc độ tối thiểu (km/h, 0 = không có)', tocMin ?? 0, (v) => ghi({ tocMin: v >= 5 ? Math.min(100, v, (tocDo ?? 120) - 5) : undefined }), { min: 0, max: 100, buoc: 5 }));
  };
  /** Đợt 9 Q14 (TER-04/05): NHẬP heightmap (.asc ESRI, .png 16-bit xám, .raw 16-bit, .tif GeoTIFF) + XUẤT (.asc, PNG 16-bit + .pgw). */
  const taiVeTep = (ten: string, du: BlobPart, loai: string) => { const a = tao('a', { href: URL.createObjectURL(new Blob([du], { type: loai })), download: ten }); document.body.append(a); a.click(); a.remove(); };
  const giaiNen = async (b: Uint8Array) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const nen2 = async (b: Uint8Array) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const khoiHeightmap = () => {
    const o = { cheDo: 'thay' as 'thay' | 'cong', buoc: 30, min: 0, max: 100, cot: 256, hang: 256 };
    const chon2 = tao('input', { type: 'file', accept: '.asc,.png,.raw,.tif,.tiff' });
    const nhap = async () => {
      const f = chon2.files?.[0];
      if (!f) { bao('Chọn tệp heightmap trước.'); return; }
      const b = new Uint8Array(await f.arrayBuffer());
      try {
        let l: { cot: number; hang: number; x0: number; z0: number; buoc: number; cao: Float32Array };
        const tam = [dk.target.x, dk.target.z];
        if (/\.asc$/i.test(f.name)) { const a = docAsc(new TextDecoder().decode(b)); l = { cot: a.cot, hang: a.hang, buoc: a.buoc, cao: a.cao, x0: a.xTay - gocUtm.e, z0: gocUtm.n - a.yBac }; }
        else if (/\.tiff?$/i.test(f.name)) {
          const { fromArrayBuffer } = await import('geotiff');
          const tif = await fromArrayBuffer(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); const im = await tif.getImage();
          const r = await im.readRasters({ samples: [0] }) as unknown as ArrayLike<number>[];
          const [eT, , eD, nB] = im.getBoundingBox(); const buoc = (eD - eT) / im.getWidth();
          l = { cot: im.getWidth(), hang: im.getHeight(), buoc, cao: Float32Array.from(r[0]), x0: eT + buoc / 2 - gocUtm.e, z0: gocUtm.n - (nB - buoc / 2) };
        } else {
          let cao: Float32Array; let cot = o.cot; let hang = o.hang;
          if (/\.png$/i.test(f.name)) { const dau = docDauPng(b); cot = dau.rong; hang = dau.cao; const tho = boLocPng(await giaiNen(dau.idat), cot, hang, dau.doSau, dau.kieuMau); cao = tho.map((v) => o.min + (o.max - o.min) * v); }
          else cao = docRaw16(b, cot, hang, o.min, o.max);
          l = { cot, hang, buoc: o.buoc, cao, x0: tam[0] - ((cot - 1) * o.buoc) / 2, z0: tam[1] - ((hang - 1) * o.buoc) / 2 };
        }
        // Lấy mẫu lại về lưới <= 300 x 300 (gói thế giới gọn), bước không mịn hơn lưới địa hình 30 m.
        const buocMoi = Math.max(d.buoc, l.buoc, ((l.cot - 1) * l.buoc) / 299, ((l.hang - 1) * l.buoc) / 299);
        const [cot2, hang2] = [Math.floor(((l.cot - 1) * l.buoc) / buocMoi) + 1, Math.floor(((l.hang - 1) * l.buoc) / buocMoi) + 1];
        const tam2 = { cot: cot2, hang: hang2, buoc: buocMoi, x0: l.x0, z0: l.z0, cao: new Float32Array(cot2 * hang2) };
        const tmp = { cot: cot2, hang: hang2, buoc: buocMoi, x0: l.x0, z0: l.z0, cao: tam2.cao };
        apLuoiNhap(tmp, l, 'thay');
        const ma = maHoaLuoi(tam2.cao);
        apLenh(TS.themSuaDat(ds, { loai: 'luoi-cao', x0: tam2.x0, z0: tam2.z0, buoc: buocMoi, cot: cot2, hang: hang2, min: ma.min, max: ma.max, du: ma.du, cheDo: o.cheDo }).ds);
        bao(`Đã nhập lưới ${cot2} x ${hang2} (bước ${buocMoi.toFixed(0)} m), cao ${ma.min}-${ma.max} m (${o.cheDo === 'thay' ? 'thay' : 'cộng thêm'}).`);
      } catch (e) { bao((e as Error).message || 'Không đọc được tệp heightmap.'); }
    };
    const xuatPng = async () => {
      let min = Infinity; let max = -Infinity; for (const v of d.cao) { min = Math.min(min, v); max = Math.max(max, v); }
      const u = Uint16Array.from(d.cao, (v) => Math.round(((v - min) / (max - min || 1)) * 65535));
      const png = dongGoiPng(d.cot, d.hang, await nen2(hangPng16(d.cot, d.hang, u)));
      const ten = `dia-hinh-${d.cot}x${d.hang}-cao-${min.toFixed(1)}-${max.toFixed(1)}m`;
      taiVeTep(`${ten}.png`, png, 'image/png');
      taiVeTep(`${ten}.pgw`, worldFile(d.buoc, gocUtm.e + d.x0, gocUtm.n - d.z0), 'text/plain');
      bao(`Đã xuất PNG 16-bit + world file (UTM EPSG:${gocUtm.epsg}); điểm ảnh 0 = ${min.toFixed(1)} m, 65535 = ${max.toFixed(1)} m.`);
    };
    const xuatAsc = () => {
      const dong = [`ncols ${d.cot}`, `nrows ${d.hang}`, `xllcenter ${gocUtm.e + d.x0}`, `yllcenter ${gocUtm.n - (d.z0 + (d.hang - 1) * d.buoc)}`, `cellsize ${d.buoc}`, 'NODATA_value -9999'];
      for (let h = 0; h < d.hang; h += 1) dong.push(Array.from(d.cao.subarray(h * d.cot, (h + 1) * d.cot), (v) => v.toFixed(2)).join(' '));
      taiVeTep(`dia-hinh-${d.cot}x${d.hang}.asc`, dong.join('\n'), 'text/plain');
    };
    return tao('div', { lop: 'o' }, tao('h3', { textContent: 'Heightmap / DEM' }),
      tao('label', {}, 'Tệp (.asc, .tif GeoTIFF UTM 48N, .png 16-bit, .raw 16-bit)', chon2),
      tao('div', { lop: 'luoi-2' },
        oChon('Cách áp', o.cheDo, { thay: 'Thay cao độ', cong: 'Cộng thêm (độ chênh)' }, (v) => { o.cheDo = v; }),
        oSo('PNG / RAW: bước ô (m)', o.buoc, (v) => { o.buoc = Math.max(1, v); }, { min: 1, buoc: 1 }),
        oSo('PNG / RAW: cao thấp nhất (m)', o.min, (v) => { o.min = v; }, { buoc: 1 }), oSo('PNG / RAW: cao cao nhất (m)', o.max, (v) => { o.max = v; }, { buoc: 1 }),
        oSo('RAW: số cột', o.cot, (v) => { o.cot = Math.max(2, Math.round(v)); }, { min: 2, buoc: 1 }), oSo('RAW: số hàng', o.hang, (v) => { o.hang = Math.max(2, Math.round(v)); }, { min: 2, buoc: 1 })),
      tao('p', { lop: 'tam', textContent: '.asc / .tif có tọa độ thì đặt đúng chỗ; PNG / RAW đặt giữa khung nhìn hiện tại.' }),
      tao('div', { lop: 'hang' }, nut('Nhập', () => void nhap(), 'chinh'), nut('Xuất PNG 16-bit + .pgw', () => void xuatPng()), nut('Xuất .asc', xuatAsc)));
  };
  /** Đợt 9 Q14 (TER-07): san nền dưới đối tượng có mặt bằng. */
  const nutSanNen = (vong: Diem[] | undefined) => (vong && vong.length >= 3 ? nut('San nền dưới đối tượng', () => { apLenh(TS.themSuaDat(ds, { loai: 'san-nen', vong, le: 15 }).ds); bao('Đã san nền (dải 15 m quanh viền vuốt về đất cũ).'); }, '', 'TER-07: đất dưới đối tượng về một cao độ') : '');
  /** Đợt 9 Q10 (Z11): CỘT ĐÈN / CỘT ĐIỆN hàng loạt dọc tuyến (thay cột tự sinh của tuyến) + đặt biển ở hai đầu tuyến. */
  const khoiCotDoc = (cd: CotDoc | null | undefined, ghi: (gt: { cotDoc?: CotDoc | null }) => void) => {
    const c: CotDoc = cd ?? { kieu: 'den', cach: 30, ben: 'hai-ben' };
    return tao('div', { lop: 'o' },
      tao('h3', { textContent: 'Cột dọc tuyến' }),
      oChon('Kiểu', cd?.kieu ?? '', { '': '(tự động theo cấp đường)', den: 'Cột đèn chiếu sáng', 'cot-dien': 'Cột điện', khong: 'Không có cột' }, (v) => ghi({ cotDoc: v ? { ...c, kieu: v as CotDoc['kieu'] } : null })),
      cd && cd.kieu !== 'khong' ? tao('div', { lop: 'luoi-2' },
        oSo('Khoảng cách (m)', cd.cach, (v) => ghi({ cotDoc: { ...cd, cach: Math.max(8, Math.min(200, v)) } }), { min: 8, max: 200, buoc: 1 }),
        oChon('Bên', cd.ben, { phai: 'Bên phải', trai: 'Bên trái', 'hai-ben': 'Hai bên (so le)' }, (v) => ghi({ cotDoc: { ...cd, ben: v as CotDoc['ben'] } }))) : '');
  };
  /** Đợt 9 Q10 (P11 - Y21 / Y13): VẠCH KẺ tùy chỉnh + KIỂU GẠCH VỈA HÈ cả tuyến / áp một đoạn (mét dọc tuyến). */
  type VachGachGt = { vachKe?: VachKe | null; gachHe?: KieuGach; gachHeDoan?: DoanGach[] };
  const khoiVachGach = (d: VachGachGt & { diem: readonly Diem[] }, ghi: (gt: VachGachGt) => void) => {
    const vk = d.vachKe ?? null;
    const dai = Math.round(chieuDai(d.diem as Diem[]));
    const doan = { tu: 0, den: Math.min(dai, 20), kieu: 'xam-vuong' as KieuGach };
    const dsDoan = d.gachHeDoan ?? [];
    return tao('div', { lop: 'o' },
      tao('h3', { textContent: 'Vạch kẻ + gạch vỉa hè' }),
      oChon('Vạch tim', vk?.tim ?? '', { '': '(tự động theo bề rộng)', ...NHAN_VACH_TIM } as Record<string, string>, (v) => ghi({ vachKe: v ? { ...(vk ?? VACH_MAC_DINH), tim: v as VachKe['tim'] } : null })),
      vk ? tao('div', { lop: 'luoi-2' },
        oChon('Màu vạch', vk.mau, { trang: 'Trắng', vang: 'Vàng' }, (v) => ghi({ vachKe: { ...vk, mau: v } })),
        vk.tim === 'dut' ? oSo('Dài nét (m)', vk.son, (v) => ghi({ vachKe: { ...vk, son: Math.max(0.5, Math.min(20, v)) } }), { min: 0.5, max: 20, buoc: 0.5 }) : '',
        vk.tim === 'dut' ? oSo('Khoảng nghỉ (m)', vk.nghi, (v) => ghi({ vachKe: { ...vk, nghi: Math.max(0.5, Math.min(30, v)) } }), { min: 0.5, max: 30, buoc: 0.5 }) : '',
        oTich('Vạch mép hai bên', vk.mep, (v) => ghi({ vachKe: { ...vk, mep: v } })),
        oTich('Vạch dừng tới sát vỉa hè', vk.dungToiVia, (v) => ghi({ vachKe: { ...vk, dungToiVia: v } }))) : '',
      oChon('Gạch vỉa hè (cả tuyến)', d.gachHe ?? 'cam-hoa', NHAN_GACH, (v) => ghi({ gachHe: v })),
      tao('div', { lop: 'luoi-2' },
        oSo('Áp đoạn từ (m)', doan.tu, (v) => { doan.tu = Math.max(0, v); }, { min: 0, max: dai, buoc: 1 }),
        oSo('đến (m)', doan.den, (v) => { doan.den = Math.min(dai, v); }, { min: 0, max: dai, buoc: 1 }),
        oChon('Kiểu đoạn', doan.kieu, NHAN_GACH, (v) => { doan.kieu = v; })),
      tao('div', { lop: 'hang' }, nut('Áp gạch cho đoạn', () => { if (doan.den > doan.tu) ghi({ gachHeDoan: [...dsDoan, { ...doan }] }); else bao('Đoạn phải có "đến" lớn hơn "từ".'); })),
      dsDoan.length ? tao('ul', { lop: 'ds-doan' }, ...dsDoan.map((x, i) => tao('li', {}, `${x.tu}-${x.den} m: ${NHAN_GACH[x.kieu]} `, nut('Bỏ', () => ghi({ gachHeDoan: dsDoan.filter((_, j) => j !== i) }))))) : '',
      tao('p', { lop: 'tam', textContent: `Tuyến dài ${dai} m. Gạch chỉ thấy khi đường có vỉa hè.` }));
  };
  const khoiDatBien = (diem: readonly Diem[], rong: number) => {
    let kieu: KieuBien = 'toc-do';
    const dat = (cuoi: boolean) => {
      const a = cuoi ? diem[diem.length - 1] : diem[0]; const b = cuoi ? diem[diem.length - 2] : diem[1];
      if (!a || !b) return;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const [tx, tz] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      const r = TS.themBienBao(ds, kieu, a[0] + tx * 3 - tz * (rong / 2 + 0.8), a[1] + tz * 3 + tx * (rong / 2 + 0.8), Math.atan2(-tx, -tz));
      apLenh(r); datChon({ kieu: 'tao', id: r[r.length - 1].id });
    };
    return tao('div', { lop: 'o' }, tao('h3', { textContent: 'Biển báo' }),
      oChon('Kiểu biển', kieu, NHAN_BIEN as Record<string, string>, (v) => { kieu = v as KieuBien; }),
      tao('div', { lop: 'hang' }, nut('Đặt ở đầu tuyến', () => dat(false)), nut('Đặt ở cuối tuyến', () => dat(true))));
  };
  const khoiMatCat = (id: string, d: Duong & SuaDuong, ghi: (gt: MatCatGt) => void, xoa: () => void) => {
    const mc = matCatCua(d);
    const goc = duongDangNoi(id, d.diem);
    return tao('div', { lop: 'o' },
      tao('h3', { textContent: 'Mặt cắt ngang' }),
      soDoMatCat(d.rong, mc),
      tao('div', { lop: 'luoi-2' },
        oSo('Vỉa hè mỗi bên (m)', mc.viaHe, (v) => ghi({ viaHe: Math.max(0, Math.min(10, v)) }), { min: 0, max: 10, buoc: 0.25 }),
        oSo('Rãnh rộng (m)', mc.ranh, (v) => ghi({ ranh: Math.max(0, Math.min(3, v)) }), { min: 0, max: 3, buoc: 0.05 }),
        oSo('Rãnh sâu (m)', mc.sauRanh, (v) => ghi({ sauRanh: Math.max(0, Math.min(2, v)) }), { min: 0, max: 2, buoc: 0.05 }),
        oSo('Miệng cống cách (m, 0 = không)', mc.cachCong, (v) => ghi({ cachCong: Math.max(0, Math.min(200, v)) }), { min: 0, max: 200, buoc: 1 })),
      tao('p', { lop: 'tam', textContent: 'Rãnh và miệng cống nằm sát bó vỉa - chỉ có khi đường có vỉa hè.' }),
      // Đợt 9 Q10 (Z4 / Y20): DẢI PHÂN CÁCH - giữa tim đường, hoặc hai bên mép lòng đường (ngăn làn xe máy một chiều / vỉa hè).
      oChon('Dải phân cách', d.phanCach?.kieu ?? '', { '': '(không có)', ...NHAN_PHAN_CACH } as Record<string, string>, (v) => ghi({ phanCach: v ? { kieu: v as KieuPhanCach, viTri: d.phanCach?.viTri ?? 'hai-ben', ...(d.phanCach?.rong ? { rong: d.phanCach.rong } : {}) } : null })),
      d.phanCach ? tao('div', { lop: 'luoi-2' },
        oChon('Vị trí dải', d.phanCach.viTri, { giua: 'Giữa tim đường', 'hai-ben': 'Hai bên mép lòng đường' }, (v) => ghi({ phanCach: { ...d.phanCach!, viTri: v } })),
        oSo('Bề rộng dải (m)', d.phanCach.rong ?? THONG_SO_PC[d.phanCach.kieu].rong, (v) => ghi({ phanCach: { ...d.phanCach!, rong: Math.max(0.1, Math.min(6, v)) } }), { min: 0.1, max: 6, buoc: 0.1 })) : '',
      tao('div', { lop: 'hang' },
        goc ? nut(`Lấy theo "${goc.d.ten ?? 'đường đang nối'}"`, () => ghi(matCatCua(goc.d)), '', 'Chép vỉa hè, rãnh, cống của đường nối ở đầu / cuối') : '',
        nut('Mặc định theo cấp', xoa)),
    );
  };
  const khoiSongSong = (goc: { diem: Diem[]; rong: number; viaHe: number; ten: string | null }) => {
    const o = { ben: 'phai' as 'phai' | 'trai' | 'hai-ben', ho: 0.5, rong: 3, vat: 8, cap: 'service' as CapDuong, motChieu: true };
    const tao1 = (ten: string | null, ...bens: Array<'phai' | 'trai'>) => {
      let ds2 = ds; let id = '';
      for (const ben of bens) {
        const diem = duongSongSong(goc, { ben, ho: o.ho, rong: o.rong, vat: o.vat });
        if (!diem) continue;
        const r0 = TS.themDuongMoi(ds2, diem, o.cap, ten);
        ds2 = TS.suaThuocTinh(r0.ds, r0.id, { rong: o.rong, motChieu: o.motChieu, viaHe: 0 });
        id = r0.id;
      }
      if (!id) return;
      apLenh(ds2); datChon({ kieu: 'tao', id });
      bao(`Đã thêm ${bens.length} đường song song${o.vat > 0 ? ', hai đầu vát nối vào đường gốc' : ''}.`);
    };
    return tao('div', { lop: 'o' },
      tao('h3', { textContent: 'Đường song song (làn xe máy, đường gom, lối đi)' }),
      tao('div', { lop: 'luoi-2' },
        oChon<'phai' | 'trai' | 'hai-ben'>('Bên', 'phai', { phai: 'Phải (cùng chiều)', trai: 'Trái (ngược chiều)', 'hai-ben': 'Hai bên' }, (v) => { o.ben = v; }),
        oChon('Cấp', 'service', NHAN_CAP_CHON, (v) => { o.cap = v; }),
        oSo('Bề rộng (m)', o.rong, (v) => { o.rong = Math.max(1.5, Math.min(40, v)); }, { min: 1.5, max: 40, buoc: 0.5 }),
        oSo('Dải phân cách (m)', o.ho, (v) => { o.ho = Math.max(0, Math.min(30, v)); }, { min: 0, max: 30, buoc: 0.25 }),
        oSo('Vát nối hai đầu (m, 0 = không)', o.vat, (v) => { o.vat = Math.max(0, Math.min(100, v)); }, { min: 0, max: 100, buoc: 1 })),
      oTich('Một chiều (theo luật đi bên phải)', o.motChieu, (v) => { o.motChieu = v; }),
      tao('div', { lop: 'hang' },
        nut('Thêm đường song song', () => tao1(null, ...(o.ben === 'hai-ben' ? ['phai', 'trai'] as const : [o.ben]))),
        nut('Hai làn xe máy một chiều', () => { o.cap = 'service'; o.rong = 3; o.ho = 0.5; o.vat = 8; o.motChieu = true; tao1(`${goc.ten ?? 'Đường'} - làn xe máy`, 'phai', 'trai'); }, 'chinh', 'Hai bên, rộng 3 m, dải phân cách 0,5 m, vát 8 m nối vào đường gốc')),
    );
  };
  /** Công cụ hình học cho đường / nhà / vùng do studio tạo. */
  const khoiCongCu = (t: Extract<ThaoTac, { loai: 'them-duong' | 'them-nha' | 'vung' | 'ha-tang' }>) => {
    const h = TS.hinhCua(t)!;
    const doi = (moi: Diem[] | null, tb?: string) => { if (moi) { apLenh(TS.thayHinh(ds, t.id, moi)); if (tb) bao(tb); } };
    let goc = 15;
    const ra = tao('div', { lop: 'o' }, tao('h3', { textContent: 'Công cụ' }));
    const hang = tao('div', { lop: 'hang' },
      nut('Di chuyển (M)', () => batDauDiChuyen()),
      nut('Sao chép (Ctrl+C)', () => saoChep()));
    if (t.loai === 'them-duong') {
      hang.append(
        nut('Làm mượt', () => doi(lamMuot(h), 'Đã làm mượt khúc cua.')),
        nut('Uốn cong (spline)', () => doi(catmullRom(h), 'Đã uốn theo đường cong qua các đỉnh.')),
        nut('Giản lược', () => doi(donGian(h, 0.5), 'Đã bỏ đỉnh thừa.')),
        nut('Làm thẳng', () => doi([h[0], h[h.length - 1]], 'Đã làm thẳng (chỉ giữ hai đầu).')),
        nut('Nối với đường kế', () => {
          const ke = ds.find((x): x is Extract<ThaoTac, { loai: 'them-duong' }> => x.loai === 'them-duong' && x.id !== t.id && noiDuong(h, x.diem) !== null);
          if (!ke) { bao('Không có đường vẽ mới nào chung đầu với đường này.'); return; }
          apLenh(TS.thayHinh(ds.filter((x) => x !== ke), t.id, noiDuong(h, ke.diem)!)); bao('Đã nối hai đường làm một.');
        }));
    }
    if (t.loai === 'them-duong' || t.loai === 'ha-tang') {
      // E0: TÁCH TUYẾN dùng chung đường vẽ mới + hạ tầng (vd Hàng pin mặt trời).
      hang.append(
        nut('Tách tại đỉnh chọn', () => {
          const r = TS.tachTuyen(ds, t.id, dinhChon);
          if (!r) { bao('Bấm chọn một đỉnh GIỮA tuyến rồi tách.'); return; }
          if (apLenh(r.ds)) bao('Đã tách thành hai tuyến chung một đỉnh.');
        }),
        nut('Xóa đoạn chọn', () => { if (!xoaDoanChon()) bao('Bấm chấm xám giữa một đoạn để chọn đoạn, rồi xóa.'); }, 'nguy', 'Bỏ đoạn giữa hai đỉnh - tuyến tách thành hai, giữ thuộc tính'));
    }
    ra.append(hang);
    const oGoc = oSo('Xoay (độ)', goc, (v) => { goc = v; }, { buoc: 5 });
    ra.append(tao('div', { lop: 'hang' }, oGoc, nut('Xoay', () => doi(xoayHinh(h, (goc * Math.PI) / 180, tamDaGiac(h))))));
    return ra;
  };
  // ================================================================ đợt 9 Q16: TƯƠNG TÁC (W4.3 gizmo / chọn, W4.4 Outliner / camera / phím)
  let locCay = '';
  let timCay = '';
  const idDangChon = (): string[] => [chon, ...chonThem].filter((c): c is NonNullable<Chon> => Boolean(c) && c!.kieu === 'tao').map((c) => c.id);
  const tenOp = (t: ThaoTac): string => {
    const o = t as ThaoTac & { ten?: string | null; mo?: string; kieu?: string };
    return o.ten || (t.loai === 'them' ? thuVien.tenCua(o.mo ?? '') : '') || `${TS.NHAN_LOAI[t.loai]} ${t.id}`;
  };
  const chonNhieu = (ids: string[]) => {
    const co = ids.filter((id) => opCua(id) && !khoaDT.has(id));
    if (!co.length) { datChon(null); return; }
    chonThem = co.slice(1).map((id) => ({ kieu: 'tao', id }));
    datChon({ kieu: 'tao', id: co[0] }, false, true);
    veChon(); veBangTrai();
  };
  /** E2a: áp lật / co giãn lên phần chọn = MỘT bước hoàn tác; báo số đã đổi + lý do bỏ qua. */
  const apBienDoi = (r: BD.KetQuaBienDoi, viec: string) => {
    if (!r.doi.length) { bao(r.bo.length ? `Không ${viec} được: ${r.bo[0].lyDo}.` : 'Chọn đối tượng trước.'); return; }
    if (!apLenh(r.ds)) return;
    bao(`Đã ${viec} ${r.doi.length} đối tượng${r.bo.length ? `; bỏ qua ${r.bo.length} (${r.bo[0].lyDo})` : ''}.`);
  };
  // E2c: LẬT theo đường tự vẽ / XOAY quanh điểm bấm - đỉnh chọn (chế độ thành phần) hoặc các đối tượng chọn; một bước hoàn tác.
  const batDauLayDiem = (viec: 'lat' | 'xoay') => {
    if (!idDangChon().length) { bao('Chọn đối tượng (hoặc đỉnh ở chế độ thành phần) trước.'); return; }
    if (datDan) thoatDatDan();
    layDiem = { viec, diem: [] };
    goiY(viec === 'lat' ? 'Lật theo đường: bấm HAI điểm trên bản đồ làm trục (bắt điểm như vẽ; Shift: góc 15°); Esc thôi.' : `Xoay quanh điểm: bấm MỘT điểm làm tâm - xoay ${gocXoayDiem}° (dương = theo kim đồng hồ; đổi ở khối Lật / co giãn); Esc thôi.`);
  };
  const thoiLayDiem = () => { layDiem = null; huy(nhomVe); goiY(null); capNhatGoiY(); };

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
      const c = kv?.vtCua(toa.slice(3)); if (!c) return null;
      const k = KICH_CONG_TRINH[c.mau];
      return { toa, x: c.x, z: c.z, vong: GT.khungChuNhat(c.x, c.z, k.rong, k.sau, c.huong), cao: 10 };
    }
    const t = opCua(toa);
    if (t?.loai === 'them-nha') { const [x, z] = GT.tamVong(t.vong); return { toa, x, z, vong: t.vong, cao: t.cao }; }
    if (t?.loai === 'cong-trinh-ts') { const v = vienCtts.get(toa); return v ? { toa, x: t.x, z: t.z, vong: v, cao: t.ts.tang.reduce((a, q) => a + q.cao, 0) + t.ts.mai.cao } : null; }
    if (t?.loai === 'them') {
      const o = vatThe.get(toa); const k = o ? khungVatThe(o) : null;
      return { toa, x: t.x, z: t.z, vong: k?.vong ?? [], cao: k ? k.dinhY - cao(t.x, t.z) : 0 };
    }
    if (t) return null;
    const n = nhaHien.find((q) => q.id === toa && !q.moi);
    if (!n) return null;
    const [x, z] = GT.tamVong(n.n.vong);
    return { toa, x, z, vong: n.n.vong, cao: n.n.cao };
  };
  /** Tòa của một lựa chọn trên bản đồ (mô hình / nhà mới / nhà OSM / công trình tham số / khuôn viên); khác -> null. */
  const toaCuaChon = (c: Chon): string | null => {
    if (!c) return null;
    if (c.kieu === 'nha-sinh') return c.id;
    if (c.kieu === 'cong-trinh') return `ct:${c.id}`;
    const t = c.kieu === 'tao' ? opCua(c.id) : undefined;
    return t && (t.loai === 'them' || t.loai === 'them-nha' || t.loai === 'cong-trinh-ts') ? t.id : null;
  };
  const tenGhim = (kieu: GT.KieuGan, ma: string): string => (kieu === 'dv' ? donVi.find((x) => x.ma === ma)?.ten : diaDanh.find((x) => x.ma === ma)?.ten) ?? ma;
  const tenToa = (toa: string): string => {
    if (toa.startsWith('ct:')) { const m = toa.slice(3); return `Khuôn viên "${donVi.find((x) => x.ma === m)?.ten ?? diaDanh.find((x) => x.ma === m)?.ten ?? m}"`; }
    const t = opCua(toa);
    return t ? tenOp(t) : 'Nhà (dữ liệu OSM)';
  };
  /** Đang chờ bấm chọn tòa cho ghim nào. */
  let ganCho: { kieu: GT.KieuGan; ma: string } | null = null;
  const batDauGan = (kieu: GT.KieuGan, ma: string) => {
    if (datDan) thoatDatDan();
    if (layDiem) thoiLayDiem();
    ganCho = { kieu, ma };
    goiY(`Gắn "${tenGhim(kieu, ma)}": bấm vào TÒA NHÀ trên bản đồ (mô hình, nhà, công trình, khuôn viên); Esc thôi.`);
  };
  const thoiGan = () => { ganCho = null; goiY(null); capNhatGoiY(); };
  const xongGan = (c: Chon) => {
    const g = ganCho!;
    const toa = toaCuaChon(c);
    if (!toa) { bao('Chỗ này không phải tòa nhà - bấm vào mô hình, khối nhà, công trình tham số hoặc khuôn viên.'); return; }
    const k = khungTheo(toa);
    if (!k) { bao('Không đọc được khung tòa nhà này.'); return; }
    if (k.vong.length < 3) {
      // Mô hình còn trong instancing: tách ra rồi gắn lại (khung lấy từ lưới thật).
      void veThem().then(() => { const k2 = khungTheo(toa); if (k2 && k2.vong.length >= 3) { ganCho = g; xongGan(c); } else bao('Mô hình chưa nạp xong - thử lại sau giây lát.'); });
      return;
    }
    thoiGan();
    apLenh(GT.ganVaoToa(ds, g.kieu, g.ma, k));
    datChon({ kieu: g.kieu === 'dv' ? 'don-vi' : 'dia-danh', id: g.ma });
    bao(`Đã gắn "${tenGhim(g.kieu, g.ma)}" vào ${tenToa(toa)} - xuất bản để trò chơi tô sáng tòa.`);
  };
  /** Khối "Tòa nhà" trong bảng của một ghim địa danh / đơn vị. */
  const khoiToaGhim = (kieu: GT.KieuGan, ma: string): Array<Node | string> => {
    const g = GT.ganCua(ds, kieu, ma);
    const ra: Array<Node | string> = [tao('h3', { textContent: 'Tòa nhà' })];
    if (!g) {
      ra.push(tao('p', { lop: 'tam', textContent: kieu === 'dv' ? 'Chưa gắn tòa nhà: trò chơi chỉ thấy ghim, không tô sáng được tòa. Nhiều đơn vị gắn chung một tòa được.' : 'Chưa gắn tòa nhà (không bắt buộc với địa danh).' }),
        tao('div', { lop: 'hang' }, nut('Gắn vào tòa nhà', () => batDauGan(kieu, ma), 'chinh')));
      return ra;
    }
    const k = khungTheo(g.toa); const l = GT.lechKhung(g, k);
    const [tx, tz] = GT.tamVong(g.vong);
    const cung = GT.ganVaoCungToa(ds, g.toa).filter((x) => x.id !== g.id);
    ra.push(tao('p', { textContent: `Gắn vào: ${tenToa(g.toa)}${l === 'mat' ? ' - TÒA ĐÃ XÓA / ĐÃ ẨN' : l === 'doi' ? ' - tòa đã dời / đổi hình' : ''}` }));
    if (cung.length) ra.push(tao('p', { lop: 'tam', textContent: `Cùng tòa: ${cung.map((x) => tenGhim(x.kieu, x.ma)).join(', ')}` }));
    ra.push(tao('div', { lop: 'hang' },
      nut('Bay tới tòa', () => kn.bayToi(tx, tz)),
      nut('Gắn tòa khác', () => batDauGan(kieu, ma)),
      l === 'doi' && k && k.vong.length >= 3 ? nut('Cập nhật khung', () => apLenh(GT.ganVaoToa(ds, kieu, ma, k))) : '',
      quyen.sua ? nut('Đặt ghim vào giữa tòa nhà', () => void doiViTriGhim(`${kieu}:${ma}`, new THREE.Vector3(tx, cao(tx, tz), tz))) : '',
      nut('Bỏ gắn', () => apLenh(GT.boGan(ds, kieu, ma)), 'nguy')));
    return ra;
  };
  /** Khối "Đơn vị trong tòa" khi đang chọn một tòa nhà. */
  const khoiDonViToa = (): Node | null => {
    const toa = toaCuaChon(chon);
    if (!toa || chonThem.length) return null;
    const trong = GT.ganVaoCungToa(ds, toa);
    const ul = tao('ul', { lop: 'ds' });
    for (const g of trong) ul.append(tao('li', {}, nut(tenGhim(g.kieu, g.ma), () => datChon({ kieu: g.kieu === 'dv' ? 'don-vi' : 'dia-danh', id: g.ma }), 'lien'), nut('Bỏ', () => apLenh(GT.boGan(ds, g.kieu, g.ma)), '', 'Bỏ gắn khỏi tòa này')));
    const chua = donVi.filter((x) => !GT.ganCua(ds, 'dv', x.ma));
    const tuyChonDv: Record<string, string> = { '': chua.length ? `(${chua.length} đơn vị chưa gắn)` : '(chọn đơn vị)' };
    for (const x of chua) tuyChonDv[x.ma] = x.ten;
    for (const x of donVi) if (!(x.ma in tuyChonDv)) tuyChonDv[x.ma] = `${x.ten} (đang gắn tòa khác)`;
    return tao('div', {},
      tao('h3', { textContent: `Đơn vị / địa danh trong tòa (${trong.length})` }),
      trong.length ? ul : tao('p', { lop: 'tam', textContent: 'Chưa có đơn vị nào gắn vào tòa này.' }),
      donVi.length ? oChon('Gắn đơn vị vào tòa này', '', tuyChonDv, (v) => {
        if (!v) return;
        const k = khungTheo(toa);
        if (!k || k.vong.length < 3) { bao('Mô hình chưa tách khỏi lớp gộp - bấm lại sau giây lát.'); void veThem(); return; }
        apLenh(GT.ganVaoToa(ds, 'dv', v, k)); bao(`Đã gắn "${tenGhim('dv', v)}" vào tòa này.`);
      }) : '');
  };
  const xongLayDiem = (p: Diem) => {
    const l = layDiem!; l.diem.push(p);
    if (l.viec === 'lat' && l.diem.length < 2) return;
    thoiLayDiem();
    const goc = (gocXoayDiem * Math.PI) / 180;
    const viec = l.viec === 'lat' ? 'lật theo đường' : `xoay ${gocXoayDiem}° quanh điểm`;
    if (tpBat() && dinhTP().length) { bienDoiTP((h, i, k) => (l.viec === 'lat' ? BD.latDinhTruc(h, i, l.diem[0], l.diem[1], k) : BD.xoayDinh(h, i, goc, k, p)), viec); return; }
    const ids = idDangChon();
    apBienDoi(l.viec === 'lat' ? BD.latNhieuTruc(ds, ids, l.diem[0], l.diem[1]) : BD.xoayNhieuQuanh(ds, ids, p, goc), viec);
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
    const o = { i: !ct && tpBat() && cheDoTP === 'canh' && tpCanh.length === 1 ? tpCanh[0] : 0, d: 1, cao: 1 };
    const chonMat = (i: number) => { o.i = i; if (!ct && coTP()) { if (cheDoTP !== 'canh') datTP('canh'); tpCanh = [i]; tpDinh = []; veChon(); veBangTrai(); } };
    const day = (d: number) => {
      if (ct) { const r = BD.dayMatCt(t, o.i, d); if (!r.op) { bao(`Không đẩy được: ${r.loi}.`); return; } if (apLenh(ds.map((x) => (x.id === t.id ? r.op : x)))) bao(`Đã ${d > 0 ? 'đẩy' : 'lùi'} mặt ${BD.huongMat(h, o.i, xoay)} ${Math.abs(d)} m.`); return; }
      const r = BD.dayCanh(h, o.i, d, true);
      if (!r.hinh) { bao(`Không đẩy được: ${r.loi}.`); return; }
      if (apLenh(TS.thayHinh(ds, t.id, r.hinh))) bao(`Đã ${d > 0 ? 'đẩy' : 'lùi'} mặt ${BD.huongMat(h, o.i, xoay)} ${Math.abs(d)} m.`);
    };
    const nhanMat = Object.fromEntries(h.map((_, i) => [String(i), `Mặt ${i + 1} - hướng ${BD.huongMat(h, i, xoay)} - dài ${Math.hypot(h[(i + 1) % h.length][0] - h[i][0], h[(i + 1) % h.length][1] - h[i][1]).toFixed(1)} m`]));
    return tao('details', { lop: 'day-mat', open: !ct && tpBat() && cheDoTP === 'canh' && tpCanh.length === 1 }, tao('summary', { textContent: 'Mặt (đẩy / lùi)' }),
      t.loai === 'them-nha' ? tao('div', { lop: 'hang' },
        oSo('Mặt bằng: đổi cao (m)', o.cao, (v) => { o.cao = v; }, { buoc: 0.5 }),
        nut('Đẩy mặt bằng', () => { const m = BD.dayMatBang(t, o.cao); if (m && apLenh(ds.map((x) => (x.id === t.id ? m : x)))) bao(`Cao nhà: ${m.loai === 'them-nha' ? m.cao : ''} m.`); }, 'nho')) : '',
      tao('div', { lop: 'luoi-2' },
        oChon('Mặt đứng', String(o.i), nhanMat, (v) => chonMat(Number(v))),
        oSo('Khoảng (m, + ra ngoài)', o.d, (v) => { o.d = v; }, { buoc: 0.5 })),
      tao('div', { lop: 'hang' }, nut('Đẩy ra', () => day(Math.abs(o.d)), 'nho'), nut('Lùi vào', () => day(-Math.abs(o.d)), 'nho')),
      tao('p', { lop: 'tam', textContent: ct ? 'Dời một mặt đứng của viền công trình theo pháp tuyến; cửa / cột giữ chỗ cũ - kiểm lại cảnh báo.' : 'Cạnh kề vuông góc thì vẫn vuông góc. Mặt bằng tự cắt / lộn ngược bị chặn.' }));
  };
  const latChon = (kieu: BD.KieuLat) => apBienDoi(BD.latNhieu(ds, idDangChon(), kieu), kieu === 'dong-tay' ? 'lật đông-tây' : 'lật bắc-nam');
  /** Khối "Lật / co giãn" dùng chung bảng một đối tượng + bảng nhiều đối tượng. */
  const khoiLatCoGian = (): HTMLElement => {
    const o = { sx: 100, sz: 100, neo: 'tam' as BD.Neo };
    return tao('details', { lop: 'bien-doi' }, tao('summary', { textContent: 'Lật / co giãn' }),
      tao('div', { lop: 'hang' }, nut('Lật đông-tây', () => latChon('dong-tay')), nut('Lật bắc-nam', () => latChon('bac-nam')), nut('Lật theo đường...', () => batDauLayDiem('lat'))),
      tao('div', { lop: 'hang' }, oSo('Góc xoay (độ)', gocXoayDiem, (v) => { gocXoayDiem = v; }, { buoc: 15 }), nut('Xoay quanh điểm...', () => batDauLayDiem('xoay'))),
      tao('div', { lop: 'luoi-2' },
        oSo('Tỉ lệ đông-tây (%)', o.sx, (v) => { o.sx = v; }, { min: 1, max: 1000, buoc: 5 }),
        oSo('Tỉ lệ bắc-nam (%)', o.sz, (v) => { o.sz = v; }, { min: 1, max: 1000, buoc: 5 }),
        oChon('Điểm neo', o.neo, BD.NHAN_NEO, (v) => { o.neo = v as BD.Neo; })),
      nut('Co giãn', () => apBienDoi(BD.coGianNhieu(ds, idDangChon(), o.sx / 100, o.sz / 100, o.neo), 'co giãn')),
      tao('p', { lop: 'tam', textContent: 'Quanh khung bao chung của phần chọn. Co đều thì mô hình đổi cỡ theo; bề rộng đường, bán kính cọ giữ nguyên.' }));
  };
  const moKhoi = (lop: string, ten: string) => {
    const k = document.querySelector<HTMLDetailsElement>(`#bang-trai details.${lop}`);
    if (!k) { bao(`Chọn đối tượng trước để ${ten}.`); return; }
    k.open = true; k.scrollIntoView({ block: 'nearest' });
  };
  // ---- E2b: CHẾ ĐỘ THÀNH PHẦN (đỉnh / cạnh / mặt) - các thao tác đều qua hàm THUẦN `bien-doi-hinh.ts`, một bước hoàn tác mỗi lần.
  const datTP = (m: BD.CheDoTP | null) => {
    if (m && !coTP()) { bao('Chọn MỘT đường / hạ tầng / nhà / vùng vẽ mới (công cụ Chọn) rồi bấm 1 / 2 / 3.'); return; }
    if (m === 'mat' && !khepChon()) { bao('Chế độ Mặt chỉ cho nhà / vùng (hình khép kín) - tuyến dùng Đỉnh (1) / Cạnh (2).'); return; }
    const cu = cheDoTP;
    cheDoTP = m; dinhChon = -1; doanChon = -1;
    // Đổi Đỉnh <-> Cạnh giữ phần đã chọn khi đổi được (cạnh -> hai đầu; đỉnh -> cạnh có cả hai đầu chọn).
    const h = hinhChon(); const n = h?.length ?? 0; const khep = khepChon();
    if (m === 'dinh' && cu === 'canh') tpDinh = BD.dinhCuaCanh(tpCanh, n, khep);
    else if (m === 'canh' && cu === 'dinh') { const s2 = new Set(tpDinh); tpCanh = Array.from({ length: BD.soCanh(n, khep) }, (_, i) => i).filter((i) => s2.has(i) && s2.has((i + 1) % n)); }
    else if (m === 'mat') tpDinh = Array.from({ length: n }, (_, i) => i);
    else if (m !== cu) { tpDinh = []; tpCanh = []; }
    bao(m ? `Chế độ ${BD.NHAN_TP[m].toUpperCase()}: ${m === 'mat' ? 'cả mặt đang chọn - kéo tay cầm để dời / xoay' : `bấm ${m === 'dinh' ? 'đỉnh' : 'chấm giữa cạnh'}, Shift + bấm / Shift + kéo khung chọn nhiều`}; Esc thoát.` : 'Đã thoát chế độ thành phần.');
    veChon(); veBangTrai();
  };
  /** Áp một phép thuần lên các đỉnh chọn của hình đang chọn. */
  const bienDoiTP = (f: (h: Diem[], idx: number[], khep: boolean) => BD.KetQuaTP, viec: string) => {
    const h = hinhChon(); const idx = dinhTP();
    if (!h || !tpBat() || !idx.length) { bao(tpBat() ? `Chọn đỉnh / cạnh trước để ${viec}.` : `Bấm 1 / 2 / 3 (chế độ thành phần) rồi chọn đỉnh để ${viec}.`); return; }
    const r = f(h, idx, khepChon());
    if (!r.hinh) { bao(`Không ${viec} được: ${r.loi}.`); return; }
    if (apLenh(TS.thayHinh(ds, chon!.id, r.hinh))) bao(`Đã ${viec} ${idx.length} đỉnh.`);
  };
  const chenTP = () => {
    const h = hinhChon();
    if (!h || !tpBat()) { bao('Bấm 2 (chế độ Cạnh) rồi chọn cạnh để chèn đỉnh.'); return; }
    const n = h.length; const khep = khepChon(); const s2 = new Set(tpDinh);
    const canh = cheDoTP === 'canh' ? tpCanh : Array.from({ length: BD.soCanh(n, khep) }, (_, i) => i).filter((i) => s2.has(i) && s2.has((i + 1) % n));
    const r = BD.chenGiuaCanh(h, canh, khep);
    if ('loi' in r) { bao('Chọn cạnh (phím 2) hoặc hai đỉnh liền nhau để chèn đỉnh giữa.'); return; }
    if (!apLenh(TS.thayHinh(ds, chon!.id, r.hinh))) return;
    cheDoTP = 'dinh'; tpDinh = r.moi; tpCanh = [];
    veChon(); veBangTrai();
    bao(`Đã chèn ${r.moi.length} đỉnh (đang chọn các đỉnh mới - chế độ Đỉnh).`);
  };
  const xoaTP = () => {
    const h = hinhChon(); const idx = dinhTP();
    if (!h || !tpBat() || !idx.length) { bao('Chọn đỉnh / cạnh trước để xóa.'); return; }
    if (cheDoTP === 'mat') { apLenh(TS.xoaDoiTuong(ds, chon!.id)); datChon(null); bao('Đã xóa cả mặt (đối tượng).'); return; }
    // Một cạnh của TUYẾN = xóa đoạn (tách thành hai tuyến, như E0).
    if (cheDoTP === 'canh' && !khepChon() && tpCanh.length === 1) { doanChon = tpCanh[0]; xoaDoanChon(); return; }
    const r = BD.xoaCacDinh(h, idx, khepChon());
    if (!r.hinh) { bao(`Không xóa được: ${r.loi}.`); return; }
    if (!apLenh(TS.thayHinh(ds, chon!.id, r.hinh))) return;
    tpDinh = []; tpCanh = [];
    veChon(); veBangTrai();
    bao(`Đã xóa ${idx.length} đỉnh.`);
  };
  const lenhTP = (l: LenhTP) => {
    if (l === 'tp-chen') chenTP();
    else if (l === 'tp-xoa') xoaTP();
    else datTP(({ 'tp-dinh': 'dinh', 'tp-canh': 'canh', 'tp-mat': 'mat' } as const)[l]);
  };
  /** Khối "Thành phần" ở bảng một đối tượng có hình. */
  const khoiTP = (): HTMLElement => {
    const o = { dx: 0, dz: 0, goc: 15, ti: 100 };
    const n = dinhTP().length;
    const dang = tpBat();
    const nutCd = (m: BD.CheDoTP, phim: string) => { const b = nut(`${BD.NHAN_TP[m]} (${phim})`, () => datTP(cheDoTP === m ? null : m), 'nho'); b.setAttribute('aria-pressed', String(dang && cheDoTP === m)); return b; };
    return tao('details', { lop: 'thanh-phan', open: dang },
      tao('summary', { textContent: dang ? `Thành phần: ${BD.NHAN_TP[cheDoTP!]} · ${n} đỉnh chọn${cheDoTP === 'canh' ? ` (${tpCanh.length} cạnh)` : ''}` : 'Thành phần (đỉnh / cạnh / mặt)' }),
      tao('div', { lop: 'hang' }, nutCd('dinh', '1'), nutCd('canh', '2'), khepChon() ? nutCd('mat', '3') : '', dang ? nut('Thoát (Esc)', () => datTP(null), 'nho') : ''),
      dang ? tao('div', { lop: 'luoi-2' },
        oSo('Dời đông (m)', o.dx, (v) => { o.dx = v; }, { buoc: 1 }), oSo('Dời nam (m)', o.dz, (v) => { o.dz = v; }, { buoc: 1 }),
        oSo('Xoay (độ)', o.goc, (v) => { o.goc = v; }, { buoc: 15 }), oSo('Tỉ lệ (%)', o.ti, (v) => { o.ti = v; }, { min: 1, max: 1000, buoc: 5 })) : '',
      dang ? tao('div', { lop: 'hang' },
        nut('Dời', () => bienDoiTP((h, i, k) => BD.dichDinh(h, i, o.dx, o.dz, k), 'dời'), 'nho'),
        nut('Xoay', () => bienDoiTP((h, i, k) => BD.xoayDinh(h, i, (o.goc * Math.PI) / 180, k), 'xoay'), 'nho'),
        nut('Co giãn', () => bienDoiTP((h, i, k) => BD.coGianDinh(h, i, o.ti / 100, o.ti / 100, k), 'co giãn'), 'nho'),
        nut('Lật đông-tây', () => bienDoiTP((h, i, k) => BD.latDinh(h, i, 'dong-tay', k), 'lật đông-tây'), 'nho'),
        nut('Lật bắc-nam', () => bienDoiTP((h, i, k) => BD.latDinh(h, i, 'bac-nam', k), 'lật bắc-nam'), 'nho')) : '',
      dang ? tao('div', { lop: 'hang' }, nut('Chèn đỉnh giữa', chenTP, 'nho'), nut('Xóa đỉnh chọn', xoaTP, 'nho nguy'),
        cheDoTP === 'dinh' ? nut('Chọn hết (Ctrl+A)', () => { tpDinh = hinhChon()!.map((_, i) => i); veChon(); veBangTrai(); }, 'nho') : '') : '',
      tao('p', { lop: 'tam', textContent: dang ? 'Shift + bấm: thêm / bỏ; Shift + kéo khung: chọn trong khung; kéo đỉnh chọn hoặc ô vuông = dời, kéo vòng = xoay quanh tâm (X bắt lưới). Hình khép bị tự cắt thì bị chặn.' : 'Công cụ Chọn + một hình: phím 1 / 2 / 3 = đỉnh / cạnh / mặt (ngoài đó vẫn là công cụ vẽ).' }));
  };
  /** E2a: lệnh thẻ Sửa của ribbon. */
  const suaRibbon = (l: LenhSua) => {
    // E2b: đang ở chế độ thành phần thì lật / co giãn áp lên CÁC ĐỈNH CHỌN.
    if (tpBat() && (l === 'sua-lat-dong-tay' || l === 'sua-lat-bac-nam')) { const kieu = l === 'sua-lat-dong-tay' ? 'dong-tay' : 'bac-nam'; bienDoiTP((h, i, k) => BD.latDinh(h, i, kieu, k), kieu === 'dong-tay' ? 'lật đông-tây' : 'lật bắc-nam'); return; }
    if (tpBat() && l === 'sua-co-gian') { moKhoi('thanh-phan', 'co giãn'); return; }
    if (l === 'sua-lat-duong' || l === 'sua-xoay-diem') { batDauLayDiem(l === 'sua-lat-duong' ? 'lat' : 'xoay'); return; }
    if (l === 'sua-day-mat') { moKhoi('day-mat', 'đẩy mặt (chọn một nhà mới / vùng / công trình tham số)'); return; }
    const ids = idDangChon();
    if (!ids.length) { bao('Chọn đối tượng trước (bấm; Shift + bấm / Shift + kéo khung để chọn nhiều).'); return; }
    if (l === 'sua-lat-dong-tay') latChon('dong-tay');
    else if (l === 'sua-lat-bac-nam') latChon('bac-nam');
    else if (l === 'sua-co-gian') moKhoi('bien-doi', 'co giãn');
    else if (l === 'sua-mang') { if (ids.length > 1) bao('Mảng áp cho MỘT đối tượng - bấm chọn một.'); else moKhoi('mang', 'tạo mảng'); }
    else if (l === 'sua-phan-bo-x' || l === 'sua-phan-bo-z') { if (ids.length < 3) bao('Phân bố đều cần từ 3 đối tượng.'); else apLenh(CN.phanBoDeu(ds, ids, l === 'sua-phan-bo-x' ? 'x' : 'z')); }
    else if (ids.length < 2) bao('Căn cần từ 2 đối tượng (Shift + bấm để chọn thêm).');
    else apLenh(CN.canChinh(ds, ids, ({ 'sua-can-tay': 'trai', 'sua-can-dong': 'phai', 'sua-can-bac': 'bac', 'sua-can-nam': 'nam' } as const)[l]));
  };
  /** Bảng khi chọn NHIỀU đối tượng: xóa, nhân bản, dời, xoay quanh tâm, căn / phân bố, nhóm. */
  const bangNhieu = (): Array<Node | string | null | false> => {
    const ids = idDangChon();
    const o = { dx: 0, dz: 0, goc: 0, nhom: '' };
    const tam = (() => { const v = ids.map((id) => opCua(id)).filter((t): t is ThaoTac => Boolean(t)).map(CN.viTriOp).filter((x): x is [number, number] => Boolean(x)); return v.length ? [v.reduce((a, p) => a + p[0], 0) / v.length, v.reduce((a, p) => a + p[1], 0) / v.length] as Diem : null; })();
    const apMoi = (f: (t: ThaoTac) => ThaoTac) => apLenh(ds.map((t) => (ids.includes(t.id) ? f(t) : t)));
    return [
      tao('h2', { textContent: `Đang chọn ${ids.length} đối tượng` }),
      tao('ul', { lop: 'ds' }, ...ids.slice(0, 30).map((id) => { const t = opCua(id); return tao('li', { textContent: t ? `${tenOp(t)} · ${TS.NHAN_LOAI[t.loai]}` : id }); })),
      tao('div', { lop: 'hang' },
        nut('Nhân bản (Ctrl+D)', () => { const r = CN.nhanBan(ds, ids); apLenh(r.ds); chonNhieu(r.moi); }),
        nut('Xóa tất cả', () => { let r = ds; for (const id of ids) r = TS.xoaDoiTuong(r, id); apLenh(r); datChon(null); }, 'nguy')),
      ...(() => {
        // Đợt 9 Q17: HAI vùng -> phép hợp / giao / trừ / phần không chung (kết quả thay vùng A; mảnh thừa thành vùng mới cùng loại).
        const v2 = ids.map((id) => opCua(id)).filter((t): t is Extract<ThaoTac, { loai: 'vung' }> => t?.loai === 'vung');
        if (v2.length !== 2) return [];
        const [A, B] = v2;
        const ap = (k: PhepVung) => {
          let r: ReturnType<typeof phepVung>;
          try { r = phepVung(k, { vong: A.vong, lo: A.lo ?? [] }, { vong: B.vong, lo: B.lo ?? [] }); } catch { bao('Không tính được (viền vùng tự cắt?) - sửa vùng rồi thử lại.'); return; }
          if (!r.length) { bao('Kết quả rỗng (hai vùng không có phần chung?).'); return; }
          let moi: ThaoTac[] = ds.map((t) => (t.id === A.id ? { ...A, vong: r[0].vong, lo: r[0].lo.length ? r[0].lo : undefined } : t));
          if (k === 'hop' || k === 'cat') moi = TS.xoaDoiTuong(moi, B.id);
          for (const m of r.slice(1)) { moi = TS.themVung(moi, A.kieu, m.vong); if (m.lo.length) { const id2 = moi[moi.length - 1].id; moi = moi.map((t) => (t.id === id2 && t.loai === 'vung' ? { ...t, lo: m.lo } : t)); } }
          apLenh(moi); datChon({ kieu: 'tao', id: A.id }); bao(`${NHAN_PHEP[k]}: ${r.length} vùng.`);
        };
        return [tao('h3', { textContent: `Phép vùng (A = "${tenOp(A)}", B = "${tenOp(B)}")` }), tao('div', { lop: 'hang' }, ...(Object.keys(NHAN_PHEP) as PhepVung[]).map((k) => nut(NHAN_PHEP[k], () => ap(k), 'nho')))];
      })(),
      tao('h3', { textContent: 'Dời / xoay cả nhóm' }),
      tao('div', { lop: 'luoi-2' }, oSo('Dời đông (m)', 0, (v) => { o.dx = v; }, { buoc: 1 }), oSo('Dời nam (m)', 0, (v) => { o.dz = v; }, { buoc: 1 }), oSo('Xoay quanh tâm (độ)', 0, (v) => { o.goc = v; }, { buoc: 15 })),
      tao('div', { lop: 'hang' },
        nut('Dời', () => apMoi((t) => CN.dichOp(t, o.dx, o.dz))),
        tam ? nut('Xoay', () => apMoi((t) => CN.xoayOp(t, tam[0], tam[1], (o.goc * Math.PI) / 180))) : ''),
      khoiLatCoGian(),
      tao('h3', { textContent: 'Căn / phân bố đều (theo tâm)' }),
      tao('div', { lop: 'hang' }, ...([['trai', 'Căn tây'], ['phai', 'Căn đông'], ['bac', 'Căn bắc'], ['nam', 'Căn nam'], ['giua-x', 'Giữa (đông-tây)'], ['giua-z', 'Giữa (bắc-nam)']] as const).map(([k, n]) => nut(n, () => apLenh(CN.canChinh(ds, ids, k)), 'nho')),
        nut('Phân bố đều đông-tây', () => apLenh(CN.phanBoDeu(ds, ids, 'x')), 'nho'), nut('Phân bố đều bắc-nam', () => apLenh(CN.phanBoDeu(ds, ids, 'z')), 'nho')),
      tao('h3', { textContent: 'Nhóm (thư mục ở Cây đối tượng)' }),
      oChu('Tên nhóm', '', (v) => { o.nhom = v; }, 60),
      tao('div', { lop: 'hang' }, nut('Nhóm lại', () => { if (o.nhom) apLenh(CN.datNhom(ds, ids, o.nhom)); else bao('Nhập tên nhóm.'); }), nut('Rã nhóm', () => apLenh(CN.datNhom(ds, ids, null)))),
      tao('div', { lop: 'hang' },
        nut('Ẩn các đối tượng này', () => { for (const id of ids) anDT.add(id); luuBo(); datChon(null); apDs(ds); }),
        nut('Khóa', () => { for (const id of ids) khoaDT.add(id); luuBo(); datChon(null); }),
        nut('Bỏ chọn tất cả', () => { chonThem = []; datChon(null); })),
      tao('p', { lop: 'tam', textContent: 'Shift + bấm: chọn thêm; Shift + kéo trên bản đồ: chọn khung; Ctrl + bấm: bỏ chọn một.' }),
    ];
  };
  /** Khối THUỘC TÍNH CHUNG (Inspector) cho một thao tác tạo: tên, nhóm, thẻ, thanh trượt dời / xoay / cao / tỉ lệ (bóng mờ bản gốc khi kéo), mảng. */
  const khoiChung = (t: ThaoTac): HTMLElement => {
    const o = t as ThaoTac & { ten?: string | null; nhom?: string; the?: string[]; y?: number; co?: number };
    const v = CN.viTriOp(t);
    const tt = { dx: 0, dz: 0, goc: 0, y: 0, co: 1 };
    const bienDoi = (): ThaoTac => {
      let r = CN.dichOp(t, tt.dx, tt.dz);
      if (tt.goc && v) r = CN.xoayOp(r, v[0] + tt.dx, v[1] + tt.dz, (tt.goc * Math.PI) / 180);
      if (r.loai === 'them') { if (tt.y) r = { ...r, y: Math.round(((r.y ?? cao(r.x, r.z)) + tt.y) * 100) / 100 }; if (tt.co !== 1) r = { ...r, co: Math.round(r.co * tt.co * 1000) / 1000 }; }
      return r;
    };
    const hinh = (x: ThaoTac): Diem[] => { const h = TS.hinhCua(x); if (h) return h; const p = CN.viTriOp(x)!; return Array.from({ length: 20 }, (_, i): Diem => [p[0] + Math.cos((i / 20) * Math.PI * 2) * 3, p[1] + Math.sin((i / 20) * Math.PI * 2) * 3]); };
    const xemTruoc = () => { huy(nhomVe); if (!v) return; nhomVe.add(net(hinh(t), '#64748b', t.loai !== 'them-duong', 1.5)); nhomVe.add(net(hinh(bienDoi()), '#f8fafc', t.loai !== 'them-duong', 2.5)); };
    const truot = (nhan: string, k: keyof typeof tt, min: number, max: number, buoc: number, md: number) => {
      const i = tao('input', { type: 'range', min: String(min), max: String(max), step: String(buoc), value: String(md) });
      const so = tao('span', { lop: 'tam', textContent: String(md) });
      i.addEventListener('input', () => { tt[k] = Number(i.value); so.textContent = i.value; xemTruoc(); });
      // Nhấp đúp về giá trị gốc; thả = MỘT bước hoàn tác.
      i.addEventListener('dblclick', () => { i.value = String(md); tt[k] = md; so.textContent = String(md); xemTruoc(); });
      i.addEventListener('change', () => { const r = bienDoi(); huy(nhomVe); if (JSON.stringify(r) !== JSON.stringify(t)) apLenh(ds.map((x) => (x.id === t.id ? r : x))); });
      return tao('label', { lop: 'truot' }, nhan, i, so);
    };
    const m = { n: 5, dx: 10, dz: 0, nv: 6, r: 20 };
    return tao('div', { lop: 'o chung' },
      tao('h3', { textContent: 'Thuộc tính chung' }),
      tao('p', { lop: 'tam', textContent: `${TS.NHAN_LOAI[t.loai]} · mã ${t.id}${v ? ` · tâm (${v[0].toFixed(1)}, ${v[1].toFixed(1)})` : ''}${TS.hinhCua(t) ? ` · ${TS.hinhCua(t)!.length} đỉnh` : ''}` }),
      !('ten' in o) || t.loai === 'them' ? oChu('Tên', o.ten ?? '', (x) => apLenh(TS.suaThuocTinh(ds, t.id, { ten: x || undefined })), 120) : '',
      oChu('Nhóm (thư mục)', o.nhom ?? '', (x) => apLenh(CN.datNhom(ds, [t.id], x || null)), 60),
      oChu('Thẻ (cách nhau dấu phẩy)', (o.the ?? []).join(', '), (x) => apLenh(TS.suaThuocTinh(ds, t.id, { the: x.split(',').map((q) => q.trim().toLowerCase()).filter(Boolean).slice(0, 12) })), 400),
      v ? tao('div', { lop: 'khoi-truot' },
        truot('Dời đông (m)', 'dx', -50, 50, 0.5, 0), truot('Dời nam (m)', 'dz', -50, 50, 0.5, 0), truot('Xoay thêm (độ)', 'goc', -180, 180, 5, 0),
        t.loai === 'them' ? truot('Nâng cao độ (m)', 'y', -20, 20, 0.1, 0) : '', t.loai === 'them' ? truot('Tỉ lệ (lần)', 'co', 0.1, 5, 0.05, 1) : '') : '',
      tao('p', { lop: 'tam', textContent: 'Kéo thanh trượt: bản gốc hiện MỜ để so; thả = một bước hoàn tác; nhấp đúp = về 0.' }),
      v && !BD.lyDoKhongBienDoi(t) ? khoiLatCoGian() : '',
      v ? tao('details', { lop: 'mang' }, tao('summary', { textContent: 'Mảng / nhân bản' }),
        tao('div', { lop: 'luoi-2' }, oSo('Số bản (kể cả gốc)', m.n, (x) => { m.n = Math.max(2, Math.min(100, Math.round(x))); }, { min: 2, max: 100, buoc: 1 }), oSo('Cách đông (m)', m.dx, (x) => { m.dx = x; }, { buoc: 1 }), oSo('Cách nam (m)', m.dz, (x) => { m.dz = x; }, { buoc: 1 })),
        nut('Mảng thẳng', () => apLenh(CN.mangThang(ds, t.id, m.n, m.dx, m.dz))),
        tao('div', { lop: 'luoi-2' }, oSo('Số bản vòng', m.nv, (x) => { m.nv = Math.max(2, Math.min(100, Math.round(x))); }, { min: 2, max: 100, buoc: 1 }), oSo('Bán kính vòng (m)', m.r, (x) => { m.r = Math.max(1, x); }, { min: 1, buoc: 1 })),
        nut('Mảng vòng (tâm ở phía bắc bán kính)', () => apLenh(CN.mangVong(ds, t.id, m.nv, v[0], v[1] - m.r))),
        nut('Nhân bản (Ctrl+D)', () => { const r = CN.nhanBan(ds, [t.id]); apLenh(r.ds); chonNhieu(r.moi); })) : '',
      tao('div', { lop: 'hang' },
        quyen.coMay ? nut('Lịch sử đối tượng', async () => {
          const r = await api<Array<{ so: number | null; kieu: string; nguoi: string; luc: string; truoc: string | null; sau: string | null }>>(`/api/studio/nhat-ky-doi-tuong?ma=${encodeURIComponent(t.id)}`);
          const dsN = r.data ?? [];
          const k2 = tao('details', { open: true }, tao('summary', { textContent: `Lịch sử xuất bản của ${t.id} (${dsN.length})` }), ...dsN.map((x) => tao('details', {}, tao('summary', { textContent: `#${x.so ?? '?'} · ${x.kieu} · ${x.nguoi} · ${x.luc}` }), tao('pre', { lop: 'truoc-sau', textContent: `TRƯỚC: ${x.truoc ?? '(chưa có)'}\nSAU: ${x.sau ?? '(đã xóa)'}` }))));
          document.querySelector('#bang-trai .chung')?.append(k2);
        }, 'nho') : '',
        nut('Chọn tất cả cùng loại', () => chonNhieu(ds.filter((x) => x.loai === t.loai && (t.loai !== 'them' || (x as { mo?: string }).mo === (t as { mo?: string }).mo)).map((x) => x.id))),
        nut('Ẩn', () => { anDT.add(t.id); luuBo(); datChon(null); apDs(ds); }), nut('Khóa', () => { khoaDT.add(t.id); luuBo(); datChon(null); bao('Đã khóa - mở khóa ở Cây đối tượng.'); }),
        t.loai === 'them' ? oTich('Bám mặt (mái, sàn, cầu) khi thả tay cầm', bamMat, (x) => { bamMat = x; try { kho?.setItem('ban-do-3d.studio-bam-mat', x ? '1' : '0'); } catch { /* riêng tư */ } }) : '',
        t.loai === 'them' ? oChon('Trục tay cầm', gizmo.space, { world: 'Thế giới', local: 'Cục bộ (theo vật)' }, (x) => { gizmo.setSpace(x); }) : ''),
    );
  };
  const ghiBang = (ra: Array<Node | string | null | false>) => hoi('#bang-trai').replaceChildren(...ra.filter((x): x is Node | string => x !== null && x !== false));
  const vuongGocChon = () => {
    const t = chon?.kieu === 'tao' ? opCua(chon.id) : undefined;
    if (!t || (t.loai !== 'them-nha' && t.loai !== 'vung')) { bao('Chọn một nhà mới hoặc vùng để vuông góc.'); return; }
    const v = vuongGoc(t.vong);
    if (!v) { bao('Hình này không vuông góc được (góc quá lệch khỏi 90 độ).'); return; }
    apLenh(TS.thayHinh(ds, t.id, v));
  };
  /** E0: xóa ĐOẠN đang chọn của tuyến -> tối đa hai tuyến (phần < 2 điểm bị bỏ). Không có đoạn chọn -> false. */
  const xoaDoanChon = (): boolean => {
    if (chon?.kieu !== 'tao' || doanChon < 0) return false;
    const r = TS.xoaDoan(ds, chon.id, doanChon);
    doanChon = -1;
    if (!r) return false;
    if (!apLenh(r.ds)) return true;
    datChon(r.ids.length ? { kieu: 'tao', id: r.ids[0] } : null);
    bao(r.ids.length === 2 ? 'Đã xóa đoạn - tuyến tách thành hai.' : r.ids.length ? 'Đã xóa đoạn đầu / cuối.' : 'Đã xóa đoạn - tuyến còn quá ngắn nên bị bỏ.');
    return true;
  };
  const xoaDinhChon = (): boolean => {
    const h = hinhChon();
    if (!h || dinhChon < 0) return false;
    const tuyen = chon?.kieu === 'tao' ? opCua(chon.id) : undefined;
    if (tuyen?.loai === 'them-duong' || tuyen?.loai === 'ha-tang') {
      // E0: xóa đỉnh của tuyến giữ MỘT tuyến; còn < 2 điểm thì bỏ tuyến.
      const r = TS.xoaDinhTuyen(ds, tuyen.id, dinhChon);
      dinhChon = -1;
      if (r && apLenh(r.ds) && !r.ids.length) { datChon(null); bao('Tuyến còn dưới 2 điểm nên đã bỏ.'); }
      return true;
    }
    if (h.length <= (khepChon() ? 3 : 2)) { bao('Không xóa được: đối tượng còn quá ít đỉnh.'); return true; }
    const i = dinhChon;
    dinhChon = -1;
    apLenh(TS.thayHinh(ds, chon!.id, h.filter((_, k) => k !== i)));
    return true;
  };
  veBangTrai = () => {
    // E1b: thẻ ngữ cảnh theo phần chọn (Định dạng nhà / Thành phần / Mô hình).
    const opC = chon?.kieu === 'tao' ? opCua(chon.id) : undefined;
    const khi = new Set<KhiNgu>();
    if (opC?.loai === 'them-nha' || opC?.loai === 'cong-trinh-ts') khi.add('nha');
    if (coTP()) khi.add('thanh-phan');
    if (opC?.loai === 'them' || chon?.kieu === 'cong-trinh') khi.add('mo-hinh');
    ribbon.datNguCanh(khi);
    if (cc === 'chon' && chon && chonThem.length && !(laTuyen(chon) && chonThem.every(laTuyen))) { ghiBang(bangNhieu()); return; }
    if (cc === 'chon' && chon && chonThem.length) {
      const ds2 = [chon, ...chonThem].map(thongTinTuyen).filter((x): x is NonNullable<ReturnType<typeof thongTinTuyen>> => Boolean(x));
      const ra: Array<Node | string | null | false> = [
        tao('h2', { textContent: `Đang chọn ${ds2.length} tuyến` }),
        tao('ul', { lop: 'ds' }, ...ds2.map((x, i) => tao('li', { textContent: `${i === 0 ? '(đầu) ' : ''}${x.ten ?? 'Đường chưa có tên'} · ${NHAN_CAP[x.cap as CapDuong] ?? x.cap}` }))),
        tao('p', { lop: 'tam', textContent: 'Shift + bấm: chọn thêm. Ctrl + bấm tuyến đang chọn: bỏ chọn. Gộp: hai tuyến liền nhau (đầu cách đầu tối đa 3 m), tuyến mới theo kiểu tuyến chọn ĐẦU.' }),
      ];
      if (ds2.length === 2 && quyen.sua) {
        const g = TS.gopHaiTuyen(ds, ds2[0], ds2[1]);
        ra.push(g ? nut('Gộp hai tuyến', () => { apLenh(g.ds); chonThem = []; datChon({ kieu: 'tao', id: g.id }); bao('Đã gộp thành một tuyến (theo kiểu tuyến chọn đầu).'); }, 'chinh') : tao('p', { lop: 'canh-bao', textContent: `Hai tuyến không liền nhau (đầu cách đầu quá ${TS.KHOANG_GOP} m) - chưa gộp được.` }));
      }
      ra.push(nut('Bỏ chọn tất cả', () => { chonThem = []; datChon(null); }));
      ghiBang(ra);
      return;
    }
    if (cc !== 'chon' && !(cc === 'mo-hinh' && chon)) {
      const tieuDe: Record<CongCu, string> = { chon: '', diem: 'Điểm - địa danh mới', duong: 'Vẽ đường mới', vung: 'Vẽ vùng', nha: 'Vẽ nhà mới', 'mo-hinh': 'Đặt mô hình 3D', 'dia-hinh': 'Bút địa hình', 'ha-tang': 'Hạ tầng theo tuyến', 'hu-hong': 'Hư hỏng mặt đường', 'cong-trinh': 'Công trình tham số', rai: 'Rải cây / đá', do: 'Đo đạc' };
      const ra: Array<Node | string | null | false> = [tao('h2', { textContent: tieuDe[cc] })];
      if (cc === 'duong') ra.push(oChon('Loại đường', tuyChon.cap, NHAN_CAP_CHON, (v) => { tuyChon.cap = v; }), oTich('Bám vào đường có sẵn (giữ Alt để tắt tạm)', tuyChon.bam, (v) => { tuyChon.bam = v; }), tao('p', { lop: 'tam', textContent: 'Đầu và cuối đường nên bám vào đường khác - nếu không, bộ kiểm báo "đường cụt".' }));
      if (cc === 'nha') ra.push(oChon('Loại công trình', tuyChon.kieuNha, { nha: 'Nhà', chua: 'Chùa / đình' }, (v) => { tuyChon.kieuNha = v; }), oSo('Chiều cao (m)', tuyChon.caoNha, (v) => { tuyChon.caoNha = Math.max(2, Math.min(120, v)); }, { min: 2, max: 120, buoc: 0.5 }), tao('p', { lop: 'tam', textContent: 'Gợi ý: nhà 1 tầng 4,5 m; mỗi tầng thêm 3,3 m.' }), oTich('Tự vuông góc khi vẽ xong (Q)', tuyChon.tuVuong, (v) => { tuyChon.tuVuong = v; capNhatGoiY(); }));
      if (cc === 'vung') ra.push(oChon('Loại vùng', tuyChon.kieuVung, NHAN_VUNG, (v) => { tuyChon.kieuVung = v; }));
      if (cc === 'ha-tang') ra.push(oChon('Loại', tuyChon.kieuHt, NHAN_HT, (v) => { tuyChon.kieuHt = v; capNhatGoiY(); veDangVe(); }), tao('p', { lop: 'tam', textContent: 'Cầu: hai đầu đặt lên đường / bờ hai bên, mặt cầu tự nối hai đầu và có trụ. Mương / sông: vẽ theo tim dòng nước.' }));
      if (cc === 'cong-trinh') {
        const o = tuyChon.ct;
        ra.push(oChon('Mẫu', tuyChon.mauNhanh, { nha: 'Nhà tham số', 'vong-xoay': 'Vòng xoay (đường một chiều + đảo cây)', 'cong-vien': 'Công viên (vườn + lối đi gạch + cỏ)', 'pin-mat-troi': 'Cụm pin mặt trời (4 hàng)', 'cong-chao': 'Cổng chào' }, (v) => { tuyChon.mauNhanh = v; veBangTrai(); }));
        if (tuyChon.mauNhanh === 'nha') ra.push(tao('div', { lop: 'luoi-2' },
          oSo('Rộng mặt tiền (m)', o.rong, (v) => { o.rong = Math.max(3, Math.min(60, v)); capNhatGoiY(); }, { min: 3, max: 60, buoc: 0.5 }),
          oSo('Sâu (m)', o.sau, (v) => { o.sau = Math.max(3, Math.min(80, v)); capNhatGoiY(); }, { min: 3, max: 80, buoc: 0.5 }),
          oSo('Số tầng', o.soTang, (v) => { o.soTang = Math.max(1, Math.min(10, Math.round(v))); capNhatGoiY(); }, { min: 1, max: 10, buoc: 1 })),
          oChon('Mái', o.mai, KIEU_MAI, (v) => { o.mai = v; }), oChon('Cầu thang', o.thang, KIEU_THANG, (v) => { o.thang = v; }),
          tao('p', { lop: 'tam', textContent: 'Nhà mẫu: cửa chính + cửa sổ mỗi tầng, cầu thang tự tính bậc (2h + b = 600-630 mm), lỗ thông tầng tự khoét. Sửa từng phần ở bảng sau khi đặt.' }));
      }
      if (cc === 'rai') {
        const r = tuyChon.rai;
        const mauTv = Object.keys(mf.tep).filter((k) => !k.startsWith('nhan-vat') && !k.startsWith('xe-') && k !== 'o-to');
        ra.push(oChon('Cách rải', r.cheDo, { net: 'Theo nét cọ (kéo chuột)', vung: 'Trong vùng (vẽ đa giác)' }, (v) => { r.cheDo = v; veBangTrai(); capNhatGoiY(); }),
          tao('div', { lop: 'luoi-2' },
            oSo('Mật độ (bản / ha)', r.matDo, (v) => { r.matDo = Math.max(1, Math.min(2000, v)); }, { min: 1, max: 2000, buoc: 10 }),
            r.cheDo === 'net' ? oSo('Bán kính cọ (m)', r.banKinh, (v) => { r.banKinh = Math.max(1, Math.min(300, v)); }, { min: 1, max: 300, buoc: 1 }) : '',
            oSo('Cỡ nhỏ nhất (lần)', r.coMin, (v) => { r.coMin = Math.max(0.1, v); }, { min: 0.1, buoc: 0.05 }), oSo('Cỡ lớn nhất (lần)', r.coMax, (v) => { r.coMax = Math.max(0.1, v); }, { min: 0.1, buoc: 0.05 }),
            oSo('Dốc tối đa (độ)', r.docToiDa, (v) => { r.docToiDa = Math.max(0, Math.min(90, v)); }, { min: 0, max: 90, buoc: 1 }), oSo('Cách nhau tối thiểu (m)', r.cachToiThieu, (v) => { r.cachToiThieu = Math.max(0, v); }, { min: 0, buoc: 0.5 })),
          oTich('Tránh đường', r.tranhDuong, (v) => { r.tranhDuong = v; }), oTich('Tránh nhà / công trình', r.tranhNha, (v) => { r.tranhNha = v; }),
          tao('h3', { textContent: 'Mẫu (biến thể ngẫu nhiên)' }),
          tao('div', { lop: 'luoi-mo' }, ...mauTv.map((k) => oTich(thuVien.tenCua(k), r.mau.includes(k), (v) => { r.mau = v ? [...new Set([...r.mau, k])] : r.mau.filter((x) => x !== k); }))),
          tao('p', { lop: 'tam', textContent: 'Vị trí sinh TẤT ĐỊNH từ tham số (trò chơi tạo lại đúng chỗ); vẽ bằng instancing - hàng nghìn cây một lượt vẽ.' }));
      }
      if (cc === 'do') {
        const kq = doDiem(diemDo, cao, khepDo);
        const td = diemDo.length >= 2 ? tietDien(khepDo ? [...diemDo, diemDo[0]] : diemDo, cao) : [];
        const svg = (() => {
          if (td.length < 2) return '';
          const w = 280; const h = 90; const ys = td.map((q) => q[1]); const [a, b] = [nhoNhat(ys), lonNhat(ys)]; const L = td[td.length - 1][0] || 1;
          const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('viewBox', `0 0 ${w} ${h}`); e.setAttribute('class', 'tiet-dien'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `Tiết diện: cao ${a.toFixed(1)}-${b.toFixed(1)} m trên ${dinhDai(L)}`);
          const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
          pl.setAttribute('points', td.map(([x, y]) => `${(x / L) * (w - 10) + 5},${h - 8 - ((y - a) / ((b - a) || 1)) * (h - 20)}`).join(' '));
          pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', '#38bdf8'); pl.setAttribute('stroke-width', '2'); e.append(pl);
          const t0 = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t0.setAttribute('x', '4'); t0.setAttribute('y', '10'); t0.setAttribute('font-size', '9'); t0.setAttribute('fill', '#cbd5e1'); t0.textContent = `${b.toFixed(1)} m`; e.append(t0);
          const t1 = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t1.setAttribute('x', '4'); t1.setAttribute('y', String(h - 1)); t1.setAttribute('font-size', '9'); t1.setAttribute('fill', '#cbd5e1'); t1.textContent = `${a.toFixed(1)} m`; e.append(t1);
          return e;
        })();
        ra.push(oTich('Khép thành vùng (đo diện tích)', khepDo, (v) => { khepDo = v; veDo(); veBangTrai(); }),
          tao('table', { lop: 'bang ket-qua-do' },
            tao('tr', {}, tao('td', { textContent: 'Tổng chiều dài' }), tao('td', { textContent: dinhDai(kq.tong) })),
            kq.dienTich !== null ? tao('tr', {}, tao('td', { textContent: 'Diện tích / chu vi' }), tao('td', { textContent: `${dinhDienTich(kq.dienTich)} / ${dinhDai(kq.chuVi!)}` })) : '',
            tao('tr', {}, tao('td', { textContent: 'Chênh cao' }), tao('td', { textContent: `${kq.chenh.toFixed(1)} m` }))),
          tao('ol', { lop: 'ds-ban' }, ...diemDo.map((_, i) => tao('li', { textContent: `cao ${kq.cao[i].toFixed(1)} m${i > 0 ? ` · đoạn ${dinhDai(kq.doan[i - 1])}` : ''}${Number.isFinite(kq.goc[i]) ? ` · góc ${kq.goc[i].toFixed(0)}°` : ''}` }))),
          svg, nut('Xóa đo', () => { diemDo = []; veDo(); veBangTrai(); capNhatGoiY(); }));
      }
      if (cc === 'hu-hong') ra.push(oChon('Loại', tuyChon.kieuHh, NHAN_HH, (v) => { tuyChon.kieuHh = v; capNhatGoiY(); }), tao('p', { lop: 'tam', textContent: 'Xe đi qua bị xóc và chậm lại; sạt lở có đống đất đá chắn một phần đường.' }));
      if (cc === 'dia-hinh') {
        const o = tuyChon.co;
        ra.push(oChon('Công cụ', o.kieu, { cham: 'Nét tròn (bấm một lần)', ...NHAN_CO, son: 'Sơn mặt đất' } as Record<string, string>, (v) => { o.kieu = v as typeof o.kieu; veBangTrai(); capNhatGoiY(); }));
        if (o.kieu === 'cham') ra.push(oSo('Bán kính (m)', tuyChon.banKinh, (v) => { tuyChon.banKinh = Math.max(10, Math.min(200, v)); capNhatGoiY(); }, { min: 10, max: 200, buoc: 10 }), oSo('Độ đổi (m, âm = hạ)', tuyChon.doi, (v) => { tuyChon.doi = Math.max(-50, Math.min(50, v)); capNhatGoiY(); }, { min: -50, max: 50, buoc: 1 }));
        else if (o.kieu === 'son') ra.push(oChon('Lớp', o.lop, NHAN_LOP_DAT, (v) => { o.lop = v; }), oSo('Bán kính cọ (m)', o.banKinhSon, (v) => { o.banKinhSon = Math.max(0.5, Math.min(100, v)); }, { min: 0.5, max: 100, buoc: 0.5 }), oTich('Tự động theo dốc (dốc thành Đá, phẳng thành Cỏ)', o.tuDong, (v) => { o.tuDong = v; }));
        else ra.push(tao('div', { lop: 'luoi-2' },
          oSo('Bán kính (m)', o.banKinh, (v) => { o.banKinh = Math.max(5, Math.min(400, v)); }, { min: 5, max: 400, buoc: 5 }),
          oSo(o.kieu === 'nang' || o.kieu === 'ha' ? 'Cường độ (m mỗi chấm)' : 'Cường độ (0-1)', o.cuong, (v) => { o.cuong = Math.max(0, Math.min(30, v)); }, { min: 0, max: 30, buoc: 0.1 }),
          oChon('Mờ biên', o.falloff, NHAN_FALLOFF, (v) => { o.falloff = v; }),
          o.kieu === 'phang' ? oSo('Cao độ san (m, 0 = điểm bấm đầu)', o.muc ?? 0, (v) => { o.muc = v || null; }, { buoc: 0.5 }) : ''),
          oTich('Bút cảm ứng: theo áp lực', o.apLuc, (v) => { o.apLuc = v; }));
        ra.push(tao('p', { lop: 'tam', textContent: o.kieu === 'cham' ? 'Lưới độ cao 30 m mỗi ô. Mỗi nét là một thao tác hoàn tác được.' : 'Kéo giữ chuột trên bản đồ để vẽ nét; thả ra = một thao tác (Ctrl+Z hoàn tác). Lưới độ cao 30 m mỗi ô.' }), khoiHeightmap());
      }
      if (cc === 'diem') ra.push(tao('p', { lop: 'tam', textContent: quyen.sua ? 'Địa danh lưu thẳng vào máy chủ trò chơi (không qua bản nháp). Chọn một ghim rồi kéo để dời.' : 'Cần vai trò Biên tập.' }));
      if (cc === 'mo-hinh') noiVao(ra, thuVien.bang());
      ghiBang(ra);
      return;
    }
    if (!chon) {
      const td = TS.soSanhGoi(gocHt.ds, ds);
      ghiBang([
        tao('h2', { textContent: 'Chưa chọn đối tượng' }),
        tao('p', { lop: 'tam', textContent: 'Bấm vào đường, nhà, vùng, mô hình hoặc ghim địa danh để sửa. Kéo chuột trái để dời bản đồ, chuột phải để xoay, cuộn để phóng.' }),
        tao('table', { lop: 'bang' }, ...[
          ['Đường', `${duongHien.length} (${duongHien.filter((x) => x.moi).length} vẽ mới)`],
          ['Nhà', `${nhaHien.length} (${nhaHien.filter((x) => x.moi).length} vẽ mới)`],
          ['Vùng', String(ds.filter((t) => t.loai === 'vung').length)],
          ['Mô hình đặt thêm', String(ds.filter((t) => t.loai === 'them').length)],
          ['Địa danh / đơn vị', `${diaDanh.length} / ${donVi.length}`],
          ['Thay đổi chưa xuất bản', String(td.length)],
          ['Vấn đề', `${vanDe.filter((v) => v.muc === 'loi').length} lỗi, ${vanDe.filter((v) => v.muc === 'canh-bao').length} cảnh báo`],
        ].map(([a, c]) => { const r = tao('tr', { title: 'Bấm để xem danh sách (Cây đối tượng)' }, tao('td', { textContent: a }), tao('td', { textContent: c })); r.classList.add('bam-duoc'); r.addEventListener('click', () => { locCay = ({ 'Đường': 'them-duong', 'Nhà': 'them-nha', 'Vùng': 'vung', 'Mô hình đặt thêm': 'them' } as Record<string, string>)[a] ?? ''; if (a === 'Vấn đề') moBangPhai('van-de'); else if (a === 'Thay đổi chưa xuất bản') moBangPhai('thay-doi'); else { bangPhai = null; moBangPhai('cay'); } }); return r; })),
        tao('p', { lop: 'tam', textContent: quyen.coMay ? `Vai trò: ${vaiTro.join(', ') || '(chưa có)'}` : 'Chưa nối máy chủ studio: chỉ soạn nháp trên máy này.' }),
      ]);
      return;
    }
    const c = chon;
    if (c.kieu === 'dia-danh' || c.kieu === 'don-vi') {
      const g = c.kieu === 'dia-danh' ? diaDanh.find((x) => x.ma === c.id) : donVi.find((x) => x.ma === c.id);
      if (!g) { ghiBang([tao('p', { lop: 'tam', textContent: 'Không còn đối tượng này.' })]); return; }
      const ra: Array<Node | string | null | false> = [tao('h2', { textContent: g.ten }), tao('p', { lop: 'tam', textContent: `${c.kieu === 'dia-danh' ? `Địa danh · ${NHAN_LOAI_DD[(g as DiaDanhMay).loai] ?? ''}` : 'Cơ quan, đơn vị'} · ${chuToaDo(g.kinhDo, g.viDo)}${g.hienThi ? '' : ' · ĐANG ẨN'}` })];
      if (c.kieu === 'dia-danh' && quyen.sua) {
        const dd = { ...(g as DiaDanhMay) };
        const loi = tao('p', { lop: 'loi', role: 'alert' } as Partial<HTMLParagraphElement>);
        ra.push(
          oChu('Tên', dd.ten, (v) => { dd.ten = v; }, 200), oChon('Loại', dd.loai, NHAN_LOAI_DD, (v) => { dd.loai = v; }),
          oChu('Mô tả', dd.moTa ?? '', (v) => { dd.moTa = v || null; }, 2000), oChu('Liên kết (http/https)', dd.lienKet ?? '', (v) => { dd.lienKet = v || null; }, 500),
          oTich('Hiện trong trò chơi', dd.hienThi === 1, (v) => { dd.hienThi = v ? 1 : 0; }),
          // Đợt 9 Q17 (W4.2 Điểm): nhãn, ảnh (R2), thuộc tính theo lược đồ quản trị.
          oChu('Nhãn (cách nhau dấu phẩy)', (dd.nhan ?? []).join(', '), (v) => { dd.nhan = v.split(',').map((x) => x.trim()).filter(Boolean); }, 400),
          (() => {
            const i = tao('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp' });
            const xem = tao('img', { alt: '', width: 120, hidden: !dd.anh, ...(dd.anh ? { src: `/api/tep/${dd.anh}` } : {}) });
            i.addEventListener('change', async () => {
              const f = i.files?.[0]; if (!f) return;
              const b = new Uint8Array(await f.arrayBuffer()); let s2 = ''; for (let k = 0; k < b.length; k += 0x8000) s2 += chuoiNhiPhan(b.subarray(k, k + 0x8000));
              const r = await api<{ khoa: string }>('/api/studio/tep', 'POST', { loai: f.type, duLieu: btoa(s2) });
              if (!r.ok || !r.data) { loi.textContent = r.message ?? 'Không tải được ảnh.'; return; }
              dd.anh = r.data.khoa; xem.src = `/api/tep/${dd.anh}`; xem.hidden = false;
            });
            return tao('div', {}, tao('label', {}, 'Ảnh (PNG / JPEG / WebP <= 300 kB)', i), xem, dd.anh ? nut('Bỏ ảnh', () => { dd.anh = null; xem.hidden = true; }, 'nho') : '');
          })(),
          ...luocDo.map((f) => oChu(f.nhan, dd.thuocTinh?.[f.khoa] ?? '', (v) => { dd.thuocTinh = { ...dd.thuocTinh, [f.khoa]: v }; if (!v) delete dd.thuocTinh[f.khoa]; }, 500)),
          vaiTro.includes('quan-tri') ? nut('Sửa lược đồ thuộc tính điểm', () => moBangPhai('luoc-do'), 'nho') : '',
          loi,
          tao('div', { lop: 'hang' },
            nut('Lưu', async () => { const r = await api(`/api/studio/dia-danh/${encodeURIComponent(dd.ma)}`, 'PUT', { ...dd, hienThi: dd.hienThi === 1 }); if (!r.ok) { loi.textContent = r.message ?? 'Không lưu được.'; return; } await napGhim(); bao('Đã lưu địa danh.'); veBangTrai(); }, 'chinh'),
            nut('Xóa', async () => { if (!window.confirm(`Xóa địa danh "${dd.ten}"?`)) return; const r = await api(`/api/studio/dia-danh/${encodeURIComponent(dd.ma)}`, 'DELETE', {}); if (!r.ok) { loi.textContent = r.message ?? 'Không xóa được.'; return; } await napGhim(); datChon(null); }, 'nguy')),
          tao('p', { lop: 'tam', textContent: 'Kéo ghim trên bản đồ để dời vị trí. Lưu thẳng vào máy chủ (không qua bản nháp).' }),
        );
      } else ra.push(tao('p', { lop: 'tam', textContent: c.kieu === 'don-vi' ? (quyen.sua ? 'Kéo ghim để dời. Sửa thông tin, số điện thoại, nhân sự ở trang quản trị - mục Cơ quan, đơn vị.' : 'Sửa ở trang quản trị.') : 'Cần vai trò Biên tập để sửa.' }));
      noiVao(ra, khoiToaGhim(c.kieu === 'don-vi' ? 'dv' : 'dd', g.ma)); ra.push(nutChung());
      ghiBang(ra);
      return;
    }
    if (c.kieu === 'cong-trinh') {
      ghiBang([kv ? kv.bang(c.id) : tao('p', { lop: 'tam', textContent: 'Đang nạp mô hình công trình...' }), kv?.dangSua() ? null : nutChung()]);
      return;
    }
    if (c.kieu === 'duong-sinh') {
      const x = duongHien.find((q) => q.id === c.id);
      if (!x) { ghiBang([tao('p', { lop: 'tam', textContent: 'Đường đã ẩn.' }), nut('Hiện lại', () => apLenh(TS.hienLai(ds, c.id)))]); return; }
      const sua = ds.find((t): t is Extract<ThaoTac, { loai: 'sua-duong' }> => t.loai === 'sua-duong' && t.id === c.id)?.gt ?? {};
      const ghi = (gt: SuaDuong) => apLenh(TS.suaDuong(ds, c.id, gt));
      ghiBang([
        tao('h2', { textContent: x.d.ten ?? 'Đường chưa có tên' }),
        tao('p', { lop: 'tam', textContent: `Đường từ OpenStreetMap · ${NHAN_CAP[x.d.cap as CapDuong] ?? x.d.cap}` }),
        doDac(x.d.diem, false),
        oChu('Tên đường', x.d.ten ?? '', (v) => ghi({ ten: v || null })),
        oSo('Bề rộng (m)', x.d.rong, (v) => ghi({ rong: Math.max(1.5, Math.min(40, v)) }), { min: 1.5, max: 40, buoc: 0.5 }),
        oChon('Mặt đường', (sua.mat ?? '') as string, NHAN_MAT, (v) => { if (v) ghi({ mat: v as SuaDuong['mat'] }); }),
        sua.mat === 'thi-cong' ? oChon('Mặt nền đang làm', (sua.matNen ?? 'cap-phoi') as string, NHAN_MAT_NEN, (v) => ghi({ matNen: v as SuaDuong['matNen'] })) : '',
        khoiTocDo(sua.tocDo, sua.tocMin, (gt) => ghi(gt)),
        oTich('Đường một chiều', Boolean(sua.motChieu), (v) => ghi({ motChieu: v })),
        khoiCotDoc(sua.cotDoc, (gt) => ghi(gt)), khoiVachGach({ ...sua, diem: x.d.diem }, (gt) => ghi(gt)), khoiDatBien(x.d.diem, x.d.rong),
        khoiMatCat(c.id, x.d, (gt) => ghi(gt), () => apLenh(ds.map((t) => (t.loai === 'sua-duong' && t.id === c.id ? { ...t, gt: Object.fromEntries(Object.entries(t.gt).filter(([k]) => !['viaHe', 'ranh', 'sauRanh', 'cachCong'].includes(k))) } : t)))),
        khoiSongSong({ diem: x.d.diem, rong: x.d.rong, viaHe: matCatCua(x.d).viaHe, ten: x.d.ten }),
        tao('p', { lop: 'tam', textContent: 'Nhấp đúp lên đường để sửa hình dạng; Shift + nhấp đúp để thêm một điểm nối (cho đường mới nối vào).' }),
        tao('div', { lop: 'hang' },
          nut('Sửa hình dạng', () => { const r = TS.saoDuongSinh(ds, { id: c.id, ...x.d }); apLenh(r.ds); datChon({ kieu: 'tao', id: r.id }); bao('Đã tạo bản sao sửa được (bản gốc ẩn). Kéo đỉnh để sửa.'); }, '', 'Ẩn bản gốc + tạo bản sao kéo đỉnh được'),
          nut('Ẩn đường', () => { apLenh(TS.xoaDoiTuong(ds, c.id)); datChon(null); }, 'nguy')),
        nutChung(), xemVanBan({ id: c.id, ...x.d, diem: `${x.d.diem.length} điểm` }),
      ]);
      return;
    }
    if (c.kieu === 'ho') {
      const h = dlHo.ho.find((x) => `ho:${x.osm}` === c.id);
      if (!h) { datChon(null); return; }
      const sua = ds.find((t): t is Extract<ThaoTac, { loai: 'sua-ho' }> => t.loai === 'sua-ho' && t.id === c.id);
      ghiBang([
        tao('h2', { textContent: h.ten ?? 'Hồ chưa có tên' }),
        tao('p', { lop: 'tam', textContent: `Hồ từ OpenStreetMap · ${(h.dienTich / 10000).toFixed(2)} ha · mực nước gốc ${h.muc} m` }),
        oSo('Mực nước (m)', sua?.muc ?? h.muc, (v) => apLenh(TS.datMucHo(ds, c.id, Math.max(h.muc - 10, Math.min(h.muc + 5, v)))), { buoc: 0.1 }),
        tao('p', { lop: 'tam', textContent: 'Nâng / hạ mặt nước trong trò chơi (lòng hồ khoét theo mực mới). Hồ nhỏ hơn 2 ha là ao nông lội được.' }),
        tao('div', { lop: 'hang' }, sua ? nut('Về mực nước gốc', () => apLenh(TS.datMucHo(ds, c.id, null))) : ''),
        nutChung(),
      ]);
      return;
    }
    if (c.kieu === 'nha-sinh') {
      const x = nhaHien.find((q) => q.id === c.id);
      if (!x) { ghiBang([tao('p', { lop: 'tam', textContent: 'Nhà đã ẩn.' }), nut('Hiện lại', () => apLenh(TS.hienLai(ds, c.id)))]); return; }
      ghiBang([
        tao('h2', { textContent: x.n.loai === 'chua' ? 'Chùa / đình (OpenStreetMap)' : 'Nhà (OpenStreetMap)' }), doDac(x.n.vong, true),
        oSo('Chiều cao (m)', x.n.cao, (v) => apLenh([...ds.filter((t) => !(t.loai === 'sua-nha' && t.id === c.id)), { loai: 'sua-nha', id: c.id, gt: { cao: Math.max(2, Math.min(120, v)) } }]), { min: 2, max: 120, buoc: 0.5 }),
        tao('div', { lop: 'hang' }, nut('Ẩn nhà', () => { apLenh(TS.xoaDoiTuong(ds, c.id)); datChon(null); }, 'nguy')),
        nutChung(),
      ]);
      return;
    }
    const t = opCua(c.id);
    if (!t) { datChon(null); return; }
    const ghi = (gt: Record<string, unknown>) => apLenh(TS.suaThuocTinh(ds, c.id, gt));
    const xoaNut = nut('Xóa', () => { apLenh(TS.xoaDoiTuong(ds, c.id)); datChon(null); }, 'nguy', 'Delete');
    const ra: Array<Node | string | null | false> = [tao('h2', { textContent: TS.NHAN_LOAI[t.loai] })];
    if (t.loai === 'them-duong') {
      const doc = doDocTuyen(t.diem, cao);
      ra.push(doDac(t.diem, false),
        tao('p', { lop: doc.lonNhat > docToiDa() ? 'canh-bao' : 'tam', textContent: `Dốc trung bình ${doc.trungBinh.toFixed(1)}% · lớn nhất ${doc.lonNhat.toFixed(1)}% · chênh cao ${doc.chenh.toFixed(1)} m` }),
        oSo('Ngưỡng cảnh báo dốc (%)', docToiDa(), (v) => { try { kho?.setItem('ban-do-3d.studio-doc-toi-da', String(Math.max(2, Math.min(40, v)))); } catch { /* bỏ qua */ } apLenh([...ds]); }, { min: 2, max: 40, buoc: 1 }),
        oChon('Loại đường', t.cap, t.cap === 'track' ? NHAN_CAP : NHAN_CAP_CHON, (v) => ghi({ cap: v, rong: RONG_MAC_DINH[v], ...(TOC_MIN_CAP[v] && !t.tocMin ? { tocMin: TOC_MIN_CAP[v] } : {}) })),
        oChu('Tên đường', t.ten ?? '', (v) => ghi({ ten: v || null })),
        oSo('Bề rộng (m)', t.rong, (v) => ghi({ rong: Math.max(1.5, Math.min(40, v)) }), { min: 1.5, max: 40, buoc: 0.5 }),
        oChon('Mặt đường', (t.mat ?? '') as string, NHAN_MAT, (v) => ghi({ mat: v || undefined })),
        t.mat === 'thi-cong' ? oChon('Mặt nền đang làm', (t.matNen ?? 'cap-phoi') as string, NHAN_MAT_NEN, (v) => ghi({ matNen: v })) : '',
        khoiTocDo(t.tocDo, t.tocMin, (gt) => ghi(gt)),
        oTich('Đường một chiều', Boolean(t.motChieu), (v) => ghi({ motChieu: v })),
        khoiCotDoc(t.cotDoc, (gt) => ghi(gt)), khoiVachGach(t, (gt) => ghi(gt)), khoiDatBien(t.diem, t.rong),
        khoiMatCat(c.id, { ...t, diem: t.diem }, (gt) => ghi(gt), () => ghi({ viaHe: undefined, ranh: undefined, sauRanh: undefined, cachCong: undefined })),
        khoiCongCu(t),
        khoiSongSong({ diem: t.diem, rong: t.rong, viaHe: matCatCua(t).viaHe, ten: t.ten }),
        tao('div', { lop: 'hang' }, nut('Đảo chiều', () => apLenh(TS.thayHinh(ds, c.id, [...t.diem].reverse()))), xoaNut));
    } else if (t.loai === 'them-nha') {
      ra.push(doDac(t.vong, true),
        oChon('Loại công trình', t.kieuNha, { nha: 'Nhà', chua: 'Chùa / đình' }, (v) => ghi({ kieuNha: v })),
        oSo('Chiều cao (m)', t.cao, (v) => ghi({ cao: Math.max(2, Math.min(120, v)) }), { min: 2, max: 120, buoc: 0.5 }),
        oSo('Số tầng (đổi nhanh chiều cao)', Math.max(1, Math.round((t.cao - 1.2) / 3.3)), (v) => ghi({ cao: Math.round((1.2 + Math.max(1, v) * 3.3) * 10) / 10 }), { min: 1, max: 30, buoc: 1 }),
        khoiCongCu(t),
        tao('div', { lop: 'hang' }, nut('Vuông góc (Q)', () => vuongGocChon()), nutSanNen(t.vong), xoaNut));
    } else if (t.loai === 'vung') {
      const g0 = { vong: t.vong, lo: t.lo ?? [] };
      const dem = { d: 5 };
      const tuCat = diemTuCat(t.vong);
      ra.push(doDac(t.vong, true),
        // Đợt 9 Q17 (W4.2 Vùng): diện tích TRỪ lỗ, lỗ, tách, đệm.
        tao('p', { lop: tuCat.length ? 'canh-bao' : 'tam', textContent: `Trừ lỗ: ${dinhDienTich(dienTichCoLo(g0))} · chu vi ${dinhDai(chuViCoLo(g0))}${g0.lo.length ? ` · ${g0.lo.length} lỗ` : ''}${tuCat.length ? ` · TỰ CẮT ${tuCat.length} chỗ` : ''}` }),
        tao('div', { lop: 'hang' },
          nut('Vẽ lỗ', () => { tuyChon.veCho = { kieu: 'lo', id: t.id }; tuyChon.kieuVung = t.kieu; datCongCu('vung'); bao('Vẽ đa giác LỖ bên trong vùng; Enter để xong, Esc hủy.'); }, 'nho'),
          g0.lo.length ? nut('Bỏ các lỗ', () => ghi({ lo: undefined }), 'nho') : '',
          nut('Tách bằng đường vẽ', () => { tuyChon.veCho = { kieu: 'tach', id: t.id }; datCongCu('duong'); bao('Vẽ đường cắt ngang vùng; Enter để tách, Esc hủy.'); }, 'nho')),
        tao('div', { lop: 'hang' }, oSo('Đệm (m, âm = co vào)', dem.d, (v) => { dem.d = v; }, { buoc: 1 }),
          nut('Đệm', () => { const r = demVung(g0, dem.d); if (!r.length) { bao('Co quá - vùng biến mất.'); return; } ghi({ vong: r[0].vong, lo: r[0].lo.length ? r[0].lo : undefined }); }, 'nho')),
        oChon('Loại vùng', t.kieu, NHAN_VUNG, (v) => ghi({ kieu: v })),
        vaiTro.includes('quan-tri') && quyen.coMay ? (() => {
          // Đợt 9 Q18 (RBAC theo khu vực): giao vùng này làm PHẠM VI cho một biên tập viên.
          const o = { email: '' };
          return tao('div', { lop: 'hang' }, oChu('Giao làm phạm vi cho (email)', '', (v) => { o.email = v.trim().toLowerCase(); }, 200),
            nut('Giao phạm vi', async () => { if (!o.email) { bao('Nhập email biên tập viên.'); return; } const r = await api(`/api/studio/pham-vi/${encodeURIComponent(o.email)}`, 'PUT', { vong: t.vong, ghiChu: tenOp(t) }); bao(r.ok ? `${o.email} chỉ sửa được trong vùng này.` : r.message ?? 'Không lưu được.'); }, 'nho'));
        })() : '',
        // Đợt 9 Q11 (Z10 / TER-09): ruộng có nước ruộng (sâu, m); mặt nước có mực tuyệt đối (0 = tự động theo đất cao nhất của bờ).
        t.kieu === 'ruong-lua' ? oSo('Nước ruộng sâu (m)', t.mucNuoc ?? 0.06, (v) => ghi({ mucNuoc: Math.max(0, Math.min(0.4, v)) }), { min: 0, max: 0.4, buoc: 0.01 }) : '',
        t.kieu === 'mat-nuoc' ? oSo('Mực nước (m, 0 = tự động)', t.muc ?? 0, (v) => ghi({ muc: v || undefined }), { buoc: 0.1 }) : '',
        t.kieu === 'ruong-lua' ? tao('p', { lop: 'tam', textContent: 'Trong ruộng không mọc cây, không có nhà mẫu / mô hình tự sinh.' }) : '',
        khoiCongCu(t), tao('div', { lop: 'hang' }, nut('Vuông góc (Q)', () => vuongGocChon()), nutSanNen(t.vong), xoaNut));
    } else if (t.loai === 'them') {
      const mau = thuVien.dsMau();
      ra.push(tao('p', { lop: 'tam', textContent: `Mô hình "${thuVien.tenCua(t.mo)}"` }),
        oChon('Đổi mẫu', t.mo, Object.fromEntries(mau.map((m) => [m.ma, m.ten])) as Record<string, string>, (v) => apLenh(TS.suaThuocTinh(ds, c.id, { mo: v }))),
        // Đợt 9 Q12 (W4.3): phương tiện TĨNH hoặc CHẠY THEO TUYẾN - lấy hình tuyến đường gần nhất lúc bật.
        oTich('Chạy theo tuyến đường gần nhất (trong trò chơi)', Boolean(t.tuyen), (v) => {
          if (!v) { ghi({ tuyen: undefined, toc: undefined }); return; }
          let tot: DuongHien | null = null; let kc = Infinity;
          for (const x of duongHien) for (let i = 1; i < x.d.diem.length; i += 1) { const q = chieuLenDoan([t.x, t.z], x.d.diem[i - 1], x.d.diem[i]).diem; const l = Math.hypot(q[0] - t.x, q[1] - t.z); if (l < kc) { kc = l; tot = x; } }
          if (!tot || kc > 60) { bao('Không có đường nào trong 60 m quanh mô hình.'); veBangTrai(); return; }
          ghi({ tuyen: tot.d.diem.slice(0, 200).map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]), toc: t.toc ?? 30 });
          bao(`Mô hình sẽ chạy theo "${tot.d.ten ?? 'đường gần nhất'}" (${chieuDai(tot.d.diem).toFixed(0)} m).`);
        }),
        t.tuyen ? oSo('Tốc độ chạy (km/h)', t.toc ?? 30, (v) => ghi({ toc: Math.max(1, Math.min(120, v)) }), { min: 1, max: 120, buoc: 5 }) : '',
        tao('div', { lop: 'hang' }, ...(['translate', 'rotate', 'scale'] as const).map((m, i) => { const n = nut(['Di chuyển (W)', 'Xoay (E)', 'Co giãn (R)'][i], () => { datGizmo(m); veBangTrai(); }); n.setAttribute('aria-pressed', String(gizmo.getMode() === m)); return n; })),
        tao('div', { lop: 'luoi-2' },
          oSo('Xoay (độ)', Math.round((t.xoay * 180) / Math.PI), (v) => apLenh(TS.doiMoHinh(ds, c.id, { xoay: (v * Math.PI) / 180 })), { buoc: 5 }),
          oSo('Cỡ (lần)', t.co, (v) => apLenh(TS.doiMoHinh(ds, c.id, { co: Math.max(0.05, Math.min(20, v)) })), { min: 0.05, max: 20, buoc: 0.1 })),
        tao('div', { lop: 'hang' }, xoaNut));
    } else if (t.loai === 'ha-tang') {
      const ts = THONG_SO_HT[t.kieu];
      const doc = doDocTuyen(t.diem, cao);
      ra.push(doDac(t.diem, false),
        oChon('Loại', t.kieu, NHAN_HT, (v) => ghi({ kieu: v, rong: undefined, cao: undefined, muc: undefined })),
        oChu('Tên (tùy chọn)', t.ten ?? '', (v) => ghi({ ten: v || undefined }), 120),
        tao('div', { lop: 'luoi-2' },
          ts.rong > 0 ? oSo(t.kieu === 'cong' ? 'Đường kính (m)' : t.kieu.startsWith('cau') || t.kieu === 'bo-dat' || t.kieu === 'duong-ruong' ? 'Bề rộng mặt (m)' : 'Bề rộng lòng (m)', t.rong ?? ts.rong, (v) => ghi({ rong: Math.max(0.2, Math.min(200, v)) }), { min: 0.2, max: 200, buoc: 0.1 }) : '',
          t.kieu !== 'song' && t.kieu !== 'cong' ? oSo(t.kieu === 'day-dien' ? 'Cao cột (m)' : t.kieu.startsWith('cau') ? 'Cao lan can (m)' : 'Cao bờ / thành (m)', t.cao ?? ts.cao, (v) => ghi({ cao: Math.max(0, Math.min(40, v)) }), { min: 0, max: 40, buoc: 0.05 }) : '',
          t.kieu === 'song' ? oSo('Mực nước (m, 0 = tự động)', t.muc ?? 0, (v) => ghi({ muc: v || undefined }), { buoc: 0.1 }) : ''),
        tao('p', { lop: 'tam', textContent: `Dốc trung bình ${doc.trungBinh.toFixed(1)}% · lớn nhất ${doc.lonNhat.toFixed(1)}% · chênh cao ${doc.chenh.toFixed(1)} m` }),
        khoiCongCu(t),
        tao('div', { lop: 'hang' }, nut('Uốn cong (spline)', () => apLenh(TS.thayHinh(ds, c.id, catmullRom(t.diem))), '', 'Chèn điểm theo đường cong Catmull-Rom qua các đỉnh'), nut('Đảo chiều', () => apLenh(TS.thayHinh(ds, c.id, [...t.diem].reverse()))), xoaNut));
    } else if (t.loai === 'cong-trinh-ts') {
      const ts = t.ts;
      const ghiTs = (f: (x: CongTrinhTs) => void) => { const moi = JSON.parse(JSON.stringify(ts)) as CongTrinhTs; f(moi); ghi({ ts: moi }); };
      const oMau = (nhan: string, gt: string | undefined, md: string, doi: (v: string) => void) => { const i = tao('input', { type: 'color', value: gt ?? md }); i.addEventListener('change', () => doi(i.value)); return tao('label', {}, nhan, i); };
      const cb = canhBaoCtts.get(t.id) ?? [];
      const xt = xemTang.get(t.id);
      ra.push(
        oChu('Tên (tùy chọn)', t.ten ?? '', (v) => ghi({ ten: v || undefined }), 120),
        tao('div', { lop: 'luoi-2' },
          oSo('X (m)', t.x, (v) => ghi({ x: v }), { buoc: 0.5 }), oSo('Z (m)', t.z, (v) => ghi({ z: v }), { buoc: 0.5 }),
          oSo('Hướng mặt trước (độ)', Math.round((t.huong * 180) / Math.PI), (v) => ghi({ huong: Math.round(Math.atan2(Math.sin((v * Math.PI) / 180), Math.cos((v * Math.PI) / 180)) * 1000) / 1000 }), { buoc: 15 }),
          oChon('Xem tới tầng', String(xt ?? ''), { '': 'Cả công trình', ...Object.fromEntries(ts.tang.map((_, i) => [String(i), `Tầng ${i + 1} (bỏ mái)`])) } as Record<string, string>, (v) => { if (v === '') xemTang.delete(t.id); else xemTang.set(t.id, Number(v)); veCtts(); })),
        ...cb.map((x) => tao('p', { lop: 'canh-bao', textContent: x })),
        tao('h3', { textContent: `Tầng (${ts.tang.length})` }),
        tao('div', { lop: 'luoi-2' }, ...ts.tang.map((tg, i) => oSo(`Tầng ${i + 1} cao (m)`, tg.cao, (v) => ghiTs((m) => { m.tang[i].cao = Math.max(2, Math.min(12, v)); }), { min: 2, max: 12, buoc: 0.1 }))),
        tao('div', { lop: 'hang' },
          nut('Thêm tầng', () => ghiTs((m) => { m.tang.push({ cao: m.tang[m.tang.length - 1].cao }); })),
          ts.tang.length > 1 ? nut('Bớt tầng trên cùng', () => ghiTs((m) => { const n = m.tang.length - 1; m.tang.pop(); m.cua = (m.cua ?? []).filter((c) => c.tang < n); m.lo = (m.lo ?? []).filter((l) => l.tang < n); m.cauThang = (m.cauThang ?? []).filter((c) => c.tuTang < n - 1); m.lanCan = (m.lanCan ?? []).filter((l) => l.tang < n); })) : ''),
        tao('h3', { textContent: 'Mái + màu' }),
        tao('div', { lop: 'luoi-2' },
          oChon('Kiểu mái', ts.mai.kieu, KIEU_MAI, (v) => ghiTs((m) => { m.mai.kieu = v; })),
          oSo(ts.mai.kieu === 'bang' ? 'Cao tường chắn mái (m)' : 'Cao mái (m)', ts.mai.cao, (v) => ghiTs((m) => { m.mai.cao = Math.max(0, Math.min(20, v)); }), { min: 0, max: 20, buoc: 0.1 }),
          oMau('Màu tường', ts.mau?.tuong, '#dbd6c7', (v) => ghiTs((m) => { m.mau = { ...m.mau, tuong: v }; })),
          oMau('Màu mái', ts.mau?.mai, '#9e4533', (v) => ghiTs((m) => { m.mau = { ...m.mau, mai: v }; })),
          oMau('Màu sàn', ts.mau?.san, '#b8b3a8', (v) => ghiTs((m) => { m.mau = { ...m.mau, san: v }; }))),
        tao('h3', { textContent: `Cầu thang (${ts.cauThang?.length ?? 0})` }),
        ...(ts.cauThang ?? []).map((c, i) => tao('div', { lop: 'o' },
          tao('div', { lop: 'luoi-2' },
            oChon('Kiểu', c.kieu, KIEU_THANG, (v) => ghiTs((m) => { m.cauThang![i].kieu = v; })),
            oSo('Từ tầng', c.tuTang + 1, (v) => ghiTs((m) => { m.cauThang![i].tuTang = Math.max(0, Math.min(m.tang.length - 2, Math.round(v) - 1)); }), { min: 1, max: ts.tang.length - 1, buoc: 1 }),
            oSo('x (m)', c.x, (v) => ghiTs((m) => { m.cauThang![i].x = v; }), { buoc: 0.1 }), oSo('z (m)', c.z, (v) => ghiTs((m) => { m.cauThang![i].z = v; }), { buoc: 0.1 }),
            oSo('Hướng lên (độ)', Math.round((c.huong * 180) / Math.PI), (v) => ghiTs((m) => { m.cauThang![i].huong = Math.atan2(Math.sin((v * Math.PI) / 180), Math.cos((v * Math.PI) / 180)); }), { buoc: 90 }),
            oSo('Rộng vế (m)', c.rong, (v) => ghiTs((m) => { m.cauThang![i].rong = Math.max(0.6, Math.min(5, v)); }), { min: 0.6, max: 5, buoc: 0.1 })),
          nut('Xóa cầu thang', () => ghiTs((m) => { m.cauThang!.splice(i, 1); }), 'nguy nho'))),
        ts.tang.length > 1 ? nut('Thêm cầu thang', () => ghiTs((m) => { (m.cauThang ??= []).push({ kieu: 'thang', tuTang: 0, x: 0, z: 0, huong: 0, rong: 1.2 }); })) : '',
        tao('h3', { textContent: `Lỗ sàn / đục sàn (${ts.lo?.length ?? 0}) - lỗ cầu thang tự khoét` }),
        ...(ts.lo ?? []).map((l, i) => tao('div', { lop: 'o' },
          tao('div', { lop: 'luoi-2' },
            oChon('Hình', l.hinh === 'da-giac' ? 'chu-nhat' : l.hinh, { 'chu-nhat': 'Chữ nhật', tron: 'Tròn' }, (v) => ghiTs((m) => { m.lo![i].hinh = v; })),
            oSo('Sàn tầng', l.tang + 1, (v) => ghiTs((m) => { m.lo![i].tang = Math.max(1, Math.min(m.tang.length - 1, Math.round(v) - 1)); }), { min: 2, max: ts.tang.length, buoc: 1 }),
            oSo('x (m)', l.x, (v) => ghiTs((m) => { m.lo![i].x = v; }), { buoc: 0.1 }), oSo('z (m)', l.z, (v) => ghiTs((m) => { m.lo![i].z = v; }), { buoc: 0.1 }),
            l.hinh === 'tron' ? oSo('Bán kính (m)', l.r ?? 1, (v) => ghiTs((m) => { m.lo![i].r = Math.max(0.1, Math.min(50, v)); }), { min: 0.1, buoc: 0.1 })
              : oSo('Rộng x sâu (m)', l.rong ?? 2, (v) => ghiTs((m) => { m.lo![i].rong = Math.max(0.2, v); m.lo![i].sau = m.lo![i].sau ?? Math.max(0.2, v); }), { min: 0.2, buoc: 0.1 }),
            oTich('Lan can quanh lỗ', Boolean(l.lanCan), (v) => ghiTs((m) => { m.lo![i].lanCan = v || undefined; }))),
          nut('Xóa lỗ', () => ghiTs((m) => { m.lo!.splice(i, 1); }), 'nguy nho'))),
        ts.tang.length > 1 ? nut('Đục lỗ sàn', () => ghiTs((m) => { (m.lo ??= []).push({ tang: 1, hinh: 'chu-nhat', x: 0, z: 0, rong: 2, sau: 2, lanCan: true }); }), '', 'Lỗ thông tầng / giếng trời ở sàn tầng 2') : '',
        tao('h3', { textContent: `Cửa (${ts.cua?.length ?? 0})` }),
        ...(ts.cua ?? []).map((c, i) => tao('div', { lop: 'o' },
          tao('div', { lop: 'luoi-2' },
            oChon('Kiểu', c.kieu, { 'cua-di': 'Cửa đi', 'cua-so': 'Cửa sổ' }, (v) => ghiTs((m) => { m.cua![i].kieu = v; })),
            oSo('Cạnh', c.canh + 1, (v) => ghiTs((m) => { m.cua![i].canh = Math.max(0, Math.min(m.vien.length - 1, Math.round(v) - 1)); }), { min: 1, max: ts.vien.length, buoc: 1 }),
            oSo('Tầng', c.tang + 1, (v) => ghiTs((m) => { m.cua![i].tang = Math.max(0, Math.min(m.tang.length - 1, Math.round(v) - 1)); }), { min: 1, max: ts.tang.length, buoc: 1 }),
            oSo('Cách đầu cạnh (m)', c.u, (v) => ghiTs((m) => { m.cua![i].u = Math.max(0, v); }), { min: 0, buoc: 0.1 }),
            oSo('Rộng (m)', c.rong, (v) => ghiTs((m) => { m.cua![i].rong = Math.max(0.2, v); }), { min: 0.2, buoc: 0.1 }),
            oSo('Cao (m)', c.cao, (v) => ghiTs((m) => { m.cua![i].cao = Math.max(0.2, v); }), { min: 0.2, buoc: 0.1 })),
          nut('Xóa cửa', () => ghiTs((m) => { m.cua!.splice(i, 1); }), 'nguy nho'))),
        nut('Thêm cửa sổ', () => ghiTs((m) => { (m.cua ??= []).push({ canh: 0, tang: 0, u: 0.5, rong: 1.2, cao: 1.4, bauCua: 0.9, kieu: 'cua-so' }); })),
        nutSanNen(vienCtts.get(t.id)),
        t.mau ? nut('Dựng lại theo mẫu (mất sửa từng phần)', () => { const o = { ...t.mau!, mai: ts.mai.kieu, thang: ts.cauThang?.[0]?.kieu ?? 'U', mau: ts.mau }; ghi({ ts: mauNha(o) }); }) : '',
        tao('div', { lop: 'hang' }, xoaNut));
    } else if (t.loai === 'hu-hong') {
      ra.push(oChon('Loại', t.kieu, NHAN_HH, (v) => ghi({ kieu: v, r: MAC_DINH_HH[v].r, sau: MAC_DINH_HH[v].sau })),
        tao('div', { lop: 'luoi-2' },
          oSo('Bán kính (m)', t.r, (v) => ghi({ r: Math.max(0.15, Math.min(30, v)) }), { min: 0.15, max: 30, buoc: 0.05 }),
          oSo('Sâu (m)', t.sau, (v) => ghi({ sau: Math.max(0.01, Math.min(3, v)) }), { min: 0.01, max: 3, buoc: 0.01 }),
          oSo('X (m)', t.x, (v) => ghi({ x: v }), { buoc: 0.5 }), oSo('Z (m)', t.z, (v) => ghi({ z: v }), { buoc: 0.5 })),
        tao('p', { lop: 'tam', textContent: `Xe qua đây chậm còn ${Math.round(MAC_DINH_HH[t.kieu].heSo * 100)}% tốc độ tối đa và bị xóc theo độ sâu.` }),
        tao('div', { lop: 'hang' }, xoaNut));
    } else if (t.loai === 'bien-bao') {
      ra.push(oChon('Kiểu biển', t.kieu, NHAN_BIEN as Record<string, string>, (v) => ghi({ kieu: v })),
        t.kieu === 'toc-do' || t.kieu === 'toc-min' ? oSo('Số trên biển (km/h)', t.so ?? (t.kieu === 'toc-do' ? 40 : 30), (v) => ghi({ so: Math.max(5, Math.min(120, Math.round(v / 5) * 5)) }), { min: 5, max: 120, buoc: 5 }) : '',
        tao('div', { lop: 'luoi-2' },
          oSo('Hướng mặt biển (độ)', Math.round((t.huong * 180) / Math.PI), (v) => ghi({ huong: Math.round(Math.atan2(Math.sin((v * Math.PI) / 180), Math.cos((v * Math.PI) / 180)) * 1000) / 1000 }), { buoc: 15 }),
          oSo('X (m)', t.x, (v) => ghi({ x: v }), { buoc: 0.5 }), oSo('Z (m)', t.z, (v) => ghi({ z: v }), { buoc: 0.5 })),
        tao('div', { lop: 'hang' }, nut('Quay 180°', () => ghi({ huong: Math.round(Math.atan2(-Math.sin(t.huong), -Math.cos(t.huong)) * 1000) / 1000 })), xoaNut));
    } else if (t.loai === 'do-cao') {
      ra.push(tao('div', { lop: 'luoi-2' },
        oSo('Bán kính (m)', t.banKinh, (v) => ghi({ banKinh: Math.max(1, Math.min(200, v)) }), { min: 1, max: 200 }),
        oSo('Độ đổi (m)', t.doi, (v) => ghi({ doi: Math.max(-50, Math.min(50, v)) }), { min: -50, max: 50 })), tao('div', { lop: 'hang' }, xoaNut));
    }
    if (t.loai !== 'chen-dinh') ra.push(khoiChung(t));
    if (TS.hinhCua(t)) ra.push(khoiTP());
    { const m = khoiMat(t); if (m) ra.push(m); }
    if (TS.hinhCua(t) && !tpBat()) ra.push(tao('p', { lop: 'tam', textContent: dinhChon >= 0 ? `Đỉnh ${dinhChon + 1} đang chọn - Delete để xóa đỉnh.` : doanChon >= 0 ? `Đoạn ${doanChon + 1} đang chọn - Delete để xóa đoạn (tuyến tách thành hai).` : `Kéo đỉnh trắng để sửa; kéo chấm xám giữa cạnh để thêm đỉnh; bấm một đỉnh rồi Delete để xóa đỉnh${t.loai === 'them-duong' || t.loai === 'ha-tang' ? '; bấm chấm xám để chọn đoạn' : ''}.` }));
    const vd = vanDe.filter((v) => v.id === c.id);
    if (vd.length) ra.push(tao('div', { lop: 'canh-bao' }, ...vd.map((v) => tao('div', { textContent: `${v.muc === 'loi' ? 'Lỗi' : 'Cảnh báo'}: ${v.tb}` }))));
    ra.push(nutChung(), xemVanBan(t));
    ghiBang(ra);
  };

  // ================================================================ bảng phải
  const moBangPhai = (ten: string | null) => {
    bangPhai = bangPhai === ten ? null : ten;
    hoi('#phai').hidden = !bangPhai;
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-bang]')) b.setAttribute('aria-pressed', String(b.dataset.bang === bangPhai));
    ribbon.datBang(bangPhai);
    veBangPhai();
    requestAnimationFrame(() => kn.coGian());
  };
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-bang]')) b.addEventListener('click', () => moBangPhai(b.dataset.bang!));
  hoi('#phai-dong').addEventListener('click', () => moBangPhai(null));
  let deXuatNhan: ThaoTac[] = [];
  const KHOA_CH = 'ban-do-3d.studio-cau-hoi';
  let cauHoi: CauHoi[] = (() => { try { return nhapCsvCauHoi(kho?.getItem(KHOA_CH) ?? '').cauHoi; } catch { return []; } })();
  veBangPhai = () => {
    if (!bangPhai) return;
    const tieuDe: Record<string, string> = { 'nhap-xuat': 'Nhập / Xuất', 'phien-ban': 'Phiên bản đã xuất bản', 'luoc-do': 'Lược đồ thuộc tính điểm', cay: 'Cây đối tượng', 'goc-nhin': 'Góc nhìn đã lưu', nen: 'Nền bản đồ', 'du-lieu': 'Lớp dữ liệu', 'van-de': 'Vấn đề', 'thay-doi': 'Thay đổi', 'lich-su': 'Lịch sử thao tác', phim: 'Phím tắt', khac: 'Công cụ khác' };
    hoi('#phai-tieu-de').textContent = tieuDe[bangPhai] ?? '';
    const t = hoi('#phai-than');
    if (bangPhai === 'nhap-xuat') {
      // ---- Đợt 9 Q19: NHẬP GIS / XUẤT GeoJSON, DXF, GLB, PNG, PDF + đường bay camera (`nhap-xuat.ts`, nạp trễ).
      t.replaceChildren(tao('p', { lop: 'tam', textContent: 'Đang nạp...' }));
      void import('./nhap-xuat').then(({ taoNhapXuat }) => {
        nhapXuat ??= taoNhapXuat({
          ds: () => ds, apLenh, bao, sangCanh: (lon, lat) => sangCanh(lon, lat, gocUtm), sangLonLat: (x, z) => sangLonLat(x, z, gocUtm), gocUtm,
          duongHien: () => duongHien, nhaHien: () => nhaHien.map((x) => ({ id: x.id, n: { vong: x.n.vong, cao: x.n.cao } })), diaDanh: () => diaDanh,
          ve, may, canh, dk, metMoiDiemAnh: () => metMoiDiemAnh(may, dk.target, khung.clientHeight), phuongVi: () => kn.phuongVi(),
          nhom: () => [{ ten: 'duong', o: luoiDuong }, { ten: 'nha', o: nhaLuoi }, { ten: 'cong-trinh-tham-so', o: nhomCtts }, { ten: 'ha-tang', o: nhomHt }, { ten: 'mo-hinh', o: nhomThem }, { ten: 'rai', o: nhomRai }],
          MAU: { duong: '#4b5563', nha: '#b45309', vung: MAU_VUNG, haTang: '#0284c7' }, NHAN_VUNG, NHAN_CAP: NHAN_CAP_CHON,
        });
        const veLai = () => { if (bangPhai === 'nhap-xuat') t.replaceChildren(...nhapXuat!.bang(veLai, (an) => document.body.classList.toggle('an-giao-dien', an))); };
        veLai();
      });
    } else if (bangPhai === 'phien-ban') {
      // ---- Đợt 9 Q18 (W4.5): PHIÊN BẢN đánh số - so sánh theo đối tượng (với nháp / với bản đang dùng), khôi phục (quản trị).
      t.replaceChildren(tao('p', { lop: 'tam', textContent: 'Đang tải...' }));
      void (async () => {
        const r = await api<Array<{ bam: string; so: number | null; luc: string; nguoi: string; ghiChu: string | null; moiNhat: number; co: number }>>('/api/studio/the-gioi');
        if (!r.ok || !r.data) { t.replaceChildren(tao('p', { lop: 'loi', textContent: r.message ?? 'Không đọc được danh sách phiên bản.' })); return; }
        const ketQua = tao('div', { lop: 'o' });
        const soSanh = async (bam: string, voi: 'nhap' | 'dang-dung') => {
          const g = await api<{ patch: unknown }>(`/api/studio/the-gioi/${bam}`);
          const dsCu = Object.values(diTruPatch(g.data?.patch)?.patch.o ?? {}).flat();
          const dsMoi = voi === 'nhap' ? ds : banPhat?.ds ?? [];
          const doi = soSanhPhienBan(dsCu, dsMoi);
          const nhan = { them: 'Thêm', xoa: 'Xóa', sua: 'Sửa' } as const;
          ketQua.replaceChildren(tao('h3', { textContent: `So với ${voi === 'nhap' ? 'bản NHÁP' : 'bản ĐANG DÙNG'}: ${doi.length} đối tượng đổi` }),
            tao('ul', { lop: 'ds-cay' }, ...doi.slice(0, 200).map((x) => { const li = tao('li', {}, tao('span', { lop: `nhan-doi ${x.kieu}`, textContent: nhan[x.kieu] }), tao('span', { lop: 'ten-cay', textContent: `${TS.NHAN_LOAI[x.loai as ThaoTac['loai']] ?? x.loai} ${x.ma}` })); li.addEventListener('click', () => { if (opCua(x.ma)) datChon({ kieu: 'tao', id: x.ma }, true); }); return li; })));
        };
        t.replaceChildren(
          tao('table', { lop: 'bang' }, ...r.data.map((g) => tao('tr', {},
            tao('td', { textContent: `#${g.so ?? '?'}` }), tao('td', { textContent: `${g.luc} · ${g.nguoi}${g.ghiChu ? ` · ${g.ghiChu}` : ''}${g.moiNhat ? ' · ĐANG DÙNG' : ''}` }),
            tao('td', {}, nut('So với nháp', () => void soSanh(g.bam, 'nhap'), 'nho'), g.moiNhat ? '' : nut('So với bản đang dùng', () => void soSanh(g.bam, 'dang-dung'), 'nho'),
              !g.moiNhat && vaiTro.includes('quan-tri') ? nut('Khôi phục', async () => { if (!window.confirm(`Đưa trò chơi về phiên bản #${g.so}? (Bản hiện tại vẫn giữ, khôi phục lại được.)`)) return; const k = await api(`/api/studio/the-gioi/${g.bam}/moi-nhat`, 'POST', {}); bao(k.ok ? `Đã khôi phục phiên bản #${g.so}.` : k.message ?? 'Không khôi phục được.'); veBangPhai(); }, 'nho nguy') : '')))),
          ketQua);
      })();
    } else if (bangPhai === 'luoc-do') {
      // ---- Đợt 9 Q17: lược đồ thuộc tính tùy biến của điểm - quản trị định nghĩa (khóa, nhãn, kiểu).
      const ds2 = luocDo.map((x) => ({ ...x }));
      const ve2 = () => t.replaceChildren(
        tao('p', { lop: 'tam', textContent: 'Mỗi trường hiện thành một ô ở bảng sửa địa danh. Khóa: a-z, 0-9, - và _.' }),
        ...ds2.map((f, i) => tao('div', { lop: 'hang' }, oChu('Khóa', f.khoa, (v) => { f.khoa = v; }, 40), oChu('Nhãn', f.nhan, (v) => { f.nhan = v; }, 80), oChon('Kiểu', f.kieu, { chu: 'Chữ', so: 'Số', 'lien-ket': 'Liên kết' }, (v) => { f.kieu = v; }), nut('Xóa', () => { ds2.splice(i, 1); ve2(); }, 'nho nguy'))),
        tao('div', { lop: 'hang' }, nut('Thêm trường', () => { ds2.push({ khoa: `truong-${ds2.length + 1}`, nhan: 'Trường mới', kieu: 'chu' }); ve2(); }),
          nut('Lưu lược đồ', async () => { const r = await api<typeof luocDo>('/api/studio/luoc-do-diem', 'PUT', { truong: ds2 }); if (!r.ok) { bao(r.message ?? 'Không lưu được.'); return; } luocDo = r.data ?? ds2; bao('Đã lưu lược đồ.'); veBangTrai(); }, 'chinh')));
      ve2();
    } else if (bangPhai === 'cay') {
      // ---- Đợt 9 Q16 (W4.4): OUTLINER - nhóm theo thư mục (`nhom`) rồi theo loại; ẩn / khóa / bấm = chọn + bay tới / nhấp đúp = đổi tên.
      const tim = tao('input', { type: 'search', placeholder: 'Lọc theo tên / mã / thẻ...', value: timCay, lop: 'tim-tn' });
      tim.addEventListener('input', () => { timCay = tim.value; veBangPhai(); requestAnimationFrame(() => { const e = document.querySelector<HTMLInputElement>('#phai-than .tim-tn'); e?.focus(); e?.setSelectionRange(timCay.length, timCay.length); }); });
      const loai = [...new Set(ds.filter(CN.laOpTao).map((x) => x.loai))];
      const chonLoai = oChon('Loại', locCay, { '': 'Tất cả', ...Object.fromEntries(loai.map((l) => [l, TS.NHAN_LOAI[l]])) } as Record<string, string>, (v) => { locCay = v; veBangPhai(); });
      const k = timCay.trim().toLowerCase();
      const dsCay = ds.filter(CN.laOpTao).filter((x) => (!locCay || x.loai === locCay) && (!k || tenOp(x).toLowerCase().includes(k) || x.id.includes(k) || ((x as { the?: string[] }).the ?? []).some((q) => q.includes(k))));
      const nhom = new Map<string, ThaoTac[]>();
      for (const x of dsCay) { const g = (x as { nhom?: string }).nhom ? `📁 ${(x as { nhom?: string }).nhom}` : TS.NHAN_LOAI[x.loai]; (nhom.get(g) ?? nhom.set(g, []).get(g)!).push(x); }
      const dang = new Set(idDangChon());
      const dong = (x: ThaoTac) => {
        const an = anDT.has(x.id); const kh = khoaDT.has(x.id);
        const ten = tao('span', { lop: 'ten-cay', textContent: tenOp(x), title: `${x.id} - bấm: chọn + bay tới; nhấp đúp: đổi tên` });
        ten.addEventListener('click', () => { if (an) { bao('Đối tượng đang ẩn - bấm "Hiện" trước.'); return; } datCongCu('chon'); datChon({ kieu: 'tao', id: x.id }, true); });
        ten.addEventListener('dblclick', () => { const v = window.prompt('Tên mới', tenOp(x)); if (v !== null) apLenh(TS.suaThuocTinh(ds, x.id, { ten: v.trim() || undefined })); });
        const li = tao('li', { lop: `${dang.has(x.id) ? 'dang-chon' : ''}${an ? ' an' : ''}`, draggable: true },
          nut(an ? 'Hiện' : 'Ẩn', () => { if (an) anDT.delete(x.id); else anDT.add(x.id); luuBo(); if (!an && dang.has(x.id)) datChon(null); apDs(ds); veBangPhai(); }, 'nho', an ? 'Hiện lại trong studio' : 'Ẩn trong studio (không đổi gói)'),
          nut(kh ? 'Mở' : 'Khóa', () => { if (kh) khoaDT.delete(x.id); else khoaDT.add(x.id); luuBo(); veBangPhai(); }, 'nho', kh ? 'Mở khóa' : 'Khóa: không chọn / kéo được trên bản đồ'),
          ten);
        li.addEventListener('dragstart', (e) => e.dataTransfer?.setData('text/x-op', x.id));
        return li;
      };
      const nhomEl = [...nhom].sort((a, b) => a[0].localeCompare(b[0])).map(([ten, xs]) => {
        const sum = tao('summary', { textContent: `${ten} (${xs.length})` });
        // Kéo một dòng thả lên tiêu đề thư mục = đưa vào thư mục đó.
        sum.addEventListener('dragover', (e) => { if (ten.startsWith('📁')) e.preventDefault(); });
        sum.addEventListener('drop', (e) => { const id = e.dataTransfer?.getData('text/x-op'); if (id && ten.startsWith('📁')) apLenh(CN.datNhom(ds, [id], ten.slice(2).trim())); });
        return tao('details', { open: xs.length <= 40 || Boolean(k) }, sum, tao('ul', { lop: 'ds-cay' }, ...xs.slice(0, 300).map(dong), xs.length > 300 ? tao('li', { lop: 'tam', textContent: `... và ${xs.length - 300} nữa - lọc để thu hẹp.` }) : ''));
      });
      t.replaceChildren(tim, chonLoai,
        tao('div', { lop: 'hang' },
          nut('Cô lập phần đang chọn', () => { const giu = new Set(idDangChon()); if (!giu.size) { bao('Chọn đối tượng trước.'); return; } for (const x of ds) if (CN.laOpTao(x) && !giu.has(x.id)) anDT.add(x.id); luuBo(); apDs(ds); veBangPhai(); }, 'nho'),
          nut('Hiện tất cả', () => { anDT.clear(); luuBo(); apDs(ds); veBangPhai(); }, 'nho'), nut('Mở khóa tất cả', () => { khoaDT.clear(); luuBo(); veBangPhai(); }, 'nho'),
          nut('Thư mục từ phần đang chọn', () => { const v = window.prompt('Tên thư mục'); if (v) apLenh(CN.datNhom(ds, idDangChon(), v)); }, 'nho')),
        tao('p', { lop: 'tam', textContent: `${dsCay.length} đối tượng · ${anDT.size} ẩn · ${khoaDT.size} khóa. Kéo một dòng thả lên tên thư mục để chuyển thư mục.` }),
        ...nhomEl);
    } else if (bangPhai === 'goc-nhin') {
      // ---- Đợt 9 Q16 (W4.4 camera): góc nhìn đã lưu (trên máy này).
      const KHOA_GN = 'ban-do-3d.studio-goc-nhin';
      const ds2 = (() => { try { return JSON.parse(kho?.getItem(KHOA_GN) ?? '[]') as Array<{ ten: string; m: number[]; t: number[] }>; } catch { return []; } })();
      const luu = (x: typeof ds2) => { try { kho?.setItem(KHOA_GN, JSON.stringify(x)); } catch { /* riêng tư */ } veBangPhai(); };
      t.replaceChildren(
        nut('Lưu góc nhìn hiện tại', () => { const ten = window.prompt('Tên góc nhìn', `Góc ${ds2.length + 1}`); if (ten) luu([...ds2, { ten, m: may.position.toArray().map((v) => Math.round(v * 10) / 10), t: dk.target.toArray().map((v) => Math.round(v * 10) / 10) }]); }, 'chinh'),
        tao('ul', { lop: 'ds-cay' }, ...ds2.map((g, i) => tao('li', {}, nut(`${i + 1}. ${g.ten}`, () => { may.position.fromArray(g.m); dk.target.fromArray(g.t); dk.update(); }), nut('Xóa', () => luu(ds2.filter((_, j) => j !== i)), 'nho nguy')))),
        tao('p', { lop: 'tam', textContent: 'Alt + 1..9: gọi lại góc nhìn thứ 1..9.' }));
    } else if (bangPhai === 'nen') {
      const chonNen = (v: typeof nen, nhan: string) => { const i = tao('input', { type: 'radio', name: 'nen', checked: nen === v }); i.addEventListener('change', () => { nen = v; dungLaiDat(); }); return tao('label', { lop: 'dong' }, i, nhan); };
      const sang = tao('input', { type: 'range', min: '0.4', max: '1.6', step: '0.05', value: String(doSang) });
      sang.addEventListener('input', () => { doSang = Number(sang.value); apDoSang(); });
      t.replaceChildren(chonNen('ve-tinh', 'Ảnh vệ tinh (đã vá mây)'), chonNen('dia-hinh', 'Địa hình tô màu theo độ cao'), chonNen('xam', 'Nền xám (dễ nhìn đối tượng vẽ)'), chonNen('ban-do', 'Bản đồ (vẽ từ đường, nhà, nước, ranh giới của xã)'), tao('label', {}, 'Độ sáng nền', sang),
        // Đợt 9 Q19 (W4.4 P2): GIỜ TRONG NGÀY (hướng + màu nắng, màu trời) + SƯƠNG MÙ - chỉ để xem / chụp, không vào gói.
        (() => { const r = tao('input', { type: 'range', min: '5', max: '19', step: '0.25', value: String(gioXem) }); r.addEventListener('input', () => { gioXem = Number(r.value); apGio(); }); return tao('label', {}, 'Giờ trong ngày (xem / chụp)', r); })(),
        oTich('Sương mù', Boolean(canh.fog), (v) => { canh.fog = v ? new THREE.Fog(canh.background instanceof THREE.Color ? canh.background.clone() : new THREE.Color('#9fc7e8'), 300, 4000) : null; }),
        (() => { const r = tao('input', { type: 'range', min: '0.1', max: '1', step: '0.05', value: String(doDam) }); r.addEventListener('change', () => { doDam = Number(r.value); if (nen === 've-tinh') dungLaiDat(); }); return tao('label', {}, 'Độ đậm ảnh vệ tinh (trộn xám)', r); })(),
        tao('p', { lop: 'tam', textContent: 'Ảnh vệ tinh 10 m mỗi điểm ảnh: nhà nhỏ khó thấy - phóng sát, đối chiếu bằng "Nhìn mặt đất" trên mô hình 3D.' }));
    } else if (bangPhai === 'du-lieu') {
      const o = (k: keyof typeof lop, nhan: string) => oTich(nhan, lop[k], (v) => { lop[k] = v; apLop(k); });
      t.replaceChildren(
        o('nha', 'Nhà'), o('duong', 'Đường'), o('moHinh', 'Mô hình đặt thêm'), o('vung', 'Vùng'),
        o('diaDanh', 'Địa danh'), o('donVi', 'Cơ quan, đơn vị'), o('net', 'Nét địa hình'),
        o('haTang', 'Hạ tầng + hư hỏng'), o('nuoc', 'Hồ (chọn để chỉnh mực nước)'), o('ranh', 'Ranh giới xã (TẠM, chưa duyệt)'),
        o('luoi', 'Lưới ô 256 m (đơn vị lưu gói)'), o('congTrinh', 'Công trình (trụ sở, trường, chợ, chùa, cổng chào)'),
        tao('h3', { textContent: 'Độ mờ + khóa lớp' }),
        ...(([['nha', 'Nhà + công trình'], ['duong', 'Đường'], ['vung', 'Vùng'], ['moHinh', 'Mô hình đặt thêm'], ['haTang', 'Hạ tầng']] as const).map(([k, nhan]) => {
          const nhomL = (): THREE.Object3D[] => (k === 'nha' ? [nhaLuoi, nhomCtts] : k === 'duong' ? [luoiDuong] : k === 'vung' ? [nhomVung] : k === 'moHinh' ? [nhomThem] : [nhomHt]).filter((x): x is THREE.Object3D => Boolean(x));
          const r = tao('input', { type: 'range', min: '0.1', max: '1', step: '0.05', value: '1' });
          r.addEventListener('input', () => { const a = Number(r.value); for (const g of nhomL()) g.traverse((o) => { for (const m of [(o as THREE.Mesh).material].flat().filter(Boolean) as THREE.Material[]) { m.transparent = a < 1 || (m.userData.trongSuotGoc ??= m.transparent); m.opacity = a; } }); });
          return tao('div', { lop: 'hang' }, tao('span', { textContent: nhan, lop: 'nhan-lop' }), r, oTich('Khóa', khoaLop.has(k), (v) => { if (v) khoaLop.add(k); else khoaLop.delete(k); }));
        })),
        tao('h3', { textContent: 'Bắt điểm khi vẽ (Alt giữ = tạm tắt)' }),
        ...(([['dau', 'Đầu đường'], ['dinh', 'Đỉnh'], ['canh', 'Trên cạnh'], ['giua', 'Giữa đoạn'], ['giao', 'Giao điểm'], ['vuong', 'Vuông góc với đường'], ['truc', 'Thẳng trục X / Z']] as const).map(([k, nhan]) => oTich(nhan, Boolean(loaiBam[k]), (v) => { loaiBam[k] = v; luuLoaiBam(); }))),
        oSo('Bắt lưới khi vẽ (m, 0 = tắt)', loaiBam.luoi ?? 0, (v) => { loaiBam.luoi = Math.max(0, Math.min(100, v)) || undefined; luuLoaiBam(); }, { min: 0, max: 100, buoc: 1 }),
      );
    } else if (bangPhai === 'van-de') {
      if (!vanDe.length) { t.replaceChildren(tao('p', { lop: 'tam', textContent: 'Không có vấn đề nào. Bộ kiểm chạy lại sau mỗi thao tác.' })); return; }
      const ul = tao('ul', { lop: 'ds' });
      for (const v of [...vanDe].sort((a, b) => (a.muc === b.muc ? 0 : a.muc === 'loi' ? -1 : 1))) ul.append(tao('li', {}, tao('span', { lop: v.muc === 'loi' ? 'loi-dot' : 'cb-dot' }), nut(v.tb, () => bayToiVanDe(v), 'lien')));
      t.replaceChildren(tao('p', { lop: 'tam', textContent: 'Lỗi (đỏ) chặn xuất bản; cảnh báo (vàng) chỉ hỏi lại. Bấm để bay tới.' }), ul);
    } else if (bangPhai === 'thay-doi') {
      const td = TS.soSanhGoi(gocHt.ds, ds);
      const ul = tao('ul', { lop: 'ds' });
      for (const x of td) {
        ul.append(tao('li', {}, tao('span', { lop: `kieu-${x.kieu}`, textContent: x.kieu === 'moi' ? 'Mới' : x.kieu === 'doi' ? 'Đổi' : 'Bỏ' }),
          nut(x.nhan, () => { if (opCua(x.id)) datChon({ kieu: 'tao', id: x.id }, true); else { const p = viTriCua({ kieu: 'tao', id: x.id }); if (p) kn.bayToi(p[0], p[1]); } }, 'lien'),
          nut('Hoàn', () => apLenh(TS.hoanVeGoc(gocHt.ds, ds, x.id)), '', 'Trả về như bản đang phát hành')));
      }
      const chonTep = tao('input', { type: 'file', accept: '.json,application/json', hidden: true });
      chonTep.addEventListener('change', async () => {
        const f = chonTep.files?.[0]; if (!f) return;
        try { const p = diTruPatch(JSON.parse(await f.text())); if (!p) throw new Error('hong'); apLenh(Object.values(p.patch.o).flat()); bao(`Đã nạp "${f.name}"${p.hong ? ` (bỏ ${p.hong} thao tác hỏng)` : ''}.`); } catch { bao('Tệp không phải gói thế giới hợp lệ.'); }
      });
      // Đợt 9 Q9 (Z9): bản gửi duyệt - người duyệt Duyệt (thành gói thế giới mới) / Trả lại có lý do; người gửi thấy kết quả.
      const ulDuyet = tao('ul', { lop: 'ds' });
      for (const g of dsGuiDuyet.slice(0, 15)) {
        const nhanTt = g.trangThai === 'cho' ? 'Chờ duyệt' : g.trangThai === 'da-duyet' ? `Đã duyệt (${g.xuLyBoi ?? ''})` : g.trangThai === 'tra-lai' ? `Trả lại: ${g.lyDo ?? ''}` : 'Đã rút';
        ulDuyet.append(tao('li', {}, tao('span', { lop: `gd-${g.trangThai}`, textContent: nhanTt }), ` ${g.nguoi} · ${g.guiLuc} · ${g.ghiChu} `,
          g.trangThai === 'cho' && quyen.xuatBan ? nut('Duyệt', async () => { const r = await api<{ bam: string }>(`/api/studio/gui-duyet/${g.id}/duyet`, 'POST', {}); bao(r.ok ? `Đã duyệt và xuất bản (mã ${r.data?.bam.slice(0, 8)}).` : r.message ?? 'Lỗi.'); await napGuiDuyet(); veTrangThai(); veBangPhai(); }, 'chinh') : '',
          g.trangThai === 'cho' && quyen.xuatBan ? nut('Trả lại', async () => { const lyDo = window.prompt('Lý do trả lại (người gửi sẽ thấy):') ?? ''; if (!lyDo.trim()) return; const r = await api(`/api/studio/gui-duyet/${g.id}/tra-lai`, 'POST', { lyDo }); bao(r.ok ? 'Đã trả lại.' : r.message ?? 'Lỗi.'); await napGuiDuyet(); veTrangThai(); veBangPhai(); }, 'nguy') : ''));
      }
      t.replaceChildren(
        tao('p', { lop: 'tam', textContent: `${td.length} thay đổi so với bản đang phát hành${gocHt.bam ? ` (${gocHt.bam.slice(0, 8)})` : ''}. Nháp tự lưu trên máy này.` }), ul,
        tao('h3', { textContent: 'Gửi duyệt' }), dsGuiDuyet.length ? ulDuyet : tao('p', { lop: 'tam', textContent: 'Chưa có bản gửi duyệt nào.' }),
        tao('h3', { textContent: 'Bản nháp' }),
        tao('div', { lop: 'hang' }, nut('Tải JSON nháp', () => taiVe('the-gioi-nhap.json', JSON.stringify(TS.xuatPatch(ds).patch, null, 1))), tao('label', { lop: 'nut' }, 'Nạp JSON...', chonTep)),
        tao('div', { lop: 'hang' },
          nut('Nạp bản đang phát hành', () => napBanPhat(), '', 'Bỏ nháp, bắt đầu lại từ bản đang phát hành'),
          nut('Chơi thử bản nháp', () => window.open(`/tham-quan.html?nhap=1&x=${Math.round(dk.target.x)}&z=${Math.round(dk.target.z)}`, '_blank', 'noopener')),
          // Kế hoạch P5 (22/10/2026): xem đúng như trang tích hợp thấy - bản đồ nhúng 3D (bản ĐÃ XUẤT BẢN; nháp chỉ có trên máy này).
          nut('Xem như bản đồ nhúng', () => { const goc = window.location.hostname.endsWith('xanuicam.vn') ? 'https://3d.xanuicam.vn/nhung' : '/nhung.html'; window.open(`${goc}?che-do=3d`, '_blank', 'noopener'); }, '', 'Mở bản đồ nhúng 3D (như trungtamdieuhanh.xanuicam.vn) với gói thế giới đã xuất bản')),
      );
    } else if (bangPhai === 'lich-su') {
      // Đợt 9 Q9 (P8): 200 bước gần nhất - bấm một bước để quay về đúng trạng thái đó (vẫn làm lại được tới bước mới nhất).
      const ul = tao('ol', { lop: 'ds', reversed: true } as Partial<HTMLOListElement>);
      for (let k = lichSu.soBuoc - 1; k >= Math.max(0, lichSu.soBuoc - 200); k -= 1) {
        const truocK = k > 0 ? lichSu.buoc(k - 1)! : gocHt.ds;
        const td = TS.soSanhGoi(truocK, lichSu.buoc(k)!);
        const n = nut(k === 0 ? 'Lúc mở studio' : `${td.length} thay đổi${td[0] ? `: ${td[0].nhan}` : ''}`, () => { const x = lichSu.den(k); if (x) apDs(x); veBangPhai(); }, 'lien');
        n.setAttribute('aria-current', String(k === lichSu.viTri));
        ul.append(tao('li', {}, n, k === lichSu.viTri ? tao('span', { lop: 'tam', textContent: ' (đang ở đây)' }) : ''));
      }
      t.replaceChildren(tao('p', { lop: 'tam', textContent: `${lichSu.soBuoc} bước (tối đa 200). Bấm để quay về bước đó.` }), ul);
    } else if (bangPhai === 'phim') {
      const dong = [['V / 1-9', 'Chọn / Điểm / Đường / Vùng / Nhà / Mô hình / Địa hình / Hạ tầng / Hư hỏng / Công trình'], ['Shift + bấm / Shift + kéo', 'Chọn thêm / chọn khung'], ['Ctrl+D', 'Nhân bản phần đang chọn'], ['Ctrl+C / Ctrl+V', 'Chép / dán (nhiều đối tượng; dán tại con trỏ, con trỏ ngoài bản đồ thì giữa khung nhìn)'], ['O / K', 'Bảng Cây đối tượng / Góc nhìn'], ['Alt + 1..9', 'Gọi góc nhìn đã lưu'], ['Kéo trái', 'Dời bản đồ'], ['Kéo phải / Ctrl + kéo', 'Xoay, nghiêng'], ['Cuộn', 'Phóng theo con trỏ'], ['Mũi tên', 'Dời (Shift: xoay)'], ['+ / -', 'Phóng to / thu nhỏ'], ['N', 'Về hướng Bắc'], ['D', 'Đổi 2D / 3D'], ['G', 'Nhìn mặt đất (W/A/S/D đi, Esc thoát)'], ['Enter / nhấp đúp', 'Vẽ xong'], ['Backspace', 'Bỏ điểm vừa vẽ'], ['Esc', 'Hủy vẽ / bỏ chọn / đóng bảng'], ['Delete', 'Xóa đỉnh đang chọn hoặc đối tượng'], ['Q', 'Vuông góc nhà / vùng'], ['F', 'Bay tới đối tượng đang chọn'], ['W / E / R', 'Di chuyển / xoay / co giãn mô hình'], ['Ctrl+Z / Ctrl+Shift+Z', 'Hoàn tác / làm lại'], ['X', 'Bật / tắt bắt lưới (1 m, 15 độ)'], ['H', 'Bảng Lịch sử'], ['Ctrl+S', 'Xuất bản'], ['Ctrl+F hoặc /', 'Tìm kiếm'], ['B L I C ?', 'Bảng Nền / Lớp / Vấn đề / Thay đổi / Phím']];
      const doi = tao('div', { lop: 'o' }, tao('h3', { textContent: 'Đổi phím (nhớ trên máy này)' }),
        tao('table', { lop: 'bang' }, ...PHIM_DOI.map(([goc, nhan]) => {
          const i = tao('input', { value: phimRieng[goc] ?? goc, maxLength: 1, size: 2, title: `Phím cho "${nhan}" (mặc định ${goc})` });
          i.addEventListener('change', () => { const v = i.value.trim().toLowerCase(); if (!v || v === goc) delete phimRieng[goc]; else phimRieng[goc] = v; luuPhim(); });
          return tao('tr', {}, tao('td', { textContent: nhan }), tao('td', {}, i));
        })),
        nut('Về mặc định', () => { for (const k2 of Object.keys(phimRieng)) delete phimRieng[k2]; luuPhim(); veBangPhai(); }));
      t.replaceChildren(tao('table', { lop: 'bang' }, ...dong.map(([a, c]) => tao('tr', {}, tao('td', {}, tao('kbd', { textContent: a })), tao('td', { textContent: c })))), doi);
    } else if (bangPhai === 'khac') {
      const dx = tao('textarea', { rows: 5, spellcheck: false, placeholder: '{"thaoTac":[...]}' });
      const dxKq = tao('pre');
      const csv = tao('textarea', { rows: 4, spellcheck: false });
      const csvKq = tao('pre', { textContent: `${cauHoi.length} câu hỏi trong bản nháp.` });
      t.replaceChildren(
        tao('h3', { textContent: 'Đề xuất của agent' }), tao('p', { lop: 'tam', textContent: 'Dán JSON do tools/studio-cli / agent sinh ra, xem trước rồi Áp dụng hoặc Bác.' }), dx,
        tao('div', { lop: 'hang' },
          nut('Xem trước', () => {
            let tho: unknown;
            try { tho = JSON.parse(dx.value); } catch { dxKq.textContent = 'JSON không hợp lệ.'; return; }
            const kq = kiemDeXuat(tho, { moHinh: Object.fromEntries(Object.entries(mf.tep).filter(([k]) => !k.startsWith('nhan-vat')).map(([k, v]) => [k, v.tamGiac])), trenDuong: (x, z, le) => chiMuc.tren(x, z, le), nha: nhaHien.map((x) => x.n) }, ds);
            deXuatNhan = kq.nhan;
            dxKq.textContent = [`Nhận ${kq.nhan.length} thao tác (${kq.tamGiac.toLocaleString('vi-VN')} tam giác).`, ...kq.loi.map((l) => `Lỗi: ${l}`)].join('\n');
          }),
          nut('Áp dụng', () => { if (!deXuatNhan.length) return; apLenh([...ds, ...deXuatNhan]); deXuatNhan = []; dxKq.textContent = 'Đã áp dụng vào bản nháp.'; }),
          nut('Bác', () => { deXuatNhan = []; dxKq.textContent = 'Đã bác đề xuất.'; })),
        dxKq,
        tao('h3', { textContent: 'Ngân hàng câu hỏi (CSV)' }), tao('p', { lop: 'tam', textContent: 'Cột: ma, chu_de, do_kho, cau_hoi, a, b, c, d, dap_an, giai_thich, luat.' }), csv,
        tao('div', { lop: 'hang' },
          nut('Nhập CSV', () => {
            const r = nhapCsvCauHoi(csv.value);
            const moi = new Map(cauHoi.map((q) => [q.id, q])); for (const q of r.cauHoi) moi.set(q.id, q);
            cauHoi = [...moi.values()];
            try { kho?.setItem(KHOA_CH, xuatCsvCauHoi(cauHoi)); } catch { /* đầy / riêng tư */ }
            csvKq.textContent = [`${cauHoi.length} câu hỏi trong bản nháp. Nhận ${r.cauHoi.length} dòng.`, ...r.loi.map((l) => `Dòng ${l.dong}: ${l.loi}`)].join('\n');
          }),
          nut('Tải CSV', () => taiVe('cau-hoi.csv', `﻿${xuatCsvCauHoi(cauHoi)}`, 'text/csv;charset=utf-8'))),
        csvKq,
      );
    }
  };

  // ================================================================ xuất bản
  const hop = hoi<HTMLDialogElement>('#hop-xuat-ban');
  const guiXuatBan = async (ghiDe: boolean) => {
    const loiP = hoi('#xb-loi');
    const ghiChu = hoi<HTMLTextAreaElement>('#xb-ghi-chu').value.trim();
    if (!ghiChu) { loiP.textContent = 'Nhập ghi chú phiên bản.'; return; }
    hoi<HTMLButtonElement>('#xb-gui').disabled = true;
    const r = await api<{ bam: string }>('/api/studio/the-gioi', 'POST', { patch: TS.xuatPatch(ds).patch, ghiChu, goc: gocHt.bam, ...(ghiDe ? { ghiDe: true } : {}) });
    hoi<HTMLButtonElement>('#xb-gui').disabled = false;
    if (r.status === 409) { loiP.textContent = r.message ?? 'Có người vừa xuất bản.'; hoi('#xb-ghi-de').hidden = false; return; }
    if (!r.ok || !r.data) { loiP.textContent = r.message ?? `Lỗi ${r.status}.`; return; }
    gocHt = { bam: r.data.bam, ds: [...ds] };
    TS.luuGoc(kho, gocHt.bam, gocHt.ds);
    hoi<HTMLTextAreaElement>('#xb-ghi-chu').value = '';
    hop.close(); capNhatDem();
    hoi('#canh-goc').hidden = true;
    if (bangPhai === 'thay-doi') veBangPhai();
    bao(`Đã xuất bản (mã ${r.data.bam.slice(0, 8)}). Trò chơi nhận trong tối đa 5 phút.`);
  };
  // Đợt 9 Q9 (Z9): GỬI DUYỆT - biên tập viên không có quyền xuất bản gửi bản nháp cho người duyệt; người duyệt xem / duyệt ở bảng Thay đổi.
  const guiDuyet = async () => {
    const loiP = hoi('#xb-loi');
    const ghiChu = hoi<HTMLTextAreaElement>('#xb-ghi-chu').value.trim();
    if (!ghiChu) { loiP.textContent = 'Nhập ghi chú cho người duyệt.'; return; }
    const than = { patch: TS.xuatPatch(ds).patch, ghiChu, goc: gocHt.bam };
    const r = await api('/api/studio/gui-duyet', 'POST', than);
    if (!r.ok && r.status === 0) { await hangCho.them(than); hop.close(); bao('Đang NGOẠI TUYẾN - bản gửi duyệt đã xếp hàng, có mạng sẽ tự gửi.'); return; }
    if (!r.ok) { loiP.textContent = r.message ?? `Lỗi ${r.status}.`; return; }
    hoi<HTMLTextAreaElement>('#xb-ghi-chu').value = '';
    hop.close();
    await napGuiDuyet();
    veTrangThai();
    if (bangPhai === 'thay-doi') veBangPhai();
    bao('Đã gửi duyệt - thay đổi chuyển sang màu xanh (chờ duyệt).');
  };
  hoi('#xb-gui-duyet').addEventListener('click', () => void guiDuyet());
  const moXuatBan = () => {
    const td = TS.soSanhGoi(gocHt.ds, ds);
    if (!td.length) { bao('Không có thay đổi nào để xuất bản.'); return; }
    if (!quyen.coMay) { bao('Chưa nối máy chủ studio (máy dev) - chỉ tải JSON nháp được.'); return; }
    hoi('#xb-gui').hidden = !quyen.xuatBan;
    hoi('#xb-gui-duyet').hidden = !quyen.sua;
    const loi = vanDe.filter((v) => v.muc === 'loi'); const cb = vanDe.filter((v) => v.muc === 'canh-bao');
    const dem = (k: string) => td.filter((x) => x.kieu === k).length;
    hoi('#xb-tom-tat').replaceChildren(
      tao('p', { textContent: `${td.length} thay đổi: ${dem('moi')} mới, ${dem('doi')} đổi, ${dem('bo')} bỏ.` }),
      loi.length ? tao('div', { lop: 'canh-bao' }, `${loi.length} LỖI phải sửa trước khi xuất bản (bảng Vấn đề):`, tao('ul', {}, ...loi.slice(0, 8).map((v) => tao('li', { textContent: v.tb })))) : '',
      cb.length ? tao('p', { lop: 'tam', textContent: `${cb.length} cảnh báo (xem bảng Vấn đề) - vẫn xuất bản được.` }) : '',
    );
    hoi('#xb-loi').textContent = '';
    hoi('#xb-ghi-de').hidden = true;
    hoi<HTMLButtonElement>('#xb-gui').disabled = loi.length > 0;
    hop.showModal();
  };
  hoi('#nut-xuat-ban').addEventListener('click', moXuatBan);
  hoi('#form-xuat-ban').addEventListener('submit', (e) => { e.preventDefault(); void guiXuatBan(false); });
  hoi('#xb-ghi-de').addEventListener('click', () => { if (window.confirm('Ghi đè bản người khác vừa xuất bản? Thay đổi của họ sẽ mất khỏi trò chơi (vẫn quay lại được ở trang quản trị, mục Thế giới).')) void guiXuatBan(true); });
  hoi('#xb-huy').addEventListener('click', () => hop.close());

  // ================================================================ hoàn tác, nút bản đồ, tìm kiếm
  const hoanTac = () => { const x = lichSu.hoanTac(); if (x) apDs(x); };
  const lamLai = () => { const x = lichSu.lamLai(); if (x) apDs(x); };
  hoi('#hoan-tac').addEventListener('click', hoanTac);
  hoi('#lam-lai').addEventListener('click', lamLai);
  hoi('#phong-to').addEventListener('click', () => kn.phong(0.6));
  hoi('#thu-nho').addEventListener('click', () => kn.phong(1.6));
  hoi('#la-ban').addEventListener('click', () => kn.veBac());
  hoi('#che-do-nhin').addEventListener('click', () => { kn.datCheDo(kn.cheDo() === '2d' ? '3d' : '2d'); capNhatCheDo(); });
  hoi('#mat-dat').addEventListener('click', () => { kn.datCheDo(kn.cheDo() === 'mat-dat' ? '3d' : 'mat-dat'); capNhatCheDo(); });

  const oTim = hoi<HTMLInputElement>('#o-tim'); const kqTim = hoi<HTMLUListElement>('#kq-tim');
  let dsTim: Array<{ ten: string; phu: string; x: number; z: number; chon?: Chon }> = [];
  let iTim = 0;
  const boDau = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const timKiem = () => {
    const q = oTim.value.trim();
    dsTim = [];
    if (q) {
      const xz = docToaDo(q, gocUtm);
      if (xz) dsTim.push({ ten: `Tọa độ ${q}`, phu: `x ${Math.round(xz[0])} z ${Math.round(xz[1])}`, x: xz[0], z: xz[1] });
      const k = boDau(q);
      for (const g of diaDanh) if (boDau(g.ten).includes(k)) { const [x, z] = sangCanh(g.kinhDo, g.viDo, gocUtm); dsTim.push({ ten: g.ten, phu: `Địa danh · ${NHAN_LOAI_DD[g.loai] ?? g.loai}`, x, z, chon: { kieu: 'dia-danh', id: g.ma } }); }
      for (const g of donVi) if (boDau(g.ten).includes(k)) { const [x, z] = sangCanh(g.kinhDo, g.viDo, gocUtm); dsTim.push({ ten: g.ten, phu: 'Cơ quan, đơn vị', x, z, chon: { kieu: 'don-vi', id: g.ma } }); }
      const daCo = new Set<string>();
      for (const x of duongHien) if (x.d.ten && boDau(x.d.ten).includes(k) && !daCo.has(x.d.ten)) { daCo.add(x.d.ten); const p = x.d.diem[Math.floor(x.d.diem.length / 2)]; dsTim.push({ ten: x.d.ten, phu: `Đường · ${NHAN_CAP[x.d.cap as CapDuong] ?? x.d.cap}`, x: p[0], z: p[1], chon: { kieu: x.moi ? 'tao' : 'duong-sinh', id: x.id } }); }
    }
    dsTim = dsTim.slice(0, 30); iTim = 0;
    kqTim.replaceChildren(...dsTim.map((r, i) => { const li = tao('li', { role: 'option' } as Partial<HTMLLIElement>, r.ten, tao('small', { textContent: r.phu })); li.setAttribute('aria-selected', String(i === iTim)); li.addEventListener('mousedown', (e) => { e.preventDefault(); denKq(i); }); return li; }));
    kqTim.hidden = !dsTim.length;
  };
  const denKq = (i: number) => { const r = dsTim[i]; if (!r) return; kn.bayToi(r.x, r.z, 260); if (r.chon) { if (cc !== 'chon') datCongCu('chon'); datChon(r.chon); } kqTim.hidden = true; oTim.blur(); };
  oTim.addEventListener('input', timKiem);
  oTim.addEventListener('blur', () => { setTimeout(() => { kqTim.hidden = true; }, 150); });
  oTim.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); iTim = (iTim + (e.key === 'ArrowDown' ? 1 : -1) + dsTim.length) % Math.max(1, dsTim.length); kqTim.querySelectorAll('li').forEach((li, i) => li.setAttribute('aria-selected', String(i === iTim))); }
    else if (e.key === 'Enter') { e.preventDefault(); denKq(iTim); }
    else if (e.key === 'Escape') { kqTim.hidden = true; oTim.blur(); }
  });

  // ================================================================ bàn phím
  const phimGiu = new Set<string>();
  addEventListener('keyup', (e) => { phimGiu.delete(e.key.toLowerCase()); kn.nhanPhim(e, false); });
  addEventListener('blur', () => phimGiu.clear());
  // Đợt 9 Q16 (W4.4): ĐỔI PHÍM - phím gốc -> phím người dùng chọn (nhớ trên máy).
  const PHIM_DOI: Array<[string, string]> = [['v', 'Chọn'], ['1', 'Điểm'], ['2', 'Đường'], ['3', 'Vùng'], ['4', 'Nhà'], ['5', 'Mô hình'], ['6', 'Địa hình'], ['7', 'Hạ tầng'], ['8', 'Hư hỏng'], ['9', 'Công trình'], ['0', 'Rải cây'], ['u', 'Đo đạc'], ['m', 'Di chuyển'], ['q', 'Vuông góc'], ['f', 'Bay tới'], ['x', 'Bắt lưới'], ['d', '2D / 3D'], ['g', 'Nhìn mặt đất'], ['n', 'Về hướng Bắc'], ['o', 'Bảng Cây đối tượng'], ['k', 'Bảng Góc nhìn']];
  const phimRieng: Record<string, string> = (() => { try { return JSON.parse(kho?.getItem('ban-do-3d.studio-phim') ?? '{}') as Record<string, string>; } catch { return {}; } })();
  const luuPhim = () => { try { kho?.setItem('ban-do-3d.studio-phim', JSON.stringify(phimRieng)); } catch { /* riêng tư */ } };
  addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || hop.open) { if (e.key === 'Escape' && el !== document.body) el.blur(); return; }
    const k0 = e.key.toLowerCase();
    // Phím đã đổi: dịch về phím gốc; phím gốc đã nhường cho phím khác thì bỏ qua.
    // Ctrl + phím KHÔNG đi qua bảng đổi phím (đổi phím công cụ sang c / v từng làm Ctrl+C / Ctrl+V câm).
    const ctrl = e.ctrlKey || e.metaKey;
    const goc = ctrl ? undefined : Object.entries(phimRieng).find(([, v]) => v === k0)?.[0];
    const k = ctrl ? k0 : (goc ?? (phimRieng[k0] ? '' : k0));
    if (datDan && k0 === 'escape') { thoatDatDan(); bao('Thôi dán.'); return; }
    if (layDiem && k0 === 'escape') { thoiLayDiem(); bao('Thôi lấy điểm.'); return; }
    if (ganCho && k0 === 'escape') { thoiGan(); bao('Thôi gắn tòa nhà.'); return; }
    // R = xoay bóng 90 độ theo kim đồng hồ (cùng chiều Xoay quanh điểm), Shift+R ngược lại.
    if (datDan && !ctrl && k0 === 'r') { datDan.quay += e.shiftKey ? 1 : -1; veBong(); goiYDan(); return; }
    if (ctrl && k0 === 'd') { e.preventDefault(); const ids = idDangChon(); if (ids.length) { const r = CN.nhanBan(ds, ids); apLenh(r.ds); chonNhieu(r.moi); bao(`Đã nhân bản ${ids.length} đối tượng (lệch 5 m).`); } return; }
    if (e.altKey && /^[1-9]$/.test(k0)) { e.preventDefault(); try { const g = (JSON.parse(kho?.getItem('ban-do-3d.studio-goc-nhin') ?? '[]') as Array<{ m: number[]; t: number[] }>)[Number(k0) - 1]; if (g) { may.position.fromArray(g.m); dk.target.fromArray(g.t); dk.update(); } } catch { /* bỏ qua */ } return; }
    if (ctrl && k === 'z') { e.preventDefault(); if (e.shiftKey) lamLai(); else hoanTac(); return; }
    if (ctrl && k === 'y') { e.preventDefault(); lamLai(); return; }
    if (ctrl && k === 's') { e.preventDefault(); moXuatBan(); return; }
    if ((ctrl && k === 'f') || k === '/') { e.preventDefault(); oTim.focus(); return; }
    if (ctrl && k === 'a' && tpBat() && cheDoTP === 'dinh') { e.preventDefault(); tpDinh = hinhChon()!.map((_, i) => i); veChon(); veBangTrai(); return; }
    if (ctrl && k !== 'c' && k !== 'v') return;
    if (kn.cheDo() === 'mat-dat') {
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); phimGiu.add(k); return; }
      if (k === 'escape' || k === 'g') { kn.datCheDo('3d'); capNhatCheDo(); return; }
    }
    if (ctrl && k === 'c') { saoChep(); return; }
    if (ctrl && k === 'v') { e.preventDefault(); dan(); return; }
    if (k === 'escape' && document.body.classList.contains('an-giao-dien')) { document.body.classList.remove('an-giao-dien'); return; }
    if (k === 'escape') {
      if (diChuyen) { diChuyen = null; huy(nhomVe); capNhatGoiY(); return; }
      if (kv?.dangSua()) { if (kv.phanChon()) kv.chonPhan(null); else kv.thoatSua(); return; }
      if (cc === 'do' && diemDo.length) { diemDo = []; veDo(); veBangTrai(); return; }
      if (tpBat()) { if (cheDoTP !== 'mat' && (tpDinh.length || tpCanh.length)) { tpDinh = []; tpCanh = []; veChon(); veBangTrai(); } else datTP(null); return; }
      tuyChon.veCho = null;
      if (dangVe.length) huyVe(); else if (chon) datChon(null); else if (bangPhai) moBangPhai(null); else datCongCu('chon');
      return;
    }
    if (kv?.dangSua() && (k === 'w' || k === 'e' || k === 'r')) { kv.datTayCam(k === 'w' ? 'translate' : k === 'e' ? 'rotate' : 'scale'); veBangTrai(); return; }
    if (k === 'm') { batDauDiChuyen(); return; }
    if (k === 'x') { doiBatLuoi(); bao(batLuoi ? 'Bắt lưới: BẬT (1 m, 15 độ, 0,1 lần)' : 'Bắt lưới: tắt'); return; }
    if (k === 'enter' && dangVe.length) { xongVe(); return; }
    if (k === 'backspace' && cc === 'do' && diemDo.length) { e.preventDefault(); diemDo.pop(); veDo(); veBangTrai(); return; }
    if (k === 'backspace' && dangVe.length) { e.preventDefault(); dangVe.pop(); dangVeBat.pop(); veDangVe(); capNhatGoiY(); return; }
    if ((k === 'delete' || k === 'backspace') && chon) {
      e.preventDefault();
      if (tpBat()) { xoaTP(); return; }
      if (xoaDoanChon() || xoaDinhChon()) return;
      if (chon.kieu === 'tao' || chon.kieu === 'nha-sinh' || chon.kieu === 'duong-sinh') { apLenh(TS.xoaDoiTuong(ds, chon.id)); datChon(null); }
      return;
    }
    // E2b: NGỮ CẢNH thành phần (công cụ Chọn + một hình) - 1 / 2 / 3 = đỉnh / cạnh / mặt; ngoài đó vẫn là công cụ vẽ.
    const PHIM_TP: Record<string, BD.CheDoTP> = { 1: 'dinh', 2: 'canh', 3: 'mat' };
    if (PHIM_TP[k] && coTP()) { datTP(PHIM_TP[k]); return; }
    const congCu: Record<string, CongCu> = { v: 'chon', 1: 'diem', 2: 'duong', 3: 'vung', 4: 'nha', 5: 'mo-hinh', 6: 'dia-hinh', 7: 'ha-tang', 8: 'hu-hong', 9: 'cong-trinh', 0: 'rai', u: 'do' };
    if (congCu[k]) { datCongCu(congCu[k]); return; }
    const coMoHinh = chon?.kieu === 'tao' && opCua(chon.id)?.loai === 'them';
    if (coMoHinh && (k === 'w' || k === 'e' || k === 'r')) { datGizmo(k === 'w' ? 'translate' : k === 'e' ? 'rotate' : 'scale'); veBangTrai(); return; }
    if (k === 'q') { vuongGocChon(); return; }
    if (k === 'f' && chon) { const p = viTriCua(chon); if (p) kn.bayToi(p[0], p[1], 160); return; }
    if (k === 'n') { kn.veBac(); return; }
    if (k === 'd') { kn.datCheDo(kn.cheDo() === '2d' ? '3d' : '2d'); capNhatCheDo(); return; }
    if (k === 'g') { kn.datCheDo('mat-dat'); capNhatCheDo(); return; }
    if (k === '+' || k === '=') { kn.phong(0.7); return; }
    if (k === '-' || k === '_') { kn.phong(1.4); return; }
    // T1: mũi tên GIỮ = trôi mượt có tăng / hãm tốc (Shift: xoay / nghiêng) - thay bước nhảy 12% mỗi lần bấm.
    if (k.startsWith('arrow')) { e.preventDefault(); kn.nhanPhim(e, true); return; }
    const bang: Record<string, string> = { b: 'nen', l: 'du-lieu', i: 'van-de', c: 'thay-doi', h: 'lich-su', '?': 'phim', o: 'cay', k: 'goc-nhin' };
    if (bang[k] && k !== '?') { moBangPhai(bang[k]); return; }
    if (bang[e.key]) moBangPhai(bang[e.key]);
  });

  // ================================================================ bản đồ nhỏ + thước + la bàn
  const bdn = hoi<HTMLCanvasElement>('#ban-do-nho');
  const g2 = bdn.getContext('2d')!;
  const X0 = mt.x0; const Z0 = mt.z0; const RX = (mt.cot - 1) * mt.buoc; const RZ = (mt.hang - 1) * mt.buoc;
  const anhBdn = anh?.image as CanvasImageSource | undefined;
  const veBdn = () => {
    g2.clearRect(0, 0, bdn.width, bdn.height);
    if (anhBdn) g2.drawImage(anhBdn, 0, 0, bdn.width, bdn.height); else { g2.fillStyle = '#1e293b'; g2.fillRect(0, 0, bdn.width, bdn.height); }
    const sx = (x: number) => ((x - X0) / RX) * bdn.width; const sz = (z: number) => ((z - Z0) / RZ) * bdn.height;
    if (ranh) { g2.strokeStyle = '#fde047'; g2.lineWidth = 1; for (const v of ranh.vong) { g2.beginPath(); v.forEach(([x, z], i) => (i ? g2.lineTo(sx(x), sz(z)) : g2.moveTo(sx(x), sz(z)))); g2.closePath(); g2.stroke(); } }
    const kc = may.position.distanceTo(dk.target);
    const r = Math.max(3, ((kc * Math.tan(THREE.MathUtils.degToRad(may.fov / 2))) / RZ) * bdn.height);
    g2.strokeStyle = '#38bdf8'; g2.fillStyle = '#38bdf8'; g2.lineWidth = 2;
    g2.save(); g2.translate(sx(dk.target.x), sz(dk.target.z)); g2.rotate(-kn.phuongVi());
    g2.strokeRect(-r * may.aspect, -r, 2 * r * may.aspect, 2 * r);
    g2.beginPath(); g2.moveTo(0, -r - 6); g2.lineTo(-4, -r); g2.lineTo(4, -r); g2.closePath(); g2.fill();
    g2.restore();
  };
  bdn.addEventListener('click', (e) => { const r = bdn.getBoundingClientRect(); kn.bayToi(X0 + ((e.clientX - r.left) / r.width) * RX, Z0 + ((e.clientY - r.top) / r.height) * RZ); });
  const veThuoc = () => {
    const mpp = metMoiDiemAnh(may, dk.target, khung.clientHeight);
    const len = doDaiDep(mpp * 110);
    hoi('#thuoc-vach').style.width = `${Math.max(1, Math.round(len / mpp))}px`;
    hoi('#thuoc-chu').textContent = len >= 1000 ? `${len / 1000} km` : `${len} m`;
    hoi('#kim').style.transform = `rotate(${kn.phuongVi()}rad)`;
  };

  // ================================================================ khuôn viên công trình (đợt 7)
  ve.localClippingEnabled = true; // cắt ngang để xem nội thất
  const lanDuong = (x: number, z: number) => { const g = chiMuc.gan(x, z, 60); return g && g.kc < g.ngoai / 2 ? { sau: g.ngoai / 2 - g.kc, x: g.x, z: g.z } : null; };
  const trongXa2 = (x: number, z: number) => (ranh ? trongXa(ranh, x, z) : true);
  function datKhuonVien(): void {
    if (!kv) return;
    const poi = tuMayChu({ data: { diaDanh: diaDanh.filter((x) => x.hienThi), donVi: donVi.filter((x) => x.hienThi) } }, { goc: gocUtm, caoTai: cao, trongXa: trongXa2 });
    kv.datViTri(poi, duongHien.map((x) => x.d), trongXa2, lanDuong);
    kv.veLai();
  }
  const batDauDiChuyen = () => {
    const h = hinhChon();
    if (!chon || chon.kieu !== 'tao' || !h) { bao('Chọn một đường mới, nhà mới hoặc vùng để di chuyển (mô hình 3D thì kéo tay cầm).'); return; }
    const tu: Diem = conTro ? [conTro.x, conTro.z] : tamDaGiac(h);
    diChuyen = { id: chon.id, hinh: [...h], tu };
    goiY('Di chuyển: rê chuột tới chỗ mới rồi bấm để đặt; Esc hủy.');
  };
  // E0: CHÉP mọi đối tượng đang chọn (kể cả chọn nhiều, đường / nhà sinh từ OSM -> bản sao vẽ mới); luôn báo kết quả.
  const saoChep = () => {
    const mau: ThaoTac[] = []; const boQua: string[] = [];
    for (const c of [chon, ...chonThem]) {
      if (c?.kieu === 'tao') { const t = opCua(c.id); const ly = t ? TS.lyDoKhongChep(t) : null; if (t && ly) boQua.push(`${TS.NHAN_LOAI[t.loai]}: ${ly}`); else if (t) mau.push(t); }
      else if (c?.kieu === 'duong-sinh') { const x = duongHien.find((q) => q.id === c.id); if (x) mau.push(TS.mauDuongSinh(x.d)); }
      else if (c?.kieu === 'nha-sinh') { const x = nhaHien.find((q) => q.id === c.id); if (x) mau.push(TS.mauNhaSinh(x.n)); }
    }
    const chuBo = boQua.length ? ` (bỏ qua ${boQua.length}: ${boQua.join('; ')})` : '';
    if (!mau.length) { bao(boQua.length ? `Không chép được${chuBo}.` : 'Chọn đối tượng rồi Ctrl+C để sao chép.'); return; }
    banSao = mau;
    // E2c: điểm gốc = điểm con trỏ lúc chép nếu nó nằm TRÊN phần chọn, không thì tâm nhóm; rồi vào chế độ đặt (bóng mờ theo chuột).
    const q = troTrenKhung && suKienCuoi ? diemTro(suKienCuoi.clientX, suKienCuoi.clientY) : null;
    gocSao = DB.gocBanSao(mau, q ? [q.x, q.z] : null);
    const luu = TS.luuBanSao(khoPhien, mau);
    datDan = null; vaoDatDan();
    bao(`Đã sao chép ${mau.length} đối tượng${chuBo} - rê chuột để thấy bóng, bấm / Ctrl+V để dán.${luu ? '' : ' Bộ nhớ tạm của trình duyệt không ghi được - bản sao mất khi tải lại.'}`);
  };
  // E2c: con trỏ cho DÁN - bắt cả MÁI nhà (tia chỉ trúng địa hình thì trỏ vào mái lại ra điểm đất PHÍA SAU nhà ở góc nghiêng).
  const diemTro = (cx: number, cy: number): THREE.Vector3 | null => {
    tia.setFromCamera(ndc(cx, cy), may);
    const ds0: THREE.Object3D[] = [diaHinh]; if (vanhStudio) ds0.push(vanhStudio.diaHinh); if (nhaLuoi?.visible) ds0.push(nhaLuoi);
    return tia.intersectObjects(ds0, true)[0]?.point ?? null;
  };
  const nhomBong = new THREE.Group(); canh.add(nhomBong);
  const vlBongNet = new THREE.LineBasicMaterial({ color: '#38bdf8', depthTest: false, transparent: true, opacity: 0.85 });
  const vlBongMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', depthTest: false, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
  // BÓNG MỜ: hình chiếu ~40% của cả nhóm tại điểm đặt (cùng phép `datOp` với bản dán thật).
  const veBong = () => {
    huy(nhomBong);
    const goc = gocSao ?? DB.tamNhom(banSao);
    if (!datDan?.tai || !goc) return;
    for (const h of DB.hinhBong(banSao, goc, datDan.tai, datDan.quay)) {
      const v = h.diem.map(([x, z]) => new THREE.Vector3(x, cao(x, z) + 2, z));
      const l = h.khep ? new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(v), vlBongNet) : new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), vlBongNet);
      l.renderOrder = 11; nhomBong.add(l);
      if (!h.khep || v.length < 3) continue;
      const tg = THREE.ShapeUtils.triangulateShape(h.diem.map(([x, z]) => new THREE.Vector2(x, z)), []);
      const g = new THREE.BufferGeometry().setFromPoints(v); g.setIndex(tg.flat());
      const m = new THREE.Mesh(g, vlBongMat); m.renderOrder = 11; nhomBong.add(m);
    }
  };
  const goiYDan = () => goiY(`Dán ${banSao.length} đối tượng${datDan?.quay ? ` (xoay ${(((-datDan.quay % 4) + 4) % 4) * 90}° theo kim đồng hồ)` : ''}: rê chuột trên bản đồ rồi bấm hoặc Ctrl+V để đặt (dán liên tiếp được); R / Shift+R xoay 90°; Esc thôi.`);
  const vaoDatDan = () => {
    if (!banSao.length) { bao('Chưa có gì để dán - chọn đối tượng rồi Ctrl+C.'); return; }
    datDan ??= { quay: 0, tai: null };
    khung.classList.add('dat-dan');
    goiYDan();
  };
  const thoatDatDan = () => { datDan = null; huy(nhomBong); khung.classList.remove('dat-dan'); goiY(null); capNhatGoiY(); };
  // E0 + E2c: ĐẶT bản dán tại `tai` (điểm gốc trùng `tai`, xoay theo R); cả nhóm = MỘT bước hoàn tác; chọn sẵn các bản dán; ở lại chế độ đặt.
  const datBanDan = (tai: Diem) => {
    const r = TS.danNhieu(ds, banSao, tai, gocSao, datDan?.quay ?? 0);
    const chuBo = r.boQua.length ? ` (bỏ qua ${r.boQua.length}: ${r.boQua.join('; ')})` : '';
    if (!r.moi.length) { bao(`Không dán được${chuBo}.`); return; }
    if (!apLenh(r.ds)) return;
    chonNhieu(r.moi);
    vaoDatDan();
    bao(`Đã dán ${r.moi.length} đối tượng tại con trỏ${chuBo} - bấm tiếp để dán nữa, Esc thôi.`);
  };
  // Ctrl+V: con trỏ đang trên bản đồ -> đặt ngay ở đó; không thì vào chế độ đặt (KHÔNG dán giữa khung - E2c).
  const dan = () => {
    if (!banSao.length) { bao('Chưa có gì để dán - chọn đối tượng rồi Ctrl+C.'); return; }
    const q = troTrenKhung && suKienCuoi ? diemTro(suKienCuoi.clientX, suKienCuoi.clientY) : null;
    const tai = datDan?.tai ?? (q ? bam([q.x, q.z], suKienCuoi!) : null);
    if (tai) datBanDan(tai); else { vaoDatDan(); bao('Rê chuột lên bản đồ để thấy bóng bản dán, bấm để đặt.'); }
  };

  // ================================================================ chạy
  new ResizeObserver(() => kn.coGian()).observe(khung);
  kn.coGian();
  apDs(ds);
  datCongCu('chon');
  veCanhGoc();
  capNhatCheDo();
  void napGhim().then(async () => {
    veBangTrai();
    kv = await taoKhuonVien({ canh, may, ve, dkBat: (b) => { dk.enabled = b; }, cao, layDs: () => ds, apLenh, bao, veBangTrai: () => veBangTrai(), bayToi: kn.bayToi }).catch(() => null);
    datKhuonVien();
    veBangTrai();
  });
  // Đợt 9 Q9 (P8): bảng trái KÉO ĐỔI RỘNG (16-40 rem), nhớ trên máy này.
  {
    const trai = hoi('#trai');
    const tay = tao('div', { lop: 'keo-rong', title: 'Kéo để đổi độ rộng bảng' });
    tay.setAttribute('role', 'separator'); tay.setAttribute('aria-orientation', 'vertical');
    trai.append(tay);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const dat = (px: number) => { const w = Math.max(16 * rem, Math.min(40 * rem, px)); trai.style.width = `${w}px`; kn.coGian(); return w; };
    try { const v = Number(kho?.getItem('ban-do-3d.studio-rong-trai')); if (v > 0) dat(v); } catch { /* riêng tư */ }
    let keo: number | null = null;
    tay.addEventListener('pointerdown', (e) => { keo = e.pointerId; tay.setPointerCapture(e.pointerId); tay.classList.add('dang'); });
    tay.addEventListener('pointermove', (e) => { if (keo === e.pointerId) dat(e.clientX - trai.getBoundingClientRect().left); });
    const tha = (e: PointerEvent) => { if (keo !== e.pointerId) return; keo = null; tay.classList.remove('dang'); try { kho?.setItem('ban-do-3d.studio-rong-trai', String(trai.getBoundingClientRect().width)); } catch { /* riêng tư */ } };
    tay.addEventListener('pointerup', tha); tay.addEventListener('pointercancel', tha);
  }
  if (!quyen.coMay) bao('Chưa nối máy chủ studio - chỉ soạn nháp trên máy này.');
  // ---- Đợt 9 Q18 (W4.5): TỰ LƯU IndexedDB 30 giây + khôi phục khi localStorage mất / đầy; NGOẠI TUYẾN; NGƯỜI XEM; PHẠM VI; HIỆN DIỆN.
  const KHOA_LUC = 'ban-do-3d.studio-nhap-luc';
  const tuLuu = taoTuLuu({ layPatch: () => ({ patch: TS.xuatPatch(ds).patch, so: ds.length }), khiLuu: (luc) => { try { kho?.setItem(KHOA_LUC, String(luc)); } catch { /* đầy */ } } });
  void tuLuu.docBan().then((b) => {
    if (!b) return;
    const lucLs = (() => { try { return Number(kho?.getItem(KHOA_LUC)) || 0; } catch { return 0; } })();
    const lsCo = (() => { try { return kho?.getItem(TS.KHOA_NHAP) != null; } catch { return false; } })();
    if ((lsCo && b.luc <= lucLs + 1000) || b.so === 0) return;
    const p0 = hoi('#canh-goc');
    p0.hidden = false;
    p0.replaceChildren(`Có bản tự lưu (IndexedDB, ${new Date(b.luc).toLocaleString('vi-VN')}, ${b.so} thao tác) mới hơn nháp hiện tại. `, nut('Khôi phục bản tự lưu', () => { const p2 = diTruPatch(b.patch); if (p2) { apLenh(Object.values(p2.patch.o).flat()); bao('Đã khôi phục bản tự lưu.'); } p0.hidden = true; }), ' ', nut('Bỏ qua', () => { p0.hidden = true; }));
  });
  const hangCho = taoHangCho(async (than) => (await api('/api/studio/gui-duyet', 'POST', than)).ok, bao);
  const veMang = () => { const e = hoi('#chi-so'); e.classList.toggle('ngoai-tuyen', !navigator.onLine); if (!navigator.onLine) bao('NGOẠI TUYẾN - nháp vẫn lưu trên máy; gửi duyệt sẽ tự gửi khi có mạng.'); };
  addEventListener('offline', veMang); addEventListener('online', () => { veMang(); bao('Đã có mạng lại.'); });
  if (quyen.coMay && !quyen.sua) bao(`Chế độ XEM (${vaiTro.join(', ')}): soạn thử được trên máy này nhưng không gửi duyệt / xuất bản.`);
  // Phạm vi khu vực của mình (biên tập theo xã / khu): viền tím đứt + cảnh báo khi nháp sửa ngoài phạm vi.
  if (phamVi) { const l = net(phamVi, '#c084fc', true, 3); canh.add(l); }
  // HIỆN DIỆN + KHÓA MỀM: 15 giây / lần báo đối tượng đang chọn; người khác đang chọn gì thì viền cam + tên.
  let nguoiKhac: Array<{ email: string; dangChon: string | null; x: number | null; z: number | null }> = [];
  const nhomKhac = new THREE.Group(); canh.add(nhomKhac);
  baoHienDien = async () => {
    if (!quyen.coMay || document.visibilityState === 'hidden') return;
    const r = await api<typeof nguoiKhac>('/api/studio/hien-dien', 'POST', { dangChon: chon?.id ?? null, x: dk.target.x, z: dk.target.z });
    if (!r.ok || !r.data) return;
    nguoiKhac = r.data;
    huy(nhomKhac);
    for (const n of nguoiKhac) {
      const t = n.dangChon ? opCua(n.dangChon) : undefined;
      const h = t ? TS.hinhCua(t) ?? (CN.viTriOp(t) ? [CN.viTriOp(t)!] : null) : n.dangChon ? duongHien.find((x) => x.id === n.dangChon)?.d.diem ?? null : null;
      if (h && h.length > 1) nhomKhac.add(net(h, '#fb923c', t?.loai !== 'them-duong', 3));
    }
    hoi('#chi-so').title = nguoiKhac.length ? `Đang mở studio: ${nguoiKhac.map((n) => n.email).join(', ')}` : 'Khung hình / giây · tam giác · lượt vẽ';
  };
  window.setInterval(() => { void baoHienDien(); }, 15000);
  void baoHienDien();
  khoaMemCua = (id: string) => nguoiKhac.find((n) => n.dangChon === id)?.email ?? null;
  let truoc = performance.now(); let soKhung = 0;
  let demFps = 0; let mocFps = performance.now();
  ve.info.autoReset = true;
  let nhapXuat: ReturnType<typeof import('./nhap-xuat').taoNhapXuat> | null = null;
  let mocGom = 0;
  ve.setAnimationLoop(() => {
    const now = performance.now();
    if (now - mocGom > 400) { mocGom = now; gomGhim(); } const dt = Math.min(0.1, (now - truoc) / 1000); truoc = now;
    if (kn.cheDo() === 'mat-dat' && phimGiu.size) {
      const toi2 = (phimGiu.has('w') || phimGiu.has('arrowup') ? 1 : 0) - (phimGiu.has('s') || phimGiu.has('arrowdown') ? 1 : 0);
      const phai = (phimGiu.has('d') || phimGiu.has('arrowright') ? 1 : 0) - (phimGiu.has('a') || phimGiu.has('arrowleft') ? 1 : 0);
      if (toi2 || phai) kn.dich(phai * dt * 3, toi2 * dt * 3);
    }
    kn.buoc(dt);
    ve.render(canh, may);
    if (tamTP) datViTriGizmoTP();
    nhanLcStudio?.capNhat();
    if ((soKhung += 1) % 6 === 0) { veThuoc(); veBdn(); }
    // Đợt 9 Q9 (P8): chỉ số hiệu năng mỗi giây.
    demFps += 1;
    if (now - mocFps > 1000) { const r = ve.info.render; const mem = ve.info.memory; const heap = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory; hoi('#chi-so').textContent = `${Math.round((demFps * 1000) / (now - mocFps))} FPS · ${(r.triangles / 1000).toFixed(0)}k tam giác · ${r.calls} lượt vẽ · ${mem.geometries} hình / ${mem.textures} ảnh${heap ? ` · ${Math.round(heap.usedJSHeapSize / 1048576)} MB` : ''}`; demFps = 0; mocFps = now; }
  });
  (window as unknown as Record<string, unknown>).__studio = {
    ds: () => ds, apLenh: (x: ThaoTac[]) => apLenh(x), ve, chon: () => chon?.id ?? null, may, quyDao: dk, canh, caoTai: (x: number, z: number) => cao(x, z),
    duongChon: () => (chon?.kieu === 'duong-sinh' ? chon.id : null), kn, datCongCu, datChon, vanDe: () => vanDe, thayDoi: () => TS.soSanhGoi(gocHt.ds, ds), trungDinh, raManHinh, kv: () => kv, duongHien: () => duongHien,
    chonNhieu, dangChon: idDangChon, rb: ribbon,
    tp: () => ({ cheDo: tpBat() ? cheDoTP : null, dinh: dinhTP(), canh: tpCanh }), datTP,
    dan: () => ({ dat: datDan ? { quay: datDan.quay, tai: datDan.tai } : null, goc: gocSao, bong: nhomBong.children.length, layDiem: layDiem?.viec ?? null }),
    gan: () => ({ cho: ganCho, ghim: Object.fromEntries([...ghimViTri].map(([k, v]) => [k, [v.x, v.z]])), vien: nhomChon.children.length }),
  };
};

void khoiDong();
// Kế hoạch B1: thủy vân trên studio (khi quản trị chọn trang "Studio") - cùng cấu hình với trò chơi.
setTimeout(() => { void import('../bao-ve/bao-ve').then((m) => m.ganBaoMat({ trang: 'studio', phienBan: __PHIEN_BAN__, nguon: m.nguonStudio() })).catch(() => undefined); }, 1500);
