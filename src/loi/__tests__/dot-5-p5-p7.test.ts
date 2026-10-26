import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEN_THAT, chonDenGan, huongCanRaDuong, tamVungSang, thongSoDenDuong } from '../den-duong';
import { datDoc } from '../cap-treo';
import { diemMatBang, luiKhoiDuong } from '../cong-trinh';

describe('Đợt 5 P5 - đèn đường', () => {
  it('cần đèn quay RA lòng đường: đầu cần gần tim đường hơn chân cột', () => {
    // Đường thẳng theo trục X tại z = 0, rộng 8 m.
    for (const p0 of datDoc([[0, 0], [200, 0]], 32, 4.6, true)) {
      const h = huongCanRaDuong(p0.huong);
      const t = tamVungSang(p0.x, p0.z, h, 1.55);
      expect(Math.abs(t.z)).toBeLessThan(Math.abs(p0.z));
    }
  });
  it('cột cao theo bề rộng đường; cột cao thì vùng sáng rộng hơn', () => {
    const [a, b, c] = [thongSoDenDuong(4), thongSoDenDuong(7), thongSoDenDuong(12)];
    expect([a.cao, b.cao, c.cao]).toEqual([8, 10, 12]);
    expect(c.banKinh).toBeGreaterThan(b.banKinh);
    expect(b.banKinh).toBeGreaterThan(a.banKinh);
    expect(c.can).toBeGreaterThan(a.can);
  });
  it('đèn chiếu thật: n đèn gần nhất trong bán kính; Thấp không có', () => {
    expect(chonDenGan([{ x: 50, z: 0 }, { x: 5, z: 0 }, { x: 20, z: 0 }, { x: 500, z: 0 }], 0, 0, 2, 100)).toEqual([1, 2]);
    expect(DEN_THAT.thap.so).toBe(0);
    expect(DEN_THAT.cao.bong).toBe(true);
  });
  it('bóng mặt trời: normalBias theo cỡ điểm ảnh, không còn 0,6 m cố định', () => {
    const m = readFileSync('src/the-gioi/mat-troi.ts', 'utf8');
    expect(m).not.toContain('normalBias = 0.6');
    expect(m).toContain('matTroi.shadow.normalBias = o * (1 + 2.5 * (1 - sinCao));');
  });
});

describe('Đợt 5 P5 - không lấn đường', () => {
  it('mặt bằng lưới 5 x 5 phủ cả giữa cạnh', () => {
    const ds = diemMatBang(0, 0, 0, 10, 4);
    expect(ds).toHaveLength(25);
    expect(ds.some(([x, z]) => x === 0 && Math.abs(z - 2) < 1e-9)).toBe(true);
  });
  it('công trình lấn đường bị dời ra ngoài dải đường + hè', () => {
    // Đường dọc trục X tại z = 0, dải đường + hè rộng 14 m (nửa 7 m). Công trình 20 x 20 tâm ở z = 8 lấn 9 m.
    const lan = (x: number, z: number) => (Math.abs(z) < 7 ? { sau: 7 - Math.abs(z), x, z: 0 } : null);
    const r = luiKhoiDuong({ x: 0, z: 8, huong: 0 }, 20, 20, lan);
    expect(r.z - 10).toBeGreaterThanOrEqual(7);
    expect(diemMatBang(r.x, r.z, 0, 20, 20).every(([x, z]) => lan(x, z) === null)).toBe(true);
  });
  it('main: quét lấn đường + dời công trình + lọc khối OSM đè làn xe', () => {
    const m = (readFileSync('src/main.ts', 'utf8') + readFileSync('src/the-gioi/dung-the-gioi.ts', 'utf8')) /* P2: thế giới tĩnh tách sang dung-the-gioi.ts */;
    expect(m).toContain('(window as any).__quetLanDuong = () => {');
    // Đợt 7: đặt + dời công trình tách thành `datCongTrinh` (dùng chung với studio) - main gọi nó, nó gọi luiKhoiDuong.
    expect(m).toContain('datCongTrinh(poiGoc, dlDuong.duong, (x, z) => trongXa(ranh, x, z), lanDuong)');
    expect(readFileSync('src/loi/cong-trinh.ts', 'utf8')).toContain('luiKhoiDuong(c, k.rong, k.sau, lanDuong)');
    expect(m).toContain('!n.vong.some(([x, z]) => matDuong.trongLong(x, z))');
  });
});

describe('Đợt 5 P6 - giao diện', () => {
  const m = (readFileSync('src/main.ts', 'utf8') + readFileSync('src/the-gioi/dung-the-gioi.ts', 'utf8')) /* P2: thế giới tĩnh tách sang dung-the-gioi.ts */;
  const css = readFileSync('src/tham-quan.css', 'utf8');
  it('bảng tên địa danh cố định hướng ra đường', () => {
    expect(m).toContain('bangTenDd.capNhat(nv.position, poiBang, caoMat, huongBangTen);');
    expect(readFileSync('src/the-gioi/ha-tang.ts', 'utf8')).toContain('b.g.rotation.y = o.q.h ?? (huong ? huong(o.q) :');
  });
  it('tên địa danh luôn ở cột giữa phía trên (đợt 8 P1 thay cách dời bảng theo màn hẹp)', () => {
    const html = readFileSync('tham-quan.html', 'utf8');
    expect(html.indexOf('<section id="dia-danh"')).toBeGreaterThan(html.indexOf('<div id="cot-giua">'));
    expect(html.indexOf('<section id="dia-danh"')).toBeLessThan(html.indexOf('<div id="cot-phai">'));
  });
  it('khung hội thoại có nền, viền, bóng', () => {
    expect(css).toMatch(/#hoi-thoai \{[^}]*background:[^}]*border:[^}]*box-shadow:/);
  });
  it('hình minh họa nút cảm ứng vẽ theo kiểu lái', () => {
    expect(m).toContain("const kieuNut = chonKieuLai.value === 'nut';");
    expect(m).toContain('veMinhHoaTre();');
  });
});

describe('Đợt 5 P7 - checkin + album', () => {
  const m = (readFileSync('src/main.ts', 'utf8') + readFileSync('src/the-gioi/dung-the-gioi.ts', 'utf8')) /* P2: thế giới tĩnh tách sang dung-the-gioi.ts */;
  const html = readFileSync('tham-quan.html', 'utf8');
  it('chớp đèn trước, ảnh góc thứ nhất', () => {
    expect(m).toContain('flashCon = 0.16; loeManHinh();');
    expect(m).toContain('ve.render(canh, mayAnh);');
  });
  it('Album: nút Xem mở hộp có X đóng + Tải về', () => {
    expect(m).toContain("tai.textContent = t('Xem');");
    expect(html).toContain('id="xem-anh-dong"');
    expect(html).toContain('id="xem-anh-tai"');
  });
});
