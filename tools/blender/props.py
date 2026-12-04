# 互動道具（靜態）：筊杯、籤筒、籤、拜墊、蒲團、木魚、木魚槌、磬、光明燈、蓮花燈、念珠、雲朵
# 全部放在同一個 props.glb，遊戲端依物件名稱取用。
import math
from mathutils import Vector, Euler
PI = math.pi


def build(S, P, finish, base_palette):
    sc = S.reset_scene()
    pal = base_palette('#fbdcc6', '#2a2422')
    for n, h, r in (('bwei', '#c9302a', 0.3), ('bwei2', '#a8241f', 0.35), ('bamboo', '#c9a25a', 0.45), ('bamboo2', '#a8823f', 0.5), ('stick', '#e8d5a0', 0.5),
                    ('cush', '#c8322b', 0.6), ('cush2', '#e9b949', 0.5), ('zafu', '#6b4a8a', 0.7), ('zafu2', '#4a3266', 0.7), ('wood', '#7a4a2c', 0.4), ('wood2', '#9a6238', 0.35),
                    ('bronze', '#8a6a3a', 0.35), ('glass', '#ffd98a', 0.15), ('flame', '#ffb347', 0.2), ('petal', '#f29ab0', 0.26), ('petal2', '#f9c4d0', 0.26),
                    ('bead', '#5a3222', 0.3), ('cloud', '#f7f4ee', 0.35), ('ivory', '#f4ecdf', 0.24), ('dark', '#1f2a44', 0.3), ('green', '#4f8f5a', 0.4)):
        pal.add(n, h, r)
    pal.slots[pal.idx['bronze']] = ('bronze', '#8a6a3a', 0.35, 1.0)
    mat = S.make_material('props_mat', pal)
    objs = []
    x = [-6.0]

    def emit(name, g):
        ob = g.build(name, mat)
        ob.location = (x[0], 0, 0); x[0] += 1.1
        objs.append(ob)

    # 筊杯（單片）：一面平（陽）、一面凸（陰）；長軸沿 X，凸面朝 +Z
    g = S.Geo(pal)

    def crescent(px, py, pz):
        py = py * (0.62 if py > 0 else 1.0) + 0.42 * px * px      # 彎成新月
        return px, py, (pz if pz > 0 else pz * 0.12)
    g.ell((0, 0, 0), (0.16, 0.075, 0.055), 'bwei', 'root', seg=(22, 12), deform=crescent)
    g.ell((0, 0, -0.004), (0.15, 0.066, 0.004), 'bwei2', 'root', seg=(22, 6), deform=lambda a, b, c: (a, b * (0.62 if b > 0 else 1.0) + 0.42 * a * a, c))
    emit('bwei', g)

    # 籤筒（含一束籤）與單支籤
    g = S.Geo(pal)
    g.lathe((0, 0, 0), [(0.0, 0), (0.105, 0), (0.11, 0.02), (0.10, 0.30), (0.108, 0.32), (0.09, 0.32), (0.085, 0.04), (0.0, 0.04)], 'bamboo', 'root', nu=14,
            colors=['bamboo2', 'bamboo2', 'bamboo', 'gold', 'bamboo2', 'bamboo2', 'bamboo2'])
    g.torus((0, 0, 0.11), 0.107, 0.012, 'red', 'root', nu=14, nv=5)
    for i in range(9):
        a = 2 * PI * i / 9
        r = 0.055 if i else 0.0
        g.tube([(math.cos(a) * r, math.sin(a) * r, 0.05), (math.cos(a) * r * 1.35, math.sin(a) * r * 1.35, 0.44 + 0.02 * (i % 3))], 0.011, 'stick', 'root', nv=5)
    emit('lot_tube', g)
    g = S.Geo(pal)
    g.tube([(0, 0, 0), (0, 0, 0.40)], 0.012, 'stick', 'root', nv=5)
    g.tube([(0, 0, 0.33), (0, 0, 0.40)], 0.0135, 'red', 'root', nv=5)
    emit('lot_stick', g)

    # 拜墊（跪拜用，紅底金邊）
    g = S.Geo(pal)
    g.ell((0, 0, 0.05), (0.36, 0.28, 0.055), 'cush', 'root', sq=0.5, seg=(18, 10))
    g.torus((0, 0, 0.05), 0.33, 0.016, 'cush2', 'root', nu=4, nv=5, sy=0.78, rot=(0, 0, PI / 4))
    P.ruyi(g, (0, 0, 0.103), (0, 0, 1), 0.05, 'root', 'cush2')
    emit('cushion', g)

    # 蒲團（禪修）
    g = S.Geo(pal)
    g.ell((0, 0, 0.09), (0.34, 0.34, 0.10), 'zafu', 'root', sq=0.75, seg=(20, 10))
    g.torus((0, 0, 0.09), 0.335, 0.018, 'zafu2', 'root', nu=22, nv=5)
    g.ell((0, 0, 0.185), (0.06, 0.06, 0.012), 'gold', 'root', seg=(10, 4))
    emit('zafu', g)

    # 木魚與槌
    g = S.Geo(pal)
    g.ell((0, 0, 0.035), (0.17, 0.17, 0.035), 'cush', 'root', sq=0.7, seg=(16, 8))
    g.ell((0, 0, 0.17), (0.15, 0.13, 0.12), 'wood2', 'root', seg=(18, 12))
    g.ell((0, -0.115, 0.15), (0.11, 0.03, 0.022), 'dark', 'root', seg=(10, 6))
    g.ell((0, 0.10, 0.25), (0.05, 0.06, 0.05), 'wood', 'root', seg=(10, 8))
    emit('muyu', g)
    g = S.Geo(pal)
    g.tube([(0, 0, 0), (0, 0, 0.26)], 0.012, 'wood', 'root', nv=6)
    g.ell((0, 0, 0.28), (0.035, 0.035, 0.045), 'wood2', 'root', seg=(10, 8))
    emit('mallet', g)

    # 磬（缽形）
    g = S.Geo(pal)
    g.ell((0, 0, 0.03), (0.16, 0.16, 0.03), 'cush', 'root', sq=0.7, seg=(16, 8))
    g.lathe((0, 0, 0.05), [(0.0, 0), (0.09, 0.0), (0.15, 0.07), (0.16, 0.18), (0.145, 0.18), (0.135, 0.08), (0.0, 0.03)], 'bronze', 'root', nu=18)
    emit('qing', g)

    # 光明燈（小燈座）
    g = S.Geo(pal)
    g.lathe((0, 0, 0), [(0.0, 0), (0.10, 0), (0.11, 0.02), (0.05, 0.06), (0.05, 0.10), (0.09, 0.13), (0.0, 0.13)], 'gold', 'root', nu=14)
    g.lathe((0, 0, 0.13), [(0.075, 0), (0.085, 0.10), (0.06, 0.20), (0.0, 0.22)], 'glass', 'root', nu=14)
    g.ell((0, 0, 0.22), (0.03, 0.03, 0.05), 'flame', 'root', seg=(8, 6))
    emit('lamp', g)

    # 蓮花燈
    g = S.Geo(pal)
    g.lathe((0, 0, 0), [(0.0, 0), (0.10, 0), (0.11, 0.02), (0.0, 0.03)], 'gold', 'root', nu=14)
    for ring, (n, r, z, col) in enumerate(((8, 0.085, 0.06, 'petal'), (6, 0.05, 0.085, 'petal2'))):
        for i in range(n):
            a = 2 * PI * (i + 0.5 * ring) / n
            R = Euler((0, 0, a - PI / 2)).to_matrix() @ Euler((-0.55 + 0.3 * ring, 0, 0)).to_matrix()
            g.ell((math.cos(a) * r, math.sin(a) * r, z), (0.045, 0.018, 0.065), col, 'root', rot=R, seg=(8, 6))
    g.ell((0, 0, 0.13), (0.022, 0.022, 0.045), 'flame', 'root', seg=(8, 6))
    emit('lotus_lamp', g)

    # 念珠（一圈 27 顆＋母珠＋流蘇）
    g = S.Geo(pal)
    for i in range(27):
        a = 2 * PI * i / 27
        g.ell((math.cos(a) * 0.14, math.sin(a) * 0.14, 0), 0.0165, 'bead', 'root', seg=(8, 6))
    g.ell((0, -0.14, 0), 0.026, 'gold', 'root', seg=(8, 6))
    g.tube([(0, -0.165, 0), (0, -0.25, 0)], (0.014, 0.02), 'red', 'root', nv=5)
    emit('beads', g)

    # 雲朵
    g = S.Geo(pal)
    for cx, cy, cz, r in ((0, 0, 0.14, 0.26), (0.26, 0.02, 0.10, 0.19), (-0.27, -0.02, 0.11, 0.2), (0.12, 0.05, 0.27, 0.17), (-0.1, -0.04, 0.26, 0.16), (0.45, 0, 0.07, 0.11), (-0.46, 0, 0.07, 0.12)):
        g.ell((cx, cy, cz), (r, r * 0.8, r * 0.8), 'cloud', 'root', seg=(12, 8))
    emit('cloud', g)

    finish('props', sc, objs, None, target=(-1.0, 0, 0.1), dist=9.5, views=(0, 40), extra={'type': 'props', 'objects': [o.name for o in objs]})
