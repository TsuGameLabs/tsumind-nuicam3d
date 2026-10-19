"""
PHUONG TIEN (dot 13/10/2026, Phase 4): xe dap, xe dap dien, xe may, xe may dien, o to 7 cho, xe dien du lich, xe khach 16 cho (dot 8 P4: dai 6,0 m nhu xe that).
Moi xe MOT tep .glb gom:
  son    phan SON (mau theo dinh TRANG) - ban do nhan mau rieng tung ban sao, moi chiec mot mau
  khac   moi thu con lai (lop, khung, yen, kinh, den...) - mau theo dinh co dinh
  cac MOC (nut rong, khong hinh): yen = cho ngoi cua nguoi lai (vi tri XUONG CHAU), tay-trai / tay-phai = cho nam tay lai,
  chan-trai / chan-phai = cho dat ban chan, ban-dap = truc giua (chi xe dap: ban chan quay tron quanh day).
Ten nut la HOP DONG voi `src/the-gioi/mo-hinh-xe.ts`. Dau xe huong -Y cua Blender, ben TRAI cua xe la +X (nguoi lai o to ngoi ben trai).
Kieu dang la MAU CHUNG (xe so, xe tay ga dien, MPV 7 cho, xe dien cho khach khu du lich, xe khach 16 cho) - khong chep hinh
mot dong xe cu the, khong logo.
Ngan sach: xe hai banh duoi 900 tam giac, o to duoi 1.600.
Chay: blender -b --python tools/blender/xe.py -- <thu muc xuat> [thu muc anh xem thu]
"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from mathutils import Vector
from chung import Luoi, anh_xem, don_canh, mau, tham_so, xuat

ts = tham_so()
TRANG = (1.0, 1.0, 1.0, 1.0)
LOP, VANH, DEN, XAM, YEN = mau('#17181b'), mau('#9aa0a6'), mau('#23262b'), mau('#5b6168'), mau('#2a2420')
KINH, DEN_PHA, DEN_HAU, BIEN, NEM, CROM = mau('#1c2a33'), mau('#f4f1e4'), mau('#b3261e'), mau('#f5f5f0'), mau('#d8c9a8'), mau('#c7ccd1')


_BANH = []     # (Luoi, la banh truoc) - moi banh mot doi tuong rieng `banh-N` de ban do QUAY duoc (dot 3 ngay 14/10/2026, Phase 6)
_VO_LANG = []  # (Luoi, tam, phap tuyen truc lai)


def banh(L, x, y, r, rong, canh=14, nan=5):
    """Banh xe nam trong mat phang YZ, tam (x, y, r): lop den + mam xam o hai mat + `nan` nan hoa. Dung vao MOT `Luoi` rieng (khong
    vao `L`) - ban do tim theo ten `banh-*`, quay quanh truc ngang theo toc do that, banh TRUOC be them theo goc lai."""
    L = Luoi()
    _BANH.append((L, y < 0))
    a, b = Vector((x - rong / 2, y, r)), Vector((x + rong / 2, y, r))
    for dau in (-1, 1):
        tam = Vector((x + dau * (rong / 2 + 0.002), y, r))
        for k in range(nan):
            g = 2 * math.pi * k / nan
            ong(L, tam, tam + Vector((0, math.cos(g), math.sin(g))) * r * 0.6, 0.018 if r > 0.3 else 0.01, VANH, canh=4)
    L.tru(a, b, r, r, LOP, canh=canh)
    for tam, dau in ((a, -1), (b, 1)):
        vong = [tam + Vector((0, math.cos(2 * math.pi * i / canh) * r, math.sin(2 * math.pi * i / canh) * r)) for i in range(canh)]
        trong = [tam + Vector((dau * 0.004, math.cos(2 * math.pi * i / canh) * r * 0.62, math.sin(2 * math.pi * i / canh) * r * 0.62)) for i in range(canh)]
        for i in range(canh):
            j = (i + 1) % canh
            q = [vong[i], vong[j], trong[j], trong[i]]
            L.mat(q if dau == 1 else list(reversed(q)), LOP)
        L.mat(trong if dau == 1 else list(reversed(trong)), VANH)


def ong(L, a, b, bk, mau_, canh=6):
    L.tru(a, b, bk, bk, mau_, canh=canh)


def vo_lang(L, tam, bk, nghieng, hai_chau=False):
    """Vo lang: vong 16 canh (hai chau ngang kieu xe dien doi moi neu `hai_chau`), nghieng `nghieng` rad ve phia nguoi lai, truc lai
    o lai trong `L`; VANH + CHAU la doi tuong rieng `vo-lang` (ban do xoay theo goc lai), kem moc `vo-lang-tam` / `vo-lang-truc`."""
    tam = Vector(tam)
    n = Vector((0, -math.cos(nghieng), -math.sin(nghieng)))   # phap tuyen huong ve dau xe - xuong
    u = Vector((1, 0, 0))
    v = n.cross(u)
    W = Luoi()
    _VO_LANG.append((W, tam, n))
    for i in range(16):
        p = tam + (u * math.cos(2 * math.pi * i / 16) + v * math.sin(2 * math.pi * i / 16)) * bk
        q = tam + (u * math.cos(2 * math.pi * (i + 1) / 16) + v * math.sin(2 * math.pi * (i + 1) / 16)) * bk
        ong(W, p, q, 0.017, DEN, canh=5)
    for dau in ((-1, 1) if hai_chau else (-1, 1, 0)):
        dich = u * dau * bk if dau else -v * bk
        ong(W, tam, tam + dich * 0.95, 0.014, XAM, canh=4)
    W.hop(tuple(tam - n * 0.01), (0.07, 0.05, 0.03), XAM)
    ong(L, tam, tam + n * 0.3, 0.02, DEN, canh=5)


def xong(ten, son, khac, moc):
    """Bien hai `Luoi` thanh hai doi tuong + cac moc, xuat ra <ten>.glb; tra so tam giac."""
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    ds = [son.thanh_doi_tuong('son'), khac.thanh_doi_tuong('khac')]
    for i, (W, truoc) in enumerate(_BANH):
        ds.append(W.thanh_doi_tuong(('banh-truoc-%d' if truoc else 'banh-sau-%d') % i))
    for W, tam, n in _VO_LANG:
        ds.append(W.thanh_doi_tuong('vo-lang'))
        moc = dict(moc, **{'vo-lang-tam': tuple(tam), 'vo-lang-truc': tuple(tam + n * 0.2)})
    _BANH.clear()
    _VO_LANG.clear()
    # Than xe bo tron (dot 3): mat mem theo goc 35 do - goc hop van sac, than cong khong thay canh tam giac.
    for o in ds[:1]:
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        try:
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
        except Exception as e:  # Blender cu khong co toan tu nay: giu mat phang
            print('KHONG LAM MEM DUOC', e)
        o.select_set(False)
    for ten_moc, vi_tri in moc.items():
        e = bpy.data.objects.new(ten_moc, None)
        e.location = vi_tri
        bpy.context.scene.collection.objects.link(e)
        ds.append(e)
    tg = sum(len(o.data.polygons) for o in ds if o.type == 'MESH')
    print(f'XE {ten}: {tg} tam giac')
    xuat(os.path.join(ts[0], ten + '.glb'), ds)
    if len(ts) > 1:
        # Anh xem thu: to tam phan son mot mau de thay ranh gioi son / khong son.
        vl = ds[0].data.materials[0]
        nhan = vl.node_tree.nodes.new('ShaderNodeMixRGB')
        nhan.blend_type = 'MULTIPLY'
        nhan.inputs[0].default_value = 1.0
        nhan.inputs[2].default_value = MAU_XEM.get(ten, (0.75, 0.1, 0.1, 1))
        bsdf = vl.node_tree.nodes['Principled BSDF']
        nguon = bsdf.inputs['Base Color'].links[0].from_socket
        vl.node_tree.links.new(nguon, nhan.inputs[1])
        vl.node_tree.links.new(nhan.outputs[0], bsdf.inputs['Base Color'])
        dai = max(o.dimensions.y for o in ds if o.type == 'MESH')
        anh_xem(os.path.join(ts[1], ten + '.png'), (0, 0, 0.7), dai * 1.9 + 1.2, cao=0.3, goc=-0.75, co=(900, 620))
    return tg


MAU_XEM = {'xe-dap': (0.1, 0.3, 0.7, 1), 'xe-dap-dien': (0.85, 0.5, 0.1, 1), 'xe-may': (0.7, 0.08, 0.08, 1), 'xe-may-dien': (0.2, 0.55, 0.6, 1),
           'o-to': (0.75, 0.76, 0.78, 1), 'xe-dien': (0.1, 0.5, 0.25, 1), 'xe-khach': (0.9, 0.9, 0.92, 1)}


# ------------------------------------------------------------------ XE DAP
def xe_dap():
    S, K = Luoi(), Luoi()
    r = 0.34
    for y in (-0.55, 0.5):
        banh(K, 0, y, r, 0.04)
    truc, co, yen_ = Vector((0, 0.04, 0.3)), Vector((0, -0.4, 0.88)), Vector((0, 0.2, 0.84))
    for a, b in ((truc, yen_), (yen_, co + Vector((0, 0.03, -0.04))), (truc, co + Vector((0, 0.02, -0.14))), (truc, Vector((0, 0.5, r))), (yen_, Vector((0, 0.5, r)))):
        ong(S, a, b, 0.02, TRANG)
    ong(K, co + Vector((0, 0, 0.02)), Vector((0, -0.55, r)), 0.016, CROM)          # cang truoc
    ong(K, co, Vector((0, -0.36, 1.03)), 0.014, CROM)                               # co lai
    ong(K, Vector((-0.27, -0.36, 1.03)), Vector((0.27, -0.36, 1.03)), 0.013, DEN)   # ghi-dong
    ong(K, yen_, Vector((0, 0.22, 0.9)), 0.012, CROM)
    K.hop((0, 0.23, 0.9), (0.15, 0.27, 0.05), YEN)
    ong(K, truc + Vector((-0.06, 0, 0)), truc + Vector((0.06, 0, 0)), 0.07, XAM, canh=10)   # dia xich
    S.hop((0, 0.5, r + 0.33), (0.13, 0.36, 0.02), TRANG)                             # gac-ba-ga
    for x in (-0.05, 0.05):
        ong(K, Vector((x, 0.62, r + 0.33)), Vector((x, 0.5, r)), 0.008, CROM, canh=4)
    return xong('xe-dap', S, K, {'yen': (0, 0.22, 0.97), 'tay-trai': (0.24, -0.36, 1.04), 'tay-phai': (-0.24, -0.36, 1.04),
                                 'ban-dap': (0, 0.04, 0.3), 'chan-trai': (0.11, 0.04, 0.3), 'chan-phai': (-0.11, 0.04, 0.3)})


# ------------------------------------------------------------------ XE DAP DIEN
def xe_dap_dien():
    S, K = Luoi(), Luoi()
    r = 0.25
    for y in (-0.56, 0.5):
        banh(K, 0, y, r, 0.07)
    co = Vector((0, -0.42, 0.72))
    ong(S, co, Vector((0, -0.2, 0.3)), 0.035, TRANG)                 # suon chinh vong xuong
    S.hop((0, -0.02, 0.24), (0.2, 0.42, 0.07), TRANG)                # san de chan
    S.hop((0, 0.28, 0.24), (0.22, 0.4, 0.36), TRANG)                 # hop binh duoi yen
    S.hop((0, 0.5, r + 0.26), (0.2, 0.3, 0.05), TRANG)               # chan bun sau
    K.hop((0, 0.24, 0.62), (0.26, 0.3, 0.07), YEN)                   # yen truoc
    K.hop((0, 0.56, 0.6), (0.22, 0.26, 0.05), YEN)                   # yen sau
    ong(K, co + Vector((0, 0, 0.04)), Vector((0, -0.56, r)), 0.02, DEN)
    ong(K, co, Vector((0, -0.38, 0.98)), 0.018, CROM)
    ong(K, Vector((-0.27, -0.38, 0.98)), Vector((0.27, -0.38, 0.98)), 0.014, DEN)
    K.hop((0, -0.62, 0.62), (0.3, 0.22, 0.2), XAM)                   # gio truoc
    K.hop((0, -0.5, 0.86), (0.1, 0.05, 0.08), DEN_PHA)
    K.hop((0, 0.71, 0.5), (0.1, 0.03, 0.05), DEN_HAU)
    return xong('xe-dap-dien', S, K, {'yen': (0, 0.24, 0.76), 'tay-trai': (0.24, -0.38, 0.99), 'tay-phai': (-0.24, -0.38, 0.99),
                                      'chan-trai': (0.07, -0.04, 0.34), 'chan-phai': (-0.07, -0.04, 0.34)})


# ------------------------------------------------------------------ XE MAY (xe so pho thong)
def xe_may():
    S, K = Luoi(), Luoi()
    r = 0.29
    for y in (-0.62, 0.6):
        banh(K, 0, y, r, 0.085)
    S.hop((0, -0.34, 0.3), (0.4, 0.07, 0.55), TRANG)                 # yem chan gio
    S.hop((0, 0.08, 0.32), (0.24, 0.82, 0.3), TRANG)                 # than giua
    S.hop((0, 0.62, 0.52), (0.2, 0.34, 0.14), TRANG)                 # duoi xe
    S.hop((0, -0.42, 0.86), (0.3, 0.2, 0.16), TRANG)                 # dau den
    S.hop((0, -0.62, r + 0.3), (0.12, 0.34, 0.04), TRANG)            # chan bun truoc
    K.hop((0, 0.2, 0.62), (0.28, 0.72, 0.1), YEN)                    # yen dai
    K.hop((0, -0.53, 0.89), (0.16, 0.02, 0.1), DEN_PHA)
    K.hop((0, 0.8, 0.56), (0.14, 0.02, 0.07), DEN_HAU)
    K.hop((0, 0.82, 0.42), (0.2, 0.01, 0.1), BIEN)
    for x in (-0.05, 0.05):
        ong(K, Vector((x, -0.42, 0.84)), Vector((x, -0.62, r)), 0.02, CROM)
    ong(K, Vector((-0.31, -0.4, 1.0)), Vector((0.31, -0.4, 1.0)), 0.015, DEN)
    for x in (-0.24, 0.24):
        ong(K, Vector((x, -0.4, 1.0)), Vector((x * 1.25, -0.36, 1.16)), 0.006, DEN, canh=4)   # can guong
        K.hop((x * 1.25, -0.36, 1.13), (0.09, 0.015, 0.06), XAM)
    ong(K, Vector((-0.15, 0.25, 0.3)), Vector((-0.17, 0.82, 0.36)), 0.045, CROM, canh=8)       # ong xa ben phai
    ong(K, Vector((-0.2, -0.06, 0.3)), Vector((0.2, -0.06, 0.3)), 0.014, DEN)                  # gac chan
    K.hop((0, 0.05, 0.2), (0.2, 0.36, 0.14), XAM)                    # may
    return xong('xe-may', S, K, {'yen': (0, 0.14, 0.76), 'tay-trai': (0.27, -0.4, 1.01), 'tay-phai': (-0.27, -0.4, 1.01),
                                 'chan-trai': (0.17, -0.08, 0.34), 'chan-phai': (-0.17, -0.08, 0.34)})


# ------------------------------------------------------------------ XE MAY DIEN (tay ga, san phang)
def xe_may_dien():
    """
    XE MAY DIEN TAY GA (dang xe dien Viet Nam doi moi - KHONG logo): yem truoc bo tron lien voi coc lai, den tron LED tren yem, san de
    chan phang, than sau cong lien mot khoi duoi yen, dai den hau mong; banh 12 inch, dong co trong banh sau.
    """
    S, K = Luoi(), Luoi()
    r = 0.24
    for y in (-0.62, 0.56):
        banh(K, 0, y, r, 0.11, canh=14, nan=6)
    # Than sau: tu sau san de chan toi duoi xe, cao dan va hep dan.
    DAY_ = [(-0.02, 0.26), (0.3, 0.3), (0.8, 0.46)]
    DINH_ = [(-0.02, 0.52), (0.3, 0.64), (0.8, 0.66)]
    RONG_ = [(-0.02, 0.17), (0.45, 0.17), (0.8, 0.1)]
    loft(S, [vong_sieu(0, (noi(DAY_, y) + noi(DINH_, y)) / 2, noi(RONG_, y), (noi(DINH_, y) - noi(DAY_, y)) / 2, y, n=16, mu=4.0)
             for y in [-0.02 + 0.82 * k / 9 for k in range(10)]], TRANG)
    # Yem truoc: cac vong NGANG (mat XY) xep theo chieu cao, nghieng ve sau theo coc lai.
    yem = []
    for k in range(9):
        z = 0.28 + 0.68 * k / 8
        cy = -0.44 + 0.12 * (z - 0.28)
        w, d = 0.19 + 0.03 * math.sin(math.pi * k / 8), 0.07 + 0.05 * k / 8
        yem.append([Vector((w * math.copysign(abs(math.cos(g)) ** 0.5, math.cos(g)), cy + d * math.copysign(abs(math.sin(g)) ** 0.5, math.sin(g)), z))
                    for g in [2 * math.pi * q / 14 for q in range(14)]])
    loft(S, yem, TRANG)
    K.hop((0, -0.12, 0.24), (0.36, 0.46, 0.05), DEN)                            # san de chan
    K.tru(Vector((0, -0.5, 0.78)), Vector((0, -0.54, 0.78)), 0.075, 0.07, DEN_PHA, canh=14, nap=True)   # den tron LED
    S.hop((0, -0.36, 0.95), (0.5, 0.16, 0.08), TRANG)                            # op tay lai
    K.hop((0, -0.36, 1.0), (0.18, 0.1, 0.02), mau('#1e3a5f'))                     # dong ho so
    loft(K, [vong_sieu(0, 0.68, 0.15, 0.04, y, n=12, mu=3.0) for y in [-0.02 + 0.66 * k / 5 for k in range(6)]], YEN)   # yen
    K.hop((0, 0.81, 0.58), (0.18, 0.02, 0.03), DEN_HAU)
    K.hop((0, 0.82, 0.42), (0.18, 0.01, 0.1), BIEN)
    ong(K, Vector((0, -0.44, 0.84)), Vector((0, -0.62, r)), 0.03, DEN)
    ong(K, Vector((-0.32, -0.38, 0.99)), Vector((0.32, -0.38, 0.99)), 0.016, DEN)
    for x in (-0.24, 0.24):
        ong(K, Vector((x, -0.38, 0.99)), Vector((x * 1.25, -0.34, 1.15)), 0.006, DEN, canh=4)
        K.hop((x * 1.25, -0.34, 1.12), (0.09, 0.015, 0.06), XAM)
    return xong('xe-may-dien', S, K, {'yen': (0, 0.22, 0.78), 'tay-trai': (0.27, -0.38, 1.0), 'tay-phai': (-0.27, -0.38, 1.0),
                                      'chan-trai': (0.1, -0.12, 0.3), 'chan-phai': (-0.1, -0.12, 0.3)})


# ------------------------------------------------------------------ DUNG THAN BO TRON (dot 3 ngay 14/10/2026, Phase 6)
def vong_sieu(cx, cz, w, h, y, n=18, mu=5.0):
    """Vong sieu e-lip trong mat phang XZ tai do sau `y`: vuong ma bo tron (mu cang lon cang vuong)."""
    ra = []
    for k in range(n):
        g = 2 * math.pi * k / n
        c, s_ = math.cos(g), math.sin(g)
        ra.append(Vector((cx + w * math.copysign(abs(c) ** (2 / mu), c), y, cz + h * math.copysign(abs(s_) ** (2 / mu), s_))))
    return ra


def loft(L, vongs, mau_, nap=True):
    """Noi cac vong (cung so dinh) thanh mat ong kin; `nap` = bit hai dau bang quat tam giac."""
    for a, b in zip(vongs, vongs[1:]):
        n = len(a)
        for k in range(n):
            L.mat([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]], mau_)
    if nap:
        for v, dao in ((vongs[0], True), (vongs[-1], False)):
            tam = sum(v, Vector()) / len(v)
            for k in range(len(v)):
                tri = [v[k], v[(k + 1) % len(v)], tam]
                L.mat(list(reversed(tri)) if dao else tri, mau_)


def noi(bang, y):
    """Noi suy tuyen tinh theo bang [(y, gia tri)] da sap xep."""
    if y <= bang[0][0]:
        return bang[0][1]
    for (y0, a), (y1, b) in zip(bang, bang[1:]):
        if y <= y1:
            return a + (b - a) * (y - y0) / (y1 - y0)
    return bang[-1][1]


# ------------------------------------------------------------------ O TO (dang SUV co nho kieu xe dien Viet Nam - KHONG logo)
def o_to():
    """
    O TO 4,5 x 1,8 m (giu kich thuoc va cham `KICH_XE`): than duoi bo tron dung tu 23 mat cat, cum kinh vat sau, mui ngan; dai den
    chu V xoe hai canh ngang mat truoc (cho logo de TRONG), den pha nho ben duoi, dai den hau lien ngang duoi sau; op vom banh +
    bau xe den; mam 5 chau 19 inch. Noi that: tap-lo phang, man hinh noi o GIUA, vo lang hai chau, ghe truoc / sau.
    """
    S, K = Luoi(), Luoi()
    R, D = 1.8, 4.5
    for x in (-0.8, 0.8):
        for y in (-1.42, 1.38):
            banh(K, x, y, 0.36, 0.24)
    # Than duoi: day 0,5 m giua hai banh (hoc banh lo ra), 0,3 m o hai dau xe; mep tren = vai xe, ngan mui doc xuong truoc.
    DAY = [(-2.25, 0.32), (-1.86, 0.32), (-1.8, 0.52), (1.76, 0.52), (1.84, 0.34), (2.25, 0.36)]
    DINH = [(-2.25, 0.7), (-2.0, 0.84), (-1.5, 0.92), (-1.12, 0.98), (1.9, 1.02), (2.25, 0.96)]
    RONG = [(-2.25, 0.74), (-2.05, 0.84), (-1.5, 0.9), (1.7, 0.9), (2.1, 0.86), (2.25, 0.78)]
    vongs = []
    for i in range(23):
        y = -2.25 + D * i / 22
        zb, zt, w = noi(DAY, y), noi(DINH, y), noi(RONG, y)
        # Hai dau bo tron them (khong cat phang): thu be ngang / be cao o 4% dau cuoi.
        thu = 0.86 if i in (0, 22) else 1.0
        vongs.append(vong_sieu(0, (zb + zt) / 2, w * thu, (zt - zb) / 2 * thu, y, n=20, mu=6.0))
    loft(S, vongs, TRANG)
    # Cum kinh: tu chan kinh lai (-1,12) toi duoi xe (2,02); kinh lai doc, mai phang, kinh hau vat.
    MAI = [(-1.12, 1.0), (-0.32, 1.62), (1.55, 1.63), (2.02, 1.24)]
    vk = []
    for i in range(16):
        y = -1.12 + 3.14 * i / 15
        zb, zt = 0.98, noi(MAI, y)
        wb, wr = noi(RONG, y) - 0.06, noi(RONG, y) - 0.2
        h = max(0.02, zt - zb)
        vk.append([Vector(p) for p in [(-wb, y, zb), (-wb + 0.03, y, zb + 0.35 * h), (-wr - 0.03, y, zt - 0.04), (-wr + 0.08, y, zt), (wr - 0.08, y, zt), (wr + 0.03, y, zt - 0.04), (wb - 0.03, y, zb + 0.35 * h), (wb, y, zb)]])
    loft(K, vk, KINH, nap=False)
    # Mai son (noi nhe tren kinh) + cot A / B / C son.
    vm = [vong_sieu(0, 1.645, noi(RONG, y) - 0.19, 0.022, y, n=12, mu=8.0) for y in [-0.3 + 1.85 * i / 7 for i in range(8)]]
    loft(S, vm, TRANG)
    for dau in (-1, 1):
        for y0, y1 in ((-1.1, -0.34),):
            S.dai([Vector((dau * (noi(RONG, y0) - 0.05), y0, 1.0)), Vector((dau * (noi(RONG, y1) - 0.19), y1, 1.6))], 0.07, TRANG)
        for y in (0.3, 1.45):
            S.dai([Vector((dau * (noi(RONG, y) - 0.055), y, 1.0)), Vector((dau * (noi(RONG, y) - 0.19), y, 1.62))], 0.11, TRANG)
        K.hop((dau * 0.93, -1.0, 0.98), (0.14, 0.06, 0.09), DEN)                   # guong
        for y in (-1.42, 1.38):
            K.hop((dau * 0.9, y, 0.74), (0.06, 1.0, 0.08), DEN)                    # op vom banh
        K.hop((dau * 0.9, -0.02, 0.4), (0.04, 2.6, 0.16), DEN)                   # bau xe
        K.hop((dau * 0.66, -2.24, 0.62), (0.28, 0.04, 0.07), DEN_PHA)            # den pha
    # Dai den chu V: hai canh tu hai goc mat truoc xuong giua (cho logo de trong).
    K.dai([Vector((-0.74, -2.2, 0.8)), Vector((-0.3, -2.27, 0.76)), Vector((-0.06, -2.28, 0.7))], 0.03, DEN_PHA)
    K.dai([Vector((0.06, -2.28, 0.7)), Vector((0.3, -2.27, 0.76)), Vector((0.74, -2.2, 0.8))], 0.03, DEN_PHA)
    K.hop((0, -2.26, 0.28), (1.2, 0.06, 0.16), DEN)                              # luoi duoi
    K.hop((0, 2.27, 0.9), (1.52, 0.04, 0.05), DEN_HAU)                            # dai den hau lien ngang
    for x in (-0.72, 0.72):
        K.hop((x, 2.24, 0.76), (0.05, 0.04, 0.14), DEN_HAU)
    K.hop((0, 2.27, 0.5), (0.5, 0.02, 0.13), BIEN)
    K.hop((0, -2.29, 0.44), (0.5, 0.02, 0.12), BIEN)
    # Noi that.
    K.hop((0, -0.2, 0.5), (R - 0.16, 3.7, 0.08), DEN)                            # san
    K.hop((0, -1.08, 0.82), (R - 0.24, 0.32, 0.14), DEN)                         # tap-lo phang
    K.hop((0, -0.96, 0.96), (0.4, 0.02, 0.24), mau('#1e3a5f'))                    # man hinh noi giua
    for x in (0.38, -0.38):
        ghe(K, x, -0.42, 0.58)
    ghe(K, 0, 0.7, 0.58, rong=1.36)
    vo_lang(K, (0.38, -0.86, 1.02), 0.18, 0.42, hai_chau=True)
    # Dot 8 P4 (Y5): noi that them - guong chieu hau trong, cum dong ho sau vo lang, can so + bau ghe giua, op cua, tay nam.
    K.hop((0, -0.5, 1.56), (0.24, 0.03, 0.07), DEN)                              # guong trong
    K.hop((0.38, -1.0, 0.95), (0.3, 0.04, 0.1), mau('#1e3a5f'))                  # cum dong ho
    K.hop((0, -0.62, 0.62), (0.2, 0.5, 0.14), DEN)                               # bau ghe giua
    ong(K, Vector((0, -0.75, 0.68)), Vector((0, -0.72, 0.84)), 0.014, CROM, canh=6)   # can so
    for dau in (-1, 1):
        K.hop((dau * 0.84, -0.2, 0.8), (0.04, 2.4, 0.24), XAM)                   # op cua trong
        K.hop((dau * 0.92, -0.35, 0.92), (0.03, 0.14, 0.03), CROM)               # tay nam cua
    return xong('o-to', S, K, {'yen': (0.38, -0.4, 0.82), 'tay-trai': (0.38 + 0.165, -0.87, 1.03), 'tay-phai': (0.38 - 0.165, -0.87, 1.03),
                               'chan-trai': (0.38 + 0.1, -1.05, 0.56), 'chan-phai': (0.38 - 0.1, -1.05, 0.56)})


# ------------------------------------------------------------------ O TO 7 CHO DANG HOP (ban truoc dot 3 - giu de doi chieu, khong xuat)
def ghe(K, x, y, z, rong=0.48):
    K.hop((x, y, z), (rong, 0.46, 0.12), NEM)
    K.hop((x, y + 0.24, z), (rong, 0.1, 0.62), NEM)


def o_to_cu():
    S, K = Luoi(), Luoi()
    R, D = 1.76, 4.5
    y0 = -D / 2
    for x in (-0.8, 0.8):
        for y in (-1.42, 1.38):
            banh(K, x, y, 0.33, 0.22)
    S.hop((0, 0, 0.3), (R, D, 0.6), TRANG)                           # than duoi
    S.hop((0, y0 + 0.62, 0.9), (R - 0.1, 1.2, 0.1), TRANG)           # nap may
    S.hop((0, 0.42, 1.6), (R - 0.14, 3.2, 0.07), TRANG)              # noc
    for x in (-(R / 2 - 0.07), R / 2 - 0.07):
        S.hop((x, -1.02, 0.9), (0.08, 0.08, 0.7), TRANG)             # cot A
        S.hop((x, 0.0, 0.9), (0.08, 0.1, 0.7), TRANG)                # cot B
        S.hop((x, 1.0, 0.9), (0.08, 0.1, 0.7), TRANG)                # cot C
        S.hop((x, 1.96, 0.9), (0.08, 0.12, 0.7), TRANG)              # cot D
        K.hop((x, 1.48, 0.92), (0.03, 0.86, 0.66), KINH)             # kinh hong sau
        K.hop((x * 1.03, -1.0, 0.98), (0.12, 0.05, 0.09), DEN)       # guong
    K.hop((0, 2.0, 0.92), (R - 0.3, 0.03, 0.66), KINH)               # kinh hau
    S.hop((0, 2.16, 0.9), (R - 0.1, 0.12, 0.08), TRANG)
    K.hop((0, y0 - 0.04, 0.3), (R + 0.02, 0.1, 0.22), DEN)           # can truoc
    K.hop((0, D / 2 + 0.02, 0.3), (R + 0.02, 0.1, 0.22), DEN)        # can sau
    K.hop((0, y0 - 0.02, 0.62), (0.9, 0.04, 0.16), DEN)              # luoi tan nhiet
    for x in (-0.68, 0.68):
        K.hop((x, y0 - 0.02, 0.66), (0.32, 0.04, 0.12), DEN_PHA)
        K.hop((x, D / 2 + 0.01, 0.72), (0.3, 0.04, 0.14), DEN_HAU)
    K.hop((0, D / 2 + 0.03, 0.5), (0.5, 0.02, 0.13), BIEN)
    K.hop((0, -0.2, 0.3), (R - 0.12, 3.9, 0.12), DEN)                # san trong xe
    K.hop((0, -1.12, 0.72), (R - 0.2, 0.3, 0.2), DEN)                # tap-lo
    for x in (0.38, -0.38):
        ghe(K, x, -0.42, 0.5)
    ghe(K, 0, 0.55, 0.5, rong=1.36)
    ghe(K, 0, 1.45, 0.5, rong=1.3)
    vo_lang(K, (0.38, -0.86, 1.0), 0.17, 0.45)
    return xong('o-to', S, K, {'yen': (0.38, -0.4, 0.74), 'tay-trai': (0.38 + 0.15, -0.87, 1.02), 'tay-phai': (0.38 - 0.15, -0.87, 1.02),
                               'chan-trai': (0.38 + 0.1, -1.0, 0.46), 'chan-phai': (0.38 - 0.1, -1.0, 0.46)})


# ------------------------------------------------------------------ XE DIEN DU LICH (cho khach, than ho)
def xe_dien():
    S, K = Luoi(), Luoi()
    R, D = 1.5, 4.4
    y0 = -D / 2
    for x in (-0.66, 0.66):
        for y in (-1.5, 1.45):
            banh(K, x, y, 0.28, 0.18)
    S.hop((0, 0, 0.3), (R, D, 0.3), TRANG)                           # san xe
    S.hop((0, y0 + 0.3, 0.6), (R - 0.06, 0.6, 0.4), TRANG)           # mui truoc
    S.hop((0, 0.12, 1.98), (R + 0.08, D - 0.3, 0.07), TRANG)         # mai
    K.hop((0, 0.12, 1.94), (R - 0.1, D - 0.5, 0.04), NEM)            # tran
    for x in (-(R / 2 - 0.04), R / 2 - 0.04):
        for y in (-1.55, -0.2, 1.1, 2.05):
            K.hop((x, y, 0.6), (0.05, 0.05, 1.36), DEN)              # cot mai
    K.hop((0, y0 + 0.62, 1.0), (R - 0.1, 0.03, 0.02), DEN)           # vien kinh chan gio (kinh de trong)
    for x in (-0.5, 0.5):
        K.hop((x, y0 - 0.02, 0.72), (0.26, 0.04, 0.12), DEN_PHA)
        K.hop((x, D / 2, 0.42), (0.2, 0.03, 0.1), DEN_HAU)
    K.hop((0, y0 - 0.03, 0.3), (R, 0.08, 0.16), DEN)
    for y in (-0.95, 0.0, 0.95):                                     # ba hang ghe huong truoc
        K.hop((0, y, 0.6), (R - 0.14, 0.44, 0.14), NEM)
        K.hop((0, y + 0.24, 0.6), (R - 0.14, 0.08, 0.6), NEM)
    K.hop((0, 1.72, 0.6), (R - 0.14, 0.44, 0.14), NEM)               # hang cuoi quay lung ra sau
    K.hop((0, 1.48, 0.6), (R - 0.14, 0.08, 0.6), NEM)
    vo_lang(K, (0.4, -1.42, 1.06), 0.17, 0.5)
    K.hop((0, -1.6, 0.6), (R - 0.2, 0.2, 0.32), DEN)                 # bang dieu khien
    return xong('xe-dien', S, K, {'yen': (0.4, -0.93, 0.84), 'tay-trai': (0.55, -1.43, 1.08), 'tay-phai': (0.25, -1.43, 1.08),
                                  'chan-trai': (0.5, -1.45, 0.64), 'chan-phai': (0.3, -1.45, 0.64)})


# ------------------------------------------------------------------ XE KHACH 16 CHO
def xe_khach():
    """
    XE KHACH 16 CHO theo kich thuoc that (dot 8 P4, Y5 - mau chung dang van 16 cho pho bien: dai 6,0 m, rong 2,0 m, cao 2,36 m, chieu
    dai co so 3,75 m): mui ngan doc, kinh lai lon, 4 hang ghe khach + hang cuoi, cua truot ben phai, guong chieu hau tai tho,
    noi that: tap-lo, cum dong ho, guong trong, can so, tay vin tran.
    """
    S, K = Luoi(), Luoi()
    R, D = 2.0, 6.0
    y0 = -D / 2
    for x in (-0.86, 0.86):
        for y in (-1.95, 1.8):
            banh(K, x, y, 0.36, 0.24)
    S.hop((0, 0.25, 0.36), (R, D - 0.5, 0.92), TRANG)                # than duoi (toi mep cua so)
    S.hop((0, y0 + 0.36, 0.5), (R - 0.04, 0.72, 0.6), TRANG)          # mui ngan
    S.hop((0, 0.25, 2.3), (R - 0.08, D - 0.62, 0.08), TRANG)          # noc
    K.hop((0, 0.25, 0.98), (R + 0.01, D - 0.6, 0.07), XAM)           # dai trang tri
    for x in (-(R / 2 - 0.05), R / 2 - 0.05):
        for y in (-2.25, -1.35, -0.25, 0.85, 1.95, 2.9):
            S.hop((x, y, 1.3), (0.08, 0.1, 1.02), TRANG)             # cot
        for a, b in ((-1.35, -0.25), (-0.25, 0.85), (0.85, 1.95), (1.95, 2.9)):
            K.hop((x, (a + b) / 2, 1.32), (0.03, b - a - 0.1, 0.94), KINH)   # kinh hong (phan khach)
        K.hop((x, -1.8, 1.4), (0.03, 0.8, 0.7), KINH)                # kinh cua lai / phu
        ong(K, Vector((x * 1.0, -2.3, 1.55)), Vector((x * 1.16, -2.36, 1.62)), 0.012, DEN, canh=4)   # can guong
        K.hop((x * 1.17, -2.36, 1.48), (0.06, 0.14, 0.26), DEN)      # guong tai tho
    K.hop((0, -2.32, 1.42), (R - 0.12, 0.05, 0.92), KINH)            # kinh lai lon
    K.hop((0, D / 2 - 0.05, 1.32), (R - 0.3, 0.03, 0.9), KINH)       # kinh hau
    S.hop((0, D / 2 - 0.05, 1.3), (R - 0.02, 0.06, 0.14), TRANG)
    K.hop((-R / 2 - 0.005, 0.1, 0.5), (0.01, 1.1, 1.72), XAM)         # vien cua truot ben phai (z = DAY hop)
    K.hop((0, y0 - 0.02, 0.36), (R + 0.02, 0.1, 0.28), DEN)          # can truoc
    K.hop((0, D / 2 + 0.02, 0.36), (R + 0.02, 0.1, 0.24), DEN)
    K.hop((0, y0 - 0.01, 0.7), (1.0, 0.04, 0.2), DEN)                # luoi tan nhiet
    for x in (-0.76, 0.76):
        K.hop((x, y0 - 0.01, 0.78), (0.32, 0.04, 0.16), DEN_PHA)
        K.hop((x, D / 2 + 0.01, 0.92), (0.2, 0.04, 0.32), DEN_HAU)
    K.hop((0, D / 2 + 0.03, 0.62), (0.5, 0.02, 0.13), BIEN)
    K.hop((0, y0 - 0.02, 0.44), (0.5, 0.02, 0.12), BIEN)
    # Noi that.
    K.hop((0, 0.25, 0.7), (R - 0.14, D - 0.7, 0.1), DEN)             # san
    K.hop((0, -2.12, 1.12), (R - 0.2, 0.42, 0.22), DEN)              # tap-lo
    K.hop((0.5, -2.02, 1.27), (0.36, 0.04, 0.14), mau('#1e3a5f'))    # cum dong ho
    K.hop((0, -2.26, 2.08), (0.26, 0.04, 0.08), DEN)                 # guong trong
    ong(K, Vector((0, -1.9, 1.05)), Vector((0, -1.86, 1.28)), 0.014, CROM, canh=6)   # can so
    for x in (-0.6, 0.6):
        ong(K, Vector((x, -1.0, 2.12)), Vector((x, 2.6, 2.12)), 0.012, CROM, canh=6)  # tay vin tran
    for x in (0.5, -0.5):
        ghe(K, x, -1.5, 0.92)
    for y in (-0.45, 0.45, 1.35, 2.2):
        ghe(K, 0.35, y, 0.92, rong=0.98)
        ghe(K, -0.68, y, 0.92, rong=0.46)
    ghe(K, 0, 2.85, 0.92, rong=1.76)
    vo_lang(K, (0.5, -1.94, 1.4), 0.2, 0.6)
    return xong('xe-khach', S, K, {'yen': (0.5, -1.48, 1.16), 'tay-trai': (0.67, -1.95, 1.42), 'tay-phai': (0.33, -1.95, 1.42),
                                   'chan-trai': (0.6, -2.02, 0.86), 'chan-phai': (0.4, -2.02, 0.86)})


# ------------------------------------------------------------------ XE TU DONG CHO HANG / CONG TRINH (dot 9 Q7, Z27)
# Chi xe tu dong (nguoi choi khong lai): xe tai nho, xe ben, may cay tay (keo ro-mooc), may ui, may xuc banh xich, xe cau.
# Mau chung, khong logo; ngan sach <= 2.000 tam giac moi xe. Son (phan TRANG) duoc ban do to mau: xe tai / xe ben / xe cau theo
# bang mau xe tai, may cong trinh mau vang cam cong nghiep.
VANG_CN, XICH = mau('#e0a21a'), mau('#2b2b2b')


def xich(K, x, y0, y1, r, rong):
    """Banh xich: hop dai + hai banh dan o hai dau (khong quay)."""
    K.hop((x, (y0 + y1) / 2, 0.02), (rong, y1 - y0, r * 2 - 0.04), XICH)
    for y in (y0 + r, y1 - r):
        K.tru(Vector((x - rong / 2 - 0.01, y, r)), Vector((x + rong / 2 + 0.01, y, r)), r, r, XAM, canh=10)


def cabin_tai(S, K, y_mui, rong, cao=1.55):
    """Cabin xe tai mui bang: than + kinh truoc + kinh ben + den + guong."""
    S.hop((0, y_mui + 0.8, 0.55), (rong, 1.6, cao), TRANG)
    K.hop((0, y_mui - 0.01, 0.55 + cao * 0.5), (rong - 0.2, 0.04, cao * 0.42), KINH)
    for x in (-rong / 2 - 0.005, rong / 2 + 0.005):
        K.hop((x, y_mui + 0.55, 0.55 + cao * 0.5), (0.01, 0.8, cao * 0.4), KINH)
        K.hop((x * 1.12, y_mui + 0.15, 0.55 + cao * 0.55), (0.05, 0.12, 0.28), DEN)
    for x in (-rong / 2 + 0.25, rong / 2 - 0.25):
        K.hop((x, y_mui - 0.02, 0.62), (0.3, 0.04, 0.14), DEN_PHA)
    K.hop((0, y_mui - 0.03, 0.42), (rong + 0.04, 0.1, 0.2), DEN)
    K.hop((0, y_mui - 0.04, 0.5), (0.5, 0.02, 0.12), BIEN)


def xe_tai():
    """Xe tai nho 2,5 tan: cabin mui bang + thung hang thanh go/thep, 4 banh (sau kep)."""
    S, K = Luoi(), Luoi()
    R, D = 1.9, 5.6
    y0 = -D / 2
    for x in (-0.82, 0.82):
        banh(K, x, y0 + 1.0, 0.4, 0.26)
        banh(K, x, D / 2 - 1.2, 0.4, 0.34)
    K.hop((0, 0.2, 0.42), (1.0, D - 0.6, 0.18), DEN)                 # khung gam
    cabin_tai(S, K, y0, R)
    S.hop((0, 0.95, 0.85), (R + 0.05, 3.4, 0.12), TRANG)              # san thung
    for x in (-(R + 0.05) / 2, (R + 0.05) / 2):
        S.hop((x, 0.95, 0.97), (0.05, 3.4, 0.62), TRANG)              # thanh thung ben
    S.hop((0, 2.62, 0.97), (R + 0.05, 0.05, 0.62), TRANG)             # bung sau
    S.hop((0, -0.72, 0.97), (R + 0.05, 0.05, 1.0), TRANG)             # vach truoc thung
    for x in (-0.7, 0.7):
        K.hop((x, D / 2 + 0.01, 0.6), (0.18, 0.03, 0.12), DEN_HAU)
    K.hop((0, D / 2 + 0.02, 0.45), (0.5, 0.02, 0.12), BIEN)
    return xong('xe-tai', S, K, {'yen': (0.45, y0 + 0.95, 1.05)})


def xe_ben():
    """Xe ben (tu do) 3 chan: cabin + thung ben thep nghieng hop vat ve sau, 6 banh."""
    S, K = Luoi(), Luoi()
    R, D = 2.3, 6.8
    y0 = -D / 2
    for x in (-1.0, 1.0):
        banh(K, x, y0 + 1.2, 0.48, 0.32)
        for y in (D / 2 - 2.1, D / 2 - 0.9):
            banh(K, x, y, 0.48, 0.4)
    K.hop((0, 0.3, 0.5), (1.1, D - 0.6, 0.24), DEN)
    cabin_tai(S, K, y0, R, cao=1.7)
    # Thung ben: day + hai thanh vat + vach truoc cao (che cabin) + cua sau.
    S.hop((0, 1.25, 1.0), (R, 4.2, 0.12), TRANG)
    for x in (-R / 2, R / 2):
        S.mat([Vector((x, -0.85, 1.1)), Vector((x, 3.35, 1.1)), Vector((x, 3.35, 2.0)), Vector((x, -0.85, 2.25))] if x > 0 else
              [Vector((x, -0.85, 2.25)), Vector((x, 3.35, 2.0)), Vector((x, 3.35, 1.1)), Vector((x, -0.85, 1.1))], TRANG)
    S.hop((0, -0.88, 1.1), (R, 0.06, 1.35), TRANG)
    S.hop((0, -0.6, 2.45), (R, 0.6, 0.06), TRANG)                     # mai che cabin
    S.hop((0, 3.36, 1.1), (R, 0.06, 0.9), TRANG)
    K.hop((0, 0.3, 1.15), (0.25, 0.4, 0.4), XAM)                      # xi lanh nang ben
    for x in (-0.9, 0.9):
        K.hop((x, D / 2 + 0.01, 0.75), (0.2, 0.03, 0.14), DEN_HAU)
    return xong('xe-ben', S, K, {'yen': (0.55, y0 + 1.0, 1.15)})


def may_cay():
    """May cay tay (cong nong) keo ro-mooc: dau may 2 banh lon + tay lai dai, nguoi lai ngoi tren mep ro-mooc."""
    S, K = Luoi(), Luoi()
    for x in (-0.42, 0.42):
        banh(K, x, -1.35, 0.42, 0.22, nan=6)
    S.hop((0, -1.45, 0.62), (0.5, 0.75, 0.42), TRANG)                 # dong co
    K.hop((0, -1.85, 0.9), (0.34, 0.12, 0.3), XAM)                   # ket nuoc
    K.tru(Vector((0, -1.2, 1.15)), Vector((0, -1.2, 1.55)), 0.04, 0.04, DEN)   # ong xa
    for x in (-0.35, 0.35):
        ong(K, Vector((x * 0.6, -1.15, 0.85)), Vector((x, -0.35, 1.05)), 0.025, DEN)   # tay lai
    K.hop((0, -0.35, 1.0), (0.75, 0.05, 0.05), DEN)
    # Ro-mooc: san go + thanh ben thap + 2 banh.
    S.hop((0, 0.75, 0.55), (1.4, 1.9, 0.1), TRANG)
    for x in (-0.7, 0.7):
        S.hop((x, 0.75, 0.65), (0.04, 1.9, 0.3), TRANG)
    S.hop((0, 1.7, 0.65), (1.4, 0.04, 0.3), TRANG)
    for x in (-0.78, 0.78):
        banh(K, x, 1.0, 0.3, 0.14, nan=5)
    K.hop((0, -0.2, 0.5), (0.1, 0.9, 0.08), DEN)                     # cang noi
    return xong('may-cay', S, K, {'yen': (0.0, -0.05, 0.85)})


def may_ui():
    """May ui banh xich: than may + cabin khung kinh + luoi ui cong phia truoc + hai tay don."""
    S, K = Luoi(), Luoi()
    for x in (-1.05, 1.05):
        xich(K, x, -1.6, 1.6, 0.42, 0.5)
    S.hop((0, 0.2, 0.75), (1.6, 2.6, 0.75), TRANG)                    # than / dong co
    S.hop((0, 0.9, 1.5), (1.3, 1.2, 1.2), TRANG)                      # cabin
    for x in (-0.66, 0.66):
        K.hop((x, 0.9, 1.75), (0.02, 1.0, 0.75), KINH)
    K.hop((0, 0.29, 1.75), (1.1, 0.02, 0.75), KINH)
    K.tru(Vector((0.4, -0.6, 1.5)), Vector((0.4, -0.6, 2.2)), 0.06, 0.06, DEN)  # ong xa
    S.mat([Vector((-1.5, -2.35, 0.05)), Vector((1.5, -2.35, 0.05)), Vector((1.5, -2.15, 1.25)), Vector((-1.5, -2.15, 1.25))], TRANG)  # luoi ui
    S.mat([Vector((-1.5, -2.15, 1.25)), Vector((1.5, -2.15, 1.25)), Vector((1.5, -2.35, 0.05)), Vector((-1.5, -2.35, 0.05))], TRANG)
    for x in (-0.95, 0.95):
        ong(K, Vector((x, -2.15, 0.5)), Vector((x, -0.9, 0.6)), 0.07, XAM)
    return xong('may-ui', S, K, {'yen': (0.0, 0.95, 1.6)})


def may_xuc():
    """May xuc banh xich: xich + mam xoay + cabin ben trai + can (boom) gap hai doan + gau xuc."""
    S, K = Luoi(), Luoi()
    for x in (-1.05, 1.05):
        xich(K, x, -1.7, 1.7, 0.38, 0.55)
    K.hop((0, 0, 0.72), (1.5, 1.5, 0.22), XAM)                       # mam xoay
    S.hop((0, 0.45, 0.94), (2.3, 2.2, 0.9), TRANG)                    # than tren / doi trong
    S.hop((0.6, -0.45, 0.94), (0.95, 1.1, 1.65), TRANG)               # cabin (ben trai = +X)
    K.hop((0.6, -1.005, 1.25), (0.85, 0.02, 1.15), KINH)
    K.hop((1.08, -0.45, 1.3), (0.02, 0.9, 1.0), KINH)
    # Can: tu goc (-0.2, -0.6, 1.4) vuon len truoc, gap xuong toi gau.
    a, b, c = Vector((-0.25, -0.7, 1.5)), Vector((-0.25, -3.0, 3.1)), Vector((-0.25, -4.4, 1.2))
    for p, q in ((a, b), (b, c)):
        S.tru(p, q, 0.2, 0.16, TRANG, canh=6)
    K.tru(a + Vector((0, -0.4, -0.2)), b + Vector((0, 0.6, -0.5)), 0.07, 0.07, CROM, canh=6)   # xi lanh
    g = c
    S.mat([g + Vector((-0.45, 0, 0)), g + Vector((0.45, 0, 0)), g + Vector((0.45, -0.55, -0.55)), g + Vector((-0.45, -0.55, -0.55))], TRANG)
    S.mat([g + Vector((-0.45, -0.55, -0.55)), g + Vector((0.45, -0.55, -0.55)), g + Vector((0.45, 0, 0)), g + Vector((-0.45, 0, 0))], TRANG)
    for dx in (-0.45, 0.45):
        S.mat([g + Vector((dx, 0, 0)), g + Vector((dx, -0.55, -0.55)), g + Vector((dx, 0.15, -0.6))], TRANG)
    return xong('may-xuc', S, K, {'yen': (0.6, -0.4, 1.35)})


def can_cau():
    """Xe cau (cau truc tren xe tai): cabin + san + mam xoay + can cau ong long nghieng + chan chong."""
    S, K = Luoi(), Luoi()
    R, D = 2.3, 7.4
    y0 = -D / 2
    for x in (-1.0, 1.0):
        banh(K, x, y0 + 1.2, 0.46, 0.32)
        for y in (D / 2 - 2.0, D / 2 - 0.85):
            banh(K, x, y, 0.46, 0.34)
    K.hop((0, 0.3, 0.5), (1.1, D - 0.6, 0.24), DEN)
    cabin_tai(S, K, y0, R, cao=1.6)
    S.hop((0, 1.0, 0.85), (R, 4.8, 0.2), TRANG)                       # san
    K.hop((0, 1.9, 1.05), (1.3, 1.3, 0.3), XAM)                       # mam xoay
    S.hop((0, 2.2, 1.35), (1.2, 1.4, 0.7), TRANG)                     # thap / doi trong
    # Can ong long: tu (0, 2.0, 1.8) nghieng ra truoc qua noc cabin.
    S.tru(Vector((0, 2.4, 1.8)), Vector((0, -3.6, 4.6)), 0.3, 0.18, TRANG, canh=6)
    K.tru(Vector((0, 1.6, 1.4)), Vector((0, 0.4, 2.6)), 0.09, 0.09, CROM, canh=6)
    K.tru(Vector((0, -3.6, 4.6)), Vector((0, -3.6, 2.6)), 0.015, 0.015, DEN, canh=4)   # cap
    K.hop((0, -3.6, 2.35), (0.25, 0.2, 0.25), VANG_CN)                # moc
    for x in (-1.35, 1.35):
        for y in (-0.3, 3.0):
            K.hop((x, y, 0.05), (0.3, 0.3, 0.75), XAM)                # chan chong
    return xong('can-cau', S, K, {'yen': (0.55, y0 + 0.95, 1.1)})


don_canh()
CHON = set(os.environ['CHI_XE'].split(',')) if os.environ.get('CHI_XE') else None
for ham in (xe_dap, xe_dap_dien, xe_may, xe_may_dien, o_to, xe_dien, xe_khach, xe_tai, xe_ben, may_cay, may_ui, may_xuc, can_cau):
    if CHON is None or ham.__name__.replace('_', '-') in CHON:
        ham()
