/**
 * TÌM ĐƯỜNG cho bấm để đi (H3, 26/10/2026) - LÕI THUẦN. A* trên lưới `CO_O` m trong ô `KICH_LUOI` x `KICH_LUOI` ô đặt giữa nhân vật.
 *   - Ô cấm DÒ LƯỜI: chỉ hỏi `camTai(x, z)` (vật lý: nhà / hàng rào / nước sâu) khi A* chạm tới ô đó - không quét cả 25 600 ô.
 *   - Trải nhiều khung: `buoc(camTai, hetGio)` chạy tới khi `hetGio()` (main: <= 2 ms / khung) rồi trả 'dang'; gọi lại khung sau.
 *   - Đích trong ô cấm -> ô đi được gần nhất (vòng vuông tới `VONG_TIM_DICH` ô); đích ngoài lưới -> kẹp vào mép.
 *   - Không tới được -> đi tới ô đã thăm GẦN đích nhất ('gan'); không nhích được ô nào -> 'khong'.
 *   - Làm mượt bằng NHÌN THẲNG: bỏ điểm giữa khi đoạn thẳng (nới ngang `NOI_NGANG` ô) không cắt ô cấm.
 * Mọi mảng cấp phát MỘT lần ở `taoTimDuong` - không cấp phát trong lúc tìm.
 */
export const KICH_LUOI = 160;
export const CO_O = 1;
export const VONG_TIM_DICH = 12;
export const SO_DIEM_TOI_DA = 256;
/** Trần số ô mở rộng: hết đường thì A* quét gần hết lưới (25 600 ô dò vật lý) - dừng sớm, đi tới ô gần đích nhất đã thăm. */
export const MO_TOI_DA = 9000;
const NOI_NGANG = 0.3;
const N = KICH_LUOI * KICH_LUOI;
const CAN2 = Math.SQRT2;
const DX = [1, -1, 0, 0, 1, 1, -1, -1];
const DY = [0, 0, 1, -1, 1, -1, 1, -1];

export type KetQuaTim = 'dang' | 'xong' | 'gan' | 'khong';

export interface TimDuong {
  /** Bắt đầu tìm từ (x0, z0) tới (x1, z1) (tọa độ thế giới, m). Hủy lượt tìm đang dở. */
  batDau: (x0: number, z0: number, x1: number, z1: number) => void;
  /** Chạy tiếp tới khi xong hoặc `hetGio()`. `camTai` = ô cấm tại tâm ô (x, z). */
  buoc: (camTai: (x: number, z: number) => boolean, hetGio: () => boolean) => KetQuaTim;
  /** Điểm đường đi (cặp x, z) SAU điểm xuất phát; điểm cuối là đích (đã dời nếu đích cấm). Hợp lệ khi 'xong' / 'gan'. */
  diem: Float32Array;
  soDiem: () => number;
  /** Số ô đã dò (`camTai`) và đã mở rộng ở lượt này - đo ngân sách. */
  soDo: () => number;
  soMo: () => number;
}

export const taoTimDuong = (): TimDuong => {
  const trang = new Uint8Array(N); // 0 chưa dò, 1 đi được, 2 cấm
  const g = new Float32Array(N);
  const cha = new Int32Array(N);
  const dong = new Uint8Array(N);
  const CAP = N * 4;
  const heapO = new Int32Array(CAP);
  const heapF = new Float32Array(CAP);
  const tam = new Int32Array(N);
  const diem = new Float32Array(SO_DIEM_TOI_DA * 2);
  let soHeap = 0;
  let so = 0;
  let ox = 0;
  let oz = 0;
  let iDau = 0;
  let iDich = 0;
  let dichX = 0;
  let dichZ = 0;
  let dichDoi = false;
  let pha: 'nghi' | 'dich' | 'tim' | KetQuaTim = 'nghi';
  let tot = -1;
  let hTot = Infinity;
  let demDo = 0;
  let demMo = 0;
  let cam: (x: number, z: number) => boolean = () => false;

  const tamX = (i: number): number => ox + ((i % KICH_LUOI) + 0.5) * CO_O;
  const tamZ = (i: number): number => oz + (Math.floor(i / KICH_LUOI) + 0.5) * CO_O;
  const laCam = (i: number): boolean => {
    if (trang[i] === 0) { demDo += 1; trang[i] = cam(tamX(i), tamZ(i)) ? 2 : 1; }
    return trang[i] === 2;
  };
  const h = (i: number): number => {
    const ax = Math.abs((i % KICH_LUOI) - (iDich % KICH_LUOI));
    const ay = Math.abs(Math.floor(i / KICH_LUOI) - Math.floor(iDich / KICH_LUOI));
    return Math.max(ax, ay) + (CAN2 - 1) * Math.min(ax, ay);
  };
  const day = (i: number, f: number): void => {
    if (soHeap >= CAP) return;
    let k = soHeap;
    soHeap += 1;
    while (k > 0) {
      const c = (k - 1) >> 1;
      if (heapF[c] <= f) break;
      heapO[k] = heapO[c]; heapF[k] = heapF[c]; k = c;
    }
    heapO[k] = i; heapF[k] = f;
  };
  const lay = (): number => {
    const ra = heapO[0];
    soHeap -= 1;
    const o = heapO[soHeap];
    const f = heapF[soHeap];
    let k = 0;
    for (;;) {
      let c = 2 * k + 1;
      if (c >= soHeap) break;
      if (c + 1 < soHeap && heapF[c + 1] < heapF[c]) c += 1;
      if (heapF[c] >= f) break;
      heapO[k] = heapO[c]; heapF[k] = heapF[c]; k = c;
    }
    heapO[k] = o; heapF[k] = f;
    return ra;
  };
  const oTai = (x: number, z: number): number => {
    const cx = Math.min(KICH_LUOI - 1, Math.max(0, Math.floor((x - ox) / CO_O)));
    const cz = Math.min(KICH_LUOI - 1, Math.max(0, Math.floor((z - oz) / CO_O)));
    return cz * KICH_LUOI + cx;
  };
  /** Đoạn thẳng tâm ô a -> tâm ô b (nới ngang hai bên) không cắt ô cấm. */
  const thay = (a: number, b: number): boolean => {
    const x0 = (a % KICH_LUOI) + 0.5;
    const y0 = Math.floor(a / KICH_LUOI) + 0.5;
    const x1 = (b % KICH_LUOI) + 0.5;
    const y1 = Math.floor(b / KICH_LUOI) + 0.5;
    const dai = Math.hypot(x1 - x0, y1 - y0);
    if (dai < 1e-6) return true;
    const nx = (-(y1 - y0) / dai) * NOI_NGANG;
    const ny = ((x1 - x0) / dai) * NOI_NGANG;
    const buoc = Math.ceil(dai / 0.25);
    for (let s = 0; s <= buoc; s += 1) {
      const t = s / buoc;
      const px = x0 + (x1 - x0) * t;
      const py = y0 + (y1 - y0) * t;
      for (let l = -1; l <= 1; l += 1) {
        const cx = Math.floor(px + nx * l);
        const cy = Math.floor(py + ny * l);
        if (cx < 0 || cy < 0 || cx >= KICH_LUOI || cy >= KICH_LUOI) return false;
        const i = cy * KICH_LUOI + cx;
        if (i !== a && laCam(i)) return false;
      }
    }
    return true;
  };
  const chonDich = (): boolean => {
    if (!laCam(iDich)) return true;
    const cx = iDich % KICH_LUOI;
    const cy = Math.floor(iDich / KICH_LUOI);
    for (let r = 1; r <= VONG_TIM_DICH; r += 1) {
      let best = -1;
      let bd = Infinity;
      for (let y = cy - r; y <= cy + r; y += 1) {
        if (y < 0 || y >= KICH_LUOI) continue;
        const buocX = y === cy - r || y === cy + r ? 1 : 2 * r;
        for (let x = cx - r; x <= cx + r; x += buocX) {
          if (x < 0 || x >= KICH_LUOI) continue;
          const i = y * KICH_LUOI + x;
          if (laCam(i)) continue;
          const d = (x - cx) ** 2 + (y - cy) ** 2;
          if (d < bd) { bd = d; best = i; }
        }
      }
      if (best >= 0) { iDich = best; dichDoi = true; dichX = tamX(best); dichZ = tamZ(best); return true; }
    }
    return false;
  };
  const dung = (cuoi: number, kq: 'xong' | 'gan'): KetQuaTim => {
    if (cuoi === iDau) { so = 0; pha = kq === 'xong' ? 'xong' : 'khong'; if (kq === 'xong') { diem[0] = dichX; diem[1] = dichZ; so = 1; } return pha; }
    let n = 0;
    for (let i = cuoi; i !== -1 && n < N; i = cha[i]) { tam[n] = i; n += 1; }
    // tam[n - 1] = ô đầu; làm mượt từ ô đầu.
    so = 0;
    let neo = n - 1;
    while (neo > 0 && so < SO_DIEM_TOI_DA) {
      let k = neo - 1;
      while (k > 0 && thay(tam[neo], tam[k - 1])) k -= 1;
      diem[so * 2] = tamX(tam[k]); diem[so * 2 + 1] = tamZ(tam[k]);
      so += 1;
      neo = k;
    }
    if (kq === 'xong' && so > 0) { diem[(so - 1) * 2] = dichX; diem[(so - 1) * 2 + 1] = dichZ; }
    pha = kq;
    return kq;
  };

  return {
    diem,
    soDiem: () => so,
    soDo: () => demDo,
    soMo: () => demMo,
    batDau(x0, z0, x1, z1) {
      ox = Math.floor(x0 / CO_O) * CO_O - (KICH_LUOI / 2) * CO_O;
      oz = Math.floor(z0 / CO_O) * CO_O - (KICH_LUOI / 2) * CO_O;
      trang.fill(0);
      dong.fill(0);
      g.fill(Infinity);
      soHeap = 0; so = 0; demDo = 0; demMo = 0;
      iDau = oTai(x0, z0);
      iDich = oTai(x1, z1);
      dichX = x1; dichZ = z1;
      dichDoi = Math.abs(tamX(iDich) - x1) > CO_O || Math.abs(tamZ(iDich) - z1) > CO_O;
      if (dichDoi) { dichX = tamX(iDich); dichZ = tamZ(iDich); }
      trang[iDau] = 1; // chỗ đang đứng luôn đi được (người sát tường)
      g[iDau] = 0; cha[iDau] = -1;
      tot = iDau; hTot = Infinity;
      pha = 'dich';
    },
    buoc(camTai, hetGio) {
      cam = camTai;
      if (pha === 'dich') {
        if (!chonDich()) { pha = 'khong'; so = 0; return 'khong'; }
        hTot = h(iDau);
        day(iDau, hTot);
        pha = 'tim';
      }
      if (pha !== 'tim') return pha === 'nghi' ? 'khong' : pha;
      let dem = 0;
      while (soHeap > 0 && demMo < MO_TOI_DA) {
        if ((dem & 7) === 7 && hetGio()) return 'dang';
        dem += 1;
        const i = lay();
        if (dong[i]) continue;
        dong[i] = 1;
        demMo += 1;
        const hi = h(i);
        if (hi < hTot) { hTot = hi; tot = i; }
        if (i === iDich) return dung(i, 'xong');
        const cx = i % KICH_LUOI;
        const cy = Math.floor(i / KICH_LUOI);
        for (let k = 0; k < 8; k += 1) {
          const nx = cx + DX[k];
          const ny = cy + DY[k];
          if (nx < 0 || ny < 0 || nx >= KICH_LUOI || ny >= KICH_LUOI) continue;
          const j = ny * KICH_LUOI + nx;
          if (dong[j] || laCam(j)) continue;
          // Đi chéo không cắt góc: hai ô kề cạnh đều phải đi được.
          if (k >= 4 && (laCam(cy * KICH_LUOI + nx) || laCam(ny * KICH_LUOI + cx))) continue;
          const gm = g[i] + (k >= 4 ? CAN2 : 1);
          if (gm < g[j]) { g[j] = gm; cha[j] = i; day(j, gm + h(j)); }
        }
      }
      return dung(tot, 'gan');
    },
  };
};
