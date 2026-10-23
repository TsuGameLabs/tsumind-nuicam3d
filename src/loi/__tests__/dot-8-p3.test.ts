/** Đợt 8 P3 - camera + va chạm: né vật cản của xe tự động, dò quạt người đi bộ, lưới vật cản tĩnh, va chạm xe, chỉ thấy tay. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buocNe, lanTrong, doQuat, khoangHo, mucVaCham, sauDuoiTrong, taoLuoiVatCan, taoTrangThaiNe, timLechTrong, GIAY_LUI, type DauVaoNe } from '../ne-vat-can';
import { vatChan, type VatCan } from '../giao-thong';
import { trongSoTay, xuongTay } from '../chi-tay';
import { buocManh, taoManh } from '../manh-vo';

/** Mô phỏng một xe chạy dọc trục -z (fx 0, fz -1) trên đường rộng 7 m, người chơi đứng chắn giữa làn. */
const moPhong = (vatCan: VatCan[], giay: number, rongDuong = 7) => {
  const s = taoTrangThaiNe();
  let quang = 0; let toc = 6; let coi = 0; let xuyen = false; let minKc = Infinity;
  const pha = new Set<string>();
  for (let t = 0; t < giay; t += 0.1) {
    const xe = { x: 1.75 + s.lech, z: -quang, fx: 0, fz: -1, rong: 1.8, dai: 4.5, toc, ma: 1 };
    const nua = rongDuong / 2 + 1.2;
    const v: DauVaoNe = {
      chan: vatChan(xe, vatCan), sauTrong: sauDuoiTrong(xe, vatCan),
      timLech: () => { const l = timLechTrong(xe, vatCan, -nua + 0.9 - xe.x, nua - 0.9 - xe.x); return l === null ? null : s.lech + l; },
      lanGocTrong: () => lanTrong(xe, -s.lech, vatCan),
    };
    const kq = buocNe(s, v, 0.1);
    pha.add(s.pha);
    if (kq.coi) coi += 1;
    toc = kq.toc === null ? Math.min(6, toc + 0.25) : toc + Math.max(-0.6, Math.min(0.25, kq.toc - toc));
    quang += toc * 0.1;
    for (const o of vatCan) { const h = khoangHo(xe, o); minKc = Math.min(minKc, h); if (h < -0.05) xuyen = true; }
  }
  return { s, quang, coi, xuyen, pha, minKc };
};

describe('xe tự động né vật cản (Y1, Y6 - R1)', () => {
  it('người chơi đứng chắn: dừng, còi, lùi, lách vòng qua rồi về làn - KHÔNG xuyên', () => {
    const r = moPhong([{ x: 1.75, z: -30, r: 0.4, la: 'nguoi-choi' }], 40);
    expect(r.xuyen).toBe(false);
    expect(r.coi).toBe(1);
    expect([...r.pha]).toEqual(expect.arrayContaining(['cho', 'lui', 'lach', 've']));
    expect(r.quang).toBeGreaterThan(40);
    expect(r.s.pha).toBe('chay');
  });
  it('đường bị chắn kín cả bề ngang: chờ mãi, không xuyên', () => {
    const tuong = [-3, -1.5, 0, 1.5, 3, 4.5].map((x) => ({ x, z: -30, r: 0.8, la: 'xe' as const }));
    const r = moPhong(tuong, 40);
    expect(r.xuyen).toBe(false);
    expect(r.quang).toBeLessThan(30);
  });
  it('người đi bộ tự động chắn: chờ lâu hơn trước khi lách, không còi', () => {
    expect(GIAY_LUI.nguoi).toBeGreaterThan(GIAY_LUI['nguoi-choi']);
    const r = moPhong([{ x: 1.75, z: -30, r: 0.35, la: 'nguoi' }], 6);
    expect(r.coi).toBe(0);
    expect(r.xuyen).toBe(false);
  });
  it('xe-co.ts không còn bỏ qua va chạm, dùng buocNe', () => {
    const x = readFileSync('src/the-gioi/xe-co.ts', 'utf8');
    expect(x).not.toContain('boQuaKhiLuot');
    // U4 (23/10/2026): một bước của xe NPC dời sang lõi `lai-npc.ts` (`buocXeNpc` gọi `buocNe` + vùng trễ + IDM).
    expect(x).toContain('buocXeNpc(x.npc, dvTam, dt)');
    expect(readFileSync('src/loi/lai-npc.ts', 'utf8')).toContain('buocNe(x.ne, DAU_VAO_NE, dt)');
  });
});

describe('người đi bộ dò quạt (Y18)', () => {
  it('đi thẳng khi trống; gặp tường thì rẽ và NHỚ bên né - không lắc qua lại', () => {
    const tuong = (x: number, z: number) => !(z > 2 && Math.abs(x) < 5);
    expect(doQuat(0, 0, 0, 1.1, tuong, 0)).toEqual({ huong: 0, ben: 0 });
    let h = 0; let ben = 0; let x = 0; let z = 1.5; const benDa: number[] = [];
    for (let i = 0; i < 30; i += 1) {
      const kq = doQuat(x, z, h, 1.1, tuong, ben);
      expect(kq).not.toBeNull();
      h = kq!.huong; ben = kq!.ben; benDa.push(ben);
      x += Math.sin(h) * 0.13; z += Math.cos(h) * 0.13;
      expect(tuong(x, z)).toBe(true);
    }
    const doiBen = benDa.filter((b, i) => i > 0 && b !== 0 && benDa[i - 1] !== 0 && b !== benDa[i - 1]).length;
    expect(doiBen).toBe(0);
  });
  it('bị vây kín -> null (quay đầu)', () => { expect(doQuat(0, 0, 0, 1, () => false, 0)).toBeNull(); });
  it('dam-dong dùng doQuat; người sinh trong chỗ cấm được dời ra', () => {
    expect(readFileSync('src/loi/dam-dong.ts', 'utf8')).toContain('doQuat(n.x, n.z, n.huong, Math.max(v * dt + 0.35, 1.1)');
    expect(readFileSync('src/the-gioi/nguoi-qua-lai.ts', 'utf8')).toContain('timChoTrong(n.x, n.z, (a, b) => trongNuoc(a, b)');
  });
});

describe('vật cản tĩnh + va chạm xe người chơi (Y1, Y6)', () => {
  it('lưới: quanh / chạm', () => {
    const l = taoLuoiVatCan([{ x: 0, z: 0, r: 0.2 }, { x: 30, z: 0, r: 0.2 }, { x: 100, z: 100, r: 0.4 }]);
    expect(l.quanh(1, 0, 40, 5).map((v) => v.x)).toEqual([0, 30]);
    expect(l.cham(0.3, 0, 0.3)).toBe(true);
    expect(l.cham(2, 0, 0.3)).toBe(false);
  });
  it('khoảng hở thân hộp: tới SÁT được, chồng thì âm; mức va theo tốc độ', () => {
    const xe = { x: 0, z: 0, fx: 0, fz: -1, rong: 1.8, dai: 4.5, toc: 0 };
    expect(khoangHo(xe, { x: 0, z: -2.6, r: 0.15 })).toBeCloseTo(0.2, 5);
    expect(khoangHo(xe, { x: 0, z: -2.3, r: 0.15 })).toBeLessThan(0);
    expect(khoangHo(xe, { x: 1.2, z: 0, r: 0.15 })).toBeGreaterThan(0);
    expect([1, 3, 8].map(mucVaCham)).toEqual([0, 1, 2]);
  });
  it('mảnh vỡ rơi, nảy một lần, nằm yên rồi tắt', () => {
    const a = { ...taoManh(), y: 1, vx: 2, vy: 2, song: 3 };
    let nay = 0; let vyTruoc = a.vy;
    for (let i = 0; i < 400; i += 1) { buocManh(a, 1 / 60, 0); if (vyTruoc < 0 && a.vy > 0) nay += 1; vyTruoc = a.vy; }
    expect(nay).toBe(1);
    expect(a.y).toBeCloseTo(0.015, 3);
    expect(a.song).toBeLessThan(0);
  });
  it('main.ts: cột đèn / cột điện / thùng rác vào lưới + bể trụ; va chạm sinh mảnh vỡ (nạp trễ)', () => {
    const m = (readFileSync('src/main.ts', 'utf8') + readFileSync('src/the-gioi/dung-the-gioi.ts', 'utf8')) /* P2: thế giới tĩnh tách sang dung-the-gioi.ts */;
    expect(m).toContain('const luoiVatCan = taoLuoiVatCan([...venDuong.vatCan(), ...thungRac.map(');
    expect(m).toContain('luoiVatCan.quanh(p.x, p.z, 40, 16)');
    expect(m).toContain("void import('./the-gioi/manh-vo')");
    expect(m).not.toMatch(/import \{[^}]*\} from '\.\/the-gioi\/manh-vo'/);
  });
});

describe('camera (Y1, Y4)', () => {
  it('xương tay = cẳng tay, bàn tay và ngón; trọng số đỉnh', () => {
    const ten = ['root', 'upperarm_l', 'lowerarm_l', 'hand_l', 'index_01_l', 'spine_01', 'head'];
    const cha = [-1, 0, 1, 2, 3, 0, 5];
    const tay = xuongTay(ten, cha);
    expect([...tay].sort()).toEqual([2, 3, 4]);
    const w = trongSoTay([2, 1, 0, 0, 5, 6, 0, 0], [0.7, 0.3, 0, 0, 0.5, 0.5, 0, 0], tay);
    expect(Array.from(w).map((x) => Math.round(x * 10) / 10)).toEqual([0.7, 0]);
  });
  it('nhân vật thật có chiTay + doMo; main bật chỉ tay khi lái góc thứ nhất, mờ thân khi camera sát, mắt dưới trần xe', () => {
    const mh = readFileSync('src/the-gioi/mo-hinh.ts', 'utf8');
    expect(mh).toContain('if (uChiTay > 0.5 && vLaTay < 0.5) discard;');
    expect(mh).toContain('customProgramCacheKey = () => `${khoaCu.call(vl)}|chi-tay`');
    const m = (readFileSync('src/main.ts', 'utf8') + readFileSync('src/the-gioi/dung-the-gioi.ts', 'utf8')) /* P2: thế giới tĩnh tách sang dung-the-gioi.ts */;
    expect(m).toContain("chiTayDang = anDauNay && ptDung !== 'di-bo' && Boolean(ngoi);");
    expect(m).toContain('if (nvThat) nvThat.doMo(');
    expect(m).toContain('m.y = Math.min(m.y, tran - 0.14);');
  });
});
