"""
CAP TREO NUI CAM (CT1m, 22/11/2026) - dung theo ba video tham khao, so do o `docs/tham-khao/CAP_TREO.md`.
Ba mo hinh, moi mo hinh MOT tep .glb:
  cap-treo-cabin  cabin gondola 6-8 cho (kieu POMA don cap): luoi `son` (vo son TRANG - tro choi nhan mau tung cabin: xanh la /
                  do / vang) + luoi `khac` (kinh, vay, bang thong gio, ghe, tay treo, kep cap); moc rong `kep` (diem cap, cao
                  3,90 m), `san` (tam san), `cua-trai` / `cua-phai` (tam hai cua truot).
  cap-treo-tru    tru thep ong THUON cao 20 m (= `CAO_TRU` cua src/loi/cap-treo.ts - cao do TRUC CAP, dinh tru cao hon chut):
                  mong be tong, than ong, xa ngang 6,4 m, hai cum 8 puly, san thao tac + lan can, thang leo. Mot luoi `chinh`;
                  moc `tua-trai` (-2,6 m) / `tua-phai` (+2,6 m) = diem cap tua, dung `LECH_CAP`.
  cap-treo-ga     nha ga 26 x 15 m: tang tret, san len cabin lat gach do cao 3,08 m (= cao do SAN CABIN khi kep o truc cap
                  7 m), cot + dam, bon mai doc, bang kinh, banh da + ray vong trong nha, hang rao xep hang. Mot luoi `chinh`;
                  moc `truc-cap` (cao 7 m = `CAO_GA`), `san-len` (cao 3,08 m).
Quy uoc chung (`chung.py`): met, goc toa do o CHAN mo hinh, mat truoc huong -Y cua Blender (= +Z cua glTF) = HUONG CHAY cua
tuyen, nen tro choi chi xoay quanh truc dung theo `atan2(dx, dz)`; xa tru nam theo truc X (hai soi cap o x = +/- 2,6 m).
Ten luoi / ten moc la HOP DONG voi phase CT1 (luong A) - doi ten thi doi ca ben do.
Chay: blender -b --python tools/blender/cap-treo.py -- <thu muc xuat> [thu muc anh xem thu]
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
KINH = mau('#223038')
CAO_SU = mau('#17191c')
TOI = mau('#2b2f33')
THEP = mau('#8d9499')
THEP_SANG = mau('#9aa1a6')
THEP_TOI = mau('#5b6168')
PULY = mau('#2b2e31')
BE_TONG = mau('#9c9a92')
GHE = mau('#6d4c41')
SAN_CABIN = mau('#3b3f44')
TUONG = mau('#e8e1cf')
DAM = mau('#f2efe6')
GACH = mau('#a6472e')
MAI = mau('#6b3b2b')
DA = mau('#8d8477')
KINH_GA = mau('#9fb7bd')
INOX = mau('#c7ccd1')
DAI_DO = mau('#c62828')

# Hang so lay tu src/loi/cap-treo.ts - mo hinh PHAI khop (CT1 dat mo hinh theo chinh cac so nay).
CAO_TRU = 20.0
CAO_GA = 7.0
LECH_CAP = 2.6
# Cabin: tu san cabin len truc cap.
CAO_KEP = 3.90


def vong_bo(w, d, z, n=16, mu=3.6):
    """Vong sieu e-lip NAM NGANG (mat phang XY) o cao do `z`: hinh chu nhat bo tron, `w` = nua be rong X, `d` = nua chieu sau Y."""
    ra = []
    for k in range(n):
        g = 2 * math.pi * k / n
        c, s = math.cos(g), math.sin(g)
        ra.append(Vector((w * math.copysign(abs(c) ** (2 / mu), c), d * math.copysign(abs(s) ** (2 / mu), s), z)))
    return ra


def x_vong(w, d, y, mu=3.6):
    """Toa do X cua mat than (vong sieu e-lip `vong_bo`) tai do sau `y` - de dat nep cua / dem va ngay TREN mat, khong loi ra."""
    t = min(1.0, abs(y) / d)
    return w * (1.0 - t ** mu) ** (1.0 / mu)


def bang(L, a, b, mau_):
    """Noi hai vong CUNG SO DINH thanh mot bang ong (khong nap)."""
    n = len(a)
    for k in range(n):
        j = (k + 1) % n
        L.mat([a[k], a[j], b[j], b[k]], mau_)


def nap(L, v, mau_, tren=True):
    """Bit mot vong bang quat tam giac quanh tam."""
    tam = sum(v, Vector()) / len(v)
    for k in range(len(v)):
        tri = [v[k], v[(k + 1) % len(v)], tam]
        L.mat(tri if tren else list(reversed(tri)), mau_)


def xong(ten, cac, moc, lam_mem=(), xem=None):
    """Bien cac (ten luoi -> Luoi) thanh doi tuong + moc rong, xuat <ten>.glb, ket xuat anh xem thu."""
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    # Phai xoa ca luoi / vat lieu mo coi: con sot ten `chinh` thi mo hinh sau bi doi thanh `chinh.001` (ten luoi la HOP DONG).
    for me in list(bpy.data.meshes):
        bpy.data.meshes.remove(me)
    for vl in list(bpy.data.materials):
        bpy.data.materials.remove(vl)
    ds = [L.thanh_doi_tuong(ten_luoi) for ten_luoi, L in cac.items()]
    for o in ds:
        if o.name in lam_mem:
            bpy.context.view_layer.objects.active = o
            o.select_set(True)
            try:
                bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
            except Exception as e:  # Blender cu khong co toan tu nay: giu mat phang
                print('KHONG LAM MEM DUOC', e)
            o.select_set(False)
    tg = sum(len(o.data.polygons) for o in ds if o.type == 'MESH')
    for ten_moc, vi_tri in moc.items():
        e = bpy.data.objects.new(ten_moc, None)
        e.location = vi_tri
        bpy.context.scene.collection.objects.link(e)
        ds.append(e)
    print(f'CAP TREO {ten}: {tg} tam giac')
    xuat(os.path.join(ts[0], ten + '.glb'), ds)
    if len(ts) > 1 and xem:
        if 'son' in cac:  # to tam vo son mot mau de thay ranh gioi son / khong son
            vl = ds[0].data.materials[0]
            nhan = vl.node_tree.nodes.new('ShaderNodeMixRGB')
            nhan.blend_type = 'MULTIPLY'
            nhan.inputs[0].default_value = 1.0
            nhan.inputs[2].default_value = (0.12, 0.66, 0.29, 1)
            bsdf = vl.node_tree.nodes['Principled BSDF']
            nguon = bsdf.inputs['Base Color'].links[0].from_socket
            vl.node_tree.links.new(nguon, nhan.inputs[1])
            vl.node_tree.links.new(nhan.outputs[0], bsdf.inputs['Base Color'])
        anh_xem(os.path.join(ts[1], ten + '.png'), xem[0], xem[1], cao=xem[2], goc=xem[3], co=(900, 760))
    return tg


# ------------------------------------------------------------------ CABIN
def cabin():
    """
    Cabin gondola: than lofted tu 7 vong (vay thu vao o day, bang kinh thang, mai vong nhe), cua truot hai ben, hai bang ghe
    doi dien, tay treo cong nhe len kep cap. Vo son de TRANG (`son`) - tro choi nhan mau tung cabin.
    """
    S, K = Luoi(), Luoi()
    n = 16
    # (cao do, nua rong X, nua sau Y) - X la huong CUA (ngang tuyen), Y la huong chay.
    v0 = vong_bo(0.76, 0.74, 0.00, n)      # day vay
    v1 = vong_bo(0.95, 0.92, 0.26, n)
    v2 = vong_bo(0.98, 0.95, 0.55, n)      # dinh vay = chan kinh
    v3 = vong_bo(0.98, 0.95, 1.72, n)      # dinh kinh
    v4 = vong_bo(0.97, 0.94, 1.96, n)      # bang son tren kinh
    v5 = vong_bo(0.93, 0.90, 2.10, n)      # bang thong gio (khe toi)
    v6 = vong_bo(0.80, 0.78, 2.20, n)      # mep mai
    v7 = vong_bo(0.50, 0.48, 2.26, n)      # dinh mai (vong rat nhe)
    bang(S, v0, v1, TOI)                   # mep duoi vay (toi mau nhu that)
    bang(S, v1, v2, TRANG)
    bang(K, v2, v3, KINH)
    bang(S, v3, v4, TRANG)
    bang(K, v4, v5, TOI)                   # bang thong gio co khe
    bang(S, v5, v6, TRANG)
    bang(S, v6, v7, TRANG)
    nap(S, v7, TRANG)
    nap(K, v0, SAN_CABIN, tren=False)
    K.hop((0, 0, 0.02), (1.40, 1.36, 0.03), SAN_CABIN)  # san trong cabin
    # Cua truot hai canh moi ben: nep cao su DAT THEO MAT than (x tinh tu vong sieu e-lip - dat x = 0,98 thi nep loi han ra ngoai).
    for ben in (1, -1):
        for mep in (-0.74, -0.03, 0.03, 0.74):
            K.hop((ben * x_vong(0.98, 0.95, mep), mep, 0.58), (0.05, 0.06, 1.10), CAO_SU)   # nep doc hai canh cua
        K.hop((ben * x_vong(0.98, 0.95, 0.40), 0, 1.62), (0.05, 0.80, 0.06), CAO_SU)        # nep tren (phan gan phang)
        K.hop((ben * x_vong(0.98, 0.95, 0.52), 0.52, 0.92), (0.09, 0.20, 0.24), CAO_SU)     # dem va / tay nam
    # Ghe: hai bang doi dien theo truc Y (nguoi ngoi quay mat vao nhau).
    for ben in (1, -1):
        K.hop((0, ben * 0.56, 0.40), (1.64, 0.44, 0.06), GHE)            # mat ngoi
        K.hop((0, ben * 0.76, 0.46), (1.64, 0.06, 0.42), GHE)            # tua lung
        K.hop((0, ben * 0.56, 0.00), (1.40, 0.10, 0.40), TOI)            # chan bang
    # Tay treo: ong cong nhe (ba doan) tu mai len kep.
    K.hop((0, -0.04, 2.16), (0.13, 0.30, 0.82), THEP_SANG)               # tay treo kieu BAN det (rong theo chieu chay)
    K.hop((0, 0, 2.96), (0.12, 0.26, 0.80), THEP_SANG)
    K.hop((0, 0, 3.70), (0.18, 0.30, 0.16), THEP_TOI)                    # than kep
    K.hop((0, 0, 3.84), (0.45, 0.22, 0.10), THEP_TOI)                    # ham kep om cap
    # Noc: hop thiet bi nho.
    K.hop((0.28, -0.28, 2.20), (0.28, 0.24, 0.10), TOI)
    return xong('cap-treo-cabin', {'son': S, 'khac': K},
                {'kep': (0, 0, CAO_KEP), 'san': (0, 0, 0.04), 'cua-trai': (1.0, 0, 1.0), 'cua-phai': (-1.0, 0, 1.0)},
                lam_mem=('son',), xem=((0, 0, 1.9), 9.0, 0.22, -0.8))


# ------------------------------------------------------------------ TRU
def tru():
    """
    Tru do kieu MOT ONG THEP THUON (dung nhu video): mong be tong, than D 1,30 -> 0,78 m, vanh noi, xa ngang 6,4 m, moi ben mot
    dan can bang 8 puly (cap TUA LEN tren puly o cao do `CAO_TRU`), san thao tac + lan can, thang leo.
    """
    L = Luoi()
    z_xa = CAO_TRU - 0.90            # mat tren dam ngang
    z_truc = CAO_TRU                 # truc cap
    bk_puly = 0.21
    L.hop((0, 0, -0.10), (2.60, 2.60, 0.90), BE_TONG)                    # mong
    L.hop((0, 0, 0.80), (1.60, 1.60, 0.12), BE_TONG)                     # ban de
    L.tru((0, 0, 0.92), (0, 0, z_xa), 0.65, 0.39, THEP, canh=10)         # than ong thuon
    L.tru((0, 0, 12.6), (0, 0, 12.9), 0.54, 0.54, THEP_TOI, canh=10)     # vanh noi (mat bich)
    L.hop((0, 0, z_xa - 0.45), (6.40, 0.56, 0.50), THEP)                 # dam ngang (xa)
    L.hop((0, 0, z_xa - 0.62), (2.20, 0.46, 0.22), THEP_TOI)             # ma gia co giua xa
    for ben in (1, -1):
        x = ben * LECH_CAP
        L.hop((x, 0, z_xa), (0.44, 0.34, 0.22), THEP_TOI)                # gia treo dan puly
        L.hop((x, 0, z_xa + 0.22), (2.60, 0.26, 0.18), THEP_TOI)         # dan can bang
        for k in range(8):
            y = -1.05 + k * 0.30
            L.tru((x - 0.08, y, z_truc - bk_puly), (x + 0.08, y, z_truc - bk_puly), bk_puly, bk_puly, PULY, canh=6)
    # San thao tac + lan can (lech ve mot ben de khong cham cap).
    L.hop((0, 1.30, z_xa + 0.05), (2.20, 1.00, 0.06), THEP_SANG)
    for gx, gy in ((-1.0, 0.85), (1.0, 0.85), (-1.0, 1.75), (1.0, 1.75)):
        L.tru((gx, gy, z_xa + 0.11), (gx, gy, z_xa + 1.05), 0.03, 0.03, THEP_SANG, canh=4)
    for gy in (0.85, 1.75):                                              # tay vin doc (khong bit mat - khong thanh cai nap)
        L.hop((0, gy, z_xa + 1.00), (2.06, 0.05, 0.05), THEP_SANG)
    for gx in (-1.0, 1.0):
        L.hop((gx, 1.30, z_xa + 1.00), (0.05, 0.85, 0.05), THEP_SANG)
    # Thang leo doc than (bac moi 1,2 m - xa hon that de giu ngan sach tam giac).
    for ben in (1, -1):
        L.tru((ben * 0.22, 0.62, 2.00), (ben * 0.22, 0.62, z_xa - 0.10), 0.035, 0.035, THEP_SANG, canh=4)
    z = 2.30
    while z < z_xa - 0.30:
        L.hop((0, 0.62, z), (0.44, 0.05, 0.05), THEP_SANG)
        z += 1.20
    return xong('cap-treo-tru', {'chinh': L},
                {'tua-trai': (-LECH_CAP, 0, z_truc), 'tua-phai': (LECH_CAP, 0, z_truc)},
                xem=((0, 0, 11.0), 34.0, 0.18, -0.7))


# ------------------------------------------------------------------ GA
def ga():
    """
    Nha ga 26 (theo tuyen, Y) x 15 m (X). Cao do CHOT theo cabin: truc cap trong ga = `CAO_GA` 7,0 m, cabin treo duoi 3,90 m
    nen SAN cabin o 3,10 m -> mat san len cabin dat 3,08 m (khach buoc NGANG vao cabin). Mat truoc (-Y) la phia cap ra tuyen:
    de TRONG giua hai cot cho cabin ra vao; banh da D 4,6 m + nua vong ray o phia SAU (+Y).
    """
    L = Luoi()
    dx, dy = 7.5, 13.0               # nua be rong / nua chieu dai
    z_san = 2.80                     # day ban san (mat san = z_san + 0.28 = 3,08 m)
    z_mat = z_san + 0.28
    z_dam = 8.00                     # day dam quanh mai - cao hon tay treo cabin (truc cap 7,0 m)
    y_puly = dy - 4.4                # tam banh da, phia sau
    L.hop((0, 0, 0.0), (2 * dx, 2 * dy, 0.60), DA)                       # be da chan
    L.hop((0, 0, 0.60), (2 * dx - 0.3, 2 * dy - 0.3, z_san - 0.60), TUONG)
    L.hop((0, 0, z_san), (2 * dx + 1.0, 2 * dy + 1.0, 0.28), GACH)       # san len cabin (nho ra lam o van)
    # Cot: 4 moi ben dai + 1 cot giua o DAU SAU (dau truoc de trong cho cabin ra vao).
    cot = [(x, y) for x in (-dx + 0.4, dx - 0.4) for y in (-dy + 1.2, -4.0, 4.0, dy - 1.2)]
    cot += [(0, dy - 1.2)]
    for x, y in cot:
        L.hop((x, y, z_mat), (0.50, 0.50, z_dam - z_mat), TUONG)
    L.hop((0, 0, z_dam), (2 * dx + 1.2, 2 * dy + 1.2, 0.80), DAM)        # dam quanh mai
    # Bang kinh giua cac cot (hai ben dai), treo duoi dam.
    for x in (-dx + 0.4, dx - 0.4):
        ben = 1 if x > 0 else -1
        for y in (-8.5, -1.9, 1.9, 8.5):
            L.hop((x + ben * 0.34, y, z_dam - 1.45), (0.10, 5.40, 1.30), KINH_GA)
    # Bon mai doc: tu mep hien len duong noc.
    z_hien, z_noc = z_dam + 0.80, z_dam + 2.40
    hx, hy = dx + 1.4, dy + 1.4
    ny = dy - 4.6
    h = [Vector((-hx, -hy, z_hien)), Vector((hx, -hy, z_hien)), Vector((hx, hy, z_hien)), Vector((-hx, hy, z_hien))]
    n0, n1 = Vector((0.0, -ny, z_noc)), Vector((0.0, ny, z_noc))
    L.mat([h[0], h[1], n0], MAI)
    L.mat([h[2], h[3], n1], MAI)
    L.mat([h[1], h[2], n1, n0], MAI)
    L.mat([h[3], h[0], n0, n1], MAI)
    L.hop((0, 0, z_noc - 0.12), (0.46, 2 * ny + 0.5, 0.18), MAI)         # noc
    # Trong nha: banh da (puly lon) nam ngang TREN truc cap + ray mang kep cabin chay vong.
    L.tru((0, y_puly, CAO_GA + 0.28), (0, y_puly, CAO_GA + 0.62), 2.30, 2.30, THEP_SANG, canh=12)
    L.tru((0, y_puly, CAO_GA + 0.62), (0, y_puly, z_dam - 0.10), 0.34, 0.34, THEP_TOI, canh=6)   # truc len dam
    for k in range(13):                                                  # nua vong ray quanh banh da
        g = math.pi * k / 12 - math.pi / 2
        L.hop((2.30 * math.cos(g), y_puly + 2.30 * math.sin(g), CAO_GA), (0.34, 0.34, 0.18), THEP_TOI)
    for ben in (1, -1):                                                  # hai ray thang chay ra cua truoc
        L.hop((ben * 2.30, (y_puly - dy - 0.6) / 2, CAO_GA), (0.30, y_puly + dy + 0.6, 0.18), THEP_TOI)
    # Hang rao xep hang (cot inox + dai do) tren san.
    for k in range(5):
        y = -6.0 + k * 3.0
        L.tru((-4.6, y, z_mat), (-4.6, y, z_mat + 0.95), 0.05, 0.05, INOX, canh=6)
        if k < 4:
            L.hop((-4.6, y + 1.5, z_mat + 0.80), (0.04, 2.90, 0.07), DAI_DO)
    return xong('cap-treo-ga', {'chinh': L}, {'truc-cap': (0, 0, CAO_GA), 'san-len': (0, 0, z_mat)},
                xem=((0, 0, 5.0), 58.0, 0.26, -0.9))


don_canh()
CHON = set(os.environ['CHI_CT'].split(',')) if os.environ.get('CHI_CT') else None
for ham in (cabin, tru, ga):
    if CHON is None or ham.__name__ in CHON:
        ham()
