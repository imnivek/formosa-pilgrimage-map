# 把 Tripo 圖轉 3D 的單品模型（art/i23d/glb/<名稱>.glb）減面、對位，打包成遊戲用的兩個檔案：
#   public/models/props_tripo.glb  參拜道具：節點名稱、大小、原點都對齊原本的 props.glb，遊戲裡直接替換
#   public/models/kit_tripo.glb    場景單品（廟內擺設、建築構件、地圖元素、家具、帽子）：
#                                  每件底部中心在原點、最長邊為 1，實際尺寸記在 manifest.json 的 kit_tripo.items
# 用法：Blender -b -P tools/blender/tripo_items.py -- [--render]
#   只處理 art/i23d/glb/ 裡已經有的檔案；--render 會另外算檢查圖到 art/i23d/review/items_*.png
import bpy, sys, os, json, math
from mathutils import Vector, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.join(ROOT, 'art', 'i23d', 'glb')
OUT = os.path.join(ROOT, 'public', 'models')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
RENDER = '--render' in argv

# 參拜道具：rot 是匯入後先轉的角度（度，Blender 座標：Z 朝上、正面朝 -Y），讓擺法和原本的道具一致
# anchor：bottom＝底部對齊（放在地上的）、center＝中心對齊（拿在手上的）
PROPS = {
    'bwei':       dict(rot=(90, 0, 0), tris=1500, tex=256, anchor='center', zmax=1.6),   # 原本：平放、長軸沿 X
    'lot_tube':   dict(tris=5000, tex=512),
    'cushion':    dict(tris=2500, tex=512, zmax=1.3),   # zmax：高度最多是原本的幾倍，超過就壓扁（跪、坐的高度是照原本調的）
    'zafu':       dict(tris=3000, tex=512, zmax=1.2),
    'muyu':       dict(tris=4000, tex=512),
    'qing':       dict(tris=3000, tex=512),
    'mallet':     dict(rot=(0, 90, 0), tris=1200, tex=256, anchor='bottom'),    # 原本：握柄朝下、槌頭朝上
    'beads':      dict(rot=(-90, 0, 0), tris=3000, tex=256, anchor='center'),   # 原本：平放、流蘇朝 -Y
    'lamp':       dict(tris=3000, tex=512),
    'lotus_lamp': dict(tris=4000, tex=512),
}
# 場景單品：沒列 tris／tex 的用預設
KIT_DEFAULT = dict(tris=4000, tex=512)
KIT = {
    # 廟內擺設與建築構件
    'burner': dict(tris=5000, tex=1024), 'offering_table': dict(tris=4000, tex=1024), 'lantern': dict(tris=900),
    'bell': dict(tris=5000), 'drum': dict(tris=5000), 'flower_pot': dict(tris=1600), 'cabinet': dict(tris=4000),
    'stone_lion': dict(tris=5000, tex=1024), 'dragon_column': dict(tris=3000, tex=512), 'ridge_dragons': dict(tris=3000, tex=512),
    'balustrade': dict(tris=600), 'tree': dict(tris=1300),
    # 地圖
    # 交通工具的概念圖是側面（車頭朝左），轉 90 度讓車頭朝前（遊戲裡前進方向）
    'map_temple': dict(tris=3000), 'mountain': dict(tris=1200, tex=256), 'snow_mountain': dict(tris=1500, tex=256), 'tree_cluster': dict(tris=600, tex=256),
    'cloud': dict(tris=1500, tex=256), 'station': dict(tris=2000), 'bus': dict(tris=3000, rot=(0, 0, 90)), 'train': dict(tris=4000, rot=(0, 0, 90)), 'hsr': dict(tris=3000, rot=(0, 0, 90)),
    'plane': dict(tris=3000, rot=(0, 0, 90)), 'islet': dict(tris=2000), 'pine': dict(tris=1200, tex=256),
    # 玩家的家
    'altar_table': dict(tris=4000), 'shelf': dict(tris=3000), 'desk': dict(tris=4000), 'bed': dict(tris=3000), 'tea_table': dict(tris=4000),
    'stone_lantern': dict(tris=3000), 'bamboo': dict(tris=3000), 'gate': dict(tris=4000), 'stepping_stone': dict(tris=600, tex=256),
    # 帽子（掛在玩家頭上）
    'douli': dict(tris=1500, tex=256), 'cap': dict(tris=2000, tex=256),
}


def tri_count(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


def bbox(ob):
    xs = [v.co.x for v in ob.data.vertices]; ys = [v.co.y for v in ob.data.vertices]; zs = [v.co.z for v in ob.data.vertices]
    return Vector((min(xs), min(ys), min(zs))), Vector((max(xs), max(ys), max(zs)))


def load(name, tris, tex, rot=(0, 0, 0)):
    path = os.path.join(SRC, name + '.glb')
    if not os.path.exists(path):
        return None
    before = set(bpy.data.objects); imgs = set(bpy.data.images)
    bpy.ops.import_scene.gltf(filepath=path, merge_vertices=True)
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
    n = tri_count(ob)
    if n > tris:
        mod = ob.modifiers.new('decimate', 'DECIMATE'); mod.ratio = tris / n; mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if any(rot):
        ob.rotation_mode = 'XYZ'   # glTF 匯入的物件預設是四元數，不改的話歐拉角不會生效
        ob.rotation_euler = Euler([math.radians(a) for a in rot], 'XYZ')
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    bpy.ops.object.shade_smooth()
    for img in bpy.data.images:
        if img not in imgs and img.size[0] > tex: img.scale(tex, tex)
    # 圖轉 3D 的材質常帶透明或體積擴充，遊戲裡一律當不透明
    for m in ob.data.materials:
        if m: m.blend_method = 'OPAQUE' if hasattr(m, 'blend_method') else m.blend_method
    ob.name = ob.data.name = name
    return ob


def export(path, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
              export_image_format='WEBP', export_image_quality=85, export_animations=False, export_meshopt_compression_enable=True)
    ok = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    bpy.ops.export_scene.gltf(**{a: b for a, b in kw.items() if a in ok})
    return os.path.getsize(path)


bpy.ops.wm.read_factory_settings(use_empty=True)

# ── 原本道具的包圍盒（相對各自原點） ──
bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, 'props.glb'))
ORIG = {}
for o in list(bpy.context.scene.objects):
    if o.parent is None and o.type == 'MESH':
        pts = [Vector(c) for c in o.bound_box]   # 本地座標，原點就是物件原點
        ORIG[o.name] = (Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))) * o.scale.x,
                        Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))) * o.scale.x)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

props = []
for name, cfg in PROPS.items():
    ob = load(name, cfg['tris'], cfg['tex'], cfg.get('rot', (0, 0, 0)))
    if not ob or name not in ORIG: continue
    (a0, a1), (b0, b1) = ORIG[name], bbox(ob)
    k = max(a1 - a0) / max(b1 - b0)
    kz = k
    if 'zmax' in cfg: kz = min(k, (a1.z - a0.z) * cfg['zmax'] / (b1.z - b0.z))
    ca, cb = (a0 + a1) / 2, (b0 + b1) / 2
    for v in ob.data.vertices:
        p = (v.co - cb) * k + ca
        p.z = (v.co.z - b0.z) * kz + a0.z if cfg.get('anchor', 'bottom') == 'bottom' else (v.co.z - cb.z) * kz + ca.z
        v.co = p
    b0, b1 = bbox(ob); k = 1
    props.append(ob)
    print('PROP %-11s tris %5d  orig %s  new %s' % (name, tri_count(ob), tuple(round(x, 2) for x in a1 - a0), tuple(round(x * k, 2) for x in b1 - b0)))

kit = []; dims = {}
for name, cfg in KIT.items():
    c = {**KIT_DEFAULT, **cfg}
    ob = load(name, c['tris'], c['tex'], c.get('rot', (0, 0, 0)))
    if not ob: continue
    b0, b1 = bbox(ob); d = b1 - b0; k = 1 / max(d)
    cx, cy = (b0.x + b1.x) / 2, (b0.y + b1.y) / 2
    for v in ob.data.vertices:
        v.co = Vector(((v.co.x - cx) * k, (v.co.y - cy) * k, (v.co.z - b0.z) * k))
    dims[name] = [round(d.x * k, 3), round(d.z * k, 3), round(d.y * k, 3)]   # 寬、高、深（最長邊＝1）
    kit.append(ob)
    print('KIT  %-15s tris %5d  w/h/d %s' % (name, tri_count(ob), dims[name]))

mp = os.path.join(OUT, 'manifest.json')
manifest = json.load(open(mp))
if props:
    print('TRIPO_ITEMS props_tripo.glb', export(os.path.join(OUT, 'props_tripo.glb'), props), 'bytes,', len(props), 'items')
    manifest['props_tripo'] = {'type': 'props', 'items': [o.name for o in props], 'source': 'tripo-h3.5'}
if kit:
    print('TRIPO_ITEMS kit_tripo.glb', export(os.path.join(OUT, 'kit_tripo.glb'), kit), 'bytes,', len(kit), 'items')
    manifest['kit_tripo'] = {'type': 'kit', 'items': dims, 'source': 'tripo-h3.5'}
json.dump(manifest, open(mp, 'w'), ensure_ascii=False, indent=1)

# ── 檢查圖：每件正面略俯視，排成格子 ──
if RENDER and (props or kit):
    import numpy as np
    sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
        try:
            sc.render.engine = eng; break
        except TypeError:
            pass
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (0.93, 0.93, 0.95, 1); bg.inputs[1].default_value = 0.9
    for nm, loc, energy, size in (('key', (-3.5, -4.5, 6.5), 500, 5), ('fill', (4.5, -3, 3), 160, 6), ('rim', (0.5, 4.5, 5), 300, 4)):
        L = bpy.data.lights.new(nm, 'AREA'); L.energy = energy; L.size = size
        o = bpy.data.objects.new(nm, L); o.location = loc; sc.collection.objects.link(o)
        o.rotation_euler = (Vector((0, 0, 0.5)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.cameras.new('cam'); cam.lens = 70
    co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
    T = 256; sc.render.resolution_x = sc.render.resolution_y = T
    os.makedirs(os.path.join(ROOT, 'art', 'i23d', 'review'), exist_ok=True)
    for label, objs in (('props', props), ('kit', kit)):
        if not objs: continue
        cols = 6; rows = (len(objs) + cols - 1) // cols
        sheet = np.ones((T * rows, T * cols, 4), np.float32)
        for o in props + kit: o.hide_render = True
        for i, o in enumerate(objs):
            o.hide_render = False
            b0, b1 = bbox(o); c = (b0 + b1) / 2; r = (b1 - b0).length / 2
            dist = r * 6.2
            co.location = c + Vector((math.sin(0.5) * dist, -math.cos(0.5) * dist, dist * 0.35))
            co.rotation_euler = (c - co.location).to_track_quat('-Z', 'Y').to_euler()
            for L in ('key', 'fill', 'rim'):
                lo = bpy.data.objects[L]; lo.scale = (r * 1.2,) * 3
            sc.render.filepath = os.path.join(ROOT, 'art', 'i23d', 'review', '_tmp.png')
            bpy.ops.render.render(write_still=True)
            img = bpy.data.images.load(sc.render.filepath)
            arr = np.empty(T * T * 4, np.float32); img.pixels.foreach_get(arr); bpy.data.images.remove(img)
            y0 = (rows - 1 - i // cols) * T; x0 = (i % cols) * T
            sheet[y0:y0 + T, x0:x0 + T, :] = arr.reshape(T, T, 4)
            o.hide_render = True
        out = os.path.join(ROOT, 'art', 'i23d', 'review', f'items_{label}.png')
        im = bpy.data.images.new('sheet', T * cols, T * rows); im.pixels.foreach_set(sheet.ravel()); im.filepath_raw = out; im.file_format = 'PNG'; im.save()
        print('TRIPO_ITEMS review', out, [o.name for o in objs])
    os.remove(os.path.join(ROOT, 'art', 'i23d', 'review', '_tmp.png'))
