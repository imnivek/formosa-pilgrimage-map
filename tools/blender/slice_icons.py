# 把介面圖示設定圖（4×4 一張）切成 16 個去背小圖，存到 public/icons/ui/<名稱>.png
# 用法：Blender -b -P tools/blender/slice_icons.py -- [來源圖] [輸出邊長]
# 去背做法：從圖的四邊往內「淹水」，凡是偏冷的淺灰紫（背景與陰影）就算背景；圖示本身是暖色，會擋住淹水。
# 陰影保留成半透明的深色，貼在淺色按鈕上才有立體感。
import bpy, sys, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SRC = argv[0] if argv else os.path.join(ROOT, 'art', 'concept', 'ui_icons.png')
SIZE = int(argv[1]) if len(argv) > 1 else 128
OUT = os.path.join(ROOT, 'public', 'icons', 'ui')
NAMES = ['pray', 'chat', 'book', 'camera', 'temple', 'map', 'sound', 'lock', 'bwei', 'lot', 'lamp', 'muyu', 'beads', 'bell', 'stamp', 'compass']   # 由左到右、由上到下

img = bpy.data.images.load(SRC); W, H = img.size
px = np.empty(W * H * 4, np.float32); img.pixels.foreach_get(px)
px = px.reshape(H, W, 4)[::-1].copy()          # 轉成上到下
r, g, b = px[..., 0], px[..., 1], px[..., 2]
mx, mn = px[..., :3].max(-1), px[..., :3].min(-1)
cool = (b >= r - 0.03) & ((mx - mn) < 0.13) & (mx > 0.45)     # 背景與陰影：低彩度、不偏暖
reach = np.zeros((H, W), bool); reach[0, :] = reach[-1, :] = reach[:, 0] = reach[:, -1] = True; reach &= cool
while True:
    grow = reach.copy()
    grow[1:, :] |= reach[:-1, :]; grow[:-1, :] |= reach[1:, :]; grow[:, 1:] |= reach[:, :-1]; grow[:, :-1] |= reach[:, 1:]
    grow &= cool
    if grow.sum() == reach.sum(): break
    reach = grow
bg = np.median(px[reach][:, :3], axis=0); lum = px[..., :3].mean(-1); bl = bg.mean()
out = px.copy()
shade = np.clip((bl - lum) / bl * 2.2, 0, 0.5)               # 陰影：越暗越不透明，最多五成
out[reach, 0] = out[reach, 1] = out[reach, 2] = 0.16
out[..., 3] = np.where(reach, shade, 1.0)
# 邊緣一圈柔化，免得鋸齒
a = out[..., 3]; soft = a.copy()
soft[1:-1, 1:-1] = (a[1:-1, 1:-1] * 4 + a[:-2, 1:-1] + a[2:, 1:-1] + a[1:-1, :-2] + a[1:-1, 2:]) / 8
out[..., 3] = np.where(reach, a, soft)

os.makedirs(OUT, exist_ok=True)
cw, ch = W / 4, H / 4
for i, name in enumerate(NAMES):
    x0, y0 = int((i % 4) * cw), int((i // 4) * ch)
    cell = out[y0:int(y0 + ch), x0:int(x0 + cw)]
    solid = cell[..., 3] > 0.9
    ys, xs = np.where(solid)
    cy, cx = (ys.min() + ys.max()) // 2, (xs.min() + xs.max()) // 2
    half = int(max(ys.max() - ys.min(), xs.max() - xs.min()) / 2 * 1.1) + 2
    sq = np.zeros((half * 2, half * 2, 4), np.float32)
    sy0, sx0 = cy - half, cx - half
    for yy in range(half * 2):
        y = sy0 + yy
        if 0 <= y < cell.shape[0]:
            xa, xb = max(0, sx0), min(cell.shape[1], sx0 + half * 2)
            sq[yy, xa - sx0:xb - sx0] = cell[y, xa:xb]
    im = bpy.data.images.new(name, half * 2, half * 2, alpha=True)
    im.pixels.foreach_set(sq[::-1].ravel()); im.scale(SIZE, SIZE)
    im.filepath_raw = os.path.join(OUT, name + '.png'); im.file_format = 'PNG'; im.save()
    print('ICON', name, half * 2, '->', SIZE)
