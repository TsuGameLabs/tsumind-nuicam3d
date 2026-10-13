"""
NHAN VAT co khung xuong tu MPFB2 (MakeHuman trong Blender). Moi gioi tinh MOT tep .glb chua san MOI lua chon cua man tao nhan vat;
ban do chi bat / tat va to mau luoi (khong tai them tep khi doi trang phuc):
  than, mat, giay                       luon hien (than mang anh da; mau da doi bang cach nhan mau)
  toc-ngan | toc-dai | toc-bui | toc-duoi-ngua    hien dung mot
  ao-ngan-tay   ao thun (du khach)       ao-dai-tay   ao dai tay (trekking, ao ba ba, than ao dai)
  ta-ao-dai     hai ta truoc / sau cua ao dai       quan   quan dai (mau doi theo trang phuc)
  xa-rong       vay quan (sampot) tu eo toi giua bap chan - trang phuc Khmer GIAN LUOC, tat `quan` khi mac
  khan-krama    khan ran quang co, hai dau tha truoc nguc (anh ca-ro nho nhung trong tep)
QUAN AO DUNG TU CHINH THAN NGUOI: chep cac mat cua than thuoc vung ao / quan, day phong ra theo phap tuyen roi lam min. Vi mang
dung trong so xuong cua than nen KHONG BAO GIO lot da qua vai khi cu dong (quan ao co san cua MakeHuman bi lot o co chan), va
khong co logo cua ai tren ao. Vat lieu trang tron - ban do nhan mau nguoi choi chon.
Hoat anh dung bang ma: dung, di, chay, boi, ngoi (ngoi xe) + cu chi: gai-dau, giat-minh, vay-tay, nhin-quanh, voi (buoc voi),
noi-chuyen. TAY: tu the nghi cua khung xuong la tay dang cheo (chu A) - moi hoat anh tinh tay tu tu the XUOI SAT THAN (`xoay_tay`),
khong con cong mot goc doan chung.
Can: MPFB2 + goi makehuman_system_assets_cc0 (tools/blender/README.md).
Chay: blender -b --python tools/blender/nhan-vat.py -- <thu muc xuat> <nu|nam> [anh xem thu.png]
"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
import bmesh
import bpy
from mathutils import Matrix, Vector
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.locationservice import LocationService
from chung import anh_xem, don_canh, tham_so, xuat

ts = tham_so()
NU = ts[1] == 'nu'
don_canh()
KHO = LocationService.get_user_data()
tep = lambda *p: os.path.join(KHO, *p)


def chon(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


# Voc dang nguoi Viet (dot 13/10, Phase 3): thap hon mac dinh cua MakeHuman, chan khong dai kieu "ti le ly tuong", vai va co bap vua
# phai. Chieu cao that trong ban do do nguoi choi chon (1,50-1,85 m) - o day chi la TI LE than / chan / dau.
macro = {'gender': 0.0 if NU else 1.0, 'age': 0.5, 'muscle': 0.4 if NU else 0.42, 'weight': 0.36 if NU else 0.43, 'proportions': 0.5, 'height': 0.36 if NU else 0.43,
         'cupsize': 0.25, 'firmness': 0.5, 'race': {'asian': 1.0, 'caucasian': 0.0, 'african': 0.0}}
# ⚠️ `detailed_helpers=True` la BAT BUOC (tim ra 13/10/2026, Phase 3 - goc re that cua "tay cong"): voi False, MPFB bo luon cac nhom
# dinh "joint-*", va `add_builtin_rig` khong con moc nao de dat khop nen dung VI TRI MAC DINH cua mot nguoi 1,67 m. Luoi nguoi Viet
# (thap hon ~12%, chan ngan hon) mac khung xuong do thi khop vai nam ngang tam MAT, khuyu lech 15-20 cm: moi phep xoay tay quay
# quanh sai diem - tay trong nhu gay, ao rach o vai. Hinh tro giup van bi an boi mat na `mask_helpers` nen khong ra tep xuat.
# `feet_on_ground=False`: do 13/10/2026 - bat len (kem bang macro) thi LUOI duoc nang 0,82 m nhung khung xuong dung sau do van nam
# quanh goc toa do -> xuong lech khoi than, moi phep xoay quay quanh sai diem. De ca hai o tam roi tu nang o duoi.
than = HumanService.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=False, scale=0.1, macro_detail_dict=macro)
chon(than)
# Gop khoa hinh macro ngay tu dau: moi buoc sau (khung xuong, toc, giay, quan ao) deu do tren dung hinh cuoi cung.
if than.data.shape_keys:
    bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
ten_da = 'young_asian_female' if NU else 'young_asian_male'
HumanService.set_character_skin(tep('skins', ten_da, ten_da + '.mhmat'), than, skin_type='GAMEENGINE', material_instances=False)
HumanService.add_builtin_rig(than, 'game_engine', import_weights=True)
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
kw = dict(subdiv_levels=0, material_type='GAMEENGINE')
HumanService.add_mhclo_asset(tep('eyes', 'low-poly', 'low-poly.mhclo'), than, asset_type='Eyes', **kw)
HumanService.add_mhclo_asset(tep('clothes', 'shoes02', 'shoes02.mhclo'), than, asset_type='Clothes', **kw)
TOC = {'toc-ngan': 'short04' if NU else 'short02', 'toc-dai': 'long01', 'toc-bui': 'bob01', 'toc-duoi-ngua': 'ponytail01'}
for ten, tai_san in TOC.items():
    truoc = set(bpy.data.objects)
    HumanService.add_mhclo_asset(tep('hair', tai_san, tai_san + '.mhclo'), than, asset_type='Hair', **kw)
    for o in set(bpy.data.objects) - truoc:
        o.name = ten
for o in bpy.data.objects:
    if o.type == 'MESH' and o is not than:
        if 'low-poly' in o.name:
            o.name = 'mat'
        elif 'shoes' in o.name:
            o.name = 'giay'
than.name = 'than'

# ---- Don than: ap moi mat na (hinh tro giup + phan chan bi giay che bien mat). Khoa hinh da gop o tren, truoc khi gan khung xuong.
chon(than)
if than.data.shape_keys:
    bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
for m in [m for m in than.modifiers if m.type == 'MASK']:
    bpy.ops.object.modifier_apply(modifier=m.name)

# ---- Dat chan xuong mat dat (truoc khi dung quan ao va hoat anh: doi vi tri nghi cua xuong).
day = min((o.matrix_world @ v.co).z for o in bpy.data.objects if o.type == 'MESH' for v in o.data.vertices)
rig.location.z -= day
bpy.context.view_layer.update()
for o in [rig] + [o for o in bpy.data.objects if o.type == 'MESH']:
    chon(o)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)

# ---- QUAN AO tu than.
xuong = {b.name: b for b in rig.data.bones}
nhom_ten = {g.index: g.name for g in than.vertex_groups}
Z_HANG = xuong['thigh_l'].head_local.z - 0.075   # day quan / gau ao
Z_CO = xuong['neck_01'].head_local.z + 0.015
Z_MAT_CA = xuong['calf_l'].tail_local.z + 0.03


def xuong_troi(v, dl):
    # CHI xet nhom dinh la XUONG: than con mang cac nhom phu cua MPFB ("body", "helper-..."...) co trong so 1 - khong loc thi
    # nhom phu luon thang va khong mat nao duoc nhan la ao / quan.
    w = {k: x for k, x in v[dl].items() if nhom_ten.get(k) in xuong}
    return nhom_ten[max(w, key=w.get)] if w else ''


def vat_lieu_tron(ten, hai_mat=True):
    vl = bpy.data.materials.new(ten)
    vl.use_nodes = True
    vl.use_backface_culling = not hai_mat
    b = vl.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (1, 1, 1, 1)
    b.inputs['Roughness'].default_value = 0.92
    return vl


def may_do(ten, la_cua, phong, min_=2, ngan_sach=1500):
    """Chep cac mat cua than ma `la_cua(tam mat, xuong troi cua tung dinh)` nhan, day phong `phong` met, lam min, giam luoi."""
    ob = than.copy()
    ob.data = than.data.copy()
    ob.name = ten
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    dl = bm.verts.layers.deform.verify()
    bo = [f for f in bm.faces if not la_cua(f.calc_center_median(), [xuong_troi(v, dl) for v in f.verts])]
    bmesh.ops.delete(bm, geom=bo, context='FACES')
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * phong
    for _ in range(min_):
        bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.materials.clear()
    ob.data.materials.append(vat_lieu_tron(ten))
    chon(ob)
    n = len(ob.data.polygons)
    d = ob.modifiers.new('giam', 'DECIMATE')
    d.ratio = min(1.0, ngan_sach / max(1, n * 2))
    bpy.ops.object.modifier_move_to_index(modifier=d.name, index=0)
    bpy.ops.object.modifier_apply(modifier=d.name)
    return ob


THAN_TREN = ('spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'pelvis')
VAI = {b: xuong['upperarm_' + b].head_local for b in 'lr'}
KHUYU = {b: xuong['upperarm_' + b].tail_local for b in 'lr'}


def vung_ao(tay_dai):
    def f(tam, ds):
        # Gau ao cat NGANG ngay tren hang: lay xuong thap hon thi vung chau giua hai dui keo gau thanh hinh chu V nhu ao lien quan.
        if tam.z > Z_CO or tam.z < Z_HANG + 0.085:
            return False
        if all(x in THAN_TREN for x in ds):
            return True
        for b in 'lr':
            if all(x in ('upperarm_' + b, 'clavicle_' + b, 'spine_03', 'spine_02') or (tay_dai and x == 'lowerarm_' + b) for x in ds):
                if tay_dai:
                    return True
                # Ao ngan tay: chi lay 60% canh tay tren tinh tu vai.
                truc = KHUYU[b] - VAI[b]
                return (tam - VAI[b]).dot(truc) / truc.length_squared < 0.6
        return False
    return f


def vung_quan(tam, ds):
    return Z_MAT_CA < tam.z < Z_HANG + 0.19 and all(x in ('pelvis', 'spine_01', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r') for x in ds)


# Ao PHAI phong hon quan ro ret: hai lop chong nhau o hong, phong ngang nhau thi lam min xong chung dan vao nhau (loang lo).
may_do('quan', vung_quan, 0.014, min_=3)
may_do('ao-ngan-tay', vung_ao(False), 0.034, min_=7)
may_do('ao-dai-tay', vung_ao(True), 0.036, min_=8, ngan_sach=1900)

# Ta ao dai: hai dai vai phang truoc / sau tu eo xuong qua goi, rong ngang hong; hang tren bam xuong chau, cang xuong cang bam dui.
def ta_ao_dai():
    me = bpy.data.meshes.new('ta-ao-dai')
    ob = bpy.data.objects.new('ta-ao-dai', me)
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    z0, z1 = Z_HANG + 0.17, Z_MAT_CA + 0.1
    rong = abs(xuong['thigh_l'].head_local.x) * 2 + 0.05
    hang = []
    for dau, y_eo in ((-1, -0.155), (1, 0.145)):
        for i in range(6):
            t = i / 5
            z = z0 + (z1 - z0) * t
            y = y_eo + dau * 0.035 * t
            hang.append((bm.verts.new((-rong / 2 * (1 - 0.1 * t), y, z)), bm.verts.new((0, y + dau * 0.012, z)), bm.verts.new((rong / 2 * (1 - 0.1 * t), y, z)), t))
    for k in (0, 6):
        for i in range(5):
            a, b = hang[k + i], hang[k + i + 1]
            bm.faces.new((a[0], a[1], b[1], b[0]))
            bm.faces.new((a[1], a[2], b[2], b[1]))
    bm.to_mesh(me)
    bm.free()
    g = {n: ob.vertex_groups.new(name=n) for n in ('pelvis', 'thigh_l', 'thigh_r')}
    for v in me.vertices:
        t = max(0.0, min(1.0, (z0 - v.co.z) / (z0 - z1)))
        dui = min(0.9, t * 1.6)
        g['pelvis'].add([v.index], 1 - dui, 'REPLACE')
        tl = 0.5 + max(-0.5, min(0.5, v.co.x / rong))
        g['thigh_l'].add([v.index], dui * tl, 'REPLACE')
        g['thigh_r'].add([v.index], dui * (1 - tl), 'REPLACE')
    for p_ in me.polygons:
        p_.use_smooth = True
    me.materials.append(vat_lieu_tron('ta-ao-dai'))
    ob.parent = rig
    ob.modifiers.new('xuong', 'ARMATURE').object = rig
    return ob


ta_ao_dai()


# ---- TRANG PHUC KHMER GIAN LUOC (quyet dinh nguoi dung 13/10/2026): xa rong + khan krama ran, KHONG hoa van ton giao. Minh hoa,
# sua khi co nguoi am hieu gop y.
def mat_cat(z, day=0.025):
    """Kich thuoc than quanh do cao z: (nua be ngang, y truoc, y sau) - chi tinh phan THAN + CHAN (bo ban tay buong canh hong)."""
    tay = [g.index for g in than.vertex_groups if g.name.startswith(('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]
    ds = []
    for v in than.data.vertices:
        if abs(v.co.z - z) > day:
            continue
        if sum(g.weight for g in v.groups if g.group in tay) > 0.3:
            continue
        ds.append(v.co)
    if not ds:
        return 0.16, -0.12, 0.12
    return max(abs(c.x) for c in ds), min(c.y for c in ds), max(c.y for c in ds)


def gan_xuong(ob):
    for p_ in ob.data.polygons:
        p_.use_smooth = True
    ob.parent = rig
    ob.modifiers.new('xuong', 'ARMATURE').object = rig


def xa_rong():
    """Vay quan hinh ong tu eo toi giua bap chan: moi hang la mot e-lip om than (do tu chinh than + 3,5 cm), khong bop lai o duoi hong."""
    me = bpy.data.meshes.new('xa-rong')
    ob = bpy.data.objects.new('xa-rong', me)
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    z0, z1 = Z_HANG + 0.2, Z_MAT_CA + 0.13
    z_goi = xuong['calf_l'].head_local.z
    HANG, MUI = 9, 20
    rx_h, yt_h, ys_h = mat_cat(Z_HANG + 0.06)
    vong = []
    for i in range(HANG):
        t = i / (HANG - 1)
        z = z0 + (z1 - z0) * t
        rx, yt, ys = mat_cat(z)
        # Duoi hong vay roi thang (hoi xoe), khong bo theo tung chan.
        rx = max(rx, rx_h * (0.97 + 0.06 * t)) if z < Z_HANG + 0.06 else rx
        yt, ys = (min(yt, yt_h * (0.95 + 0.1 * t)), max(ys, ys_h * (0.95 + 0.1 * t))) if z < Z_HANG + 0.06 else (yt, ys)
        # Le rong dan xuong duoi: dui vung ra truoc khi buoc khong duoc thuc qua vai.
        le = 0.04 + 0.035 * t
        cy, ry = (yt + ys) / 2, (ys - yt) / 2 + le
        rx += le
        vong.append([bm.verts.new((rx * math.sin(2 * math.pi * k / MUI), cy - ry * math.cos(2 * math.pi * k / MUI), z)) for k in range(MUI)])
    for i in range(HANG - 1):
        for k in range(MUI):
            bm.faces.new((vong[i][k], vong[i][(k + 1) % MUI], vong[i + 1][(k + 1) % MUI], vong[i + 1][k]))
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    g = {n: ob.vertex_groups.new(name=n) for n in ('pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r')}
    for v in me.vertices:
        t = max(0.0, min(1.0, (z0 - v.co.z) / (z0 - z1)))
        dui = min(0.95, t * 2.6)
        bap = 0.55 * max(0.0, min(1.0, (z_goi - v.co.z) / max(0.01, z_goi - z1)))
        tl = 0.5 + max(-0.5, min(0.5, v.co.x / (rx_h * 1.6)))
        g['pelvis'].add([v.index], 1 - dui, 'REPLACE')
        for ben, w in (('l', tl), ('r', 1 - tl)):
            g['thigh_' + ben].add([v.index], dui * w * (1 - bap), 'REPLACE')
            g['calf_' + ben].add([v.index], dui * w * bap, 'REPLACE')
    me.materials.append(vat_lieu_tron('xa-rong'))
    gan_xuong(ob)
    return ob


def khan_krama():
    """Khan ran: mot vong quanh co + hai dau tha truoc nguc. Anh ca-ro do / trang 64 diem anh nhung trong tep (khong logo, khong hoa van)."""
    me = bpy.data.meshes.new('khan-krama')
    ob = bpy.data.objects.new('khan-krama', me)
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    zc = xuong['neck_01'].head_local.z + 0.012
    rx, yt, ys = mat_cat(zc + 0.03, 0.02)
    cy, ry = (yt + ys) / 2, (ys - yt) / 2
    MUI = 16
    nhom_dinh = {}

    def dai(a, b, u0, u1):
        f = bm.faces.new((a[0], b[0], b[1], a[1]))
        for lp, (u, v_) in zip(f.loops, ((u0, 0), (u1, 0), (u1, 1), (u0, 1))):
            lp[uv].uv = (u, v_)

    # Vong co: mep tren om co, mep duoi xoe ra vai (hinh non cut).
    tren = [bm.verts.new(((rx + 0.012) * math.sin(2 * math.pi * k / MUI), cy - (ry + 0.012) * math.cos(2 * math.pi * k / MUI), zc + 0.028)) for k in range(MUI)]
    duoi = [bm.verts.new(((rx + 0.06) * math.sin(2 * math.pi * k / MUI), cy + 0.012 - (ry + 0.055) * math.cos(2 * math.pi * k / MUI), zc - 0.025)) for k in range(MUI)]
    for k in range(MUI):
        dai((duoi[k], tren[k]), (duoi[(k + 1) % MUI], tren[(k + 1) % MUI]), k * 0.5, (k + 1) * 0.5)
    for v in tren + duoi:
        nhom_dinh[v] = {'neck_01': 0.45, 'spine_03': 0.55}
    # Hai dau khan: tu truoc vai tha xuong nguc, om theo mat truoc cua than.
    for dau in (-1, 1):
        x0 = dau * (rx + 0.03) * 0.75
        truoc = None
        for i in range(7):
            z = zc - 0.02 - i * 0.065
            _, y_than, _ = mat_cat(z, 0.03)
            y = min(y_than, yt) - 0.03 - 0.004 * i
            hang = (bm.verts.new((x0 - 0.045, y, z)), bm.verts.new((x0 + 0.045, y, z)))
            w3 = max(0.0, 1 - i / 4)
            for v in hang:
                nhom_dinh[v] = {'spine_03': 0.3 + 0.7 * w3, 'spine_02': 0.7 * (1 - w3)}
            if truoc:
                dai(truoc, hang, 4 + i * 0.75, 4 + (i + 1) * 0.75)
            truoc = hang
    bm.verts.index_update()
    bang = {v.index: w for v, w in nhom_dinh.items()}
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    g = {n: ob.vertex_groups.new(name=n) for n in ('neck_01', 'spine_03', 'spine_02')}
    for i, w in bang.items():
        for ten, x in w.items():
            if x > 0:
                g[ten].add([i], x, 'REPLACE')
    anh = bpy.data.images.new('krama', 64, 64)
    px = []
    for y in range(64):
        for x in range(64):
            o = ((x // 8) + (y // 8)) % 2
            soc = (x % 8 == 0) or (y % 8 == 0)
            px += [0.93, 0.92, 0.88, 1] if o and not soc else [0.62, 0.1, 0.1, 1] if not soc else [0.4, 0.07, 0.07, 1]
    anh.pixels = px
    anh.pack()
    vl = vat_lieu_tron('khan-krama')
    nut = vl.node_tree.nodes.new('ShaderNodeTexImage')
    nut.image = anh
    nut.interpolation = 'Closest'
    vl.node_tree.links.new(nut.outputs['Color'], vl.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    me.materials.append(vl)
    gan_xuong(ob)
    return ob


xa_rong()
khan_krama()

# ---- Giam luoi than, toc, giay ve ngan sach; anh chat lieu thu ve 1024 (than) / 512 (toc, giay, mat).
NGAN_SACH = {'than': 6000, 'giay': 1100, 'mat': 400}
for o in [o for o in bpy.data.objects if o.type == 'MESH' and (o.name in NGAN_SACH or o.name.startswith('toc-'))]:
    chon(o)
    bpy.ops.object.modifier_add(type='TRIANGULATE')
    bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name)
    dich = NGAN_SACH.get(o.name, 1300)
    n = len(o.data.polygons)
    if n > dich:
        d = o.modifiers.new('giam', 'DECIMATE')
        d.ratio = dich / n
        bpy.ops.object.modifier_move_to_index(modifier=d.name, index=0)
        bpy.ops.object.modifier_apply(modifier=d.name)
anh_than = {n.image for m in than.data.materials if m and m.use_nodes for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image}
for im in bpy.data.images:
    tran = 1024 if im in anh_than else 512
    if im.size[0] > tran:
        im.scale(tran, int(tran * im.size[1] / im.size[0]))

# ---- HOAT ANH dung bang ma. Goc cho theo truc THE GIOI (X = ngang vai, Y = truoc-sau, nhan vat nhin ve -Y) roi doi sang he
# rieng cua xuong: delta = M^-1 . R . M voi M la ma tran nghi cua xuong.
def xoay(ra, ten, cac):
    m = rig.data.bones[ten].matrix_local.to_3x3()
    r = Matrix.Identity(3)
    for truc, goc in cac:
        r = Matrix.Rotation(goc, 3, truc) @ r
    ra[ten] = (m.inverted() @ r @ m).to_quaternion()


def huong_xuong(ten):
    b = rig.data.bones[ten]
    return (b.tail_local - b.head_local).normalized()


def xoay_tay(ra, ben, vung=0.0, khuyu=0.1, nang=0.0, ra_ngoai=0.07, xoay_trong=0.0):
    """
    Dat MOT canh tay, tinh tu tu the XUOI SAT THAN (khong phai tu tu the nghi chu A cua khung xuong - do la goc re cua "tay cong":
    truoc 13/10 tay chi duoc ha mot goc doan chung 0,5 rad, con dang ~15 do va khuyu giu nguyen do gap cua tu the nghi).
      vung       quanh truc ngang vai: am = dua tay ra TRUOC, duong = ra sau
      nang       dang tay sang ngang (0 = xuoi, pi/2 = ngang vai)
      khuyu      gap khuyu (0 = thang; ban tay di ve phia truoc)
      xoay_trong xoay ca canh tay quanh truc doc than vao trong (dua ban tay ve giua nguoi)
    """
    tren, duoi = 'upperarm_' + ben, 'lowerarm_' + ben
    dau = 1 if rig.data.bones[tren].head_local.x > 0 else -1
    u, f = huong_xuong(tren), huong_xuong(duoi)
    r_xuoi = u.rotation_difference(Vector((dau * math.sin(ra_ngoai), 0, -math.cos(ra_ngoai)))).to_matrix()
    r_tren = Matrix.Rotation(-dau * xoay_trong, 3, 'Z') @ Matrix.Rotation(vung, 3, 'X') @ Matrix.Rotation(-dau * nang, 3, 'Y') @ r_xuoi
    m = rig.data.bones[tren].matrix_local.to_3x3()
    ra[tren] = (m.inverted() @ r_tren @ m).to_quaternion()
    # Cang tay: duoi thang theo canh tay tren roi gap `khuyu` quanh truc ngang - tinh trong he "tay xuoi" nen khong phu thuoc vung / nang.
    thang = (r_xuoi @ f).rotation_difference(r_xuoi @ u).to_matrix()
    r2 = Matrix.Rotation(-khuyu, 3, 'X') @ thang
    m = rig.data.bones[duoi].matrix_local.to_3x3()
    ra[duoi] = (m.inverted() @ r_xuoi.inverted() @ r2 @ r_xuoi @ m).to_quaternion()


def buoc(t, bien_chan, bien_tay, gap_goi, khuyu, nga=0.0):
    ra = {}
    s = math.sin(t)
    for ben, dau in (('l', 1), ('r', -1)):
        pha = t if dau == 1 else t + math.pi
        xoay(ra, 'thigh_' + ben, [('X', -dau * bien_chan * s)])
        # Goi gap trong nua chu ky chan vung tu sau ra truoc.
        xoay(ra, 'calf_' + ben, [('X', gap_goi * max(0.0, math.sin(pha + 0.9)))])
        # Tay vung nguoc chan; khuyu gap them mot chut khi tay o phia truoc.
        xoay_tay(ra, ben, vung=dau * bien_tay * s, khuyu=0.07 + khuyu * (1 - 0.3 * dau * s))
    xoay(ra, 'spine_01', [('X', -nga), ('Z', 0.06 * bien_chan * s)])
    xoay(ra, 'spine_03', [('Z', -0.1 * bien_tay * s)])
    return ra


def dung_yen(t):
    ra = buoc(0.0, 0, 0, 0, 0.05)
    # Tho nhe: nguc nhap nho, dau hoi dao.
    xoay(ra, 'spine_02', [('X', 0.012 * math.sin(t))])
    xoay(ra, 'head', [('Z', 0.03 * math.sin(t))])
    return ra


def boi(t):
    """Boi sai: than do ban do nga san; hai tay luan phien vuon len qua dau roi quat xuong, chan dap nhe."""
    ra = {}
    for ben, dau in (('l', 1), ('r', -1)):
        pha = t if dau == 1 else t + math.pi
        xoay(ra, 'upperarm_' + ben, [('Y', dau * 0.5), ('X', -1.9 + 1.5 * math.sin(pha))])
        xoay(ra, 'lowerarm_' + ben, [('X', -0.35 - 0.3 * math.cos(pha))])
        xoay(ra, 'thigh_' + ben, [('X', 0.28 * math.sin(pha * 2))])
        xoay(ra, 'calf_' + ben, [('X', 0.25 + 0.2 * math.sin(pha * 2 + 1.0))])
    xoay(ra, 'head', [('X', 0.35)])
    return ra


def ngoi(t):
    """Ngoi xe: dui dua ra truoc, goi gap, hai tay vuon toi ghi-dong; dap nhe theo pha."""
    ra = {}
    for ben, dau in (('l', 1), ('r', -1)):
        pha = t if dau == 1 else t + math.pi
        xoay(ra, 'thigh_' + ben, [('X', -1.15 + 0.2 * math.sin(pha)), ('Y', dau * 0.12)])
        xoay(ra, 'calf_' + ben, [('X', 1.25 + 0.2 * math.sin(pha))])
        # Tay gan thang, dua ve truoc - xuong: ban tay ngang tam ghi-dong (khuyu gap nhieu thi ban tay gio len ngang vai).
        xoay(ra, 'upperarm_' + ben, [('Y', dau * 0.5), ('X', -0.8)])
        xoay(ra, 'lowerarm_' + ben, [('X', -0.12)])
    xoay(ra, 'spine_01', [('X', -0.18)])
    return ra


def tao_hanh_dong(ten, so_khung, ham):
    hd = bpy.data.actions.new(ten)
    rig.animation_data_create()
    rig.animation_data.action = hd
    for k in range(so_khung + 1):
        for x, q in ham(2 * math.pi * k / so_khung).items():
            pb = rig.pose.bones[x]
            pb.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = q
            pb.keyframe_insert('rotation_quaternion', frame=k + 1)
    tr = rig.animation_data.nla_tracks.new()
    tr.name = ten
    tr.strips.new(ten, 1, hd)
    rig.animation_data.action = None


# ---- CU CHI (Phase 3): nguoi tu dong dung khi gap nhau / bi bat ngo (Phase 5). Moi cu chi la mot vong lap kin (t = 0 va 2 pi trung nhau).
def nhip(t):
    """0 -> 1 -> 0 em trong mot chu ky: cu chi bat dau va ket thuc o tu the dung."""
    return 0.5 - 0.5 * math.cos(t)


def gai_dau(t):
    ra = dung_yen(t)
    k = min(1.0, nhip(t) * 1.6)
    xoay_tay(ra, 'r', vung=-1.95 * k, khuyu=0.1 + (2.25 + 0.14 * math.sin(t * 6)) * k, xoay_trong=0.35 * k)
    xoay(ra, 'head', [('X', 0.12 * k), ('Y', -0.1 * k)])
    return ra


def giat_minh(t):
    ra = dung_yen(t)
    k = math.sin(min(math.pi, t * 1.4)) ** 0.6 if t < math.pi / 1.4 else 0.0
    for ben in 'lr':
        xoay_tay(ra, ben, vung=-0.5 * k, khuyu=0.1 + 1.5 * k, nang=0.55 * k)
    xoay(ra, 'spine_01', [('X', 0.16 * k)])
    xoay(ra, 'spine_03', [('X', 0.1 * k)])
    xoay(ra, 'head', [('X', -0.12 * k)])
    for ben in 'lr':
        xoay(ra, 'thigh_' + ben, [('X', -0.12 * k)])
        xoay(ra, 'calf_' + ben, [('X', 0.22 * k)])
    return ra


def vay_tay(t):
    ra = dung_yen(t)
    k = min(1.0, nhip(t) * 1.8)
    xoay_tay(ra, 'r', nang=(2.2 + 0.22 * math.sin(t * 4)) * k, khuyu=0.1 + 0.55 * k, vung=-0.25 * k)
    xoay(ra, 'head', [('Z', 0.1 * k)])
    return ra


def nhin_quanh(t):
    ra = dung_yen(t)
    xoay(ra, 'head', [('Z', 0.75 * math.sin(t)), ('X', 0.06 * math.sin(2 * t))])
    xoay(ra, 'spine_03', [('Z', 0.22 * math.sin(t))])
    xoay_tay(ra, 'l', khuyu=0.05 + 0.5 * nhip(t), vung=-0.2 * nhip(t))
    return ra


def noi_chuyen(t):
    ra = dung_yen(t)
    xoay_tay(ra, 'r', vung=-0.45 - 0.12 * math.sin(2 * t), khuyu=1.25 + 0.3 * math.sin(3 * t), xoay_trong=0.2)
    xoay_tay(ra, 'l', vung=-0.15, khuyu=0.5 + 0.12 * math.sin(2 * t + 1))
    xoay(ra, 'head', [('X', 0.07 * math.sin(3 * t)), ('Z', 0.12 * math.sin(t))])
    xoay(ra, 'spine_03', [('Z', 0.05 * math.sin(t))])
    return ra


DI = lambda t: buoc(t, 0.42, 0.26, 0.75, 0.12, nga=0.03)
tao_hanh_dong('dung', 48, dung_yen)
tao_hanh_dong('di', 24, DI)
tao_hanh_dong('chay', 16, lambda t: buoc(t, 0.8, 0.6, 1.35, 0.95, nga=0.14))
tao_hanh_dong('voi', 18, lambda t: buoc(t, 0.58, 0.42, 1.0, 0.45, nga=0.08))
tao_hanh_dong('gai-dau', 48, gai_dau)
tao_hanh_dong('giat-minh', 30, giat_minh)
tao_hanh_dong('vay-tay', 48, vay_tay)
tao_hanh_dong('nhin-quanh', 72, nhin_quanh)
tao_hanh_dong('noi-chuyen', 72, noi_chuyen)
tao_hanh_dong('boi', 32, boi)
tao_hanh_dong('ngoi', 24, ngoi)

for o in bpy.data.objects:
    if o.type == 'MESH':
        print('DT', o.name, len(o.data.polygons))

if len(ts) > 2:
    # Anh xem thu: 5 trang phuc dung canh nhau (nhan ban tam thoi, khong xuat). Ba anh: dang buoc di (cheo), DUNG chinh dien, DUNG
    # nhin ngang - hai anh dung la cho kiem "tay xuoi sat than". Kem mot anh cu chi (gai dau, vay tay, giat minh, noi chuyen, nhin quanh).
    for tr in rig.animation_data.nla_tracks:
        tr.mute = True
    BO = [('ao-ngan-tay', (), (0.15, 0.35, 0.75), (0.03, 0.05, 0.12), 'toc-ngan'), ('ao-dai-tay', (), (0.25, 0.4, 0.2), (0.4, 0.33, 0.2), 'toc-duoi-ngua'),
          ('ao-dai-tay', (), (0.25, 0.12, 0.3), (0.01, 0.01, 0.012), 'toc-bui'), ('ao-dai-tay', ('ta-ao-dai',), (0.75, 0.1, 0.15), (0.9, 0.9, 0.9), 'toc-dai'),
          ('ao-dai-tay', ('xa-rong', 'khan-krama'), (0.86, 0.82, 0.7), (0.22, 0.1, 0.1), 'toc-bui' if NU else 'toc-ngan')]
    luoi = [o for o in bpy.data.objects if o.type == 'MESH']

    def chup(duong, tu_the, goc, cu_chi=None):
        tam = []
        for i, (ao, them, mau_ao, mau_quan, toc) in enumerate(BO):
            for pb in rig.pose.bones:
                pb.rotation_mode = 'QUATERNION'
                pb.rotation_quaternion = (1, 0, 0, 0)
            ham, t = cu_chi[i] if cu_chi else tu_the
            for x, q in ham(t).items():
                rig.pose.bones[x].rotation_quaternion = q
            chon(rig)
            for o in luoi:
                o.hide_render = False
                o.select_set(True)
            bpy.ops.object.duplicate()
            moi_ = list(bpy.context.selected_objects)
            tam += moi_
            for o in moi_:
                goc_ten = o.name.rsplit('.', 1)[0]
                if o.type == 'ARMATURE':
                    o.location.x = (i - 2) * 0.72
                    continue
                khmer = 'xa-rong' in them
                hien = goc_ten in ('than', 'mat', 'giay', ao, toc) + tuple(them) or (goc_ten == 'quan' and not khmer)
                o.hide_render = not hien
                if goc_ten in (ao, 'ta-ao-dai', 'quan', 'xa-rong') and hien:
                    vl = o.data.materials[0].copy()
                    vl.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (mau_quan if goc_ten in ('quan', 'xa-rong') else mau_ao) + (1,)
                    o.data.materials[0] = vl
        for o in luoi:
            o.hide_render = True
        cao = rig.dimensions.z
        anh_xem(duong, (0, 0, cao * 0.5), cao * 3.3, cao=0.1, goc=goc, co=(1300, 700))
        for o in tam:
            bpy.data.objects.remove(o)
        for o in luoi:
            o.hide_render = False

    goc_ = ts[2].rsplit('.', 1)[0]
    chup(ts[2], (DI, math.pi / 2), 0.35)
    chup(goc_ + '-truoc.png', (dung_yen, 0.0), 0.0)
    chup(goc_ + '-ngang.png', (dung_yen, 0.0), math.pi / 2)
    chup(goc_ + '-cu-chi.png', None, 0.2, cu_chi=[(gai_dau, math.pi), (vay_tay, math.pi), (giat_minh, 1.1), (noi_chuyen, 1.0), (nhin_quanh, math.pi / 2)])
    for tr in rig.animation_data.nla_tracks:
        tr.mute = False

for pb in rig.pose.bones:
    pb.rotation_quaternion = (1, 0, 0, 0)
bpy.ops.object.select_all(action='SELECT')
xuat(os.path.join(ts[0], 'nhan-vat-' + ('nu' if NU else 'nam') + '.glb'), None, hoat_anh=True)
