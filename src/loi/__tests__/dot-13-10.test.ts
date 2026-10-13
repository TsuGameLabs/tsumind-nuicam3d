/** Phase 1 đợt 13/10/2026: đổi ngôn ngữ, dịch chuyển khi camera bay, ghi nhớ vị trí, điểm vào, bỏ nhà sàn, tông da người tự động. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bayToi, huongNhin } from '../camera';
import { CAC_MAU_NHA, sinhNhaVenDuong } from '../khu-dan-cu';
import { boThamSoNgonNgu, docNgonNgu } from '../ngon-ngu';
import { MAU_DA, SO_TONG_DA_TU_DONG } from '../nhan-vat';
import { KHOA_VI_TRI, chonDiemVao, diemMacDinh, docViTri, luuViTri, timTruSo } from '../vi-tri';

const khoGia = (dau: Record<string, string> = {}) => {
  const m = new Map(Object.entries(dau));
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
};

describe('đổi ngôn ngữ trong Cài đặt', () => {
  it('gỡ lang= khỏi URL, giữ các tham số khác - lựa chọn vừa lưu mới có hiệu lực sau khi mở lại', () => {
    expect(boThamSoNgonNgu('?lang=en')).toBe('');
    expect(boThamSoNgonNgu('?x=10&lang=en&z=-20')).toBe('?x=10&z=-20');
    expect(boThamSoNgonNgu('?lang=en&lang=vi&kiosk=1')).toBe('?kiosk=1');
    expect(boThamSoNgonNgu('')).toBe('');
    // Kịch bản lỗi: vào bằng ?lang=en, chọn Tiếng Việt (đã lưu 'vi'). Nạp lại NGUYÊN URL thì vẫn 'en'; gỡ tham số thì ra 'vi'.
    const kho = khoGia({ 'ban-do-3d.ngon-ngu': 'vi' });
    expect(docNgonNgu(kho, '?lang=en')).toBe('en');
    expect(docNgonNgu(kho, boThamSoNgonNgu('?lang=en'))).toBe('vi');
  });

  it('main.ts không còn nạp lại nguyên URL khi đổi ngôn ngữ', () => {
    const ma = readFileSync('src/main.ts', 'utf8');
    const doan = ma.slice(ma.indexOf("chonNgonNgu.addEventListener('change'"));
    expect(doan.slice(0, doan.indexOf('});'))).toContain('boThamSoNgonNgu(window.location.search)');
    expect(doan.slice(0, doan.indexOf('});'))).not.toContain('reload()');
  });
});

describe('dịch chuyển khi camera bay', () => {
  it('camera bay được đặt sao cho ĐIỂM ĐẾN nằm ngay trên hướng nhìn, cách 28 m', () => {
    const dich = { x: 500, y: 40, z: -300 };
    for (const [xoay, ngang] of [[0, 0.2], [Math.PI / 2, 0.5], [2.4, -0.3]]) {
      const c = bayToi(dich, xoay, ngang, () => -1000);
      const f = huongNhin(xoay, ngang);
      expect(c.x + f.x * 28).toBeCloseTo(dich.x, 6);
      expect(c.z + f.z * 28).toBeCloseTo(dich.z, 6);
      expect(c.y + f.y * 28).toBeCloseTo(dich.y + 1, 6);
    }
  });

  it('không chui xuống đất: thấp nhất là mặt đất + 2 m', () => {
    expect(bayToi({ x: 0, y: 10, z: 0 }, 0, -0.9, () => 60).y).toBe(62);
  });

  it('mọi lượt dịch chuyển của main.ts đi qua denNoi (không gọi vl.dichChuyen rải rác)', () => {
    const ma = readFileSync('src/main.ts', 'utf8');
    // Hai chỗ được phép: trong `denNoi`, và lượt đẩy ngược ở ranh giới (không phải dịch chuyển của người chơi).
    expect(ma.match(/vl\.dichChuyen\(/g)?.length).toBe(2);
    expect(ma).toMatch(/const denNoi = [\s\S]{0,200}vl\.dichChuyen\([\s\S]{0,200}viTriBay\.set\(/);
  });
});

describe('ghi nhớ vị trí', () => {
  it('lưu rồi đọc lại đúng; góc được đưa về (-pi, pi]', () => {
    const kho = khoGia();
    luuViTri(kho, { x: -1702.57, z: -984.64, huong: 7, xoay: -4, phuongTien: 'xe-may', camera: 'thu-nhat' });
    const v = docViTri(kho);
    expect(v).toMatchObject({ x: -1702.6, z: -984.6, phuongTien: 'xe-may', camera: 'thu-nhat' });
    expect(v!.huong).toBeCloseTo(7 - 2 * Math.PI, 2);
    expect(v!.xoay).toBeCloseTo(2 * Math.PI - 4, 2);
  });

  it('dữ liệu hỏng / bị sửa tay: toạ độ sai thì bỏ cả bản ghi, phần còn lại sai thì về mặc định', () => {
    for (const tho of ['', 'x', 'null', '[]', '{"x":"1","z":2}', '{"x":1}', '{"x":1e9,"z":0}', '{"x":null,"z":0}']) {
      expect(docViTri(khoGia({ [KHOA_VI_TRI]: tho }))).toBeNull();
    }
    expect(docViTri(khoGia({ [KHOA_VI_TRI]: '{"x":1,"z":2,"huong":"a","phuongTien":"tau-vu-tru","camera":"<script>"}' })))
      .toEqual({ x: 1, z: 2, huong: 0, xoay: 0, phuongTien: 'di-bo', camera: 'thu-ba' });
    expect(docViTri(null)).toBeNull();
    expect(docViTri({ getItem: () => { throw new Error('rieng tu'); } })).toBeNull();
  });

  it('không ghi toạ độ không hữu hạn', () => {
    const kho = khoGia();
    luuViTri(kho, { x: Number.NaN, z: 0, huong: 0, xoay: 0, phuongTien: 'di-bo', camera: 'thu-ba' });
    expect(kho.m.size).toBe(0);
  });
});

describe('điểm vào', () => {
  const trongXa = (x: number, z: number) => Math.abs(x) < 1000 && Math.abs(z) < 1000;
  const moc = { truSo: { x: 100, z: 50 }, cong: { x: -300, z: 0 }, tam: [0, 0] as [number, number] };

  it('thứ tự: liên kết chia sẻ -> vị trí đã lưu -> trụ sở UBND -> cổng khu du lịch -> tâm xã', () => {
    const du = { lienKet: { x: 5, z: 6 }, daLuu: { x: 7, z: 8 }, ...moc };
    expect(chonDiemVao(du, trongXa)).toEqual({ x: 5, z: 6, nguon: 'lien-ket' });
    expect(chonDiemVao({ ...du, lienKet: null }, trongXa)).toEqual({ x: 7, z: 8, nguon: 'da-luu' });
    expect(chonDiemVao({ ...du, lienKet: null, daLuu: null }, trongXa)).toEqual({ x: 112, z: 50, nguon: 'tru-so' });
    expect(chonDiemVao({ ...du, lienKet: null, daLuu: null, truSo: null }, trongXa)).toEqual({ x: -288, z: 0, nguon: 'cong' });
    expect(chonDiemVao({ lienKet: null, daLuu: null, truSo: null, cong: null, tam: [3, 4] }, trongXa)).toEqual({ x: 3, z: 4, nguon: 'tam' });
  });

  it('ứng viên nằm NGOÀI xã bị bỏ qua (URL / localStorage không tin được)', () => {
    expect(chonDiemVao({ lienKet: { x: 5000, z: 0 }, daLuu: { x: 0, z: -5000 }, ...moc }, trongXa).nguon).toBe('tru-so');
    expect(chonDiemVao({ lienKet: { x: 5000, z: 0 }, daLuu: { x: 7, z: 8 }, ...moc }, trongXa).nguon).toBe('da-luu');
    // Mốc sát ranh giới: chỗ lệch 12 m ra ngoài xã thì đứng ngay tại mốc.
    expect(diemMacDinh({ ...moc, truSo: { x: 995, z: 0 } }, trongXa)).toEqual({ x: 995, z: 0, nguon: 'tru-so' });
  });

  it('tìm trụ sở UBND theo tên: có dấu / không dấu / viết đầy đủ; ưu tiên "xã Núi Cấm", không khớp nhầm', () => {
    const ds = (...ten: string[]) => ten.map((t) => ({ ten: t }));
    expect(timTruSo(ds('Chùa Vạn Linh', 'UBND xã Núi Cấm', 'KDL Lâm Viên Núi Cấm'))?.ten).toBe('UBND xã Núi Cấm');
    expect(timTruSo(ds('Uỷ ban nhân dân xã Núi Cấm'))?.ten).toBe('Uỷ ban nhân dân xã Núi Cấm');
    expect(timTruSo(ds('Ủy ban nhân dân xã Núi Cấm'))?.ten).toBe('Ủy ban nhân dân xã Núi Cấm');
    expect(timTruSo(ds('Bộ phận Một cửa - UBND xã Núi Cấm', 'Ban ấp Vồ Đầu (UBND)', 'UBND xã Núi Cấm'))?.ten).toBe('UBND xã Núi Cấm');
    expect(timTruSo(ds('Chùa Phật Lớn', 'Clubnd', 'Vồ Bồ Hong'))).toBeNull();
    expect(timTruSo([])).toBeNull();
  });

  it('dữ liệu máy chủ đang chạy (ảnh chụp 13/10/2026) có trụ sở UBND', () => {
    const tep = 'src/loi/__tests__/du-lieu/ban-do-3d-public-13-10.json';
    expect(timTruSo((JSON.parse(readFileSync(tep, 'utf8')) as { data: Array<{ ten: string }> }).data)?.ten).toBe('UBND xã Núi Cấm');
  });
});

describe('bỏ nhà sàn', () => {
  it('không còn trong bộ nhà mẫu, không còn tệp mô hình, kịch bản Blender không dựng nữa', () => {
    expect(CAC_MAU_NHA).toEqual(['nha-pho', 'nha-cap-4', 'nha-ton', 'quan']);
    expect(existsSync('public/models/nha-san.glb')).toBe(false);
    for (const m of CAC_MAU_NHA) expect(existsSync(`public/models/${m}.glb`)).toBe(true);
    expect(readFileSync('tools/blender/nha.py', 'utf8')).not.toMatch(/nha[-_]san/);
  });

  it('khu dân cư chỉ sinh các mẫu còn lại, trên cả đường lớn lẫn đường nhỏ', () => {
    const a = sinhNhaVenDuong({
      duong: [{ rong: 6, diem: [[0, 0], [3000, 0]] }, { rong: 4, diem: [[0, 400], [3000, 400]] }],
      trongXa: () => true, trongNuoc: () => false, doc: () => 2, xayDung: () => true, tranh: [],
    }, 900);
    const mau = new Set(a.map((n) => n.mau));
    expect([...mau].sort()).toEqual([...CAC_MAU_NHA].sort());
  });
});

describe('tông da', () => {
  const sang = (hex: string) => [1, 3, 5].reduce((s, i) => s + parseInt(hex.slice(i, i + 2), 16), 0) / 3;

  it('bảng xếp từ sáng tới sẫm; tông thứ hai (màu gốc của ảnh chất liệu) giữ nguyên', () => {
    expect(MAU_DA).toHaveLength(5);
    expect(MAU_DA[1]).toBe('#e8b98f');
    for (let i = 1; i < MAU_DA.length; i += 1) expect(sang(MAU_DA[i])).toBeLessThan(sang(MAU_DA[i - 1]));
  });

  it('người tự động chỉ dùng ba tông đầu', () => {
    expect(SO_TONG_DA_TU_DONG).toBe(3);
    expect(readFileSync('src/the-gioi/nguoi-qua-lai.ts', 'utf8')).toContain('da: Math.floor(h(4) * SO_TONG_DA_TU_DONG)');
  });
});
