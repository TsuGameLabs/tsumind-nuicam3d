"""
NHAN VAT co khung xuong tu MPFB2 (MakeHuman trong Blender). Moi gioi tinh MOT tep .glb chua san MOI lua chon cua man tao nhan vat;
ban do chi bat / tat va to mau luoi (khong tai them tep khi doi trang phuc):
  than, mat, giay                       luon hien (than mang anh da; mau da doi bang cach nhan mau)
  toc-ngan | toc-dai | toc-bui | toc-duoi-ngua    hien dung mot
  ao-ngan-tay   ao thun (du khach)       ao-dai-tay   ao dai tay (trekking, ao ba ba, than ao dai)
  ta-ao-dai     hai ta truoc / sau cua ao dai       quan   quan dai (mau doi theo trang phuc)
QUAN AO DUNG TU CHINH THAN NGUOI: chep cac mat cua than thuoc vung ao / quan, day phong ra theo phap tuyen roi lam min. Vi mang
dung trong so xuong cua than nen KHONG BAO GIO lot da qua vai khi cu dong (quan ao co san cua MakeHuman bi lot o co chan), va
khong co logo cua ai tren ao. Vat lieu trang tron - ban do nhan mau nguoi choi chon.
Hoat anh dung bang ma: dung, di, chay, boi, ngoi (ngoi xe).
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


macro = {'gender': 0.0 if NU else 1.0, 'age': 0.5, 'muscle': 0.45, 'weight': 0.36 if NU else 0.45, 'proportions': 0.6, 'height': 0.42 if NU else 0.5,
         'cupsize': 0.25, 'firmness': 0.5, 'race': {'asian': 1.0, 'caucasian': 0.0, 'african': 0.0}}
# `feet_on_ground=False`: do 13/10/2026 - bat len (kem bang macro) thi LUOI duoc nang 0,82 m nhung khung xuong dung sau do van nam
# quanh goc toa do -> xuong lech khoi than, moi phep xoay quay quanh sai diem. De ca hai o tam roi tu nang o duoi.
than = HumanService.create_human(mask_helpers=True, detailed_helpers=False, extra_vertex_groups=True, feet_on_ground=False, scale=0.1, macro_detail_dict=macro)
chon(than)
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

# ---- Don than: gop khoa hinh, ap moi mat na (hinh tro giup + phan chan bi giay che bien mat).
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


def buoc(t, bien_chan, bien_tay, gap_goi, khuyu, ha_tay=0.5, nga=0.0):
    ra = {}
    s = math.sin(t)
    for ben, dau in (('l', 1), ('r', -1)):
        pha = t if dau == 1 else t + math.pi
        xoay(ra, 'thigh_' + ben, [('X', -dau * bien_chan * s)])
        # Goi gap trong nua chu ky chan vung tu sau ra truoc.
        xoay(ra, 'calf_' + ben, [('X', gap_goi * max(0.0, math.sin(pha + 0.9)))])
        xoay(ra, 'upperarm_' + ben, [('Y', dau * ha_tay), ('X', dau * bien_tay * s)])
        xoay(ra, 'lowerarm_' + ben, [('X', -khuyu * (1 + 0.25 * dau * s))])
    xoay(ra, 'spine_01', [('X', -nga), ('Z', 0.06 * bien_chan * s)])
    xoay(ra, 'spine_03', [('Z', -0.1 * bien_tay * s)])
    return ra


def dung_yen(t):
    ra = buoc(0.0, 0, 0, 0, 0.1)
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


DI = lambda t: buoc(t, 0.42, 0.26, 0.75, 0.18, nga=0.03)
tao_hanh_dong('dung', 48, dung_yen)
tao_hanh_dong('di', 24, DI)
tao_hanh_dong('chay', 16, lambda t: buoc(t, 0.8, 0.6, 1.35, 1.1, nga=0.14))
tao_hanh_dong('boi', 32, boi)
tao_hanh_dong('ngoi', 24, ngoi)

for o in bpy.data.objects:
    if o.type == 'MESH':
        print('DT', o.name, len(o.data.polygons))

if len(ts) > 2:
    # Anh xem thu: 4 trang phuc dung canh nhau (nhan ban tam thoi, khong xuat), dang buoc di.
    for tr in rig.animation_data.nla_tracks:
        tr.mute = True
    for x, q in DI(math.pi / 2).items():
        rig.pose.bones[x].rotation_quaternion = q
    BO = [('ao-ngan-tay', None, (0.15, 0.35, 0.75), (0.03, 0.05, 0.12), 'toc-ngan'), ('ao-dai-tay', None, (0.25, 0.4, 0.2), (0.4, 0.33, 0.2), 'toc-duoi-ngua'),
          ('ao-dai-tay', None, (0.25, 0.12, 0.3), (0.01, 0.01, 0.012), 'toc-bui'), ('ao-dai-tay', 'ta-ao-dai', (0.75, 0.1, 0.15), (0.9, 0.9, 0.9), 'toc-dai')]
    tam = []
    luoi = [o for o in bpy.data.objects if o.type == 'MESH']
    for i, (ao, ta, mau_ao, mau_quan, toc) in enumerate(BO):
        chon(rig)
        for o in luoi:
            o.select_set(True)
        bpy.ops.object.duplicate()
        moi = list(bpy.context.selected_objects)
        tam += moi
        for o in moi:
            goc = o.name.rsplit('.', 1)[0]
            if o.type == 'ARMATURE':
                o.location.x = (i - 1.5) * 0.85
                continue
            hien = goc in ('than', 'mat', 'giay', 'quan', ao, ta, toc)
            o.hide_render = not hien
            if goc in (ao, ta, 'quan') and hien:
                vl = o.data.materials[0].copy()
                vl.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (mau_quan if goc == 'quan' else mau_ao) + (1,)
                o.data.materials[0] = vl
    for o in luoi:
        o.hide_render = True
    cao = rig.dimensions.z
    anh_xem(ts[2], (0, 0, cao * 0.5), cao * 2.6, cao=0.1, goc=0.35, co=(1100, 700))
    for o in tam:
        bpy.data.objects.remove(o)
    for o in luoi:
        o.hide_render = False
    for tr in rig.animation_data.nla_tracks:
        tr.mute = False

for pb in rig.pose.bones:
    pb.rotation_quaternion = (1, 0, 0, 0)
bpy.ops.object.select_all(action='SELECT')
xuat(os.path.join(ts[0], 'nhan-vat-' + ('nu' if NU else 'nam') + '.glb'), None, hoat_anh=True)
