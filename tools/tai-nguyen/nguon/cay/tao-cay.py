"""
BO CAY nang cap (dua, xoai, cay-rung, tre) - xuat THANG ra glTF 2.0 binary (.glb), KHONG can Blender / chung.py.
Tuan thu HUONG_DAN_TAI_NGUYEN_3D.md:
  - Moi cay MOT luoi, ten luoi = ten nut = ma tep (dua, xoai, cay-rung, tre), mau THEO DINH, khong anh.
  - Met, Y len, goc o CHAN (giua day), tri so 1, mat truoc huong -Y Blender (= +Z glTF).
  - Duoi 900 tam giac/cay; chieu cao khop: dua 10 m, xoai 7 m, tre 9 m, cay rung 13 m.
  - Vat lieu pbrMetallicRoughness 2 mat; khong Draco, khong KTX2, khong camera/den.
Chay:  python3 tools/tai-nguyen/nguon/cay/tao-cay.py tai-nguyen-goc/models [anh_xem_thu.png]   (can numpy; `npm run mo-hinh` goi buoc nay)
"""
import json
import math
import os
import random
import struct
import sys

import numpy as np

V = lambda *a: np.array(a, float)
UP = V(0, 0, 1)


def norm(v):
    n = np.linalg.norm(v)
    return v / n if n > 1e-9 else v


def mau(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def lerp(a, b, t):
    return a + (b - a) * t


def sang_tuyen_tinh(c):  # sRGB -> tuyen tinh (dung chuan glTF COLOR_0)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


class Luoi:
    def __init__(s):
        s.P, s.N, s.C, s.T = [], [], [], []

    def dinh(s, p, n, c):
        s.P.append(np.array(p, float))
        s.N.append(np.array(n, float))
        s.C.append(np.clip(np.array(c, float), 0, 1))
        return len(s.P) - 1

    def tam_giac(s, a, b, c, hint=None):
        gn = np.cross(s.P[b] - s.P[a], s.P[c] - s.P[a])
        if np.linalg.norm(gn) < 1e-9:
            return
        h = hint if hint is not None else s.N[a] + s.N[b] + s.N[c]
        if np.dot(gn, h) < 0:
            b, c = c, b
        s.T.append((a, b, c))

    def phang(s, pa, pb, pc, ca, cb, cc, hint):
        n = np.cross(pb - pa, pc - pa)
        if np.linalg.norm(n) < 1e-9:
            return
        n = norm(n)
        if np.dot(n, hint) < 0:
            n = -n
        i = [s.dinh(pa, n, ca), s.dinh(pb, n, cb), s.dinh(pc, n, cc)]
        s.tam_giac(*i, hint=n)

    def lam_muot(s, v0, t0):
        for i in range(v0, len(s.N)):
            s.N[i] = np.zeros(3)
        for a, b, c in s.T[t0:]:
            gn = np.cross(s.P[b] - s.P[a], s.P[c] - s.P[a])
            for i in (a, b, c):
                s.N[i] = s.N[i] + gn
        for i in range(v0, len(s.N)):
            s.N[i] = norm(s.N[i])


def icosphere(sub):
    t = (1 + 5 ** 0.5) / 2
    vs = [norm(np.array(v, float)) for v in
          [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t),
           (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]]
    fs = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2),
          (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5),
          (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for _ in range(sub):
        cache, nf = {}, []

        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in cache:
                vs.append(norm(vs[a] + vs[b]))
                cache[k] = len(vs) - 1
            return cache[k]
        for a, b, c in fs:
            ab, bc, ca = mid(a, b), mid(b, c), mid(c, a)
            nf += [(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)]
        fs = nf
    return vs, fs


SUN = norm(V(0.35, -0.3, 0.9))


def khoi(L, rng, tam, bk, toi, sang, sub=1, det=(1, 1, 0.8), nhieu=0.18, z_ao=None):
    """Khoi tan la / qua: khoi cau da giac thap, phang theo mat, mau chuyen sac theo huong anh sang + toi dan o duoi."""
    vs, fs = icosphere(sub)
    tam = np.array(tam, float)
    sc = np.array(det, float)
    P = [tam + vs[i] * sc * bk * (1 + nhieu * (rng.random() - .5) * 2) for i in range(len(vs))]
    for f in fs:
        jit = (rng.random() - .5) * 0.14
        cols = []
        for i in f:
            t = float(np.clip((np.dot(vs[i], SUN) + .55) / 1.55, 0, 1))
            c = lerp(toi, sang, t)
            if z_ao:
                c = c * lerp(.74, 1.0, float(np.clip((P[i][2] - z_ao[0]) / (z_ao[1] - z_ao[0]), 0, 1)))
            cols.append(np.clip(c * (1 + jit), 0, 1))
        out = (P[f[0]] + P[f[1]] + P[f[2]]) / 3 - tam
        L.phang(P[f[0]], P[f[1]], P[f[2]], cols[0], cols[1], cols[2], out)


def ong(L, pts, rs, mau_fn, canh=6):
    """Than / canh: ong thon dan theo duong cong, vong rieng cho tung doan de doi mau."""
    pts = [np.array(p, float) for p in pts]
    n = len(pts)
    tans = [norm(pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]) for i in range(n)]
    ref = np.zeros(3)
    ref[int(np.argmin(np.abs(tans[0])))] = 1
    u = norm(np.cross(tans[0], ref))
    frames = []
    for i in range(n):
        if i:
            u = norm(u - tans[i] * np.dot(u, tans[i]))
        frames.append((u, np.cross(tans[i], u)))
    for i in range(n - 1):
        ids = []
        for j in (i, i + 1):
            u_, v_ = frames[j]
            row = []
            for k in range(canh):
                a = math.tau * k / canh
                d = math.cos(a) * u_ + math.sin(a) * v_
                row.append(L.dinh(pts[j] + d * rs[j], d, mau_fn(i, j - i)))
            ids.append(row)
        for k in range(canh):
            k2 = (k + 1) % canh
            L.tam_giac(ids[0][k], ids[1][k], ids[1][k2])
            L.tam_giac(ids[0][k], ids[1][k2], ids[0][k2])


def tau(L, pts, hw, c0, c1, gan, khia=0.6):
    """Tau la dua: dai cong, hai canh ru xuong (gan), bien rang cua giong la chet long chim."""
    v0, t0 = len(L.P), len(L.T)
    n = len(pts)
    rows = []
    for i, p in enumerate(pts):
        t = norm(pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)])
        s = norm(np.cross(t, UP))
        nu = norm(np.cross(s, t))
        w = hw(i / (n - 1)) * (khia if i % 2 else 1.0)
        c = lerp(c0, c1, i / (n - 1))
        rows.append((L.dinh(p - s * w - nu * gan * w, nu, c),
                     L.dinh(p, nu, np.clip(c * 1.12 + 0.02, 0, 1)),
                     L.dinh(p + s * w - nu * gan * w, nu, c), nu))
    for i in range(n - 1):
        a, b = rows[i], rows[i + 1]
        for x, y, z in ((a[0], a[1], b[1]), (a[0], b[1], b[0]), (a[1], a[2], b[2]), (a[1], b[2], b[1])):
            L.tam_giac(x, y, z, hint=a[3])
    L.lam_muot(v0, t0)


def la(L, goc, huong, dai, rong, rua, c0, c1):
    """La tre / la mong 4 tam giac: song la gan len, dau la ru xuong."""
    goc = np.array(goc, float)
    d = norm(np.array(huong, float))
    s = norm(np.cross(d, UP))
    nu = norm(np.cross(s, d))
    M = goc + d * dai * .45
    T = goc + d * dai - UP * rua
    MC = M + nu * rong * .35
    ML = M - s * rong - nu * rong * .15
    MR = M + s * rong - nu * rong * .15
    cm = lerp(c0, c1, .5)
    L.phang(goc, ML, MC, c0, cm, cm, nu)
    L.phang(goc, MC, MR, c0, cm, cm, nu)
    L.phang(ML, T, MC, cm, c1, cm, nu)
    L.phang(MC, T, MR, cm, c1, cm, nu)


# ---------------------------------------------------------------- CAC LOAI CAY
def dua():
    r = random.Random(11)
    L = Luoi()
    ta, tb = mau('#76664f'), mau('#917f66')
    p = [V(0.9 * (i / 7) ** 2, 0.15 * math.sin(i), 7.6 * i / 7) for i in range(8)]
    bk = [0.38, 0.25, 0.2, 0.18, 0.17, 0.16, 0.15, 0.17]
    ong(L, p, bk, lambda i, t: (ta if i % 2 else tb) * lerp(.78, 1.0, (i + t) / 7), canh=7)
    dinh = p[-1]
    for i in range(18):
        huong = i * 2.39996
        nang = math.radians(55 - 62 * (i / 17))
        dai_ = 4.3 - 0.6 * r.random()
        diem = []
        for k in range(7):
            t = k / 6
            ra = dai_ * t
            z = math.sin(nang) * ra - 1.5 * t * t * (1.2 - math.sin(nang))
            d = math.cos(nang) * ra * (1 - 0.15 * t)
            diem.append(dinh + V(math.cos(huong) * d, math.sin(huong) * d, z + 0.1))
        c0 = mau('#3f7230') if i % 3 else mau('#4f8a34')
        tau(L, diem, lambda t: 0.06 + 0.5 * math.sin(math.pi * min(1.0, 0.05 + t * 0.92)) ** 0.8,
            c0, lerp(c0, mau('#a3c457'), .5), gan=0.5)
    khoi(L, r, dinh + V(0, 0, -0.05), 0.4, mau('#4a3d2a'), mau('#7d6b44'), sub=0, nhieu=0.05)
    for i in range(4):
        a = i * 1.7
        khoi(L, r, dinh + V(math.cos(a) * 0.38, math.sin(a) * 0.38, -0.42), 0.21,
             mau('#4f6a22'), mau('#9bb040'), sub=0, det=(1, 1, 1.1), nhieu=0.04)
    return L


def xoai():
    r = random.Random(5)
    L = Luoi()
    vo = mau('#4f4034')
    ong(L, [V(0, 0, 0), V(.05, 0, .5), V(.1, 0, 1.3), V(.1, 0, 2.3)], [.44, .31, .26, .22],
        lambda i, t: vo * lerp(.72, 1.0, (i + t) / 3), canh=7)
    for a in (0.3, 2.4, 4.4):
        ong(L, [V(.1, 0, 2.0), V(.1 + math.cos(a) * .9, math.sin(a) * .9, 3.1),
                V(.1 + math.cos(a) * 1.5, math.sin(a) * 1.5, 4.0)], [.18, .12, .08],
            lambda i, t: vo * lerp(.9, 1.1, (i + t) / 2), canh=5)
    toi, sang = mau('#24481f'), mau('#5a9238')
    z_ao = (3.0, 7.0)
    cum = []
    for j in range(5):
        a = j * 1.2566 + 0.3
        c = V(.1 + math.cos(a) * 1.7, math.sin(a) * 1.7, 4.5 + 0.3 * math.sin(j * 2.1))
        cum.append((c, 1.55 + 0.3 * r.random()))
    cum += [(V(.1, .1, 5.7), 1.75), (V(-.5, .4, 5.9), 1.35)]
    for c, bk in cum:
        khoi(L, r, c, bk, toi, sang, sub=1, det=(1, 1, .8), nhieu=.2, z_ao=z_ao)
    for j in (0, 2, 4):  # xoai chin treo duoi tan
        c, bk = cum[j]
        khoi(L, r, c + V(.25, 0, -bk * .8 - .18), .17, mau('#d0801f'), mau('#f0c24a'), sub=0, det=(.8, .8, 1.2), nhieu=.03)
    return L


def cay_rung():
    r = random.Random(9)
    L = Luoi()
    vo = mau('#4a3d32')
    ong(L, [V(0, 0, 0), V(.05, .03, 1.0), V(.1, .06, 2.8), V(.12, .08, 4.6), V(.14, .09, 6.2), V(.15, .1, 7.6)],
        [.66, .43, .34, .28, .24, .2], lambda i, t: vo * lerp(.7, 1.05, (i + t) / 5), canh=7)
    for a in (0.4, 2.2, 3.8, 5.3):  # bo re
        ong(L, [V(.1 + math.cos(a) * .9, math.sin(a) * .9, 0), V(.1 + math.cos(a) * .4, math.sin(a) * .4, .9)],
            [.14, .2], lambda i, t: vo * .75, canh=4)
    for a, z in ((0.5, 6.0), (2.7, 6.8), (4.6, 5.4)):
        ong(L, [V(.12, .08, z), V(.12 + math.cos(a) * 1.2, .08 + math.sin(a) * 1.2, z + 1.2),
                V(.12 + math.cos(a) * 2.0, .08 + math.sin(a) * 2.0, z + 2.2)], [.16, .1, .06],
            lambda i, t: vo * 1.0, canh=5)
    z_ao = (6.5, 13.0)
    for j in range(5):  # tan thap
        a = j * 1.2566 + 0.5
        c = V(.15 + math.cos(a) * 2.4, .1 + math.sin(a) * 2.4, 9.0 + .35 * math.sin(j * 2.3))
        khoi(L, r, c, 2.25 + .25 * r.random(), mau('#1a3a20'), mau('#3d6b30'), sub=1, nhieu=.2, z_ao=z_ao)
    for c, bk in ((V(.9, .3, 10.7), 2.3), (V(-.8, -.4, 10.9), 2.1)):  # tan giua
        khoi(L, r, c, bk, mau('#1f4524'), mau('#437436'), sub=1, nhieu=.2, z_ao=z_ao)
    khoi(L, r, V(.4, -.3, 11.8), 1.7, mau('#244b27'), mau('#52883c'), sub=1, nhieu=.18, z_ao=z_ao)  # chop
    return L


def tre():
    r = random.Random(3)
    L = Luoi()
    c0, c1 = mau('#4a7a2c'), mau('#8db84a')
    for i in range(8):
        a = i * 0.785 + r.random() * 0.4
        nghieng = 0.9 + r.random() * 1.6
        cao = 7.5 + r.random() * 2.5
        goc = V(math.cos(a) * .35, math.sin(a) * .35, 0)
        diem = [goc + V(math.cos(a) * nghieng * (k / 5) ** 2.2, math.sin(a) * nghieng * (k / 5) ** 2.2, cao * k / 5)
                for k in range(6)]
        ong(L, diem, [0.075 - 0.011 * k for k in range(6)],
            lambda k, t: (mau('#7d9a3f') if k % 2 else mau('#97b24e')) * lerp(.72, 1.0, (k + t) / 5), canh=5)
        for k in (2, 3, 4, 5):
            for j in range(3):
                b = a + (j - 1) * 0.95 + (r.random() - .5) * .5 + k * .6
                la(L, diem[k], V(math.cos(b), math.sin(b), .1), 1.15 + .4 * r.random(), .15, .45 + .2 * r.random(), c0, c1)
    return L


# ---------------------------------------------------------------- XUAT GLB
def ghi_glb(duong, L, ten, cao):
    P, N, C, T = (np.array(x) for x in (L.P, L.N, L.C, L.T))
    k = cao / P[:, 2].max()
    P = P * k
    zs = (P[:, 2].min(), P[:, 2].max())
    ch = lambda A: np.stack([A[:, 0], A[:, 2], -A[:, 1]], 1)  # Z-len (Blender) -> Y-len (glTF), phep quay thuan
    Pg, Ng = ch(P), ch(N)
    Cg = sang_tuyen_tinh(C)
    pos, nor, col = (a.astype('<f4').tobytes() for a in (Pg, Ng, Cg))
    idx = T.astype('<u2').flatten().tobytes()
    idx += b'\0' * (-len(idx) % 4)
    b = pos + nor + col + idx
    g = {
        'asset': {'version': '2.0', 'generator': 'tao_cay.py'},
        'scene': 0, 'scenes': [{'nodes': [0]}],
        'nodes': [{'name': ten, 'mesh': 0}],
        'meshes': [{'name': ten, 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'COLOR_0': 2},
                                                  'indices': 3, 'material': 0, 'mode': 4}]}],
        'materials': [{'name': 'cay-mau-dinh', 'doubleSided': True,
                       'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.95}}],
        'accessors': [
            {'bufferView': 0, 'componentType': 5126, 'count': len(Pg), 'type': 'VEC3',
             'min': [float(x) for x in Pg.min(0)], 'max': [float(x) for x in Pg.max(0)]},
            {'bufferView': 1, 'componentType': 5126, 'count': len(Ng), 'type': 'VEC3'},
            {'bufferView': 2, 'componentType': 5126, 'count': len(Cg), 'type': 'VEC3'},
            {'bufferView': 3, 'componentType': 5123, 'count': len(T) * 3, 'type': 'SCALAR'}],
        'bufferViews': [
            {'buffer': 0, 'byteOffset': 0, 'byteLength': len(pos), 'target': 34962},
            {'buffer': 0, 'byteOffset': len(pos), 'byteLength': len(nor), 'target': 34962},
            {'buffer': 0, 'byteOffset': len(pos) + len(nor), 'byteLength': len(col), 'target': 34962},
            {'buffer': 0, 'byteOffset': len(pos) + len(nor) + len(col), 'byteLength': len(T) * 6, 'target': 34963}],
        'buffers': [{'byteLength': len(b)}]}
    j = json.dumps(g, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    with open(duong, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(b)))
        f.write(struct.pack('<II', len(j), 0x4E4F534A) + j)
        f.write(struct.pack('<II', len(b), 0x004E4942) + b)
    return len(T), P, N, C, T, zs


def xem_thu(duong, ds):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib.collections import PolyCollection
    az, el = math.radians(28), math.radians(10)
    anh = norm(V(.45, -.55, .75))
    fig, ax = plt.subplots(figsize=(14, 6.2), dpi=110)
    ax.set_facecolor('#dfeaf2')
    ax.axhspan(-3, 0, color='#8a9a6a', zorder=0)
    polys, cols, dep = [], [], []
    for i, (ten, tri, P, N, C, T) in enumerate(ds):
        ox = (i - 1.5) * 9.5
        R = np.array([[math.cos(az), -math.sin(az), 0], [math.sin(az), math.cos(az), 0], [0, 0, 1]])
        W = P @ R.T
        Nw = N @ R.T
        for a, b, c in T:
            pts = [W[a], W[b], W[c]]
            n = norm(np.cross(pts[1] - pts[0], pts[2] - pts[0]))
            v = V(0, math.cos(el), -math.sin(el))  # huong nhin (tu camera vao canh)
            if np.dot(n, v) > 0:
                n = -n
            sh = .55 + .6 * max(0, np.dot(norm(n), R @ anh))
            col = np.clip((C[a] + C[b] + C[c]) / 3 * sh, 0, 1)
            polys.append([(p[0] + ox, p[2] * math.cos(el) + p[1] * math.sin(el)) for p in pts])
            cols.append(col)
            dep.append(np.mean([p[1] * math.cos(el) - p[2] * math.sin(el) for p in pts]))
    o = np.argsort(dep)[::-1]
    ax.add_collection(PolyCollection([polys[i] for i in o], facecolors=[cols[i] for i in o],
                                     edgecolors=[cols[i] for i in o], linewidths=.3, zorder=2))
    for i, d in enumerate(ds):
        ax.text((i - 1.5) * 9.5, -1.6, f'{d[0]}  ({d[1]} tam giac)', ha='center', fontsize=11)
    ax.set_xlim(-18, 18); ax.set_ylim(-2.5, 14.5); ax.set_aspect('equal'); ax.axis('off')
    fig.tight_layout(pad=0.2)
    fig.savefig(duong)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'models'
    os.makedirs(out, exist_ok=True)
    ds = []
    for ten, ham, cao in (('dua', dua, 10.0), ('xoai', xoai, 7.0), ('cay-rung', cay_rung, 13.0), ('tre', tre, 9.0)):
        L = ham()
        duong = os.path.join(out, ten + '.glb')
        n, P, N, C, T, zs = ghi_glb(duong, L, ten, cao)
        assert n <= 900, (ten, n)
        print(f'CAY {ten}: {n} tam giac, {len(L.P)} dinh, cao {zs[1]:.1f} m, z_min {zs[0]:.2f}, {os.path.getsize(duong) / 1024:.1f} KB')
        ds.append((ten, n, P, N, C, T))
    if len(sys.argv) > 2:
        xem_thu(sys.argv[2], ds)
