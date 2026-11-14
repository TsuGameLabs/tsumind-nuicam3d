/**
 * ST10: TÀI NGUYÊN SINH TỪ MÃ ở studio - bản thể ẢO của đèn đường, cột điện, thùng rác, biển thi công, cây rừng tự sinh: tính lại
 * bằng CHÍNH hàm thuần trò chơi (`src/loi/tai-nguyen-sinh.ts`), vẽ điểm đánh dấu theo loại (InstancedMesh, bật / tắt từng loại ở bảng
 * Lớp, nhớ trên máy), chọn được (bấm điểm / danh sách), bảng thuộc tính: ẩn / dời / xoay / co = CỤ THỂ HÓA thành patch `an` /
 * `sua-sinh` - không chép cả thế giới vào bản nháp.
 */
import * as THREE from 'three';
import * as S from '../loi/tai-nguyen-sinh';
import { taoChiMucDuong } from '../loi/mat-duong';
import { trongXa } from '../loi/ranh-gioi';
import { doRung } from '../loi/cay';
import { trongDaGiac } from '../loi/kiem-the-gioi';
import { taoBoLayMau } from '../the-gioi/canh';
import { kho } from './chung';
import { nut, oSo, tao } from './dom';
import type { NguCanh } from './ngu-canh';

const KHOA_BAT = 'ban-do-3d.studio-ban-the';
const TOI_DA_VI_TRI = 200;
/** Chiều cao điểm đánh dấu (m) theo loại. */
const CAO: Record<S.LoaiBanThe, number> = { 'den-duong': 8, 'cot-dien': 10, 'thung-rac': 1.2, 'bien-thi-cong': 2, cay: 6 };

export const khoiBanThe = (nc: NguCanh) => {
  const bat = new Set<S.LoaiBanThe>((() => { try { const v = JSON.parse(kho?.getItem(KHOA_BAT) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is S.LoaiBanThe => S.LOAI_BAN_THE.includes(x)) : []; } catch { return []; } })());
  const nhom = new THREE.Group(); nhom.name = 'ban-the-sinh';
  nc.canh.add(nhom);
  let poi: Array<{ ten: string; x: number; z: number }> = [];
  void fetch('/data/poi.json').then((r) => r.json() as Promise<{ diem?: Array<{ ten: string; x: number; z: number }> }>).then((j) => { poi = j.diem ?? []; khoaDuong = ''; hen(); }).catch(() => undefined);
  // Bản thể GỐC (chưa áp patch): ven đường theo khóa đường đang hiện, cây tính một lần (lưới 30 m toàn xã, khi bật loại Cây).
  let khoaDuong = '';
  let venDuong: S.BanThe[] = [];
  let cay: S.BanThe[] | null = null;
  let mo: S.LoaiBanThe | null = null;
  const tinhVenDuong = () => {
    const ds = nc.duongHien.map((x) => x.d);
    const k = `${poi.length}|${JSON.stringify(ds.map((d) => [d.diem.length, d.diem[0], d.rong, d.viaHe ?? -1, d.cotDoc ?? 0, d.mat ?? '']))}`;
    if (k === khoaDuong) return;
    khoaDuong = k;
    const chuan = S.duongNhuTroChoi(ds, poi);
    const md = taoChiMucDuong(chuan);
    // Cùng luật `denHopLe` của trò chơi: đầu cần gần đường KHÁC hơn đường của mình (ngã ba / tư) -> bỏ.
    venDuong = S.banTheVenDuong(chuan, (x, z, tx, tz) => { const a = md.gan(x, z, 30); const b = md.gan(tx, tz, 30); return Boolean(a && b && b.kc < a.kc); });
  };
  const tinhCay = () => {
    if (cay || !nc.anh) return;
    const layMau = taoBoLayMau(nc.anh, nc.d);
    if (!layMau) { cay = []; return; }
    const md = nc.chiMuc;
    const nha = nc.dlNha.nha;
    // Lưới 16 m chỗ có nhà OSM - cây không mọc sát nhà (7 m) như trò chơi; nhà mẫu ven đường (ảnh vệ tinh + mô hình) CHƯA trừ.
    const oNha = new Map<string, Array<[number, number]>>();
    for (const n of nha) for (const [x, z] of n.vong) { const kk = `${Math.floor(x / 16)}|${Math.floor(z / 16)}`; (oNha.get(kk) ?? oNha.set(kk, []).get(kk)!).push([x, z]); }
    const ganNha = (x: number, z: number) => { const [cx, cz] = [Math.floor(x / 16), Math.floor(z / 16)]; for (let a = cx - 1; a <= cx + 1; a += 1) for (let b = cz - 1; b <= cz + 1; b += 1) for (const q of oNha.get(`${a}|${b}`) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < 7) return true; return false; };
    const ruong = nc.ds.filter((t) => t.loai === 'vung' && t.kieu === 'ruong-lua').map((t) => (t as { vong: Array<[number, number]> }).vong);
    cay = S.banTheCay({
      d: nc.d,
      trongXa: (x, z) => (nc.ranh ? trongXa(nc.ranh, x, z) : true),
      trongNuoc: (x, z) => nc.hoNuoc.some((h) => trongDaGiac(x, z, h.vong)),
      rung: (x, z) => { const [r, g, b] = layMau(x, z); return doRung(r, g, b); },
      cam: (x, z) => md.tren(x, z, 2) || ganNha(x, z) || ruong.some((v) => trongDaGiac(x, z, v)) || Boolean(nc.kv?.trung(x, z)),
    });
  };
  const goc = (): S.BanThe[] => { tinhVenDuong(); if (bat.has('cay') || mo === 'cay') tinhCay(); return cay ? [...venDuong, ...cay] : venDuong; };
  const anCua = () => new Set(nc.ds.filter((t) => t.loai === 'an' && S.laMaSinh(t.id)).map((t) => t.id));
  const suaCua = () => new Map(nc.ds.flatMap((t) => (t.loai === 'sua-sinh' ? [[t.id, t.gt] as const] : [])));
  const tim = (id: string): S.BanThe | null => goc().find((b) => b.id === id) ?? null;
  /** Vị trí ĐÃ áp sửa (null = ẩn / không còn). */
  const hienTai = (id: string): S.BanThe | null => { const b = tim(id); return b ? S.apBanThe([b], anCua(), suaCua())[0] ?? null : null; };

  const hinh = new THREE.CylinderGeometry(0.35, 0.35, 1, 6).translate(0, 0.5, 0);
  const mt = new THREE.Matrix4(); const q = new THREE.Quaternion(); const p = new THREE.Vector3(); const s = new THREE.Vector3(); const len = new THREE.Vector3(0, 1, 0);
  const mauSua = new THREE.Color('#ff3bd4'); const mauChon = new THREE.Color('#ffffff');
  const ve = () => {
    for (const c of [...nhom.children]) { nhom.remove(c); const m = c as THREE.InstancedMesh; (m.material as THREE.Material).dispose(); m.dispose(); }
    if (!bat.size) return;
    const ds = S.apBanThe(goc().filter((b) => bat.has(b.loai)), anCua(), suaCua());
    const chonId = nc.chon?.kieu === 'ban-the' ? nc.chon.id : null;
    for (const loai of bat) {
      const cua = ds.filter((b) => b.loai === loai);
      if (!cua.length) continue;
      const m = new THREE.InstancedMesh(hinh, new THREE.MeshBasicMaterial({ color: S.MAU_BAN_THE[loai], transparent: true, opacity: 0.85 }), cua.length);
      cua.forEach((b, i) => {
        q.setFromAxisAngle(len, b.huong);
        mt.compose(p.set(b.x, nc.cao(b.x, b.z), b.z), q, s.set(loai === 'cay' ? 1.4 : 1, CAO[loai] * (b.co ?? 1), loai === 'cay' ? 1.4 : 1));
        m.setMatrixAt(i, mt);
        m.setColorAt(i, b.id === chonId ? mauChon : b.daSua ? mauSua : new THREE.Color(S.MAU_BAN_THE[loai]));
      });
      m.userData.idsBanThe = cua.map((b) => b.id);
      m.frustumCulled = false;
      nhom.add(m);
    }
  };
  let choVe = 0;
  const hen = () => { window.clearTimeout(choVe); choVe = window.setTimeout(ve, 150); };

  const luuBat = () => { try { kho?.setItem(KHOA_BAT, JSON.stringify([...bat])); } catch { /* bỏ qua */ } };
  /** Bấm trên bản đồ: tia trúng điểm đánh dấu -> mã bản thể. */
  const trung = (tia: THREE.Raycaster): string | null => {
    if (!nhom.children.length) return null;
    const h = tia.intersectObjects(nhom.children, false)[0];
    const ids = h?.object.userData.idsBanThe as string[] | undefined;
    return ids && h.instanceId !== undefined ? ids[h.instanceId] ?? null : null;
  };
  const viTri = (id: string): [number, number] | null => { const b = hienTai(id) ?? tim(id); return b ? [b.x, b.z] : null; };

  /** Bảng thuộc tính của một bản thể đang chọn. */
  const bang = (id: string): Array<Node | string> => {
    const b = tim(id);
    const loai = S.loaiCuaMa(id);
    const nhan = loai ? S.NHAN_BAN_THE[loai] : 'Bản thể sinh';
    if (!b) return [tao('h2', { textContent: nhan }), tao('p', { lop: 'canh-bao', textContent: 'Không còn bản thể ở mã này (đường / dữ liệu nguồn đã đổi). Sửa cũ không áp vào đâu.' }), nut('Bỏ sửa của mã này', () => { nc.apLenh(S.khoiPhucBanThe(nc.ds, id)); nc.datChon(null); }, 'nguy')];
    const an = anCua().has(id);
    const gt = suaCua().get(id) ?? {};
    const ghi = (moi: S.SuaSinh) => nc.apLenh(S.cuTheHoa(nc.ds, b, moi));
    const ra: Array<Node | string> = [
      tao('h2', { textContent: nhan }),
      tao('p', { lop: 'tam', textContent: `Sinh từ mã - trò chơi tự đặt tại (${b.x.toFixed(1)}, ${b.z.toFixed(1)})${b.phu ? ` · ${b.phu}` : ''}. Sửa = cụ thể hóa MỘT bản (patch), không chép cả lớp.` }),
    ];
    if (an) {
      ra.push(tao('p', { lop: 'canh-bao', textContent: 'Đã ẩn trong trò chơi.' }), tao('div', { lop: 'hang' }, nut('Hiện lại', () => nc.apLenh(S.hienBanThe(nc.ds, id)))));
      return ra;
    }
    ra.push(
      oSo('Dời ngang x (m)', gt.dx ?? 0, (v) => ghi({ dx: Math.max(-30, Math.min(30, v)) }), { min: -30, max: 30, buoc: 0.5 }),
      oSo('Dời dọc z (m)', gt.dz ?? 0, (v) => ghi({ dz: Math.max(-30, Math.min(30, v)) }), { min: -30, max: 30, buoc: 0.5 }),
      oSo('Xoay thêm (độ)', Math.round(((gt.xoay ?? 0) * 180) / Math.PI), (v) => ghi({ xoay: (Math.max(-360, Math.min(360, v)) * Math.PI) / 180 }), { min: -360, max: 360, buoc: 15 }),
      oSo('Co giãn', gt.co ?? 1, (v) => ghi({ co: Math.max(0.2, Math.min(5, v)) }), { min: 0.2, max: 5, buoc: 0.1 }),
      tao('div', { lop: 'hang' },
        nut('Ẩn bản này', () => nc.apLenh(S.anBanThe(nc.ds, id)), 'nguy', 'Delete'),
        Object.keys(gt).length ? nut('Về chỗ trò chơi tự đặt', () => nc.apLenh(S.khoiPhucBanThe(nc.ds, id))) : ''),
      tao('p', { lop: 'tam', textContent: 'Trò chơi dựng bản đã sửa ở ST10g; tới lúc đó trò chơi vẫn giữ bản gốc (patch an toàn, bỏ qua).' }),
    );
    return ra;
  };

  /** Khối ở bảng Lớp: kiểm kê toàn bộ + bản thể từng loại. */
  const khoi = (): HTMLElement => {
    const ds = goc();
    const dem = S.demTheoLoai(ds);
    const khong = S.khongKhop(nc.ds, ds, new Set(cay ? S.LOAI_BAN_THE : S.LOAI_BAN_THE.filter((l) => l !== 'cay')));
    const soSua = nc.ds.filter((t) => (t.loai === 'sua-sinh' || t.loai === 'an') && S.laMaSinh(t.id)).length;
    const dong = (m: S.MucDanhMuc): HTMLElement => {
      if (m.sua !== 'ban-the') return tao('div', { lop: 'dong-loai cap-0' }, tao('span', { lop: 'ten-loai', textContent: m.nhan, title: `${m.nguon.tep} · ${m.nguon.ham}` }), tao('p', { lop: 'tam', textContent: m.cach }));
      const loai = m.ma as S.LoaiBanThe;
      const tich = tao('input', { type: 'checkbox', checked: bat.has(loai), title: 'Hiện điểm đánh dấu trên bản đồ (chỉ trong studio)' });
      tich.setAttribute('aria-label', `Hiện ${m.nhan}`);
      tich.addEventListener('change', () => { if (tich.checked) bat.add(loai); else bat.delete(loai); luuBat(); ve(); nc.veBangPhai(); });
      const daMo = mo === loai;
      const so = loai === 'cay' && !cay ? '?' : String(dem[loai]);
      const ten = tao('button', { type: 'button', lop: 'ten-loai', textContent: `${m.nhan} (${so})`, title: 'Bấm: danh sách vị trí' });
      ten.setAttribute('aria-expanded', String(daMo));
      ten.addEventListener('click', () => { mo = daMo ? null : loai; nc.veBangPhai(); });
      const hang = tao('div', { lop: 'dong-loai cap-0' }, tich, ten);
      hang.dataset.banThe = loai;
      if (!daMo) return hang;
      const cua = ds.filter((b) => b.loai === loai);
      const an = anCua();
      const ul = tao('ul', { lop: 'ds-vi-tri' }, ...cua.slice(0, TOI_DA_VI_TRI).map((b, i) => {
        const li = tao('li', {}, nut(`${i + 1}. (${Math.round(b.x)}, ${Math.round(b.z)})${an.has(b.id) ? ' · đã ẩn' : ''}`, () => { nc.datCongCu('chon'); nc.datChon({ kieu: 'ban-the', id: b.id }, true); }, 'lien', 'Bay tới + chọn'));
        li.dataset.id = b.id;
        return li;
      }), cua.length > TOI_DA_VI_TRI ? tao('li', { lop: 'tam', textContent: `... và ${cua.length - TOI_DA_VI_TRI} bản nữa - bật điểm đánh dấu rồi bấm trên bản đồ.` }) : '');
      return tao('div', {}, hang, ul, tao('p', { lop: 'tam', textContent: m.cach }));
    };
    return tao('section', { lop: 'cay-loai ban-the' },
      tao('h3', { textContent: 'Tài nguyên sinh từ mã' }),
      tao('p', { lop: 'tam', textContent: `Trò chơi tự sinh các lớp dưới đây. Tick = hiện điểm đánh dấu; bấm điểm / dòng để chọn rồi ẩn / dời / xoay từng bản. Đã sửa ${soSua} bản.` }),
      khong.length ? tao('p', { lop: 'canh-bao', textContent: `${khong.length} sửa không còn khớp bản thể nào (dữ liệu nguồn đã đổi).` }) : '',
      ...S.DANH_MUC_SINH.filter((m) => m.sua === 'ban-the').map(dong),
      tao('details', {}, tao('summary', { textContent: 'Các lớp sinh khác (sửa bằng công cụ khác)' }), ...S.DANH_MUC_SINH.filter((m) => m.sua !== 'ban-the').map(dong)));
  };
  const so = () => ({ bat: [...bat], dem: S.demTheoLoai(goc()), ve: nhom.children.reduce((a, c) => a + (c as THREE.InstancedMesh).count, 0) });
  return { hen, ve, trung, viTri, bang, khoi, tim, hienTai, so, batLoai: (l: S.LoaiBanThe, v: boolean) => { if (v) bat.add(l); else bat.delete(l); luuBat(); ve(); } };
};
