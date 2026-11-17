import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { LUOT, TOC_DI_TD, doBanDoDi, lechDongHo, ngauNhienTd, nguoiDuocNhin, trangThaiTai, type TrangThaiTd } from '../npc-tat-dinh';
import { TAM_XIN, aiChoXin, gheKhach, maChuXe, ptDiCung, viTriGhe, xuLyXin } from '../di-cung';
import { kiemTin } from '../../../workers/phong/src/loc';
import { khoangGui } from '../dong-bo';
import { nguonGame } from './nguon-game';

const ra = (): TrangThaiTd => ({ x: 0, z: 0, huong: 0, viec: 'dung', da: 0 });
const moiNoi = () => true;

describe('Đợt 9 Q5 - Y16 người tự động tất định', () => {
  it('cùng hạt giống + cùng đồng hồ => cùng chỗ / cùng việc trên MỌI máy (không phụ thuộc lịch sử khung hình)', () => {
    const bd1 = doBanDoDi(42, 100, 200, moiNoi);
    const bd2 = doBanDoDi(42, 100, 200, moiNoi);
    expect(bd1).toEqual(bd2);
    for (const t of [1e9, 1e9 + 3.3, 1e9 + 61.7, 1760000000.25]) {
      const a = trangThaiTai(42, bd1, t, ra());
      // Máy thứ hai "nhảy cóc" thẳng tới t (không mô phỏng từng khung) vẫn ra đúng như vậy.
      const b = trangThaiTai(42, bd2, t, ra());
      expect(b).toEqual(a);
    }
    expect(ngauNhienTd(1, 2, 3)).toBe(ngauNhienTd(1, 2, 3));
    expect(ngauNhienTd(1, 2, 3)).not.toBe(ngauNhienTd(1, 2, 4));
  });
  it('liên tục theo thời gian: mỗi 0,1 giây dời tối đa tốc độ đi bộ (không nhảy), có lúc đi có lúc dừng', () => {
    const bd = doBanDoDi(7, 0, 0, moiNoi);
    let truoc = trangThaiTai(7, bd, 5000, ra());
    const viec = new Set<string>();
    for (let i = 1; i < LUOT * 40; i += 1) {
      const nay = trangThaiTai(7, bd, 5000 + i * 0.1, ra());
      expect(Math.hypot(nay.x - truoc.x, nay.z - truoc.z)).toBeLessThanOrEqual(TOC_DI_TD * 0.1 + 1e-6);
      viec.add(nay.viec);
      truoc = nay;
    }
    expect(viec.has('di')).toBe(true);
    expect(viec.has('dung')).toBe(true);
  });
  it('chỉ đứng / đi trên điểm dò ĐƯỢC (dò tĩnh): vùng cấm (x > 0) không bao giờ có người', () => {
    const cam = (x: number, z: number, tx?: number) => x < 0 && (tx === undefined || tx < 0) && Math.hypot(x, z) < 60;
    const bd = doBanDoDi(11, -5, 0, cam);
    for (let i = 0; i < 2000; i += 1) expect(trangThaiTai(11, bd, 1e6 + i * 0.37, ra()).x).toBeLessThan(0);
  });
  it('độ lệch đồng hồ đo với phòng: lấy mẫu khứ hồi ngắn nhất', () => {
    expect(lechDongHo([])).toBe(0);
    expect(lechDongHo([{ gui: 1000, nhan: 1200, mayChu: 5100 }, { gui: 2000, nhan: 2040, mayChu: 6020 }])).toBe(6020 + 20 - 2040);
  });
  it('NPC có tên quay sang người ĐẾN SAU; người đi khỏi thì quay lại người còn lại', () => {
    const den = new Map<number, number>();
    expect(nguoiDuocNhin(den, [], 0)).toBe(null);
    expect(nguoiDuocNhin(den, [-1], 1)).toBe(-1);
    expect(nguoiDuocNhin(den, [-1, 55], 2)).toBe(55);
    expect(nguoiDuocNhin(den, [-1, 55], 3)).toBe(55);
    expect(nguoiDuocNhin(den, [-1], 4)).toBe(-1);
  });
  it('main + lớp người: truyền đồng hồ chung + phép dò tĩnh (bỏ thân cây quanh người chơi)', () => {
    const main = nguonGame();
    expect(main).toContain('(tatDinhNpc.dongHo = nhieuNguoi.dongHo(), tatDinhNpc)');
    expect(main).toContain('vl.tiaTuongTinh(vDoTinh, vHuongTinh, L + 0.3)');
    expect(readFileSync('src/loi/vat-ly.ts', 'utf8')).toContain('(c) => !laTru.has(c.handle)');
    expect(readFileSync('workers/phong/src/index.ts', 'utf8')).toContain("t: 'chao-mung', id: the.id, dang, tg: Date.now()");
  });
});

describe('Đợt 9 Q5 - Z20 đi nhờ xe', () => {
  it('nút xin đi cùng: chỉ khi mình đi bộ, họ đang lái, trong tầm', () => {
    const khac = [{ id: 5, x: 3, z: 0, pt: 'o-to' }, { id: 6, x: 1, z: 0, pt: 'di-bo' }, { id: 7, x: TAM_XIN + 2, z: 0, pt: 'xe-may' }];
    expect(aiChoXin({ x: 0, z: 0, diBo: true, dangCung: false }, khac)).toBe(5);
    expect(aiChoXin({ x: 0, z: 0, diBo: false, dangCung: false }, khac)).toBe(null);
    expect(aiChoXin({ x: 0, z: 0, diBo: true, dangCung: true }, khac)).toBe(null);
  });
  it('chủ xe: bật công tắc thì nhận ngay, tắt thì hỏi, không còn lái thì từ chối', () => {
    expect(xuLyXin(true, true)).toBe('nhan');
    expect(xuLyXin(true, false)).toBe('hoi');
    expect(xuLyXin(false, true)).toBe('tu-choi');
  });
  it('ghế khách: ô tô ghế phụ bên PHẢI tài xế, xe máy yên sau; quay theo hướng xe', () => {
    expect(gheKhach('o-to').x).toBeGreaterThan(0);
    expect(gheKhach('xe-may').z).toBeGreaterThan(0);
    // Xe quay 90 độ (mũi nhìn -X): bên phải xe là -Z... ghế phụ ô tô ở z âm, trước sau đổi thành x.
    const g = viTriGhe({ x: 10, z: 10, h: Math.PI / 2 }, 'o-to');
    expect(g.z).toBeLessThan(10);
    expect(maChuXe(ptDiCung(1234567))).toBe(1234567);
    expect(maChuXe('o-to')).toBe(null);
  });
  it('phòng chơi nhận tin xin-di / tra-loi-di / do-vat hợp lệ, bỏ tin sai', () => {
    expect(kiemTin(JSON.stringify({ t: 'xin-di', den: 4321 }))).toEqual({ t: 'xin-di', den: 4321 });
    expect(kiemTin(JSON.stringify({ t: 'tra-loi-di', den: 4321, ok: true }))).toEqual({ t: 'tra-loi-di', den: 4321, ok: true });
    expect(kiemTin(JSON.stringify({ t: 'tra-loi-di', den: 4321, ok: 'co' }))).toBe(null);
    expect(kiemTin(JSON.stringify({ t: 'do-vat', ma: 'thung:12', x: 1, z: 2, vx: 3, vz: -4 }))).toEqual({ t: 'do-vat', ma: 'thung:12', x: 1, z: 2, vx: 3, vz: -4 });
    expect(kiemTin(JSON.stringify({ t: 'do-vat', ma: '<script>', x: 1, z: 2, vx: 3, vz: 4 }))).toBe(null);
    const w = readFileSync('workers/phong/src/index.ts', 'utf8');
    // MP2 thêm `dc` vào CÙNG đường tin điểm-tới-điểm đó (đợt 9 Q5 vẫn chạy nguyên).
    expect(w).toContain("if (tin.t === 'xin-di' || tin.t === 'tra-loi-di' || tin.t === 'dc') {");
  });
  it('gửi vị trí khi đổi phương tiện và nhịp sống khi đứng yên (không biến mất sau 20 giây)', () => {
    // MP1: đổi trạng thái (pt...) gửi ngay ở `capNhat`; đứng yên vẫn có nhịp tim, thưa nhất (khi có người cùng phòng) dưới 20 giây.
    expect(readFileSync('src/giao-dien/nhieu-nguoi.ts', 'utf8')).toContain('toi.pt !== daGui.pt');
    expect(khoangGui(false, 'xa')).toBeLessThan(20000);
    expect(khoangGui(false, 'gan')).toBeLessThanOrEqual(100);
  });
});
