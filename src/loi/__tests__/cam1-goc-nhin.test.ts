/**
 * CAM1 (11/11/2026) - GÓC NHÌN. Bốn việc của dòng phase CAM1 (kế hoạch 11/11 mục 5 + mục 4 "Camera"):
 *   (a) bấm / chạm để đi CHỈ ở Góc nhìn thứ BA (đảo H3; con trỏ đi theo; ghi QUYET_DINH).
 *   (b) TPS: vai phải lệch 0,6 m, FOV 60, tâm ngắm nhỏ khi giữ chuột phải; FPS: FOV 75, lắc đầu nhẹ khi chạy (tắt được).
 *   (c) va chạm camera KHÔNG "bơm" xa-gần: cầu quét + trễ hai chiều + phải thoáng liên tục mới lùi ra.
 *   (d) tham quan tự động: vòng bay ở độ cao đỉnh công trình + 25 m, bán kính theo bao địa danh, không dò va chạm camera.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  BAN_KINH_CAU, BAY_BK_TOI_DA, BAY_BK_TOI_THIEU, BAY_CAO_THEM, BAY_CHU_KY, FOV_FPS, FOV_TPS, GIAY_RA, GIAY_VAO, GIU_RA,
  KC_TOI_THIEU, LECH_CAU, LECH_VAI, bkVongBay, buocKcCam, kcAnToan, lacDau, phaiCua, taoBoKcCam, tuTheVongBay,
} from '../camera';

const html = readFileSync('tham-quan.html', 'utf8');
const css = readFileSync('src/tham-quan.css', 'utf8');
const vongLap = readFileSync('src/tro-choi/vong-lap.ts', 'utf8');
// CAM1 dọn phần three.js của góc nhìn sang đây để `vong-lap.ts` không vượt trần 1400 dòng.
const gocNhin = readFileSync('src/the-gioi/goc-nhin.ts', 'utf8');
const bangDd = readFileSync('src/tro-choi/bang-dia-danh.ts', 'utf8');
const qd = readFileSync('QUYET_DINH.md', 'utf8');

describe('CAM1 (a) - bấm để đi chỉ ở góc thứ BA', () => {
  it('cổng mở bấm-để-đi đọc `thu-ba`, cổng HỦY trong vòng lặp cũng vậy', () => {
    expect(bangDd).toContain("nc.gocNhin === 'thu-ba' && !nc.tour");
    expect(bangDd).not.toContain("nc.gocNhin === 'thu-nhat' && !nc.tour");
    expect(vongLap).toContain("|| goc !== 'thu-ba' || dung");
    // Con trỏ "đi tới" dùng CHÍNH cổng đó nên tự đi theo.
    expect(bangDd).toContain('const ct = conTroCanh(keoChuot, bamDiDuoc());');
  });

  it('QUYET_DINH.md ghi rõ đã đảo và vì sao', () => {
    expect(qd).toContain('ĐẢO quyết định H3 - chỉ Góc nhìn thứ BA (phase CAM1). ĐÃ LÀM 12/11');
    expect(qd).toContain('ở ngôi thứ nhất người chơi không thấy chân mình nên bấm xuống đất là đoán mò');
  });
});

describe('CAM1 (b) - TPS vai phải, FOV, tâm ngắm, lắc đầu', () => {
  it('vectơ "sang phải" vuông góc trục nhìn và nằm ngang', () => {
    for (const a of [0, 0.7, Math.PI / 2, -2.1]) {
      const ph = phaiCua(a);
      const nhin = { x: Math.sin(a), z: Math.cos(a) }; // trục camera -> người chơi
      expect(Math.hypot(ph.x, ph.z)).toBeCloseTo(1, 10);
      expect(ph.x * nhin.x + ph.z * nhin.z).toBeCloseTo(0, 10);
    }
    expect(LECH_VAI).toBe(0.6);
  });

  it('camera lệch vai phải ở góc thứ ba, KHÔNG lệch khi treo dù / xem nhân vật', () => {
    expect(vongLap).toContain('lechVai: nc.du || xemNv ? 0 : LECH_VAI,');
    expect(gocNhin).toContain('s.vGoc.set(s.p.x + ph.x * s.lechVai, s.p.y + 0.6 + s.nangDu, s.p.z + ph.z * s.lechVai);');
    expect(gocNhin).toContain('s.may.lookAt(s.p.x + ph.x * s.lechVai, s.p.y + 0.5 + s.nangDu, s.p.z + ph.z * s.lechVai);');
  });

  it('FOV: thứ nhất 75, thứ ba 60 (tour cũng 60); chỉ đổi khi khác', () => {
    expect([FOV_FPS, FOV_TPS]).toEqual([75, 60]);
    expect(gocNhin).toContain("const fov = s.goc === 'thu-nhat' && !s.tour ? FOV_FPS : FOV_TPS;");
    expect(gocNhin).toContain('if (s.may.fov !== fov) { s.may.fov = fov; s.may.updateProjectionMatrix(); }');
    // Camera dựng ở `nhieu-nguoi.ts` vẫn 60 (khớp FOV_TPS lúc vào trò chơi).
    expect(readFileSync('src/tro-choi/nhieu-nguoi.ts', 'utf8')).toContain('new THREE.PerspectiveCamera(60, 1, 0.3, 30000)');
  });

  it('tâm ngắm nhỏ: có trong HTML + CSS, chỉ hiện khi GIỮ chuột phải ở góc thứ ba', () => {
    expect(html).toContain('<div id="tam-ngam" aria-hidden="true" hidden>');
    expect(css).toContain('#tam-ngam { position: absolute; left: 50%; top: 50%;');
    expect(vongLap).toContain("hienTam: dk.giuPhai && goc === 'thu-ba' && !nc.tour && !xemNv && !dung,");
    const dk = readFileSync('src/dieu-khien/dieu-khien.ts', 'utf8');
    expect(dk).toContain('if (e.button === 2 && e.target instanceof HTMLCanvasElement && e.target.id === \'canh\') tt.giuPhai = true;');
    // Nhả / mất con trỏ / `nhaHet` đều tắt.
    expect(dk).toContain("for (const ten of ['pointerup', 'pointercancel', 'pointerleave', 'blur'] as const) vung.addEventListener(ten, () => { tt.giuPhai = false; });");
    expect(dk).toContain('nhaTat.push(() => { tt.giuPhai = false;');
  });

  it('lắc đầu: biên độ nhỏ, 0 khi đứng yên, 0 khi tắt, mạnh hơn khi chạy', () => {
    expect(lacDau(1, 0, true)).toEqual({ nhun: 0, nghieng: 0 });
    expect(lacDau(1, 1, false)).toEqual({ nhun: 0, nghieng: 0 });
    const di = lacDau(0.3, 0.55, true);
    const chay = lacDau(0.3, 1, true);
    expect(Math.abs(chay.nhun)).toBeGreaterThan(Math.abs(di.nhun));
    // Biên độ rất nhỏ (dưới 1,2 độ) - không gây say chuyển động.
    for (let t = 0; t < 4; t += 0.05) {
      const l = lacDau(t, 1, true);
      expect(Math.abs(l.nhun)).toBeLessThan(0.021);
      expect(Math.abs(l.nghieng)).toBeLessThan(0.021);
    }
    // Tắt được trong Cài đặt.
    expect(html).toContain('<input type="checkbox" id="lac-dau" checked /> Lắc đầu nhẹ khi chạy (góc nhìn thứ nhất)');
    expect(vongLap).toContain('lacBat: nc.oLacDau.checked,');
    // Chỉ đụng GÓC camera, không đụng vị trí -> không bao giờ đẩy camera vào trong thân.
    expect(gocNhin).toContain('if (l.nhun !== 0 || l.nghieng !== 0) { s.may.rotateX(l.nhun); s.may.rotateZ(l.nghieng); }');
  });
});

describe('CAM1 (c) - camera không "bơm" xa-gần', () => {
  it('chùm tia cầu quét: tâm + bốn hướng, bán kính 0,35 m', () => {
    expect(BAN_KINH_CAU).toBe(0.35);
    expect(LECH_CAU).toHaveLength(5);
    expect(LECH_CAU[0]).toEqual([0, 0]);
    expect(gocNhin).toContain('for (const [a, b] of LECH_CAU) {');
    expect(gocNhin).toContain('if (d !== null && (cham === null || d < cham)) cham = d;');
  });

  it('bị chắn: vào gần NHANH; thoáng lại: phải thoáng liên tục 0,3 giây mới lùi ra', () => {
    const bo = taoBoKcCam(7);
    // Bị chắn ở 2 m: vào gần trong vài khung.
    for (let i = 0; i < 10; i += 1) buocKcCam(bo, 7, 2, 1 / 60);
    expect(bo.kc).toBeLessThan(2.3);
    expect(bo.thoang).toBe(0);
    // Thoáng lại nhưng CHƯA đủ 0,3 giây: camera ĐỨNG YÊN (đây là chỗ cắt dao động).
    const kcTruoc = bo.kc;
    for (let i = 0; i < 10; i += 1) buocKcCam(bo, 7, null, 1 / 60);
    expect(bo.kc).toBe(kcTruoc);
    // Thoáng đủ lâu thì lùi ra dần (không nhảy cóc).
    for (let i = 0; i < 12; i += 1) buocKcCam(bo, 7, null, 1 / 60);
    expect(bo.kc).toBeGreaterThan(kcTruoc);
    expect(bo.kc).toBeLessThan(7);
    for (let i = 0; i < 200; i += 1) buocKcCam(bo, 7, null, 1 / 60);
    expect(bo.kc).toBeCloseTo(7, 2);
    expect([GIAY_VAO, GIAY_RA, GIU_RA]).toEqual([0.08, 0.45, 0.3]);
  });

  it('MỘT khung lọt khe không đủ để camera bơm ra (gốc lỗi người dùng báo)', () => {
    const bo = taoBoKcCam(7);
    for (let i = 0; i < 20; i += 1) buocKcCam(bo, 7, 2, 1 / 60);
    const on = bo.kc;
    // Chuỗi thật khi đi dưới tán cây: chắn / lọt / chắn / lọt từng khung.
    for (let i = 0; i < 60; i += 1) buocKcCam(bo, 7, i % 2 === 0 ? 2 : null, 1 / 60);
    expect(Math.abs(bo.kc - on)).toBeLessThan(0.05);
  });

  it('không bao giờ lại gần hơn `KC_TOI_THIEU`', () => {
    const bo = taoBoKcCam(7);
    for (let i = 0; i < 300; i += 1) buocKcCam(bo, 7, 0.2, 1 / 60);
    expect(bo.kc).toBeGreaterThanOrEqual(KC_TOI_THIEU - 1e-6);
    expect(KC_TOI_THIEU).toBe(1.1);
    // `kcAnToan` cũ vẫn giữ nguyên nghĩa (các nhánh camera khác còn dùng).
    expect(kcAnToan(7, null)).toBe(7);
    expect(kcAnToan(7, 3)).toBeCloseTo(2.7, 10);
  });
});

describe('CAM1 (d) - tour bay vòng', () => {
  it('bán kính theo bao địa danh, kẹp 30 - 90 m', () => {
    expect(bkVongBay(0)).toBe(BAY_BK_TOI_THIEU);
    expect(bkVongBay(5)).toBe(BAY_BK_TOI_THIEU);
    expect(bkVongBay(20)).toBeCloseTo(48, 6);
    expect(bkVongBay(1000)).toBe(BAY_BK_TOI_DA);
    expect(bkVongBay(Number.NaN)).toBe(BAY_BK_TOI_THIEU);
    expect([BAY_BK_TOI_THIEU, BAY_BK_TOI_DA]).toEqual([30, 90]);
  });

  it('camera bay cao hơn ĐỈNH công trình đúng 25 m, đi hết một vòng trong 24 giây, luôn nhìn vào tâm', () => {
    expect(BAY_CAO_THEM).toBe(25);
    expect(BAY_CHU_KY).toBe(24);
    const ra = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 };
    const tam = { x: 100, z: -50 };
    const a = tuTheVongBay(tam, 10, 40, 35, 0, ra);
    expect(a.y).toBe(65);
    expect(Math.hypot(a.x - tam.x, a.z - tam.z)).toBeCloseTo(35, 6);
    expect([a.nx, a.nz]).toEqual([tam.x, tam.z]);
    // Nhìn vào GIỮA thân công trình (giữa chân và đỉnh) - thấy cả mái lẫn sân.
    expect(a.ny).toBe(25);
    // Nửa chu kỳ: sang phía đối diện.
    const b = tuTheVongBay(tam, 10, 40, 35, BAY_CHU_KY / 2, { ...ra });
    expect(b.x).toBeCloseTo(tam.x - 35, 6);
    // Hết một chu kỳ: về đúng chỗ cũ (vòng kín).
    const c = tuTheVongBay(tam, 10, 40, 35, BAY_CHU_KY, { ...ra });
    expect(c.x).toBeCloseTo(a.x, 6);
    expect(c.z).toBeCloseTo(a.z, 6);
  });

  it('vòng lặp: tour đặt camera THẲNG từ vòng bay (không dò va chạm) và đè lên mọi nhánh khác', () => {
    expect(gocNhin).toContain('if (s.tour && s.tourBay) {');
    expect(gocNhin).toContain('s.may.lookAt(b.nx, b.ny, b.nz);');
    // Phải nằm SAU các nhánh đặt camera (thứ ba / thứ nhất / bay) mới đè được.
    expect(vongLap.indexOf('sauKhungCamera({')).toBeGreaterThan(vongLap.indexOf("} else if (goc === 'thu-ba') {"));
    // Đỉnh công trình đo bằng tia từ trên xuống; bán kính từ công trình gần nhất trong 45 m.
    expect(gocNhin).toContain('const dinh = Math.max(caoChan, matDuoi(q.x, q.z, caoChan + 160));');
    expect(vongLap).toContain('nc.tourBay = lapVongBay(kq, caoMat, (x, z, y) => vl.matDuoi(x, z, y), viTriCongTrinh);');
    // Giảm chuyển động (prefers-reduced-motion): không quay vòng.
    expect(vongLap).toContain('if (nc.tourBay && !giamChuyenDong) nc.tourBay.t += dt;');
  });
});
