"""
BO NHA MAU cho khu dan cu (cung voi nha-pho.py): bon kieu thuong gap o vung Bay Nui. KHONG dung lai nha cu the cua ai.
  nha-cap-4  nha tret mai ngoi hai mai co hien truoc (nha nong thon pho bien nhat)
  nha-ton    nha nho mai ton mot mai, vach ton / go, co chai che truoc
  nha-san    nha san go kieu Khmer: cot cao, cau thang, mai doc nhon
  quan       quan nuoc / tap hoa ven duong: mai la, quay, bo ban ghe nhua
Mat tien huong -Y. Moi mo hinh mot luoi mau theo dinh, duoi 700 tam giac. Tuong son mau SANG de ban do nhan mau rieng tung can.
Chay: blender -b --python tools/blender/nha.py -- <thu muc xuat> [anh xem thu.png]
"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
from chung import Luoi, anh_xem, don_canh, mau, tham_so, xuat

ts = tham_so()
don_canh()
NEN, VIEN, KINH, GO, GO_TOI, SAT = mau('#8f8a80'), mau('#f3ead8'), mau('#27343b'), mau('#7a5536'), mau('#4d3624'), mau('#2b2b2b')
NGOI, NGOI_TOI, TON, TON_TOI, LA = mau('#a8452f'), mau('#7d3323'), mau('#7f8a91'), mau('#5d666c'), mau('#9a8452')


def mai_hai_mai(L, rong, sau, z, cao, nho, mau_a, mau_b, y_tam=0.0):
    """Mai doc hai mai, noc chay theo truc X. `nho` = phan mai nho ra khoi tuong."""
    x0, x1 = -rong / 2 - nho, rong / 2 + nho
    y0, y1 = y_tam - sau / 2 - nho, y_tam + sau / 2 + nho
    a, b = Vector((x0, y0, z)), Vector((x1, y0, z))
    c, d = Vector((x1, y1, z)), Vector((x0, y1, z))
    n0, n1 = Vector((x0, y_tam, z + cao)), Vector((x1, y_tam, z + cao))
    for mat, m in (([a, b, n1, n0], mau_a), ([c, d, n0, n1], mau_b)):
        L.mat(mat, m)
        L.mat(list(reversed(mat)), mau('#3a2a22'))
    # Hai dau hoi (tam giac tuong).
    t0, t1 = -rong / 2, rong / 2
    for x, dao in ((t0, False), (t1, True)):
        tg = [Vector((x, y_tam - sau / 2, z)), Vector((x, y_tam + sau / 2, z)), Vector((x, y_tam, z + cao * (sau / (sau + 2 * nho))))]
        L.mat(tg if dao else list(reversed(tg)), VIEN)


def nha_cap_4():
    L = Luoi()
    R, S_, T = 7.5, 6.0, 3.2
    tuong = mau('#f0e6c8')
    L.hop((0, 0.6, 0), (R + 0.6, S_ + 2.6, 0.3), NEN)
    L.hop((0, 1.0, 0.3), (R, S_, T), tuong)
    # Hien truoc: 4 cot + san.
    for x in (-R / 2 + 0.15, -1.2, 1.2, R / 2 - 0.15):
        L.hop((x, -S_ / 2 - 0.6 + 1.0 - 0.9, 0.3), (0.2, 0.2, 2.6), VIEN)
    yf = 1.0 - S_ / 2
    L.hop((0, yf - 0.03, 0.3), (1.3, 0.08, 2.3), GO)
    for x in (-2.4, 2.4):
        L.hop((x, yf - 0.03, 1.2), (1.3, 0.08, 1.2), KINH)
        L.hop((x, yf - 0.05, 1.12), (1.5, 0.1, 0.08), VIEN)
    for y in (0.2, 2.2):
        L.hop((-R / 2 - 0.02, y, 1.3), (0.06, 1.0, 1.1), KINH)
        L.hop((R / 2 + 0.02, y, 1.3), (0.06, 1.0, 1.1), KINH)
    mai_hai_mai(L, R, S_ + 1.6, 0.3 + T - 0.25, 1.9, 0.45, NGOI, NGOI_TOI, y_tam=0.2)
    return L.thanh_doi_tuong('nha-cap-4')


def nha_ton():
    L = Luoi()
    R, S_, T = 4.6, 5.4, 2.7
    vach = mau('#dfe6ea')
    L.hop((0, 0, 0), (R + 0.3, S_ + 0.3, 0.2), NEN)
    L.hop((0, 0, 0.2), (R, S_, T), vach)
    yf = -S_ / 2
    L.hop((-0.9, yf - 0.03, 0.2), (1.0, 0.07, 2.1), GO)
    L.hop((1.1, yf - 0.03, 1.1), (1.3, 0.07, 1.0), KINH)
    # Mai ton mot mai doc ve sau, nho ra truoc lam chai.
    z = 0.2 + T
    m = [Vector((-R / 2 - 0.3, yf - 1.4, z + 0.55)), Vector((R / 2 + 0.3, yf - 1.4, z + 0.55)), Vector((R / 2 + 0.3, S_ / 2 + 0.3, z - 0.05)), Vector((-R / 2 - 0.3, S_ / 2 + 0.3, z - 0.05))]
    L.mat(m, TON)
    L.mat(list(reversed(m)), TON_TOI)
    L.hop((0, yf + 0.05, z), (R, 0.1, 0.5), vach)
    for x in (-R / 2 - 0.15, R / 2 + 0.15):
        L.hop((x, yf - 1.3, 0), (0.08, 0.08, z + 0.5), SAT)
    # Lu nuoc va ghe da truoc nha.
    L.tru((R / 2 - 0.5, yf - 0.6, 0), (R / 2 - 0.5, yf - 0.6, 0.8), 0.32, 0.38, mau('#8b5a3c'), canh=7, nap=True)
    return L.thanh_doi_tuong('nha-ton')


def nha_san():
    L = Luoi()
    R, S_, CAO_SAN, T = 5.6, 5.0, 1.9, 2.5
    go = mau('#b08a5a')
    for x in (-R / 2 + 0.2, 0, R / 2 - 0.2):
        for y in (-S_ / 2 + 0.2, 0, S_ / 2 - 0.2):
            L.hop((x, y, 0), (0.22, 0.22, CAO_SAN), GO_TOI)
    L.hop((0, -0.5, CAO_SAN), (R + 0.3, S_ + 1.4, 0.16), GO)
    L.hop((0, 0, CAO_SAN + 0.16), (R, S_, T), go)
    yf = -S_ / 2
    L.hop((0.8, yf - 0.03, CAO_SAN + 0.16), (0.95, 0.07, 2.0), GO_TOI)
    L.hop((-1.3, yf - 0.03, CAO_SAN + 1.0), (1.1, 0.07, 1.0), KINH)
    # Lan can hien + cau thang 6 bac.
    L.hop((-1.0, yf - 1.1, CAO_SAN + 0.16 + 0.8), (R - 1.9, 0.06, 0.07), GO_TOI)
    for i in range(5):
        L.hop((-R / 2 + 0.1 + i * 0.75, yf - 1.1, CAO_SAN + 0.16), (0.06, 0.06, 0.8), GO_TOI)
    for i in range(6):
        L.hop((R / 2 - 0.9, yf - 1.35 - i * 0.3, CAO_SAN - (i + 1) * (CAO_SAN / 6)), (1.0, 0.3, 0.07), GO)
    mai_hai_mai(L, R, S_ + 1.2, CAO_SAN + 0.16 + T - 0.15, 2.6, 0.55, NGOI, NGOI_TOI, y_tam=-0.3)
    return L.thanh_doi_tuong('nha-san')


def quan():
    L = Luoi()
    R, S_ = 5.0, 3.6
    L.hop((0, 0, 0), (R + 0.6, S_ + 2.4, 0.12), NEN)
    for x in (-R / 2, R / 2):
        for y in (-S_ / 2, S_ / 2):
            L.hop((x, y, 0.12), (0.14, 0.14, 2.5), GO_TOI)
    L.hop((0, S_ / 2 - 0.05, 0.12), (R, 0.1, 2.5), mau('#e9e2cf'))
    mai_hai_mai(L, R, S_, 2.55, 1.2, 0.7, LA, mau('#7d6a40'))
    # Quay hang + ke.
    L.hop((-0.9, -0.2, 0.12), (2.4, 0.7, 0.95), mau('#3f7a8c'))
    L.hop((-0.9, -0.2, 1.07), (2.5, 0.8, 0.05), VIEN)
    L.hop((1.6, 1.2, 0.12), (1.2, 0.5, 1.7), GO)
    # Bo ban ghe nhua truoc quan.
    for bx in (-1.2, 1.4):
        L.hop((bx, -2.3, 0.12 + 0.62), (0.9, 0.9, 0.05), mau('#c0392b'))
        L.hop((bx, -2.3, 0.12), (0.12, 0.12, 0.62), SAT)
        for dx, dy in ((-0.75, 0), (0.75, 0), (0, -0.75)):
            L.hop((bx + dx, -2.3 + dy, 0.12), (0.34, 0.34, 0.42), mau('#2f6fb3'))
    return L.thanh_doi_tuong('quan')


for i, (ten, ham) in enumerate((('nha-cap-4', nha_cap_4), ('nha-ton', nha_ton), ('nha-san', nha_san), ('quan', quan))):
    ob = ham()
    xuat(os.path.join(ts[0], ten + '.glb'), [ob])
    print('NHA', ten, len(ob.data.polygons), 'tam giac')
    ob.location.x = (i - 1.5) * 10.5
if len(ts) > 1:
    anh_xem(ts[1], (0, 0, 2.2), 30, cao=0.32, goc=0.5, co=(1280, 560))
