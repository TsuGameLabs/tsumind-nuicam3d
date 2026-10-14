"""
NHA CAP BON MAT TIEN (lam lai dot 3 ngay 14/10/2026 - yeu cau nguoi dung: "toa nha hai tang mau vang" -> nha CAP BON mau XAM, mai TON,
CUA KEO). Mat tien 5 m, sau 11 m, mot tang cao 3,6 m: tuong xi mang xam, tuong chan mai phia truoc; mai ton LUON SONG doc ve sau,
tuong hoi hai ben XAY KIN toi sat mai (khong con khe ho giua tuong va mai nhu ban cu); cua keo xep bang thep chiem gan het mat tien,
cua phu + cua so co song sat ben hong; hien ton nho tren cua.
Xuat HAI tep: `nha-pho.glb` va `nha-pho-ghe.glb` (them mot GHE DA truoc san - ban do dat cho ~1/5 so nha mat tien).
KHONG dung lai mot can nha cu the nao cua nguoi dan - day la MAU chung. Ngan sach: duoi 900 tam giac. Mat tien huong -Y.
"""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
from chung import Luoi, anh_xem, don_canh, mau, tham_so, xuat

R, S_, T = 5.0, 11.0, 3.6
TUONG, CHAN_MAI, NEN = mau('#a3a5a6'), mau('#b8babb'), mau('#8f8a80')
TON, TON_TOI, THEP, TOI, KINH = mau('#5f6f7d'), mau('#46525d'), mau('#9aa1a6'), mau('#2a2e31'), mau('#27343b')
DA, DA_TOI = mau('#cfcbc2'), mau('#a9a59b')
y0 = -S_ / 2


def mai_ton_luon_song(L, x0, x1, y_a, z_a, y_b, z_b, buoc=0.2, bien=0.025):
    """Mai ton luon song: cac song chay DOC theo chieu doc mai; mat cat ngang la song tam giac. Hai mat (mat duoi toi hon)."""
    n = max(2, int(round((x1 - x0) / buoc)))
    for i in range(n):
        xa, xb = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        xm = (xa + xb) / 2
        for (u, v, zu, zv) in ((xa, xm, 0.0, bien), (xm, xb, bien, 0.0)):
            q = [Vector((u, y_a, z_a + zu)), Vector((v, y_a, z_a + zv)), Vector((v, y_b, z_b + zv)), Vector((u, y_b, z_b + zu))]
            L.mat(q, TON)
            L.mat(list(reversed([p - Vector((0, 0, 0.004)) for p in q])), TON_TOI)


def dung(co_ghe):
    don_canh()
    L = Luoi()
    L.hop((0, 0, 0), (R + 0.3, S_ + 0.3, 0.25), NEN)
    L.hop((0, 0, 0.25), (R, S_, T), TUONG)
    zt = 0.25 + T
    # Mai doc tu truoc (zt + 0.65) ve sau (zt + 0.12). Tuong hoi hai ben va tuong sau xay KIN len toi mat duoi mai.
    zf, zb = zt + 0.65, zt + 0.12
    yf, yb = y0 + 0.2, S_ / 2
    for x in (-R / 2, R / 2):
        L.mat([Vector((x, yf, zt)), Vector((x, yb, zt)), Vector((x, yb, zb)), Vector((x, yf, zf))], TUONG)
        L.mat([Vector((x, yf, zf)), Vector((x, yb, zb)), Vector((x, yb, zt)), Vector((x, yf, zt))], TUONG)
    L.hop((0, yb - 0.1, zt), (R, 0.2, zb - zt), TUONG)
    # Tuong chan mai phia truoc (che dau mai) + vien.
    L.hop((0, y0 + 0.1, zt), (R + 0.04, 0.2, 0.95), CHAN_MAI)
    L.hop((0, y0 + 0.1, zt + 0.95), (R + 0.14, 0.28, 0.06), TUONG)
    mai_ton_luon_song(L, -R / 2 - 0.25, R / 2 + 0.25, yf, zf + 0.01, yb + 0.45, zb - 0.05)
    # CUA KEO XEP: nen toi (trong cua hang) + ray tren / duoi + song thep doc + thanh cheo moi o.
    ox0, ox1, oz0, oz1 = -2.1, 1.3, 0.25, 3.0
    L.hop(((ox0 + ox1) / 2, y0 - 0.005, oz0), (ox1 - ox0, 0.02, oz1 - oz0), TOI)
    L.hop(((ox0 + ox1) / 2, y0 - 0.04, oz1 - 0.06), (ox1 - ox0 + 0.1, 0.06, 0.08), THEP)
    L.hop(((ox0 + ox1) / 2, y0 - 0.04, oz0), (ox1 - ox0 + 0.1, 0.06, 0.05), THEP)
    so = 16
    for i in range(so + 1):
        x = ox0 + (ox1 - ox0) * i / so
        L.hop((x, y0 - 0.035, oz0), (0.025, 0.03, oz1 - oz0), THEP)
        if i < so:
            xn = ox0 + (ox1 - ox0) * (i + 1) / so
            L.dai([Vector((x, y0 - 0.032, oz0 + 0.25)), Vector((xn, y0 - 0.032, (oz0 + oz1) / 2))], 0.012, THEP)
            L.dai([Vector((xn, y0 - 0.032, (oz0 + oz1) / 2)), Vector((x, y0 - 0.032, oz1 - 0.2))], 0.012, THEP)
    # Cua phu bang nhom kinh + cua so hong co song sat.
    L.hop((1.95, y0 - 0.02, 0.25), (0.85, 0.05, 2.35), KINH)
    L.hop((1.95, y0 - 0.04, 2.6), (0.95, 0.06, 0.06), THEP)
    for y in (-1.2, 2.8):
        for x in (-R / 2 - 0.02, R / 2 + 0.02):
            L.hop((x, y, 1.3), (0.05, 1.2, 1.1), KINH)
            for k in range(4):
                L.hop((x * 1.004, y - 0.45 + k * 0.3, 1.3), (0.03, 0.02, 1.1), TOI)
    # Hien ton nho tren cua (doc ra truoc).
    mai_ton_luon_song(L, -2.4, 2.4, y0 + 0.05, 3.3, y0 - 0.95, 3.05, buoc=0.3, bien=0.02)
    if co_ghe:
        # GHE DA truoc san: mat ghe da mai + hai chan, dat lech mot ben cua.
        gx, gy = 1.6, y0 - 1.5
        L.hop((gx, gy, 0.0), (1.3, 0.4, 0.06), DA_TOI)
        for dx in (-0.48, 0.48):
            L.hop((gx + dx, gy, 0.06), (0.14, 0.34, 0.36), DA)
        L.hop((gx, gy, 0.42), (1.3, 0.42, 0.07), DA)
    ten = 'nha-pho-ghe' if co_ghe else 'nha-pho'
    ob = L.thanh_doi_tuong(ten, hai_mat=False)
    ts = tham_so()
    print(f'NHA {ten}: {len(ob.data.polygons)} tam giac')
    xuat(os.path.join(ts[0], ten + '.glb'), [ob])
    if len(ts) > 1:
        anh_xem(os.path.join(ts[1], ten + '.png'), (0, -2, 2.5), 17, cao=0.25, goc=0.55)


for co in (False, True):
    dung(co)
