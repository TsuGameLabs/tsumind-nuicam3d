/** MÓC CHO PHÉP THỬ TRÌNH DUYỆT (window.__*): số đo nhân vật, xe, camera, vật lý, dịch chuyển. Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { caoTai } from '../loi/dia-hinh';
import { kcToiRanh, trongXa, vungRanh } from '../loi/ranh-gioi';
import { type PhuongTien } from '../loi/phuong-tien';
import { diemMatBang, truocCong, KICH_CONG_TRINH } from '../loi/cong-trinh';
import { gocNha } from '../loi/khu-dan-cu';
import { huongNhin } from '../loi/camera';
import { buocGoKet } from '../loi/go-ket';
import { phaTrang } from '../loi/bau-troi';
import { SAU_BAC, dungBacCong } from '../loi/bac-cong';
import { type MaDongTac } from '../loi/dong-tac';
import { t } from '../loi/ngon-ngu';
import { CHO_HOI, choXe, viTriCho } from '../loi/di-cung';
import type { NguCanh } from './ngu-canh';

export const khoiMocThu = (nc: NguCanh) => {
  const { ranh, d, matDuong, dlDuong, ve, canh, sTroi, caoMat, nhaMau, kichNha, nhaOsm, viTriCongTrinh, venDuong, soCongTrinhDoi, thungRac, hinhCongTrinh, congTrinh, xeCo, denChieu, vl, nhieuNguoi, nutXinDi, may, dk, viTriBay, denNoi, hopNv, chonXe, menuXe, chonDongTac, menuDongTac, banDoLon, nhinMat, vCamThu, nhatKyTuThe, nhatKy } = nc;
  // Đo hiệu năng theo lớp (tools/thu/do-lop.mjs): ẩn từng nhóm con của cảnh rồi xem tam giác giảm bao nhiêu.
  (window as any).__canh = canh;
  // Kế hoạch O1: bài đo `do-hieu-nang.mjs` ước bộ nhớ GPU (khung vẽ, MSAA, bóng) từ renderer.
  (window as any).__ve = ve;
  // Camera ra TRƯỚC MẶT nhân vật, gần (ảnh duyệt khuôn mặt / biểu cảm - đợt 4 Phase B2).
  (window as any).__chieuDau = () => { const d = nc.nvThat?.soDo().dau; if (!d) return null; const v = d.clone().project(may); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; };
  (window as any).__nhinMat = nhinMat;
  (window as any).__nvHoSo = () => nc.cauHinhNv;
  (window as any).__ve = ve;
  (window as any).__gio = () => ({ heCao: nc.heCaoCuoi });
  // U1 (f): `mayVom` = độ phủ mây ĐÃ nhân `heSoMay(muc)` (đồ họa Thấp = 0), khác `may` của thời tiết chưa nhân mức.
  // TT1: `lopMayVom` = lớp mây fbm thật sự vẽ trên vòm (sương mù / mưa = 0), `duc` = độ phẳng về màu sương, `mayThap` = số cụm mây thấp đang thấy.
  (window as any).__troi = () => ({ vom: Boolean(nc.vomTroi), ...sTroi, mayVom: nc.thamVom.may, lopMayVom: nc.thamVom.lopMay, ducVom: nc.thamVom.duc, mayThap: nc.mayThap.so(), lucTanh: nc.lucTanh, pha: phaTrang(Date.now()) });
  (window as any).__thoiTiet = (uot?: number, nang?: number) => { if (uot !== undefined) nc.doUot = uot; if (nang !== undefined) nc.phoiNang = nang; let tia = 0; canh.traverse((o) => { if ((o as THREE.LineSegments).isLineSegments && (o as THREE.LineSegments).geometry.attributes.color) { const a = (o as THREE.LineSegments).geometry.attributes.position.array; for (let i = 1; i < a.length; i += 30) if (a[i] > -1e4) tia += 1; } }); let vung = false; canh.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh && ((o as THREE.InstancedMesh).material as THREE.Material).transparent && (o as THREE.InstancedMesh).geometry.type === 'CircleGeometry') vung = o.visible; }); return { uot: nc.doUot, nang: nc.phoiNang, tia, vung, cuChi: nc.cuChiMetDang }; };
  (window as any).__ranh = { vung: (x: number, z: number) => vungRanh(ranh, x, z), kc: (x: number, z: number) => kcToiRanh(ranh, x, z), vong: ranh.vong[0] };
  (window as any).__caoMat = caoMat;
  // Đợt 5 P5 - QUÉT LẤN ĐƯỜNG: mọi nhà mẫu, khối nhà OSM, công trình (trừ cổng chào) - điểm mặt bằng nào nằm trên lòng đường / hè.
  (window as any).__quetLanDuong = () => {
    const tren = (x: number, z: number) => matDuong.tren(x, z, -0.05);
    const nhaM = nhaMau.filter((n) => { const k = kichNha[n.mau]; if (!k) return false; const [cx, cz] = gocNha(n, k)[0]; return diemMatBang(cx, cz, n.huong, k.rong, k.sau).some(([x, z]) => tren(x, z)); });
    const osm = nhaOsm.filter((n) => n.vong.some(([x, z]) => matDuong.trongLong(x, z)));
    const ct = viTriCongTrinh.filter((c) => c.mau !== 'cong-chao' && diemMatBang(c.x, c.z, c.huong, KICH_CONG_TRINH[c.mau].rong, KICH_CONG_TRINH[c.mau].sau).some(([x, z]) => tren(x, z)));
    const den = venDuong.soDo().den.filter((d) => { const a = matDuong.gan(d.x, d.z, 30); const b = matDuong.gan(d.tx, d.tz, 30); return !a || !b || b.kc >= a.kc; });
    return { nhaMau: nhaM.length, tongNhaMau: nhaMau.length, osm: osm.length, congTrinh: ct.map((c) => c.mau), soCongTrinhDoi, denQuayVaoHe: den.length, tongDen: venDuong.soDo().den.length, denThat: venDuong.soDo().that };
  };
  (window as any).__dieuToc = () => ({ giu: nc.giuToc, gioiHan: nc.gioiHanDang, bat: nc.batGioiHan, toc: nc.trangThaiXe.toc });
  (window as any).__chuyen = () => ({ dang: Boolean(nc.chuyen || nc.xoayMo), sapMo: nc.nvSapMo, mo: hopNv.open });
  // Phép thử đợt 9 Q2 (tools/thu/dot9-q2.mjs): pha lên xe, chuyển tiếp động tác, đầu ẩn khi đổi góc nhìn.
  // Phép thử đợt 9 Q5 (tools/thu/dot9-q5.mjs): phòng chơi, đi cùng, vị trí người tự động gần (so giữa hai máy).
  (window as any).__q5 = () => ({
    noi: nhieuNguoi.dangKetNoi(), id: nhieuNguoi.id(), khac: [...nhieuNguoi.khac.values()].map((k) => ({ id: k.id, pt: k.pt, x: k.x, z: k.z })),
    diCung: nc.diCung?.id ?? null, nv: [nc.nv.position.x, nc.nv.position.z], dongHo: nhieuNguoi.dongHo(), lech: nhieuNguoi.dongHo() - Date.now() / 1000, npc: nc.nguoi?.soDo().gan ?? [],
    xinDen: nc.diChung.tt().den?.id ?? null, nutXin: !nutXinDi.hidden,
  });
  // Phép thử CT1 (tools/thu/dot-ct1.mjs): nút nổi ở ga, hộp vé (nhãn + thời điểm giá), chuyến đi trong cabin.
  (window as any).__ct1 = () => nc.capTreoVe.soDo();
  // Phép thử MP2 (tools/thu/dot-mp2.mjs): trạng thái đi chung xe của máy này + nhãn nút / hộp đếm ngược.
  (window as any).__mp2 = () => {
    const tt = nc.diChung.tt();
    return {
      id: nhieuNguoi.id(), vai: tt.vai, chu: tt.chu, loai: tt.loai, cho: tt.cho, khach: tt.khach,
      gui: tt.gui ? { ma: tt.gui.ma, id: tt.gui.id } : null, den: tt.den ? { ma: tt.den.ma, id: tt.den.id } : null,
      dem: (document.getElementById('loi-xin-di-dem') as HTMLElement | null)?.textContent ?? '',
      hopBao: !(document.getElementById('loi-xin-di') as HTMLElement | null)?.hidden,
      nutXin: nutXinDi.hidden ? null : nutXinDi.textContent, nutMo: !(document.getElementById('mo-di-chung') as HTMLElement | null)?.hidden,
      pt: nc.phuongTien, diCung: nc.diCung ? { id: nc.diCung.id, cho: nc.diCung.cho, loai: nc.diCung.loai } : null,
      dungTheoKhach: nc.dungTheoKhach, nv: [nc.nv.position.x, nc.nv.position.z], h: nc.nv.rotation.y, toc: nc.trangThaiXe.toc,
      quyenVatLy: nc.diChung.quyenVatLy(), hoi: CHO_HOI,
    };
  };
  // Chỗ ngồi MONG ĐỢI của mình trong hệ thế giới, tính bằng chính hàm thuần `viTriCho` từ chỗ / hướng xe của tài xế.
  (window as any).__mp2Ghe = (x: number, z: number, h: number) => {
    if (!nc.diCung) return null;
    const g = viTriCho({ x, z, h }, nc.diCung.loai, nc.diCung.cho);
    return { x: g.x, z: g.z, nhan: choXe(nc.diCung.loai)[nc.diCung.cho]?.nhan ?? '' };
  };
  (window as any).__mp2Gui = (ma: string, id: number) => nc.diChung.gui(ma as import('../loi/di-cung').MaYeuCau, id);
  (window as any).__mp2Dap = (ok: boolean) => (document.getElementById(ok ? 'xin-di-co' : 'xin-di-khong') as HTMLButtonElement | null)?.click();
  // Phép thử ST6g (tools/thu/dot-st6g.mjs): NPC của gói xuất bản - hồ sơ + hướng + mức dựng + va chạm; CSKV cứng bị thay.
  (window as any).__st6g = () => {
    const ds = nc.npcGoi();
    const q = nc.nv.position;
    return {
      so: ds.length,
      npc: ds.slice(0, 40).map((n) => {
        const o = canh.getObjectByName(`npc:${n.npc.id}`);
        const that = o?.getObjectByName('nhan-vat-that') ?? null;
        return {
          id: n.npc.id, ten: n.npc.ten, vai: n.npc.vai, x: n.npc.x, z: n.npc.z, huong: n.huong,
          hoSo: { v: n.hoSo.v, gioiTinh: n.hoSo.gioiTinh, trangPhuc: n.hoSo.trangPhuc },
          hien: o?.visible === true, that: Boolean(that), thatHien: that?.visible === true,
          goc: o ? o.rotation.y : null, kc: Math.hypot(n.npc.x - q.x, n.npc.z - q.z),
        };
      }),
      cskv: nc.dsCskv.map((c) => ({ x: c.x, z: c.z, hien: c.goc.visible })),
      nv: [q.x, q.z],
    };
  };
  // Phép thử NPC2 (tools/thu/dot-npc2.mjs): điều phối sự cố + đội NPC dịch vụ (modal tông cột, hàng đợi, xe chạy làn phải).
  (window as any).__npc2 = () => {
    const d = nc.suCo.soDo();
    const hop = document.getElementById('hop-su-co') as HTMLDialogElement | null;
    return {
      ...d,
      hopMo: hop?.open === true,
      trangThai: [...(document.getElementById('sc-trang-thai')?.children ?? [])].map((e) => e.textContent ?? ''),
      nut: [...(document.getElementById('sc-nut')?.children ?? [])].map((e) => e.textContent ?? ''),
      bang: [...(document.getElementById('sc-bang')?.children ?? [])].map((e) => e.textContent ?? ''),
      nutBang: !(document.getElementById('mo-su-co') as HTMLElement | null)?.hidden,
      nv: [nc.nv.position.x, nc.nv.position.z], dongHo: nhieuNguoi.dongHo(),
    };
  };
  (window as any).__npc2Tong = (x: number, z: number, loai: 'cot' | 'den' = 'cot') => nc.suCo.tongCot(loai, x, z);
  (window as any).__npc2Them = (loai: string, x: number, z: number) => nc.suCo.themSuCo(loai as import('../loi/dieu-phoi-su-co').LoaiSuCo, x, z);
  (window as any).__npc2Chon = (i: number) => ((document.getElementById('sc-nut')?.children[i] as HTMLButtonElement | undefined)?.click());
  // Phép thử MP1 (tools/thu/dot-mp1.mjs): mức xem / nhịp gửi / đồng hồ chung, chỗ vẽ từng người khác + mốc vẽ `tVe` (đồng hồ chung, ms)
  // để so với quỹ đạo thật của khách giả, đèn / còi / phanh xe, chấm mạng HUD, còi người khác vừa kêu.
  (window as any).__mp1 = () => ({
    ...nhieuNguoi.soDo(), noi: nhieuNguoi.dangKetNoi(), id: nhieuNguoi.id(), nv: [nc.nv.position.x, nc.nv.position.z], mang: nc.hudGhi.mucMang, coi: nc.coiNpc?.loai ?? null,
    khac: [...nhieuNguoi.khac.values()].map((k) => ({ id: k.id, ten: k.ten, x: k.x, z: k.z, h: k.h, tt: k.tt, pt: k.pt, den: k.den, coi: k.coi, phanh: k.phanh, n: k.bd?.n ?? 0, tVe: k.bd?.tVe ?? null, tCuoi: k.bd?.n ? k.bd.o[(k.bd.dau + k.bd.n - 1) % k.bd.o.length].t : null, tDau: k.bd?.n ? k.bd.o[k.bd.dau].t : null, lx: k.bd?.lx ?? 0, lz: k.bd?.lz ?? 0, luc: k.luc })), bay: Date.now(),
  });
  (window as any).__lichNpc =(t: number) => nc.nguoi?.lichTai(t) ?? [];
  // Phép thử đợt 9 Q6: vật đang đổ; giả lập tin `do-vat` từ người cùng phòng.
  (window as any).__q6 = { so: () => nc.phaHuy?.so() ?? 0, tin: (m: { ma: string; x: number; z: number; vx: number; vz: number; id: number }) => nhieuNguoi.nghe.doVat?.(m), thung: () => thungRac.slice(0, 400).map((t, i) => ({ i, x: t.x, z: t.z })), tru: () => nc.viTriTru };
  (window as any).__q2 = {
    trang: () => ({
      goi: nc.goiXe?.pha ?? null, pt: nc.phuongTien, kVao: nc.kVao, raTu: nc.raTu, dongTac: nc.dongTac, xoay: dk.xoay, huongXe: nc.trangThaiXe.huong, chuyen: Boolean(nc.chuyen),
      kcDau: nc.kcDauCam, nv: nc.nv.position.toArray(), nvX: nc.nv.rotation.x, viTri: (({ x, z }) => [x, z])(vl.viTri()), may: may.position.toArray(),
      dauAn: nc.dauAnCuoi, bay: viTriBay.toArray(), goc: nc.gocNhin, yen: nc.ngoiCuoi ? nc.ngoiCuoi.yen.toArray() : null,
    }),
    chonXe: (ma: PhuongTien) => chonXe(ma),
    dongTac: (ma: MaDongTac | 'khong') => { chonDongTac(ma); menuDongTac.dongBo(); },
  };
  (window as any).__denXe = () => ({ che: nc.cheDoDen, tam: denChieu.den.distance, cuongDo: denChieu.den.intensity, bong: denChieu.den.castShadow, goi: nc.goiXe ? { loai: nc.goiXe.loai, pha: nc.goiXe.pha } : null });
  // Phép thử trình duyệt (tools/thu/phase-4.mjs): số đo tư thế của nhân vật thật so với mốc của xe đang lái.
  (window as any).__nguoiLai = () => {
    if (!nc.nvThat) return null;
    const s = nc.nvThat.soDo();
    if (!s.vai || !s.dau || !s.chau || !s.tayTrai || !s.tayPhai || !s.chanTrai || !s.chanPhai) return null;
    const ngang = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
    const g = nc.ngoiCuoi;
    return {
      ngoi: Boolean(g), hien: nc.nvThat.nhom.visible, cao: s.dau.y - nc.nv.position.y + 0.12,
      tayThapHonVai: s.vai.y - (s.tayTrai.y + s.tayPhai.y) / 2, tayCachTruc: Math.max(ngang(s.tayTrai, s.chau), ngang(s.tayPhai, s.chau)),
      chauCachYen: g ? s.chau.distanceTo(g.yen) : null,
      tayCachLai: g?.tay ? Math.max(s.tayTrai.distanceTo(g.tay.trai), s.tayPhai.distanceTo(g.tay.phai)) : null,
      chanCachMoc: g?.chan ? Math.max(s.chanTrai.distanceTo(g.chan.trai), s.chanPhai.distanceTo(g.chan.phai)) : null,
    };
  };
  (window as any).__thanBay = () => { if (!nc.nvThat) return null; const s = nc.nvThat.soDo(); return { hien: nc.nvThat.nhom.visible, may: may.position.toArray(), nhin: huongNhin(dk.xoay, dk.ngang90), goc: nc.nvThat.nhom.position.toArray(), tay: s.tayTrai?.toArray(), tayP: s.tayPhai?.toArray(), vai: s.vai?.toArray(), chau: s.chau?.toArray(), dau: s.dau?.toArray(), chanT: s.chanTrai?.toArray(), chanP: s.chanPhai?.toArray() }; };
  // NV1 (tools/thu/dot-nv1.mjs): khoảng cách hai chân (số đo + khoảng ngang hai bàn chân hiện tại, hệ thân), các mảnh nội y đang có;
  // `__nv1Them` đặt một người cùng phòng GIẢ (không qua mạng) để thử bảng "Người đang chơi".
  (window as any).__nv1 = () => {
    const n = nc.nvThat?.nhom;
    if (!n) return null;
    const s = nc.nvThat!.soDo();
    const ngang = s.chanTrai && s.chanPhai ? n.worldToLocal(s.chanPhai.clone()).x - n.worldToLocal(s.chanTrai.clone()).x : null;
    const noiY: Array<{ ten: string; hien: boolean; mat: number }> = [];
    n.traverse((o) => { if (o.name.startsWith('noi-y-')) noiY.push({ ten: o.name, hien: o.visible, mat: ((o as THREE.Mesh).geometry.index?.count ?? 0) / 3 }); });
    return { ...(n.userData.khoangChan ?? {}), ngang, noiY, hoSo: nc.cauHinhNv, viTri: { x: nc.nv.position.x, z: nc.nv.position.z } };
  };
  (window as any).__nv1Doi = (c: Partial<import('../loi/nhan-vat-v2').HoSoV2>) => nc.doiNhanVat(c);
  (window as any).__nv1Them = (k: { id: number; ten: string; hinh: Record<string, string | number>; x: number; z: number; hs?: unknown }) => {
    nhieuNguoi.khac.set(k.id, { ...k, hs: k.hs as never, h: 0, tt: 'dung', pt: 'di-bo', xt: k.x, zt: k.z, ht: 0, luc: Date.now() + 3600_000, cau: null });
  };
  // Dò tư thế (Phase 4 đợt 2): ghi tư thế nhân vật thật ở MỖI khung hình vào một vòng đệm; `__tuThe(true)` xóa và bắt đầu lại.
  // Đợt 8 P1 (bài thử): bong bóng câu chào của chính mình - vị trí so với đầu + độ mờ + tọa độ trên màn hình.
  (window as any).__bongToi = () => {
    if (!nc.bongToi) return null;
    const v = nc.bongToi.s.position.clone().project(may);
    return { y: nc.bongToi.s.position.y, chan: nc.nv.position.y, mo: nc.bongToi.s.material.opacity, man: [(v.x + 1) / 2, (1 - v.y) / 2] };
  };
  (window as any).__tuThe = (xoa = false) => { if (xoa) nhatKyTuThe.length = 0; return nhatKyTuThe; };
  // U3 (23/10/2026): hướng camera THẬT (từ ma trận camera), hướng `dk.xoay`, hướng thân `nv.rotation.y`, hướng HÌNH người - đo lỗi
  // "đổi góc nhìn bật hướng về sau lưng".
  (window as any).__camera = () => {
    may.getWorldDirection(vCamThu);
    return { x: nc.nv.position.x, z: nc.nv.position.z, nhin: Math.atan2(-vCamThu.x, -vCamThu.z), xoay: dk.xoay, than: nc.nv.rotation.y, hinh: nc.nvThat?.nhom.rotation.y ?? null, goc: nc.gocNhin, cheDo: nc.cheDoDC, pt: nc.phuongTien, chuyen: Boolean(nc.chuyen) };
  };
  // Ảnh chụp tư thế: camera đứng ở góc `lech` so với sau lưng nhân vật, sát lại.
  (window as any).__camThu = (lech: number) => { dk.xoay = nc.nv.rotation.y + lech; dk.khoangCach = 3.6; dk.ngang90 = 0.15; dk.lucKeo = performance.now() + 1e9; };
  // Phép thử Phase 6: bước vào giữa sân trước của trụ sở.
  (window as any).__vaoSan = () => { const c = viTriCongTrinh.find((v) => v.mau === 'tru-so'); if (!c) return false; const q = truocCong(c, -6); denNoi(q.x, q.z); return true; };
  // Phép thử Phase 3 đợt 2: đứng trước cổng một công trình, nhìn thẳng vào nhà; `hoi = true` trả vị trí hiện tại so với tâm công trình.
  (window as any).__thuVaCham = (mau: string, cach: number, hoi = false) => {
    const c = viTriCongTrinh.find((v) => v.mau === mau && hinhCongTrinh[v.mau]);
    if (!c) return null;
    const [fx, fz] = [-Math.sin(c.huong), -Math.cos(c.huong)];
    if (hoi) { const q = vl.viTri(); const doc = (q.x - c.x) * fx + (q.z - c.z) * fz; return { doc, sauNha: doc < -2 }; }
    const q = truocCong(c, cach);
    denNoi(q.x, q.z);
    // Camera đứng SAU người chơi (phía ngoài cổng): phím tiến = đi vào nhà.
    dk.xoay = Math.atan2(fx, fz);
    return true;
  };
  (window as any).__raDuong = () => {
    const du = dlDuong.duong.filter((x) => x.ten === 'Đường tỉnh 948').sort((a, b) => b.diem.length - a.diem.length)[0];
    if (!du) return null;
    const i = Math.floor(du.diem.length / 2);
    const [a, b] = [du.diem[i - 1], du.diem[i]];
    denNoi((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    const h = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
    nc.nv.rotation.y = h; dk.xoay = h;
    return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, rong: du.rong };
  };
  (window as any).__duong = () => ({
    rong948: dlDuong.duong.find((x) => x.ten === 'Đường tỉnh 948')?.rong ?? null,
    nhaTrenDuong: nhaMau.filter((n) => { const k = kichNha[n.mau]; return k ? gocNha(n, k).some(([x, z]) => matDuong.tren(x, z, 0)) : false; }).length,
  });
  (window as any).__banDoLon = () => ({ k: banDoLon.doPhong() });
  (window as any).__dk = dk;
  // U2 (11/11/2026): ngăn xếp lớp nổi (hộp thoại + popover) - bài thử `dot-u2.mjs` kiểm không có hai hộp cùng mở.
  (window as any).__lop = () => nc.quanLop.ngan().map((m) => m.ma);
  // U3: chọn phương tiện đúng đường của menu (có hoạt cảnh gọi xe) + vị trí nhân vật cho bài thử `dot-u3.mjs`.
  (window as any).__chonXe = (ma: PhuongTien) => chonXe(ma);
  // U4: menu ngữ cảnh + pha rảnh cho bài thử `dot-u4-menu.mjs`.
  (window as any).__menuNC = { mo: (x: number, y: number) => nc.menuNC.mo(x, y), dong: () => nc.menuNC.dong(), dangMo: () => nc.menuNC.dangMo() };
  // Bơm đồng hồ rảnh để thử pha 15 / 30 phút mà không phải chờ thật.
  (window as any).__ranhThu = (giay: number) => nc.benDiDong.apRanh(giay);
  // VL1: thùng rác (vật động), bộ gỡ kẹt, mảnh vỡ, địa danh - cho bài thử `dot-vl1.mjs`.
  (window as any).__vatDong = () => vl.soVatDong();
  // CAM1: camera + vòng bay của tour cho bài thử `dot-cam1.mjs`.
  (window as any).__may = () => may;
  (window as any).__THREE = THREE;
  /*
   * AS1: đèn của CHÍNH xe người chơi. Cảnh có nhiều nhóm `den-xe` (mỗi loại xe người chơi + xe NPC) nên bài thử KHÔNG được
   * dùng `getObjectByName('den-xe')` - sẽ bắt nhầm xe khác.
   */
  (window as any).__denMinh = () => {
    const pt = nc.phuongTien;
    if (pt === 'di-bo') return null;
    const nhom = nc.xe[pt as import('../loi/phuong-tien').LoaiXe]?.nhom?.getObjectByName('den-xe');
    const sprite = (nhom?.children ?? []).filter((o) => (o as THREE.Sprite).isSprite) as THREE.Sprite[];
    let than: THREE.Object3D | null = null;
    nc.xe[pt as import('../loi/phuong-tien').LoaiXe]?.nhom?.traverse((o) => {
      if (!than && (o as THREE.Mesh).isMesh && !nhom?.children.includes(o)) than = o;
    });
    const d = nc.denChieu.den;
    return {
      // Nửa ĐẦU là quầng đèn PHA, nửa sau là đèn HẬU (`ganDenXe` dựng theo thứ tự đó) - bài thử chỉ đo quầng pha.
      quang: sprite.slice(0, Math.ceil(sprite.length / 2)).map((q) => ({ hien: q.visible, co: Number(q.scale.x.toFixed(3)), mo: Number((q.material as THREE.SpriteMaterial).opacity.toFixed(3)) })),
      quangHau: sprite.slice(Math.ceil(sprite.length / 2)).map((q) => ({ hien: q.visible })),
      chieu: { cd: d.intensity, tam: d.distance, goc: d.angle, vtY: Number(d.position.y.toFixed(2)), dichY: Number(d.target.position.y.toFixed(2)) },
      lop: { than: (than as THREE.Object3D | null)?.layers.mask ?? null, den: d.layers.mask },
      huongXe: nc.trangThaiXe.huong,
    };
  };
  (window as any).__bamDi = () => (nc.bamDi ? { pha: nc.bamDi.pha, x: nc.bamDi.x, z: nc.bamDi.z } : null);
  (window as any).__tourBay = () => (nc.tourBay ? { ...nc.tourBay } : null);
  (window as any).__hatThungThu = (i: number, vx: number, vy: number, vz: number) => vl.hatVatDong(nc.maThung[i] ?? -1, vx, vy, vz, 1);
  (window as any).__doVatDongThu = (i: number, ra: { x: number; y: number; z: number; qx: number; qy: number; qz: number; qw: number }) => vl.doVatDong(nc.maThung[i] ?? -1, ra);
  (window as any).__thungRac = () => nc.thungRac.map((t) => ({ x: t.x, z: t.z }));
  (window as any).__goKetThu = (ga = 0, toc = 0, cham = false, dt = 0.2) => buocGoKet(nc.ketXe, { ga, toc, cham }, dt);
  (window as any).__manhThu = (pt: PhuongTien, toc: number) => { const q = vl.viTri(); nc.phuongTien = pt; nc.phatManhVo(q.x + 1, caoMat(q.x + 1, q.z) + 0.6, q.z, 1, 0, toc); };
  (window as any).__manhBay = () => nc.manhVo?.dangBay() ?? 0;
  (window as any).__poi = () => nc.poi.map((q) => ({ ten: q.ten, x: q.x, z: q.z }));
  // Đi THẲNG theo hướng cho sẵn tới khi gọi `__dungThu` (bài thử chờ theo đồng hồ TRÒ CHƠI, không theo đồng hồ thật).
  (window as any).__diThu = (huong: number) => { nc.bamDi = null; dk.tuChay = false; dk.xoay = huong; dk.ngang = 0; dk.doc = 1; dk.lucKeo = performance.now() + 1e9; };
  (window as any).__dungThu = () => { dk.doc = 0; dk.ngang = 0; };
  // U4 (23/10/2026): đo độ mượt xe NPC theo TỪNG khung (bài thử ghi bằng requestAnimationFrame).
  (window as any).__xeCo = () => xeCo.soDo().gan;
  (window as any).__duongGan = (x: number, z: number) => matDuong.gan(x, z);
  // Bot dò lỗi vật lý (đợt 9 Q3, tools/thu/rong-bien.mjs): điểm mẫu dọc đường thật, dịch tới + quay theo tuyến, trạng thái chân.
  (window as any).__q3 = {
    mau: (n: number) => {
      const ds = dlDuong.duong.filter((x) => x.diem.length > 3 && trongXa(ranh, x.diem[1][0], x.diem[1][1]));
      return Array.from({ length: n }, (_, k) => {
        const du = ds[Math.floor(((k + 0.5) * ds.length) / n)];
        const i = Math.max(1, Math.floor(du.diem.length / 2));
        const [a, b] = [du.diem[i - 1], du.diem[i]];
        return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, h: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), rong: du.rong, ten: du.ten ?? '' };
      });
    },
    // Cổng công trình có sân cao (bậc + dốc): đứng 4,5 m trước cổng, nhìn vào sân; `san` = độ cao mặt sân.
    cong: () => congTrinh.dat.filter((c) => KICH_CONG_TRINH[c.mau] && c.mau !== 'cong-chao').map((c) => {
      const k = KICH_CONG_TRINH[c.mau]!;
      const [fx, fz] = [-Math.sin(c.huong), -Math.cos(c.huong)];
      // Chân cầu thang thật (bậc chạy tới khi chạm đất) + 1,5 m.
      const kc = k.sau / 2 + dungBacCong({ x: c.x, z: c.z, huong: c.huong, sau: k.sau, rong: k.rong, ySan: c.y + 0.2 }, (x, z) => caoTai(d, x, z)).soBac * SAU_BAC + 1.5;
      return { x: c.x + fx * kc, z: c.z + fz * kc, h: c.huong + Math.PI, san: c.y + 0.2, ten: c.mau, giay: Math.max(4, (kc - k.sau / 2) / 3.5 + 1.5) };
    }),
    den: (x: number, z: number, h: number) => { denNoi(x, z); nc.nv.rotation.y = h; dk.xoay = h; nc.trangThaiXe = { ...nc.trangThaiXe, huong: h, toc: 0 }; },
    xe: (ma: PhuongTien) => { nc.goiXe = null; nc.phuongTien = ma; menuXe.dongBo(); },
    trang: () => { const q = vl.viTri(); return { x: q.x, z: q.z, chan: vl.chan(), mat: caoMat(q.x, q.z), dat: caoTai(d, q.x, q.z), dung: vl.dangDungDat(), toc: nc.trangThaiXe.toc, nvY: nc.nv.position.y }; },
  };
  (window as any).__datHuongXe = (h: number) => { nc.trangThaiXe = { ...nc.trangThaiXe, huong: h, toc: 0 }; nc.nv.rotation.y = h; };
  // Nhà mẫu gần (x, z) nhất: phép thử camera chống xuyên tường đứng cạnh một căn nhà thật.
  (window as any).__nhaGan = (x: number, z: number) => {
    let tot: { x: number; z: number; huong: number; rong: number; sau: number; goc: Array<[number, number]> } | null = null;
    let kc = Infinity;
    for (const n of nhaMau) {
      const k = kichNha[n.mau];
      const c = Math.hypot(n.x - x, n.z - z);
      if (k && c < kc) { kc = c; tot = { x: n.x, z: n.z, huong: n.huong, rong: k.rong, sau: k.sau, goc: gocNha(n, k) }; }
    }
    return tot;
  };
  (window as any).__venDuong = () => venDuong.soDo();
  (window as any).__viTriNv = () => { const q = vl.viTri(); return { x: q.x, z: q.z, huong: nc.nv.rotation.y, chan: vl.chan(), dat: caoTai(d, q.x, q.z) }; };
  // Lối cho phép thử tự động và cho gỡ lỗi: dịch chuyển tới một tọa độ cảnh.
  (window as any).__den = (x: number, z: number) => denNoi(x, z);
  (window as any).__vl = { viTri: () => { const q = vl.viTri(); return { x: q.x, z: q.z }; }, matDuoi: (x: number, z: number, tu: number) => vl.matDuoi(x, z, tu), camTai: (x: number, z: number) => vl.camTai(x, z, vl.chan()), tiaTuong: (o: THREE.Vector3Like, h: THREE.Vector3Like, xa: number) => vl.tiaTuong(o, h, xa), tia: (o: THREE.Vector3Like, h: THREE.Vector3Like, xa: number) => vl.tia(o, h, xa), chan: () => vl.chan(), dat: () => { const q = vl.viTri(); return caoTai(d, q.x, q.z); }, dungDat: () => vl.dangDungDat(), nhatKy,
    // Đợt 8 P2: đặt THẲNG (bỏ qua kẹp ranh / né nhà của denNoi) - chỉ để phép thử đứng ngoài xã như khi tự đi ra.
    datThang: (x: number, z: number) => { nc.trongLanCuoi = { x, z }; vl.dichChuyen(x, caoTai(d, x, z), z); } };
};
