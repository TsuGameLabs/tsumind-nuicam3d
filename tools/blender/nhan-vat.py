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
from mathutils import Matrix, Quaternion, Vector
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
# ---- KHUON MAT NGUOI VIET (dot 2 ngay 13/10/2026, Phase 4). Macro "asian" cua MakeHuman cho net Dong A chung chung; cac muc tieu duoi
# day keo ve net thuong gap o nguoi Viet: mat hai mi lot / mi don (epicanthus), duoi mat hoi xech, song mui thap va ngan hon, canh mui
# no hon, go ma hoi cao, cam gon, khuon mat trai xoan (nu) / hoi vuong (nam), khoe mieng hoi nhech (net than thien). Trong so NHO -
# cong nhieu muc tieu lon la mat meo. Kiem bang anh ket xuat can mat (`-mat.png`).
from bl_ext.user_default.mpfb.services.targetservice import TargetService
MUC_TIEU = LocationService.get_mpfb_data('targets')


def muc_tieu(nhom, ten, w):
    d = os.path.join(MUC_TIEU, nhom, ten + '.target.gz')
    if not os.path.exists(d):
        print('THIEU MUC TIEU', nhom, ten)
        return
    TargetService.load_target(than, d, weight=w, name=ten)


for ben in 'lr':
    muc_tieu('eyes', ben + '-eye-epicanthus-in', 0.5)
    muc_tieu('eyes', ben + '-eye-eyefold-down', 0.3)
    muc_tieu('eyes', ben + '-eye-corner2-up', 0.22)
    muc_tieu('eyes', ben + '-eye-height2-decr', 0.12)
    muc_tieu('cheek', ben + '-cheek-bones-incr', 0.3)
muc_tieu('nose', 'nose-scale-depth-decr', 0.35)
muc_tieu('nose', 'nose-hump-decr', 0.3)
muc_tieu('nose', 'nose-flaring-incr', 0.28)
muc_tieu('nose', 'nose-scale-horiz-incr', 0.18)
muc_tieu('nose', 'nose-point-up', 0.12)
muc_tieu('head', 'head-oval' if NU else 'head-square', 0.35 if NU else 0.18)
muc_tieu('head', 'head-round', 0.15)
muc_tieu('chin', 'chin-prominent-decr', 0.2)
if NU:
    muc_tieu('chin', 'chin-width-decr', 0.2)
muc_tieu('mouth', 'mouth-angles-up', 0.3)
muc_tieu(os.path.join('expression', 'units', 'asian'), 'mouth-corner-puller', 0.18)
# ---- VOC DANG GON (dot 3 ngay 14/10/2026, Phase 4 - yeu cau nguoi dung): vai va mong gon hon, hai chan khep gan nhau hon, dui thon.
# Trong so vua phai - cong lon la nguoi trong nhu bi bop. Nu them eo thon (ao dai om than).
muc_tieu('torso', 'measure-shoulder-dist-decr', 0.4)
muc_tieu('torso', 'torso-scale-horiz-decr', 0.12)
muc_tieu('hip', 'hip-scale-horiz-decr', 0.32)
muc_tieu('buttocks', 'buttocks-volume-decr', 0.35)
muc_tieu('torso', 'measure-hips-circ-decr', 0.22)
muc_tieu('legs', 'measure-thigh-circ-decr', 0.2)
for ben in 'lr':
    # "Valgus" = goi chum vao trong: hai chan dung gan nhau hon, khong doang ra kieu chu A.
    muc_tieu('legs', ben + '-leg-valgus-incr', 0.22)
if NU:
    muc_tieu('torso', 'measure-waist-circ-decr', 0.3)


# ---- Dot 4 Phase B2: KHOA HINH khuon mat (11 kenh x 2 chieu) + 10 BIEU CAM + chop mat (don vi bieu cam MakeHuman bien the chau A, CC0).
# Do do doi cua tung khoa TRUOC khi gop khoa hinh (sau do co the tron, mat na xoa dinh tro giup, doi vi tri): do doi tinh trong HE THE GIOI,
# danh dau chi so dinh goc bang thuoc tinh 'cs_goc' (song qua bo loc MASK), cuoi kich ban moi dung khoa hinh len luoi than da xong.
import numpy as np
from mathutils import kdtree
_DV = os.path.join('expression', 'units', 'asian')
_hai = lambda nhom, mau, w=1.0: [(nhom, mau.format(b), w) for b in 'lr']
D_MAT = {
    'matTo': (_hai('eyes', '{}-eye-scale-incr'), _hai('eyes', '{}-eye-scale-decr')),
    'matXech': (_hai('eyes', '{}-eye-corner2-up'), _hai('eyes', '{}-eye-corner2-down')),
    'miMat': (_hai('eyes', '{}-eye-eyefold-down'), _hai('eyes', '{}-eye-eyefold-up')),
    'songMui': ([('nose', 'nose-hump-incr', 1), ('nose', 'nose-scale-depth-incr', 0.5)], [('nose', 'nose-hump-decr', 1), ('nose', 'nose-scale-depth-decr', 0.5)]),
    'canhMui': ([('nose', 'nose-flaring-incr', 1), ('nose', 'nose-nostrils-width-incr', 0.5)], [('nose', 'nose-flaring-decr', 1), ('nose', 'nose-nostrils-width-decr', 0.5)]),
    'moiDay': ([('mouth', 'mouth-upperlip-volume-incr', 1), ('mouth', 'mouth-lowerlip-volume-incr', 1)], [('mouth', 'mouth-upperlip-volume-decr', 1), ('mouth', 'mouth-lowerlip-volume-decr', 1)]),
    'moiRong': ([('mouth', 'mouth-scale-horiz-incr', 1)], [('mouth', 'mouth-scale-horiz-decr', 1)]),
    'cam': ([('chin', 'chin-prominent-incr', 1)], [('chin', 'chin-prominent-decr', 1)]),
    'goMa': (_hai('cheek', '{}-cheek-bones-incr'), _hai('cheek', '{}-cheek-bones-decr')),
    'ham': ([('chin', 'chin-width-incr', 1), ('chin', 'chin-bones-incr', 0.5)], [('chin', 'chin-width-decr', 1), ('chin', 'chin-bones-decr', 0.5)]),
    'matDai': ([('head', 'head-scale-vert-incr', 0.6)], [('head', 'head-scale-vert-decr', 0.6)]),
}
_mat = lambda ten, w: [(_DV, 'eye-left-' + ten, w), (_DV, 'eye-right-' + ten, w)]
_may = lambda ten, w: [(_DV, 'eyebrows-left-' + ten, w), (_DV, 'eyebrows-right-' + ten, w)]
D_BC = {
    # Vui ve: cuoi ro (anh duyet 16/10: 0,85 gan nhu khong thay).
    'vui-ve': [(_DV, 'mouth-corner-puller', 1.0), (_DV, 'mouth-elevation', 0.25), (_DV, 'mouth-parling', 0.12)] + _mat('slit', 0.35),
    'tuc-gian': _may('down', 0.9) + [(_DV, 'mouth-compression', 0.5), (_DV, 'nose-left-elevation', 0.3), (_DV, 'nose-right-elevation', 0.3)] + _mat('slit', 0.3),
    'ham-huc': [(_DV, 'mouth-depression', 0.6), (_DV, 'mouth-protusion', 0.4)] + _may('down', 0.4) + _may('inner-up', 0.2),
    'buon': _may('inner-up', 0.8) + [(_DV, 'mouth-depression', 0.6)] + _mat('closure', 0.15),
    # Ngac nhien: ha mieng NHE - mouth-open 0,5 lo phan trong mieng (rang, luoi) bi vo hinh (anh duyet 16/10).
    'ngac-nhien': _may('up', 0.9) + _mat('opened-up', 0.7) + [(_DV, 'mouth-open', 0.15), (_DV, 'mouth-pursing', 0.2)],
    'cuon-hut': [(_DV, 'mouth-corner-puller', 0.4)] + _may('extern-up', 0.3) + _mat('slit', 0.15),
    'xinh-dep': [(_DV, 'mouth-corner-puller', 0.35)] + _mat('opened-up', 0.25) + _may('up', 0.15),
    'thong-minh': [(_DV, 'eyebrows-left-up', 0.45), (_DV, 'mouth-corner-puller', 0.2)] + _mat('slit', 0.1),
    'tri-tue': _mat('slit', 0.2) + [(_DV, 'mouth-compression', 0.15)] + _may('down', 0.1),
    'cao-quy': [(_DV, 'mouth-compression', 0.2)] + _mat('slit', 0.12),
}
_n = len(than.data.vertices)
_a = than.data.attributes.new('cs_goc', 'INT', 'POINT')
_a.data.foreach_set('value', np.arange(_n, dtype=np.int32))


def _toa_do_tron():
    k = than.shape_key_add(name='__tam', from_mix=True)
    a = np.empty(_n * 3, dtype=np.float64)
    k.data.foreach_get('co', a)
    than.shape_key_remove(k)
    return a.reshape(-1, 3)


_goc = _toa_do_tron()
_M3 = np.array(than.matrix_world.to_3x3())


def _do_khoa(ds):
    moi = []
    for nhom, ten, w in ds:
        d = os.path.join(MUC_TIEU, nhom, ten + '.target.gz')
        if not os.path.exists(d):
            print('THIEU MUC TIEU', d)
            continue
        TargetService.load_target(than, d, weight=w, name='__' + ten)
        moi.append('__' + ten)
    a = _toa_do_tron()
    for t in moi:
        than.shape_key_remove(than.data.shape_keys.key_blocks[t])
    return ((a - _goc) @ _M3.T).astype(np.float32)


KHOA_HINH = {}
for k, (duong, am) in D_MAT.items():
    KHOA_HINH['mat-' + k + '+'] = _do_khoa(duong)
    KHOA_HINH['mat-' + k + '-'] = _do_khoa(am)
for k, ds in D_BC.items():
    KHOA_HINH['bc-' + k] = _do_khoa(ds)
KHOA_HINH['chop-mat'] = _do_khoa(_mat('closure', 1.0))
print('KHOA HINH', len(KHOA_HINH))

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
# Long may + long mi: truoc dot 2 nhan vat KHONG co long may - khuon mat tro tro, kho ra net nguoi.
for loai, tai_san, ten_moi in (('Eyebrows', 'eyebrow001' if NU else 'eyebrow006', 'long-may'), ('Eyelashes', 'eyelashes01', 'long-mi')):
    truoc = set(bpy.data.objects)
    HumanService.add_mhclo_asset(tep(loai.lower(), tai_san, tai_san + '.mhclo'), than, asset_type=loai, **kw)
    for o in set(bpy.data.objects) - truoc:
        o.name = ten_moi
TOC = {'toc-ngan': 'short04' if NU else 'short02', 'toc-dai': 'long01', 'toc-bui': 'bob01', 'toc-duoi-ngua': 'ponytail01',
       'toc-tet': 'braid01', 'toc-bob-dai': 'bob02', 'toc-cat-cao': 'short01' if NU else 'short03',
       # Dot 4 Phase B4: moi gioi 6-8 kieu - lay not kieu short dang chi co o gioi kia + afro01 (kho CC0 MPFB chi co 10 kieu toc).
       'toc-ngan-2': 'short02' if NU else 'short04', 'toc-xoan': 'afro01'}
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


def may_do(ten, la_cua, phong, min_=2, ngan_sach=1500, gau_phang=None):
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
    # Gau ao cat theo TAM MAT nen mep duoi lom chom rang cua: keo cac dinh mep gan gau ve dung mot do cao.
    if gau_phang is not None:
        for v in bm.verts:
            if v.is_boundary and v.co.z < gau_phang + 0.05:
                v.co.z = gau_phang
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


def vung_ao(tay_dai, gau=None, co=None, phu_dui=False):
    """`gau` = do cao gau ao (mac dinh ngay tren hang); `co` = do cao co ao; `phu_dui` = gau thap hon hang (ao ba ba) thi nhan ca
    phan tren cua dui."""
    gau = Z_HANG + 0.085 if gau is None else gau
    co = Z_CO if co is None else co
    than_tren = THAN_TREN + (('thigh_l', 'thigh_r') if phu_dui else ()) + (('neck_01',) if co > Z_CO else ())

    def f(tam, ds):
        # Gau ao cat NGANG ngay tren hang: lay xuong thap hon thi vung chau giua hai dui keo gau thanh hinh chu V nhu ao lien quan.
        if tam.z > co or tam.z < gau:
            return False
        if all(x in than_tren for x in ds):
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
may_do('ao-ngan-tay', vung_ao(False), 0.034, min_=7, gau_phang=Z_HANG + 0.09)
may_do('ao-dai-tay', vung_ao(True), 0.036, min_=8, ngan_sach=1900, gau_phang=Z_HANG + 0.09)
# ---- MOI BO MOT LUOI RIENG (dot 2 ngay 13/10/2026, Phase 4). Truoc day trekking / ao ba ba / ao dai / Khmer dung CHUNG luoi
# `ao-dai-tay`, chi khac mau quan - chon bo nao trong cung nhu nhau.
# Ao ba ba: rong, gau PHU qua hang, mac voi quan ong rong.
# Ao ba ba gon hon (6,6 -> 4,6 cm - dot 3: "trang phuc gon sat than"); van ngoai quan ong rong 3,8 cm.
may_do('ao-ba-ba', vung_ao(True, gau=Z_HANG - 0.07, phu_dui=True), 0.046, min_=9, ngan_sach=1900, gau_phang=Z_HANG - 0.06)
may_do('quan-rong', vung_quan, 0.038, min_=6)

# ---- Dot 4 Phase B3: AO / QUAN / GIAY DEP TACH SLOT (ho so v2). Ten luoi la HOP DONG voi `AO_LUOI` / `QUAN_LUOI` / `GIAY_LUOI` trong
# src/loi/nhan-vat-that.ts. Mon nao trung dang voi luoi da co thi dung lai luoi do (thun co tron = ao ngan tay, quan tay = quan...).
Z_GOI = xuong['calf_l'].head_local.z   # dau goi
may_do('ao-polo', vung_ao(False, co=Z_CO + 0.03), 0.034, min_=7, gau_phang=Z_HANG + 0.09)
may_do('ao-so-mi', vung_ao(True, co=Z_CO + 0.025), 0.03, min_=7, ngan_sach=1900, gau_phang=Z_HANG + 0.06)
may_do('ao-croptop', vung_ao(False, gau=Z_HANG + 0.24), 0.026, min_=6, gau_phang=Z_HANG + 0.24)
may_do('ao-khoac', vung_ao(True, gau=Z_HANG - 0.05, phu_dui=True), 0.058, min_=9, ngan_sach=1900, gau_phang=Z_HANG - 0.04)
may_do('quan-dui', lambda tam, ds: tam.z > Z_GOI + 0.12 and vung_quan(tam, ds), 0.016, min_=3)
may_do('quan-lung', lambda tam, ds: tam.z > Z_GOI - 0.14 and vung_quan(tam, ds), 0.016, min_=3)
may_do('quan-boi', lambda tam, ds: tam.z > Z_HANG - 0.07 and vung_quan(tam, ds), 0.012, min_=2)


def de_dep(ten, day, got=0.0, quai=True):
    """De dep / guoc duoi moi ban chan: hop theo hop bao cua giay tung ben (giay MPFB da om dung ban chan), them quai ngang mu chan."""
    from chung import Luoi, mau as mau_hex
    g = bpy.data.objects['giay']
    L = Luoi()
    for dau in (1, -1):
        vs = [g.matrix_world @ v.co for v in g.data.vertices if (g.matrix_world @ v.co).x * dau > 0]
        if not vs:
            continue
        x0, x1 = min(v.x for v in vs), max(v.x for v in vs)
        y0, y1 = min(v.y for v in vs), max(v.y for v in vs)
        z0 = min(v.z for v in vs)
        dai, rong = y1 - y0, x1 - x0
        L.hop(((x0 + x1) / 2, (y0 + y1) / 2, z0 - day * 0.5), (rong * 1.08, dai * 1.04, day), mau_hex('#3a3a3a'))
        if got:
            L.hop(((x0 + x1) / 2, y1 - dai * 0.16, z0 - day * 0.5 - got), (rong * 0.7, dai * 0.24, got), mau_hex('#5a3d28'))
        if quai:
            L.hop(((x0 + x1) / 2, y0 + dai * 0.32, z0 + 0.012), (rong * 1.02, 0.03, 0.035), mau_hex('#2f6fb7'))
    ob = L.thanh_doi_tuong(ten, hai_mat=True)
    chan = {b: xuong['foot_' + b].head_local for b in 'lr'}
    return gan_mot_xuong(ob, lambda co: {('foot_l' if (co - chan['l']).length < (co - chan['r']).length else 'foot_r'): 1.0})


# ---- AO DAI LIEN TA (dot 2 ngay 13/10/2026, Phase 4). Truoc day ta ao la HAI TAM PHANG dat o y co dinh truoc / sau nguoi - khong om
# than, khong noi voi than ao: nhin nhu hai o vuong treo lo lung. Nay: than ao om sat co co dung + mot ONG vay do tu chinh than
# (nhu xa rong) bat dau TREN gau than ao, xe hai ben tu hang xuong thanh ta truoc / ta sau; gop voi than ao thanh MOT luoi.
Z_EO = Z_HANG + 0.2
muot_ = lambda x: max(0.0, min(1.0, x)) ** 2 * (3 - 2 * max(0.0, min(1.0, x)))


def ao_dai():
    # Than ao OM SAT (dot 3 ngay 14/10/2026: 2,6 -> 1,7 cm) - dang ao dai thon tha; ta ben duoi van xoe ngoai quan ong rong.
    than_ao = may_do('ao-dai', vung_ao(True, gau=Z_EO - 0.03, co=Z_CO + 0.035), 0.017, min_=6, ngan_sach=1700)
    me = bpy.data.meshes.new('ta')
    ob = bpy.data.objects.new('ta', me)
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    z0, z1 = Z_EO + 0.03, Z_MAT_CA + 0.1
    z_xe = Z_HANG + 0.13                     # tu day xuong ao xe hai ben
    z_goi = xuong['calf_l'].head_local.z
    HANG, MUI = 11, 20
    rx_h, yt_h, ys_h = mat_cat(Z_HANG + 0.06)
    # Ta mac NGOAI quan ong rong: do be ngang / truoc / sau tu CHINH luoi quan o tung do cao (dot 3 ngay 14/10/2026 - do tu than nguoi
    # thi ta thon lai la quan lo qua hai ben dui).
    quan = bpy.data.objects['quan-rong']

    def cat_quan(z, day=0.03):
        ds = [quan.matrix_world @ v.co for v in quan.data.vertices if abs((quan.matrix_world @ v.co).z - z) < day]
        return (max(abs(c.x) for c in ds), min(c.y for c in ds), max(c.y for c in ds)) if ds else None
    vong = []
    for i in range(HANG):
        t = i / (HANG - 1)
        z = z0 + (z1 - z0) * t
        rx, yt, ys = mat_cat(z)
        q = cat_quan(z)
        if q:
            rx, yt, ys = max(rx, q[0] - 0.008), min(yt, q[1] + 0.008), max(ys, q[2] - 0.008)
        if z < Z_HANG + 0.06:
            # Duoi hong: hai vat ao RU THANG theo be ngang hong (khong xoe ra nhu vay) - dot 3 ngay 14/10/2026.
            rx = max(rx, rx_h * (0.97 + 0.015 * t))
            yt, ys = min(yt, yt_h * (0.97 + 0.03 * t)), max(ys, ys_h * (0.97 + 0.03 * t))
        # Sat than o eo, ru thang xuong duoi; van NGOAI quan ong rong (phong 3,8 cm) tu hang tro xuong (4,2 cm >= 3,8 cm).
        le = 0.02 + 0.006 * t
        cy, ry = (yt + ys) / 2, (ys - yt) / 2 + le
        rx += le
        vong.append((z, [bm.verts.new((rx * math.sin(2 * math.pi * k / MUI), cy - ry * math.cos(2 * math.pi * k / MUI), z)) for k in range(MUI)]))
    # Mui k = 0 la chinh giua TRUOC, k = MUI/2 la giua SAU; hai ben hong la k = MUI/4 va 3MUI/4. Duoi `z_xe` bo cac mat o hai ben hong.
    hong = {MUI // 4 - 1, MUI // 4, 3 * MUI // 4 - 1, 3 * MUI // 4}
    for i in range(HANG - 1):
        for k in range(MUI):
            if vong[i][0] < z_xe and k in hong:
                continue
            bm.faces.new((vong[i][1][k], vong[i][1][(k + 1) % MUI], vong[i + 1][1][(k + 1) % MUI], vong[i + 1][1][k]))
    for v in [v for v in bm.verts if not v.link_faces]:
        bm.verts.remove(v)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    g = {n: ob.vertex_groups.new(name=n) for n in ('spine_01', 'pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r')}
    for v in me.vertices:
        t = max(0.0, min(1.0, (z0 - v.co.z) / (z0 - z1)))
        dui = min(0.9, max(0.0, (Z_HANG + 0.1 - v.co.z) / 0.3))
        bap = 0.45 * max(0.0, min(1.0, (z_goi - v.co.z) / max(0.01, z_goi - z1)))
        eo = max(0.0, min(1.0, (v.co.z - (Z_HANG + 0.12)) / 0.12))
        tl = 0.5 + max(-0.5, min(0.5, v.co.x / (rx_h * 1.6)))
        g['spine_01'].add([v.index], (1 - dui) * eo, 'REPLACE')
        g['pelvis'].add([v.index], (1 - dui) * (1 - eo), 'REPLACE')
        for ben, w in (('l', tl), ('r', 1 - tl)):
            g['thigh_' + ben].add([v.index], dui * w * (1 - bap), 'REPLACE')
            g['calf_' + ben].add([v.index], dui * w * bap, 'REPLACE')
    me.materials.append(than_ao.data.materials[0])
    for p_ in me.polygons:
        p_.use_smooth = True
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    than_ao.select_set(True)
    bpy.context.view_layer.objects.active = than_ao
    bpy.ops.object.join()
    return than_ao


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
ao_dai()

# ---- PHU KIEN + DONG PHUC + DAO CU (dot 2 ngay 13/10/2026, Phase 4). Dung bang ma quanh DAU / THAN do tu chinh luoi nen vua moi voc dang.
# Mau to theo DINH (`chung.Luoi`); ban do nhan them mau cho vai mon (mu bao hiem, khau trang).
from chung import Luoi, mau as mau_hex

_ix_dau = than.vertex_groups['head'].index
_dinh_dau = [v.co.copy() for v in than.data.vertices if any(g.group == _ix_dau and g.weight > 0.6 for g in v.groups)]
_toc = [o.matrix_world @ v.co for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('toc-') for v in o.data.vertices]
DAU_X = max(abs(c.x) for c in _dinh_dau)
DAU_YT, DAU_YS = min(c.y for c in _dinh_dau), max(c.y for c in _dinh_dau)
DAU_ZD, DAU_ZC = max(c.z for c in _dinh_dau), min(c.z for c in _dinh_dau)
DAU_CY = (DAU_YT + DAU_YS) / 2
# Mu phai trum duoc ca TOC: lay kich thuoc lon hon giua dau va cac kieu toc (phan tren vanh mu).
_toc_tren = [c for c in _toc if c.z > DAU_ZD - 0.09]
MU_RX = max(DAU_X, max((abs(c.x) for c in _toc_tren), default=0)) + 0.012
MU_RY = max((DAU_YS - DAU_YT) / 2, max((abs(c.y - DAU_CY) for c in _toc_tren), default=0)) + 0.012
MU_ZD = max(DAU_ZD, max((c.z for c in _toc), default=0)) + 0.012
_mat = next(o for o in bpy.data.objects if o.name == 'mat')
Z_MAT = sum((_mat.matrix_world @ v.co).z for v in _mat.data.vertices) / len(_mat.data.vertices)
print('DAU', round(DAU_X, 3), round(DAU_YT, 3), round(DAU_YS, 3), round(DAU_ZD, 3), round(DAU_ZC, 3), 'mat', round(Z_MAT, 3), 'mu', round(MU_RX, 3), round(MU_RY, 3), round(MU_ZD, 3))


def gan_mot_xuong(ob, bang):
    """`bang` = ten xuong (moi dinh trong so 1) hoac ham (toa do dinh) -> {ten xuong: trong so}."""
    g = {}
    for v in ob.data.vertices:
        w = {bang: 1.0} if isinstance(bang, str) else bang(v.co)
        for ten, x in w.items():
            if x <= 0:
                continue
            if ten not in g:
                g[ten] = ob.vertex_groups.new(name=ten)
            g[ten].add([v.index], x, 'REPLACE')
    for p_ in ob.data.polygons:
        p_.use_smooth = True
    ob.parent = rig
    ob.modifiers.new('xuong', 'ARMATURE').object = rig
    return ob


# Dep / guoc (dot 4 Phase B3) - goi SAU gan_mot_xuong (goi som hon la NameError, Blender van thoat 0 va xuat tep CU).
de_dep('de-dep', 0.018)
de_dep('de-guoc', 0.03, got=0.03, quai=True)


def vom(L, z_vanh, mau_, rx=None, ry=None, zd=None, hang=5, mui=16, nghieng=0.0):
    """Vom mu: nua e-lip-xoit tu vanh `z_vanh` len dinh. Tra vong vanh (danh sach toa do) de noi vanh / luoi trai."""
    rx, ry, zd = rx or MU_RX, ry or MU_RY, zd or MU_ZD
    vongs = []
    for i in range(hang):
        f = (math.pi / 2) * i / hang
        vongs.append([Vector((rx * math.cos(f) * math.sin(2 * math.pi * k / mui), DAU_CY - ry * math.cos(f) * math.cos(2 * math.pi * k / mui),
                              z_vanh + (zd - z_vanh) * math.sin(f) + nghieng * math.cos(2 * math.pi * k / mui) * math.cos(f))) for k in range(mui)])
    dinh = Vector((0, DAU_CY, zd))
    for i in range(hang - 1):
        for k in range(mui):
            L.mat([vongs[i][k], vongs[i][(k + 1) % mui], vongs[i + 1][(k + 1) % mui], vongs[i + 1][k]], mau_)
    for k in range(mui):
        L.mat([vongs[-1][k], vongs[-1][(k + 1) % mui], dinh], mau_)
    return vongs[0]


def vanh(L, vong, ra, xuong_, mau_, chi_truoc=None):
    """Vanh mu: tu vong `vong` xoe ra `ra` met va ha `xuong_` met. `chi_truoc` = nua goc (rad) quanh chinh giua TRUOC (luoi trai)."""
    n = len(vong)
    ngoai = []
    for k, c in enumerate(vong):
        goc = 2 * math.pi * k / n
        lech = min(goc, 2 * math.pi - goc)
        he = 1.0 if chi_truoc is None else max(0.0, math.cos(lech / chi_truoc * math.pi / 2)) if lech < chi_truoc else 0.0
        h = Vector((c.x, c.y - DAU_CY, 0))
        h = h.normalized() if h.length > 1e-6 else Vector((0, -1, 0))
        ngoai.append(c + h * ra * he + Vector((0, 0, -xuong_ * he)))
    for k in range(n):
        j = (k + 1) % n
        if (ngoai[k] - vong[k]).length < 1e-4 and (ngoai[j] - vong[j]).length < 1e-4:
            continue
        L.mat([vong[k], ngoai[k], ngoai[j], vong[j]], mau_)


def non_la():
    L = Luoi()
    rom, rom_toi = mau_hex('#e6d7a3'), mau_hex('#cdbb84')
    dinh = Vector((0, DAU_CY, MU_ZD + 0.14))
    n, bk, z = 18, 0.24, MU_ZD - 0.035
    v = [Vector((bk * math.sin(2 * math.pi * k / n), DAU_CY - bk * math.cos(2 * math.pi * k / n), z)) for k in range(n)]
    for k in range(n):
        L.mat([v[k], v[(k + 1) % n], dinh], rom if k % 2 else rom_toi)
    # Quai non: dai mong tu hai ben vanh xuong duoi cam.
    for dau in (-1, 1):
        L.dai([Vector((dau * 0.16, DAU_CY, z)), Vector((dau * (DAU_X + 0.01), DAU_CY - 0.01, DAU_ZC + 0.05)), Vector((0, DAU_YT + 0.035, DAU_ZC - 0.012))], 0.012, mau_hex('#7a2d3a'))
    return gan_mot_xuong(L.thanh_doi_tuong('non-la', hai_mat=True), 'head')


def mu_luoi_trai():
    L = Luoi()
    v = vom(L, MU_ZD - 0.085, mau_hex('#ffffff'))
    vanh(L, v, 0.085, 0.012, mau_hex('#d9d9d9'), chi_truoc=1.05)
    return gan_mot_xuong(L.thanh_doi_tuong('mu-luoi-trai', hai_mat=True), 'head')


def mu_tai_beo():
    L = Luoi()
    v = vom(L, MU_ZD - 0.075, mau_hex('#8f8159'))
    vanh(L, v, 0.07, 0.035, mau_hex('#7c6f4b'))
    return gan_mot_xuong(L.thanh_doi_tuong('mu-tai-beo', hai_mat=True), 'head')


def mu_bao_hiem():
    L = Luoi()
    v = vom(L, MU_ZD - 0.115, mau_hex('#ffffff'), rx=MU_RX + 0.028, ry=MU_RY + 0.028, zd=MU_ZD + 0.028, hang=6)
    vanh(L, v, 0.045, 0.006, mau_hex('#2a2d33'), chi_truoc=0.9)
    # Vien duoi + quai cam.
    vanh(L, v, 0.004, 0.012, mau_hex('#2a2d33'))
    for dau in (-1, 1):
        L.dai([Vector((dau * (MU_RX + 0.02), DAU_CY + 0.01, MU_ZD - 0.115)), Vector((dau * (DAU_X + 0.006), DAU_CY - 0.02, DAU_ZC + 0.03)), Vector((0, DAU_YT + 0.03, DAU_ZC - 0.012))], 0.014, mau_hex('#1b1c20'))
    return gan_mot_xuong(L.thanh_doi_tuong('mu-bao-hiem', hai_mat=True), 'head')


def non_coi():
    """NON COI Viet Nam (dot 3 ngay 14/10/2026): vom cao, tron trieng; vanh rong xuoi xuong deu bon phia; nut tron tren dinh; quai cam.
    Mau xanh reu cua non coi bo doi / non coi dan dung."""
    L = Luoi()
    reu, reu_toi = mau_hex('#5f6b3a'), mau_hex('#4e5830')
    # Dot 4 Phase B4: vanh nang 3,5 cm (truoc: MU_ZD - 0.1, xe 0.04 -> mep vanh ngang MAT, che mat khi mu da co theo dau).
    v = vom(L, MU_ZD - 0.075, reu, rx=MU_RX + 0.035, ry=MU_RY + 0.04, zd=MU_ZD + 0.075, hang=7, mui=20)
    vanh(L, v, 0.075, 0.03, reu_toi)
    # Nut dinh (chop thong hoi) + dai vai bo vien vanh trong.
    L.hop((0, DAU_CY, MU_ZD + 0.07), (0.035, 0.035, 0.018), reu_toi)
    vanh(L, v, 0.004, 0.016, mau_hex('#3c4425'))
    for dau in (-1, 1):
        L.dai([Vector((dau * (MU_RX + 0.03), DAU_CY + 0.01, MU_ZD - 0.075)), Vector((dau * (DAU_X + 0.006), DAU_CY - 0.02, DAU_ZC + 0.03)), Vector((0, DAU_YT + 0.03, DAU_ZC - 0.012))], 0.012, mau_hex('#2e3320'))
    return gan_mot_xuong(L.thanh_doi_tuong('non-coi', hai_mat=True), 'head')


def mu_kepi():
    """Mu ke-pi Cong an nhan dan (minh hoa): than mu mau co ua, nep do quanh mu, luoi trai den, cong an hieu o chinh giua truoc."""
    L = Luoi()
    co_ua, do, den, vang = mau_hex('#7f8552'), mau_hex('#b3261e'), mau_hex('#15161a'), mau_hex('#e0b23a')
    n = 18
    zv = MU_ZD - 0.07
    def vong(rx, ry, z, nang=0.0):
        return [Vector((rx * math.sin(2 * math.pi * k / n), DAU_CY - ry * math.cos(2 * math.pi * k / n), z + nang * max(0.0, math.cos(2 * math.pi * k / n)))) for k in range(n)]
    v0, v1 = vong(MU_RX, MU_RY, zv), vong(MU_RX, MU_RY, zv + 0.022)
    v2 = vong(MU_RX + 0.004, MU_RY + 0.004, zv + 0.05)
    v3 = vong(MU_RX + 0.04, MU_RY + 0.04, zv + 0.095, nang=0.03)
    for a, b, m in ((v0, v1, do), (v1, v2, co_ua), (v2, v3, co_ua)):
        for k in range(n):
            L.mat([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]], m)
    tam = Vector((0, DAU_CY, zv + 0.1))
    for k in range(n):
        L.mat([v3[k], v3[(k + 1) % n], tam], co_ua)
    vanh(L, v0, 0.07, 0.022, den, chi_truoc=1.0)
    # Cong an hieu: dia vang, giua do (khong ve chi tiet quoc huy).
    c = Vector((0, DAU_CY - MU_RY - 0.012, zv + 0.062))
    for bk, m, lui in ((0.024, vang, 0.0), (0.012, do, 0.002)):
        L.mat([c + Vector((bk * math.cos(2 * math.pi * k / 10), -lui, bk * math.sin(2 * math.pi * k / 10))) for k in range(10)], m)
    return gan_mot_xuong(L.thanh_doi_tuong('mu-kepi', hai_mat=True), 'head')


for f in (non_la, non_coi, mu_luoi_trai, mu_tai_beo, mu_bao_hiem, mu_kepi):
    f()

# Khau trang / khan che mat: chep chinh cac mat cua KHUON MAT roi day phong - om khit moi khuon mat.
DAU_CO = ('head', 'neck_01')
may_do('khau-trang', lambda tam, ds: all(x in DAU_CO for x in ds) and tam.y < DAU_YT + 0.085 and DAU_ZC - 0.012 < tam.z < Z_MAT - 0.024, 0.007, min_=2, ngan_sach=500)
may_do('khan-che-mat', lambda tam, ds: all(x in DAU_CO + ('spine_03', 'clavicle_l', 'clavicle_r') for x in ds) and Z_CO - 0.035 < tam.z < Z_MAT - 0.022, 0.013, min_=4, ngan_sach=900)


def ba_lo():
    """
    BA LO TREKKING (lam lai dot 3 ngay 14/10/2026). Ban cu la mot hop phang dat sat lung 2,5 cm - ao trekking phong 3,6 cm nen
    LUNG AO DAM XUYEN QUA BA LO, nhat la o ba vai. Ban nay dung tung HANG theo do cao: mat truoc cua ba lo bam DUNG duong cong lung
    tai hang do (+ 5 cm cho ao), than ba lo to hon (36 x 21 x 52 cm), goc bo tron; ngan phu phia sau, nap tren, hai quai om vai.
    """
    L = Luoi()
    xanh, toi, nap = mau_hex('#3f5d3b'), mau_hex('#2c3f2a'), mau_hex('#4b6b45')
    z_d, z_t = xuong['spine_01'].head_local.z - 0.02, xuong['spine_03'].tail_local.z + 0.03
    HANG, MUI, NUA_X, SAU = 8, 16, 0.18, 0.21
    hangs = []
    for i in range(HANG):
        z = z_d + (z_t - z_d) * i / (HANG - 1)
        _, _, ys = mat_cat(z, 0.03)
        # Mat truoc ba lo: lung + ao (3,6 cm) + 1,4 cm; thu nho bon goc tren / duoi cho tron.
        y0 = ys + 0.05
        bo = 0.82 + 0.18 * math.sin(math.pi * i / (HANG - 1))
        vong = []
        for k in range(MUI):
            g = 2 * math.pi * k / MUI
            # Sieu e-lip (mu 4): vuong ma bo tron; nua TRUOC (sin < 0) ep phang sat lung.
            cx, sy = math.cos(g), math.sin(g)
            x = NUA_X * bo * math.copysign(abs(cx) ** 0.5, cx)
            y = y0 + SAU / 2 * bo + (SAU / 2) * bo * math.copysign(abs(sy) ** 0.5, sy)
            vong.append(Vector((x, max(y0, y), z)))
        hangs.append(vong)
    for i in range(HANG - 1):
        for k in range(MUI):
            L.mat([hangs[i][k], hangs[i][(k + 1) % MUI], hangs[i + 1][(k + 1) % MUI], hangs[i + 1][k]], xanh)
    for vong, mau_ in ((hangs[0], toi), (hangs[-1], nap)):
        tam = sum(vong, Vector()) / len(vong)
        for k in range(MUI):
            L.mat([vong[k], vong[(k + 1) % MUI], tam], mau_)
    # Ngan phu phia sau + nap tren.
    _, _, ys_g = mat_cat((z_d + z_t) / 2, 0.06)
    L.hop((0, ys_g + 0.05 + SAU - 0.005, z_d + 0.06), (0.24, 0.045, (z_t - z_d) * 0.42), toi)
    L.hop((0, ys_g + 0.05 + SAU / 2, z_t - 0.005), (NUA_X * 1.6, SAU * 0.9, 0.035), nap)
    z_vai = xuong['clavicle_l'].head_local.z + 0.05
    _, yt, ys = mat_cat((z_d + z_t) / 2, 0.06)
    for dau in (-1, 1):
        x = dau * 0.09
        L.dai([Vector((x, ys + 0.05, z_t - 0.03)), Vector((x, (yt + ys) / 2, z_vai + 0.016)), Vector((x, yt - 0.048, z_vai - 0.1)), Vector((x * 1.25, yt - 0.043, z_d + 0.12)), Vector((x * 1.5, ys + 0.05, z_d + 0.05))], 0.045, toi)
    return gan_mot_xuong(L.thanh_doi_tuong('ba-lo', hai_mat=True), lambda c: {'spine_03': 0.6, 'spine_02': 0.4} if c.z > (z_d + z_t) / 2 else {'spine_02': 0.5, 'spine_01': 0.5})


def may_anh():
    """May anh: hop den + ong kinh, gan vao DAU o ngay truoc mat (luon dung cho du tay o dau) - ban do chi hien khi dang chup."""
    L = Luoi()
    den, xam = mau_hex('#1b1c20'), mau_hex('#5a5d63')
    y = DAU_YT - 0.075
    L.hop((0, y, Z_MAT - 0.04), (0.125, 0.05, 0.08), den)
    L.tru(Vector((0, y - 0.025, Z_MAT)), Vector((0, y - 0.075, Z_MAT)), 0.03, 0.027, xam, canh=10, nap=True)
    L.hop((0.035, y, Z_MAT + 0.04), (0.035, 0.03, 0.012), xam)
    return gan_mot_xuong(L.thanh_doi_tuong('may-anh', hai_mat=True), 'head')


def hoa():
    """Bong hoa (dot 3 ngay 14/10/2026, dong tac "ngam sao" cua nhan vat nu): canh xanh + bong hong / do, gan vao BAN TAY PHAI.
    Ban do chi hien khi dang ngam sao."""
    L = Luoi()
    b = rig.data.bones['hand_r']
    goc = b.tail_local
    huong = (b.tail_local - b.head_local).normalized()
    ngon = goc + huong * 0.05
    dinh = ngon + Vector((0, -0.03, 0.2))
    L.dai([ngon, (ngon + dinh) / 2 + Vector((0, -0.01, 0)), dinh], 0.008, mau_hex('#3f7a35'))
    for k in range(6):
        g = 2 * math.pi * k / 6
        c = dinh + Vector((math.cos(g) * 0.035, math.sin(g) * 0.035, 0.012))
        L.mat([dinh + Vector((0, 0, 0.025)), c + Vector((math.cos(g + 0.6) * 0.02, math.sin(g + 0.6) * 0.02, 0)), c], mau_hex('#e0487a' if k % 2 else '#f06292'))
    L.mat([dinh + Vector((0.02, 0, -0.05)), dinh + Vector((0.05, -0.01, -0.035)), dinh + Vector((0.02, 0, -0.02))], mau_hex('#4f9a42'))
    return gan_mot_xuong(L.thanh_doi_tuong('hoa', hai_mat=True), 'hand_r')


def cskv_phu_hieu():
    """Cap hieu DAI UY Canh sat nhan dan (minh hoa): nen do, MOT vach vang doc cau vai, BON sao vang; that lung den, khoa vang."""
    L = Luoi()
    do, vang, den = mau_hex('#b3261e'), mau_hex('#f0c23c'), mau_hex('#15161a')
    for ben in 'lr':
        b = xuong['clavicle_' + ben]
        a, c = b.head_local, b.tail_local
        huong = (c - a)
        dai_ = huong.length
        huong.normalize()
        ngang = Vector((0, 1, 0))
        len_ = Vector((0, 0, 0.052))
        p0, p1 = a + huong * dai_ * 0.3 + len_, a + huong * dai_ * 1.02 + len_ - Vector((0, 0, 0.012))
        def o(t, lech, cao=0.0):
            return p0 + (p1 - p0) * t + ngang * lech + Vector((0, 0, cao))
        L.mat([o(0, -0.026), o(1, -0.03), o(1, 0.03), o(0, 0.026)], do)
        L.mat([o(0.02, -0.004, 0.002), o(0.98, -0.004, 0.002), o(0.98, 0.004, 0.002), o(0.02, 0.004, 0.002)], vang)
        for i in range(4):
            t = 0.2 + i * 0.2
            for lech in (-0.014,):
                L.mat([o(t - 0.045, lech - 0.007, 0.004), o(t + 0.045, lech - 0.007, 0.004), o(t + 0.045, lech + 0.007, 0.004), o(t - 0.045, lech + 0.007, 0.004)], vang)
    # That lung.
    z = Z_HANG + 0.185
    rx, yt, ys = mat_cat(z)
    cy, ry, n = (yt + ys) / 2, (ys - yt) / 2 + 0.045, 18
    rx += 0.045
    v0 = [Vector((rx * math.sin(2 * math.pi * k / n), cy - ry * math.cos(2 * math.pi * k / n), z - 0.02)) for k in range(n)]
    v1 = [c + Vector((0, 0, 0.04)) for c in v0]
    for k in range(n):
        L.mat([v0[k], v0[(k + 1) % n], v1[(k + 1) % n], v1[k]], den)
    L.mat([Vector((-0.025, cy - ry - 0.004, z - 0.022)), Vector((0.025, cy - ry - 0.004, z - 0.022)), Vector((0.025, cy - ry - 0.004, z + 0.022)), Vector((-0.025, cy - ry - 0.004, z + 0.022))], vang)
    z_vai = xuong['clavicle_l'].head_local.z
    return gan_mot_xuong(L.thanh_doi_tuong('cskv-phu-hieu', hai_mat=True), lambda c: ({'clavicle_l' if c.x > 0 else 'clavicle_r': 0.7, 'spine_03': 0.3} if c.z > z_vai - 0.05 else {'pelvis': 0.5, 'spine_01': 0.5}))


CHU = {'C': ('01110', '10001', '10000', '10000', '10000', '10001', '01110'), 'S': ('01111', '10000', '10000', '01110', '00001', '00001', '11110'),
       'K': ('10001', '10010', '10100', '11000', '10100', '10010', '10001'), 'V': ('10001', '10001', '10001', '10001', '10001', '01010', '00100')}


def cskv_bang_ten():
    """Bang ten "CSKV" tren nguc trai: anh 64 x 24 diem anh ve bang phong chu diem 5 x 7 (nhung trong tep, khong tai ngoai)."""
    R, C_, TL = 64, 24, 2
    px = [[(0.06, 0.2, 0.5, 1.0)] * R for _ in range(C_)]
    x0 = (R - (4 * 5 + 3) * TL) // 2
    for i, ch in enumerate('CSKV'):
        for hang, dong in enumerate(CHU[ch]):
            for cot, bit in enumerate(dong):
                if bit == '1':
                    for dy in range(TL):
                        for dx in range(TL):
                            px[C_ - 1 - (5 + hang * TL + dy)][x0 + (i * 6 + cot) * TL + dx] = (1.0, 1.0, 1.0, 1.0)
    anh = bpy.data.images.new('cskv', R, C_)
    anh.pixels = [k for dong in px for p_ in dong for k in p_]
    anh.pack()
    me = bpy.data.meshes.new('cskv-bang-ten')
    ob = bpy.data.objects.new('cskv-bang-ten', me)
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    z = xuong['spine_03'].head_local.z + 0.085
    _, yt, _ = mat_cat(z, 0.03)
    y = yt - 0.044
    # Nguc TRAI cua nhan vat = +X (nhan vat nhin ve -Y). Nhin tu truoc mat, chu phai doc xuoi: mep trai cua anh nam o +X.
    goc = [(0.115, y, z), (0.045, y, z), (0.045, y, z + 0.027), (0.115, y, z + 0.027)]
    f = bm.faces.new([bm.verts.new(c) for c in goc])
    for lp, t in zip(f.loops, ((1, 0), (0, 0), (0, 1), (1, 1))):
        lp[uv].uv = t
    bm.to_mesh(me)
    bm.free()
    vl = vat_lieu_tron('cskv-bang-ten')
    nut = vl.node_tree.nodes.new('ShaderNodeTexImage')
    nut.image = anh
    nut.interpolation = 'Closest'
    vl.node_tree.links.new(nut.outputs['Color'], vl.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    me.materials.append(vl)
    return gan_mot_xuong(ob, 'spine_03')


for f in (ba_lo, may_anh, hoa, cskv_phu_hieu, cskv_bang_ten):
    f()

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
# Toc, long may, long mi: 256 la du (ban do con nhan mau toc len tren); giay, mat 512. Do 13/10 (dot 2): bay kieu toc de nguyen co
# lam tep phinh tu 1,5 len 4,9 MB.
for im in bpy.data.images:
    if im.size[0] == 0:
        continue
    ten_anh = im.name.lower()
    tran = 1024 if im in anh_than else 256 if any(k in ten_anh for k in ('short', 'long', 'bob', 'braid', 'ponytail', 'afro', 'eyebrow', 'eyelash')) else 512
    print('ANH', im.name, tuple(im.size), '->', tran)
    if im.size[0] > tran:
        im.scale(tran, int(tran * im.size[1] / im.size[0]))
        # GIU ban da thu nho trong tep .blend: khong dong goi thi lan ket xuat anh xem thu (Cycles) nap lai anh goc tu dia va tep xuat
        # mang nguyen anh 2048 (do 13/10 dot 2: ban co anh xem thu nang 4,3 MB, ban khong co chi 2,3 MB).
        im.pack()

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


# KHEP CHAN (dot 3 ngay 14/10/2026): tu the nghi cua khung xuong de hai dui mo nen nguoi dung / di dang chan chu A. Moi tu the di /
# dung khep moi dui vao trong `KHEP` rad (ban chan gan nhau them ~2 x 5 cm).
KHEP = 0.06


def buoc(t, bien_chan, bien_tay, gap_goi, khuyu, nga=0.0):
    ra = {}
    s = math.sin(t)
    for ben, dau in (('l', 1), ('r', -1)):
        pha = t if dau == 1 else t + math.pi
        xoay(ra, 'thigh_' + ben, [('Y', dau * KHEP), ('X', -dau * bien_chan * s)])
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


NGON = ('index', 'middle', 'ring', 'pinky')


def _xuong_co(ten):
    return ten in rig.data.bones


def nam_tay(ra, ben, muc=1.0):
    """
    BAN TAY NAM (dot 3 ngay 14/10/2026): truoc day tu the ngoi chi dat canh tay - bon ngon xoe thang nen cam tay lai / vo lang ma
    "bung 5 ngon" (nguoi dung bao). Moi dot ngon gap quanh TRUC KHOP NGON = duong ngang qua cac khop goc ngon (tu goc ngon ut toi goc
    ngon tro) - khong doan truc rieng cua xuong. Chieu gap chon theo phia NGON CAI (gap ve phia long ban tay).
    """
    if not all(_xuong_co(f + '_01_' + ben) for f in NGON):
        return
    truc = (rig.data.bones['index_01_' + ben].head_local - rig.data.bones['pinky_01_' + ben].head_local).normalized()
    cai = rig.data.bones['thumb_03_' + ben].tail_local if _xuong_co('thumb_03_' + ben) else rig.data.bones['hand_' + ben].tail_local
    goc_doan = (0.95, 1.15, 0.85)
    for f in NGON:
        for k, g in enumerate(goc_doan):
            ten = '%s_0%d_%s' % (f, k + 1, ben)
            if not _xuong_co(ten):
                continue
            b = rig.data.bones[ten]
            d = b.head_local
            # Chieu gap: thu ca hai dau, lay dau dua dau ngon GAN ngon cai hon.
            dau_ngon = rig.data.bones['%s_03_%s' % (f, ben)].tail_local if _xuong_co('%s_03_%s' % (f, ben)) else b.tail_local
            kc = lambda s_: ((Matrix.Rotation(s_ * 0.8, 3, truc) @ (dau_ngon - d)) + d - cai).length
            s_ = 1 if kc(1) < kc(-1) else -1
            xoay(ra, ten, [(truc, s_ * g * muc)])
    # Ngon cai khep vao om lay tay cam.
    for k in (2, 3):
        ten = 'thumb_0%d_%s' % (k, ben)
        if not _xuong_co(ten):
            continue
        b = rig.data.bones[ten]
        tro = rig.data.bones['index_02_' + ben].head_local
        tr = (b.tail_local - b.head_local).cross(tro - b.head_local)
        if tr.length < 1e-6:
            continue
        xoay(ra, ten, [(tr.normalized(), 0.45 * muc)])


def ngoi(t):
    """Ngoi tren yen / ghe: dui dua ra truoc gan ngang, cang chan tha xuong, lung hoi nga truoc. TAY va CHAN duoc ban do dat lai bang
    IK theo moc cua tung xe (tay lai, cho de chan - `tools/blender/xe.py`); tu the o day la diem xuat phat khi xe khong co moc."""
    ra = {}
    for ben, dau in (('l', 1), ('r', -1)):
        xoay(ra, 'thigh_' + ben, [('X', -1.25), ('Y', dau * 0.1)])
        xoay(ra, 'calf_' + ben, [('X', 1.3)])
        xoay_tay(ra, ben, vung=-0.95, khuyu=0.35)
        nam_tay(ra, ben)
    xoay(ra, 'spine_01', [('X', -0.1 + 0.01 * math.sin(t))])
    return ra


def _co_chan_thap():
    """Do cao (he khung xuong) cua co chan THAP HON trong tu the dang dat."""
    bpy.context.view_layer.update()
    return min(rig.pose.bones['foot_l'].head.z, rig.pose.bones['foot_r'].head.z)


def tao_hanh_dong(ten, so_khung, ham):
    """
    `ham(t)` tra ve {xuong: quaternion}. Dot 9 Q2 (Z29): khoa `_dat` = BAM CHAN XUONG DAT - sau khi dat tu the, ha xuong chau (dich
    vi tri goc khung xuong) dung bang doan co chan thap hon da nhac len so voi tu the nghi: tan vo / nhun goi / da chan khong con lo
    lung tren khong (truoc day goi gap thi hai ban chan nhac khoi mat dat).
    """
    hd = bpy.data.actions.new(ten)
    rig.animation_data_create()
    rig.animation_data.action = hd
    chau = rig.pose.bones['pelvis']
    chau.location = (0, 0, 0)
    for pb in rig.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = (1, 0, 0, 0)
    dat0 = _co_chan_thap()
    m_chau = rig.data.bones['pelvis'].matrix_local.to_3x3().inverted()
    for k in range(so_khung + 1):
        tu_the = ham(2 * math.pi * k / so_khung)
        dat = tu_the.pop('_dat', False)
        for x, q in tu_the.items():
            pb = rig.pose.bones[x]
            pb.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = q
            pb.keyframe_insert('rotation_quaternion', frame=k + 1)
        if dat:
            chau.location = (0, 0, 0)
            ha = _co_chan_thap() - dat0
            chau.location = m_chau @ Vector((0, 0, -ha))
            chau.keyframe_insert('location', frame=k + 1)
    tr = rig.animation_data.nla_tracks.new()
    tr.name = ten
    tr.strips.new(ten, 1, hd)
    rig.animation_data.action = None
    chau.location = (0, 0, 0)
    for pb in rig.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0)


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


def lau_mo_hoi(t):
    # Dot 4 Phase A7 (Nang gat): tay phai dua len tran, vuot ngang tran hai luot roi ha xuong; dau hoi cui, vai so xuong (met).
    ra = dung_yen(t)
    k = math.sin(min(math.pi, t * 1.05)) ** 0.5 if t < math.pi / 1.05 else 0.0
    vuot = math.sin(t * 5.2) * k
    xoay_tay(ra, 'r', vung=-1.7 * k, khuyu=0.1 + 2.35 * k, xoay_trong=(0.15 + 0.45 * vuot) * k, nang=0.25 * vuot)
    xoay(ra, 'head', [('X', 0.2 * k), ('Y', -0.08 * vuot)])
    xoay(ra, 'spine_03', [('X', 0.08 * k)])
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



# ---- HOAT ANH MOI (dot 2 ngay 13/10/2026, Phase 4): chup anh (Checkin), chay bo, vuot lan can, dung nghiem + chao (Canh sat khu vuc),
# tho doc sau khi chay lau, bay (goc nhin "Bay tu do": hai tay vuon ve truoc).
def muot(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def chup_anh(t):
    """Dua may anh len ngang mat (25% dau), giu (50%), ha xuong (25% cuoi). Phat MOT luot."""
    ra = dung_yen(0.0)
    tt = t / (2 * math.pi)
    k = muot(tt / 0.25) * muot((1 - tt) / 0.25)
    for ben in 'lr':
        xoay_tay(ra, ben, vung=-1.2 * k, khuyu=0.07 + 2.0 * k, xoay_trong=0.5 * k)
    return ra


def nghiem(t):
    ra = buoc(0.0, 0, 0, 0, 0.0)
    for ben in 'lr':
        xoay_tay(ra, ben, khuyu=0.02, ra_ngoai=0.035)
    xoay(ra, 'spine_02', [('X', 0.02 + 0.008 * math.sin(t))])
    return ra


def chao(t):
    """Chao dieu lenh: tay phai dua len ngang thai duong, giu, ha xuong."""
    ra = nghiem(t)
    k = muot(nhip(t) * 2.2)
    xoay_tay(ra, 'r', vung=-1.5 * k, khuyu=0.02 + 2.3 * k, xoay_trong=-0.55 * k, nang=0.5 * k)
    return ra


def leo_rao(t):
    """Vuot lan can: hai tay chong xuong thanh ngang phia truoc, co hai chan len (ban do dua ca nguoi qua theo mot cung)."""
    ra = {}
    k = nhip(t)
    for ben, dau in (('l', 1), ('r', -1)):
        xoay_tay(ra, ben, vung=-0.95 * k, khuyu=0.07 + 0.45 * k, ra_ngoai=0.07 + 0.1 * k)
        xoay(ra, 'thigh_' + ben, [('X', -(1.45 if dau == 1 else 1.15) * k), ('Y', dau * 0.15 * k)])
        xoay(ra, 'calf_' + ben, [('X', 1.55 * k)])
    xoay(ra, 'spine_01', [('X', -0.38 * k)])
    return ra


def tho_doc(t):
    """Tho hon hen: khom lung, hai tay chong dui, vai nhap nho nhanh."""
    ra = {}
    for ben in 'lr':
        xoay(ra, 'thigh_' + ben, [('X', -0.3)])
        xoay(ra, 'calf_' + ben, [('X', 0.42)])
        xoay_tay(ra, ben, vung=-0.2, khuyu=0.2, ra_ngoai=0.1)
    xoay(ra, 'spine_01', [('X', -0.62 - 0.04 * math.sin(2 * t))])
    xoay(ra, 'spine_03', [('X', -0.12 - 0.07 * math.sin(2 * t))])
    xoay(ra, 'head', [('X', 0.22)])
    return ra


def bay(t):
    ra = {}
    for ben, dau in (('l', 1), ('r', -1)):
        xoay_tay(ra, ben, vung=-2.85 + 0.04 * math.sin(t + dau), khuyu=0.06, ra_ngoai=0.1)
        xoay(ra, 'thigh_' + ben, [('X', 0.08 * math.sin(t * 2 + dau))])
        xoay(ra, 'calf_' + ben, [('X', 0.1 + 0.06 * math.sin(t * 2 + dau))])
    xoay(ra, 'head', [('X', 0.5)])
    return ra


# ---- DOT 3 ngay 14/10/2026, Phase 5: HOAT ANH DONG TAC + CU CHI TRO CHUYEN. Tu the cho trong he THAN NGUOI DUNG; ban do xoay ca
# than khi can (truon: up sap; ngam sao: nam ngua; thien: ha chau xuong dat). Moi ham nhan t trong [0, 2 pi).
def truon(t):
    """Nam truon: hai tay luan phien vuon qua dau (than up sap thi la vuon ve truoc) roi keo ve; chan dap day so le."""
    ra = {}
    for ben, dau in (('l', 1), ('r', -1)):
        pha = t if dau == 1 else t + math.pi
        xoay_tay(ra, ben, vung=-2.55 - 0.45 * math.sin(pha), khuyu=0.45 + 0.55 * max(0.0, math.cos(pha)), nang=0.25)
        xoay(ra, 'thigh_' + ben, [('Y', dau * 0.12), ('X', -0.25 - 0.35 * math.sin(pha))])
        xoay(ra, 'calf_' + ben, [('X', 0.35 + 0.55 * max(0.0, math.sin(pha)))])
    xoay(ra, 'head', [('X', -0.55)])
    xoay(ra, 'spine_02', [('Z', 0.06 * math.sin(t))])
    return ra


def bo(t):
    """
    BO bang tay va goi (dot 8 P4, Y7): TAY CHAN DOI phoi hop nhu nguoi that - tay trai cung pha voi goi PHAI (va nguoc lai). Than do
    ban do nga ve truoc ~80 do (src: `datThan` tu the 'bo'): dui chuc xuong dat, cang chan nam sat dat; canh tay chong thang xuong;
    chi dang buoc ve truoc thi khuyu / goi hoi nhac len. Dau ngang len nhin phia truoc.
    """
    ra = {}
    for ben, dau in (('l', 1), ('r', -1)):
        pha_tay = t if dau == 1 else t + math.pi
        pha_chan = t + math.pi if dau == 1 else t       # chan doi dien cung pha voi tay
        nhac_tay = max(0.0, math.sin(pha_tay))
        nhac_chan = max(0.0, math.sin(pha_chan))
        xoay_tay(ra, ben, vung=-1.45 - 0.28 * math.cos(pha_tay), khuyu=0.12 + 0.5 * nhac_tay, nang=0.12, ra_ngoai=0.1)
        xoay(ra, 'thigh_' + ben, [('Y', dau * 0.1), ('X', -1.45 + 0.3 * math.cos(pha_chan) - 0.15 * nhac_chan)])
        xoay(ra, 'calf_' + ben, [('X', 1.5 + 0.25 * nhac_chan)])
        xoay(ra, 'foot_' + ben, [('X', 0.5)])
    xoay(ra, 'spine_02', [('Z', 0.07 * math.sin(t)), ('X', 0.05)])
    xoay(ra, 'neck_01', [('X', -0.45)])
    xoay(ra, 'head', [('X', -0.55)])
    return ra


def truon_khuyu(t):
    """
    TRUON (dot 8 P4, Y7 - thay ban "giong boi"): nam sap, chong KHUYU TAY va dap GOI so le - khuyu trai keo ve cung luc goi PHAI
    co len ben suon (dang truon cua bo doi); dau ngang, than sat dat.
    """
    ra = {}
    for ben, dau in (('l', 1), ('r', -1)):
        pha = t if dau == 1 else t + math.pi
        xoay_tay(ra, ben, vung=-2.3 - 0.35 * math.sin(pha), khuyu=1.6 - 0.4 * math.sin(pha), nang=0.55, ra_ngoai=0.15)
        co = max(0.0, math.sin(pha + math.pi))
        xoay(ra, 'thigh_' + ben, [('Y', dau * (0.25 + 0.7 * co)), ('X', -0.15 - 0.5 * co)])
        xoay(ra, 'calf_' + ben, [('X', 0.3 + 0.9 * co)])
    xoay(ra, 'spine_02', [('Z', 0.1 * math.sin(t))])
    xoay(ra, 'neck_01', [('X', -0.35)])
    xoay(ra, 'head', [('X', -0.45)])
    return ra


def nam(t):
    """NAM nghi (dot 8 P4, Y7): nam sap thu gian, mot tay ke duoi dau, chan duoi thang hoi so le, nguc tho nhe."""
    ra = {}
    tho = 0.03 * math.sin(t)
    xoay_tay(ra, 'l', vung=-2.6, khuyu=2.0, nang=0.9, ra_ngoai=0.2)
    xoay_tay(ra, 'r', vung=-0.2, khuyu=0.3, nang=0.25)
    xoay(ra, 'thigh_l', [('Y', 0.12), ('X', -0.05)])
    xoay(ra, 'thigh_r', [('Y', -0.18), ('X', -0.25)])
    xoay(ra, 'calf_r', [('X', 0.4)])
    xoay(ra, 'spine_02', [('X', tho)])
    xoay(ra, 'head', [('Y', 0.9), ('X', -0.1)])
    return ra


def lan(t):
    """
    LAN (dot 8 P4, Y7): boi duoi nuoc kieu ech - hai tay cung vuon thang ve truoc roi quat rong sang hai ben ve hong, chan co lai roi
    dap ra (nhip lech nua pha voi tay); dau thang theo than.
    """
    ra = {}
    k = (math.sin(t) + 1) / 2
    k2 = (math.sin(t - math.pi / 2) + 1) / 2
    for ben, dau in (('l', 1), ('r', -1)):
        xoay_tay(ra, ben, vung=-2.9 + 1.6 * k, khuyu=0.15 + 0.9 * k * (1 - k) * 4 * 0.5, nang=0.2 + 1.2 * k, ra_ngoai=0.1)
        xoay(ra, 'thigh_' + ben, [('Y', dau * (0.1 + 0.45 * k2)), ('X', -0.9 * k2)])
        xoay(ra, 'calf_' + ben, [('X', 1.6 * k2)])
        xoay(ra, 'foot_' + ben, [('X', 0.7)])
    xoay(ra, 'head', [('X', 0.15)])
    return ra


def nhay(t):
    """Nhay CO CHAN (mot luot): khuyu goi lay da -> bat len, co hai goi sat nguc, tay vung len -> duoi chan cham dat."""
    tt = t / (2 * math.pi)
    ra = dung_yen(0.0)
    lay = muot(tt / 0.2) * (1 - muot((tt - 0.2) / 0.1))
    co = muot((tt - 0.25) / 0.2) * (1 - muot((tt - 0.7) / 0.2))
    for ben, dau in (('l', 1), ('r', -1)):
        xoay(ra, 'thigh_' + ben, [('Y', dau * KHEP), ('X', -0.5 * lay - 1.25 * co)])
        xoay(ra, 'calf_' + ben, [('X', 0.9 * lay + 1.9 * co)])
        xoay_tay(ra, ben, vung=0.5 * lay - 1.6 * co, khuyu=0.2 + 0.9 * co, nang=0.2 * co)
    xoay(ra, 'spine_01', [('X', 0.25 * lay + 0.2 * co)])
    return ra


def vuot(t):
    """Lay da vuot chuong ngai (mot luot): buoc dai, tay trai chong xuong vat can, hai chan co gon sang mot ben roi duoi ra dap."""
    tt = t / (2 * math.pi)
    ra = dung_yen(0.0)
    da = muot(tt / 0.25) * (1 - muot((tt - 0.3) / 0.1))
    bay_ = muot((tt - 0.3) / 0.15) * (1 - muot((tt - 0.75) / 0.2))
    xoay(ra, 'thigh_l', [('X', 0.55 * da - 1.3 * bay_), ('Y', 0.5 * bay_)])
    xoay(ra, 'thigh_r', [('X', -0.6 * da - 1.1 * bay_), ('Y', 0.45 * bay_)])
    for ben in 'lr':
        xoay(ra, 'calf_' + ben, [('X', 0.5 * da + 1.7 * bay_)])
    xoay_tay(ra, 'l', vung=-1.1 * da - 0.4 * bay_, khuyu=0.2, nang=0.35 * bay_)
    xoay_tay(ra, 'r', vung=-1.4 * bay_ + 0.4 * da, khuyu=0.5, nang=0.9 * bay_)
    xoay(ra, 'spine_01', [('X', 0.3 * da + 0.35 * bay_), ('Z', -0.25 * bay_)])
    return ra


def treo_du(t):
    """Treo duoi du: hai tay gio cao nam day du, chan bung nhe, lac theo gio."""
    ra = {}
    for ben, dau in (('l', 1), ('r', -1)):
        xoay_tay(ra, ben, vung=-0.45, nang=2.45, khuyu=0.75 + 0.05 * math.sin(t))
        xoay(ra, 'thigh_' + ben, [('Y', dau * KHEP), ('X', -0.18 + 0.06 * math.sin(t + dau))])
        xoay(ra, 'calf_' + ben, [('X', 0.25 + 0.08 * math.sin(t + dau))])
    xoay(ra, 'head', [('X', 0.25)])
    return ra


def ngam_sao_nam(t):
    """Ngam sao (NAM): nam ngua, hai tay gac duoi dau, mot chan co len, chan kia gac co chan len dau goi do."""
    ra = {}
    for ben in 'lr':
        xoay_tay(ra, ben, nang=2.75, vung=-0.35, khuyu=2.45, xoay_trong=0.35)
    xoay(ra, 'thigh_l', [('X', -0.95)])
    xoay(ra, 'calf_l', [('X', 1.75)])
    xoay(ra, 'thigh_r', [('X', -0.75), ('Y', 0.55)])
    xoay(ra, 'calf_r', [('X', 0.55)])
    xoay(ra, 'foot_r', [('X', 0.06 * math.sin(t * 2))])
    xoay(ra, 'spine_02', [('X', 0.012 * math.sin(t))])
    xoay(ra, 'head', [('X', 0.35)])
    return ra


def ngam_sao_nu(t):
    """Ngam sao (NU): nam ngua, tay trai gac duoi dau, tay phai cam hoa dua len truoc mat ngam, hai chan bat cheo."""
    ra = {}
    xoay_tay(ra, 'l', nang=2.75, vung=-0.35, khuyu=2.45, xoay_trong=0.35)
    xoay_tay(ra, 'r', vung=-1.35 + 0.04 * math.sin(t), khuyu=1.1, xoay_trong=0.45)
    xoay(ra, 'thigh_l', [('Y', -0.12), ('X', -0.08)])
    xoay(ra, 'thigh_r', [('Y', 0.16), ('X', -0.12)])
    xoay(ra, 'calf_l', [('X', 0.08)])
    xoay(ra, 'calf_r', [('X', 0.1)])
    xoay(ra, 'spine_02', [('X', 0.012 * math.sin(t))])
    xoay(ra, 'head', [('X', 0.3), ('Z', -0.12)])
    return ra


# ---- CHUYEN TIEP (dot 9 Q2, Z29): nam ngua / ngoi thien khong con "do ap". Moc pha + goc dui / goi la HOP DONG voi
# `src/loi/dong-tac.ts` (MOC_NGAM_SAO, MOC_THIEN, chanGap(1.4, 2.2)) - tro choi tua hoat anh theo pha va dich THAN theo cung hinh hoc.
CHUYEN_NGAM_SAO = (0.3, 0.6)
CHUYEN_THIEN = 0.4


def _xom():
    """Ngoi xom: dui gap 1,4 rad, goi 2,2 rad, ban chan phang; lung chui ve truoc, hai tay voi ra sau xuong dat."""
    ra = {}
    for ben, dau in (('l', 1), ('r', -1)):
        xoay(ra, 'thigh_' + ben, [('Y', dau * 0.12), ('X', -1.4)])
        xoay(ra, 'calf_' + ben, [('X', 2.2)])
        xoay(ra, 'foot_' + ben, [('X', -0.8)])
        xoay_tay(ra, ben, vung=0.85, khuyu=0.2, nang=0.18)
    xoay(ra, 'spine_01', [('X', -0.35)])
    xoay(ra, 'head', [('X', 0.12)])
    return ra


def _ngoi_duoi():
    """Ngoi duoi chan, hai tay chong ra sau: dui ngang 1,5 rad, goi thang, lung nga nhe."""
    ra = {}
    for ben, dau in (('l', 1), ('r', -1)):
        xoay(ra, 'thigh_' + ben, [('Y', dau * KHEP), ('X', -1.5)])
        xoay(ra, 'calf_' + ben, [('X', 0.05)])
        xoay_tay(ra, ben, vung=0.8, khuyu=0.06, nang=0.22)
    xoay(ra, 'spine_01', [('X', 0.22)])
    xoay(ra, 'head', [('X', 0.05)])
    return ra


def ngam_sao_vao(t):
    """Dung -> ngoi xom chong tay -> ha eo ngoi duoi chan -> nga lung nam ngua (tu the dau cua `ngam-sao`)."""
    tt = t / (2 * math.pi)
    a, b = CHUYEN_NGAM_SAO
    if tt <= a:
        return tron_tu_the(dung_yen(0.0), _xom(), muot(tt / a))
    if tt <= b:
        return tron_tu_the(_xom(), _ngoi_duoi(), muot((tt - a) / (b - a)))
    cuoi = ngam_sao_nu(0.0) if NU else ngam_sao_nam(0.0)
    return tron_tu_the(_ngoi_duoi(), cuoi, muot((tt - b) / (1 - b)))


def thien_vao(t):
    """Dung -> ngoi xom -> ha mong, bat cheo chan, dat tay len goi (tu the dau cua `thien`)."""
    tt = t / (2 * math.pi)
    a = CHUYEN_THIEN
    if tt <= a:
        return tron_tu_the(dung_yen(0.0), _xom(), muot(tt / a))
    return tron_tu_the(_xom(), thien(0.0), muot((tt - a) / (1 - a)))


def tron_tu_the(a, b, k):
    """Noi suy hai tu the (slerp tung xuong; xuong chi co o mot ben thi ben kia la tu the nghi)."""
    ra = {}
    for x in set(a) | set(b):
        if x.startswith('_'):
            continue
        ra[x] = a.get(x, Quaternion()).slerp(b.get(x, Quaternion()), k)
    if a.get('_dat') or b.get('_dat'):
        ra['_dat'] = True
    return ra


def chuoi_doan(t, cac_doan, chuyen=0.12):
    """
    Bai lien hoan (dot 9 Q2): chia mot vong thanh cac DOAN deu nhau, moi doan la ham `f(u)` (u = 0..1 trong doan); cuoi moi doan
    `chuyen` (ti le) noi mem sang dau doan ke - doan cuoi noi ve doan dau nen vong lap kin.
    """
    n = len(cac_doan)
    x = (t / (2 * math.pi)) % 1.0 * n
    i = min(n - 1, int(x))
    u = x - i
    nay = cac_doan[i](u)
    if u > 1 - chuyen:
        return tron_tu_the(nay, cac_doan[(i + 1) % n](0.0), muot((u - (1 - chuyen)) / chuyen))
    return nay


def _tan(ra, sau=1.0):
    """Tan trung binh: hai dui dang ngang, goi gap (ban chan bam dat nho `_dat`)."""
    for ben, dau in (('l', 1), ('r', -1)):
        xoay(ra, 'thigh_' + ben, [('Y', -dau * 0.42 * sau), ('X', -0.55 * sau)])
        xoay(ra, 'calf_' + ben, [('X', 0.85 * sau)])
        xoay(ra, 'foot_' + ben, [('X', -0.3 * sau)])
    ra['_dat'] = True


def _quyen_hong(ra, ben):
    xoay_tay(ra, ben, vung=0.45, khuyu=1.85, xoay_trong=0.1)
    nam_tay(ra, ben)


def vo(t):
    """
    MUA VO (lam lai dot 9 Q2, Z29): bai lien hoan 4 giay - thu the (tan, quyen o hong) -> dam thang phai, trai -> do tren + da thang
    chan phai (co goi, bat thang, thu ve) -> chem tay trai sang ngang -> da chan trai -> thu the, om quyen chao. Ban chan bam dat.
    """
    def thu_the(u):
        ra = {}
        _tan(ra)
        for b in 'lr':
            _quyen_hong(ra, b)
        xoay(ra, 'spine_01', [('X', 0.06)])
        xoay(ra, 'spine_02', [('X', 0.02 * math.sin(u * 2 * math.pi))])
        return ra

    def dam(u):
        # Hai cu dam: phai roi trai, moi cu bat ra nhanh (muot^0,5) va thu ve.
        ra = {}
        _tan(ra)
        ben, dau = (('r', -1) if u < 0.5 else ('l', 1))
        k = math.sin(math.pi * ((u * 2) % 1.0)) ** 0.6
        khac = 'l' if ben == 'r' else 'r'
        xoay_tay(ra, ben, vung=-1.5 * k + 0.45 * (1 - k), khuyu=0.08 + 1.77 * (1 - k), xoay_trong=0.25 * k)
        nam_tay(ra, ben)
        _quyen_hong(ra, khac)
        xoay(ra, 'spine_02', [('Z', dau * 0.28 * k)])
        xoay(ra, 'spine_01', [('X', 0.06)])
        return ra

    def da(ben, dau, tay_do):
        def f(u):
            ra = {}
            tru = 'l' if ben == 'r' else 'r'
            # Chan tru hoi chun; chan da: co goi (0-0,35) -> bat thang (0,35-0,6) -> co lai -> ha (0,8-1).
            co = muot(u / 0.3) * (1 - muot((u - 0.8) / 0.2))
            bat = muot((u - 0.3) / 0.12) * (1 - muot((u - 0.6) / 0.15))
            xoay(ra, 'thigh_' + tru, [('Y', dau * KHEP), ('X', -0.2)])
            xoay(ra, 'calf_' + tru, [('X', 0.35)])
            xoay(ra, 'foot_' + tru, [('X', -0.15)])
            xoay(ra, 'thigh_' + ben, [('Y', -dau * KHEP), ('X', -1.55 * co)])
            xoay(ra, 'calf_' + ben, [('X', 2.1 * co * (1 - bat) + 0.08 * bat)])
            xoay(ra, 'foot_' + ben, [('X', 0.55 * bat)])
            xoay(ra, 'spine_01', [('X', 0.16 * co)])
            for b in 'lr':
                xoay_tay(ra, b, vung=-0.95, khuyu=1.85, xoay_trong=0.35)
                nam_tay(ra, b)
            if tay_do:
                # Do tren: cang tay phai nang ngang tran.
                xoay_tay(ra, 'r', vung=-2.3 * co, khuyu=1.25, nang=0.25, xoay_trong=0.5)
            ra['_dat'] = True
            return ra
        return f

    def chem(u):
        ra = {}
        _tan(ra)
        k = math.sin(math.pi * u) ** 0.7
        xoay_tay(ra, 'l', nang=1.45 * k, vung=-0.3 * k + 0.45 * (1 - k), khuyu=0.15 + 1.7 * (1 - k))
        _quyen_hong(ra, 'r')
        xoay(ra, 'spine_02', [('Z', 0.35 * k)])
        xoay(ra, 'head', [('Z', 0.45 * k)])
        return ra

    def chao(u):
        # Thu chan dung thang, om quyen truoc nguc, cui dau chao roi ve tan.
        ra = {}
        k = math.sin(math.pi * u)
        for ben, dau in (('l', 1), ('r', -1)):
            xoay(ra, 'thigh_' + ben, [('Y', dau * KHEP)])
            xoay_tay(ra, ben, vung=-1.05, khuyu=1.6, xoay_trong=0.55)
        nam_tay(ra, 'r')
        xoay(ra, 'spine_01', [('X', -0.18 * k)])
        xoay(ra, 'head', [('X', 0.2 * k)])
        ra['_dat'] = True
        return ra

    return chuoi_doan(t, [thu_the, dam, da('r', -1, True), chem, da('l', 1, False), chao], chuyen=0.18)


def nhay_mua(t):
    """
    NHAY HIEN DAI (lam lai dot 9 Q2, Z29): 4 doan x 2 phach (120 nhip/phut): buoc cham ngang + vo tay -> song tay qua dau, lac hong
    -> co goi luan phien (running man) tay vung gap -> dap phach: khoanh tay roi bung ra, gat dau. Goi nhun, ban chan bam dat.
    """
    def nhun(ra, k):
        for ben in 'lr':
            xoay(ra, 'calf_' + ben, [('X', 0.35 * k)])
            xoay(ra, 'foot_' + ben, [('X', -0.12 * k)])

    def buoc_cham(u):
        ra = {}
        p = 2 * math.pi * u * 2
        s_ = math.sin(p)
        for ben, dau in (('l', 1), ('r', -1)):
            mo = max(0.0, dau * s_)
            xoay(ra, 'thigh_' + ben, [('Y', dau * (KHEP + 0.28 * mo)), ('X', -0.18 * mo)])
            xoay(ra, 'calf_' + ben, [('X', 0.25 + 0.3 * mo)])
            vo_tay = max(0.0, math.cos(p * 2)) ** 3
            xoay_tay(ra, ben, vung=-0.9 - 0.25 * vo_tay, khuyu=1.25 + 0.2 * vo_tay, xoay_trong=0.35 + 0.35 * vo_tay)
        xoay(ra, 'spine_01', [('Z', -0.12 * s_)])
        xoay(ra, 'head', [('X', 0.1 * abs(math.sin(p * 2)))])
        ra['_dat'] = True
        return ra

    def song_tay(u):
        ra = {}
        p = 2 * math.pi * u * 2
        for ben, dau in (('l', 1), ('r', -1)):
            pha = p + (0 if dau == 1 else math.pi)
            xoay(ra, 'thigh_' + ben, [('Y', dau * KHEP * 2), ('X', -0.12)])
            xoay_tay(ra, ben, nang=2.0 + 0.7 * math.sin(pha), vung=-0.3, khuyu=0.25 + 0.6 * (0.5 + 0.5 * math.cos(pha)))
        nhun(ra, 0.5 + 0.5 * math.cos(p * 2))
        xoay(ra, 'spine_01', [('Y', 0.18 * math.sin(p)), ('Z', 0.16 * math.sin(p))])
        xoay(ra, 'spine_03', [('Z', -0.1 * math.sin(p))])
        ra['_dat'] = True
        return ra

    def chay_tai_cho(u):
        ra = {}
        p = 2 * math.pi * u * 2
        for ben, dau in (('l', 1), ('r', -1)):
            len_ = max(0.0, dau * math.sin(p))
            xoay(ra, 'thigh_' + ben, [('Y', dau * KHEP), ('X', -1.05 * len_)])
            xoay(ra, 'calf_' + ben, [('X', 0.15 + 1.25 * len_)])
            xoay_tay(ra, ben, vung=dau * 0.75 * math.sin(p), khuyu=1.45)
        xoay(ra, 'spine_01', [('X', -0.08)])
        xoay(ra, 'head', [('X', 0.08 * math.sin(p * 2))])
        ra['_dat'] = True
        return ra

    def dap_phach(u):
        ra = {}
        k = muot(u / 0.35) * (1 - muot((u - 0.6) / 0.3))
        bung = muot((u - 0.35) / 0.15) * (1 - muot((u - 0.75) / 0.2))
        for ben, dau in (('l', 1), ('r', -1)):
            xoay(ra, 'thigh_' + ben, [('Y', dau * (KHEP + 0.22 * bung))])
            # Khoanh tay truoc nguc -> bung hai tay ra cheo len.
            xoay_tay(ra, ben, vung=-1.1 * k * (1 - bung), khuyu=1.9 * k * (1 - bung) + 0.15, xoay_trong=0.7 * k * (1 - bung), nang=2.2 * bung)
        nhun(ra, 0.8 * bung)
        xoay(ra, 'head', [('X', -0.2 * bung + 0.15 * k * (1 - bung))])
        ra['_dat'] = True
        return ra

    return chuoi_doan(t, [buoc_cham, song_tay, chay_tai_cho, dap_phach], chuyen=0.12)


def nhay_day(t):
    """Nhay day: bat nhe hai chan (ban do nang than theo nhip), hai co tay quay tron ngang hong."""
    ra = {}
    nhun = max(0.0, math.cos(t))
    for ben, dau in (('l', 1), ('r', -1)):
        xoay(ra, 'thigh_' + ben, [('Y', dau * KHEP), ('X', -0.2 * nhun)])
        xoay(ra, 'calf_' + ben, [('X', 0.35 * nhun)])
        xoay_tay(ra, ben, nang=0.35 + 0.08 * math.sin(t), vung=-0.25 + 0.2 * math.cos(t), khuyu=1.1)
        xoay(ra, 'hand_' + ben, [('X', 0.5 * math.sin(t))])
    return ra


def the_duc(t):
    """The duc (bat nhay dang tay chan): tay tu xuoi len qua dau, chan dang ra roi khep lai."""
    ra = {}
    k = nhip(t)
    for ben, dau in (('l', 1), ('r', -1)):
        xoay(ra, 'thigh_' + ben, [('Y', -dau * 0.32 * k + dau * KHEP * (1 - k))])
        xoay_tay(ra, ben, nang=2.9 * k, khuyu=0.1)
    return ra


def yoga(t):
    """Yoga - tu the cai cay: dung mot chan, ban chan kia ap vao dui trong, hai tay chap len qua dau; tho cham."""
    ra = {}
    xoay(ra, 'thigh_l', [('Y', KHEP)])
    xoay(ra, 'thigh_r', [('Y', -0.95), ('X', -0.55)])
    xoay(ra, 'calf_r', [('X', 2.25)])
    for ben in 'lr':
        xoay_tay(ra, ben, nang=2.95, vung=-0.1, khuyu=0.35, xoay_trong=0.55)
    xoay(ra, 'spine_02', [('X', 0.015 * math.sin(t)), ('Z', 0.02 * math.sin(t * 0.5))])
    return ra


def thien(t):
    """Ngoi thien kiet gia: hai dui mo ra ngang, cang chan bat cheo, hai ban tay up tren dau goi; lung thang, tho cham."""
    ra = {}
    for ben, dau in (('l', 1), ('r', -1)):
        xoay(ra, 'thigh_' + ben, [('X', -1.45), ('Z', dau * 0.75)])
        xoay(ra, 'calf_' + ben, [('X', 2.35), ('Y', dau * 0.25)])
        xoay_tay(ra, ben, vung=-0.75, khuyu=0.75, nang=0.32, xoay_trong=0.15)
    xoay(ra, 'spine_02', [('X', 0.02 * math.sin(t))])
    xoay(ra, 'head', [('X', 0.12)])
    return ra


def ke_chuyen(t):
    """Ke chuyen: dua hai tay ra truoc, mo rong roi khep lai nhu dang ta hinh dang mot vat; dau gat."""
    ra = dung_yen(t)
    for ben, dau in (('l', 1), ('r', -1)):
        xoay_tay(ra, ben, vung=-0.85 - 0.15 * math.sin(2 * t + dau), khuyu=1.05 + 0.2 * math.sin(3 * t), nang=0.35 + 0.3 * math.sin(2 * t), xoay_trong=-0.1)
    xoay(ra, 'head', [('X', 0.08 * math.sin(3 * t)), ('Z', 0.1 * math.sin(t))])
    return ra


def bat_ngo(t):
    """Bat ngo (mot luot): giat lui, hai tay dua len gan mat, mieng ha; roi ha tay."""
    ra = dung_yen(0.0)
    tt = t / (2 * math.pi)
    k = muot(tt / 0.15) * (1 - muot((tt - 0.75) / 0.25))
    for ben in 'lr':
        xoay_tay(ra, ben, vung=-1.25 * k, khuyu=0.1 + 1.9 * k, xoay_trong=0.35 * k)
    xoay(ra, 'spine_01', [('X', -0.15 * k)])
    xoay(ra, 'head', [('X', -0.18 * k)])
    return ra


def cuoi_lon(t):
    """Cuoi ha ha: nga dau ra sau, vai rung nhanh, mot tay om bung, tay kia vo nhe vao dui."""
    ra = dung_yen(t)
    rung = math.sin(t * 8)
    xoay_tay(ra, 'l', vung=-0.55, khuyu=1.55, xoay_trong=0.6)
    xoay_tay(ra, 'r', vung=-0.25 + 0.25 * max(0.0, math.sin(t * 4)), khuyu=0.25 + 0.3 * max(0.0, math.sin(t * 4)), nang=0.2)
    xoay(ra, 'spine_02', [('X', -0.12 + 0.03 * rung)])
    xoay(ra, 'spine_03', [('X', 0.04 * rung)])
    xoay(ra, 'head', [('X', -0.35 + 0.05 * rung)])
    return ra


def vay_xa(t):
    """Goi nguoi quen tu xa: gio CAO tay phai qua dau, vay rong qua lai; tay trai khum gan mieng nhu dang goi."""
    ra = dung_yen(t)
    xoay_tay(ra, 'r', nang=2.85 + 0.25 * math.sin(t * 3), khuyu=0.15, vung=-0.2)
    xoay_tay(ra, 'l', vung=-1.0, khuyu=1.9, xoay_trong=0.5)
    xoay(ra, 'head', [('X', -0.08)])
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
CHAY_BO = lambda t: buoc(t, 0.6, 0.36, 1.1, 1.4, nga=0.1)
tao_hanh_dong('chay-bo', 18, CHAY_BO)
tao_hanh_dong('chup-anh', 72, chup_anh)
tao_hanh_dong('nghiem', 48, nghiem)
tao_hanh_dong('chao', 60, chao)
tao_hanh_dong('leo-rao', 30, leo_rao)
tao_hanh_dong('tho-doc', 32, tho_doc)
tao_hanh_dong('bay', 48, bay)
# Dot 3 ngay 14/10/2026, Phase 5 - ten la HOP DONG voi `HOAT_ANH_DOT_3` / `DAI_MOT_LUOT` trong src/loi/nhan-vat-that.ts.
tao_hanh_dong('truon', 28, truon_khuyu)
tao_hanh_dong('nhay', 22, nhay)
tao_hanh_dong('vuot', 30, vuot)
tao_hanh_dong('treo-du', 48, treo_du)
tao_hanh_dong('ngam-sao', 96, ngam_sao_nu if NU else ngam_sao_nam)
tao_hanh_dong('vo', 144, vo)
tao_hanh_dong('nhay-mua', 96, nhay_mua)
tao_hanh_dong('nhay-day', 14, nhay_day)
tao_hanh_dong('the-duc', 24, the_duc)
tao_hanh_dong('yoga', 96, yoga)
tao_hanh_dong('thien', 96, thien)
tao_hanh_dong('ke-chuyen', 72, ke_chuyen)
tao_hanh_dong('bat-ngo', 36, bat_ngo)
tao_hanh_dong('cuoi-lon', 48, cuoi_lon)
tao_hanh_dong('vay-xa', 48, vay_xa)
# Dot 4 ngay 16/10/2026, Phase A7 - HOP DONG voi `HOAT_ANH_DOT_4` trong src/loi/nhan-vat-that.ts.
tao_hanh_dong('lau-mo-hoi', 72, lau_mo_hoi)
# Dot 8 P4 (Y7) - HOP DONG voi `HOAT_ANH_DOT_8` trong src/loi/nhan-vat-that.ts.
tao_hanh_dong('bo', 30, bo)
tao_hanh_dong('nam', 96, nam)
tao_hanh_dong('lan', 36, lan)
tao_hanh_dong('ngam-sao-vao', 48, ngam_sao_vao)
tao_hanh_dong('thien-vao', 36, thien_vao)

for o in bpy.data.objects:
    if o.type == 'MESH':
        print('DT', o.name, len(o.data.polygons))

if len(ts) > 2:
    # Anh xem thu: 5 trang phuc dung canh nhau (nhan ban tam thoi, khong xuat). Ba anh: dang buoc di (cheo), DUNG chinh dien, DUNG
    # nhin ngang - hai anh dung la cho kiem "tay xuoi sat than". Kem mot anh cu chi (gai dau, vay tay, giat minh, noi chuyen, nhin quanh).
    for tr in rig.animation_data.nla_tracks:
        tr.mute = True
    # (ao, luoi them, mau ao, mau quan, toc, luoi quan)
    BO = [('ao-ngan-tay', (), (0.15, 0.35, 0.75), (0.03, 0.05, 0.12), 'toc-ngan', 'quan'),
          ('ao-dai-tay', ('ba-lo', 'mu-tai-beo'), (0.25, 0.4, 0.2), (0.4, 0.33, 0.2), 'toc-duoi-ngua', 'quan'),
          ('ao-ba-ba', ('non-la',), (0.25, 0.12, 0.3), (0.01, 0.01, 0.012), 'toc-bui', 'quan-rong'),
          ('ao-dai', (), (0.75, 0.1, 0.15), (0.9, 0.9, 0.9), 'toc-dai' if NU else 'toc-cat-cao', 'quan-rong'),
          ('ao-dai-tay', ('xa-rong', 'khan-krama'), (0.86, 0.82, 0.7), (0.22, 0.1, 0.1), 'toc-tet' if NU else 'toc-ngan', None),
          ('ao-dai-tay', ('cskv-phu-hieu', 'cskv-bang-ten', 'mu-kepi'), (0.42, 0.45, 0.25), (0.2, 0.22, 0.11), 'toc-ngan', 'quan'),
          ('ao-ngan-tay', ('mu-bao-hiem', 'khau-trang'), (0.8, 0.8, 0.8), (0.03, 0.05, 0.12), 'toc-bob-dai' if NU else 'toc-ngan', 'quan')]
    luoi = [o for o in bpy.data.objects if o.type == 'MESH']

    def chup(duong, tu_the, goc, cu_chi=None, can=False):
        tam = []
        for i, (ao, them, mau_ao, mau_quan, toc, quan_) in enumerate(BO):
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
                    o.location.x = (i - (len(BO) - 1) / 2) * 0.72
                    continue
                hien = goc_ten in ('than', 'mat', 'giay', 'long-may', 'long-mi', ao, toc, quan_) + tuple(them)
                o.hide_render = not hien
                if goc_ten in (ao, 'quan', 'quan-rong', 'xa-rong') and hien:
                    vl = o.data.materials[0].copy()
                    vl.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (mau_quan if goc_ten in ('quan', 'quan-rong', 'xa-rong') else mau_ao) + (1,)
                    o.data.materials[0] = vl
        for o in luoi:
            o.hide_render = True
        cao = rig.dimensions.z
        anh_xem(duong, (0, 0, cao * (0.5 if not can else 0.9)), cao * (4.2 if not can else 1.5), cao=0.1 if not can else 0.02, goc=goc, co=(1500, 700))
        for o in tam:
            bpy.data.objects.remove(o)
        for o in luoi:
            o.hide_render = False

    goc_ = ts[2].rsplit('.', 1)[0]
    chup(ts[2], (DI, math.pi / 2), 0.35)
    chup(goc_ + '-truoc.png', (dung_yen, 0.0), 0.0)
    chup(goc_ + '-ngang.png', (dung_yen, 0.0), math.pi / 2)
    chup(goc_ + '-sau.png', (dung_yen, 0.0), math.pi)
    chup(goc_ + '-mat.png', (dung_yen, 0.0), 0.0, can=True)
    chup(goc_ + '-cu-chi.png', None, 0.2, cu_chi=[(chup_anh, math.pi), (chao, math.pi), (leo_rao, math.pi), (tho_doc, 1.0), (bay, 1.0), (nghiem, 0.0), (CHAY_BO, math.pi / 2)])
    for tr in rig.animation_data.nla_tracks:
        tr.mute = False

for pb in rig.pose.bones:
    pb.rotation_quaternion = (1, 0, 0, 0)
bpy.ops.object.select_all(action='SELECT')

# ---- Dot 4 Phase B2: dung khoa hinh (morph target) tren luoi than DA XONG + long may / long mi (theo dinh than gan nhat).
def _dung_khoa(ob, do_doi_cua_dinh):
    m = ob.data
    nn = len(m.vertices)
    Minv = np.array(ob.matrix_world.to_3x3().inverted())
    co0 = np.empty(nn * 3, dtype=np.float64)
    m.vertices.foreach_get('co', co0)
    co0 = co0.reshape(-1, 3)
    if not m.shape_keys:
        ob.shape_key_add(name='Basis', from_mix=False)
    for ten, dl in KHOA_HINH.items():
        loc = do_doi_cua_dinh(dl) @ Minv.T
        if not np.any(np.abs(loc) > 1e-6):
            continue
        k = ob.shape_key_add(name=ten, from_mix=False)
        k.data.foreach_set('co', (co0 + loc).ravel())
        k.value = 0.0


_cs = np.empty(len(than.data.vertices), dtype=np.int32)
than.data.attributes['cs_goc'].data.foreach_get('value', _cs)
_dung_khoa(than, lambda dl: dl[_cs])
_cay = kdtree.KDTree(len(than.data.vertices))
for i, v in enumerate(than.data.vertices):
    _cay.insert(than.matrix_world @ v.co, i)
_cay.balance()
for _ten in ('long-may', 'long-mi'):
    _ob = bpy.data.objects.get(_ten)
    if _ob is None:
        continue
    _gan = np.array([_cs[_cay.find(_ob.matrix_world @ v.co)[1]] for v in _ob.data.vertices], dtype=np.int64)
    _dung_khoa(_ob, lambda dl, g=_gan: dl[g])
than.data.attributes.remove(than.data.attributes['cs_goc'])
print('KHOA HINH than', len(than.data.shape_keys.key_blocks) - 1)

xuat(os.path.join(ts[0], 'nhan-vat-' + ('nu' if NU else 'nam') + '.glb'), None, hoat_anh=True)
