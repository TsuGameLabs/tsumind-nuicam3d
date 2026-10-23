/**
 * ÂM THANH ĐỢT 3 (ngày 14/10/2026, Phase 14 - đợt 2 P7). TỔNG HỢP bằng Web Audio, KHÔNG tải tệp nào (0 đồng, không vướng bản quyền,
 * không phải mở CSP `media-src`): bước chân, tiếng máy xe theo tốc độ, thở dốc sau khi chạy lâu; âm thanh THEO VỊ TRÍ (PannerNode):
 * tiếng xôn xao ở chợ, chuông + mõ ở chùa; nhạc nền nhẹ (hợp âm êm, đổi chậm). Hai thanh âm lượng: nhạc / hiệu ứng.
 * Mặc định TẮT; trình duyệt chỉ cho phát sau một thao tác của người dùng.
 */
export type LoaiNguon = 'cho' | 'chua';
export interface NguonViTri { loai: LoaiNguon; x: number; z: number }

/** Âm lượng theo khoảng cách (0..1): 1 trong `gan` mét, tắt hẳn ngoài `xa`. THUẦN. */
export const amTheoKhoangCach = (d: number, gan: number, xa: number): number => (d <= gan ? 1 : d >= xa ? 0 : 1 - (d - gan) / (xa - gan));
/** Tần số tiếng máy (Hz) theo tốc độ (m/giây) - xe điện vo vo nhẹ, xe xăng giòn hơn. THUẦN. */
export const tanSoMay = (toc: number, dien: boolean): number => (dien ? 180 : 55) + Math.abs(toc) * (dien ? 22 : 7);
/** Độ mệt (0..1) tăng khi chạy, giảm khi nghỉ; > 0,55 thì thở dốc. THUẦN. */
export const buocMet = (met: number, dangChay: boolean, dt: number): number => Math.max(0, Math.min(1, met + (dangChay ? 0.045 : -0.08) * dt));

export const taoAmThanh2 = () => {
  let ctx: AudioContext | null = null;
  let hieuUng: GainNode | null = null;
  let nhac: GainNode | null = null;
  let may: { o: OscillatorNode; o2: OscillatorNode; g: GainNode; loc: BiquadFilterNode } | null = null;
  let tho: { g: GainNode } | null = null;
  let nhacDang = false;
  let amHU = 0.8;
  let amNhac = 0.35;
  let bat = false;
  const nguon: Array<{ n: NguonViTri; pan: PannerNode; g: GainNode; hen: number }> = [];
  let dem: AudioBuffer | null = null;
  const khoi = () => {
    if (ctx) return;
    const Lop = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!Lop) return;
    ctx = new Lop() as AudioContext;
    hieuUng = ctx.createGain(); hieuUng.gain.value = 0; hieuUng.connect(ctx.destination);
    nhac = ctx.createGain(); nhac.gain.value = 0; nhac.connect(ctx.destination);
    dem = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const dl = dem.getChannelData(0);
    for (let i = 0; i < dl.length; i += 1) dl[i] = Math.random() * 2 - 1;
  };
  const nhieu = (dich: AudioNode, tan: number, q: number, kieu: BiquadFilterType = 'bandpass') => {
    const c = ctx as AudioContext;
    const s = c.createBufferSource(); s.buffer = dem; s.loop = true;
    const f = c.createBiquadFilter(); f.type = kieu; f.frequency.value = tan; f.Q.value = q;
    s.connect(f).connect(dich); s.start();
    return s;
  };
  const tiengGo = (dich: AudioNode, tan: number, dai: number, am: number, luc = 0) => {
    const c = ctx as AudioContext;
    const t0 = c.currentTime + luc;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(tan, t0); o.frequency.exponentialRampToValueAtTime(tan * 0.6, t0 + dai);
    const g = c.createGain(); g.gain.setValueAtTime(am, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dai);
    o.connect(g).connect(dich); o.start(t0); o.stop(t0 + dai + 0.05);
  };
  const chuong = (dich: AudioNode) => {
    // Chuông chùa: các họa âm KHÔNG điều hòa, ngân dài 6 giây.
    for (const [k, a] of [[1, 0.5], [2.4, 0.25], [3.9, 0.15], [5.4, 0.08]] as const) tiengGo(dich, 196 * k, 6 / Math.sqrt(k), a);
  };
  return {
    bat(co: boolean) {
      bat = co;
      if (co) khoi();
      if (!ctx || !hieuUng || !nhac) return;
      if (co) void ctx.resume();
      hieuUng.gain.setTargetAtTime(co ? amHU : 0, ctx.currentTime, 0.2);
      nhac.gain.setTargetAtTime(co && nhacDang ? amNhac * 0.25 : 0, ctx.currentTime, 0.8);
    },
    /**
     * U5 (23/10/2026): tiếng của hoạt cảnh lắp chong chóng - tổng hợp, không tệp: `lay` sột soạt (nhiễu lọc ngắn), `cach` hai tiếng gõ
     * khớp, `vu` tiếng vù của cánh quay nhanh dần (nhiễu dải hẹp tần số trượt lên).
     */
    amLap(loai: 'lay' | 'cach' | 'vu') {
      if (!bat || !ctx || !hieuUng || !dem) return;
      const c = ctx; const t0 = c.currentTime;
      if (loai === 'cach') { tiengGo(hieuUng, 2200, 0.035, 0.5); tiengGo(hieuUng, 1500, 0.05, 0.4, 0.07); return; }
      const s = c.createBufferSource(); s.buffer = dem;
      const f = c.createBiquadFilter(); f.type = 'bandpass';
      const g = c.createGain();
      if (loai === 'lay') {
        f.frequency.value = 3200; f.Q.value = 0.8;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.35);
        s.connect(f).connect(g).connect(hieuUng); s.start(t0); s.stop(t0 + 0.4);
        return;
      }
      f.Q.value = 6; f.frequency.setValueAtTime(180, t0); f.frequency.exponentialRampToValueAtTime(900, t0 + 0.9);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.5); g.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.4);
      s.connect(f).connect(g).connect(hieuUng); s.start(t0); s.stop(t0 + 1.5);
    },
    amLuong(hu: number, nh: number) {
      amHU = hu; amNhac = nh;
      if (ctx && hieuUng && nhac && bat) { hieuUng.gain.setTargetAtTime(amHU, ctx.currentTime, 0.1); nhac.gain.setTargetAtTime(nhacDang ? amNhac * 0.25 : 0, ctx.currentTime, 0.3); }
    },
    datNguon(ds: NguonViTri[]) {
      khoi();
      if (!ctx || !hieuUng) return;
      for (const n of ds) {
        const pan = ctx.createPanner(); pan.panningModel = 'equalpower'; pan.distanceModel = 'linear'; pan.refDistance = 8; pan.maxDistance = 140;
        pan.positionX.value = n.x; pan.positionZ.value = n.z;
        const g = ctx.createGain(); g.gain.value = 0;
        g.connect(pan).connect(hieuUng);
        if (n.loai === 'cho') { const s = nhieu(g, 900, 0.6); void s; const s2 = nhieu(g, 2400, 1.2); void s2; }
        nguon.push({ n, pan, g, hen: Math.random() * 10 });
      }
    },
    /** Mỗi khung: vị trí tai (người chơi) + hướng nhìn, trạng thái di chuyển. */
    capNhat(dt: number, v: { x: number; z: number; huong: number; buoc: boolean; trongNuoc: boolean; laiXe: string | null; toc: number; met: number; nhacNen: boolean }) {
      if (!ctx || !hieuUng || !bat) return;
      const c = ctx;
      const tai = c.listener;
      if (tai.positionX) { tai.positionX.value = v.x; tai.positionZ.value = v.z; tai.forwardX.value = -Math.sin(v.huong); tai.forwardZ.value = -Math.cos(v.huong); }
      // Bước chân: một tiếng gõ trầm mỗi nhịp (nhịp do nơi gọi báo); lội nước thì là tiếng nhiễu ngắn.
      if (v.buoc) {
        if (v.trongNuoc) { const g = c.createGain(); g.gain.setValueAtTime(0.25, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.25); g.connect(hieuUng); const s = nhieu(g, 1200, 0.8); s.stop(c.currentTime + 0.3); }
        else tiengGo(hieuUng, 95 + Math.random() * 25, 0.09, 0.22);
      }
      // Tiếng máy xe.
      if (v.laiXe && v.laiXe !== 'xe-dap') {
        const dien = v.laiXe.includes('dien') || v.laiXe === 'o-to';
        if (!may) {
          const o = c.createOscillator(); o.type = dien ? 'triangle' : 'sawtooth';
          const o2 = c.createOscillator(); o2.type = 'square';
          const loc = c.createBiquadFilter(); loc.type = 'lowpass'; loc.frequency.value = 700;
          const g = c.createGain(); g.gain.value = 0;
          o.connect(loc); o2.connect(loc); loc.connect(g).connect(hieuUng); o.start(); o2.start();
          may = { o, o2, g, loc };
        }
        const f = tanSoMay(v.toc, dien);
        may.o.frequency.setTargetAtTime(f, c.currentTime, 0.15);
        may.o2.frequency.setTargetAtTime(f * 0.5, c.currentTime, 0.15);
        may.g.gain.setTargetAtTime((dien ? 0.03 : 0.06) + Math.min(0.08, Math.abs(v.toc) * 0.004), c.currentTime, 0.2);
      } else if (may) { may.g.gain.setTargetAtTime(0, c.currentTime, 0.2); const m = may; may = null; window.setTimeout(() => { m.o.stop(); m.o2.stop(); }, 800); }
      // Thở dốc.
      if (!tho) { const g = c.createGain(); g.gain.value = 0; g.connect(hieuUng); nhieu(g, 600, 0.7); tho = { g }; }
      const thoDoc = Math.max(0, (v.met - 0.55) / 0.45);
      tho.g.gain.setTargetAtTime(thoDoc * 0.12 * (0.5 + 0.5 * Math.sin(c.currentTime * 5.5)), c.currentTime, 0.05);
      // Nguồn theo vị trí: âm lượng theo khoảng cách; chùa gõ chuông / mõ định kỳ.
      for (const ng of nguon) {
        const d = Math.hypot(ng.n.x - v.x, ng.n.z - v.z);
        const a = amTheoKhoangCach(d, 10, 140);
        ng.g.gain.setTargetAtTime(ng.n.loai === 'cho' ? a * 0.18 : a, c.currentTime, 0.4);
        if (ng.n.loai === 'chua' && a > 0) {
          ng.hen -= dt;
          if (ng.hen <= 0) { ng.hen = 18 + Math.random() * 12; chuong(ng.g); for (let k = 0; k < 6; k += 1) tiengGo(ng.g, 820, 0.06, 0.35, 7 + k * 0.6); }
        }
      }
      // Nhạc nền: hợp âm ngũ cung (Đô - Rê - Mi - Sol - La) đổi mỗi 8 giây, rất nhỏ.
      if (v.nhacNen !== nhacDang) { nhacDang = v.nhacNen; nhac?.gain.setTargetAtTime(nhacDang ? amNhac * 0.25 : 0, c.currentTime, 1); }
      if (nhacDang && nhac && Math.floor(c.currentTime / 8) !== Math.floor((c.currentTime - dt) / 8)) {
        const goc = [261.6, 293.7, 329.6, 392, 440];
        for (let k = 0; k < 3; k += 1) {
          const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = goc[(Math.floor(c.currentTime / 8) + k * 2) % 5] / (k === 0 ? 2 : 1);
          const g = c.createGain(); g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(0.18, c.currentTime + 2); g.gain.linearRampToValueAtTime(0, c.currentTime + 8.5);
          o.connect(g).connect(nhac); o.start(); o.stop(c.currentTime + 9);
        }
      }
    },
  };
};
