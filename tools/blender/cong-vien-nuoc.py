"""
CONG VIEN NUOC THANH LONG (CT2m, 23/11/2026) - dung theo hai video tham khao, so do o `docs/tham-khao/CONG_VIEN_NUOC.md`.
Muoi mo hinh, moi mo hinh MOT tep .glb, ten bat dau bang `cvn-` (cung tien to voi thao tac bo cuc cua CT2a):

  cvn-thap-truot    thap thep 18 m: 4 cot + giang cheo, ba san nghi, cau thang gap khuc, mai non DO vien VANG tren dinh.
                    Mot luoi `chinh`; moc `san` (san xuat phat, cao `CAO_SAN`), `dinh` (dinh mai).
  cvn-mang-xoan     ong truot KIN xoan 1,75 vong (bk 5,5 m) tu `CAO_SAN` xuong be don. Hai luoi SON TRANG `son-a` / `son-b`
                    (bang mau xen ke - tro choi nhan hai mau tung mang: ngoc/vang, lam/cam, do/kem) + `khac` (gia do thep).
                    Moc `vao` / `ra` (tam mieng ong).
  cvn-mang-thang    mang HO bon lan (phao doi) rong 1,5 m / lan, dai 26 m, co bung vong; mep da nhan tao o cua ra.
                    Mot luoi `chinh` (mau co dinh theo video: vang, cam, do, lam) + moc `vao` / `ra`.
  cvn-mang-roi      mang HO doc (duong roi tu do) tu 14 m xuong be, rong 1,1 m. Luoi `son` TRANG + `khac`; moc `vao` / `ra`.
  cvn-nui-da        nui da nhan tao 36 x 16 x 16 m xep lop, hai cua hang toi, go cay. Mot luoi `chinh`;
                    moc `dinh-thac` (mep nuoc do - CT2b gan thac) va `chan-thac` (mat nuoc be hung).
  cvn-nha-choi      cum nha choi thuy cung: khung thep lam, san 3,2 / 5,0 m, panel nhieu mau, hai mang nho, thung do nuoc.
                    Mot luoi `chinh`; moc `thung` (truc thung do), `ra-trai` / `ra-phai` (cua hai mang).
  cvn-tuong-cot-da  mot DOAN tuong bao 8 m bang cot da bazan cao 2,8-4,2 m. Luoi `chinh`; moc `noi` (dau +X de noi doan ke).
  cvn-du            du che nang (cot + tan tam giac). cvn-ghe ghe tam nam. cvn-phao phao boi (luoi `son` TRANG de nhan mau).

Quy uoc chung (`chung.py`): met, goc toa do o CHAN mo hinh, mat truoc huong -Y cua Blender (= +Z cua glTF). Ten luoi / ten moc
la HOP DONG voi phase CT2b - doi ten thi doi ca ben do.
Chay: blender -b --python tools/blender/cong-vien-nuoc.py -- <thu muc xuat> [thu muc anh xem thu]
"""
import math
import os
import random
import sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from mathutils import Vector
from chung import Luoi, anh_xem, mau, tham_so, xuat

ts = tham_so()
TRANG = (1.0, 1.0, 1.0, 1.0)
THEP = mau('#9aa0a6')
THEP_TOI = mau('#5f666c')
THEP_LAM = mau('#2f6fb5')
BE_TONG = mau('#b9b5ab')
VANG = mau('#f2c94c')
CAM = mau('#ef7f1a')
DO = mau('#d8342c')
KEM = mau('#f3ead3')
NGOC = mau('#1fb7c4')
LAM = mau('#1f4aa8')
LA = mau('#4caf50')
TOI = mau('#2b2f33')
DA_HONG = mau('#a79088')
DA_XAM = mau('#8d8a85')
DA_TOI = mau('#4d4a47')
KHE_DA = mau('#6b635c')
DA_SANG = mau('#c2b6a6')
BAZAN = mau('#9b968d')
BAZAN_TOI = mau('#7a756c')
GO = mau('#8d6e4f')
NHUA_TRANG = mau('#eceae4')

# Cao do xuat phat cua thap truot - CT2b dat mang theo chinh so nay (moc `san` cua thap = moc `vao` cua mang xoan).
CAO_SAN = 16.2
CAO_THAP = 18.6     # dinh mai non
BK_XOAN = 5.5       # ban kinh duong xoan cua ong truot
CAO_BE = 0.9        # mat nuoc be don `be-don-truot` (bo cuc CT2a)
# HOP DONG MOC (CT2b dat mo hinh theo day): `vao` / `ra` cua moi mang = LONG MANG (cho nguoi truot cham), KHONG phai tim ong.
#   vao cua cvn-mang-xoan  = san xuat phat cua thap (moc `san`)        | vao cua cvn-mang-roi = san giua thap (moc `san-giua`)
#   ra cua CA BA mang      = `CAO_BE + LE_NUOC` (ngay tren mat nuoc)   | vao cua cvn-mang-thang = san rieng cua chinh no
LE_NUOC = 0.05
CAO_SAN_THAP = CAO_SAN + 0.14       # mat tren san xuat phat (tam san day 0,14 m)
CAO_SAN_GIUA = 12.3 + 0.12          # mat tren san nghi giua thap
DAI_TUONG = 8.0     # chieu dai mot doan tuong cot da


# ------------------------------------------------------------------ dung hinh chung
def khung(huong):
    """Hai truc vuong goc voi `huong` (u nam ngang, v huong len) de dung vong mat cat."""
    u = huong.cross(Vector((0, 0, 1)))
    u = u.normalized() if u.length > 1e-5 else Vector((1.0, 0.0, 0.0))
    return u, u.cross(huong).normalized()


def ong(L, duong, bk, mau_doan, canh=8):
    """Ong KIN quet doc `duong` (danh sach Vector). `mau_doan(i)` cho mau tung doan - doi mau tung doan = bang xen ke."""
    vongs = []
    for i, p in enumerate(duong):
        h = (duong[min(len(duong) - 1, i + 1)] - duong[max(0, i - 1)]).normalized()
        u, v = khung(h)
        vongs.append([p + (u * math.cos(2 * math.pi * k / canh) + v * math.sin(2 * math.pi * k / canh)) * bk for k in range(canh)])
    for i in range(len(vongs) - 1):
        a, b, c = vongs[i], vongs[i + 1], mau_doan(i)
        for k in range(canh):
            j = (k + 1) % canh
            L.mat([a[k], a[j], b[j], b[k]], c)
    return vongs[0], vongs[-1]


def mang_ho(L, duong, bk, mau_doan, canh=5, vanh=0.16):
    """Mang HO (nua ong duoi + hai vanh mep dung) quet doc `duong` - long mang nhin tu tren xuong."""
    vongs = []
    for i, p in enumerate(duong):
        h = (duong[min(len(duong) - 1, i + 1)] - duong[max(0, i - 1)]).normalized()
        u, v = khung(h)
        cung = [p + (u * math.cos(math.pi + math.pi * k / canh) + v * math.sin(math.pi + math.pi * k / canh)) * bk for k in range(canh + 1)]
        vongs.append([cung[0] + v * vanh] + cung + [cung[-1] + v * vanh])
    for i in range(len(vongs) - 1):
        a, b, c = vongs[i], vongs[i + 1], mau_doan(i)
        for k in range(len(a) - 1):
            L.mat([a[k], a[k + 1], b[k + 1], b[k]], c)
    return vongs[0], vongs[-1]


def xoan(z0, z1, bk, vong, n, goc0=0.0, tam=(0.0, 0.0)):
    """Duong xoan oc di xuong: `vong` vong tron, `n` doan."""
    ra = []
    for i in range(n + 1):
        t = i / n
        g = goc0 + t * vong * 2 * math.pi
        ra.append(Vector((tam[0] + math.cos(g) * bk, tam[1] + math.sin(g) * bk, z0 + (z1 - z0) * t)))
    return ra


def cung_doc(p0, p1, bung, n):
    """Duong cong tu `p0` den `p1` co BUNG vong xuong (mang truot: doc o dau, thoai o cuoi)."""
    p0, p1 = Vector(p0), Vector(p1)
    ra = []
    for i in range(n + 1):
        t = i / n
        p = p0 + (p1 - p0) * t
        p.z -= bung * math.sin(math.pi * t) * (1 - t)
        ra.append(p)
    return ra


def gia_do(L, duong, buoc=4, bk=0.11):
    """Cot thep do mang xuong dat (lay thua cac diem tren duong)."""
    for i in range(buoc, len(duong) - 1, buoc):
        p = duong[i]
        if p.z > 1.2:
            L.tru((p.x, p.y, 0.0), (p.x, p.y, p.z - 0.3), bk, bk, THEP, canh=6)


def xong(ten, cac, moc, hai_mat=(), lam_mem=(), xem=None):
    """Bien cac (ten luoi -> Luoi) thanh doi tuong + moc rong, xuat <ten>.glb, ket xuat anh xem thu."""
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    # Luoi / vat lieu MO COI con sot lam mo hinh sau bi doi ten thanh `chinh.001` (ten luoi la HOP DONG) - phai xoa ca hai.
    for me in list(bpy.data.meshes):
        bpy.data.meshes.remove(me)
    for vl in list(bpy.data.materials):
        bpy.data.materials.remove(vl)
    ds = [L.thanh_doi_tuong(ten_luoi, hai_mat=ten_luoi in hai_mat) for ten_luoi, L in cac.items()]
    for o in ds:
        if o.name in lam_mem:
            bpy.context.view_layer.objects.active = o
            o.select_set(True)
            try:
                bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
            except Exception as e:  # Blender cu khong co toan tu nay: giu mat phang
                print('KHONG LAM MEM DUOC', e)
            o.select_set(False)
    tg = sum(len(o.data.polygons) for o in ds if o.type == 'MESH')
    for ten_moc, vi_tri in moc.items():
        e = bpy.data.objects.new(ten_moc, None)
        e.location = vi_tri
        bpy.context.scene.collection.objects.link(e)
        ds.append(e)
    print(f'CONG VIEN NUOC {ten}: {tg} tam giac')
    xuat(os.path.join(ts[0], ten + '.glb'), ds)
    if len(ts) > 1 and xem:
        anh_xem(os.path.join(ts[1], ten + '.png'), xem[0], xem[1], cao=xem[2], goc=xem[3], co=(900, 760))
    return tg


# ------------------------------------------------------------------ THAP TRUOT
def thap_truot():
    """Thap thep bon cot cao `CAO_SAN`, ba san nghi, thang gap khuc, mai non do vien vang (dung nhu video)."""
    L = Luoi()
    a = 2.45                                             # nua canh khung cot
    cot = [(a, a), (-a, a), (a, -a), (-a, -a)]
    for x, y in cot:
        L.hop((x, y, -0.25), (0.90, 0.90, 0.55), BE_TONG)    # mong
        L.tru((x, y, 0.30), (x, y, CAO_SAN), 0.16, 0.13, THEP, canh=6)
    muc = [4.2, 8.4, 12.3, CAO_SAN]
    for z in muc:                                        # vanh dai ngang bon mat
        for (x0, y0), (x1, y1) in ((cot[0], cot[1]), (cot[2], cot[3]), (cot[0], cot[2]), (cot[1], cot[3])):
            L.tru((x0, y0, z), (x1, y1, z), 0.075, 0.075, THEP_TOI, canh=4)
    for i in range(len(muc) - 1):                        # giang cheo chu X tren hai mat ben
        z0, z1 = muc[i], muc[i + 1]
        for (x0, y0), (x1, y1) in ((cot[0], cot[2]), (cot[1], cot[3])):
            L.tru((x0, y0, z0), (x1, y1, z1), 0.055, 0.055, THEP_TOI, canh=4)
            L.tru((x0, y0, z1), (x1, y1, z0), 0.055, 0.055, THEP_TOI, canh=4)
    for z in (8.4, 12.3):                                # san nghi giua chung
        L.hop((0, 0, z), (2 * a + 0.3, 2 * a + 0.3, 0.12), THEP_TOI)
    L.hop((0, 0, CAO_SAN), (2 * a + 0.9, 2 * a + 0.9, 0.14), THEP)   # san xuat phat
    for ben in (1, -1):                                  # lan can san xuat phat: cot dung + hai tay vin (de HO nhu that)
        L.hop((ben * (a + 0.40), 0, CAO_SAN + 1.09), (0.06, 2 * a + 0.9, 0.08), THEP_TOI)
        L.hop((0, ben * (a + 0.40), CAO_SAN + 1.09), (2 * a + 0.9, 0.06, 0.08), THEP_TOI)
        L.hop((ben * (a + 0.40), 0, CAO_SAN + 0.62), (0.05, 2 * a + 0.9, 0.06), THEP_TOI)
        L.hop((0, ben * (a + 0.40), CAO_SAN + 0.62), (2 * a + 0.9, 0.05, 0.06), THEP_TOI)
        for k in range(5):
            t = (k / 4 - 0.5) * (2 * a + 0.8)
            L.tru((ben * (a + 0.40), t, CAO_SAN + 0.14), (ben * (a + 0.40), t, CAO_SAN + 1.17), 0.045, 0.045, THEP_TOI, canh=4)
            L.tru((t, ben * (a + 0.40), CAO_SAN + 0.14), (t, ben * (a + 0.40), CAO_SAN + 1.17), 0.045, 0.045, THEP_TOI, canh=4)
    # Thang gap khuc: bon ve, moi ve mot doan doc + chieu nghi.
    z = 0.0
    for ve in range(4):
        z1 = muc[ve]
        ben = 1 if ve % 2 == 0 else -1
        p0 = Vector((ben * (a + 1.25), -a, z))
        p1 = Vector((ben * (a + 1.25), a, z1))
        L.dai([p0, p1], 1.05, THEP_TOI)
        for k in range(7):                               # bac thang
            t = (k + 0.5) / 7
            p = p0 + (p1 - p0) * t
            L.hop((p.x, p.y, p.z), (1.05, 0.26, 0.04), THEP)
        for t in (0.0, 0.5, 1.0):                        # tay vin
            p = p0 + (p1 - p0) * t
            L.tru((p.x + ben * 0.52, p.y, p.z), (p.x + ben * 0.52, p.y, p.z + 1.0), 0.045, 0.045, THEP_TOI, canh=4)
        L.dai([p1, p1 + Vector((0, 0.9, 0))], 1.05, THEP)
        z = z1
    # Mai non: khung bon cot + tan do bon mai, vien vang.
    z_mai = CAO_SAN + 1.25
    for x, y in ((1.9, 1.9), (-1.9, 1.9), (1.9, -1.9), (-1.9, -1.9)):
        L.tru((x, y, CAO_SAN + 0.14), (x, y, z_mai), 0.075, 0.075, THEP, canh=4)
    dinh = Vector((0, 0, CAO_THAP))
    mep = [Vector((3.6, 3.6, z_mai)), Vector((-3.6, 3.6, z_mai)), Vector((-3.6, -3.6, z_mai)), Vector((3.6, -3.6, z_mai))]
    for k in range(4):
        L.mat([mep[k], mep[(k + 1) % 4], dinh], DO)
        L.mat([mep[(k + 1) % 4], mep[k], mep[k] + Vector((0, 0, -0.22)), mep[(k + 1) % 4] + Vector((0, 0, -0.22))], VANG)
    return xong('cvn-thap-truot', {'chinh': L},
                {'san': (0, 0, CAO_SAN_THAP), 'san-giua': (0, 0, CAO_SAN_GIUA), 'dinh': (0, 0, CAO_THAP)},
                xem=((0, 0, 9.0), 42.0, 0.30, -0.7))


# ------------------------------------------------------------------ MANG XOAN (ong kin)
def mang_xoan():
    """Ong truot KIN xoan 1,75 vong. Vo chia hai luoi SON TRANG xen ke theo doan - tro choi nhan hai mau tung mang."""
    A, B, K = Luoi(), Luoi(), Luoi()
    n = 48
    bk_ong = 0.62
    duong = xoan(CAO_SAN_THAP + bk_ong, CAO_BE + LE_NUOC + bk_ong, BK_XOAN, 1.75, n, goc0=math.pi)
    # Bang mau xen ke moi 4 doan: doan chan -> luoi `son-a`, doan le -> `son-b` (ca hai TRANG).
    for i in range(n):
        L = A if (i // 4) % 2 == 0 else B
        ong(L, duong[i:i + 2], bk_ong, lambda _: TRANG)
    gia_do(K, duong, buoc=6, bk=0.12)
    for p, q in ((duong[0], duong[1]), (duong[-1], duong[-2])):   # vanh mieng ong - DOC theo truc ong
        h = (p - q).normalized() * 0.30
        K.tru(p - h * 0.4, p + h, 0.70, 0.68, THEP_TOI, canh=8)
    return xong('cvn-mang-xoan', {'son-a': A, 'son-b': B, 'khac': K},
                {'vao': duong[0] - Vector((0, 0, bk_ong)), 'ra': duong[-1] - Vector((0, 0, bk_ong))}, lam_mem=('son-a', 'son-b'),
                xem=((0, 0, 8.0), 34.0, 0.30, -0.7))


# ------------------------------------------------------------------ MANG THANG (bon lan)
def mang_thang():
    """Bon lan mang HO cho phao doi, mau co dinh theo video; cua ra co mep da nhan tao nhu ngoai thuc dia."""
    L = Luoi()
    mau_lan = (VANG, CAM, DO, LAM)
    bk_mang = 0.74
    for k, c in enumerate(mau_lan):
        x = (k - 1.5) * 1.78
        duong = cung_doc((x, -13.0, 8.54 + bk_mang), (x, 13.0, CAO_BE + LE_NUOC + bk_mang), 2.6, 20)
        mang_ho(L, duong, bk_mang, lambda _, c=c: c)
        gia_do(L, duong, buoc=4)
        L.tru((x, -13.2, 8.4), (x, -13.2, 0.0), 0.13, 0.13, THEP, canh=6)
    for k in range(7):                                   # mep da nhan tao o cua ra (nhu be hung ngoai thuc dia)
        x = (k - 3) * 1.45
        L.hop((x, 12.7, 0.0), (1.35, 1.7, 1.55), DA_SANG, xoay_z=0.18 * (k - 3))
        L.hop((x, 13.8, 0.0), (1.15, 1.3, 1.15), DA_XAM, xoay_z=-0.22 * (k - 3))
    L.hop((0, -14.2, 8.4), (8.4, 2.2, 0.14), THEP)       # san xuat phat
    for k in range(6):                                   # lan can san xuat phat (cot + tay vin)
        t = (k / 5 - 0.5) * 8.0
        L.tru((t, -15.1, 8.54), (t, -15.1, 9.6), 0.045, 0.045, THEP_TOI, canh=4)
    L.hop((0, -15.1, 9.52), (8.4, 0.06, 0.08), THEP_TOI)
    return xong('cvn-mang-thang', {'chinh': L}, {'vao': (0, -13.0, 8.54), 'ra': (0, 13.0, CAO_BE + LE_NUOC)},
                hai_mat=('chinh',), xem=((0, 0, 3.6), 44.0, 0.28, 0.5))


# ------------------------------------------------------------------ MANG ROI (duong doc)
def mang_roi():
    """Mang HO doc tu san giua thap xuong be - vo SON TRANG de tro choi nhan mau (vang / ngoc / cam nhu video)."""
    S, K = Luoi(), Luoi()
    bk_roi = 0.58
    duong = cung_doc((0, -7.5, CAO_SAN_GIUA + bk_roi), (0, 7.5, CAO_BE + LE_NUOC + bk_roi), 3.4, 16)
    mang_ho(S, duong, bk_roi, lambda _: TRANG)
    gia_do(K, duong, buoc=3)
    K.tru((0, -7.7, CAO_SAN_GIUA), (0, -7.7, 0.0), 0.12, 0.12, THEP, canh=6)
    return xong('cvn-mang-roi', {'son': S, 'khac': K},
                {'vao': duong[0] - Vector((0, 0, bk_roi)), 'ra': duong[-1] - Vector((0, 0, bk_roi))},
                hai_mat=('son',), xem=((0, 0, 6.0), 32.0, 0.30, 0.4))


# ------------------------------------------------------------------ NUI DA + THAC
def nui_da():
    """Nui da nhan tao: KHOI LON xep lop giat cap (khong phai cot roi), khe da toi, hai cua hang am, khe thac rang cua o dinh."""
    L = Luoi()
    r = random.Random(23)
    rong, sau, cao = 36.0, 12.0, 16.0        # VUA o chua san `nui-da` cua bo cuc CT2a: chuNhat(-18, 68, 18, 80)

    def ho_so(x):
        """Cao do nui theo vi tri ngang: cao o giua, thoai dan ra hai ben (co bam them nhieu nho)."""
        t = min(1.0, abs(x) / (rong / 2))
        return cao * (0.30 + 0.70 * math.cos(t * math.pi / 2) ** 1.4)

    cua = (-9.4, 9.4)                                    # hai cua hang o chan nui, lop ngoai chua cho
    for hang in range(4):                                # bon lop giat cap lui dan ve sau, moi lop cao them
        y = -sau / 2 + 0.9 + hang * (sau - 2.4) / 4
        rong_h = rong - hang * 5.0
        n = max(3, int(rong_h / 3.4))
        for k in range(n):
            x = (k - (n - 1) / 2) * (rong_h - 5.0) / max(1, n - 1)   # tru be rong khoi de MEP NGOAI vua `rong`
            if hang == 0 and any(abs(x - cx) < 2.6 for cx in cua):
                continue
            h = ho_so(x) * (0.42 + 0.20 * hang) * (0.9 + r.random() * 0.22)
            w = rong_h / n * (0.95 + r.random() * 0.25)
            d = 2.4 + r.random() * 1.1
            c = (DA_HONG, DA_XAM, mau('#9d8880'), mau('#b0a396'))[(hang + k) % 4]
            L.hop((x, y + (r.random() - 0.5) * 0.8, 0.0), (w, d, h), c, xoay_z=(r.random() - 0.5) * 0.18)
            L.hop((x, y - 0.25, h - 0.35), (w * 1.08, d * 1.05, 0.62), DA_SANG, xoay_z=(r.random() - 0.5) * 0.14)   # go da nhat (vet phan lop)
            if k and r.random() > 0.45:                  # khe da toi giua hai khoi - LUI vao trong, THAP hon khoi ke
                L.hop((x - w / 2, y + 0.35, 0.0), (0.34, d * 0.55, h * 0.72), KHE_DA)
    for cx in cua:                                       # hai cua hang: hoc toi + ma da hai ben + dam da tren cua
        L.hop((cx, -sau / 2 + 1.5, 0.0), (4.2, 2.8, 3.8), DA_TOI)
        for ben in (1, -1):
            L.hop((cx + ben * 2.9, -sau / 2 + 0.9, 0.0), (1.6, 2.6, 5.2), DA_XAM, xoay_z=ben * 0.12)
        L.hop((cx, -sau / 2 + 0.9, 3.8), (6.4, 2.6, 1.3), DA_HONG)
    L.hop((0, 0.9, cao * 0.66), (8.0, 4.2, 1.2), DA_TOI)          # long mang nuoc tren dinh
    for k in range(7):                                            # mep nuoc do rang cua (thac nhieu dong nhu video)
        L.hop((-3.0 + k * 1.0, -2.0, cao * 0.66 + 1.0), (0.84, 0.7, 0.30 + (k % 3) * 0.14), DA_SANG)
    for x, y, h in ((-14.0, -3.8, 1.5), (13.4, -3.2, 1.7), (5.0, -4.6, 1.2), (-5.6, -4.8, 1.3)):
        L.tru((x, y, 0.0), (x, y, h), 0.22, 0.17, GO, canh=5)     # go cay duoi chan nui
        L.khoi_la((x, y, h + 1.0), 1.5, mau('#2e5c2a'), mau('#6aa84f'), hat=int(abs(x) * 7))
    return xong('cvn-nui-da', {'chinh': L}, {'dinh-thac': (0, -2.0, cao * 0.66 + 1.3), 'chan-thac': (0, -sau / 2 - 1.0, CAO_BE)},
                xem=((0, 0, 7.0), 56.0, 0.28, 0.0))


# ------------------------------------------------------------------ CUM NHA CHOI TRE EM
def nha_choi():
    """Cum nha choi thuy cung: khung lam, hai san, panel nhieu mau, thung do nuoc tren dinh, hai mang nho hai ben."""
    L = Luoi()
    a = 3.0
    for x, y in ((a, a), (-a, a), (a, -a), (-a, -a)):
        L.tru((x, y, 0.0), (x, y, 7.4), 0.14, 0.14, THEP_LAM, canh=6)
    for z in (3.2, 5.0):
        L.hop((0, 0, z), (2 * a + 0.5, 2 * a + 0.5, 0.12), THEP_LAM)
        for ben in (1, -1):                              # lan can mau
            L.hop((ben * (a + 0.2), 0, z + 0.12), (0.08, 2 * a + 0.5, 0.95), VANG if z < 4 else LA)
            L.hop((0, ben * (a + 0.2), z + 0.12), (2 * a + 0.5, 0.08, 0.95), DO if z < 4 else NGOC)
    for k, c in enumerate((DO, VANG, LA, NGOC, CAM)):    # panel trang tri mat truoc
        L.hop((-2.4 + k * 1.2, -a - 0.26, 1.1), (1.0, 0.08, 1.8), c)
    L.hop((0, 0, 7.4), (2 * a + 1.2, 2 * a + 1.2, 0.14), THEP_LAM)    # san mai
    L.tru((0, 0, 7.54), (0, 0, 9.2), 0.16, 0.16, THEP, canh=6)        # cot treo thung
    L.tru((0, 0, 8.5), (0, 0, 10.3), 1.45, 1.55, LAM, canh=10)        # thung do nuoc
    L.tru((0, 0, 10.3), (0, 0, 10.42), 1.55, 1.55, NGOC, canh=10)     # vanh mieng thung
    for ben in (1, -1):                                  # hai mang nho tu san 3,2 m
        duong = cung_doc((ben * (a + 0.9), -1.0, 3.2), (ben * (a + 3.6), 3.4, 0.5), 0.9, 8)
        mang_ho(L, duong, 0.52, lambda _, c=(LA if ben > 0 else DO): c)
        L.hop((ben * (a + 3.6), 3.9, 0.0), (1.4, 1.0, 0.55), DA_SANG)
    for k in range(4):                                   # voi phun / co nho tren mai
        g = k * math.pi / 2 + 0.4
        L.tru((math.cos(g) * 2.6, math.sin(g) * 2.6, 7.54), (math.cos(g) * 2.6, math.sin(g) * 2.6, 9.0), 0.06, 0.05, THEP, canh=4)
        L.hop((math.cos(g) * 2.6, math.sin(g) * 2.6, 8.55), (0.7, 0.05, 0.45), (DO, VANG, NGOC, LA)[k])
    return xong('cvn-nha-choi', {'chinh': L},
                {'thung': (0, 0, 9.4), 'ra-trai': (-(a + 3.6), 3.4, 0.5), 'ra-phai': (a + 3.6, 3.4, 0.5)},
                hai_mat=('chinh',), xem=((0, 0, 4.6), 30.0, 0.30, -0.6))


# ------------------------------------------------------------------ TUONG COT DA BAZAN
def tuong_cot_da():
    """Mot doan tuong bao 8 m: loi tuong KIN op cot da bazan cao 2,8-4,2 m xep sat nhau (nhin khong xuyen qua)."""
    L = Luoi()
    r = random.Random(5)
    L.hop((DAI_TUONG / 2, 0, -0.25), (DAI_TUONG, 1.15, 0.45), BE_TONG)       # be mong
    L.hop((DAI_TUONG / 2, 0, 0.14), (DAI_TUONG, 0.42, 2.70), BAZAN_TOI)      # loi tuong kin phia trong
    dai_cot = (BAZAN, BAZAN_TOI, DA_XAM, mau('#8a7f70'), mau('#b2a89a'), mau('#6f6a62'))
    x, i = 0.22, 0
    while x < DAI_TUONG - 0.05:
        w = 0.46 + r.random() * 0.26
        h = 2.8 + r.random() * 1.4
        for ben in (1, -1):                              # op CA HAI mat tuong
            y = ben * (0.21 + w / 4)
            lech = (r.random() - 0.5) * 0.18
            L.tru((x, y, 0.14), (x + lech, y * 0.92, h), w / 2, w / 2 * 0.88, dai_cot[(i + (0 if ben > 0 else 3)) % len(dai_cot)], canh=5, nap=True)
            L.tru((x + lech, y * 0.92, h), (x + lech, y * 0.92, h + 0.09), w / 2 * 0.88, w / 2 * 0.74, DA_SANG, canh=5, nap=True)
        x += w * 0.68                                    # chong lan nhieu - tuong bao phai kin
        i += 1
    return xong('cvn-tuong-cot-da', {'chinh': L}, {'noi': (DAI_TUONG, 0, 0)},
                xem=((DAI_TUONG / 2, 0, 1.8), 16.0, 0.26, -0.5))


# ------------------------------------------------------------------ DU / GHE / PHAO
def du():
    """Du che nang: cot inox + tan bat tam giac tam canh."""
    L = Luoi()
    L.hop((0, 0, 0.0), (0.46, 0.46, 0.08), BE_TONG)
    L.tru((0, 0, 0.08), (0, 0, 2.35), 0.045, 0.045, NHUA_TRANG, canh=6)
    dinh = Vector((0, 0, 2.60))
    mep = [Vector((math.cos(k * math.pi / 4) * 1.55, math.sin(k * math.pi / 4) * 1.55, 2.05)) for k in range(8)]
    for k in range(8):
        L.mat([mep[k], mep[(k + 1) % 8], dinh], KEM if k % 2 else NHUA_TRANG)
    return xong('cvn-du', {'chinh': L}, {'tan': (0, 0, 2.05)}, hai_mat=('chinh',), xem=((0, 0, 1.3), 7.0, 0.30, -0.5))


def ghe():
    """Ghe tam nam nhua trang: mat nam nghieng nhe, tua lung doc, bon chan."""
    L = Luoi()
    for x in (-0.28, 0.28):
        for y in (-0.78, 0.74):
            L.tru((x, y, 0.0), (x, y, 0.34), 0.035, 0.035, NHUA_TRANG, canh=4)
    L.hop((0, -0.05, 0.34), (0.72, 1.70, 0.06), NHUA_TRANG)
    L.mat([Vector((-0.36, -0.90, 0.40)), Vector((0.36, -0.90, 0.40)), Vector((0.36, -0.55, 0.92)), Vector((-0.36, -0.55, 0.92))], NHUA_TRANG)
    L.hop((0, 0.74, 0.34), (0.72, 0.06, 0.22), NHUA_TRANG)
    return xong('cvn-ghe', {'chinh': L}, {}, hai_mat=('chinh',), xem=((0, 0, 0.4), 4.2, 0.35, -0.6))


def phao():
    """Phao boi: vanh tron (hinh xuyen) - luoi SON TRANG de tro choi nhan mau tung chiec."""
    S = Luoi()
    R, r_, nu, nv = 0.52, 0.20, 12, 6
    def diem(i, k):
        a, b = 2 * math.pi * i / nu, 2 * math.pi * k / nv
        return Vector(((R + r_ * math.cos(b)) * math.cos(a), (R + r_ * math.cos(b)) * math.sin(a), r_ + r_ * math.sin(b)))
    for i in range(nu):
        for k in range(nv):
            S.mat([diem(i, k), diem(i + 1, k), diem(i + 1, k + 1), diem(i, k + 1)], TRANG)
    return xong('cvn-phao', {'son': S}, {}, lam_mem=('son',), xem=((0, 0, 0.2), 3.0, 0.45, -0.4))


CAC = {'thap-truot': thap_truot, 'mang-xoan': mang_xoan, 'mang-thang': mang_thang, 'mang-roi': mang_roi, 'nui-da': nui_da,
       'nha-choi': nha_choi, 'tuong-cot-da': tuong_cot_da, 'du': du, 'ghe': ghe, 'phao': phao}
# CHI_CVN=nui-da,thap-truot: chi dung may mo hinh dang sua (do lai nhanh); bo trong thi dung CA MUOI.
chi = [t for t in os.environ.get('CHI_CVN', '').split(',') if t]
lam = {k: v for k, v in CAC.items() if not chi or k in chi}
for k in chi:
    if k not in CAC:
        raise SystemExit(f'CHI_CVN: khong co mo hinh {k} (co: {", ".join(CAC)})')
tong = sum(f() for f in lam.values())
print(f'CONG VIEN NUOC: TONG {tong} tam giac / {len(lam)} mo hinh')
