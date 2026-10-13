"""
NHAN VAT tu MPFB2 (MakeHuman trong Blender): than nguoi co khung xuong, da, toc, quan ao, giay lay tu bo tai nguyen he thong
cua MakeHuman (CC0). Tham so: gioi tinh, tuoi, can nang, chieu cao, chung toc -> mot tep .glb co khung xuong.
Can: tien ich MPFB2 + goi `makehuman_system_assets_cc0.zip` da nap (xem tools/blender/README.md).
Chay: blender -b --python tools/blender/nhan-vat.py -- <thu muc xuat> <nu|nam> [anh xem thu.png]
"""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.locationservice import LocationService
from chung import anh_xem, don_canh, tham_so, xuat

ts = tham_so()
NU = ts[1] == 'nu'
don_canh()
KHO = LocationService.get_user_data()
tep = lambda *p: os.path.join(KHO, *p)

macro = {'gender': 0.0 if NU else 1.0, 'age': 0.5, 'muscle': 0.45, 'weight': 0.42 if NU else 0.5, 'proportions': 0.6, 'height': 0.42 if NU else 0.5,
         'cupsize': 0.45, 'firmness': 0.5, 'race': {'asian': 1.0, 'caucasian': 0.0, 'african': 0.0}}
# `feet_on_ground=False`: đo 13/10/2026 - bật lên (kèm bảng macro) thì LƯỚI được nâng 0,82 m cho chân chạm đất nhưng khung xương
# dựng sau đó vẫn nằm quanh gốc toạ độ -> xương lệch khỏi thân, mọi phép xoay quay quanh sai điểm (người lùn, tay chân bè ra).
# Để cả hai cùng ở tâm rồi tự nâng khung xương (kéo theo lưới) ở cuối kịch bản.
than = HumanService.create_human(mask_helpers=True, detailed_helpers=False, extra_vertex_groups=True, feet_on_ground=False, scale=0.1, macro_detail_dict=macro)
bpy.context.view_layer.objects.active = than
ten_da = 'young_asian_female' if NU else 'young_asian_male'
HumanService.set_character_skin(tep('skins', ten_da, ten_da + '.mhmat'), than, skin_type='GAMEENGINE', material_instances=False)
HumanService.add_builtin_rig(than, 'game_engine', import_weights=True)
chung_ = dict(subdiv_levels=0, material_type='GAMEENGINE')
HumanService.add_mhclo_asset(tep('eyes', 'low-poly', 'low-poly.mhclo'), than, asset_type='Eyes', **chung_)
toc = 'ponytail01' if NU else 'short02'
HumanService.add_mhclo_asset(tep('hair', toc, toc + '.mhclo'), than, asset_type='Hair', **chung_)
ao = 'female_casualsuit01' if NU else 'male_casualsuit02'
HumanService.add_mhclo_asset(tep('clothes', ao, ao + '.mhclo'), than, asset_type='Clothes', **chung_)
HumanService.add_mhclo_asset(tep('clothes', 'shoes02', 'shoes02.mhclo'), than, asset_type='Clothes', **chung_)

rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')

# ---- Dọn lưới để xuất: nướng khoá hình, bỏ hình trợ giúp, áp mặt nạ "phần thân bị quần áo che" (không thì da lòi qua vải).
def chon(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o

GO = os.environ.get('GO_LOI', '')
chon(than)
# Hai lệnh `mpfb.bake_shapekeys` / `mpfb.delete_helpers` không chạy được ở chế độ ngầm (không có ngữ cảnh giao diện): gộp khoá
# hình bằng lệnh gốc của Blender; hình trợ giúp biến mất khi áp các mặt nạ bên dưới (mặt nạ đầu tiên chỉ giữ nhóm "body").
if than.data.shape_keys:
    bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
for m in [m for m in than.modifiers if m.type == 'MASK' and 'khong-mat-na' not in GO]:
    bpy.ops.object.modifier_apply(modifier=m.name)

# ---- Giảm lưới về ngân sách nhân vật (mục 6.2): thân ~6 nghìn tam giác, tóc và áo ~1,5 nghìn mỗi thứ.
NGAN_SACH = {'Human': 6000}
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    chon(o)
    bpy.ops.object.modifier_add(type='TRIANGULATE')
    bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name)
    dich = NGAN_SACH.get(o.name, 1600)
    n = len(o.data.polygons)
    if n > dich and 'khong-giam' not in GO:
        d = o.modifiers.new('giam', 'DECIMATE')
        d.ratio = dich / n
        bpy.ops.object.modifier_move_to_index(modifier=d.name, index=0)
        bpy.ops.object.modifier_apply(modifier=d.name)

# ---- Ảnh chất liệu: thu về tối đa 1024 điểm ảnh (bản gốc 2048-4096 làm tệp nặng 7,8 MB).
for im in bpy.data.images:
    if im.size[0] > 1024:
        im.scale(1024, int(1024 * im.size[1] / im.size[0]))

# Đặt chân xuống mặt đất: nâng khung xương (các lưới là con của nó) rồi áp phép dời vào dữ liệu.
day = min((o.matrix_world @ v.co).z for o in bpy.data.objects if o.type == 'MESH' for v in o.data.vertices)
rig.location.z -= day
bpy.context.view_layer.update()
for o in [rig] + [o for o in bpy.data.objects if o.type == 'MESH']:
    chon(o)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)

# ---- HOẠT ẢNH dựng bằng mã: đứng (tay xuôi), đi, chạy. Góc cho theo trục THẾ GIỚI (X = ngang vai, Y = trước-sau; nhân vật
# nhìn về -Y) rồi đổi sang hệ riêng của từng xương: delta = M^-1 . R . M với M là ma trận nghỉ của xương.
import math
from mathutils import Matrix, Quaternion
print('XUONG', [b.name for b in rig.data.bones])

def dat(ten, truc, goc, khung):
    pb = rig.pose.bones.get(ten)
    if not pb:
        return
    m = rig.data.bones[ten].matrix_local.to_3x3()
    q = (m.inverted() @ Matrix.Rotation(goc, 3, truc) @ m).to_quaternion()
    pb.rotation_mode = 'QUATERNION'
    pb.rotation_quaternion = q @ pb.rotation_quaternion if khung is None else q
    return pb

def tu_the(t, bien_chan, bien_tay, gap_goi, khuyu, ha_tay=0.5):
    """Tư thế tại pha `t` (rad). Trả danh sách (xương, quaternion)."""
    ra = {}
    def xoay(ten, cac):
        m = rig.data.bones[ten].matrix_local.to_3x3()
        r = Matrix.Identity(3)
        for truc, goc in cac:
            r = Matrix.Rotation(goc, 3, truc) @ r
        ra[ten] = (m.inverted() @ r @ m).to_quaternion()
    s = math.sin(t)
    for ben, dau in (('l', 1), ('r', -1)):
        xoay('thigh_' + ben, [('X', -dau * bien_chan * s)])
        # Gối gập khi chân đưa về sau rồi vung lên trước.
        xoay('calf_' + ben, [('X', gap_goi * max(0.0, math.sin(t * 1 + (0.9 if dau == 1 else 0.9 + math.pi))))])
        xoay('upperarm_' + ben, [('Y', dau * ha_tay), ('X', dau * bien_tay * s)])
        xoay('lowerarm_' + ben, [('X', -khuyu)])
    return ra

def tao_hanh_dong(ten, so_khung, **ts_):
    hd = bpy.data.actions.new(ten)
    rig.animation_data_create()
    rig.animation_data.action = hd
    for k in range(so_khung + 1):
        for xuong, q in tu_the(2 * math.pi * k / so_khung, **ts_).items():
            pb = rig.pose.bones.get(xuong)
            if not pb:
                continue
            pb.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = q
            pb.keyframe_insert('rotation_quaternion', frame=k + 1)
    tr = rig.animation_data.nla_tracks.new()
    tr.name = ten
    tr.strips.new(ten, 1, hd)
    rig.animation_data.action = None
    return hd

if 'thigh_l' in rig.pose.bones:
    tao_hanh_dong('dung', 2, bien_chan=0.0, bien_tay=0.0, gap_goi=0.0, khuyu=0.12)
    tao_hanh_dong('di', 24, bien_chan=0.42, bien_tay=0.26, gap_goi=0.75, khuyu=0.18)
    tao_hanh_dong('chay', 16, bien_chan=0.8, bien_tay=0.6, gap_goi=1.35, khuyu=1.1)
    # Ảnh xem thử chụp ở giữa bước đi.
    # Tắt các dải NLA trong lúc chụp: không thì hệ hoạt ảnh ghi đè tư thế đặt tay bằng kết quả trộn ba dải.
    for tr in rig.animation_data.nla_tracks:
        tr.mute = True
    for xuong, q in tu_the(math.pi / 2, bien_chan=0.42, bien_tay=0.26, gap_goi=0.75, khuyu=0.18).items():
        rig.pose.bones[xuong].rotation_quaternion = q
    bpy.context.view_layer.update()
    for n in ('upperarm_l', 'lowerarm_l', 'thigh_l', 'calf_l'):
        print('TUTHE', n, [round(x, 3) for x in rig.pose.bones[n].head], [round(x, 3) for x in rig.pose.bones[n].tail])

if GO:
    for o in bpy.data.objects:
        print('GO', o.name, o.type, 'parent', o.parent.name if o.parent else None, o.parent_type, 'loc', [round(x, 3) for x in o.location], 'scale', [round(x, 3) for x in o.scale],
              'rot', [round(x, 3) for x in o.rotation_euler], 'mods', [(m.type, m.object.name if getattr(m, 'object', None) else None) for m in getattr(o, 'modifiers', [])])
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = than.evaluated_get(dg).to_mesh()
    print('GO tay +X xa nhat', [round(c, 3) for c in max((v.co for v in me.vertices), key=lambda c: c.x)], 'hand_l', [round(x, 3) for x in rig.pose.bones['hand_l'].tail],
          'z min/max', round(min(v.co.z for v in me.vertices), 3), round(max(v.co.z for v in me.vertices), 3))
for o in bpy.data.objects:
    print('DT', o.name, o.type, len(o.data.polygons) if o.type == 'MESH' else '', [m.type for m in o.modifiers] if o.type == 'MESH' else '',
          bool(o.data.shape_keys) if o.type == 'MESH' else '', tuple(round(d, 2) for d in o.dimensions))
bpy.ops.object.select_all(action='SELECT')
ten = 'nhan-vat-' + ('nu' if NU else 'nam')
if len(ts) > 2:
    cao = max(o.dimensions.z for o in bpy.data.objects if o.type == 'MESH')
    anh_xem(ts[2], (0, 0, cao * 0.52), cao * 2.3, cao=0.12, goc=0.45, co=(600, 800))
bpy.ops.object.select_all(action='SELECT')
for pb in rig.pose.bones:
    pb.rotation_quaternion = (1, 0, 0, 0)
for tr in (rig.animation_data.nla_tracks if rig.animation_data else []):
    tr.mute = False
xuat(os.path.join(ts[0], ten + '.glb'), None, hoat_anh=True)
