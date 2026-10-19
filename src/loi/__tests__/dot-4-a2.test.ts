/** Đợt 4, Phase A2: bố trí nút cảm ứng, nút theo ngữ cảnh, làm gọn giao diện. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CAC_NUT, KHOA_BO_TRI, NHAN_NUT, NHAN_VIEC, docBoTri, doiNut, huongMan, kepViTri, kieuNut, luuBoTri, nutNguCanh } from '../bo-tri-nut';
import { TU_DIEN_EN } from '../tu-dien-en';

const kho = (dl: Record<string, string> = {}) => ({ getItem: (k: string) => dl[k] ?? null, setItem: (k: string, v: string) => { dl[k] = v; }, dl });

describe('bố trí nút cảm ứng', () => {
  it('kẹp vị trí trong màn, cỡ 0,6-1,6, độ mờ 0,3-1; giá trị hỏng không lọt', () => {
    expect(kepViTri({ cx: -1, cy: 2, co: 9, mo: 0 })).toEqual({ cx: 0.03, cy: 0.97, co: 1.6, mo: 0.3 });
    expect(kepViTri({ cx: NaN, cy: 0.5, co: 1, mo: 1 }).cx).toBe(0.03);
  });
  it('lưu rồi đọc lại đúng; màn ngang và dọc riêng; dữ liệu hỏng -> hồ sơ trống', () => {
    const k = kho();
    luuBoTri(k, { v: 1, ngang: { can: { cx: 0.4, cy: 0.7, co: 1.2, mo: 0.8 } }, doc: {} });
    expect(docBoTri(k).ngang.can).toEqual({ cx: 0.4, cy: 0.7, co: 1.2, mo: 0.8 });
    expect(docBoTri(k).doc).toEqual({});
    expect(docBoTri(kho({ [KHOA_BO_TRI]: '{hỏng' }))).toEqual({ v: 1, ngang: {}, doc: {} });
    expect(docBoTri(kho({ [KHOA_BO_TRI]: JSON.stringify({ v: 1, ngang: { can: { cx: 'x' }, la: {} } }) })).ngang).toEqual({});
    expect(docBoTri(null)).toEqual({ v: 1, ngang: {}, doc: {} });
  });
  it('kéo: độ dời px đổi thành tỉ lệ vùng chơi', () => {
    const v = doiNut({ cx: 0.1, cy: 0.8, co: 1, mo: 1 }, 422, -39, 844, 390);
    expect(v.cx).toBeCloseTo(0.6);
    expect(v.cy).toBeCloseTo(0.7);
  });
  it('kiểu CSS: tâm nút tại điểm lưu, phóng theo cỡ', () => {
    expect(kieuNut({ cx: 0.5, cy: 0.25, co: 1.3, mo: 0.6 })).toEqual({ left: '50.00%', top: '25.00%', right: 'auto', bottom: 'auto', transform: 'translate(-50%, -50%) scale(1.30)', opacity: '0.60' });
  });
  it('hướng màn theo vùng chơi', () => {
    expect(huongMan(844, 390)).toBe('ngang');
    expect(huongMan(390, 844)).toBe('doc');
  });
});

describe('nút theo ngữ cảnh', () => {
  it('bay tự do: Thả dù + Đáp đất ngay; treo dù: chỉ Đáp đất ngay; lái: Đèn (từ A5); đi bộ: Chạy + Nhảy', () => {
    expect(nutNguCanh({ lai: false, bay: true, du: false })).toEqual({ tren: 'tha-du', duoi: 'dap-dat' });
    expect(nutNguCanh({ lai: false, bay: false, du: true })).toEqual({ tren: null, duoi: 'dap-dat' });
    expect(nutNguCanh({ lai: true, bay: false, du: false })).toEqual({ tren: 'den', duoi: 'tang-toc' });
    expect(nutNguCanh({ lai: false, bay: false, du: false })).toEqual({ tren: 'chay', duoi: 'nhay' });
  });
  it('mọi nhãn có bản dịch', () => {
    const thieu = [...Object.values(NHAN_VIEC), ...CAC_NUT.map((m) => NHAN_NUT[m])].filter((x) => !(x in TU_DIEN_EN));
    expect(thieu).toEqual([]);
  });
});

describe('HTML + CSS', () => {
  const html = readFileSync('tham-quan.html', 'utf8');
  const css = readFileSync('src/tham-quan.css', 'utf8');
  it('thẻ Nút cảm ứng có nút chỉnh + khôi phục + hình minh họa; thẻ Giao diện có ô làm gọn', () => {
    for (const id of ['mo-chinh-nut', 'khoi-phuc-nut', 'minh-hoa-nut', 'lam-gon']) expect(html, id).toContain(`id="${id}"`);
  });
  it('làm gọn: hai nút ≡ trái / phải có aria-expanded', () => {
    expect(html).toMatch(/id="gon-trai"[^>]*aria-expanded="false"/);
    expect(html).toMatch(/id="gon-phai"[^>]*aria-expanded="false"/);
    expect(css).toContain('#vung.lam-gon:not(.mo-trai) #thanh-duoi > :not(#gon-trai)');
    expect(css).toContain('#vung.lam-gon:not(.mo-phai) #thanh-tren > :not(#gon-phai)');
  });
  it('cụm nút lái là KHỐI định vị được (kéo cả cụm), #ban-lai phủ cả vùng chơi', () => {
    expect(css).toMatch(/\.ban-lai-trai \{ position: absolute;/);
    expect(css).toMatch(/\.ban-lai-phai \{ position: absolute;/);
    expect(css).toContain('#vung.cham.dang-lai.lai-nut #ban-lai { display: block; position: absolute; inset: 0;');
  });
});
