"""
NHA PHO HAI TANG kieu pho bien o trung tam xa va doc duong tinh: mat tien hep 5 m, sau 11 m; tang tret la cua cuon / cua sat
co mai hien bat soc; tang lau co ban cong lan can sat, cua so chop; tuong son vang, vien trang; mai ton do doc ve sau, be nuoc
inox tren mai. KHONG dung lai mot can nha cu the nao cua nguoi dan (muc 11.1) - day la MAU chung, ban do doi mau tuong theo ban sao.
Kieu dang tham khao: nha pho Viet Nam noi chung (video mau cua du an la canh game do thi, chi dung lam goi y phong cach).
Ngan sach: duoi 700 tam giac.  Mat tien huong -Y.
"""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
from chung import Luoi, anh_xem, don_canh, mau, tham_so, xuat

don_canh()
L = Luoi()
R, S_, T1, T2 = 5.0, 11.0, 3.7, 3.3
TUONG, VIEN, NEN = mau('#e3b54f'), mau('#f3ead8'), mau('#8f8a80')
CUA, KINH, SAT, TON, INOX = mau('#3d4a52'), mau('#27343b'), mau('#2b2b2b'), mau('#8a3b2c'), mau('#c9ced2')
HIEN_A, HIEN_B, GO = mau('#2f6f8f'), mau('#eef2f4'), mau('#6b4a2f')
y0 = -S_ / 2  # mat tien

# Nen + than nha hai tang.
L.hop((0, 0, 0), (R + 0.3, S_ + 0.3, 0.25), NEN)
L.hop((0, 0, 0.25), (R, S_, T1), TUONG)
L.hop((0, 0, 0.25 + T1), (R + 0.16, S_ + 0.16, 0.14), VIEN)
L.hop((0, 0.6, 0.39 + T1), (R, S_ - 1.2, T2), TUONG)
# Tang tret: cua cuon rong + cua phu.
L.hop((-0.55, y0 - 0.03, 0.25), (3.3, 0.08, 2.9), CUA)
L.hop((1.85, y0 - 0.03, 0.25), (0.9, 0.08, 2.4), GO)
# Mai hien bat soc (6 dai xen mau), doc ra truoc.
for i in range(6):
    x = -R / 2 + (i + 0.5) * R / 6
    a = Vector((x - R / 12, y0, 3.35)); b = Vector((x + R / 12, y0, 3.35))
    c = Vector((x + R / 12, y0 - 1.5, 2.85)); d = Vector((x - R / 12, y0 - 1.5, 2.85))
    L.mat([a, d, c, b], HIEN_A if i % 2 == 0 else HIEN_B)
    L.mat([a, b, c, d], HIEN_A if i % 2 == 0 else HIEN_B)
# Ban cong tang lau: san + lan can sat (tay vin + 6 song).
zb = 0.39 + T1
L.hop((0, y0 + 0.6, zb), (R, 1.2, 0.02), NEN)
L.hop((0, y0 + 0.04, zb + 0.95), (R, 0.05, 0.06), SAT)
for i in range(7):
    L.hop((-R / 2 + 0.1 + i * (R - 0.2) / 6, y0 + 0.04, zb), (0.04, 0.04, 0.95), SAT)
# Mat tien tang lau (lui vao 1,2 m): cua di ban cong + cua so chop, vien trang.
yf = y0 + 1.2
L.hop((-1.2, yf - 0.03, zb), (1.2, 0.07, 2.3), GO)
L.hop((1.1, yf - 0.03, zb + 0.9), (1.5, 0.07, 1.3), KINH)
L.hop((1.1, yf - 0.05, zb + 0.82), (1.7, 0.1, 0.08), VIEN)
L.hop((1.1, yf - 0.05, zb + 2.2), (1.7, 0.1, 0.08), VIEN)
# Cua so hong (hai ben, moi tang hai o) - mat nha giap duong hem.
for x, xoay in ((-R / 2 - 0.02, 0), (R / 2 + 0.02, 0)):
    for y in (-1.5, 2.5):
        L.hop((x, y, 1.4), (0.06, 1.1, 1.2), KINH)
        L.hop((x, y, zb + 0.9), (0.06, 1.1, 1.2), KINH)
# Tuong chan mai + mai ton doc ve sau.
zt = zb + T2
L.hop((0, yf + 0.1, zt), (R, 0.2, 0.7), VIEN)
m = [Vector((-R / 2 - 0.2, yf + 0.2, zt + 0.6)), Vector((R / 2 + 0.2, yf + 0.2, zt + 0.6)), Vector((R / 2 + 0.2, S_ / 2 + 0.35, zt + 0.05)), Vector((-R / 2 - 0.2, S_ / 2 + 0.35, zt + 0.05))]
L.mat(m, TON)
L.mat(list(reversed(m)), mau('#5a2a22'))
# Be nuoc inox nam ngang tren gia sat.
for dx in (-0.45, 0.45):
    for dy in (-0.3, 0.3):
        L.hop((1.2 + dx, 2.0 + dy, zt + 0.2), (0.05, 0.05, 1.0), SAT)
L.tru((0.55, 2.0, zt + 1.55), (1.85, 2.0, zt + 1.55), 0.42, 0.42, INOX, canh=8, nap=True)
L.mat([Vector((0.55, 2.0, zt + 1.55)) + Vector((0, __import__('math').cos(i * 0.7854) * 0.42, __import__('math').sin(i * 0.7854) * 0.42)) for i in range(8)][::-1], INOX)
# Bien hieu de TRONG (khong chu - chu la du lieu that cua ho kinh doanh).
L.hop((0, y0 - 0.05, 3.42), (R - 0.4, 0.06, 0.5), mau('#c94f3a'))

ob = L.thanh_doi_tuong('nha-pho', hai_mat=False)
ts = tham_so()
xuat(os.path.join(ts[0], 'nha-pho.glb'), [ob])
if len(ts) > 1:
    anh_xem(ts[1], (0, 0, 4), 19, cao=0.3, goc=0.65)
