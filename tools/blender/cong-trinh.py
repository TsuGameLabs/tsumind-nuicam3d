"""
CONG TRINH CONG CONG (dot 13/10/2026, Phase 6): tru so UBND, van phong ap, cong an, tram y te, truong hoc, cho, chua Khmer, chua Bac tong, cong
chao khu du lich. Moi cong trinh MOT luoi mau theo dinh (mot luot ve), goc o giua khuon vien, mat truoc huong -Y.

⚠️ Day la MAU CHUNG theo KIEU thuong gap o Nam Bo (quyet dinh nguoi dung 13/10/2026): giong KIEU, khong cam ket giong tung cong trinh
that cua xa. Khong chep hinh, khong trich du lieu ban do thuong mai. Bien ten de TRONG (khong chu); huy hieu tren mat tien la mot
dia tron do vien vang dang KHOI, khong ve chi tiet. Chua Khmer / chua Bac tong chi dung kieu MAI va bo cuc, khong tuong, khong hoa
van ton giao. Co nguoi am hieu gop y thi sua o day roi chay lai `npm run mo-hinh`.

Moi cong trinh co BE MONG chim 3 m duoi mat dat de dat tren suon doc khong ho chan.
Ngan sach: duoi 2.000 tam giac moi cong trinh.
Chay: blender -b --python tools/blender/cong-trinh.py -- <thu muc xuat> [thu muc anh xem thu]
"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from mathutils import Vector
from chung import Luoi, anh_xem, don_canh, mau, tham_so, xuat

ts = tham_so()
VANG, VANG_DAM, TRANG, KEM = mau('#e9c66b'), mau('#d2a94a'), mau('#f4efe2'), mau('#ece2c6')
NGOI, NGOI_DAM, TON, TON_XANH = mau('#a8402c'), mau('#7d2c1e'), mau('#8b9399'), mau('#3f7d6a')
CUA, KINH, SAT, GO = mau('#5a3d28'), mau('#2c3e48'), mau('#3a3d42'), mau('#6b4a2f')
SAN, BE_TONG, CO, LA = mau('#b9b2a3'), mau('#8f8a80'), mau('#5d8a3c'), mau('#2f6b34')
DO, VANG_KIM, XANH_BIEN = mau('#c62828'), mau('#e0b322'), mau('#1f5fa8')


def mong(L, rong, sau, mau_=BE_TONG, y=0.0):
    L.phan('nen')
    """San khuon vien day 0,2 m + be mong chim 3 m (suon doc khong ho chan)."""
    L.hop((0, y, -3.0), (rong, sau, 3.2), mau_)


def mai_hip(L, tam, rong, sau, cao, nho=0.6, mau_=NGOI, mau_duoi=NGOI_DAM):
    """Mai bon mai (hip): day `rong` x `sau` (+ `nho` moi ben) tai do cao tam[2], noc dai doc truc X."""
    x, y, z = tam
    a, b = rong / 2 + nho, sau / 2 + nho
    noc = max(0.0, rong / 2 - sau / 2 + nho * 0.2)
    p = [Vector((x - a, y - b, z)), Vector((x + a, y - b, z)), Vector((x + a, y + b, z)), Vector((x - a, y + b, z))]
    n = [Vector((x - noc, y, z + cao)), Vector((x + noc, y, z + cao))]
    L.mat([p[0], p[1], n[1], n[0]], mau_)
    L.mat([p[2], p[3], n[0], n[1]], mau_)
    L.mat([p[1], p[2], n[1]], mau_)
    L.mat([p[3], p[0], n[0]], mau_)
    L.mat([p[3], p[2], p[1], p[0]], mau_duoi)


def mai_dau_hoi(L, tam, rong, sau, cao, nho=0.5, mau_=NGOI, mau_hoi=VANG, doc_y=False):
    """Mai hai mai (dau hoi): noc doc truc X (hoac truc Y neu `doc_y`), hai dau hoi tam giac bit kin."""
    x, y, z = tam

    def d(u, v, w):
        return Vector((x + v, y + u, z + w)) if doc_y else Vector((x + u, y + v, z + w))
    a, b = rong / 2 + nho, sau / 2 + nho
    L.mat([d(-a, -b, 0), d(a, -b, 0), d(a, 0, cao), d(-a, 0, cao)], mau_)
    L.mat([d(a, b, 0), d(-a, b, 0), d(-a, 0, cao), d(a, 0, cao)], mau_)
    L.mat([d(-a, b, 0), d(a, b, 0), d(a, -b, 0), d(-a, -b, 0)], NGOI_DAM)
    for s in (-1, 1):
        t = [d(s * (a - nho), -sau / 2, 0), d(s * (a - nho), sau / 2, 0), d(s * (a - nho), 0, cao * (1 - nho / b))]
        L.mat(t if s == 1 else list(reversed(t)), mau_hoi)


def cua_so(L, x, y, z, rong=1.1, cao=1.3, mau_=KINH, sau=0.06):
    L.hop((x, y, z), (rong, sau, cao), mau_)


def cot_co(L, x, y, cao=9.0, co=True):
    L.phan('cot-co')
    L.hop((x, y, 0.2), (0.9, 0.9, 0.4), BE_TONG)
    L.tru((x, y, 0.6), (x, y, cao), 0.06, 0.04, TRANG, canh=6)
    if co:
        # La co do sao vang (quoc ky) - hinh chu nhat + ngoi sao nam canh phang.
        L.hop((x + 0.95, y, cao - 1.3), (1.8, 0.03, 1.2), DO)
        tam = Vector((x + 0.95, y - 0.03, cao - 0.7))
        ds = [tam + Vector((math.sin(i * math.pi / 5) * (0.34 if i % 2 == 0 else 0.14), 0, math.cos(i * math.pi / 5) * (0.34 if i % 2 == 0 else 0.14))) for i in range(10)]
        for i in range(10):
            L.mat([tam, ds[i], ds[(i + 1) % 10]], VANG_KIM)
            L.mat([tam + Vector((0, 0.06, 0)), ds[(i + 1) % 10] + Vector((0, 0.06, 0)), ds[i] + Vector((0, 0.06, 0))], VANG_KIM)


def cay_canh(L, x, y, cao=3.2, hat=0):
    so = sum(1 for k in L.cac if k.startswith('cay-')) + 1
    L.phan(f'cay-{so}')
    L.tru((x, y, 0.2), (x, y, cao * 0.45), 0.12, 0.09, GO, canh=5)
    L.khoi_la((x, y, cao * 0.72), cao * 0.34, LA, CO, chia=1, hat=hat)


def hang_rao(L, rong, sau, cong=5.0, cao=1.5, mau_tru=VANG, y=0.0):
    """Tuong rao thap + tru quanh khuon vien, chua CONG rong `cong` o giua mat truoc; hai tru cong cao hon."""
    L.phan('hang-rao')
    a, b = rong / 2, sau / 2
    for (x0, y0, x1, y1) in ((-a, y - b, -cong / 2, y - b), (cong / 2, y - b, a, y - b), (-a, y + b, a, y + b), (-a, y - b, -a, y + b), (a, y - b, a, y + b)):
        dai = math.hypot(x1 - x0, y1 - y0)
        ngang = abs(x1 - x0) > abs(y1 - y0)
        L.hop(((x0 + x1) / 2, (y0 + y1) / 2, 0.2), (dai if ngang else 0.18, 0.18 if ngang else dai, 0.55), KEM)
        L.hop(((x0 + x1) / 2, (y0 + y1) / 2, 0.75 + cao * 0.45), (dai if ngang else 0.05, 0.05 if ngang else dai, 0.06), SAT)
        n = max(1, int(dai // 4))
        for i in range(n + 1):
            t = i / n
            L.hop((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.2), (0.3, 0.3, cao), mau_tru)
    L.phan('tru-cong')
    for s in (-1, 1):
        L.hop((s * cong / 2, y - b, 0.2), (0.6, 0.6, cao + 1.3), mau_tru)
        L.hop((s * cong / 2, y - b, cao + 1.5), (0.8, 0.8, 0.15), TRANG)


def nha_hai_tang(L, tam, rong, sau, tang=3.5, so_tang=2, tuong=VANG, so_cua=7, sanh=True, mai=NGOI):
    """Khoi nha hanh chinh: tuong, hang cua so moi tang, go chi trang, mai hip do; `sanh` = sanh giua co cot va tam giac tran."""
    x, y, _ = tam
    cao = tang * so_tang
    L.hop((x, y, 0.2), (rong, sau, cao), tuong)
    L.hop((x, y, 0.2), (rong + 0.3, sau + 0.3, 0.35), BE_TONG)
    yf = y - sau / 2
    for t in range(so_tang):
        z = 0.2 + t * tang
        L.hop((x, y, z + tang - 0.12), (rong + 0.24, sau + 0.24, 0.16), TRANG)
        for i in range(so_cua):
            cx = x - rong / 2 + (i + 0.5) * rong / so_cua
            if sanh and t == 0 and abs(cx - x) < rong / so_cua * 0.6:
                continue
            cua_so(L, cx, yf - 0.03, z + 1.05, rong=min(1.5, rong / so_cua * 0.55))
            cua_so(L, cx, y + sau / 2 + 0.03, z + 1.05, rong=min(1.5, rong / so_cua * 0.55))
    mai_hip(L, (x, y, 0.2 + cao), rong, sau, sau * 0.3, mau_=mai)
    if sanh:
        rs = rong / so_cua * 1.9
        L.hop((x, yf - 1.4, 0.2), (rs + 0.6, 2.8, 0.3), SAN)                 # bac tam cap
        for s in (-1, 1):
            for k in (0.5, 0.17):
                L.hop((x + s * rs * k, yf - 2.3, 0.5), (0.36, 0.36, cao - 0.5), TRANG)
        L.hop((x, yf - 1.3, cao + 0.0), (rs + 0.5, 2.7, 0.3), TRANG)          # mai sanh
        dinh = [Vector((x - rs / 2 - 0.25, yf - 2.62, cao + 0.3)), Vector((x + rs / 2 + 0.25, yf - 2.62, cao + 0.3)), Vector((x, yf - 2.62, cao + 1.7))]
        L.mat(dinh, tuong)
        L.mat([v + Vector((0, 2.6, 0)) for v in reversed(dinh)], tuong)
        L.mat([dinh[0], dinh[2], dinh[2] + Vector((0, 2.6, 0)), dinh[0] + Vector((0, 2.6, 0))], mai)
        L.mat([dinh[2], dinh[1], dinh[1] + Vector((0, 2.6, 0)), dinh[2] + Vector((0, 2.6, 0))], mai)
        L.hop((x, yf - 0.04, 0.5), (rs * 0.5, 0.08, 2.5), CUA)                # cua chinh
        return (x, yf - 2.66, cao + 0.78)                                     # cho gan huy hieu
    return None


def huy_hieu(L, vi_tri, bk=0.42):
    """Dia tron do vien vang dang KHOI (khong ve chi tiet, khong chu)."""
    L.phan('huy-hieu')
    x, y, z = vi_tri
    L.tru((x, y, z), (x, y - 0.06, z), bk, bk, VANG_KIM, canh=12, nap=False)
    vong = [Vector((x + math.cos(2 * math.pi * i / 12) * bk, y - 0.06, z + math.sin(2 * math.pi * i / 12) * bk)) for i in range(12)]
    L.mat(list(reversed(vong)), VANG_KIM)
    trong = [Vector((x + math.cos(2 * math.pi * i / 12) * bk * 0.8, y - 0.075, z + math.sin(2 * math.pi * i / 12) * bk * 0.8)) for i in range(12)]
    L.mat(list(reversed(trong)), DO)


# Dot 4 Phase A7-A8 (yeu cau 15/10/2026): tru so UBND, van phong ap, cong an (va Ban CHQS dung chung mau tru so) mau XAM HIEN DAI
# thay tuong vang + ngoi do. Doi mau LUC XUAT (anh xa bang mau tren tung goc mat) - khong phai sua tung ham dung.
CONG_VU = {'tru-so', 'van-phong-ap', 'cong-an'}
XAM, XAM_DAM, MAI_XAM, MAI_XAM_DAM = mau('#a3a8ad'), mau('#7c8288'), mau('#4f565d'), mau('#3a4046')
BANG_XAM = [(VANG, XAM), (VANG_DAM, XAM_DAM), (NGOI, MAI_XAM), (NGOI_DAM, MAI_XAM_DAM), (KEM, mau('#d9dcdf'))]


def doi_mau(L, bang):
    gan = lambda a, b: all(abs(a[i] - b[i]) < 1e-3 for i in range(3))
    for bm, lop in L.cac.values():
      for f in bm.faces:
        for l in f.loops:
            c = l[lop]
            for cu, moi in bang:
                if gan(c, cu):
                    l[lop] = moi
                    break


def xong(ten, L, xa=1.9):
    if ten in CONG_VU:
        doi_mau(L, BANG_XAM)
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    # Dot 7: moi BO PHAN mot luoi `<ten>|<bo phan>` (tro choi gop lai luc nap; studio bien tap tung bo phan).
    cac = L.thanh_cac_doi_tuong(ten, hai_mat=True)
    print(f'CT {ten}: {sum(len(o.data.polygons) for o in cac)} tam giac, {len(cac)} bo phan: {", ".join(o.name.split("|")[1] for o in cac)}')
    xuat(os.path.join(ts[0], ten + '.glb'), cac)
    if len(ts) > 1:
        kich = max(max(o.dimensions.x, o.dimensions.y) for o in cac)
        anh_xem(os.path.join(ts[1], ten + '.png'), (0, 0, 3.5), kich * xa * 0.75 + 8, cao=0.42, goc=-0.55, co=(1000, 640))


# ------------------------------------------------------------------ TRU SO UBND
# ------------------------------------------------------------------ NOI THAT (dot 3 ngay 14/10/2026, Phase 9)
GO_SANG, NI, MAN, TU = mau('#9b7653'), mau('#2e3a56'), mau('#1b2430'), mau('#7f6a52')


def ban(L, x, y, z, rong, sau, cao=0.76, mau_=GO_SANG):
    L.hop((x, y, z + cao - 0.04), (rong, sau, 0.04), mau_)
    for dx in (-1, 1):
        for dy in (-1, 1):
            L.hop((x + dx * (rong / 2 - 0.05), y + dy * (sau / 2 - 0.05), z), (0.05, 0.05, cao - 0.04), SAT)


def ghe(L, x, y, z, quay=1):
    """Ghe tua: mat + lung (lung phia `quay` = +1 la phia +Y)."""
    L.hop((x, y, z + 0.42), (0.44, 0.42, 0.05), NI)
    L.hop((x, y + quay * 0.19, z + 0.47), (0.44, 0.05, 0.45), NI)
    for dx in (-0.18, 0.18):
        for dy in (-0.17, 0.17):
            L.hop((x + dx, y + dy, z), (0.03, 0.03, 0.42), SAT)


def may_tinh(L, x, y, z):
    L.hop((x, y, z + 0.76), (0.5, 0.18, 0.02), SAT)
    L.hop((x, y + 0.02, z + 0.78), (0.05, 0.05, 0.18), SAT)
    L.hop((x, y, z + 0.96), (0.55, 0.03, 0.33), MAN)


def tu_ho_so(L, x, y, z, rong=1.2):
    L.hop((x, y, z), (rong, 0.45, 1.9), TU)
    for k in range(1, 4):
        L.hop((x, y - 0.235, z + k * 0.47), (rong - 0.06, 0.02, 0.02), GO)


def nha_hai_tang_rong(L, tam, rong, sau, tang=3.5):
    """
    Khoi nha hanh chinh hai tang RONG (vao tham quan duoc): tuong 0,2 m, cua chinh mo o sanh giua, san tang hai co o CAU THANG; phong
    hop, bo phan mot cua, phong lam viec o tang tret; van phong o tang lau. Ban do dung CHINH luoi nay lam vat can (themLuoi): tuong
    chan, san / bac thang di len duoc (moi bac 17,5 cm < buoc tu dong 45 cm cua bo dieu khien nhan vat).
    """
    x, y, _ = tam
    d = 0.2
    yf, yb = y - sau / 2, y + sau / 2
    x0, x1 = x - rong / 2, x + rong / 2
    z0 = 0.35
    z1 = z0 + tang          # san tang hai
    z2 = z1 + tang          # tran tang hai
    L.phan('nha-chinh')
    L.hop((x, y, 0.2), (rong + 0.3, sau + 0.3, 0.15), BE_TONG)                     # nen
    cua = 1.25                                                                   # nua be ngang cua chinh
    # Tuong tang tret: truoc (tru cua chinh), sau, hai hoi.
    L.hop(((x0 + x - cua) / 2, yf + d / 2, z0), (x - cua - x0, d, tang), VANG)
    L.hop(((x1 + x + cua) / 2, yf + d / 2, z0), (x1 - x - cua, d, tang), VANG)
    L.hop((x, yf + d / 2, z0 + 2.7), (2 * cua, d, tang - 2.7), VANG)
    L.hop((x, yb - d / 2, z0), (rong, d, 2 * tang + 0.15), VANG)
    for xs in (x0 + d / 2, x1 - d / 2):
        L.hop((xs, y, z0), (d, sau, 2 * tang + 0.15), VANG)
    # Vach ngan tang tret o x = -4 va x = +4, moi vach mot o cua 1 m sat phia truoc.
    for xv in (x - 4, x + 4):
        L.hop((xv, (yf + 1.6 + yb) / 2, z0), (0.12, yb - yf - 1.6, tang), KEM)
        L.hop((xv, yf + 0.3, z0), (0.12, 0.6, tang), KEM)
        L.hop((xv, yf + 1.1, z0 + 2.2), (0.12, 1.0, tang - 2.2), KEM)
    # San tang hai chua O CAU THANG (x tu x1 - 3,2 toi x1 - 0,8; y tu yf + 1,2 toi yf + 7,3).
    hx0, hx1, hy0, hy1 = x1 - 3.2, x1 - 0.8, yf + 1.2, yf + 7.3
    L.hop(((x0 + hx0) / 2, y, z1), (hx0 - x0, sau, 0.15), BE_TONG)
    L.hop(((hx1 + x1) / 2, y, z1), (x1 - hx1, sau, 0.15), BE_TONG)
    L.hop(((hx0 + hx1) / 2, (yf + hy0) / 2, z1), (hx1 - hx0, hy0 - yf, 0.15), BE_TONG)
    L.hop(((hx0 + hx1) / 2, (hy1 + yb) / 2, z1), (hx1 - hx0, yb - hy1, 0.15), BE_TONG)
    # Tuong truoc tang lau (lien) + tran.
    L.hop((x, yf + d / 2, z1), (rong, d, tang + 0.15), VANG)
    L.hop((x, y, z2 + 0.15), (rong, sau, 0.15), BE_TONG)
    # CAU THANG: 20 bac doc theo truc y trong o san, tay vin mot ben.
    L.phan('cau-thang')
    so_bac = 20
    cao_bac = tang / so_bac
    sau_bac = (hy1 - hy0 - 0.3) / so_bac
    for k in range(so_bac):
        L.hop(((hx0 + hx1) / 2, hy0 + 0.15 + (k + 0.5) * sau_bac, z0), (hx1 - hx0 - 0.1, sau_bac, (k + 1) * cao_bac), SAN)
    L.dai([Vector((hx0 + 0.05, hy0 + 0.15, z0 + 0.95)), Vector((hx0 + 0.05, hy1 - 0.15, z1 + 0.95))], 0.05, SAT)
    # Lan can quanh o cau thang o tang lau (ba canh, chua loi xuong).
    L.hop((hx0 - 0.03, (hy0 + hy1) / 2, z1 + 0.15), (0.05, hy1 - hy0, 1.0), SAT)
    L.hop(((hx0 + hx1) / 2, hy0 - 0.03, z1 + 0.15), (hx1 - hx0, 0.05, 1.0), SAT)
    # Phong hop (trai): ban dai + 10 ghe.
    L.phan('noi-that-tang-1')
    ban(L, x - 8.5, y + 0.5, z0, 5.0, 1.3)
    for k in range(5):
        cx = x - 10.5 + k
        ghe(L, cx, y - 0.45, z0, quay=-1)
        ghe(L, cx, y + 1.45, z0, quay=1)
    L.hop((x - 8.5, yb - d - 0.03, z0 + 1.0), (3.0, 0.04, 1.4), TRANG)           # bang trang
    # Bo phan mot cua (giua): quay tiep nhan ngang phong, 3 may tinh, 3 ghe can bo, hai hang ghe cho cho nguoi dan.
    L.hop((x, y + 1.2, z0), (6.8, 0.6, 1.05), GO_SANG)
    for k in (-2.2, 0, 2.2):
        may_tinh(L, x + k, y + 1.2, z0 + 0.27)
        ghe(L, x + k, y + 2.0, z0, quay=1)
    for hang in (y - 1.2, y - 2.4):
        for k in range(6):
            ghe(L, x - 2.5 + k, hang, z0, quay=1)
    # Phong lam viec (phai, phia truoc cau thang): hai ban + tu ho so.
    for k, bx in enumerate((x + 6.0, x + 8.0)):
        ban(L, bx, y + 2.6, z0, 1.4, 0.7)
        may_tinh(L, bx, y + 2.6, z0)
        ghe(L, bx, y + 3.3, z0, quay=1)
    tu_ho_so(L, x + 6.5, yb - d - 0.25, z0)
    # Tang lau: van phong mo, 8 ban lam viec + tu.
    L.phan('noi-that-tang-2')
    for k in range(4):
        for r in (y - 1.5, y + 1.8):
            bx = x - 10 + k * 3.2
            ban(L, bx, r, z1 + 0.15, 1.5, 0.75)
            may_tinh(L, bx, r, z1 + 0.15)
            ghe(L, bx, r + 0.75, z1 + 0.15, quay=1)
    for k in range(3):
        tu_ho_so(L, x - 9 + k * 1.3, yb - d - 0.25, z1 + 0.15)
    # Cua so tren mat ngoai (trang tri) + go chi.
    L.phan('cua-so')
    for t, z in enumerate((z0, z1)):
        L.hop((x, y, z + tang - 0.12), (rong + 0.24, sau + 0.24, 0.16), TRANG)
        for i in range(9):
            cx = x - rong / 2 + (i + 0.5) * rong / 9
            if t == 0 and abs(cx - x) < 2:
                continue
            cua_so(L, cx, yf - 0.03, z + 1.05, rong=1.4)
            cua_so(L, cx, yb + 0.03, z + 1.05, rong=1.4)
    L.phan('mai-chinh')
    mai_hip(L, (x, y, z2 + 0.3), rong, sau, sau * 0.3)
    L.phan('sanh')
    # SANH: ba bac tam cap 10 cm + san sanh, cot, mai sanh tam giac; DOC cho xe len san sanh o ben phai.
    rs = 5.4
    for k in range(3):
        L.hop((x, yf - 3.0 + k * 0.45, 0.2), (rs + 0.6 - k * 0.2, 3.0 - k * 0.45, 0.1 * (k + 1)), SAN)
    L.hop((x, yf - 1.0, 0.2), (rs, 2.0, 0.16), SAN)
    L.mat([Vector((x + rs / 2 + 0.3, yf - 6.0, 0.2)), Vector((x + rs / 2 + 2.3, yf - 6.0, 0.2)), Vector((x + rs / 2 + 2.3, yf - 2.6, 0.5)), Vector((x + rs / 2 + 0.3, yf - 2.6, 0.5))], SAN)
    for s_ in (-1, 1):
        for k in (0.5, 0.17):
            L.hop((x + s_ * rs * k, yf - 2.3, 0.5), (0.36, 0.36, z2 - 0.5), TRANG)
    L.hop((x, yf - 1.3, z2), (rs + 0.5, 2.7, 0.3), TRANG)
    dinh = [Vector((x - rs / 2 - 0.25, yf - 2.62, z2 + 0.3)), Vector((x + rs / 2 + 0.25, yf - 2.62, z2 + 0.3)), Vector((x, yf - 2.62, z2 + 1.7))]
    L.mat(dinh, VANG)
    L.mat([v + Vector((0, 2.6, 0)) for v in reversed(dinh)], VANG)
    L.mat([dinh[0], dinh[2], dinh[2] + Vector((0, 2.6, 0)), dinh[0] + Vector((0, 2.6, 0))], NGOI)
    L.mat([dinh[2], dinh[1], dinh[1] + Vector((0, 2.6, 0)), dinh[2] + Vector((0, 2.6, 0))], NGOI)
    return (x, yf - 2.66, z2 + 0.78)


def tru_so():
    L = Luoi()
    mong(L, 40, 32, SAN)
    # Dot 3 ngay 14/10/2026 (Phase 9): khoi chinh RONG co noi that + cau thang (cac cong trinh khac giu khoi dac - nguoi dung chot
    # lam tru so truoc, danh gia roi moi nhan rong).
    gan = nha_hai_tang_rong(L, (0, 6, 0), 26, 9)
    huy_hieu(L, gan)
    # Hai day nha phu hai ben san (mot tang).
    for s in (-1, 1):
        L.phan('nha-phu-trai' if s < 0 else 'nha-phu-phai')
        L.hop((s * 15, -3, 0.2), (7, 12, 3.4), VANG)
        mai_dau_hoi(L, (s * 15, -3, 3.6), 12, 7, 1.6, doc_y=True)
        for i in range(3):
            cua_so(L, s * 15 - s * 3.53, -7 + i * 4, 1.2, rong=0.06, cao=1.3, sau=1.4)
    hang_rao(L, 40, 32, cong=6)
    L.phan('bien-cong')
    L.hop((0, -16, 3.15), (7.4, 0.5, 0.8), TRANG)         # bien cong (de trong), gac tren hai tru cong
    cot_co(L, 0, -6.5)
    for i, (x, y) in enumerate(((-8, -11), (8, -11), (-17, 12), (17, 12), (-5, -13.5), (5, -13.5))):
        cay_canh(L, x, y, hat=i)
    xong('tru-so', L)


# ------------------------------------------------------------------ VAN PHONG AP (tru so ap / nha van hoa ap)
def van_phong_ap():
    L = Luoi()
    mong(L, 18, 16, SAN)
    L.phan('nha-chinh')
    L.hop((0, 3, 0.2), (11, 6, 3.4), VANG)
    L.hop((0, 3, 0.2), (11.3, 6.3, 0.35), BE_TONG)
    L.hop((0, 3, 3.48), (11.24, 6.24, 0.16), TRANG)
    mai_hip(L, (0, 3, 3.6), 11, 6, 1.9)
    L.hop((0, -0.9, 3.0), (5, 1.8, 0.15), NGOI)                       # mai hien
    for s in (-1, 1):
        L.hop((s * 2.3, -1.6, 0.2), (0.22, 0.22, 2.8), TRANG)
    L.hop((0, -0.04, 0.55), (1.6, 0.08, 2.3), CUA)
    for x in (-3.6, 3.6):
        cua_so(L, x, -0.03, 1.2)
        cua_so(L, x, 6.03, 1.2)
    L.phan('bien')
    L.hop((0, -0.1, 3.05), (3.4, 0.08, 0.5), XANH_BIEN)               # bien (de trong)
    hang_rao(L, 18, 16, cong=4, cao=1.1)
    cot_co(L, 4.5, -4, cao=7)
    for i, (x, y) in enumerate(((-6.5, -5), (6.8, 5.5))):
        cay_canh(L, x, y, hat=70 + i)
    xong('van-phong-ap', L)


# ------------------------------------------------------------------ CONG AN
def cong_an():
    L = Luoi()
    mong(L, 30, 26, SAN)
    L.phan('nha-chinh')
    gan = nha_hai_tang(L, (0, 5, 0), 18, 8, so_cua=7)
    huy_hieu(L, gan, bk=0.38)
    L.phan('bien')
    L.hop((0, 5 - 4.06, 3.55), (9, 0.1, 0.7), XANH_BIEN)   # bien ngang xanh (de trong)
    hang_rao(L, 30, 26, cong=5)
    L.phan('chot-gac')
    L.hop((-4.6, -11.2, 0.2), (2.2, 2.2, 2.5), VANG)        # chot gac
    mai_hip(L, (-4.6, -11.2, 2.7), 2.2, 2.2, 0.8, nho=0.35)
    cua_so(L, -4.6, -12.33, 1.1, rong=1.2, cao=1.0)
    cot_co(L, 5.5, -6, cao=8)
    L.phan('bai-xe')
    L.hop((10.5, -4, 0.2), (6, 5, 0.05), BE_TONG)           # bai xe
    for i, (x, y) in enumerate(((-11, 9), (11, 9), (-11, -8))):
        cay_canh(L, x, y, hat=10 + i)
    xong('cong-an', L)


# ------------------------------------------------------------------ TRAM Y TE
def tram_y_te():
    L = Luoi()
    mong(L, 28, 22, SAN)
    L.phan('nha-chinh')
    L.hop((0, 4, 0.2), (20, 8, 3.6), TRANG)
    L.hop((0, 4, 0.2), (20.3, 8.3, 0.4), BE_TONG)
    L.hop((0, 4, 3.6), (20.3, 8.3, 0.2), KEM)
    mai_hip(L, (0, 4, 3.8), 20, 8, 2.0, mau_=TON_XANH, mau_duoi=mau('#2c5a4c'))
    L.hop((0, -1.2, 3.2), (8, 2.4, 0.18), TON_XANH)         # mai hien cua chinh
    for s in (-1, 1):
        L.hop((s * 3.7, -2.2, 0.2), (0.25, 0.25, 3.0), TRANG)
    L.hop((0, -0.04, 0.6), (2.2, 0.08, 2.4), CUA)
    for i in (-3, -2, 2, 3):
        cua_so(L, i * 2.6, -0.03, 1.3)
    for i in range(-3, 4):
        cua_so(L, i * 2.6, 8.03, 1.3)
    # Chu thap do dang khoi tren mat tien (bieu tuong y te pho thong).
    L.phan('chu-thap')
    L.hop((0, -0.12, 4.0), (0.5, 0.12, 1.5), DO)
    L.hop((0, -0.12, 4.5), (1.5, 0.12, 0.5), DO)
    L.hop((0, -0.1, 3.85), (2.1, 0.1, 1.8), TRANG)
    hang_rao(L, 28, 22, cong=5, cao=1.2, mau_tru=TRANG)
    L.phan('nha-xe')
    L.hop((8, -6, 0.2), (5, 3, 2.6), KEM)                   # nha xe / kho
    mai_dau_hoi(L, (8, -6, 2.8), 5, 3, 0.8, mau_=TON_XANH, mau_hoi=KEM)
    for i, (x, y) in enumerate(((-10, -7), (-10, 8), (11, 8))):
        cay_canh(L, x, y, hat=20 + i)
    xong('tram-y-te', L)


# ------------------------------------------------------------------ TRUONG HOC
def truong_hoc():
    L = Luoi()
    mong(L, 52, 40, SAN)
    R, S, T = 40, 7, 3.5
    L.phan('day-lop-hoc')
    L.hop((0, 12, 0.2), (R, S, T * 2), VANG)
    L.hop((0, 12, 0.2), (R + 0.3, S + 0.3, 0.4), BE_TONG)
    yf = 12 - S / 2
    for t in range(2):
        z = 0.2 + t * T
        L.hop((0, yf - 1.1, z + T - 0.15), (R + 0.2, 2.4, 0.18), TRANG)       # san hanh lang / mai hien
        if t == 1:
            L.hop((0, yf - 2.2, z), (R, 0.1, 1.0), KEM)                        # lan can tang lau
        for i in range(11):
            x = -R / 2 + i * R / 10
            L.hop((x, yf - 2.2, z), (0.3, 0.3, T), TRANG)                      # cot hanh lang
        for i in range(8):
            x = -R / 2 + (i + 0.5) * R / 8
            L.hop((x - 1.3, yf - 0.03, z + 0.05), (1.0, 0.07, 2.3), CUA)       # cua lop
            cua_so(L, x + 0.7, yf - 0.03, z + 1.0, rong=1.8, cao=1.3)
            cua_so(L, x, 12 + S / 2 + 0.03, z + 1.0, rong=2.6, cao=1.3)
    mai_hip(L, (0, 11.2, 0.2 + T * 2), R, S + 2.2, 2.4)
    L.phan('nha-hieu-bo')
    L.hop((-23, 0, 0.2), (5, 14, 3.4), VANG)                                    # nha hieu bo
    mai_dau_hoi(L, (-23, 0, 3.6), 14, 5, 1.4, doc_y=True)
    for i in range(3):
        cua_so(L, -20.47, -4 + i * 4, 1.2, rong=0.06, cao=1.3, sau=1.6)
    hang_rao(L, 52, 40, cong=6)
    L.phan('bien-cong')
    L.hop((0, -20, 3.15), (7.4, 0.5, 0.8), XANH_BIEN)                            # bien cong (de trong)
    cot_co(L, 0, 0, cao=9)
    L.phan('san-truong')
    L.hop((0, -4, 0.2), (30, 18, 0.03), mau('#a8a294'))                         # san truong
    for i, (x, y) in enumerate(((-16, -12), (-6, -14), (6, -14), (16, -12), (20, 2), (22, 14))):
        cay_canh(L, x, y, cao=4.5, hat=30 + i)
    xong('truong-hoc', L)


# ------------------------------------------------------------------ CHO
def cho():
    L = Luoi()
    mong(L, 40, 30, BE_TONG)
    R, S, C = 30, 18, 4.6
    L.phan('nha-long')
    for i in range(7):
        for j in range(4):
            L.hop((-R / 2 + i * R / 6, -S / 2 + j * S / 3, 0.2), (0.3, 0.3, C), SAT)
    mai_dau_hoi(L, (0, 0, C + 0.2), R, S, 2.4, nho=1.2, mau_=TON, mau_hoi=mau('#6f767c'))
    # Mai chong (lay sang, thoat khi) nho len giua noc.
    L.hop((0, 0, C + 2.3), (R - 2, 3.2, 0.7), mau('#4a5056'))
    mai_dau_hoi(L, (0, 0, C + 3.0), R - 2, 3.6, 0.8, nho=0.5, mau_=TON, mau_hoi=mau('#6f767c'))
    # Sap hang: quay + mai bat nhieu mau.
    L.phan('sap-hang')
    bat = [mau('#c0392b'), mau('#2874a6'), mau('#d4ac0d'), mau('#229954'), mau('#af601a')]
    k = 0
    for i in range(6):
        for j in (-1, 0, 1):
            x, y = -R / 2 + (i + 0.5) * R / 6, j * S / 3
            L.hop((x, y, 0.2), (3.2, 1.6, 0.9), GO)
            L.hop((x, y, 1.1), (2.8, 1.2, 0.35), bat[(k * 2 + 1) % 5])   # hang hoa
            k += 1
    L.phan('quan-ngoai-troi')
    for i in range(8):                                                  # day o / bat ngoai troi truoc cho
        x = -R / 2 + (i + 0.5) * R / 8
        L.hop((x, -S / 2 - 3.2, 2.2), (3.2, 2.6, 0.08), bat[i % 5])
        for s in (-1, 1):
            L.hop((x + s * 1.4, -S / 2 - 4.3, 0.2), (0.08, 0.08, 2.0), SAT)
        L.hop((x, -S / 2 - 3.2, 0.2), (2.4, 1.2, 0.8), GO)
    L.phan('cong-cho')
    for s in (-1, 1):                                                   # cong cho: hai tru + bien (de trong)
        L.hop((s * 4, -14.6, 0.2), (0.7, 0.7, 5.2), VANG)
    L.hop((0, -14.6, 4.4), (8.8, 0.5, 1.2), DO)
    xong('cho', L)


# ------------------------------------------------------------------ CHUA KHMER (Nam tong)
def chua_khmer():
    L = Luoi()
    CAM, DO_SAM, KIM = mau('#d9822b'), mau('#9c2f1c'), VANG_KIM
    mong(L, 36, 44, SAN)
    # Nen cao hai cap + bac tam cap mat truoc.
    L.phan('nen-chanh-dien')
    L.hop((0, 2, 0.2), (20, 30, 1.2), KEM)
    L.hop((0, 2, 1.4), (17, 27, 0.6), TRANG)
    for i in range(5):
        L.hop((0, -13.6 - i * 0.5, 0.2), (6, 0.5, 1.8 - i * 0.36), SAN)
    # Chinh dien: tuong, hang cot bao quanh.
    R, S, C = 11, 21, 6.0
    L.phan('chanh-dien')
    L.hop((0, 2, 2.0), (R, S, C), KEM)
    for i in range(8):
        y = 2 - S / 2 - 1.2 + i * (S + 2.4) / 7
        for s in (-1, 1):
            L.hop((s * (R / 2 + 1.4), y, 2.0), (0.45, 0.45, C), TRANG)
            L.hop((s * (R / 2 + 1.4), y, 2.0 + C - 0.5), (0.7, 0.7, 0.5), KIM)
    for i in range(5):
        cua_so(L, R / 2 + 0.03, 2 - S / 2 + (i + 0.5) * S / 5, 3.4, rong=0.06, cao=2.6, sau=1.4, mau_=CUA)
        cua_so(L, -R / 2 - 0.03, 2 - S / 2 + (i + 0.5) * S / 5, 3.4, rong=0.06, cao=2.6, sau=1.4, mau_=CUA)
    L.hop((0, 2 - S / 2 - 0.04, 2.0), (2.6, 0.08, 4.0), CUA)
    # Mai nhieu tang chong nhau, doc dung, noc doc truc Y; moi tang hep va cao dan; vien vang; dau hoi nhon co muoi nhon (chofa dang khoi).
    z = 2.0 + C
    L.phan('mai-chanh-dien')
    for k, (rong, sau, cao, nho) in enumerate(((R + 5.0, S + 3.0, 2.2, 0.3), (R + 1.6, S - 2.0, 3.4, 0.3), (R - 3.0, S - 8.0, 3.6, 0.3))):
        mai_dau_hoi(L, (0, 2, z), sau, rong, cao, nho=nho, mau_=CAM if k % 2 == 0 else DO_SAM, mau_hoi=KIM, doc_y=True)
        for s in (-1, 1):
            yh = 2 + s * (sau / 2 + nho)
            L.mat([Vector((-0.25, yh, z + cao)), Vector((0.25, yh, z + cao)), Vector((0, yh + s * 0.9, z + cao + 2.2))], KIM)
            L.mat([Vector((0.25, yh, z + cao)), Vector((-0.25, yh, z + cao)), Vector((0, yh + s * 0.9, z + cao + 2.2))], KIM)
        L.hop((0, 2, z + cao - 0.05), (0.3, sau + 2 * nho, 0.25), KIM)       # bo noc
        z += cao * 0.62
    # Tuong rao thap + cong ba loi kieu thap.
    hang_rao(L, 36, 44, cong=5, cao=1.3, mau_tru=TRANG)
    L.phan('cong-thap')
    for s in (-1, 1):
        L.tru((s * 2.5, -22, 2.9), (s * 2.5, -22, 5.6), 0.5, 0.04, KIM, canh=6)
    L.hop((0, -22, 3.3), (5.6, 0.6, 0.7), CAM)
    L.tru((0, -22, 4.0), (0, -22, 6.6), 0.9, 0.05, KIM, canh=6)
    # Cot co / cot den truoc san + cay thot not hai ben.
    for i, (x, y) in enumerate(((-13, -14), (13, -14), (-14, 14), (14, 14))):
        L.phan(f'cay-{i + 1}')
        L.tru((x, y, 0.2), (x, y, 7.5), 0.22, 0.16, GO, canh=5)
        L.khoi_la((x, y, 8.2), 1.9, LA, CO, det=(1.0, 0.55, 1.0), chia=1, hat=40 + i)
    xong('chua-khmer', L)


# ------------------------------------------------------------------ CHUA BAC TONG
def mai_cong(L, tam, rong, sau, cao, vuon=1.4, hat_=0.9, mau_=NGOI_DAM):
    """Mai ngoi bon mai co GOC HAT len (dao cong): mep mai rong hon than `vuon`, bon goc nhac cao `hat_`."""
    x, y, z = tam
    a, b = rong / 2 + vuon, sau / 2 + vuon
    noc = max(0.5, rong / 2 - sau / 2)
    goc = [Vector((x - a, y - b, z + hat_)), Vector((x + a, y - b, z + hat_)), Vector((x + a, y + b, z + hat_)), Vector((x - a, y + b, z + hat_))]
    giua = [Vector((x, y - b, z)), Vector((x + a, y, z)), Vector((x, y + b, z)), Vector((x - a, y, z))]
    n = [Vector((x - noc, y, z + cao)), Vector((x + noc, y, z + cao))]
    L.mat([goc[0], giua[0], n[0]], mau_)
    L.mat([giua[0], goc[1], n[1]], mau_)
    L.mat([giua[0], n[1], n[0]], mau_)
    L.mat([goc[2], giua[2], n[1]], mau_)
    L.mat([giua[2], goc[3], n[0]], mau_)
    L.mat([giua[2], n[0], n[1]], mau_)
    L.mat([goc[1], giua[1], n[1]], mau_)
    L.mat([giua[1], goc[2], n[1]], mau_)
    L.mat([goc[3], giua[3], n[0]], mau_)
    L.mat([giua[3], goc[0], n[0]], mau_)
    L.mat([goc[3], goc[2], goc[1], goc[0]], mau('#4a2018'))
    L.hop((x, y, z + cao - 0.1), (noc * 2 + 0.6, 0.35, 0.4), mau('#d8d2c4'))   # bo noc


def chua():
    L = Luoi()
    DO_COT = mau('#8e2b1f')
    mong(L, 34, 42, SAN)
    # Chinh dien: nen cao, hang cot do, tuong vang, hai tang mai cong.
    L.phan('chanh-dien')
    L.hop((0, 6, 0.2), (22, 15, 0.9), BE_TONG)
    for i in range(4):
        L.hop((0, -1.9 - i * 0.45, 0.2), (8, 0.45, 0.9 - i * 0.22), SAN)
    R, S, C = 18, 11, 4.6
    L.hop((0, 6, 1.1), (R, S, C), VANG)
    for i in range(7):
        x = -R / 2 - 0.9 + i * (R + 1.8) / 6
        for y in (6 - S / 2 - 1.3, 6 + S / 2 + 1.3):
            L.hop((x, y, 1.1), (0.42, 0.42, C), DO_COT)
    for i in (-2, -1, 0, 1, 2):
        L.hop((i * 3.2, 6 - S / 2 - 0.04, 1.1), (2.0, 0.08, 3.2), CUA)
    L.phan('mai-chanh-dien')
    mai_cong(L, (0, 6, 1.1 + C), R + 2.6, S + 2.6, 2.6, vuon=1.2, hat_=1.0)
    L.hop((0, 6, 1.1 + C + 1.5), (R - 5, S - 4.5, 1.5), VANG)
    mai_cong(L, (0, 6, 1.1 + C + 3.0), R - 5, S - 4.5, 2.2, vuon=1.4, hat_=0.9)
    # Cong tam quan: ba loi, loi giua cao, moi loi mot mai cong nho.
    L.phan('cong-tam-quan')
    for x, rong, cao in ((0, 4.6, 5.4), (-5.2, 3.2, 4.0), (5.2, 3.2, 4.0)):
        for s in (-1, 1):
            L.hop((x + s * rong / 2, -20, 0.2), (0.9, 1.2, cao), VANG)
        L.hop((x, -20, cao - 0.6), (rong + 0.9, 1.2, 0.9), VANG)
        mai_cong(L, (x, -20, cao + 0.3), rong + 0.6, 1.4, 1.1, vuon=0.7, hat_=0.5)
    hang_rao(L, 34, 42, cong=14, cao=1.3)
    # Lu huong (dang khoi) giua san + cay.
    L.phan('lu-huong')
    L.tru((0, -8, 0.2), (0, -8, 1.1), 0.5, 0.75, mau('#6b6258'), canh=8)
    L.hop((0, -8, 0.2), (1.4, 1.4, 0.3), BE_TONG)
    for i, (x, y) in enumerate(((-12, -12), (12, -12), (-13, 12), (13, 12), (-8, -4), (8, -4))):
        cay_canh(L, x, y, cao=4.6, hat=50 + i)
    xong('chua', L)


# ------------------------------------------------------------------ CONG CHAO KHU DU LICH
def cong_chao():
    L = Luoi()
    XANH = mau('#2e7d5b')
    for s in (-1, 1):
        L.phan('tru-trai' if s < 0 else 'tru-phai')
        L.hop((s * 7, 0, -3.0), (2.0, 2.0, 3.6), BE_TONG)
        L.hop((s * 7, 0, 0.6), (1.4, 1.4, 6.6), KEM)
        L.hop((s * 7, 0, 0.6), (1.7, 1.7, 1.2), mau('#8a8275'))      # chan tru op da
        L.hop((s * 7, 0, 7.2), (1.8, 1.8, 0.3), XANH)
        mai_hip(L, (s * 7, 0, 7.5), 1.8, 1.8, 1.2, nho=0.4, mau_=NGOI)
    L.phan('xa-ngang')
    L.hop((0, 0, 5.4), (14, 0.9, 1.5), XANH)                          # xa ngang
    L.hop((0, -0.5, 5.6), (11, 0.08, 1.1), TRANG)                     # bien (de trong)
    L.hop((0, 0, 6.9), (15.4, 1.3, 0.25), KEM)
    mai_dau_hoi(L, (0, 0, 7.15), 15.4, 1.3, 0.9, nho=0.5, mau_=NGOI, mau_hoi=KEM)
    for i, s in enumerate((-1, 1)):
        cay_canh(L, s * 10.5, 1.5, cao=4.2, hat=60 + i)
        L.hop((s * 10.5, 1.5, -3.0), (2.4, 2.4, 3.3), BE_TONG)    # be cay (cung bo phan voi cay)
    xong('cong-chao', L, xa=2.3)


don_canh()
for ham in (tru_so, van_phong_ap, cong_an, tram_y_te, truong_hoc, cho, chua_khmer, chua, cong_chao):
    ham()
