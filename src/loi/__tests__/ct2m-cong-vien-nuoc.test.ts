/**
 * CT2m - MÔ HÌNH CÔNG VIÊN NƯỚC THANH LONG (tháp trượt, ba loại máng, núi đá, nhà chơi trẻ em, tường cột đá, dù / ghế / phao)
 * dựng bằng `tools/blender/cong-vien-nuoc.py` theo hai video tham khảo (số đo: `docs/tham-khao/CONG_VIEN_NUOC.md`).
 * Bài thử đọc THẲNG tệp `.glb` đã phát hành để khóa HỢP ĐỒNG với phase CT2b:
 *   - tên lưới (lưới `son*` là phần TRẮNG để trò chơi nhân màu từng chiếc) và tên mốc rỗng;
 *   - mốc GHÉP ĐƯỢC: `vao` của máng xoắn = sàn xuất phát của tháp, `vao` của máng rơi = sàn giữa tháp, `ra` của CẢ BA máng
 *     cùng nằm ngay trên mặt nước bể đón -> CT2b chỉ cần đặt theo mốc là khớp, không phải đo tay;
 *   - KHUÔN KHỔ: mỗi mô hình phải lọt chỗ mà bố cục CT2a (`src/loi/cong-vien-nuoc.ts`) đã chừa sẵn - sửa bố cục mà quên dựng
 *     lại mô hình (hoặc ngược lại) thì đỏ ở đây.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { MAT_BANG_CVN, NUOC_CVN } from '../cong-vien-nuoc';

/** Mặt nước bể đón máng trượt + lề nước, phải khớp `CAO_BE` / `LE_NUOC` của kịch bản Blender. */
const CAO_BE = 0.9;
const LE_NUOC = 0.05;

interface NutGltf { name: string; mesh?: number; translation?: [number, number, number]; scale?: [number, number, number] }
interface AccGltf { min?: number[]; max?: number[]; componentType: number; normalized?: boolean }
interface DocGltf {
  meshes: Array<{ name: string; primitives: Array<{ attributes: Record<string, number> }> }>;
  nodes: NutGltf[];
  accessors: AccGltf[];
}

const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as {
  tep: Record<string, { duong: string; tamGiac: number }>;
};

/** Khối JSON của tệp .glb (như `ct1m-cap-treo.test.ts`). */
const doc = (ma: string): DocGltf => {
  const b = readFileSync(`public${manifest.tep[ma].duong}`);
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as DocGltf;
};
const luoi = (d: DocGltf) => d.meshes.map((m) => m.name).sort();
const moc = (d: DocGltf, ten: string): [number, number, number] => {
  const n = d.nodes.find((q) => q.name === ten);
  expect(n, `thiếu mốc ${ten}`).toBeTruthy();
  return n?.translation ?? [0, 0, 0];
};
const gan = (a: number, b: number, sai = 0.02) => expect(Math.abs(a - b), `${a} khác ${b}`).toBeLessThan(sai);

/**
 * Khuôn bao của mô hình (mét, hệ glTF: y lên). Pipeline LƯỢNG TỬ HÓA đỉnh (`KHR_mesh_quantization`) nên tọa độ thật
 * = giá trị chuẩn hóa của accessor * `scale` của nút + `translation` của nút.
 */
const khuon = (d: DocGltf): { rong: number; cao: number; sau: number } => {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const n of d.nodes.filter((q) => q.mesh !== undefined)) {
    const [tx, ty, tz] = n.translation ?? [0, 0, 0];
    const [sx, sy, sz] = n.scale ?? [1, 1, 1];
    for (const p of d.meshes[n.mesh as number].primitives) {
      const a = d.accessors[p.attributes.POSITION];
      // SHORT chuẩn hóa -> chia 32767; FLOAT (5126) giữ nguyên.
      const chia = a.normalized && a.componentType === 5122 ? 32767 : 1;
      [a.min, a.max].forEach((v) => {
        if (!v) return;
        [tx, ty, tz].forEach((t, i) => {
          const g = (v[i] / chia) * [sx, sy, sz][i] + t;
          lo[i] = Math.min(lo[i], g);
          hi[i] = Math.max(hi[i], g);
        });
      });
    }
  }
  return { rong: hi[0] - lo[0], cao: hi[1] - lo[1], sau: hi[2] - lo[2] };
};

/** Bề rộng / chiều sâu (mét) của một ô mặt bằng mà bố cục CT2a đã chừa. */
const oChua = (ma: string): { rong: number; sau: number } => {
  const mb = [...MAT_BANG_CVN, ...NUOC_CVN].find((m) => m.ma === ma);
  expect(mb, `bố cục CT2a không còn ô ${ma}`).toBeTruthy();
  const u = (mb?.vong ?? []).map((d) => d[0]);
  const v = (mb?.vong ?? []).map((d) => d[1]);
  return { rong: Math.max(...u) - Math.min(...u), sau: Math.max(...v) - Math.min(...v) };
};

const TRAN_TAM_GIAC: Record<string, number> = {
  'cvn-thap-truot': 1200, 'cvn-mang-xoan': 1000, 'cvn-mang-thang': 1700, 'cvn-mang-roi': 400, 'cvn-nui-da': 1800,
  'cvn-nha-choi': 800, 'cvn-tuong-cot-da': 1200, 'cvn-du': 80, 'cvn-ghe': 120, 'cvn-phao': 200,
};

describe('CT2m - mô hình công viên nước Thanh Long', () => {
  it('đủ mười mô hình trong manifest, trong ngân sách tam giác', () => {
    for (const [ma, tran] of Object.entries(TRAN_TAM_GIAC)) {
      expect(manifest.tep[ma], `thiếu ${ma}`).toBeTruthy();
      expect(manifest.tep[ma].tamGiac, `${ma} quá nhiều tam giác`).toBeLessThanOrEqual(tran);
    }
  });

  it('tên lưới là hợp đồng: phần TRẮNG để nhân màu tách riêng khỏi phần cố định', () => {
    expect(luoi(doc('cvn-mang-xoan'))).toEqual(['khac', 'son-a', 'son-b']);   // hai dải màu xen kẽ, mỗi dải một màu
    expect(luoi(doc('cvn-mang-roi'))).toEqual(['khac', 'son']);
    expect(luoi(doc('cvn-phao'))).toEqual(['son']);
    for (const ma of ['cvn-thap-truot', 'cvn-mang-thang', 'cvn-nui-da', 'cvn-nha-choi', 'cvn-tuong-cot-da', 'cvn-du', 'cvn-ghe']) {
      expect(luoi(doc(ma)), ma).toEqual(['chinh']);
    }
  });

  it('tháp trượt: cao ~18 m, có sàn xuất phát + sàn giữa + đỉnh mái', () => {
    const d = doc('cvn-thap-truot');
    const san = moc(d, 'san')[1];
    gan(san, 16.34);
    expect(moc(d, 'san-giua')[1]).toBeLessThan(san);
    expect(moc(d, 'dinh')[1]).toBeGreaterThan(san);
    gan(khuon(d).cao, 18.85, 0.3);                        // từ đáy móng tới đỉnh mái
  });

  it('máng ghép ĐÚNG tháp: `vao` máng xoắn = sàn xuất phát, `vao` máng rơi = sàn giữa', () => {
    const t = doc('cvn-thap-truot');
    gan(moc(doc('cvn-mang-xoan'), 'vao')[1], moc(t, 'san')[1]);
    gan(moc(doc('cvn-mang-roi'), 'vao')[1], moc(t, 'san-giua')[1]);
    // Máng thẳng có sàn xuất phát riêng (không bám tháp) nhưng phải thấp hơn tháp.
    expect(moc(doc('cvn-mang-thang'), 'vao')[1]).toBeLessThan(moc(t, 'san')[1]);
  });

  it('CẢ BA máng đổ xuống CÙNG mặt nước bể đón (CT2b chỉ cần một bể)', () => {
    for (const ma of ['cvn-mang-xoan', 'cvn-mang-thang', 'cvn-mang-roi']) {
      gan(moc(doc(ma), 'ra')[1], CAO_BE + LE_NUOC, 0.03);
    }
  });

  it('tháp + máng xoắn lọt chỗ chừa `chan-thap-truot`; bể đón đủ rộng cho cửa ra', () => {
    const o = oChua('chan-thap-truot');
    const be = oChua('be-don-truot');
    for (const ma of ['cvn-thap-truot', 'cvn-mang-xoan']) {
      const k = khuon(doc(ma));
      expect(k.rong, `${ma} rộng quá ô chừa`).toBeLessThanOrEqual(Math.max(o.rong, be.rong));
      expect(k.sau, `${ma} sâu quá ô chừa`).toBeLessThanOrEqual(Math.max(o.sau, be.sau));
    }
    expect(khuon(doc('cvn-thap-truot')).rong).toBeLessThanOrEqual(o.rong);
  });

  it('núi đá lọt chỗ chừa `nui-da` của bố cục, mốc thác ở trên mặt nước bể nhạc nước', () => {
    const o = oChua('nui-da');
    const k = khuon(doc('cvn-nui-da'));
    expect(k.rong).toBeLessThanOrEqual(o.rong);
    expect(k.sau).toBeLessThanOrEqual(o.sau);
    const d = doc('cvn-nui-da');
    expect(moc(d, 'dinh-thac')[1]).toBeGreaterThan(10);   // mép nước đổ cao hơn 10 m
    gan(moc(d, 'chan-thac')[1], CAO_BE);
  });

  it('cụm nhà chơi lọt trong bể trẻ em; tường cột đá nối liền mạch theo mốc `noi`', () => {
    expect(khuon(doc('cvn-nha-choi')).rong).toBeLessThanOrEqual(oChua('be-tre-em').rong);
    const d = doc('cvn-tuong-cot-da');
    const noi = moc(d, 'noi');
    gan(noi[0], 8);                                       // một đoạn tường dài đúng 8 m
    gan(noi[1], 0);
    expect(khuon(d).rong).toBeLessThanOrEqual(8.6);       // không thò quá mốc nối (đặt liền nhau không chồng)
  });

  it('đồ rời: dù cao hơn người, ghế và phao đúng cỡ dùng được', () => {
    expect(khuon(doc('cvn-du')).cao).toBeGreaterThan(2.3);
    const ghe = khuon(doc('cvn-ghe'));
    expect(ghe.sau).toBeGreaterThan(1.6);                 // dài hơn 1,6 m mới nằm được
    expect(ghe.cao).toBeLessThan(1.2);
    const phao = khuon(doc('cvn-phao'));
    gan(phao.rong, 1.44, 0.15);                           // vành phao ~1,4 m
    gan(phao.rong, phao.sau, 0.05);
  });
});
