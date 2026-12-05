# 把 AI 圖轉 3D 服務（Tripo 等）匯出的高面數 GLB 減面、縮貼圖，轉成網頁遊戲用的 GLB。
# 用法：
#   Blender -b -P tools/blender/tripo_optimize.py -- --in art/i23d/tripo_h35_guangong.glb \
#       --out public/models/guangong_tripo.glb --tris 25000 --tex 1024 --height 3.42
# 產出的模型：原點在底部中心、面向 +Z、高度為 --height（對齊 specs.py 產生的神像尺寸）、meshopt 壓縮、WebP 貼圖。
import bpy, sys, os

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = dict(tris=25000, tex=1024, height=0.0, quality=85)
it = iter(argv)
for k in it:
    v = next(it)
    key = k.lstrip('-')
    if key == 'in': opt['src'] = v
    elif key == 'out': opt['dst'] = v
    elif key in ('tris', 'tex', 'quality'): opt[key] = int(v)
    elif key == 'height': opt['height'] = float(v)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(opt['src']))
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o != ob: bpy.data.objects.remove(o)

before = sum(len(p.vertices) - 2 for p in ob.data.polygons)
if before > opt['tris']:
    mod = ob.modifiers.new('decimate', 'DECIMATE')
    mod.ratio = opt['tris'] / before
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
after = sum(len(p.vertices) - 2 for p in ob.data.polygons)
bpy.ops.object.shade_smooth()

# 底部中心對齊原點，必要時縮放到指定高度（Blender 是 Z 朝上）
xs = [v.co.x for v in ob.data.vertices]; ys = [v.co.y for v in ob.data.vertices]; zs = [v.co.z for v in ob.data.vertices]
h = max(zs) - min(zs)
k = opt['height'] / h if opt['height'] > 0 else 1.0
cx, cy, z0 = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2, min(zs)
for v in ob.data.vertices:
    v.co.x = (v.co.x - cx) * k; v.co.y = (v.co.y - cy) * k; v.co.z = (v.co.z - z0) * k
ob.name = ob.data.name = os.path.splitext(os.path.basename(opt['dst']))[0]

for img in bpy.data.images:
    if img.size[0] > opt['tex']:
        img.scale(opt['tex'], opt['tex'])

kw = dict(filepath=os.path.abspath(opt['dst']), export_format='GLB', export_apply=True, export_yup=True,
          export_image_format='WEBP', export_image_quality=opt['quality'], export_animations=False,
          export_meshopt_compression_enable=True)
ok = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
bpy.ops.export_scene.gltf(**{a: b for a, b in kw.items() if a in ok})
print('TRIPO_OPT_DONE tris %d -> %d, height %.3f -> %.3f, file %d bytes' % (before, after, h, h * k, os.path.getsize(opt['dst'])))
