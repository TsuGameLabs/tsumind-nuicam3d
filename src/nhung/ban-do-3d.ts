/**
 * CHẾ ĐỘ 3D của trang nhúng (kế hoạch M 20/10, tách khỏi `main.ts` ở kế hoạch N2 21/10/2026 - hành vi giữ nguyên): địa hình + ảnh vệ
 * tinh + ranh ấp three.js, điều khiển GIỐNG STUDIO (cùng `src/ban-do/khung-nhin.ts`): kéo trái dời, kéo phải / Ctrl + kéo xoay, cuộn
 * phóng theo con trỏ, hai ngón dời + phóng; cử chỉ hợp tác để trang chủ vẫn cuộn được. Nạp trễ khi người dùng bấm 3D.
 *
 * Kế hoạch N3: + LỚP THẾ GIỚI TĨNH (`src/ban-do/the-gioi-tinh.ts` - nhà, công trình, cây do biên tập viên đặt / sửa ở studio), nạp SAU
 * khi địa hình đã hiện (không chặn `sanSang`), theo cờ lớp `nha`; gói thế giới đổi thì dựng lại. Máy yếu: tự hạ tỉ lệ điểm ảnh (bộ
 * "Tự động" của trò chơi), xuống mức Thấp thì ẩn lớp rải + vùng (hàng nghìn bản thể).
 *
 * Kế hoạch P1.1 (21/10/2026, người dùng chốt): bấm vùng ấp / nhãn ấp ở 3D KHÔNG gửi `chonAp` (trang chủ không mở "HỒ SƠ ẤP"); rê chuột
 * vẫn tô viền + ô tên ấp. Bấm nhãn ấp = bay tới ấp. Lệnh `chonAp` từ trang chủ vẫn tô viền vàng (v1). Bấm trong 3D dành cho công trình /
 * trụ sở / địa danh (P3).
 *
 * Kế hoạch R1 (21/10/2026): khung nhìn bị giới hạn trong hộp địa hình (`gioiHan` của `khung-nhin.ts`) + sương mù theo tầm nhìn (đặc hoàn
 * toàn ở `XA_SUONG x khoảng cách`, đúng chỗ vết nhìn được phép cắt) + vòm trời gradient + "đồng bằng xa" màu sương quanh hộp: mép địa hình
 * không bao giờ lộ khoảng trống.
 *
 * Kế hoạch R3 (22/10/2026): VÀNH ĐAI 5 KM (`src/ban-do/vanh-dai.ts`, nạp trễ sau hình đầu) - địa hình + ảnh quanh xã, tên + ranh 7 xã
 * giáp ranh (lớp `lan-can`); giới hạn khung nhìn mở theo hộp vành, độ cao ghép lõi + vành cho mọi phép chiếu tia.
 */
import * as THREE from 'three';
import { taoKhungNhin } from '../ban-do/khung-nhin';
import { taoLopAp } from '../ban-do/lop-ap';
import { dungCanhNen, napNen, taoBoChiDat, taoNhanAp, thayDiaHinh } from '../ban-do/nen';
import { khoangCachSangZoom, zoomSangKhoangCach } from '../loi/nhung';
import type { Hop } from '../loi/gioi-han-nhin';
import { kcChuaTron, tronBao } from '../loi/tron-xa';
import { taoNhanDiaDanh, type DiemNhanDd } from '../ban-do/nhan-dia-danh';
import { taoSuongXa } from '../ban-do/suong-xa';
import { doanMuc, taoBoTuDong, THAM_SO } from '../loi/chat-luong';
import type { TheGioiTinh } from '../ban-do/the-gioi-tinh';
import type { VanhDai } from '../ban-do/vanh-dai';
import { apTai, diemNhan, hopBao, type BanRanhAp, type MaAp } from '../loi/ranh-ap';
import { sangCanh, sangLonLat } from '../loi/toa-do';
import type { BanDoCheDo, ThamSoCheDo } from './che-do';

export const taoBanDo3d = async (o: ThamSoCheDo): Promise<BanDoCheDo> => {
  const nenDl = await napNen();
  const { d, cao, anh, nen } = nenDl;
  const { khung } = o;
  let ban: BanRanhAp = o.ban;
  let bao = hopBao(ban.ap.flatMap((a) => a.hinh));
  let tam = { x: (bao[0] + bao[2]) / 2, z: (bao[1] + bao[3]) / 2 };
  const hopDat: Hop = { x0: d.x0, z0: d.z0, x1: d.x0 + d.rong, z1: d.z0 + d.dai };
  const hopLoi = { ...hopDat };
  // Độ cao ghép (R3): trong lõi -> lõi (kèm sửa của studio), ngoài -> vành khi đã nạp.
  let caoVanh: ((x: number, z: number) => number) | null = null;
  const caoTong = (x: number, z: number) => (caoVanh && (x < hopLoi.x0 || x > hopLoi.x1 || z < hopLoi.z0 || z > hopLoi.z1) ? caoVanh(x, z) : cao(x, z));
  const kn = taoKhungNhin(khung, caoTong, tam, { cuChi: o.cuChi, nhac: o.nhac, doiKichHoat: o.doiKichHoat, gioiHan: hopDat });
  if (import.meta.env.DEV) Object.assign(window, { __kn3: kn, __tinh3: () => tinh, __lopAp3: () => lop, __chiDat3: (x: number, y: number) => chiDat(x, y), __caoTong3: caoTong, __ranhXaCanh: () => nenDl.goc.ranh?.vong[0] ?? [] }); // bài thử / gỡ lỗi trên máy dev
  const nav = navigator as Navigator & { deviceMemory?: number };
  const tuDong = taoBoTuDong(doanMuc({ soLoi: nav.hardwareConcurrency, boNhoGb: nav.deviceMemory, camUng: matchMedia('(pointer: coarse)').matches }));
  const apMuc = () => {
    kn.ve.setPixelRatio(Math.min(1.5, devicePixelRatio, THAM_SO[tuDong.muc()].tiLeDiemAnh));
    const thap = tuDong.muc() === 'thap';
    tinh?.nhom.traverse((x) => { if (x.name === 'rai' || x.name === 'vung-studio') x.visible = !thap; });
    o.khungChinh.dataset.doHoa = tuDong.muc();
  };

  const lop = taoLopAp(d, anh, nen, cao);
  const { canh, diaHinh: diaHinh0 } = dungCanhNen(d, lop.anh);
  if (import.meta.env.DEV) Object.assign(window, { __canh3: canh });
  let diaHinh = diaHinh0;
  canh.add(lop.nhom);
  const dongBang: THREE.Mesh[] = [];
  let datDongBang = () => {};
  // ---- Sương + trời (R1): sương đặc dần theo độ sâu nhìn, màu = chân trời của vòm trời; quanh hộp địa hình là dải "đồng bằng xa"
  // cùng màu sương (khoét đúng hộp - không chồng lưới đất, không nhấp nháy độ sâu).
  // T1 (22/10/2026, người dùng): BỎ sương mù - địa hình lõi + vành luôn nét; chân trời là màu nhạt của vòm trời.
  const MAU_SUONG = new THREE.Color('#c9dbe8');
  canh.fog = null;
  // Vòm trời bám camera (không phải nền theo màn hình): màu theo ĐỘ CAO của hướng nhìn - dưới / ngang chân trời là màu sương, lên cao
  // xanh dần -> chân trời luôn liền với sương dù nghiêng thế nào. Vẽ trước tiên, không ghi độ sâu.
  canh.background = MAU_SUONG;
  const vom = (() => {
    const g = new THREE.SphereGeometry(30000, 32, 16);
    const vt = g.getAttribute('position'); const mau = new Float32Array(vt.count * 3);
    const xanh = new THREE.Color('#5f9bd1'); const c = new THREE.Color();
    for (let i = 0; i < vt.count; i += 1) {
      const k = THREE.MathUtils.smoothstep(vt.getY(i) / 30000, 0.0, 0.45);
      c.copy(MAU_SUONG).lerp(xanh, k); mau[i * 3] = c.r; mau[i * 3 + 1] = c.g; mau[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(mau, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false }));
    m.renderOrder = -1; m.frustumCulled = false; m.name = 'vom-troi';
    canh.add(m);
    return m;
  })();
  {
    const L = 120000; const y = d.caoMin - 2;
    // Đồng bằng xa ngoài vành: màu đất xa (xanh xám nhạt của đồng lúa nhìn từ xa), chỉ lộ ở dải trên cùng khung (giới hạn R1 / T1).
    const vl = new THREE.MeshBasicMaterial({ color: new THREE.Color('#8fa286'), fog: false });
    const dai = (x0: number, z0: number, x1: number, z1: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), vl);
      m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.name = 'dong-bang-xa';
      canh.add(m); dongBang.push(m);
    };
    datDongBang = () => {
      for (const m of dongBang) { canh.remove(m); m.geometry.dispose(); }
      dongBang.length = 0;
      dai(-L, -L, L, hopDat.z0); dai(-L, hopDat.z1, L, L); dai(-L, hopDat.z0, hopDat.x0, hopDat.z1); dai(hopDat.x1, hopDat.z0, L, hopDat.z1);
    };
    datDongBang();
  }
  // ---- Sương NGOÀI XÃ (kế hoạch U): dày dần theo khoảng cách tới ranh xã, trong xã nét 100% - phủ hộp vành đai (lõi + 4,41 km).
  const vongXa = nenDl.goc.ranh?.vong[0] ?? null;
  const suongXa = vongXa ? taoSuongXa(vongXa, { x0: d.x0 - 4410, z0: d.z0 - 4410, x1: d.x0 + d.rong + 4410, z1: d.z0 + d.dai + 4410 }, MAU_SUONG) : null;
  const apSuong = (o: THREE.Object3D | null | undefined) => { if (o) suongXa?.ap(o); };
  apSuong(diaHinh); apSuong(lop.nhom);
  lop.datBan(ban);
  lop.datHien({ vienAp: o.lop['vien-ap'], nenAp: o.lop['nen-ap'], ranhXa: o.lop['ranh-xa'], duong: o.lop.duong, nha: o.lop.nha });
  kn.datCheDo('3d'); lop.datCheDo('3d');

  const lopNhan = document.createElement('div');
  lopNhan.className = 'lop-nhan';
  khung.append(lopNhan);
  let chon: MaAp | null = null;
  // Kế hoạch U: "AN HÒA" (viết hoa, không chữ "Ấp").
  const nhan = taoNhanAp(lopNhan, kn.may, kn.ve.domElement, cao, (ma) => xemAp(ma), (t) => t.toLocaleUpperCase('vi'));
  nhan.datBan(ban);
  nhan.datHien(o.lop['nhan-ap']);

  // Toàn xã: nghiêng nhẹ (thấy núi) - khoảng cách tự lùi cho vết nhìn lọt vùng địa hình (R1).
  const xemToanXa = () => kn.bayToi(tam.x, tam.z, Math.hypot(bao[2] - bao[0], bao[3] - bao[1]) * 0.85, 0.55);
  function xemAp(ma: MaAp) {
    const a = ban.ap.find((x) => x.ma === ma); if (!a) return;
    const [x0, z0, x1, z1] = hopBao(a.hinh); const [x, z] = diemNhan(a.hinh);
    kn.bayToi(x, z, Math.max(1500, Math.hypot(x1 - x0, z1 - z0) * 1.3));
  }

  // ---- Rê / bấm.
  const chiDat = taoBoChiDat(kn.may, kn.ve.domElement, caoTong);
  let henRe = 0;
  kn.ve.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    cancelAnimationFrame(henRe);
    henRe = requestAnimationFrame(() => {
      const p = chiDat(e.clientX, e.clientY);
      const ma = p ? apTai(ban, p.x, p.z) : null;
      lop.datRe(ma);
      kn.ve.domElement.style.cursor = ma ? 'pointer' : '';
      o.reAp(ma, e.clientX, e.clientY, true);
    });
  });
  kn.ve.domElement.addEventListener('pointerleave', () => { lop.datRe(null); o.reAp(null, 0, 0); });
  // Bấm vùng ấp: KHÔNG chọn ấp (P1.1) - không có trình nghe pointerup ở đây; P3 thêm bấm công trình / địa danh.

  // ---- Lớp thế giới tĩnh (N3).
  let tinh: TheGioiTinh | null = null;
  let hienNha = o.lop.nha;
  let luotTinh = 0;
  let daNhaTinh = false;
  const dungTinh = async () => {
    const luot = ++luotTinh;
    try {
      const { dungTheGioiTinh } = await import('../ban-do/the-gioi-tinh');
      // P2: cùng mô-đun dựng thế giới với trò chơi; ảnh vệ tinh GỐC (cây / nhà mẫu đặt theo màu ảnh), mức đồ họa của bộ Tự động.
      const moi = await dungTheGioiTinh({ ve: kn.ve, d, gocUtm: nenDl.gocUtm, ranh: nenDl.goc.ranh, nhaGoc: nenDl.goc.nha, duongGoc: nenDl.goc.duong, patch: nenDl.theGioi.patch, anh, muc: tuDong.muc() });
      if (luot !== luotTinh) { moi.huy(); return; }
      tinh?.huy();
      tinh = moi;
      tinh.nhom.visible = hienNha;
      canh.add(tinh.nhom);
      // Lòng hồ được khoét (như trò chơi) -> lưới đất dựng lại theo độ cao mới.
      if (moi.doiDat) { diaHinh = thayDiaHinh(canh, diaHinh, d, lop.anh); apSuong(diaHinh); }
      apSuong(moi.nhom);
      // Nhãn sprite của trò chơi (cỡ theo mét) nhường cho nhãn DOM cỡ cố định của bản đồ (P3).
      const sp = moi.nhom.getObjectByName('dia-danh'); if (sp) sp.visible = false;
      apMuc();
      ghiDemTinh();
    } catch { /* lớp tĩnh hỏng: bản đồ địa hình vẫn chạy */ }
  };
  const ghiDemTinh = () => {
    if (!tinh) return;
    const k = tinh.dem;
    o.khungChinh.dataset.tinh = `nha=${k.nha},cong-trinh=${k.congTrinh},cong-trinh-ts=${k.congTrinhTs},mo-hinh=${k.moHinh},rai=${k.rai},vung=${k.vung},cay=${k.cay},nha-mau=${k.nhaMau},den=${k.den},ho=${k.ho},duong=${k.duong}`;
  };
  apMuc();
  void dungTinh();

  // ---- Vành đai + xã lân cận (R3): nạp sau hình đầu tiên.
  let vanh: VanhDai | null = null;
  let ranhLc: THREE.LineSegments | null = null;
  let hienLanCan = o.lop['lan-can'] !== false;
  // R4: sửa địa hình của gói studio (cả ngoài xã) áp lên lưới vành như lõi.
  const suaDatGoi = async () => {
    const pt = nenDl.theGioi.patch;
    if (!pt) return [];
    const m = await import('../loi/the-gioi-patch');
    const g = m.diTruPatch(pt);
    return g ? m.apPatch(g.patch, [], []).suaDat : [];
  };
  const napVanh = async () => {
    try {
      const m = await import('../ban-do/vanh-dai');
      const v = await m.napVanhDai(d, tuDong.muc() === 'thap', await suaDatGoi().catch(() => []));
      if (!v) return;
      vanh = v; caoVanh = v.cao;
      canh.add(v.diaHinh); apSuong(v.diaHinh);
      v.diaHinh.visible = hienLanCan;
      Object.assign(hopDat, v.hop); datDongBang();
      if (v.lanCan) {
        // Kế hoạch U: KHÔNG nhãn tên xã lân cận (nền / ảnh đã có tên) - chỉ ranh nét đứt; công tắc "Xã lân cận" ẩn / hiện ranh + địa hình vành.
        ranhLc = m.dungRanhLanCan(v.lanCan, v.hop, caoTong, nenDl.goc.ranh?.vong[0] ?? null);
        ranhLc.visible = hienLanCan;
        canh.add(ranhLc); apSuong(ranhLc);
      }
      o.khungChinh.dataset.vanh = `${v.lanCan?.xa.length ?? 0}`;
    } catch { /* vành hỏng: bản đồ lõi vẫn chạy */ }
  };
  requestAnimationFrame(() => requestAnimationFrame(() => void napVanh()));

  // ---- Vòng vẽ: chỉ khi chế độ đang hiện và khung trong tầm nhìn.
  let hien = true;
  let demKhung = 0; let mocGiay = performance.now();
  let chupCho: ((s: string) => void) | null = null;
  let truoc = performance.now();
  // VẼ THEO YÊU CẦU (P2): camera đổi -> vẽ ngay; đứng yên -> chỉ nhịp hoạt ảnh (nước, cáp treo ~20 khung/giây; không lớp tĩnh 4
  // khung/giây để kịp ảnh / lớp nạp trễ) -> máy đứng yên gần như không tốn GPU. Bộ Tự động chỉ đo khung hình khi đang vẽ liên tục.
  const mTruoc = new THREE.Matrix4(); let tVe = 0; let soRaf = 0;
  let demTinh = 0;
  const vong = (t: number) => {
    requestAnimationFrame(vong);
    const dt = Math.max(0, Math.min(0.1, (t - truoc) / 1000)); truoc = t;
    if (!hien || (!o.dangThay() && !chupCho)) { demKhung = 0; soRaf = 0; mocGiay = t; return; }
    kn.buoc(dt);
    soRaf += 1;
    kn.may.updateMatrixWorld();
    const doi = !mTruoc.equals(kn.may.matrixWorld);
    if (!doi && !chupCho && t - tVe < (tinh ? 50 : 250)) {
      if (t - mocGiay >= 1000) { demKhung = 0; soRaf = 0; mocGiay = t; }
      return;
    }
    mTruoc.copy(kn.may.matrixWorld); tVe = t;
    const kc = kn.may.position.distanceTo(kn.dk.target);
    vom.position.copy(kn.may.position);
    tinh?.capNhat(kn.may.position, kn.dk.target, kc, t / 1000);
    kn.ve.render(canh, kn.may);
    nhan.capNhat();
    nhanDd.capNhat(kn.ve.domElement.clientWidth, kn.ve.domElement.clientHeight);
    demKhung += 1;
    if (t - mocGiay >= 1000) {
      if (soRaf > 2 && demKhung >= soRaf - 1 && tuDong.ghi((demKhung * 1000) / (t - mocGiay))) apMuc();
      demKhung = 0; soRaf = 0; mocGiay = t;
      if ((demTinh += 1) % 3 === 0) ghiDemTinh();
    }
    // Đọc ngay sau khi vẽ, cùng tác vụ (không cần preserveDrawingBuffer).
    if (chupCho) { const xong = chupCho; chupCho = null; xong(kn.ve.domElement.toDataURL('image/png')); }
  };
  requestAnimationFrame(vong);
  new ResizeObserver(() => kn.coGian()).observe(khung);
  kn.coGian();
  o.khungChinh.dataset.theGioi = nenDl.theGioi.bam ?? '';

  // ---- Nhãn + cột sáng địa danh, dấu "?" NPC (P3) - DOM cỡ cố định, chiếu theo camera; NPC có thêm hình người đứng yên.
  const lopDd = document.createElement('div'); lopDd.className = 'lop-dd'; khung.append(lopDd);
  const vDd = new THREE.Vector3();
  const nhanDd = taoNhanDiaDanh(lopDd, (x, z, ra) => {
    vDd.set(x, caoTong(x, z), z).project(kn.may);
    const c = kn.ve.domElement;
    ra.x = ((vDd.x + 1) / 2) * c.clientWidth; ra.y = ((1 - vDd.y) / 2) * c.clientHeight; ra.hien = vDd.z < 1;
  }, (ma) => o.bamDiaDanh(ma));
  let nhomNpc: THREE.Group | null = null;
  const datNpc = async (ds: readonly DiemNhanDd[]) => {
    const npc = ds.filter((x) => x.npc);
    if (nhomNpc) { canh.remove(nhomNpc); nhomNpc = null; }
    if (!npc.length) return;
    const [{ dungNhanVat }, { chuanHoa }] = await Promise.all([import('../the-gioi/nhan-vat'), import('../loi/nhan-vat')]);
    const g = new THREE.Group(); g.name = 'npc-ban-do';
    for (const n of npc) { const h = dungNhanVat(chuanHoa({ gioiTinh: 'nam', trangPhuc: 'du-khach' })).nhom; h.position.set(n.x, caoTong(n.x, n.z), n.z); g.add(h); }
    nhomNpc = g; canh.add(g);
  };
  const tamHuong = new THREE.Vector3(); // la bàn đọc mỗi khung - không cấp phát
  const diemTam = new THREE.Vector3();
  const tronXa = tronBao(nenDl.goc.ranh?.vong[0] ?? []);
  const caoPx = () => Math.max(1, kn.ve.domElement.clientHeight || khung.clientHeight);
  return {
    datBan: (b) => {
      ban = b; bao = hopBao(ban.ap.flatMap((a) => a.hinh)); tam = { x: (bao[0] + bao[2]) / 2, z: (bao[1] + bao[3]) / 2 };
      lop.datBan(ban); nhan.datBan(ban); nhan.datChon(chon);
    },
    datChon: (ma) => { chon = ma; lop.datChon(ma); nhan.datChon(ma); },
    datMau: (m) => lop.datMau(m),
    datPhu: (f) => nhan.datPhu(f),
    datHien: (h) => {
      lop.datHien({ ...(h['vien-ap'] !== undefined && { vienAp: h['vien-ap'] }), ...(h['nen-ap'] !== undefined && { nenAp: h['nen-ap'] }), ...(h['ranh-ap'] !== undefined && h['vien-ap'] === undefined && h['nen-ap'] === undefined && { ranhAp: h['ranh-ap'] }), ...(h['ranh-xa'] !== undefined && { ranhXa: h['ranh-xa'] }), ...(h.duong !== undefined && { duong: h.duong }), ...(h.nha !== undefined && { nha: h.nha }) });
      if (h['nhan-ap'] !== undefined) nhan.datHien(h['nhan-ap']);
      if (h.nha !== undefined) { hienNha = h.nha; if (tinh) tinh.nhom.visible = hienNha; }
      if (h['lan-can'] !== undefined) { hienLanCan = h['lan-can']; if (ranhLc) ranhLc.visible = hienLanCan; if (vanh) vanh.diaHinh.visible = hienLanCan; }
    },
    xemAp,
    xemToanXa,
    phong: (vao) => kn.phong(vao ? 0.7 : 1.4),
    dich: (phai, toi) => kn.dich(phai, toi),
    veBac: () => kn.veBac(),
    // Dương = theo chiều kim đồng hồ trên màn hình (như bearing của 2D).
    xoay: (doXoay) => kn.xoay((-doXoay * Math.PI) / 180),
    phim: (e, xuong) => kn.nhanPhim(e, xuong),
    // P4 (máy yếu: mức Thấp hoặc deviceMemory <= 4): trong lúc chơi gỡ lớp thế giới tĩnh (hai bộ GPU cùng lúc thì điện thoại yếu không chịu
    // nổi); về bản đồ thì dựng lại (dữ liệu / mô hình đã trong bộ đệm HTTP).
    tamNha: (b) => {
      const yeu = tuDong.muc() === 'thap' || (nav.deviceMemory ?? 8) <= 4;
      if (b && yeu && tinh) { luotTinh += 1; tinh.huy(); tinh = null; daNhaTinh = true; o.khungChinh.dataset.tinh = ''; }
      else if (!b && daNhaTinh) { daNhaTinh = false; void dungTinh(); }
    },
    datDiaDanh: (ds) => { nhanDd.datDs(ds); void datNpc(ds).catch(() => undefined); mTruoc.identity(); },
    diemTai: (cx, cy) => { const q = chiDat(cx, cy); return q ? { x: q.x, z: q.z } : null; },
    bayToiDiem: (x, z) => { kn.bayToi(x, z, Math.min(kn.may.position.distanceTo(kn.dk.target), 900)); nhanDd.nhay(x, z); },
    xoayTronXa: (doXoay) => {
      const rad = (-doXoay * Math.PI) / 180;
      const t = tronXa;
      if (!t) { kn.xoay(rad); return; }
      // Đường tròn đã trong khung? (16 điểm trên mặt đất, chiếu lên màn - lề 6%)
      kn.may.updateMatrixWorld();
      let trong = true;
      for (let i = 0; i < 16 && trong; i += 1) {
        const g = (i / 16) * Math.PI * 2; const x = t.x + Math.cos(g) * t.r; const z = t.z + Math.sin(g) * t.r;
        diemTam.set(x, caoTong(x, z), z).project(kn.may);
        trong = diemTam.z < 1 && Math.abs(diemTam.x) <= 0.94 && Math.abs(diemTam.y) <= 0.94;
      }
      if (trong) { kn.xoay(rad); return; }
      const ts = { fovDoc: THREE.MathUtils.degToRad(kn.may.fov), tiLe: kn.may.aspect };
      const kc = kcChuaTron(t.r, ts, 0.02);
      kn.moRongXa(kc);
      kn.bayToi(t.x, t.z, kc, 0.02, rad);
    },
    layHuong: () => {
      const o = tamHuong.subVectors(kn.may.position, kn.dk.target);
      return { xoay: (-Math.atan2(o.x, o.z) * 180) / Math.PI, nghieng: (Math.acos(Math.min(1, o.y / Math.max(1e-6, o.length()))) * 180) / Math.PI };
    },
    nghieng: (doNghieng) => kn.nghieng((doNghieng * Math.PI) / 180),
    layTamNhin: () => {
      const t = kn.dk.target;
      const [kinhDo, viDo] = sangLonLat(t.x, t.z, nenDl.gocUtm);
      return { kinhDo, viDo, zoom: khoangCachSangZoom(kn.may.position.distanceTo(t), viDo, caoPx()) };
    },
    datTamNhin: (v) => {
      const [x, z] = sangCanh(v.kinhDo, v.viDo, nenDl.gocUtm);
      kn.bayToi(x, z, Math.min(16000, zoomSangKhoangCach(v.zoom, v.viDo, caoPx()))); // giới hạn R1 kẹp đích
    },
    chupAnh: () => new Promise((xong) => { chupCho = xong; }),
    coGian: () => kn.coGian(),
    hien: (b) => { hien = b; khung.hidden = !b; if (b) kn.coGian(); else { lop.datRe(null); kn.datKichHoat(false); } },
    kichHoat: () => kn.kichHoat(),
    datKichHoat: (b) => kn.datKichHoat(b),
    // Gói thế giới World Editor xuất bản mới -> vẽ lại TẠI CHỖ (giữ khung nhìn, ấp đang chọn, màu số liệu).
    kiemCapNhat: async () => {
      const g = await nenDl.kiemTheGioi();
      if (!g) return;
      if (g.doiDat) { diaHinh = thayDiaHinh(canh, diaHinh, d, lop.anh); apSuong(diaHinh); if (vanh) { await vanh.apSua(await suaDatGoi().catch(() => [])); apSuong(vanh.diaHinh); vanh.diaHinh.visible = hienLanCan; } }
      lop.datNen(g.nen); lop.datBan(ban); nhan.datBan(ban); nhan.datChon(chon);
      o.khungChinh.dataset.theGioi = nenDl.theGioi.bam ?? '';
      await dungTinh();
    },
  };
};
