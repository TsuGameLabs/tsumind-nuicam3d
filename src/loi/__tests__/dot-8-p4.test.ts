/** Đợt 8 P4 - xe + động tác + dù: tăng tốc mọi thiết bị, đèn pha, xe khách thật, bò / nằm / lặn, dù xem trước, điểm đáp. */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { banKinhVongDap, muiTenRia } from '../dap-dat';
import { DONG_TAC, HE_SO_BO, datThan, laKieuDi, thoiDongTac } from '../dong-tac';
import { docNutLai } from '../../dieu-khien/dieu-khien';
import { nutNguCanh } from '../bo-tri-nut';
import { THONG_SO_DEN } from '../goi-xe';
import { KICH_XE } from '../phuong-tien';
import { HOAT_ANH_DOT_8 } from '../nhan-vat-that';

/** Tên hoạt ảnh trong một tệp .glb (đọc khối JSON). */
const hoatAnhGlb = (tep: string): string[] => {
  const b = readFileSync(tep);
  const dai = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + dai).toString('utf8')) as { animations?: Array<{ name: string }> };
  return (j.animations ?? []).map((a) => a.name);
};

describe('tăng tốc khi lái (Y19)', () => {
  it('cảm ứng: nút dưới thành "Tăng tốc"; bàn lái nút có nút Tăng tốc riêng (Ga không còn tự nhanh)', () => {
    expect(nutNguCanh({ lai: true, bay: false, du: false }).duoi).toBe('tang-toc');
    expect(docNutLai(new Set(['ga']))).toMatchObject({ doc: 1, chay: false });
    expect(docNutLai(new Set(['tang-toc']))).toMatchObject({ doc: 1, chay: true });
    expect(readFileSync('tham-quan.html', 'utf8')).toContain('data-lai="tang-toc"');
    expect(readFileSync('src/main.ts', 'utf8')).toContain('chay: dk.chay || tangTocCham');
  });
});

describe('đèn pha + xe (Y4, Y5)', () => {
  it('pha rộng hơn cos, sáng gấp > 4 lần; xe khách dài 6 m như xe 16 chỗ thật', () => {
    expect(THONG_SO_DEN.pha.goc).toBeGreaterThan(THONG_SO_DEN.cos.goc);
    expect(THONG_SO_DEN.pha.cuongDo).toBeGreaterThan(THONG_SO_DEN.cos.cuongDo * 4);
    expect(KICH_XE['xe-khach'].dai).toBe(6);
    expect(readFileSync('tools/blender/xe.py', 'utf8')).toContain('R, D = 2.0, 6.0');
  });
});

describe('bò / nằm / lặn (Y7)', () => {
  it('bò là KIỂU ĐI: không thôi khi bấm phím đi, chậm; nằm thì thôi', () => {
    expect(DONG_TAC.map((d) => d.ma)).toEqual(expect.arrayContaining(['bo', 'nam']));
    expect(laKieuDi('bo')).toBe(true);
    expect(laKieuDi('nam')).toBe(false);
    const di = { ngang: 0, doc: 1, nhay: false, truon: false, tuChay: false };
    expect(thoiDongTac(di, true)).toBe(false);
    expect(thoiDongTac(di, false)).toBe(true);
    expect(thoiDongTac({ ...di, nhay: true }, true)).toBe(true);
    expect(HE_SO_BO).toBeLessThan(0.4);
  });
  it('tư thế thân: nằm sấp úp mặt, bò chúi gần ngang và nâng hông', () => {
    expect(datThan('nam-sap', 1.7, 0).xoayX).toBeCloseTo(-Math.PI / 2);
    const b = datThan('bo', 1.7, 0);
    expect(b.xoayX).toBeLessThan(-1.2);
    expect(b.nangY).toBeGreaterThan(0.35);
  });
  it('tệp nhân vật có hoạt ảnh bò / nằm / lặn; Blender: bò tay chân ĐỐI, trườn chống khuỷu', () => {
    for (const g of ['nam', 'nu']) {
      const tep = readdirSync('public/models').find((f) => f.startsWith(`nhan-vat-${g}.`) && f.endsWith('.glb'))!;
      const ds = hoatAnhGlb(`public/models/${tep}`);
      for (const a of HOAT_ANH_DOT_8) expect(ds, `${g}: ${a}`).toContain(a);
    }
    const py = readFileSync('tools/blender/nhan-vat.py', 'utf8');
    expect(py).toContain("pha_chan = t + math.pi if dau == 1 else t       # chan doi dien cung pha voi tay");
    expect(py).toContain("tao_hanh_dong('truon', 28, truon_khuyu)");
    expect(readFileSync('src/main.ts', 'utf8')).toContain("else if (vl.dangBoi() && lanSau > 0.3) tt = 'lan';");
  });
});

describe('dù + mồ hôi (Y17, Y19)', () => {
  it('modal Nhân vật xem trước dù lơ lửng 1 m; động cơ đeo lưng ở sau lưng + nghiêng theo thân', () => {
    const m = readFileSync('src/main.ts', 'utf8');
    expect(m).toContain('if (xemDu) { nv.position.y += 1;');
    expect(m).toContain("for (const su of ['focus', 'input', 'click']) oDu.addEventListener(su, () => { xemDuNv = true; });");
    const du = readFileSync('src/the-gioi/du.ts', 'utf8');
    expect(du).toContain("nhom.rotation.x = Math.sin(tg * 0.9) * 0.025 + (loai === 'phan-luc' ? nghieng : 0);");
    expect(du).toContain('phanLuc.nhom.position.set(0, 1.2, 0.27);');
  });
  it('mồ hôi: không nhỏ giọt liên tục (6-12 giây một giọt), lau trán khi đứng', () => {
    const m = readFileSync('src/main.ts', 'utf8');
    expect(m).toContain('hoiMoHoi = 6 + Math.random() * 6;');
    expect(m).not.toContain('hoiMoHoi = 0.35 + Math.random() * 0.5;');
    expect(m).toContain("cuChiMetDang = lanMet % 2 === 0 ? 'lau-mo-hoi'");
  });
  it('mũi tên rìa màn hình: trong khung thì ẩn; ngoài khung ở rìa, đúng hướng; sau lưng thì lật', () => {
    expect(muiTenRia(0.2, 0.1, false, 800, 600).hien).toBe(false);
    const p = muiTenRia(3, 0, false, 800, 600);
    expect(p.hien).toBe(true);
    expect(p.x).toBeCloseTo(800 - 36);
    expect(p.y).toBeCloseTo(300);
    expect(p.goc).toBeCloseTo(0);
    const d = muiTenRia(0, -4, false, 800, 600);
    expect(d.y).toBeCloseTo(600 - 36);
    expect(d.goc).toBeCloseTo(Math.PI / 2);
    const s = muiTenRia(0.1, 0.1, true, 800, 600);
    expect(s.hien).toBe(true);
    expect(s.x).toBeLessThan(400);
    expect(banKinhVongDap(200)).toBeGreaterThan(banKinhVongDap(5));
  });
});
