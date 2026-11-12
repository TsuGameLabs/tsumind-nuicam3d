/**
 * AS1 (11/11/2026) - ÁNH SÁNG + BÓNG. Ba việc của dòng phase AS1 (kế hoạch 11/11 mục 5):
 *   (a) bóng lệch xa chân: khung bóng bám người chơi + khớp ô texel (đã có từ đợt 5 P5) + BÓNG TIẾP XÚC mới cho mức Thấp.
 *   (b) đèn: cos dịu / pha lóa theo GÓC NHÌN, cos chúc xuống mặt đường, ô tô hạ đèn sát gầm, passing 0,4 giây (U3).
 *   (c) ngôi thứ nhất: đèn của CHÍNH xe không vẽ chói và không chiếu vào thân xe (lớp riêng).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  CAO_HET_BONG, CHOI_COS, CHOI_PHA, COS_TAT_CHOI, DEN_CHIEU, LOP_XE_MINH, MO_BONG_CHAM, TI_LE_DEN_HAU, TI_LE_DEN_PHA,
  coBongCham, doChoi,
} from '../anh-sang';
import { THONG_SO_DEN, trangThaiDen } from '../goi-xe';

const denXe = readFileSync('src/the-gioi/den-xe.ts', 'utf8');
const matTroi = readFileSync('src/the-gioi/mat-troi.ts', 'utf8');
const bongCham = readFileSync('src/the-gioi/bong-cham.ts', 'utf8');
const vongLap = readFileSync('src/tro-choi/vong-lap.ts', 'utf8');
const gocNhin = readFileSync('src/the-gioi/goc-nhin.ts', 'utf8');
const main = readFileSync('src/main.ts', 'utf8');

describe('AS1 (a) - bóng chạm chân', () => {
  it('khung bóng bám người chơi + KHỚP Ô TEXEL (chống trôi) và đệm theo độ cao mặt trời', () => {
    expect(matTroi).toContain('matTroi.target.position.set(khopO(tam.x, o), khopO(tam.y, o), khopO(tam.z, o));');
    expect(matTroi).toContain('matTroi.shadow.normalBias = o * (1 + 2.5 * (1 - sinCao));');
    expect(matTroi).toContain('matTroi.shadow.bias = -0.0004;');
  });

  it('bóng tiếp xúc: chạm đất thì đậm đúng cỡ vật, lên cao thì loe + nhạt, quá 4 m thì tắt', () => {
    expect(coBongCham(0)).toEqual({ co: 1, mo: MO_BONG_CHAM });
    const giua = coBongCham(CAO_HET_BONG / 2);
    expect(giua.co).toBeGreaterThan(1);
    expect(giua.mo).toBeGreaterThan(0);
    expect(giua.mo).toBeLessThan(MO_BONG_CHAM);
    expect(coBongCham(CAO_HET_BONG).mo).toBe(0);
    expect(coBongCham(99).mo).toBe(0);
    // Liên tục ở ngưỡng: cỡ KHÔNG tụt về 1 (hàm chỉ tăng cỡ, chỉ giảm độ đậm).
    expect(coBongCham(CAO_HET_BONG).co).toBeCloseTo(2.6, 6);
    expect(coBongCham(Number.NaN)).toEqual({ co: 1, mo: MO_BONG_CHAM });
    // Đơn điệu: càng cao càng nhạt và càng loe.
    let mo = 1; let co = 0;
    for (let h = 0; h <= CAO_HET_BONG; h += 0.25) {
      const k = coBongCham(h);
      expect(k.mo).toBeLessThanOrEqual(mo + 1e-9);
      expect(k.co).toBeGreaterThanOrEqual(co - 1e-9);
      mo = k.mo; co = k.co;
    }
  });

  it('vệt bóng nhích trên mặt đất (không chập mặt đường) và tắt hẳn khi quá nhạt', () => {
    expect(bongCham).toContain('s.position.set(x, datY + 0.02, z);');
    expect(bongCham).toContain('if (k.mo <= 0.001) { s.visible = false; return; }');
    expect(bongCham).toContain('depthWrite: false');
    // Vòng lặp đặt vệt theo CHÂN người (chênh lệch chân - mặt đất) và bán kính theo xe đang đi.
    expect(vongLap).toContain('nc.bongCham.dat(p.x, caoMat(p.x, p.z), p.z, Math.max(0, vl.chan() - caoMat(p.x, p.z)),');
    expect(main).toContain('const bongCham = dungBongCham();');
  });
});

describe('AS1 (b) - đèn cos / pha / chói theo góc nhìn', () => {
  it('nhìn thẳng vào đèn mới chói; chéo hoặc từ sau thì không; pha lóa hơn cos', () => {
    expect(doChoi(1, false)).toBeCloseTo(CHOI_COS, 6);
    expect(doChoi(1, true)).toBeCloseTo(CHOI_PHA, 6);
    expect(doChoi(COS_TAT_CHOI, true)).toBe(0);
    expect(doChoi(0, true)).toBe(0);
    expect(doChoi(-1, true)).toBe(0);
    expect(doChoi(Number.NaN, true)).toBe(0);
    // Cùng góc: pha luôn lóa hơn cos.
    for (const c of [0.4, 0.6, 0.8, 0.95]) expect(doChoi(c, true), String(c)).toBeGreaterThan(doChoi(c, false));
    // Cos chỉ chói khi nhìn GẦN THẲNG (mũ cao) - ở 0,6 vẫn rất dịu.
    expect(doChoi(0.6, false)).toBeLessThan(0.12);
  });

  it('cos chúc xuống mặt đường nhiều hơn pha; pha xa hơn, rộng hơn, sáng hơn', () => {
    expect(DEN_CHIEU.cos.chuc).toBeGreaterThan(DEN_CHIEU.pha.chuc);
    expect(DEN_CHIEU.pha.tam).toBeGreaterThan(DEN_CHIEU.cos.tam);
    expect(DEN_CHIEU.pha.goc).toBeGreaterThan(DEN_CHIEU.cos.goc);
    expect(DEN_CHIEU.pha.cuongDo).toBeGreaterThan(DEN_CHIEU.cos.cuongDo);
    expect(DEN_CHIEU.pha.nhinXa).toBeGreaterThan(DEN_CHIEU.cos.nhinXa);
    // Tên cũ vẫn trỏ đúng bảng mới (nơi đang dùng không phải sửa).
    expect(THONG_SO_DEN).toBe(DEN_CHIEU);
    expect(denXe).toContain('den.target.position.copy(xe.localToWorld(v.set(mui.x, mui.y - ts.chuc, mui.z - ts.nhinXa)));');
  });

  it('ô tô hạ đèn pha xuống SÁT GẦM (0,3 chiều cao), xe hai bánh vẫn cao', () => {
    expect(TI_LE_DEN_PHA.oTo).toBe(0.3);
    expect(TI_LE_DEN_PHA.oTo).toBeLessThan(TI_LE_DEN_PHA.haiBanh);
    expect(TI_LE_DEN_HAU.oTo).toBeGreaterThan(TI_LE_DEN_PHA.oTo);
    expect(denXe).toContain('const yPha = hop.min.y + cao * (haiBanh ? TI_LE_DEN_PHA.haiBanh : TI_LE_DEN_PHA.oTo);');
  });

  it('passing (U3) vẫn sáng PHA kể cả khi đèn tắt - AS1 không làm hỏng', () => {
    expect(trangThaiDen('tat', true)).toEqual({ bat: true, pha: true });
    expect(trangThaiDen('cos', false)).toEqual({ bat: true, pha: false });
  });
});

describe('AS1 (c) - ngôi thứ nhất không tự lóa, đèn mình không soi mình', () => {
  it('góc thứ NHẤT trên chính xe mình: chói = 0', () => {
    expect(gocNhin).toContain('if (s.thuNhat) { d.choi(0, s.pha); continue; }');
    expect(gocNhin).toContain('if (k !== s.dangDi || !s.bat) { d.choi(0, false); continue; }');
    expect(vongLap).toContain("thuNhat: goc === 'thu-nhat',");
    expect(denXe).toContain('choi(muc: number, phaXa: boolean) {');
    // `dat()` đặt lại `visible` nên phải cho `choi()` tính lại khung sau, không thì chói kẹt ở trạng thái cũ (đo 11/11).
    expect(denXe).toContain('choiDang = -1;');
  });

  it('thân xe người chơi ở LỚP RIÊNG; mọi nguồn sáng chung bật lớp đó, riêng đèn chiếu của xe thì KHÔNG', () => {
    expect(LOP_XE_MINH).toBe(1);
    expect(main).toContain('nhom.traverse((o) => o.layers.set(LOP_XE_MINH));');
    // Nguồn sáng chung + camera phải thấy lớp đó.
    for (const [f, ten] of [
      ['src/the-gioi/canh.ts', 'mặt trời + môi trường'],
      ['src/the-gioi/ha-tang.ts', 'đèn đường'],
      ['src/tro-choi/chup-quay.ts', 'đèn chớp + máy ảnh'],
      ['src/tro-choi/nhan-vat-modal.ts', 'đèn mặt'],
      ['src/tro-choi/nhieu-nguoi.ts', 'camera'],
    ] as const) expect(readFileSync(f, 'utf8'), ten).toContain('layers.enable(LOP_XE_MINH)');
    // Đèn chiếu của xe KHÔNG được bật lớp đó - nếu bật thì nó lại soi chính thân xe.
    expect(denXe).not.toContain('den.layers.enable(LOP_XE_MINH)');
    expect(denXe).not.toContain('layers.enable');
  });
});
