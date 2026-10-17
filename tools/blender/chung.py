"""
PHAN CHUNG cho cac kich ban dung mo hinh bang Blender (chay ngam: `npm run mo-hinh`).
Quy uoc (muc 6.1 cua ke hoach): don vi MET, goc toa do o CHAN mo hinh, mat truoc huong -Y cua Blender (= +Z cua glTF sau khi
xuat voi +Y huong len). Mau to bang MAU THEO DINH (mot vat lieu, mot luot ve) - ban do ve hang chuc nghin ban sao bang
InstancedMesh nen moi mo hinh chi duoc la MOT luoi.
"""
import math
import sys
import bmesh
import bpy
from mathutils import Matrix, Vector


def don_canh():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mau(hex_):
    """Ma mau #rrggbb -> bo bon 0..1 GIU NGUYEN sRGB. Lop mau cua bmesh (`loops.layers.color`) la kieu BYTE, Blender coi gia tri
    trong do la sRGB va bo xuat glTF tu doi sang tuyen tinh. Doi san sang tuyen tinh o day la doi HAI lan: cay den thui, tuong
    vang thanh cam (do 13/10/2026 tren ban do)."""
    h = hex_.lstrip('#')
    return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, 1.0)


class Luoi:
    """Gom hinh vao bmesh, moi mat mang mot mau. Dot 7 (17/10/2026): co the chia BO PHAN (`phan('ten')`) - moi bo phan mot bmesh rieng,
    xuat thanh luoi rieng ten `<mau>|<bo phan>` (`thanh_cac_doi_tuong`). Tro choi gop lai thanh MOT luoi luc nap (mot luot ve nhu cu);
    studio giu rieng de bien tap tung bo phan. Khong goi `phan` = mot bo phan 'chinh' (moi mo hinh cu giu nguyen)."""

    def __init__(self):
        self.cac = {}
        self.phan('chinh')

    def phan(self, ten):
        if ten not in self.cac:
            bm = bmesh.new()
            self.cac[ten] = (bm, bm.loops.layers.color.new('Col'))
        self.bm, self.lop = self.cac[ten]
        self.ten_phan = ten
        return self

    def mat(self, dinh, mau_):
        vs = [self.bm.verts.new(v) for v in dinh]
        f = self.bm.faces.new(vs)
        for l in f.loops:
            l[self.lop] = mau_
        return f

    def hop(self, tam, kich, mau_, xoay_z=0.0):
        """Hop chu nhat: `tam` la tam DAY (x, y, z day), `kich` = (rong x, sau y, cao z)."""
        x, y, z = tam
        sx, sy, sz = kich[0] / 2, kich[1] / 2, kich[2]
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(xoay_z, 4, 'Z')
        p = [m @ Vector(c) for c in [(-sx, -sy, 0), (sx, -sy, 0), (sx, sy, 0), (-sx, sy, 0), (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]]
        for a, b, c, d in [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]:
            self.mat([p[a], p[b], p[c], p[d]], mau_)

    def tru(self, day, dinh_, bk0, bk1, mau_, canh=8, nap=False):
        """Tru / non cut giua hai diem `day` va `dinh_` (Vector)."""
        day, dinh_ = Vector(day), Vector(dinh_)
        truc = (dinh_ - day).normalized()
        u = truc.orthogonal().normalized()
        v = truc.cross(u)
        def vong(tam, bk):
            return [tam + (u * math.cos(2 * math.pi * i / canh) + v * math.sin(2 * math.pi * i / canh)) * bk for i in range(canh)]
        a, b = vong(day, bk0), vong(dinh_, bk1)
        for i in range(canh):
            j = (i + 1) % canh
            self.mat([a[i], a[j], b[j], b[i]], mau_)
        if nap:
            self.mat(list(reversed(b))[::-1], mau_)

    def khoi_la(self, tam, bk, mau_toi, mau_sang, det=(1.0, 0.8, 1.0), chia=2, nhieu=0.18, hat=0):
        """Khoi tan la: cau da dien bi nan meo ngau nhien (tat dinh theo `hat`), mat tren sang hon mat duoi."""
        import random
        r = random.Random(hat)
        kq = bmesh.ops.create_icosphere(self.bm, subdivisions=chia, radius=1.0)
        vs = kq['verts']
        tam = Vector(tam)
        for v in vs:
            k = 1.0 + (r.random() - 0.5) * 2 * nhieu
            v.co = Vector((v.co.x * det[0] * bk * k, v.co.y * det[2] * bk * k, v.co.z * det[1] * bk * k)) + tam
        tap = set(vs)
        for f in {f for v in vs for f in v.link_faces if all(x in tap for x in f.verts)}:
            f.normal_update()
            t = max(0.0, min(1.0, f.normal.z * 0.5 + 0.5 + (r.random() - 0.5) * 0.25))
            c = tuple(mau_toi[i] + (mau_sang[i] - mau_toi[i]) * t for i in range(3)) + (1.0,)
            for l in f.loops:
                l[self.lop] = c

    def dai(self, diem, rong, mau_, vong=0.0):
        """Dai la mong di qua cac `diem` (Vector), rong `rong` (so hoac ham theo t 0..1); `vong` > 0 thi gap chu V doc song la."""
        ds = [Vector(p) for p in diem]
        n = len(ds)
        trai, phai = [], []
        for i, p in enumerate(ds):
            t = i / (n - 1)
            huong = (ds[min(n - 1, i + 1)] - ds[max(0, i - 1)]).normalized()
            ngang = huong.cross(Vector((0, 0, 1)))
            ngang = ngang.normalized() if ngang.length > 1e-4 else Vector((1, 0, 0))
            w = (rong(t) if callable(rong) else rong) / 2
            len_ = Vector((0, 0, -vong * w))
            trai.append(p - ngang * w + len_)
            phai.append(p + ngang * w + len_)
        for i in range(n - 1):
            if vong:
                self.mat([trai[i], ds[i], ds[i + 1], trai[i + 1]], mau_)
                self.mat([ds[i], phai[i], phai[i + 1], ds[i + 1]], mau_)
            else:
                self.mat([trai[i], phai[i], phai[i + 1], trai[i + 1]], mau_)

    def thanh_cac_doi_tuong(self, ten, hai_mat=False):
        """Moi bo phan CO HINH mot doi tuong `<ten>|<bo phan>`, chung mot vat lieu (mau theo dinh)."""
        ra = []
        for phan, (bm, lop) in self.cac.items():
            if not bm.faces:
                bm.free()
                continue
            self.bm, self.lop = bm, lop
            ra.append(self.thanh_doi_tuong(f'{ten}|{phan}', hai_mat=hai_mat))
        self.cac = {}
        return ra

    def thanh_doi_tuong(self, ten, hai_mat=False):
        me = bpy.data.meshes.new(ten)
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=0.0005)
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        self.bm.free()
        ob = bpy.data.objects.new(ten, me)
        bpy.context.scene.collection.objects.link(ob)
        vl = bpy.data.materials.new(ten)
        vl.use_nodes = True
        vl.use_backface_culling = not hai_mat
        bsdf = vl.node_tree.nodes['Principled BSDF']
        bsdf.inputs['Roughness'].default_value = 0.9
        nut = vl.node_tree.nodes.new('ShaderNodeVertexColor')
        nut.layer_name = 'Col'
        vl.node_tree.links.new(nut.outputs['Color'], bsdf.inputs['Base Color'])
        me.materials.append(vl)
        return ob


def xuat(duong, chon=None, hoat_anh=False):
    if chon:
        bpy.ops.object.select_all(action='DESELECT')
        for o in chon:
            o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=duong, export_format='GLB', use_selection=bool(chon), export_yup=True, export_apply=not hoat_anh,
        export_vertex_color='MATERIAL', export_animations=hoat_anh, export_cameras=False, export_lights=False,
        export_animation_mode='NLA_TRACKS', export_skins=True, export_image_quality=80,
        export_image_format='WEBP' if hoat_anh else 'AUTO',
        # Bo khoa hoat anh thua (khoa trung khoa ke ben): dot 3 them 15 hoat anh, tep nu vuot tran 2,8 MB neu khong bo.
        export_optimize_animation_size=hoat_anh,
    )
    tg = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
    print(f'XUAT {duong}: {tg} mat')


def anh_xem(duong, nhin_vao, khoang_cach, cao=0.35, goc=0.6, co=(720, 720)):
    """Ket xuat mot anh xem thu bang Cycles tren CPU (may khong co card do hoa roi)."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 24
    sc.cycles.use_denoising = False
    sc.render.resolution_x, sc.render.resolution_y = co
    sc.render.filepath = duong
    sc.world = sc.world or bpy.data.worlds.new('troi')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.7, 0.9, 1)
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.9
    nang = bpy.data.objects.new('nang', bpy.data.lights.new('nang', 'SUN'))
    nang.data.energy = 3.5
    nang.rotation_euler = (math.radians(50), 0, math.radians(35))
    sc.collection.objects.link(nang)
    dat = bpy.data.meshes.new('dat')
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=60)
    bm.to_mesh(dat)
    bm.free()
    od = bpy.data.objects.new('dat', dat)
    vl = bpy.data.materials.new('dat')
    vl.use_nodes = True
    vl.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.25, 0.3, 0.14, 1)
    dat.materials.append(vl)
    sc.collection.objects.link(od)
    may = bpy.data.objects.new('may', bpy.data.cameras.new('may'))
    sc.collection.objects.link(may)
    sc.camera = may
    dich = Vector(nhin_vao)
    may.location = dich + Vector((math.sin(goc) * khoang_cach, -math.cos(goc) * khoang_cach, khoang_cach * cao))
    may.rotation_euler = (dich - may.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.render.render(write_still=True)
    for o in (nang, od, may):
        bpy.data.objects.remove(o)


def tham_so():
    return sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
