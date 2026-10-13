"""
CAY THOT NOT (Borassus flabellifer) - cay dac trung vung Bay Nui. Than thang, xam den, co ngan; tan tron gom cac tau la hinh
QUAT xoe cung tren cuong dai; vai tau la kho ru xuong duoi tan; chum qua tim den. Cao ~15 m (ban do nhan ti le 0,75 - 1,35).
Ngan sach: duoi 900 tam giac (cay gan); ban do con ve hang nghin cay nay nen khong duoc hon.
Chay: blender -b --python tools/blender/thot-not.py -- <thu muc xuat> [anh xem thu.png]
"""
import math
import os
import random
import sys
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Matrix, Vector
from chung import Luoi, anh_xem, don_canh, mau, tham_so, xuat

random.seed(7)
don_canh()
L = Luoi()
CAO = 14.0
THAN, THAN_SANG = mau('#3f3832'), mau('#5a5047')
LA, LA_NHAT, LA_KHO, CUONG, QUA = mau('#3f6b2c'), mau('#5c8a3a'), mau('#8a7444'), mau('#6b7a3a'), mau('#2a1a2c')

# Than: 7 khuc, goc phinh, hoi cong; mau doi xen ke cho ra "ngan".
diem = [Vector((math.sin(i * 0.9) * 0.02 * i, math.cos(i * 0.7) * 0.015 * i, CAO * i / 7)) for i in range(8)]
bk = [0.42, 0.33, 0.29, 0.27, 0.26, 0.25, 0.25, 0.27]
for i in range(7):
    L.tru(diem[i], diem[i + 1], bk[i], bk[i + 1], THAN if i % 2 == 0 else THAN_SANG, canh=7)
dinh = diem[-1]


def tau_la(huong, ngang, dai_cuong, bk_quat, mau_la, mau_dau):
    """Mot tau la: cuong + quat xep nep. `huong` = goc quanh than, `ngang` = goc so voi mat ngang (am = ru xuong)."""
    m = Matrix.Translation(dinh) @ Matrix.Rotation(huong, 4, 'Z') @ Matrix.Rotation(ngang, 4, 'X')
    goc = m @ Vector((0, 0.15, 0))
    tam = m @ Vector((0, dai_cuong, 0))
    L.tru(goc, tam, 0.045, 0.03, CUONG, canh=3)
    # Quat: 9 nan, xoe 250 do, nep len xuong xen ke, mep hoi vong len.
    n = 9
    vanh = []
    for i in range(n + 1):
        a = math.radians(-125 + 250 * i / n)
        r = bk_quat * (0.82 + 0.18 * math.cos(a * 0.7))
        z = (0.10 if i % 2 else -0.06) + 0.12 * r
        vanh.append(m @ Vector((math.sin(a) * r, dai_cuong + math.cos(a) * r * 0.9, z)))
    for i in range(n):
        L.mat([tam, vanh[i], vanh[i + 1]], mau_la if i % 2 else mau_dau)


# Tan: 22 tau xanh xep theo goc vang, tu ngang toi gan dung dung; 5 tau kho ru xuong.
for i in range(22):
    t = i / 21
    tau_la(i * 2.39996, math.radians(-18 + 92 * t ** 0.8), 1.9 - 0.5 * t, 1.85 - 0.45 * t, LA, LA_NHAT)
for i in range(5):
    tau_la(i * 1.31 + 0.4, math.radians(-62 - 8 * (i % 2)), 1.3, 1.2, LA_KHO, mau('#73623a'))
# Chum qua: 3 khoi nho duoi tan.
for i in range(3):
    a = i * 2.1
    c = dinh + Vector((math.cos(a) * 0.38, math.sin(a) * 0.38, -0.35))
    L.tru(c + Vector((0, 0, -0.16)), c + Vector((0, 0, 0.16)), 0.17, 0.12, QUA, canh=5, nap=True)

ob = L.thanh_doi_tuong('thot-not', hai_mat=True)
ts = tham_so()
xuat(os.path.join(ts[0], 'thot-not.glb'), [ob])
if len(ts) > 1:
    anh_xem(ts[1], (0, 0, 8), 26, cao=0.1)
