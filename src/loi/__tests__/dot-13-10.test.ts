/** Phase 1 đợt 13/10/2026: đổi ngôn ngữ, dịch chuyển khi camera bay, ghi nhớ vị trí, điểm vào, bỏ nhà sàn, tông da người tự động. */
import { existsSync, readFileSync } from 'node:fs';
import { Matrix4, Quaternion, Vector3 } from 'three';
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

describe('Phase 3 - nhân vật: khung xương khớp lưới, trang phục Khmer giản lược, cử chỉ', () => {
  /** Đọc phần JSON của một tệp .glb (12 byte đầu tệp + 8 byte đầu khối, rồi tới JSON). */
  interface Glb {
    nodes: Array<{ name?: string; translation?: [number, number, number]; rotation?: [number, number, number, number]; scale?: [number, number, number]; mesh?: number; children?: number[] }>;
    animations: Array<{ name: string }>;
    meshes: Array<{ name: string; primitives: Array<{ attributes: { POSITION: number } }> }>;
    accessors: Array<{ min?: number[]; max?: number[] }>;
  }
  const docGlb = (duong: string): Glb => {
    const b = readFileSync(duong);
    return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as Glb;
  };
  /** Tên là tên NÚT mang lưới (bản đồ bật / tắt theo tên nút - tên lưới bên trong là tên tài nguyên gốc của MakeHuman). */
  const nutLuoi = (t: Glb) => t.nodes.filter((n) => n.mesh !== undefined);

  it.each(['nu', 'nam'])('tệp nhân vật %s có đủ lưới và hoạt ảnh mà bản đồ gọi tên', async (g) => {
    const { CU_CHI } = await import('../nhan-vat-that');
    const t = docGlb(`public/models/nhan-vat-${g}.glb`);
    const luoi = nutLuoi(t).map((n) => n.name ?? '');
    for (const ten of ['than', 'mat', 'giay', 'quan', 'ao-ngan-tay', 'ao-dai-tay', 'ta-ao-dai', 'xa-rong', 'khan-krama', 'toc-ngan', 'toc-dai', 'toc-bui', 'toc-duoi-ngua']) {
      expect(luoi, ten).toContain(ten);
    }
    expect(t.animations.map((a) => a.name).sort()).toEqual(['boi', 'chay', 'di', 'dung', 'ngoi', 'voi', ...CU_CHI].sort());
  });

  it.each(['nu', 'nam'])('khung xương %s KHỚP lưới thân: khớp vai nằm dưới cằm, đỉnh đầu của xương không vượt đỉnh đầu của lưới', (g) => {
    // Trước 13/10 khung xương là cỡ người mặc định 1,67 m gắn vào lưới thấp hơn ~12%: khớp vai ngang tầm mắt - gốc rễ của "tay cong".
    const t = docGlb(`public/models/nhan-vat-${g}.glb`);
    const than = t.meshes[nutLuoi(t).find((n) => n.name === 'than')!.mesh!];
    const caoLuoi = Math.max(...than.primitives.map((p) => t.accessors[p.attributes.POSITION].max![1]));
    // Độ cao tuyệt đối của một xương: nhân dồn ma trận của nó và mọi nút cha (xương có phép quay nên không cộng thẳng được).
    const cha = new Map<number, number>();
    t.nodes.forEach((n, i) => n.children?.forEach((c) => cha.set(c, i)));
    const maTran = (i: number): Matrix4 => {
      const n = t.nodes[i];
      const m = new Matrix4().compose(
        new Vector3(...(n.translation ?? [0, 0, 0])), new Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new Vector3(...(n.scale ?? [1, 1, 1])),
      );
      const c = cha.get(i);
      return c === undefined ? m : maTran(c).multiply(m);
    };
    const cao = (ten: string) => new Vector3().setFromMatrixPosition(maTran(t.nodes.findIndex((n) => n.name === ten))).y;
    expect(caoLuoi).toBeGreaterThan(1.35);
    expect(cao('head')).toBeLessThan(caoLuoi - 0.12);
    expect(cao('upperarm_l')).toBeGreaterThan(caoLuoi * 0.74);
    expect(cao('upperarm_l')).toBeLessThan(caoLuoi * 0.86);
    expect(cao('calf_l')).toBeGreaterThan(caoLuoi * 0.24);
    expect(cao('calf_l')).toBeLessThan(caoLuoi * 0.34);
  });

  it('bộ Khmer: áo tay dài + xà rông + khăn krama, KHÔNG quần; các bộ khác vẫn có quần và không có xà rông', async () => {
    const { luoiHien, mauXaRong, mauQuan } = await import('../nhan-vat-that');
    const k = luoiHien({ toc: 'bui', trangPhuc: 'khmer' });
    expect([...k.bat].sort()).toEqual(['ao-dai-tay', 'giay', 'khan-krama', 'mat', 'than', 'toc-bui', 'xa-rong']);
    for (const tp of ['du-khach', 'trekking', 'ao-ba-ba', 'ao-dai'] as const) {
      const b = luoiHien({ toc: 'ngan', trangPhuc: tp }).bat;
      expect(b.has('quan') && !b.has('xa-rong') && !b.has('khan-krama'), tp).toBe(true);
    }
    for (const ten of k.bat) expect(k.tatCa.has(ten), ten).toBe(true);
    // Màu TRẦM: xà rông tối hơn hẳn màu người chơi chọn; đầu vào hỏng về màu mặc định.
    expect(mauXaRong('#c2410c')).toBe('#6b2407');
    expect(mauXaRong('đỏ')).toBe(mauQuan('khmer'));
  });

  it('người tự động: khoảng một phần năm mặc trang phục Khmer; tỉ lệ cộng lại đúng 1; chuẩn hoá nhận bộ mới', async () => {
    const { TI_LE_TRANG_PHUC, trangPhucTuDong, chuanHoa, NHAN_TRANG_PHUC } = await import('../nhan-vat');
    expect(TI_LE_TRANG_PHUC.reduce((s, [, tl]) => s + tl, 0)).toBeCloseTo(1, 9);
    const dem = new Map<string, number>();
    for (let i = 0; i < 1000; i += 1) { const tp = trangPhucTuDong(i / 1000); dem.set(tp, (dem.get(tp) ?? 0) + 1); }
    expect(dem.get('khmer')).toBe(200);
    expect([...dem.keys()].sort()).toEqual(Object.keys(NHAN_TRANG_PHUC).sort());
    expect(trangPhucTuDong(0.999999)).toBe('khmer');
    expect(chuanHoa({ trangPhuc: 'khmer' }).trangPhuc).toBe('khmer');
    expect(NHAN_TRANG_PHUC.khmer).toContain('minh hoạ');
  });

  it('cử chỉ nào cũng có thời lượng', async () => {
    const { CU_CHI, DAI_CU_CHI } = await import('../nhan-vat-that');
    for (const c of CU_CHI) expect(DAI_CU_CHI[c]).toBeGreaterThan(0.5);
  });
});

describe('Phase 4 - phương tiện: bảy mô hình xe, mốc tay lái / yên / chỗ để chân, IK hai xương', () => {
  const docNut = (ten: string) => {
    const b = readFileSync(`public/models/${ten}.glb`);
    const t = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as { nodes: Array<{ name?: string; mesh?: number; translation?: [number, number, number] }> };
    return new Map(t.nodes.map((n) => [n.name ?? '', n]));
  };

  it('mỗi loại xe có tệp .glb với lưới sơn + lưới còn lại và đủ mốc cho người lái', async () => {
    const { CAC_LOAI_XE, coBanDap, NHAN_PT, HE_SO_TOC, KICH_XE } = await import('../phuong-tien');
    expect(CAC_LOAI_XE).toEqual(['xe-dap', 'xe-dap-dien', 'xe-may', 'xe-may-dien', 'o-to', 'xe-dien', 'xe-khach']);
    for (const loai of CAC_LOAI_XE) {
      const nut = docNut(loai);
      expect(nut.get('son')?.mesh, `${loai}: son`).toBeTypeOf('number');
      expect(nut.get('khac')?.mesh, `${loai}: khac`).toBeTypeOf('number');
      for (const moc of ['yen', 'tay-trai', 'tay-phai', 'chan-trai', 'chan-phai']) expect(nut.get(moc)?.translation, `${loai}: ${moc}`).toHaveLength(3);
      expect(Boolean(nut.get('ban-dap')), `${loai}: ban-dap`).toBe(coBanDap(loai));
      // Tệp gốc: +X là bên TRÁI của xe, +Y lên, đầu xe +Z. Tay trái ở bên trái tay phải; tay lái ở TRƯỚC và CAO hơn yên; chân thấp hơn yên.
      const [yen, tt, tp, ct] = ['yen', 'tay-trai', 'tay-phai', 'chan-trai'].map((m) => nut.get(m)!.translation!);
      expect(tt[0]).toBeGreaterThan(tp[0]);
      expect(tt[2]).toBeGreaterThan(yen[2] + 0.3);
      expect(tt[1]).toBeGreaterThan(yen[1]);
      expect(ct[1]).toBeLessThan(yen[1] - 0.15);
      // Tay lái trong tầm với: vai cao hơn xương chậu ~0,45 m, tay dài ~0,5 m.
      expect(Math.hypot(tt[1] - (yen[1] + 0.45), tt[2] - yen[2])).toBeLessThan(0.72);
      expect(NHAN_PT[loai]).toBeTruthy();
      expect(HE_SO_TOC[loai]).toBeGreaterThan(1);
      expect(KICH_XE[loai].dai).toBeGreaterThan(KICH_XE[loai].rong);
    }
  });

  it('người lái ô tô, xe điện, xe khách ngồi bên TRÁI xe', () => {
    for (const loai of ['o-to', 'xe-dien', 'xe-khach']) expect(docNut(loai).get('yen')!.translation![0]).toBeGreaterThan(0.3);
    for (const loai of ['xe-dap', 'xe-may']) expect(docNut(loai).get('yen')!.translation![0]).toBeCloseTo(0, 5);
  });

  it('IK: khớp giữa cách gốc đúng a, cách đích đúng b, lệch về phía cực; đích ngoài tầm thì duỗi thẳng tới giới hạn', async () => {
    const { viTriKhopGiua } = await import('../ik');
    const goc = new Vector3(0, 1.4, 0);
    const dich = new Vector3(0, 1.1, -0.4);
    const { khop, dau } = viTriKhopGiua(goc, dich, 0.28, 0.26, new Vector3(0, -1, 0.3));
    expect(khop.distanceTo(goc)).toBeCloseTo(0.28, 5);
    expect(khop.distanceTo(dich)).toBeCloseTo(0.26, 5);
    expect(dau.distanceTo(dich)).toBeLessThan(1e-6);
    // Khuỷu nằm DƯỚI đường vai - tay nắm (cực chĩa xuống).
    expect(khop.y).toBeLessThan(goc.y + (dich.y - goc.y) * (khop.distanceTo(goc) / goc.distanceTo(dich)));
    const xa = viTriKhopGiua(goc, new Vector3(0, 1.4, -2), 0.28, 0.26, new Vector3(0, -1, 0));
    expect(xa.dau.distanceTo(goc)).toBeCloseTo(0.54, 3);
    expect(xa.khop.distanceTo(goc)).toBeCloseTo(0.28, 5);
    // Đích trùng gốc: không chia cho 0, vẫn ra điểm hữu hạn.
    const trung = viTriKhopGiua(goc, goc.clone(), 0.28, 0.26, new Vector3(0, -1, 0));
    expect(Number.isFinite(trung.khop.x + trung.khop.y + trung.khop.z)).toBe(true);
  });

  it('IK trên chuỗi xương thật: bàn tay chạm đích dù xương cha đã quay và co giãn', async () => {
    const { Bone, Group } = await import('three');
    const { ikHaiXuong } = await import('../ik');
    const goc = new Group();
    goc.position.set(3, 0.5, -2);
    goc.rotation.set(0.2, 1.1, -0.1);
    goc.scale.set(1.1, 1.05, 1.1);
    const [vai, khuyu, ban] = [new Bone(), new Bone(), new Bone()];
    vai.position.set(0.17, 1.33, 0);
    vai.rotation.z = -0.7;
    khuyu.position.set(0, 0.26, 0);
    khuyu.rotation.x = 0.3;
    ban.position.set(0, 0.24, 0);
    goc.add(vai);
    vai.add(khuyu);
    khuyu.add(ban);
    goc.updateMatrixWorld(true);
    const dich = goc.localToWorld(new Vector3(0.24, 1.02, -0.4));
    ikHaiXuong(vai, khuyu, ban, dich, new Vector3(0, -1, 0));
    goc.updateMatrixWorld(true);
    expect(ban.getWorldPosition(new Vector3()).distanceTo(dich)).toBeLessThan(0.02);
  });

  it('xe tự động: đường hẹp không có ô tô / xe khách; màu và loại tất định theo số ngẫu nhiên', async () => {
    const { loaiXeTuDong, mauXeTuDong, MAU_SON, laHaiBanh } = await import('../phuong-tien');
    const hep = new Set<string>();
    const rong = new Set<string>();
    for (let i = 0; i < 200; i += 1) { hep.add(loaiXeTuDong(i / 200, 3.5)); rong.add(loaiXeTuDong(i / 200, 7)); }
    expect([...hep].every((l) => laHaiBanh(l as 'xe-may'))).toBe(true);
    expect(rong.size).toBe(7);
    expect(loaiXeTuDong(0.999999, 7)).toBe('xe-khach');
    expect(mauXeTuDong('xe-may', 0)).toBe(MAU_SON[0]);
    expect(mauXeTuDong('xe-may', 0.9999)).toBe(MAU_SON[MAU_SON.length - 1]);
    expect(mauXeTuDong('xe-may', 0.31)).toBe(mauXeTuDong('xe-may', 0.31));
  });
});
