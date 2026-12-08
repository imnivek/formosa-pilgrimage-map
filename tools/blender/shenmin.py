# 神民產生器・核心：色票圖集、幾何積木、骨架、動畫取鍵、GLB 匯出、預覽算圖
# 由 Blender 以背景模式執行（見 build.py）。座標：Z 朝上、角色面向 −Y、角色的左手在 +X。
import bpy, math, os
import numpy as np
from mathutils import Vector, Matrix, Euler, Quaternion

GRID = 8          # 色票圖集 8×8 格
FPS = 24


def hex3(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = FPS
    return sc


# ───────── 色票：一個角色只用一張 8×8 色票貼圖（顏色）＋一張（粗糙度／金屬度） ─────────
class Palette:
    def __init__(self):
        self.slots, self.idx = [], {}

    def add(self, name, hx, rough=0.42, metal=0.0):
        if name in self.idx:
            return name
        assert len(self.slots) < GRID * GRID, '色票超過 64 格'
        self.idx[name] = len(self.slots)
        self.slots.append((name, hx, rough, metal))
        return name

    def uv(self, name):
        i = self.idx[name]
        return ((i % GRID + 0.5) / GRID, 1 - ((i // GRID) + 0.5) / GRID)

    def images(self, name, px=8):
        n = GRID * px
        base = np.zeros((n, n, 4), np.float32); base[..., 3] = 1
        orm = np.ones((n, n, 4), np.float32)
        base[..., :3] = 0.5; orm[..., 1] = 0.5; orm[..., 2] = 0
        for i, (_, hx, r, m) in enumerate(self.slots):
            col, row = i % GRID, i // GRID
            y0 = (GRID - 1 - row) * px
            base[y0:y0 + px, col * px:(col + 1) * px, :3] = hex3(hx)
            orm[y0:y0 + px, col * px:(col + 1) * px, 1] = r
            orm[y0:y0 + px, col * px:(col + 1) * px, 2] = m
        out = []
        for suffix, arr, cs in (('_base', base, 'sRGB'), ('_orm', orm, 'Non-Color')):
            img = bpy.data.images.new(name + suffix, n, n, alpha=False)
            img.colorspace_settings.name = cs
            img.pixels.foreach_set(arr.ravel())
            img.pack()
            out.append(img)
        return out

    def manifest(self):
        return {name: i for i, (name, *_r) in enumerate(self.slots)}


def make_material(name, pal):
    base, orm = pal.images(name)
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    t1 = nt.nodes.new('ShaderNodeTexImage'); t1.image = base; t1.interpolation = 'Closest'
    t2 = nt.nodes.new('ShaderNodeTexImage'); t2.image = orm; t2.interpolation = 'Closest'
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(t1.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(t2.outputs['Color'], sep.inputs['Color'])
    nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness'])
    nt.links.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
    m.use_backface_culling = False
    return m


# ───────── 幾何積木 ─────────
_sph = {}


def unit_sphere(nu, nv):
    key = (nu, nv)
    if key in _sph:
        return _sph[key]
    v = [(0.0, 0.0, 1.0)]
    for j in range(1, nv):
        th = math.pi * j / nv
        for i in range(nu):
            ph = 2 * math.pi * i / nu
            v.append((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)))
    v.append((0.0, 0.0, -1.0))
    f = [(0, 1 + i, 1 + (i + 1) % nu) for i in range(nu)]
    for j in range(nv - 2):
        a = 1 + j * nu; b = a + nu
        f += [(a + i, b + i, b + (i + 1) % nu, a + (i + 1) % nu) for i in range(nu)]
    last = len(v) - 1; a = 1 + (nv - 2) * nu
    f += [(last, a + (i + 1) % nu, a + i) for i in range(nu)]
    _sph[key] = (v, f)
    return v, f


def as_mat(rot):
    if rot is None:
        return Matrix.Identity(3)
    if isinstance(rot, Matrix):
        return rot.to_3x3()
    if isinstance(rot, Quaternion):
        return rot.to_matrix()
    return Euler(rot, 'XYZ').to_matrix()


def face_to(n):
    """把積木的 −Y（正面）轉向法線 n 的旋轉矩陣。"""
    n = Vector(n).normalized()
    if n.y > 0.999:     # 正背面：固定繞垂直軸轉半圈，避免任意翻滾
        return Euler((0, 0, math.pi)).to_matrix()
    return Vector((0, -1, 0)).rotation_difference(n).to_matrix()


class Geo:
    """累積頂點／面／每面色票／每頂點骨頭，最後一次做成網格。"""

    def __init__(self, pal):
        self.pal, self.v, self.f, self.fc, self.vb = pal, [], [], [], []

    def add(self, verts, faces, color, bone):
        assert color in self.pal.idx, f'未登記的色票：{color}'
        o = len(self.v)
        self.v += [tuple(p) for p in verts]
        self.vb += [bone] * len(verts)
        self.f += [tuple(i + o for i in fc) for fc in faces]
        self.fc += [color] * len(faces)

    # 橢球／超橢球（sq<1 會變成圓角方塊）；deform 在單位球空間變形；cut 回傳 True 的面會被挖掉
    def ell(self, at, r, color, bone, rot=None, seg=(20, 14), sq=None, deform=None, cut=None):
        uv, uf = unit_sphere(*seg)
        R = as_mat(rot); at = Vector(at)
        if isinstance(r, (int, float)):
            r = (r, r, r)
        pts, unit = [], []
        for p in uv:
            x, y, z = p
            if sq:
                x = math.copysign(abs(x) ** sq, x); y = math.copysign(abs(y) ** sq, y); z = math.copysign(abs(z) ** sq, z)
            if deform:
                x, y, z = deform(x, y, z)
            unit.append((x, y, z))
            pts.append(at + R @ Vector((x * r[0], y * r[1], z * r[2])))
        faces = uf
        if cut:
            faces = []
            for fc in uf:
                cx = sum(unit[i][0] for i in fc) / len(fc); cy = sum(unit[i][1] for i in fc) / len(fc); cz = sum(unit[i][2] for i in fc) / len(fc)
                if not cut(cx, cy, cz):
                    faces.append(fc)
            used = sorted({i for fc in faces for i in fc}); remap = {o: n for n, o in enumerate(used)}
            pts = [pts[i] for i in used]; faces = [tuple(remap[i] for i in fc) for fc in faces]
        self.add(pts, faces, color, bone)

    # 兩端可不同粗細的膠囊
    def cap(self, a, b, ra, rb, color, bone, nu=12, h=4):
        a, b = Vector(a), Vector(b)
        ez = (b - a)
        if ez.length < 1e-6:
            ez = Vector((0, 0, 1))
        ez.normalize()
        ex = ez.orthogonal().normalized(); ey = ez.cross(ex)
        v = [b + ez * rb]
        rings = []
        for j in range(1, h + 1):
            th = math.pi / 2 * j / h; rings.append((b, rb, th))
        for j in range(0, h):
            th = math.pi / 2 + math.pi / 2 * j / h; rings.append((a, ra, th))
        for c, r, th in rings:
            for i in range(nu):
                ph = 2 * math.pi * i / nu
                v.append(c + (ex * math.cos(ph) + ey * math.sin(ph)) * (r * math.sin(th)) + ez * (r * math.cos(th)))
        v.append(a - ez * ra)
        nr = len(rings)
        f = [(0, 1 + i, 1 + (i + 1) % nu) for i in range(nu)]
        for j in range(nr - 1):
            p = 1 + j * nu; q = p + nu
            f += [(p + i, q + i, q + (i + 1) % nu, p + (i + 1) % nu) for i in range(nu)]
        last = len(v) - 1; p = 1 + (nr - 1) * nu
        f += [(last, p + (i + 1) % nu, p + i) for i in range(nu)]
        self.add(v, f, color, bone)

    # 圓環（可只取一段弧）；環躺在自身 XY 平面，軸為 Z
    def torus(self, at, R, r, color, bone, rot=None, arc=None, nu=32, nv=8, sx=1.0, sy=1.0):
        M = as_mat(rot); at = Vector(at)
        full = arc is None
        a0, a1 = (0, 2 * math.pi) if full else arc
        n = nu if full else max(3, int(nu * (a1 - a0) / (2 * math.pi)) + 1)
        v, f = [], []
        cols = n if full else n + 1
        for i in range(cols):
            ph = a0 + (a1 - a0) * i / n
            for j in range(nv):
                th = 2 * math.pi * j / nv
                rr = R + r * math.cos(th)
                v.append(at + M @ Vector((rr * math.cos(ph) * sx, rr * math.sin(ph) * sy, r * math.sin(th))))
        for i in range(n):
            i2 = (i + 1) % cols
            for j in range(nv):
                j2 = (j + 1) % nv
                f.append((i * nv + j, i2 * nv + j, i2 * nv + j2, i * nv + j2))
        self.add(v, f, color, bone)
        if not full:
            for ph in (a0, a1):
                self.ell(at + M @ Vector((R * math.cos(ph) * sx, R * math.sin(ph) * sy, 0)), r, color, bone, seg=(8, 6))

    # 沿折線的管子（金邊、鬚、柳枝…）；r 可給 (起, 迄) 做漸細
    def tube(self, pts, r, color, bone, nv=8, closed=False):
        pts = [Vector(p) for p in pts]; n = len(pts)
        r0, r1 = r if isinstance(r, tuple) else (r, r)
        v, f, e = [], [], None
        for i, p in enumerate(pts):
            a = pts[(i - 1) % n] if (closed or i > 0) else p
            b = pts[(i + 1) % n] if (closed or i < n - 1) else p
            t = (b - a).normalized()
            e = t.orthogonal() if e is None else e
            e = (e - t * e.dot(t)).normalized(); w = t.cross(e)
            ri = r0 + (r1 - r0) * (i / max(1, n - 1))
            for j in range(nv):
                th = 2 * math.pi * j / nv
                v.append(p + (e * math.cos(th) + w * math.sin(th)) * ri)
        for i in range(n if closed else n - 1):
            p = i * nv; q = ((i + 1) % n) * nv
            f += [(p + j, p + (j + 1) % nv, q + (j + 1) % nv, q + j) for j in range(nv)]
        self.add(v, f, color, bone)
        if not closed:
            self.ell(pts[0], r0, color, bone, seg=(8, 6)); self.ell(pts[-1], r1, color, bone, seg=(8, 6))

    # 車削：profile = [(半徑, 高度), ...] 由下往上；colors 可給每一段不同色票
    def lathe(self, at, profile, color, bone, nu=24, rot=None, colors=None, sx=1.0, sy=1.0):
        M = as_mat(rot); at = Vector(at)
        v = []
        for r, z in profile:
            r = max(r, 1e-4)
            for i in range(nu):
                ph = 2 * math.pi * i / nu
                v.append(at + M @ Vector((r * math.cos(ph) * sx, r * math.sin(ph) * sy, z)))
        for k in range(len(profile) - 1):
            p = k * nu; q = p + nu
            f = [(p + i, p + (i + 1) % nu, q + (i + 1) % nu, q + i) for i in range(nu)]
            vs = v[p:q + nu]
            self.add(vs, [tuple(i - p for i in fc) for fc in f], colors[k] if colors else color, bone)

    def build(self, name, material, armature=None):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(p) for p in self.v], [], self.f)
        me.update()
        uvl = me.uv_layers.new(name='UVMap')
        flat = []
        for poly, c in zip(me.polygons, self.fc):
            u, w = self.pal.uv(c)
            flat += [u, w] * poly.loop_total
        uvl.data.foreach_set('uv', flat)
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        me.set_sharp_from_angle(angle=math.radians(62))
        me.materials.append(material)
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        groups = {}
        for i, b in enumerate(self.vb):
            groups.setdefault(b, []).append(i)
        for b, idx in groups.items():
            ob.vertex_groups.new(name=b).add(idx, 1.0, 'REPLACE')
        if armature:
            ob.parent = armature
            mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = armature
        return ob


# ───────── 骨架：所有骨頭都朝上、不滾轉，靜止座標軸一致，動畫用世界軸向描述即可 ─────────
class Rig:
    def __init__(self, name, joints):
        """joints: {骨名: ((x,y,z), 父骨名或 None)}，順序需父先於子。"""
        self.joints = {k: (Vector(p), par) for k, (p, par) in joints.items()}
        arm = bpy.data.armatures.new(name)
        ob = bpy.data.objects.new(name, arm)
        bpy.context.scene.collection.objects.link(ob)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.mode_set(mode='EDIT')
        for k, (p, par) in self.joints.items():
            eb = arm.edit_bones.new(k)
            eb.head = p; eb.tail = p + Vector((0, 0, 0.12)); eb.roll = 0
            if par:
                eb.parent = arm.edit_bones[par]; eb.use_connect = False
        bpy.ops.object.mode_set(mode='OBJECT')
        self.ob = ob
        self.B = arm.bones[next(iter(self.joints))].matrix_local.to_3x3()
        self.Bi = self.B.inverted()
        for pb in ob.pose.bones:
            pb.rotation_mode = 'QUATERNION'
        ob.animation_data_create()
        self._last = {}
        self.actions = []

    def pos(self, k):
        return self.joints[k][0].copy()

    def chain(self, k):
        out = []
        while k:
            out.append(k); k = self.joints[k][1]
        return out[::-1]

    # ── 動畫 ──
    def begin(self, name):
        act = bpy.data.actions.new(name)
        self.ob.animation_data.action = act
        self._act = act; self._last = {}
        for pb in self.ob.pose.bones:
            pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
        return act

    def key(self, frame, rots=None, locs=None):
        """rots: {骨名: 世界軸向的旋轉（Euler tuple／Quaternion／Matrix），相對父骨}；locs: {骨名: 世界軸向位移}。
        每個鍵都會寫入所有骨頭（沒給的視為歸零），所以每一格都是完整姿勢。"""
        rots = rots or {}; locs = locs or {}
        for pb in self.ob.pose.bones:
            W = as_mat(rots.get(pb.name))
            q = (self.Bi @ W @ self.B).to_quaternion()
            last = self._last.get(pb.name)
            if last is not None and last.dot(q) < 0:
                q.negate()
            self._last[pb.name] = q.copy()
            pb.rotation_quaternion = q
            pb.keyframe_insert('rotation_quaternion', frame=frame)
            pb.location = self.Bi @ Vector(locs.get(pb.name, (0, 0, 0)))
            pb.keyframe_insert('location', frame=frame)

    def end(self):
        ad = self.ob.animation_data
        act = self._act
        slot = getattr(ad, 'action_slot', None)
        ad.action = None
        tr = ad.nla_tracks.new(); tr.name = act.name
        st = tr.strips.new(act.name, 0, act)
        if slot is not None and hasattr(st, 'action_slot'):
            try:
                st.action_slot = slot
            except Exception:
                pass
        tr.mute = True
        for pb in self.ob.pose.bones:
            pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
        self.actions.append(act.name)

    # ── 手臂兩節 IK：回傳上臂、前臂相對父骨的世界軸向旋轉 ──
    def arm_ik(self, side, target, pole, parent_rot=None, hand_dir=None, offset=(0, 0, 0)):
        up, fo, ha = f'arm_{side}', f'fore_{side}', f'hand_{side}'
        S, E, Wr = self.pos(up), self.pos(fo), self.pos(ha)
        P = as_mat(parent_rot)
        spine = self.pos(self.joints[up][1])
        S2 = spine + Vector(offset) + P @ (S - spine)     # 父骨移動／轉動後的肩膀位置
        T = Vector(target)
        l1, l2 = (E - S).length, (Wr - E).length
        d = T - S2; dist = max(abs(l1 - l2) + 1e-3, min(l1 + l2 - 1e-3, d.length)); dn = d.normalized()
        a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist); hgt = math.sqrt(max(0, l1 * l1 - a * a))
        pv = Vector(pole); pv = (pv - dn * pv.dot(dn))
        pv = pv.normalized() if pv.length > 1e-5 else dn.orthogonal().normalized()
        E2 = S2 + dn * a + pv * hgt; W2 = S2 + dn * dist
        D_up = (E - S).normalized().rotation_difference((E2 - S2).normalized()).to_matrix()
        W_up = P.inverted() @ D_up
        D_fo = ((Wr - E).normalized().rotation_difference((W2 - E2).normalized())).to_matrix()
        W_fo = D_up.inverted() @ D_fo
        out = {up: W_up, fo: W_fo}
        if hand_dir is not None:
            D_ha = Vector((0, 0, -1)).rotation_difference(Vector(hand_dir).normalized()).to_matrix()
            out[ha] = D_fo.inverted() @ D_ha
        return out


# ───────── 動作小工具：緩動、數值軌、姿勢內插（給「逐格取鍵」的動作用，時間感不靠 Blender 的曲線內插） ─────────
def smooth(t):
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)


def ease_in(t):
    t = max(0.0, min(1.0, t)); return t * t


def ease_out(t):
    t = max(0.0, min(1.0, t)); return 1 - (1 - t) * (1 - t)


def linear(t):
    return max(0.0, min(1.0, t))


def track(*keys):
    """keys: (格, 值[, 緩動])，值可為數字或三維向量。回傳 f(格) → 值；緩動套用在「抵達這個鍵」的那一段，預設 smooth。"""
    ks = [(k[0], k[1] if isinstance(k[1], (int, float)) else Vector(k[1]), k[2] if len(k) > 2 else smooth) for k in keys]

    def at(f):
        if f <= ks[0][0]:
            return ks[0][1] if isinstance(ks[0][1], (int, float)) else ks[0][1].copy()
        for (f0, v0, _e), (f1, v1, e) in zip(ks, ks[1:]):
            if f <= f1:
                return v0 + (v1 - v0) * e((f - f0) / (f1 - f0))
        return ks[-1][1] if isinstance(ks[-1][1], (int, float)) else ks[-1][1].copy()
    return at


def blend_pose(a, b, t):
    """兩個姿勢 (rots, locs) 之間內插：旋轉走四元數球面內插、位移線性。只含部分骨頭的姿勢也可以（沒給的視為歸零）。"""
    (ra, la), (rb, lb) = a, b
    rots = {k: as_mat(ra.get(k)).to_quaternion().slerp(as_mat(rb.get(k)).to_quaternion(), t) for k in set(ra) | set(rb)}
    locs = {k: Vector(la.get(k, (0, 0, 0))).lerp(Vector(lb.get(k, (0, 0, 0))), t) for k in set(la) | set(lb)}
    return rots, locs


def pose_track(*keys):
    """keys: (格, (rots, locs)[, 緩動])。回傳 f(格) → (rots, locs)，相鄰兩個姿勢之間用 blend_pose 內插。"""
    ks = [(k[0], k[1], k[2] if len(k) > 2 else smooth) for k in keys]

    def at(f):
        if f <= ks[0][0]:
            return ks[0][1]
        for (f0, p0, _e), (f1, p1, e) in zip(ks, ks[1:]):
            if f <= f1:
                return blend_pose(p0, p1, e((f - f0) / (f1 - f0)))
        return ks[-1][1]
    return at


# ───────── 匯出與預覽 ─────────
def export_glb(path, objects):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=False,
              export_animations=True, export_animation_mode='ACTIONS', export_skins=True, export_frame_range=False,
              export_force_sampling=True, export_optimize_animation_size=True, export_materials='EXPORT',
              export_image_format='AUTO', export_texcoords=True, export_normals=True, export_tangents=False,
              export_cameras=False, export_lights=False, export_extras=False, export_all_influences=False,
              export_meshopt_compression_enable=True)
    ok = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    bpy.ops.export_scene.gltf(**{k: v for k, v in kw.items() if k in ok})


def setup_studio(sc, bg=(0.93, 0.93, 0.95)):
    for eng in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
        try:
            sc.render.engine = eng; break
        except TypeError:
            pass
    try:
        sc.eevee.taa_render_samples = 24
    except Exception:
        pass
    w = bpy.data.worlds.new('w'); sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bgn = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bgn.inputs[0].default_value = (*bg, 1); bgn.inputs[1].default_value = 0.55
    for name, loc, energy, size in (('key', (-3.5, -4.5, 6.5), 330, 5), ('fill', (4.5, -3, 3), 70, 6), ('rim', (0.5, 4.5, 5), 260, 4)):
        L = bpy.data.lights.new(name, 'AREA'); L.energy = energy; L.size = size
        o = bpy.data.objects.new(name, L); o.location = loc; sc.collection.objects.link(o)
        o.rotation_euler = (Vector((0, 0, 1.4)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'


def render_views(sc, path, target=(0, 0, 0.8), dist=4.2, res=(1500, 620), views=(0, 35, 90, 180), frame=None, height=0.25, lens=70, rig=None):
    """把同一個模型從幾個角度算成一張橫排總覽圖。views 的項目可以是角度，或 (角度, 動作名, 影格) 來檢查動作姿勢。"""
    cam = bpy.data.cameras.new('cam'); cam.lens = lens
    co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
    if frame is not None:
        sc.frame_set(frame)
    w = res[0] // len(views)
    sc.render.resolution_x, sc.render.resolution_y = w, res[1]
    tiles = []
    for i, deg in enumerate(views):
        if isinstance(deg, tuple):
            deg, act, fr = deg
            rig.ob.animation_data.action = bpy.data.actions[act]
            try:
                rig.ob.animation_data.action_slot = bpy.data.actions[act].slots[0]
            except Exception:
                pass
            sc.frame_set(fr)
        a = math.radians(deg); t = Vector(target)
        co.location = t + Vector((math.sin(a) * dist, -math.cos(a) * dist, dist * height))
        co.rotation_euler = (t - co.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = f'{path}_{i}.png'
        bpy.ops.render.render(write_still=True)
        tiles.append(sc.render.filepath)
    out = np.zeros((res[1], w * len(views), 4), np.float32)
    for i, p in enumerate(tiles):
        img = bpy.data.images.load(p)
        arr = np.empty(w * res[1] * 4, np.float32); img.pixels.foreach_get(arr)
        out[:, i * w:(i + 1) * w, :] = arr.reshape(res[1], w, 4)
        bpy.data.images.remove(img); os.remove(p)
    sheet = bpy.data.images.new('sheet', w * len(views), res[1])
    sheet.pixels.foreach_set(out.ravel()); sheet.filepath_raw = path + '.png'; sheet.file_format = 'PNG'; sheet.save()
    bpy.data.objects.remove(co)
