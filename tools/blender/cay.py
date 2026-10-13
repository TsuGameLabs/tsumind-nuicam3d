"""
BO CAY con lai (cung quy uoc voi thot-not.py): dua, xoai, tre, cay rung nui. Moi cay MOT luoi mau theo dinh, hai mat.
Ngan sach moi cay duoi 900 tam giac. Chieu cao khop voi hinh khoi cu de phep ti le trong ban do khong doi:
dua ~10 m, xoai ~7 m, tre ~9 m, cay rung ~13 m.
Chay: blender -b --python tools/blender/cay.py -- <thu muc xuat> [anh xem thu.png]
"""
import math
import os
import random
import sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from mathutils import Matrix, Vector
from chung import Luoi, anh_xem, don_canh, mau, tham_so, xuat

ts = tham_so()
don_canh()
ds = []


def dua():
    r = random.Random(11)
    L = Luoi()
    than_a, than_b = mau('#7a6a55'), mau('#8d7b63')
    # Than cong nhe ve mot phia, goc phinh.
    p = [Vector((0.9 * (i / 7) ** 2, 0.15 * math.sin(i), 9.0 * i / 7)) for i in range(8)]
    bk = [0.34, 0.24, 0.2, 0.18, 0.17, 0.16, 0.15, 0.17]
    for i in range(7):
        L.tru(p[i], p[i + 1], bk[i], bk[i + 1], than_a if i % 2 else than_b, canh=6)
    dinh = p[-1]
    # 15 tau la long chim: song la cong ru xuong, la chet gap chu V.
    for i in range(15):
        huong = i * 2.39996
        nang = math.radians(55 - 62 * (i / 14))
        dai_ = 4.3 - 0.6 * r.random()
        diem = []
        for k in range(6):
            t = k / 5
            ra = dai_ * t
            # Cang xa goc cang ru.
            z = math.sin(nang) * ra - 1.5 * t * t * (1.2 - math.sin(nang))
            d = math.cos(nang) * ra * (1 - 0.15 * t)
            diem.append(dinh + Vector((math.cos(huong) * d, math.sin(huong) * d, z + 0.1)))
        L.dai(diem, lambda t: 1.25 * math.sin(math.pi * min(1.0, t * 0.9 + 0.1)) + 0.12, mau('#4a7a32') if i % 3 else mau('#648f3c'), vong=0.55)
    # Buong dua.
    for i in range(4):
        a = i * 1.7
        c = dinh + Vector((math.cos(a) * 0.3, math.sin(a) * 0.3, -0.3))
        L.khoi_la(c, 0.2, mau('#5a6b2a'), mau('#8a9a3a'), chia=1, nhieu=0.05, hat=i)
    return L.thanh_doi_tuong('dua', hai_mat=True)


def khoi_tan(L, r, tam, bk, toi, sang, so, hat):
    for i in range(so):
        a = r.random() * math.tau
        d = bk * 0.55 * r.random() ** 0.5
        c = Vector(tam) + Vector((math.cos(a) * d, math.sin(a) * d, (r.random() - 0.35) * bk * 0.55))
        L.khoi_la(c, bk * (0.5 + 0.3 * r.random()), toi, sang, det=(1.0, 0.72, 1.0), nhieu=0.2, hat=hat + i)


def xoai():
    r = random.Random(5)
    L = Luoi()
    vo = mau('#4f4034')
    L.tru((0, 0, 0), (0.1, 0, 2.2), 0.3, 0.22, vo, canh=6)
    # Ba canh chinh toa ra.
    for a in (0.3, 2.4, 4.4):
        L.tru((0.1, 0, 2.1), (0.1 + math.cos(a) * 1.5, math.sin(a) * 1.5, 4.0), 0.16, 0.08, vo, canh=5)
    khoi_tan(L, r, (0.1, 0, 5.0), 3.3, mau('#254a22'), mau('#4c7f33'), 7, 100)
    return L.thanh_doi_tuong('xoai', hai_mat=True)


def cay_rung():
    r = random.Random(9)
    L = Luoi()
    vo = mau('#463a30')
    L.tru((0, 0, 0), (0.15, 0.1, 7.5), 0.38, 0.2, vo, canh=6)
    for a, z in ((0.5, 6.0), (2.7, 6.8), (4.6, 5.4)):
        L.tru((0.12, 0.08, z), (0.12 + math.cos(a) * 2.0, 0.08 + math.sin(a) * 2.0, z + 2.2), 0.13, 0.06, vo, canh=4)
    khoi_tan(L, r, (0.15, 0.1, 9.6), 4.2, mau('#1c3d22'), mau('#3d6b30'), 6, 200)
    khoi_tan(L, r, (0.4, -0.3, 11.6), 2.6, mau('#234a26'), mau('#467a36'), 3, 300)
    return L.thanh_doi_tuong('cay-rung', hai_mat=True)


def tre():
    r = random.Random(3)
    L = Luoi()
    # Bui tre: 8 than manh cong ra ngoai, moi than vai chum la o nua tren.
    for i in range(8):
        a = i * 0.785 + r.random() * 0.4
        nghieng = 0.9 + r.random() * 1.6
        cao = 7.5 + r.random() * 2.5
        goc = Vector((math.cos(a) * 0.35, math.sin(a) * 0.35, 0))
        diem = [goc + Vector((math.cos(a) * nghieng * (k / 5) ** 2.2, math.sin(a) * nghieng * (k / 5) ** 2.2, cao * k / 5)) for k in range(6)]
        for k in range(5):
            L.tru(diem[k], diem[k + 1], 0.055 - 0.007 * k, 0.05 - 0.007 * k, mau('#7d9a3f') if k % 2 else mau('#93ad4c'), canh=4)
        for k in (2, 3, 4, 5):
            for j in range(2):
                b = a + (j - 0.5) * 2.2 + r.random()
                dau = diem[k] + Vector((math.cos(b) * 1.5, math.sin(b) * 1.5, -0.45 + 0.3 * r.random()))
                giua = (diem[k] + dau) / 2 + Vector((0, 0, 0.25))
                L.dai([diem[k], giua, dau], lambda t: 0.75 * math.sin(math.pi * (t * 0.85 + 0.08)) + 0.05, mau('#5c8a36') if (k + j) % 2 else mau('#76a244'), vong=0.3)
    return L.thanh_doi_tuong('tre', hai_mat=True)


for i, (ten, ham) in enumerate((('dua', dua), ('xoai', xoai), ('cay-rung', cay_rung), ('tre', tre))):
    ob = ham()
    xuat(os.path.join(ts[0], ten + '.glb'), [ob])
    print('CAY', ten, len(ob.data.polygons), 'tam giac, cao', round(ob.dimensions.z, 1))
    ob.location.x = (i - 1.5) * 9.5
if len(ts) > 1:
    anh_xem(ts[1], (0, 0, 5.5), 36, cao=0.12, goc=0.25, co=(1280, 620))
