# 神民產生器・進入點
# 用法：/Applications/Blender.app/Contents/MacOS/Blender -b -P tools/blender/build.py -- [--only 名稱,名稱] [--render] [--no-export]
# 產出：public/models/*.glb、public/models/manifest.json、art/preview/*.png
import bpy, sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from mathutils import Vector, Euler
import shenmin as S
import parts as P
from specs import DEITIES, PILGRIM

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'public', 'models')
PREV = os.path.join(ROOT, 'art', 'preview')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ONLY = set(argv[argv.index('--only') + 1].split(',')) if '--only' in argv else None
RENDER = '--render' in argv
EXPORT = '--no-export' not in argv
PLAYER_MESH = argv[argv.index('--player-mesh') + 1] if '--player-mesh' in argv else None   # Tripo 玩家模型：改綁到信眾骨架，輸出 pilgrim_tripo.glb
os.makedirs(OUT, exist_ok=True); os.makedirs(PREV, exist_ok=True)
MANIFEST_PATH = os.path.join(OUT, 'manifest.json')
manifest = json.load(open(MANIFEST_PATH)) if os.path.exists(MANIFEST_PATH) else {}
PI = math.pi
E = lambda x=0, y=0, z=0: Euler((x, y, z), 'XYZ').to_matrix()


def want(name):
    return ONLY is None or name in ONLY


def darker(hx, k=0.8):
    r, g, b = S.hex3(hx)
    return '#%02x%02x%02x' % (int(r * k * 255), int(g * k * 255), int(b * k * 255))


def mix(h1, h2, t):
    a, b = S.hex3(h1), S.hex3(h2)
    return '#%02x%02x%02x' % tuple(int((a[i] * (1 - t) + b[i] * t) * 255) for i in range(3))


def base_palette(skin, hair):
    pal = S.Palette()
    pal.add('skin', skin, 0.50); pal.add('skin2', mix(skin, '#e8785a', 0.30), 0.50); pal.add('blush', mix(skin, '#ff6f7d', 0.55), 0.55)
    pal.add('eye', '#2a1a14', 0.06); pal.add('eyew', '#fffdf8', 0.15); pal.add('hi', '#ffffff', 0.05)
    pal.add('brow', darker(hair, 0.9), 0.5); pal.add('mouth', '#a8443a', 0.4); pal.add('hair', hair, 0.28)
    pal.add('white', '#fbf8f1', 0.22); pal.add('gold', '#e8b23a', 0.24, 1.0); pal.add('gold2', '#b9862a', 0.30, 1.0); pal.add('red', '#d23a2e', 0.30)
    return pal


def finish(name, sc, objs, rig, target, dist, views=(0, 35, 90, 180), frame=None, extra=None, poses=None):
    if EXPORT:
        S.export_glb(os.path.join(OUT, name + '.glb'), ([rig.ob] if rig else []) + objs)
    manifest[name] = extra or {}
    if RENDER:
        S.setup_studio(sc)
        S.render_views(sc, os.path.join(PREV, name), target=target, dist=dist, views=views, frame=frame, rig=rig)
        if poses:
            for i in range(0, len(poses), 5):
                S.render_views(sc, os.path.join(PREV, f'{name}_pose{i // 5}'), target=target, dist=dist, views=poses[i:i + 5], rig=rig)


# ══════════ 神像 ══════════
def build_deity(key, sp):
    sc = S.reset_scene()
    col = sp['colors']
    pal = base_palette(sp.get('skin', '#fbdcc6'), sp.get('hair', '#2a2422'))
    pal.add('ivory', '#f4ecdf', 0.24); pal.add('main', col['main'], 0.24); pal.add('inner', col['inner'], 0.26)
    pal.add('accent', col['accent'], 0.26); pal.add('dark', col['dark'], 0.30); pal.add('sub', col.get('sub', col['dark']), 0.30)
    pal.add('throne', col.get('throne', '#1f2a44'), 0.30); pal.add('petal', '#f29ab0', 0.26); pal.add('petal2', '#f9c4d0', 0.26)
    pal.add('leaf', '#7fb77e', 0.35); pal.add('leaf2', '#4f8f5a', 0.4); pal.add('wood', '#7a4a2c', 0.5); pal.add('amber', '#d9a441', 0.3); pal.add('peach', '#ff9d8a', 0.35)
    g = S.Geo(pal)
    posture = sp['posture']
    sh = P.seat(g, sp['seat'])
    hz = sh if posture != 'stand' else sh + 0.95
    base_z = 0.0 if posture != 'stand' else sh - 0.02
    P.deity_body(g, hz, sp)
    held = dict(sp.get('held', {}))
    joints = {'root': ((0, 0, 0), None), 'hips': ((0, 0, hz), 'root'), 'spine': ((0, 0, hz + 0.30), 'hips'), 'head': ((0, 0, hz + 1.02), 'spine'),
              'beard': ((0, -0.45, hz + 1.12), 'head'), 'halo': ((0, 0.42, hz + 1.30), 'spine')}
    grip_alias = {'tablet_hand': 'tablet', 'vajra_hand': 'vajra'}
    for s, sd in P.SIDES:
        h = held.get(sd)
        Sh, El, Wr = P.arm_joints(hz, s, grip_alias.get(h, h), posture)
        joints[f'arm_{sd}'] = (tuple(Sh), 'spine'); joints[f'fore_{sd}'] = (tuple(El), f'arm_{sd}'); joints[f'hand_{sd}'] = (tuple(Wr), f'fore_{sd}')
        hp = P.deity_arm(g, s, sd, Sh, El, Wr, sp)
        if h and h not in grip_alias:
            P.held_item(g, h, hp, s, sd, hz, base_z)
    c = P.Ctx(g, (0, -0.02, hz + 1.50), (0.64, 0.56, 0.54))
    P.face(c, sp)
    P.headwear(c, sp.get('head'), sp)
    P.beard(c, sp.get('beard'))
    if sp.get('halo', True):
        P.halo(g, (0, 0.42, hz + 1.30), 1.22)
    rig = S.Rig(key, joints)
    ob = g.build(key + '_mesh', S.make_material(key + '_mat', pal), rig.ob)

    # 動作：idle（呼吸、微微點頭、鬚動）、bless（賜福：抬手點頭）
    n = 240
    rig.begin('idle')
    for f in range(0, n + 1, 20):
        ph = 2 * PI * f / n
        rig.key(f, {'head': (0.03 * math.sin(ph), 0.03 * math.sin(2 * ph), 0.06 * math.sin(ph)), 'beard': (0.05 * math.sin(2 * ph + 1), 0, 0),
                    'fore_L': (0.03 * math.sin(2 * ph), 0, 0), 'fore_R': (0.03 * math.sin(2 * ph + 0.6), 0, 0)},
                {'spine': (0, 0, 0.016 * math.sin(2 * ph))})
    rig.end()
    busy = {'guandao', 'spear', 'staff', 'thread_staff', 'xizhang'}
    both = held.get('R') in ('tablet', 'vajra')
    side = 'L' if held.get('R') in busy else 'R'
    sgn = 1 if side == 'L' else -1
    rest = rig.pos(f'hand_{side}')
    up = rest + Vector((sgn * 0.10, -0.12, 0.34))
    rig.begin('bless')

    def pose(k, sway=0.0):
        r = {'head': (0.16 * k, 0, 0), 'spine': (0.05 * k, 0, 0), 'beard': (-0.06 * k, 0, 0)}
        Ps = E(0.05 * k)
        if both:
            for s2, sd2 in P.SIDES:
                r.update(rig.arm_ik(sd2, rig.pos(f'hand_{sd2}') + Vector((0, -0.04 * k, 0.12 * k)), (s2, 0.3, -0.6), Ps))
        else:
            r.update(rig.arm_ik(side, rest.lerp(up, k) + Vector((sgn * sway, 0, 0)), (sgn, 0.3, -0.6), Ps))
        return r
    for f, k, sw in ((0, 0, 0), (14, 1, 0), (24, 1, 0.05), (34, 1, -0.03), (44, 1, 0), (64, 0, 0)):
        rig.key(f, pose(k, sw))
    rig.end()
    top = hz + 2.6
    finish(key, sc, [ob], rig, target=(0, 0, top * 0.5), dist=top * 2.55, views=(0, 35, 180, (20, 'bless', 24)), extra={'type': 'deity', 'name': sp['name'], 'height': round(top, 2), 'palette': pal.manifest()})


# ══════════ 十八羅漢（靜態小像） ══════════
def build_luohan():
    sc = S.reset_scene()
    pal = base_palette('#f6d7b8', '#2a2422')
    pal.add('ivory', '#f4ecdf', 0.24); pal.add('main', '#dba63f', 0.24); pal.add('inner', '#b5302a', 0.26); pal.add('dark', '#7a2520', 0.3)
    g = S.Geo(pal)
    g.lathe((0, 0, 0), [(0.86, 0), (0.90, 0.05), (0.86, 0.16), (0.0, 0.16)], 'inner', 'root', nu=20, colors=['gold', 'inner', 'inner'])
    hz = 0.16
    P.deity_body(g, hz, dict(posture='lotus'))
    for s, sd in P.SIDES:
        Sh, El, Wr = P.arm_joints(hz, s, 'tablet', 'lotus')
        P.deity_arm(g, s, sd, Sh, El, Wr - Vector((0, 0, 0.16)), {})
    c = P.Ctx(g, (0, -0.02, hz + 1.50), (0.64, 0.56, 0.54))
    P.face(c, dict(eyes='smile', brows='gentle', ears='long', urna=True))
    ob = g.build('luohan_mesh', S.make_material('luohan_mat', pal))
    finish('luohan', sc, [ob], None, target=(0, 0, 1.1), dist=6.2, extra={'type': 'static', 'height': 2.2})


# ══════════ 信眾 ══════════
def build_pilgrim():
    sc = S.reset_scene()
    pal = base_palette(PILGRIM['skin'], PILGRIM['hair'])
    pal.add('top', PILGRIM['top'], 0.28); pal.add('top2', darker(PILGRIM['top'], 0.82), 0.3); pal.add('pants', PILGRIM['pants'], 0.4)
    pal.add('shoe', '#f6f2ea', 0.3); pal.add('sole', '#d23a2e', 0.4); pal.add('straw', '#e2c58a', 0.7); pal.add('straw2', '#c9a868', 0.7); pal.add('cap', '#f6c945', 0.3)
    J = {'root': ((0, 0, 0), None), 'hips': ((0, 0, 0.42), 'root'), 'spine': ((0, 0, 0.46), 'hips'), 'head': ((0, 0, 0.84), 'spine')}
    for s, sd in P.SIDES:
        J[f'arm_{sd}'] = ((s * 0.245, 0, 0.765), 'spine'); J[f'fore_{sd}'] = ((s * 0.315, 0, 0.615), f'arm_{sd}'); J[f'hand_{sd}'] = ((s * 0.355, -0.01, 0.475), f'fore_{sd}')
        J[f'leg_{sd}'] = ((s * 0.105, 0, 0.40), 'hips'); J[f'shin_{sd}'] = ((s * 0.105, 0, 0.23), f'leg_{sd}')
    tp = None
    if PLAYER_MESH:
        from tripo_player import TripoPlayer
        tp = TripoPlayer(PLAYER_MESH); tp.fit(J)
    rig = S.Rig('pilgrim', J)
    mat = S.make_material('pilgrim_mat', pal)
    V = lambda k: rig.pos(k)

    if tp:
        # 基準模型（短髮＋朝聖帽T）拆成 hair_0／body_0；其他髮型只取頭、其他服裝只取身體；帽子另外掛在頭上
        tp.bind(rig)
        src = os.path.dirname(os.path.abspath(PLAYER_MESH))
        neck = tp.neck
        hv = [v.co for v in tp.ob.data.vertices if v.co.z > neck + 0.42]            # 耳朵以上的頭殼
        skull = max(abs(c.x) for c in hv) * 2; back = max(c.y for c in hv); front = min(c.y for c in hv)
        objs = tp.split(rig, head='hair_0', body='body_0')
        for kind, part in (('hair', 'hair'), ('outfit', 'body')):
            for i in range(1, 5):
                f = os.path.join(src, f'player_{kind}{i}.glb')
                if not os.path.exists(f): continue
                v = TripoPlayer(f, tris=14000, tex=768 if kind == 'hair' else 512, neck_ref=neck); v.adopt(tp); v.bind(rig)
                objs += v.split(rig, head=f'hair_{i}' if kind == 'hair' else None, body=f'body_{i}' if kind == 'outfit' else None)
        hats = 0
        for i, (nm, wk, zk, sq) in enumerate((('douli', 1.5, 0.67, 0.85), ('cap', 1.1, 0.5, 0.6)), 1):
            f = os.path.join(src, nm + '.glb')
            if not os.path.exists(f): continue
            w = skull * wk
            # 斗笠置中在頭頂；進香帽後緣對齊後腦勺、帽簷朝前
            y = back + (w / 2 - (back - front) / 2 if nm == 'douli' else 0.03)
            objs.append(TripoPlayer.hat(rig, f, f'hat_{i}', w, neck + (1.505 - neck) * zk, y=y, squash=sq, tris=1500 if nm == 'douli' else 2000)); hats = i
        print('TRIPO_PLAYER parts', [o.name for o in objs], 'skull %.3f' % skull)
    else:
        g = S.Geo(pal)
        # 軀幹（連帽上衣）
        g.ell((0, 0, 0.635), (0.215, 0.18, 0.25), 'top', 'spine', seg=(20, 14), deform=P.bean)
        g.torus((0, 0, 0.475), 0.192, 0.02, 'gold', 'spine', nu=22, nv=6, sy=0.84)
        g.ell((0, 0.10, 0.83), (0.18, 0.12, 0.085), 'top', 'spine', seg=(12, 8))                # 帽兜
        g.torus((0, 0, 0.855), 0.125, 0.026, 'top2', 'spine', nu=16, nv=6)
        for s, _ in P.SIDES:                                                                      # 帽繩
            g.tube([(s * 0.05, -0.15, 0.84), (s * 0.06, -0.19, 0.72)], 0.012, 'gold', 'spine', nv=5)
        g.ell((0, -0.185, 0.66), (0.05, 0.02, 0.065), 'red', 'spine', sq=0.55, seg=(8, 6))        # 平安符
        g.ell((0, -0.203, 0.665), (0.028, 0.008, 0.028), 'gold', 'spine', seg=(8, 4))
        g.ell((0, 0, 0.40), (0.19, 0.16, 0.10), 'pants', 'hips', seg=(16, 10))                    # 臀
        for s, sd in P.SIDES:
            g.cap(V(f'arm_{sd}'), V(f'fore_{sd}'), 0.075, 0.07, 'top', f'arm_{sd}', nu=10, h=3)
            w = V(f'hand_{sd}'); d = (w - V(f'fore_{sd}')).normalized()
            g.cap(V(f'fore_{sd}'), w - d * 0.01, 0.07, 0.078, 'top', f'fore_{sd}', nu=10, h=3)
            g.tube(P.ring_pts(w, d, 0.076, 14), 0.014, 'gold', f'fore_{sd}', nv=5, closed=True)
            g.ell(w + Vector((0, 0, -0.065)), (0.068, 0.07, 0.075), 'skin', f'hand_{sd}', seg=(12, 10))
            g.ell(w + Vector((-s * 0.035, -0.05, -0.045)), 0.03, 'skin', f'hand_{sd}', seg=(8, 6))
            g.cap(V(f'leg_{sd}'), V(f'shin_{sd}'), 0.095, 0.09, 'pants', f'leg_{sd}', nu=10, h=3)
            g.cap(V(f'shin_{sd}'), (s * 0.105, 0, 0.10), 0.09, 0.095, 'pants', f'shin_{sd}', nu=10, h=3)
            g.tube([(s * 0.20, 0, 0.36), (s * 0.20, 0, 0.12)], 0.011, 'gold', f'shin_{sd}', nv=5)
            g.ell((s * 0.105, -0.035, 0.065), (0.10, 0.155, 0.068), 'shoe', f'shin_{sd}', seg=(14, 10))
            g.ell((s * 0.105, -0.035, 0.022), (0.105, 0.16, 0.024), 'sole', f'shin_{sd}', seg=(14, 6))
        c = P.Ctx(g, (0, -0.005, 1.16), (0.40, 0.36, 0.345))
        P.face(c, dict(eyes='round', brows='bold', mouth='smile'))
        objs = [g.build('body', mat, rig.ob)]
        for i in range(PILGRIM['hair_styles']):
            gh = S.Geo(pal); P.pilgrim_hair(P.Ctx(gh, c.hc, c.hr), i); objs.append(gh.build(f'hair_{i}', mat, rig.ob))
        for i in range(1, PILGRIM['hats']):
            gh = S.Geo(pal); P.pilgrim_hat(P.Ctx(gh, c.hc, c.hr), i); objs.append(gh.build(f'hat_{i}', mat, rig.ob))

    # ── 動作 ──
    SP = V('spine')

    def hands(targets, spine=0.0, off=(0, 0, 0), pole=None, hd=None, twist=0.0):
        """targets: {'L': (x,y,z), 'R': ...} 為「身體直立時」的手腕位置，會跟著上身前傾一起轉。"""
        Ps = E(spine, 0, twist); out = {}
        for s, sd in P.SIDES:
            if sd not in targets:
                continue
            t = SP + Vector(off) + Ps @ (Vector(targets[sd]) - SP)
            hdir = Ps @ Vector(hd[sd]) if hd else None
            out.update(rig.arm_ik(sd, t, pole or (s, 0.35, -0.5), Ps, hdir, off))
        return out

    def pray(spine=0.0, head=0.10, lift=0.0, off=(0, 0, 0), extra=None):
        r = {'spine': E(spine), 'head': (head, 0, 0)}
        r.update(hands({'L': (0.045, -0.27, 0.665 + lift), 'R': (-0.045, -0.27, 0.665 + lift)}, spine, off,
                       hd={'L': (-0.30, -0.12, 1), 'R': (0.30, -0.12, 1)}))
        if extra:
            r.update(extra)
        return r

    def kneel(sit=0.0, base=0.10):
        """跪姿：sit=0 直跪、1 跪坐。回傳（腿的旋轉, 髖位移）。"""
        a = 0.66 * sit; th = 0.17
        dz = (0.095 + base + th * math.cos(a)) - 0.40; dy = th * math.sin(a)
        legs = {}
        for _, sd in P.SIDES:
            legs[f'leg_{sd}'] = (-a, 0, 0); legs[f'shin_{sd}'] = (PI / 2 - 0.12 + a, 0, 0)
        return legs, (0, dy, dz)

    # idle
    rig.begin('idle')
    for f, k in ((0, 0), (24, 1), (48, 0)):
        rig.key(f, {'head': (0.03 * k, 0, 0), 'arm_L': (0, -0.04 * k, 0), 'arm_R': (0, 0.04 * k, 0), 'spine': (0.015 * k, 0, 0)}, {'hips': (0, 0, -0.006 * k)})
    rig.end()
    # walk
    rig.begin('walk')

    def step(m):   # m=+1：左腳在前
        L, R = ('L', 'R') if m > 0 else ('R', 'L')
        return ({f'leg_{L}': (-0.70, 0, 0), f'shin_{L}': (0.12, 0, 0), f'leg_{R}': (0.48, 0, 0), f'shin_{R}': (0.55, 0, 0),
                 f'arm_{L}': (0.62, 0, 0), f'fore_{L}': (-0.20, 0, 0), f'arm_{R}': (-0.62, 0, 0), f'fore_{R}': (-0.55, 0, 0),
                 'spine': (0.07, 0, 0.10 * m), 'head': (-0.03, 0, -0.08 * m)}, {'hips': (0, 0, -0.014)})

    def passing(m):  # m=+1：右腳正往前擺
        L, R = ('L', 'R') if m > 0 else ('R', 'L')
        return ({f'leg_{L}': (0.05, 0, 0), f'leg_{R}': (-0.22, 0, 0), f'shin_{R}': (1.05, 0, 0), f'fore_{L}': (-0.3, 0, 0), f'fore_{R}': (-0.3, 0, 0),
                 'spine': (0.07, 0, 0)}, {'hips': (0, 0, 0.022)})
    for f, (r, l) in ((0, step(1)), (4, passing(1)), (8, step(-1)), (12, passing(-1)), (16, step(1))):
        rig.key(f, r, l)
    rig.end()
    # pray：合十
    rig.begin('pray')
    for f, k in ((0, 0), (24, 1), (48, 0)):
        rig.key(f, pray(0.03 * k, 0.12, 0.006 * k))
    rig.end()
    # bow：合十鞠躬
    rig.begin('bow')
    for f, sp_, hd_, y in ((0, 0, 0.12, 0), (9, 0.78, 0.25, 0.05), (16, 0.78, 0.25, 0.05), (30, 0, 0.12, 0)):
        rig.key(f, pray(sp_, hd_, 0, (0, y, 0)), {'hips': (0, y, 0)})
    rig.end()
    # 跪：kneel_in → kneel（循環）→ kowtow（叩首）→ kneel_out
    kl, koff = kneel(0)
    rig.begin('kneel_in')
    rig.key(0, pray()); rig.key(8, pray(0.25, 0.1, 0, (0, 0, koff[2] * 0.5), {**{k: (v[0] * 0.6, 0, 0) for k, v in kl.items()}}), {'hips': (0, 0, koff[2] * 0.5)})
    rig.key(18, pray(0, 0.1, 0, koff, kl), {'hips': koff})
    rig.end()
    rig.begin('kneel')
    for f, k in ((0, 0), (24, 1), (48, 0)):
        rig.key(f, pray(0.03 * k, 0.12, 0.006 * k, koff, kl), {'hips': koff})
    rig.end()
    sl, soff = kneel(1)
    rig.begin('kowtow')
    floor = {'L': (0.15, -0.20, -0.10), 'R': (-0.15, -0.20, -0.10)}

    def down(k):   # k=1 伏地
        off = Vector(koff).lerp(Vector(soff), k)
        legs = {kk: (kl[kk][0] + (sl[kk][0] - kl[kk][0]) * k, 0, 0) for kk in kl}
        sp_ = 1.38 * k
        r = {'spine': E(sp_), 'head': (0.12 + 0.10 * k, 0, 0), **legs}
        tg = {sd: tuple(Vector((0.045 * s, -0.27, 0.665)).lerp(Vector((s * 0.16, -0.30, 1.02)), k)) for s, sd in P.SIDES}
        r.update(hands(tg, sp_, tuple(off), hd={'L': (-0.3 * (1 - k), -0.12, 1), 'R': (0.3 * (1 - k), -0.12, 1)}))
        return r, {'hips': tuple(off)}
    for f, k in ((0, 0), (8, 0.45), (18, 1), (30, 1), (42, 0.4), (52, 0)):
        rig.key(f, *down(k))
    rig.end()
    rig.begin('kneel_out')
    rig.key(0, pray(0, 0.1, 0, koff, kl), {'hips': koff})
    rig.key(9, pray(0.3, 0.1, 0, (0, 0, koff[2] * 0.5), {k: (v[0] * 0.6, 0, 0) for k, v in kl.items()}), {'hips': (0, 0, koff[2] * 0.5)})
    rig.key(18, pray())
    rig.end()
    # throw：擲筊（捧筊齊眉 → 往前下方擲出 → 低頭看結果）
    rig.begin('throw')
    cup = lambda z, y=-0.27, x=0.05: {'L': (x, y, z), 'R': (-x, y, z)}
    up_hd = {'L': (-0.3, -0.12, 1), 'R': (0.3, -0.12, 1)}; fw_hd = {'L': (0, -1, -0.2), 'R': (0, -1, -0.2)}
    rig.key(0, {'spine': E(0), 'head': (0.1, 0, 0), **hands(cup(0.665), 0, hd=up_hd)})
    rig.key(10, {'spine': E(-0.04), 'head': (0.18, 0, 0), **hands(cup(0.93, -0.30), -0.04, hd=up_hd)})
    rig.key(20, {'spine': E(-0.04), 'head': (0.18, 0, 0), **hands(cup(0.94, -0.30), -0.04, hd=up_hd)})
    rig.key(27, {'spine': E(0.30), 'head': (0.15, 0, 0), **hands(cup(0.56, -0.42, 0.07), 0.30, hd=fw_hd)})
    rig.key(31, {'spine': E(0.34), 'head': (0.22, 0, 0), **hands(cup(0.52, -0.40, 0.20), 0.34, hd=fw_hd)})
    rig.key(46, {'spine': E(0.26), 'head': (0.30, 0, 0), **hands(cup(0.55, -0.30, 0.20), 0.26, hd=fw_hd)})
    rig.end()
    # shake：搖籤筒（雙手捧筒，斜向前上下搖）
    rig.begin('shake')
    for f, k in ((0, 0), (3, 1), (6, 0), (9, -1), (12, 0)):
        rig.key(f, {'spine': E(0.14), 'head': (0.16, 0, 0), **hands({'L': (0.10, -0.33, 0.60 + 0.045 * k), 'R': (-0.10, -0.33, 0.60 + 0.045 * k)}, 0.14, hd={'L': (-0.5, -0.5, 0.6), 'R': (0.5, -0.5, 0.6)})})
    rig.end()
    # knock：敲木魚（左手單掌、右手敲）
    rig.begin('knock')
    for f, z, y in ((0, 0.74, -0.24), (4, 0.52, -0.36), (6, 0.50, -0.37), (12, 0.74, -0.24)):
        rig.key(f, {'head': (0.12, 0, 0), **hands({'L': (0.03, -0.26, 0.67), 'R': (-0.20, y, z)}, 0, hd={'L': (-0.3, -0.12, 1), 'R': (0, -0.8, -0.6)})})
    rig.end()
    # offer：奉獻／點燈（雙手捧起）
    rig.begin('offer')
    for f, z, y, hd_ in ((0, 0.62, -0.32, 0.1), (12, 0.98, -0.40, -0.12), (26, 0.98, -0.40, -0.12), (40, 0.62, -0.32, 0.1)):
        rig.key(f, {'head': (hd_, 0, 0), **hands({'L': (0.10, y, z), 'R': (-0.10, y, z)}, 0, hd={'L': (-0.4, -0.7, 0.4), 'R': (0.4, -0.7, 0.4)})})
    rig.end()
    # wash：淨手
    rig.begin('wash')
    for f, k in ((0, 1), (6, -1), (12, 1)):
        rig.key(f, {'spine': E(0.30), 'head': (0.2, 0, 0), **hands({'L': (0.07, -0.38 + 0.035 * k, 0.56), 'R': (-0.07, -0.38 - 0.035 * k, 0.56)}, 0.30, hd={'L': (-0.6, -0.6, -0.2), 'R': (0.6, -0.6, -0.2)})})
    rig.end()
    # wave：打招呼
    rig.begin('wave')
    for f, x in ((0, -0.46), (6, -0.56), (12, -0.40), (18, -0.56), (24, -0.40), (30, -0.46)):
        rig.key(f, {'head': (-0.05, 0.06, 0), 'spine': (0, 0.04, 0), **hands({'R': (x, -0.06, 1.06)}, 0, pole=(-1, 0.2, -0.6), hd={'R': (0.2 * (x + 0.48) * 6, 0, 1)})})
    rig.end()
    # sit：盤腿靜坐（禪修）
    rig.begin('sit')
    for f, k in ((0, 0), (36, 1), (72, 0)):
        legs = {}
        for s, sd in P.SIDES:
            legs[f'leg_{sd}'] = E(-1.35, 0, s * 0.75); legs[f'shin_{sd}'] = E(1.9, 0, -s * 0.25)
        rig.key(f, {'spine': E(0.02 * k), 'head': (0.10, 0, 0), **legs,
                    **hands({'L': (0.07, -0.20, 0.50), 'R': (-0.07, -0.20, 0.50)}, 0, (0, 0, -0.30), hd={'L': (-0.9, -0.3, 0.1), 'R': (0.9, -0.3, 0.1)})},
                {'hips': (0, 0, -0.30 - 0.004 * k)})
    rig.end()
    # sleep：躺臥（從禪房醒來）
    rig.begin('wake')
    rig.key(0, {'spine': E(0.5), 'head': (0.5, 0, 0), 'leg_L': E(-1.35, 0, 0.75), 'leg_R': E(-1.35, 0, -0.75), 'shin_L': E(1.9, 0, -0.25), 'shin_R': E(1.9, 0, 0.25)}, {'hips': (0, 0, -0.30)})
    rig.key(20, {'spine': E(0.1), 'head': (-0.15, 0, 0), 'leg_L': E(-1.35, 0, 0.75), 'leg_R': E(-1.35, 0, -0.75), 'shin_L': E(1.9, 0, -0.25), 'shin_R': E(1.9, 0, 0.25),
                 **hands({'L': (0.30, -0.05, 1.10), 'R': (-0.30, -0.05, 1.10)}, 0.1, (0, 0, -0.30), pole=None)}, {'hips': (0, 0, -0.30)})
    rig.key(34, {'spine': E(0.1), 'head': (-0.15, 0, 0), 'leg_L': E(-1.35, 0, 0.75), 'leg_R': E(-1.35, 0, -0.75), 'shin_L': E(1.9, 0, -0.25), 'shin_R': E(1.9, 0, 0.25),
                 **hands({'L': (0.34, -0.05, 1.12), 'R': (-0.34, -0.05, 1.12)}, 0.1, (0, 0, -0.30), pole=None)}, {'hips': (0, 0, -0.30)})
    rig.key(48, {'spine': E(0.2)}, {'hips': (0, 0, -0.12)})
    rig.key(58, {})
    rig.end()

    for o in objs[2:]:
        o.hide_render = True
    if RENDER:
        rig.ob.animation_data.nla_tracks  # 預覽：放一個動作姿勢
    PZ = [(30, 'walk', 0), (30, 'walk', 4), (30, 'pray', 0), (60, 'bow', 12), (40, 'kneel', 0), (60, 'kowtow', 22), (40, 'throw', 14), (40, 'throw', 29),
          (30, 'shake', 3), (30, 'knock', 5), (30, 'offer', 18), (30, 'wash', 0), (20, 'wave', 6), (30, 'sit', 0), (30, 'wake', 24)]
    if tp:
        if EXPORT:
            tp.export(os.path.join(OUT, 'pilgrim_tripo.glb'), rig, objs)
        names = [o.name for o in objs]
        manifest['pilgrim_tripo'] = {'type': 'pilgrim', 'actions': rig.actions, 'hair': sum(n.startswith('hair_') for n in names),
                                     'outfits': sum(n.startswith('body_') for n in names), 'hats': sum(n.startswith('hat_') for n in names), 'source': 'tripo-h3.5'}
        if RENDER:
            S.setup_studio(sc)
            def show(hair, body, hat=0):
                for o in objs: o.hide_render = o.name not in (f'hair_{hair}', f'body_{body}', f'hat_{hat}')
            nh, nb = manifest['pilgrim_tripo']['hair'], manifest['pilgrim_tripo']['outfits']
            looks = [(i % nh, (i + 1) % nb if nb > 1 else 0, 0) for i in range(max(nh, nb))] + [(h % nh, 0, h) for h in range(1, manifest['pilgrim_tripo']['hats'] + 1)]
            for i, lk in enumerate(looks):   # 每種髮型換一種服裝（刻意錯開，檢查混搭的接縫），再加戴帽子的樣子，各算三面
                show(*lk)
                S.render_views(sc, os.path.join(PREV, f'pilgrim_tripo_look{i}'), target=(0, 0, 0.8), dist=4.4, rig=rig)
            show(0, 0)
            for i in range(0, len(PZ), 5):
                S.render_views(sc, os.path.join(PREV, f'pilgrim_tripo_pose{i // 5}'), target=(0, 0, 0.8), dist=4.4, views=PZ[i:i + 5], rig=rig)
        return rig, objs
    finish('pilgrim', sc, objs, rig, target=(0, 0, 0.8), dist=4.4, poses=PZ,
           extra={'type': 'pilgrim', 'palette': pal.manifest(), 'actions': rig.actions, 'hair': PILGRIM['hair_styles'], 'hats': PILGRIM['hats']})
    return rig, objs


if want('pilgrim'):
    build_pilgrim()
if want('luohan'):
    build_luohan()
for key, sp in DEITIES.items():
    if want(key):
        build_deity(key, sp)
if want('props'):
    import props
    props.build(S, P, finish, base_palette)
json.dump(manifest, open(MANIFEST_PATH, 'w'), ensure_ascii=False, indent=1)
print('SHENMIN_DONE', sorted(manifest.keys()))
