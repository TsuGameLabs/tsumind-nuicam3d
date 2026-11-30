/**
 * E5 (29/11/2026) - THẢ NƯỚC THEO MỰC (TER-09 "mặt nước tự cắt theo địa hình"): từ MỘT điểm, lan ra mọi mắt lưới có cao độ
 * <= mực nước rồi lần viền vùng ngập thành ĐA GIÁC (vòng ngoài + vòng lỗ cho các đảo nhô lên) để studio tạo vùng nước có `muc`.
 * Đây là phần duy nhất của E5 chưa có: đợt 9 Q11 cho CHỈNH mực của hồ OSM / hồ vẽ tay, nhưng chưa tính được VÙNG NGẬP từ địa hình.
 *
 *   - Lan bằng HÀNG ĐỢI (BFS) 4 hướng trên chỉ số mắt lưới - không đệ quy, không cấp phát trong vòng.
 *   - Cao độ đọc qua hàm `cao(x, z)` do người gọi cấp (studio truyền `nc.caoTai` nên ĐÃ gồm mọi phép sửa địa hình của bản nháp).
 *   - Chạm biên lưới mẫu (`lyDo = 'bien'`) hoặc quá `tranO` mắt (`lyDo = 'han'`) -> `tran = true`: nước còn chảy tiếp ra ngoài
 *     phần đã xét, studio phải CẢNH BÁO đúng nguyên nhân chứ không lặng lẽ tạo hồ thiếu.
 *   - Viền: mỗi mắt ngập coi là một ô vuông `buoc` quanh nó; cạnh nào không bị ô bên cạnh triệt tiêu thì là cạnh viền. Nối các cạnh
 *     thành vòng rồi `donGian` bớt đỉnh (viền thô theo bậc thang của lưới). Vòng dương (CCW) = vòng ngoài, âm = lỗ.
 * THUẦN - không three.js, không DOM.
 */
import { donGian, type Diem } from './hinh-hoc-duong';

export interface LuoiMau { x0: number; z0: number; buoc: number; cot: number; hang: number }
export interface VungNgap { vong: Diem[]; lo: Diem[][]; soMat: number; dienTich: number; muc: number; tran: boolean; lyDo: 'bien' | 'han' | null }

const tron = (v: number) => Math.round(v * 100) / 100;
/** Diện tích có dấu (dương = CCW trong hệ x phải / z xuống của cảnh). */
export const dienTichKyVong = (v: readonly Diem[]): number => {
  let s = 0;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) s += (v[j][0] - v[i][0]) * (v[j][1] + v[i][1]);
  return s / 2;
};

/**
 * Nối các cạnh viền thành các vòng kín. Một đỉnh có thể là ĐẦU của hai cạnh (chỗ hai ô chỉ chạm nhau theo đường chéo) nên gom
 * theo đỉnh đầu thành DANH SÁCH, không phải một cạnh - nếu không sẽ mất cạnh và vòng không khép.
 */
const noiVong = (canh: ReadonlyArray<[Diem, Diem]>): Diem[][] => {
  const khoa = (p: Diem) => `${Math.round(p[0] * 100)}|${Math.round(p[1] * 100)}`;
  const theoDau = new Map<string, Array<[Diem, Diem]>>();
  for (const c of canh) { const k = khoa(c[0]); const ds = theoDau.get(k); if (ds) ds.push(c); else theoDau.set(k, [c]); }
  const layTu = (k: string): [Diem, Diem] | null => { const ds = theoDau.get(k); if (!ds || !ds.length) return null; const c = ds.pop()!; if (!ds.length) theoDau.delete(k); return c; };
  const ra: Diem[][] = [];
  for (const c0 of canh) {
    const k0 = khoa(c0[0]);
    let c = layTu(k0);
    if (!c) continue;
    const vong: Diem[] = [c[0]];
    for (;;) {
      if (khoa(c[1]) === k0) break;
      const tiep = layTu(khoa(c[1]));
      if (!tiep) break;
      vong.push(tiep[0]);
      c = tiep;
    }
    if (vong.length >= 3) ra.push(vong);
  }
  return ra;
};

/**
 * Vùng ngập khi thả nước mực `muc` từ điểm `hat`. Trả `null` khi chính điểm thả đã cao hơn mực (không có gì để ngập).
 * `sai` = sai số làm gọn viền (mặc định 0,6 bước lưới).
 */
export const thaNuoc = (cao: (x: number, z: number) => number, o: LuoiMau, hat: Diem, muc: number, tranO = 60_000, sai?: number): VungNgap | null => {
  const { x0, z0, buoc, cot, hang } = o;
  if (!(cot > 1 && hang > 1 && buoc > 0)) return null;
  const toaDo = (i: number): Diem => [x0 + (i % cot) * buoc, z0 + Math.floor(i / cot) * buoc];
  const c0 = Math.round((hat[0] - x0) / buoc); const h0 = Math.round((hat[1] - z0) / buoc);
  if (c0 < 0 || h0 < 0 || c0 >= cot || h0 >= hang) return null;
  const dauI = h0 * cot + c0;
  const [hx, hz] = toaDo(dauI);
  if (cao(hx, hz) > muc) return null;

  const ngap = new Uint8Array(cot * hang);
  const hangDoi = [dauI];
  ngap[dauI] = 1;
  let bien = false;
  let han = false;
  let soMat = 0;
  for (let q = 0; q < hangDoi.length; q += 1) {
    const i = hangDoi[q];
    soMat += 1;
    if (soMat > tranO) { han = true; break; }
    const c = i % cot; const h = (i - c) / cot;
    if (c === 0 || h === 0 || c === cot - 1 || h === hang - 1) bien = true;
    for (let k = 0; k < 4; k += 1) {
      const nc = c + (k === 0 ? -1 : k === 1 ? 1 : 0);
      const nh = h + (k === 2 ? -1 : k === 3 ? 1 : 0);
      if (nc < 0 || nh < 0 || nc >= cot || nh >= hang) continue;
      const j = nh * cot + nc;
      if (ngap[j]) continue;
      const [x, z] = toaDo(j);
      if (cao(x, z) > muc) continue;
      ngap[j] = 1;
      hangDoi.push(j);
    }
  }

  // Cạnh viền: mỗi mắt ngập là ô vuông nửa bước quanh nó; cạnh trong bị ô bên cạnh phát ngược chiều nên triệt tiêu.
  const n = buoc / 2;
  const canh = new Map<string, [Diem, Diem]>();
  const khoa = (p: Diem) => `${Math.round(p[0] * 100)}|${Math.round(p[1] * 100)}`;
  const them = (a: Diem, b: Diem) => { const nguoc = `${khoa(b)}>${khoa(a)}`; if (canh.has(nguoc)) { canh.delete(nguoc); return; } canh.set(`${khoa(a)}>${khoa(b)}`, [a, b]); };
  for (let i = 0; i < ngap.length; i += 1) {
    if (!ngap[i]) continue;
    const [x, z] = toaDo(i);
    const A: Diem = [tron(x - n), tron(z - n)]; const B: Diem = [tron(x + n), tron(z - n)];
    const C: Diem = [tron(x + n), tron(z + n)]; const D: Diem = [tron(x - n), tron(z + n)];
    them(A, B); them(B, C); them(C, D); them(D, A);
  }
  // `donGian` giữ hai ĐẦU của danh sách: để HỞ vòng (không lặp lại đỉnh đầu ở cuối) vì chuỗi đầu == cuối làm dây cung suy biến
  // (độ lệch mọi đỉnh = 0) -> cắt sạch thành 2 đỉnh. Cạnh khép vòng là ngầm định.
  const gon = (v: Diem[]): Diem[] => { const d = donGian(v, sai ?? buoc * 0.6); return d.length >= 3 ? d : v; };
  const vong = noiVong([...canh.values()]).map(gon).filter((v) => v.length >= 3);
  if (!vong.length) return null;
  vong.sort((a, b) => Math.abs(dienTichKyVong(b)) - Math.abs(dienTichKyVong(a)));
  const [ngoai, ...con] = vong;
  return {
    vong: dienTichKyVong(ngoai) < 0 ? [...ngoai].reverse() : ngoai,
    lo: con,
    soMat,
    dienTich: tron(soMat * buoc * buoc),
    muc: tron(muc),
    tran: bien || han,
    lyDo: bien ? 'bien' : han ? 'han' : null,
  };
};
