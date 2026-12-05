# 把 Tripo 圖轉 3D 的玩家模型（A 字站姿、一體成形）綁到信眾骨架上，沿用 build.py 裡寫好的全部動作。
# 由 build.py 呼叫：Blender -b -P tools/blender/build.py -- --only pilgrim --player-mesh art/i23d/glb/player.glb
#
# 做法：
#   1. 匯入模型、減面、縮放到信眾身高，量出手臂方向與長度、腿的位置。
#   2. 用「A 字站姿」的暫時骨架做自動權重（手臂離開身體，權重才分得開）。
#   3. 把暫時骨架擺成信眾骨架的靜止姿勢（手臂自然下垂）並套用，模型就變成那個姿勢。
#   4. 改掛到真正的信眾骨架上（骨頭同名，權重直接沿用）。
import bpy, os, math
from mathutils import Vector, Matrix

HEIGHT = 1.505        # 信眾身高（頭頂），和 build_pilgrim 的幾何一致
ARM_SPLIT = (0.37, 0.32, 0.31)   # 肩→肘、肘→腕、腕→指尖 佔整條手臂的比例（取自原本的骨架）


def _T(v):
    return Matrix.Translation(Vector(v))


def is_cloth(c): r, g, b = c; return (r > 0.35 and g < 0.45 * r) or (r > 0.6 and g > 0.55 * r and b < 0.45 * r)
def is_hair(c): r, g, b = c; return r < 0.62 and r > g > b * 0.95 and r - b > 0.12 and 0.38 * r < g < 0.72 * r
def is_skin(c): r, g, b = c; return r > 0.65 and 0.6 * r < g < 0.93 * r and 0.48 * r < b < 0.88 * r
def is_shine(c): return min(c) > 0.55


class TripoPlayer:
    def __init__(self, path, tris=16000, tex=1024, neck_ref=None):
        # neck_ref：其他髮型／服裝的模型用它對齊基準模型的頸高（包包頭會讓總身高變高，不能只照身高縮放）
        self.tex = tex
        before = set(bpy.data.objects); imgs = set(bpy.data.images)
        bpy.ops.import_scene.gltf(filepath=os.path.abspath(path), merge_vertices=True)   # 合併 UV 接縫的重複頂點，動起來才不會裂開
        new = [o for o in bpy.data.objects if o not in before]
        meshes = [o for o in new if o.type == 'MESH']
        bpy.ops.object.select_all(action='DESELECT')
        for o in meshes: o.select_set(True)
        bpy.context.view_layer.objects.active = meshes[0]
        if len(meshes) > 1: bpy.ops.object.join()
        ob = bpy.context.view_layer.objects.active
        bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for o in new:
            if o != ob: bpy.data.objects.remove(o)
        n = sum(len(p.vertices) - 2 for p in ob.data.polygons)
        if n > tris:
            # 先合併重疊頂點再減面，避免 UV 接縫處裂開
            mod = ob.modifiers.new('decimate', 'DECIMATE'); mod.ratio = tris / n; mod.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
        bpy.ops.object.shade_smooth()
        V = ob.data.vertices
        xs = [v.co.x for v in V]; ys = [v.co.y for v in V]; zs = [v.co.z for v in V]
        k = HEIGHT / (max(zs) - min(zs)); z0 = min(zs)
        # 左右用手臂外緣置中；前後用腳（z 很低的頂點）置中，身體才不會前傾後仰
        cx = (max(xs) + min(xs)) / 2
        low = [v.co.y for v in V if (v.co.z - z0) * k < 0.5]
        cy = (max(low) + min(low)) / 2 if low else (max(ys) + min(ys)) / 2
        for v in V:
            v.co = Vector(((v.co.x - cx) * k, (v.co.y - cy) * k, (v.co.z - z0) * k))
        for img in bpy.data.images:
            if img not in imgs and img.size[0] > tex: img.scale(tex, tex)
        ob.name = ob.data.name = 'body'
        self.ob = ob
        self._measure()
        if neck_ref:
            k2 = neck_ref / self.neck
            for v in V: v.co = v.co * k2
            self._measure(); self.neck = neck_ref

    # ── 量模型 ──
    def _measure(self):
        V = [v.co.copy() for v in self.ob.data.vertices]
        # 手臂：左右鏡射後一起量（取平均），避免單邊誤差讓兩手不對稱
        arm_pts = [Vector((abs(p.x), p.y, p.z)) for p in V if 0.30 < p.z < 0.80]      # 頭（含耳朵）以下、腿以上
        xmax = max(p.x for p in arm_pts)
        far = sorted(arm_pts, key=lambda p: -p.x)[:80]
        tip0 = sum(far, Vector()) / len(far)
        mid = [p for p in arm_pts if 0.55 * xmax < p.x < 0.80 * xmax]
        m = sum(mid, Vector()) / len(mid)
        d = (tip0 - m); d.y = 0; d.normalize()
        outer = [p for p in arm_pts if p.x > 0.55 * xmax]
        tip = m + d * max((p - m).dot(d) for p in outer)
        S = m - d * ((m.x - 0.19) / d.x)
        L = (tip - S).length
        self.arm = {}
        for s, sd in ((1, 'L'), (-1, 'R')):     # 與 parts.SIDES 一致：L 在 +x
            mir = lambda v: Vector((v.x * s, v.y, v.z))
            self.arm[sd] = dict(S=mir(S), d=mir(d), L=L, tip=mir(tip))
        legs = [abs(p.x) for p in V if 0.08 < p.z < 0.30 and abs(p.x) < 0.3]
        self.leg_x = sum(legs) / len(legs) if legs else 0.105
        # 脖子：z 0.70–0.95 之間、不含手臂的範圍裡最窄的高度
        hairv = set()
        try:
            cols = self._face_colors(); me = self.ob.data
            for p in me.polygons:
                if is_hair(cols[p.index]): hairv.update(p.vertices)
            for _ in range(2):          # 往外擴兩圈，把頭髮上的白色高光也算進來
                for p in me.polygons:
                    if any(v in hairv for v in p.vertices) and is_shine(cols[p.index]): hairv.update(p.vertices)
        except Exception as e: print('TRIPO_PLAYER face colours unavailable', e)
        best = (9, 0.84)
        for i in range(34):
            z = 0.62 + i * 0.01
            w = [abs(p.x) for j, p in enumerate(V) if j not in hairv and abs(p.z - z) < 0.012 and abs(p.x) < 0.30]
            if w and max(w) < best[0]: best = (max(w), z)
        self.neck = best[1]
        print('TRIPO_PLAYER arms', {k: (tuple(round(x, 3) for x in a['S']), tuple(round(x, 3) for x in a['d']), round(a['L'], 3)) for k, a in self.arm.items()},
              'leg_x %.3f neck %.3f' % (self.leg_x, self.neck))

    # ── 把量到的尺寸寫回骨架關節表（手臂長度、腿距、頸高；手臂靜止方向維持原本的自然下垂） ──
    def fit(self, J):
        self.J0 = {k: (Vector(p), par) for k, (p, par) in J.items()}
        J['head'] = ((0, 0, self.neck), 'spine')
        for s, sd in ((1, 'L'), (-1, 'R')):
            a = self.arm[sd]
            S0, E0, W0 = (Vector(J[f'{b}_{sd}'][0]) for b in ('arm', 'fore', 'hand'))
            u1, u2 = (E0 - S0).normalized(), (W0 - E0).normalized()
            S = a['S']; E = S + u1 * a['L'] * ARM_SPLIT[0]; W = E + u2 * a['L'] * ARM_SPLIT[1]
            a.update(u1=u1, u2=u2, E=E, W=W)
            J[f'arm_{sd}'] = (tuple(S), 'spine'); J[f'fore_{sd}'] = (tuple(E), f'arm_{sd}'); J[f'hand_{sd}'] = (tuple(W), f'fore_{sd}')
            J[f'leg_{sd}'] = ((s * self.leg_x, 0, J[f'leg_{sd}'][0][2]), 'hips'); J[f'shin_{sd}'] = ((s * self.leg_x, 0, J[f'shin_{sd}'][0][2]), f'leg_{sd}')
        self.J = {k: (Vector(p), par) for k, (p, par) in J.items()}

    # 其他髮型／服裝的模型：骨架沿用基準模型量出來的關節，自己的手臂方向只用來做自動權重
    def adopt(self, base):
        self.J = base.J
        for sd in ('L', 'R'):
            self.arm[sd].update({k: base.arm[sd][k] for k in ('u1', 'u2', 'E', 'W')})

    # ── 綁定 ──
    def bind(self, rig):
        J = self.J; ob = self.ob
        # 暫時骨架：關節同名，手臂沿模型的 A 字方向；骨頭頭尾沿肢體，自動權重才有依據
        arm = bpy.data.armatures.new('tmp'); tmp = bpy.data.objects.new('tmp', arm)
        bpy.context.scene.collection.objects.link(tmp)
        bpy.context.view_layer.objects.active = tmp
        bpy.ops.object.mode_set(mode='EDIT')
        A = {}   # A 字站姿的關節位置
        for k, (p, par) in J.items(): A[k] = p.copy()
        tails = {'root': Vector((0, 0, 0.2)), 'hips': Vector((0, 0, 0.34)), 'spine': A['head'], 'head': Vector((0, 0, HEIGHT - 0.1))}
        for s, sd in ((1, 'L'), (-1, 'R')):
            a = self.arm[sd]; S, d, L = a['S'], a['d'], a['L']
            A[f'fore_{sd}'] = S + d * L * ARM_SPLIT[0]; A[f'hand_{sd}'] = S + d * L * (ARM_SPLIT[0] + ARM_SPLIT[1])
            tails[f'arm_{sd}'] = A[f'fore_{sd}']; tails[f'fore_{sd}'] = A[f'hand_{sd}']; tails[f'hand_{sd}'] = a['tip']
            tails[f'leg_{sd}'] = A[f'shin_{sd}']; tails[f'shin_{sd}'] = Vector((s * self.leg_x, 0, 0.03))
        for k, (p, par) in J.items():
            eb = arm.edit_bones.new(k); eb.head = A[k]; eb.tail = tails[k]
            if par: eb.parent = arm.edit_bones[par]; eb.use_connect = False
        arm.edit_bones['root'].use_deform = False
        bpy.ops.object.mode_set(mode='OBJECT')
        bpy.ops.object.select_all(action='DESELECT')
        ob.select_set(True); tmp.select_set(True); bpy.context.view_layer.objects.active = tmp
        bpy.ops.object.parent_set(type='ARMATURE_AUTO')
        weighted = sum(1 for v in ob.data.vertices if any(g.weight > 0 for g in v.groups))
        print('TRIPO_PLAYER auto weights: %d / %d vertices' % (weighted, len(ob.data.vertices)))
        if weighted < len(ob.data.vertices) * 0.98:
            self._fallback_weights(A, tails)
        self._clean_weights()
        # 擺成信眾骨架的靜止姿勢（手臂下垂）
        for s, sd in ((1, 'L'), (-1, 'R')):
            a = self.arm[sd]; d = a['d']
            R1 = d.rotation_difference(a['u1']).to_matrix().to_4x4(); R2 = d.rotation_difference(a['u2']).to_matrix().to_4x4()
            for name, R, src, dst in ((f'arm_{sd}', R1, a['S'], a['S']), (f'fore_{sd}', R2, A[f'fore_{sd}'], a['E']), (f'hand_{sd}', R2, A[f'hand_{sd}'], a['W'])):
                pb = tmp.pose.bones[name]
                pb.matrix = _T(dst) @ R @ _T(-src) @ pb.bone.matrix_local
                bpy.context.view_layer.update()
        bpy.context.view_layer.objects.active = ob
        for m in list(ob.modifiers):
            if m.type == 'ARMATURE': bpy.ops.object.modifier_apply(modifier=m.name)
        ob.parent = None
        bpy.data.objects.remove(tmp)
        # 掛到真正的骨架
        ob.parent = rig.ob
        mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = rig.ob
        return ob

    def _clean_weights(self):
        """頭整顆只跟頭骨（臉才不會被拉歪）；沒分到權重的頂點向最近的鄰居借；最後抹勻並正規化。"""
        from mathutils import kdtree
        ob = self.ob; V = ob.data.vertices
        G = {g.name: g for g in ob.vertex_groups}
        cut = self.neck + 0.05
        for v in V:
            if v.co.z > cut:
                for g in ob.vertex_groups: g.remove([v.index])
                G['head'].add([v.index], 1.0, 'REPLACE')
        have = [v for v in V if any(g.weight > 0 for g in v.groups)]
        kd = kdtree.KDTree(len(have))
        for i, v in enumerate(have): kd.insert(v.co, i)
        kd.balance()
        for v in V:
            if not any(g.weight > 0 for g in v.groups):
                src = have[kd.find(v.co)[1]]
                for ge in src.groups: ob.vertex_groups[ge.group].add([v.index], ge.weight, 'REPLACE')
        bpy.context.view_layer.objects.active = ob
        try:
            bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
            bpy.ops.object.vertex_group_smooth(group_select_mode='ALL', factor=0.5, repeat=3)
            bpy.ops.object.vertex_group_normalize_all(lock_active=False)
            bpy.ops.object.vertex_group_limit_total(limit=4)
        except Exception as e:
            print('TRIPO_PLAYER weight smoothing skipped:', e)
        finally:
            bpy.ops.object.mode_set(mode='OBJECT')
        # 抹勻會把頭的權重滲到脖子以下一點點，沒關係；但頭本身要再鎖一次
        for v in V:
            if v.co.z > cut + 0.04:
                for g in ob.vertex_groups: g.remove([v.index])
                G['head'].add([v.index], 1.0, 'REPLACE')

    def _fallback_weights(self, A, tails):
        """自動權重失敗（Tripo 模型常有破面）時的備案：依到各骨頭線段的距離分配，取最近兩根。"""
        ob = self.ob
        R = {'head': 0.34, 'spine': 0.19, 'hips': 0.17}
        segs = [(k, A[k], tails[k], R.get(k, 0.075 if ('arm' in k or 'fore' in k or 'hand' in k) else 0.095)) for k in A if k != 'root']
        for g in list(ob.vertex_groups): ob.vertex_groups.remove(g)
        G = {k: ob.vertex_groups.new(name=k) for k, *_ in segs}
        for v in ob.data.vertices:
            ds = []
            for k, a, b, r in segs:
                ab = b - a; t = max(0, min(1, (v.co - a).dot(ab) / max(ab.length_squared, 1e-9)))
                ds.append((((v.co - (a + ab * t)).length) / r, k))
            ds.sort()
            (d1, k1), (d2, k2) = ds[0], ds[1]
            w1, w2 = 1 / max(d1, 1e-3) ** 4, 1 / max(d2, 1e-3) ** 4
            G[k1].add([v.index], w1 / (w1 + w2), 'REPLACE'); G[k2].add([v.index], w2 / (w1 + w2), 'REPLACE')
        print('TRIPO_PLAYER used distance-based fallback weights')

    # ── 拆成頭（含頭髮）與身體，讓髮型和服裝可以自由搭配 ──
    def _image(self):
        img = None
        for m in self.ob.data.materials:
            for n in (m.node_tree.nodes if m and m.use_nodes else []):
                if n.type == 'TEX_IMAGE' and n.image and any(l.to_socket.name == 'Base Color' for l in n.outputs[0].links): img = n.image
        return img

    def _face_colors(self):
        import numpy as np
        me = self.ob.data
        img = self._image()
        w, h = img.size
        px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(h, w, 4)[:, :, :3]
        uv = me.uv_layers.active.data
        cols = np.zeros((len(me.polygons), 3), np.float32)
        for p in me.polygons:
            uvs = [uv[i].uv for i in p.loop_indices]
            c = sum(uvs, Vector((0, 0))) / len(uvs)
            acc = np.zeros(3, np.float32)
            pts = [c] + [(c + u) / 2 for u in uvs]
            for q in pts: acc += px[int((q.y % 1) * (h - 1)), int((q.x % 1) * (w - 1))]
            cols[p.index] = acc / len(pts)
        return cols

    def split(self, rig, head=None, body=None):
        """綁定完成後呼叫。head／body 給物件名稱就產生那一塊（頭整顆只跟頭骨），回傳產生的物件；原本的整身模型會刪掉。
        頭：脖子以上，去掉帽T領口（紅、金色）；再加上垂到脖子以下的頭髮（咖啡色）。身體：脖子以下，去掉後頸的髮尾。"""
        import bmesh
        ob = self.ob; me = ob.data; neck = self.neck
        cols = self._face_colors()
        cloth, hair, shine, skin = is_cloth, is_hair, is_shine, is_skin
        cz = [p.center.z for p in me.polygons]
        H = set(); B = set(); cut = set()
        for p in me.polygons:
            z, c = cz[p.index], cols[p.index]
            if z > neck + 0.015:
                if z < neck + 0.16 and cloth(c): cut.add(p.index)
                else: H.add(p.index)
            elif z > 0.30 and hair(c): H.add(p.index)
            if z < neck + 0.06 and not (z > neck - 0.04 and hair(c)): B.add(p.index)
        # 長髮上的白色高光不是咖啡色：從已選的頭髮往外長兩圈，把相鄰的高光面補進來
        bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        for _ in range(2):
            grow = set()
            for f in bm.faces:
                if f.index in H or cz[f.index] > neck + 0.015 or not shine(cols[f.index]): continue
                if any(g.index in H and cz[g.index] <= neck + 0.015 for e in f.edges for g in e.link_faces): grow.add(f.index)
            H |= grow
        # 領口上的高光、縫線不是紅金色：從切掉的領口往外兩圈，把不是皮膚也不是頭髮的面一起切掉，臉頰旁才不會留下碎片
        for _ in range(2):
            grow = set()
            for f in bm.faces:
                i = f.index
                if i not in H or cz[i] > neck + 0.2 or skin(cols[i]) or hair(cols[i]): continue
                if any(g.index in cut for e in f.edges for g in e.link_faces): grow.add(i)
            cut |= grow; H -= grow
        bm.free()
        out = []
        for name, keep in ((head, H), (body, B)):
            if not name: continue
            o = ob.copy(); o.data = me.copy(); o.name = o.data.name = name
            bpy.context.scene.collection.objects.link(o)
            b2 = bmesh.new(); b2.from_mesh(o.data); b2.faces.ensure_lookup_table()
            bmesh.ops.delete(b2, geom=[f for f in b2.faces if f.index not in keep], context='FACES')
            # 脖子切口附近的零星小碎片
            b2.faces.ensure_lookup_table(); seen = set(); junk = []
            for f in b2.faces:
                if f in seen: continue
                comp = [f]; seen.add(f); k = 0
                while k < len(comp):
                    for e in comp[k].edges:
                        for g in e.link_faces:
                            if g not in seen: seen.add(g); comp.append(g)
                    k += 1
                zc = sum(g.calc_center_median().z for g in comp) / len(comp)
                if len(comp) < 60 and abs(zc - neck) < 0.22: junk += comp
            if junk: bmesh.ops.delete(b2, geom=junk, context='FACES'); print('TRIPO_PLAYER %s removed %d loose faces' % (name, len(junk)))
            b2.to_mesh(o.data); b2.free()
            if name == head:
                for g in list(o.vertex_groups): o.vertex_groups.remove(g)
                o.vertex_groups.new(name='head').add([v.index for v in o.data.vertices], 1.0, 'REPLACE')
            o.parent = rig.ob
            for m in o.modifiers:
                if m.type == 'ARMATURE': m.object = rig.ob
            out.append(o)
            print('TRIPO_PLAYER part %-8s faces %d' % (name, len(o.data.polygons)))
        if head and not body: self._gold_to_skin()
        bpy.data.objects.remove(ob); self.ob = None
        return out

    def _gold_to_skin(self):
        import numpy as np
        img = self._image()
        w, h = img.size
        px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(-1, 4)
        r, g, b = px[:, 0], px[:, 1], px[:, 2]
        sk = (r > 0.65) & (g > 0.6 * r) & (g < 0.93 * r) & (b > 0.48 * r) & (b < 0.88 * r)
        gold = (r > 0.55) & (g > 0.5 * r) & (g < 0.95 * r) & (b < 0.42 * r)
        if sk.any() and gold.any():
            tone = np.median(px[sk, :3], axis=0)
            px[gold, :3] = tone
            img.pixels.foreach_set(px.ravel()); img.update()
            print('TRIPO_PLAYER gold->skin %d px' % int(gold.sum()))

    @staticmethod
    def hat(rig, path, name, width, z, y=0.0, squash=1.0, tris=1500, tex=256):
        """帽子：整個跟著頭骨。width＝帽寬，z＝帽底高度，y＝前後位移，squash＝壓扁比例。"""
        before = set(bpy.data.objects); imgs = set(bpy.data.images)
        bpy.ops.import_scene.gltf(filepath=os.path.abspath(path), merge_vertices=True)
        new = [o for o in bpy.data.objects if o not in before]
        meshes = [o for o in new if o.type == 'MESH']
        bpy.ops.object.select_all(action='DESELECT')
        for o in meshes: o.select_set(True)
        bpy.context.view_layer.objects.active = meshes[0]
        if len(meshes) > 1: bpy.ops.object.join()
        ob = bpy.context.view_layer.objects.active
        bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for o in new:
            if o != ob: bpy.data.objects.remove(o)
        n = sum(len(p.vertices) - 2 for p in ob.data.polygons)
        if n > tris:
            mod = ob.modifiers.new('decimate', 'DECIMATE'); mod.ratio = tris / n; mod.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.ops.object.shade_smooth()
        for img in bpy.data.images:
            if img not in imgs and img.size[0] > tex: img.scale(tex, tex)
        V = ob.data.vertices
        xs = [v.co.x for v in V]; ys = [v.co.y for v in V]; zs = [v.co.z for v in V]
        k = width / (max(xs) - min(xs)); cx = (max(xs) + min(xs)) / 2; yb = max(ys)   # yb：帽子最後緣
        for v in V: v.co = Vector(((v.co.x - cx) * k, (v.co.y - yb) * k + y, (v.co.z - min(zs)) * k * squash + z))
        ob.name = ob.data.name = name
        ob.vertex_groups.new(name='head').add([v.index for v in V], 1.0, 'REPLACE')
        ob.parent = rig.ob
        mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = rig.ob
        return ob

    def export(self, path, rig, objs=None):
        bpy.ops.object.select_all(action='DESELECT')
        rig.ob.select_set(True)
        for o in (objs or [self.ob]): o.select_set(True)
        bpy.context.view_layer.objects.active = rig.ob
        kw = dict(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=False,
                  export_animations=True, export_animation_mode='ACTIONS', export_skins=True, export_frame_range=False,
                  export_force_sampling=True, export_optimize_animation_size=True, export_materials='EXPORT',
                  export_image_format='WEBP', export_image_quality=85, export_texcoords=True, export_normals=True, export_tangents=False,
                  export_cameras=False, export_lights=False, export_extras=False, export_all_influences=False,
                  export_meshopt_compression_enable=True)
        ok = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
        bpy.ops.export_scene.gltf(**{k: v for k, v in kw.items() if k in ok})
        print('TRIPO_PLAYER exported', path, os.path.getsize(path), 'bytes')
