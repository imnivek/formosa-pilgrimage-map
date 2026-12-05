# 把減面後的神像 GLB 逐尊算成「正面／斜側／背面」檢查圖，再拼成總覽，用來人工檢查外觀。
# 用法：Blender -b -P tools/blender/tripo_preview.py -- <輸出.png> <a.glb> <b.glb> ...
#   每尊一列三格（0°、35°、180°），列的順序同參數順序。
import bpy, sys, os, math
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
out, files = argv[0], argv[1:]
T = 384  # 每格邊長
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
for eng in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try:
        sc.render.engine = eng; break
    except TypeError:
        pass
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
bgn = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
bgn.inputs[0].default_value = (0.93, 0.93, 0.95, 1); bgn.inputs[1].default_value = 0.8
for name, loc, energy, size in (('key', (-3.5, -4.5, 6.5), 500, 5), ('fill', (4.5, -3, 3), 150, 6), ('rim', (0.5, 4.5, 5), 400, 4)):
    L = bpy.data.lights.new(name, 'AREA'); L.energy = energy; L.size = size
    o = bpy.data.objects.new(name, L); o.location = loc; sc.collection.objects.link(o)
    o.rotation_euler = (Vector((0, 0, 1.6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
sc.view_settings.view_transform = 'Standard'
cam = bpy.data.cameras.new('cam'); cam.lens = 70
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
sc.render.resolution_x = sc.render.resolution_y = T
views = (0, 35, 180)
sheet = np.zeros((T * len(files), T * len(views), 4), np.float32)
for r, f in enumerate(files):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(f))
    new = [o for o in bpy.data.objects if o not in before]
    zs = [(o.matrix_world @ Vector(c)).z for o in new if o.type == 'MESH' for c in o.bound_box]
    h = max(zs) - min(zs); t = Vector((0, 0, min(zs) + h * 0.5)); dist = h * 2.25
    for i, deg in enumerate(views):
        a = math.radians(deg)
        co.location = t + Vector((math.sin(a) * dist, -math.cos(a) * dist, dist * 0.12))
        co.rotation_euler = (t - co.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = f'{out}_tmp.png'
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(sc.render.filepath)
        arr = np.empty(T * T * 4, np.float32); img.pixels.foreach_get(arr)
        y0 = (len(files) - 1 - r) * T
        sheet[y0:y0 + T, i * T:(i + 1) * T, :] = arr.reshape(T, T, 4)
        bpy.data.images.remove(img)
    for o in new: bpy.data.objects.remove(o)
    print('PREVIEW', os.path.basename(f), 'height %.2f' % h)
os.remove(f'{out}_tmp.png')
im = bpy.data.images.new('sheet', T * len(views), T * len(files))
im.pixels.foreach_set(sheet.ravel()); im.filepath_raw = out; im.file_format = 'PNG'; im.save()
print('PREVIEW_DONE', out)
