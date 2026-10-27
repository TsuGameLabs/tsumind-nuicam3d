/**
 * Hàm THUẦN của ribbon kiểu Office (kế hoạch E1b, 27/10/2026) - không DOM, test ở `src/loi/__tests__/ribbon-xep.test.ts`.
 *   xepRibbon - THU GỌN THÍCH ỨNG thay cuộn ngang: mỗi nhóm có bề rộng đo ở 4 mức (0 đủ: nút lớn có nhãn dưới; 1 nhỏ: nút lớn thành
 *               nút nhỏ; 2 chỉ biểu tượng; 3 MỘT nút nhóm sổ ra cả nhóm). Hạ lần lượt từng mức, trong mỗi mức theo `uuTien` nhỏ trước
 *               (bằng nhau thì nhóm bên phải trước, như Office), bỏ bước làm nhóm rộng ra, dừng ngay khi vừa khung. Khung hẹp hơn -> mức
 *               mỗi nhóm không giảm.
 *   ganKeyTip - chữ KeyTips (Alt) cho một dãy nhãn: một chữ cái không dấu (đầu từ trước, rồi các chữ khác), hết chữ thì `Y1`..`Y9`, `YA`...
 *               (chữ Y dành riêng cho mã hai ký tự, như Office) - luôn khác nhau và không mã nào là tiền tố của mã khác.
 */
export interface NhomDo {
  uuTien: number;
  /** Bề rộng (px) ở mức 0..3. */
  rong: readonly number[];
}

export const MUC_TOI_DA = 3;

export const xepRibbon = (rongKhung: number, nhom: readonly NhomDo[]): number[] => {
  const muc = nhom.map(() => 0);
  let tong = nhom.reduce((s, g) => s + (g.rong[0] ?? 0), 0);
  if (tong <= rongKhung) return muc;
  const thuTu = nhom.map((g, i) => ({ u: g.uuTien, i })).sort((a, b) => a.u - b.u || b.i - a.i).map((x) => x.i);
  for (let m = 1; m <= MUC_TOI_DA; m += 1) {
    for (const i of thuTu) {
      const r = nhom[i].rong;
      const cu = r[muc[i]] ?? 0;
      const moi = r[m] ?? cu;
      // Mức sau RỘNG hơn (một nút lớn nhãn dài thành nút nhỏ nằm ngang) thì bỏ bước này, giữ mức đang có.
      if (moi > cu) continue;
      muc[i] = m;
      tong += moi - cu;
      if (tong <= rongKhung) return muc;
    }
  }
  return muc;
};

const boDau = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toUpperCase();

const SAU_Y = '123456789ABCDEFGHIJKLMNOPQRSTUVWXZ';

export const ganKeyTip = (nhan: readonly string[], daDung: readonly string[] = []): string[] => {
  const dung = new Set(daDung.map((x) => x.toUpperCase()));
  dung.add('Y');
  let du = 0;
  return nhan.map((x) => {
    const chu = boDau(x).replace(/[^A-Z0-9 ]/g, ' ');
    const tu = chu.split(/\s+/).filter(Boolean);
    const ung = [...tu.map((w) => w[0]), ...chu.replace(/\s+/g, '')];
    const c = ung.find((k) => !dung.has(k));
    if (c) { dung.add(c); return c; }
    while (dung.has(`Y${SAU_Y[du]}`)) du += 1;
    const ma = `Y${SAU_Y[du] ?? '?'}`;
    dung.add(ma); du += 1;
    return ma;
  });
};
