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
    # 兩種寫法並存：舊動作是「少數幾個鍵＋Blender 曲線內插」；細修過與新增的動作改成「逐格取鍵」，
    # 每一格的姿勢都由 track()／pose_track() 算出來，預備、停頓、回彈、跟隨的時間感完全由這裡決定。
    SP = V('spine')
    track, ptrack, blend = S.track, S.pose_track, S.blend_pose
    ZERO = ({}, {})                                              # 歸零站姿
    LEG = V('leg_L').z                                           # 髖關節離地高度：髖部側移時反算腿的角度，讓腳掌留在原地
    THIGH = V('leg_L').z - V('shin_L').z
    ARMS = [f'{b}_{sd}' for sd in 'LR' for b in ('arm', 'fore', 'hand')]
    breath = lambda f, n: 0.5 - 0.5 * math.cos(2 * PI * f / n)   # 0→1→0，首尾速度為零，循環相接

    def bake(n, fn, first=None, last=None):
        """逐格取鍵：fn(格) → (rots, locs)。first／last 可指定首尾要完全等於哪個姿勢。"""
        for f in range(n + 1):
            rig.key(f, *(first if f == 0 and first is not None else last if f == n and last is not None else fn(f)))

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

    def pray(spine=0.0, head=0.10, lift=0.0, off=(0, 0, 0), extra=None, fwd=0.0):
        r = {'spine': E(spine), 'head': (head, 0, 0)}
        r.update(hands({'L': (0.045, -0.27 - fwd, 0.665 + lift), 'R': (-0.045, -0.27 - fwd, 0.665 + lift)}, spine, off,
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

    def shift(dx):
        """重心側移 dx：髖部平移，兩腿反向擺一個小角度，腳掌留在原地。回傳（腿的旋轉角, 髖位移）。"""
        return math.asin(dx / LEG), (dx, 0, 0)

    # 盤腿坐（sit、chant、sit_in、sit_out 共用）
    sit_legs = {}
    for s, sd in P.SIDES:
        sit_legs[f'leg_{sd}'] = E(-1.35, 0, s * 0.75); sit_legs[f'shin_{sd}'] = E(1.9, 0, -s * 0.25)

    def sit_pose(k=0.0):
        return ({'spine': E(0.02 * k), 'head': (0.10, 0, 0), **sit_legs,
                 **hands({'L': (0.07, -0.20, 0.50), 'R': (-0.07, -0.20, 0.50)}, 0, (0, 0, -0.30), hd={'L': (-0.9, -0.3, 0.1), 'R': (0.9, -0.3, 0.1)})},
                {'hips': (0, 0, -0.30 - 0.004 * k)})

    # 念佛（chant、knock 共用）：左手胸前立單掌、右手握槌停在木魚上方
    R_HD = Vector((0, -0.8, -0.6)); R_RDY = Vector((-0.20, -0.24, 0.74)); R_HIT = Vector((-0.20, -0.37, 0.50))
    L_ARM = hands({'L': (0.03, -0.26, 0.67)}, 0, hd={'L': (-0.3, -0.12, 1)})      # 左臂三根骨頭：chant、knock 的每一格都寫入這同一組數值
    R_REST = hands({'R': R_RDY}, 0, hd={'R': R_HD})

    def chant_pose(k=0.0):
        """k＝呼吸 0→1。上身不轉、兩臂的旋轉完全不變，呼吸只用胸口的位移（3 公釐）加上頭極輕的點動。
        不用旋轉做呼吸的原因：匯出的 glb 會把旋轉量化成約 0.011 弧度一階，這麼小的起伏會變成一格一格的跳動；
        若再用手臂反向補償，左手腕反而會跟著顫（實測約 2–5 公釐、1.5 度），掛在上面的念珠就會抖。"""
        return ({'spine': E(0), 'head': (0.12 + 0.02 * k, 0, 0), **sit_legs, **L_ARM, **R_REST},
                {'hips': (0, 0, -0.30 - 0.004 * k), 'spine': (0, 0, 0.003 * k)})

    # idle：呼吸（手臂微微外張、前臂跟著動）＋重心左右微移（腳掌不滑）；第 0 格＝歸零站姿
    rig.begin('idle')

    def idle_pose(f):
        k = breath(f, 48); th, hp = shift(0.007 * math.sin(2 * PI * f / 48))
        return ({'head': (0.03 * k, 0.5 * th, 0), 'spine': (0.015 * k, -0.6 * th, 0), 'leg_L': (0, th, 0), 'leg_R': (0, th, 0),
                 'arm_L': (0, -0.05 * k, 0), 'arm_R': (0, 0.05 * k, 0), 'fore_L': (-0.04 * k, 0, 0), 'fore_R': (-0.04 * k, 0, 0)},
                {'hips': hp, 'spine': (0, 0, -0.005 * k)})
    bake(48, idle_pose)
    rig.end()
    # walk：步幅與 16 格週期不變；過中點時髖部往支撐腳側移一點、上身反向微傾
    rig.begin('walk')

    def step(m):   # m=+1：左腳在前
        L, R = ('L', 'R') if m > 0 else ('R', 'L')
        return ({f'leg_{L}': (-0.70, 0, 0), f'shin_{L}': (0.12, 0, 0), f'leg_{R}': (0.48, 0, 0), f'shin_{R}': (0.55, 0, 0),
                 f'arm_{L}': (0.62, 0, 0), f'fore_{L}': (-0.20, 0, 0), f'arm_{R}': (-0.62, 0, 0), f'fore_{R}': (-0.55, 0, 0),
                 'spine': (0.07, 0, 0.10 * m), 'head': (-0.03, 0, -0.08 * m)}, {'hips': (0, 0, -0.014)})

    def passing(m):  # m=+1：右腳正往前擺（左腳支撐）
        L, R = ('L', 'R') if m > 0 else ('R', 'L')
        th, hp = shift(0.012 * m)
        return ({f'leg_{L}': (0.05, th, 0), f'leg_{R}': (-0.22, th, 0), f'shin_{R}': (1.05, 0, 0), f'fore_{L}': (-0.3, 0, 0), f'fore_{R}': (-0.3, 0, 0),
                 'spine': (0.07, -0.7 * th, 0), 'head': (0, 0.3 * th, 0)}, {'hips': (hp[0], 0, 0.022)})
    for f, (r, l) in ((0, step(1)), (4, passing(1)), (8, step(-1)), (12, passing(-1)), (16, step(1))):
        rig.key(f, r, l)
    rig.end()
    # pray：合十
    rig.begin('pray')
    for f, k in ((0, 0), (24, 1), (48, 0)):
        rig.key(f, pray(0.03 * k, 0.12, 0.006 * k))
    rig.end()
    # bow：合十鞠躬（預備微後仰 → 彎腰，頭先低 → 停頓 → 回正，頭比身體晚抬起）
    rig.begin('bow')
    b_sp = track((0, 0), (3, -0.045), (11, 0.78), (14, 0.795), (17, 0.78), (27, -0.012), (30, 0))
    b_hd = track((0, 0.12), (3, 0.15), (9, 0.30), (20, 0.30), (30, 0.12))

    def bow_pose(f):
        sp_ = b_sp(f); y = 0.064 * max(0.0, sp_)
        return pray(sp_, b_hd(f), 0, (0, y, 0)), {'hips': (0, y, 0)}
    bake(30, bow_pose)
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
    # knock：敲木魚。首尾＝chant 第 0 格的上半身；左臂三根骨頭每一格都寫入同一組數值 L_ARM（完全不動），只有右臂動：
    # 0–2 微微抬起蓄力 → 2–5 加速敲下（第 5 格接觸，目標與手的朝向同舊版）→ 5–7 小幅回彈 → 7–14 緩緩收回
    C0 = chant_pose(0)[0]
    k_pos = track((0, R_RDY), (2, R_RDY + Vector((0, 0.02, 0.04))), (5, R_HIT, S.ease_in), (7, R_HIT + Vector((0, 0.015, 0.05)), S.ease_out), (14, R_RDY))
    k_dir = track((0, R_HD), (2, (0, -0.92, -0.36)), (5, R_HD, S.ease_in), (7, (0, -0.86, -0.50), S.ease_out), (14, R_HD))
    k_head = track((0, 0.12), (3, 0.115), (5, 0.155, S.ease_in), (9, 0.12), (14, 0.12))
    rig.begin('knock')
    bake(14, lambda f: ({'spine': C0['spine'], 'head': (k_head(f), 0, 0), **L_ARM, **hands({'R': k_pos(f)}, 0, hd={'R': k_dir(f)})}, {}))
    rig.end()
    # offer：奉獻／點燈（雙手捧起 → 小停頓 → 微微低頭致意 → 放下）
    rig.begin('offer')
    o_z = track((0, 0.62), (12, 0.985), (15, 0.98), (21, 0.955), (26, 0.955), (40, 0.62))
    o_y = track((0, -0.32), (12, -0.40), (26, -0.40), (40, -0.32))
    o_hd = track((0, 0.10), (11, -0.12), (15, -0.12), (21, 0.03), (26, 0.03), (40, 0.10))      # 手舉在下巴前，頭只微微低，免得下巴壓到手
    o_sp = track((0, 0), (15, 0), (21, 0.06), (26, 0.06), (36, 0), (40, 0))

    def offer_pose(f):
        sp_ = o_sp(f)
        return ({'spine': E(sp_), 'head': (o_hd(f), 0, 0),
                 **hands({'L': (0.10, o_y(f), o_z(f)), 'R': (-0.10, o_y(f), o_z(f))}, sp_, hd={'L': (-0.4, -0.7, 0.4), 'R': (0.4, -0.7, 0.4)})}, {})
    bake(40, offer_pose)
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
        rig.key(f, *sit_pose(k))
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

    # ── 以下為新增動作（接在原有 16 個之後） ──
    # chant：念佛的坐姿循環。左手胸前立單掌、右手握槌停在木魚上方，只有很輕的呼吸；下半身同 sit
    rig.begin('chant')
    bake(72, lambda f: chant_pose(breath(f, 72)))
    rig.end()
    # sit_in：站 → 盤腿坐下（最後一格＝sit 第 0 格）；sit_out：盤腿 → 站起（第一格＝sit 第 0 格、最後一格歸零）
    SIT0 = sit_pose(0)
    sit_arms = ({b: SIT0[0][b] for b in ARMS}, {})
    bal = lambda sp_: (hands({'L': (0.26, -0.22, 0.56), 'R': (-0.26, -0.22, 0.56)}, sp_, hd={'L': (0, -0.5, -0.85), 'R': (0, -0.5, -0.85)}), {})   # 雙手略往前伸保持平衡
    rig.begin('sit_in')
    si_leg = ptrack((0, ZERO), (17, (sit_legs, {})))
    si_arm = ptrack((0, ZERO), (9, bal(0.30)), (20, sit_arms), (24, sit_arms))
    si_z = track((0, 0), (19, -0.312), (24, -0.30)); si_y = track((0, 0), (9, 0.04), (21, 0), (24, 0))
    si_sp = track((0, 0), (8, 0.30), (19, 0.05), (24, 0)); si_hd = track((0, 0), (8, -0.10), (19, 0.12), (24, 0.10))
    bake(24, lambda f: ({'spine': E(si_sp(f)), 'head': (si_hd(f), 0, 0), **si_leg(f)[0], **si_arm(f)[0]}, {'hips': (0, si_y(f), si_z(f))}), first=ZERO, last=SIT0)
    rig.end()
    rig.begin('sit_out')
    so_leg = ptrack((0, (sit_legs, {})), (4, (sit_legs, {})), (18, ZERO))
    so_arm = ptrack((0, sit_arms), (7, bal(0.32)), (12, bal(0.26)), (21, ZERO), (22, ZERO))
    so_z = track((0, -0.30), (4, -0.292), (18, 0.004), (22, 0)); so_y = track((0, 0), (8, 0.04), (19, 0), (22, 0))
    so_sp = track((0, 0), (6, 0.32), (12, 0.26), (20, -0.01), (22, 0)); so_hd = track((0, 0.10), (6, -0.08), (14, -0.02), (22, 0))
    bake(22, lambda f: ({'spine': E(so_sp(f)), 'head': (so_hd(f), 0, 0), **so_leg(f)[0], **so_arm(f)[0]}, {'hips': (0, so_y(f), so_z(f))}), first=SIT0, last=ZERO)
    rig.end()
    # incense：持香拜一下（合握的手舉高 → 上身前傾 0.35 → 回正放下）；首尾＝pray 第 0 格
    # 手臂很短，舉不到額前：手停在下巴前方，舉起時頭微抬讓出空間，拜的幅度交給上身
    rig.begin('incense')
    in_up = track((0, 0), (8, 1), (20, 1), (28, 0), (30, 0))
    in_sp = track((0, 0), (8, -0.03), (10, -0.03), (16, 0.35), (19, 0.35), (26, 0), (30, 0))
    in_hd = track((0, 0.12), (8, 0.0), (10, 0.0), (16, 0.06), (19, 0.06), (27, 0.10), (30, 0.12))

    def incense_pose(f):
        sp_ = in_sp(f); y = 0.064 * max(0.0, sp_); u = in_up(f)
        return pray(sp_, in_hd(f), 0.20 * u, (0, y, 0), fwd=0.10 * u), {'hips': (0, y, 0)}
    bake(30, incense_pose)
    rig.end()
    # nod：合十微微點頭問好；首尾＝pray 第 0 格
    rig.begin('nod')
    n_sp = track((0, 0), (2, -0.012), (8, 0.10), (11, 0.10), (18, 0), (20, 0))
    n_hd = track((0, 0.12), (2, 0.10), (7, 0.32), (11, 0.32), (20, 0.12))

    def nod_pose(f):
        sp_ = n_sp(f); y = 0.064 * max(0.0, sp_)
        return pray(sp_, n_hd(f), 0, (0, y, 0)), {'hips': (0, y, 0)}
    bake(20, nod_pose)
    rig.end()
    # cheer：雙手高舉歡呼、輕輕一蹬（下蹲蓄力 → 蹬起、手舉高 → 落地緩衝 → 放下）；首尾歸零
    rig.begin('cheer')

    def arms2(x, y, z, hx=0.25, hz=1.0, pole=(0.2, -0.6)):
        r = {}
        for s, sd in P.SIDES:
            r.update(hands({sd: (s * x, y, z)}, 0, pole=(s, pole[0], pole[1]), hd={sd: (s * hx, 0, hz)}))
        return r, {}
    UP, UP2 = arms2(0.52, -0.08, 1.06), arms2(0.60, -0.08, 1.04)
    BACK = arms2(0.36, 0.10, 0.46, hx=0.1, hz=-1.0, pole=(0.5, -0.3))
    c_arm = ptrack((0, ZERO), (5, BACK), (9, UP, S.ease_out), (12, UP2), (15, UP), (18, UP2), (20, UP), (27, ZERO), (28, ZERO))
    c_a = track((0, 0), (5, 0.42), (8, 0, S.ease_in), (13, 0), (15, 0.26, S.ease_out), (22, 0), (28, 0))        # 膝蓋彎曲
    c_hop = track((0, 0), (7, 0), (10, 0.05, S.ease_out), (13, 0, S.ease_in), (28, 0))                          # 離地
    c_sp = track((0, 0), (5, 0.14), (9, -0.08), (15, 0.05), (22, 0), (28, 0)); c_hd = track((0, 0), (5, 0.06), (9, -0.16), (19, -0.10), (27, 0), (28, 0))

    def cheer_pose(f):
        a = c_a(f)
        return ({'spine': E(c_sp(f)), 'head': (c_hd(f), 0, 0), 'leg_L': (-a, 0, 0), 'leg_R': (-a, 0, 0), 'shin_L': (a, 0, 0), 'shin_R': (a, 0, 0), **c_arm(f)[0]},
                {'hips': (0, THIGH * math.sin(a), c_hop(f) - THIGH * (1 - math.cos(a)))})
    bake(28, cheer_pose, first=ZERO, last=ZERO)
    rig.end()
    # clap：胸前拍手三下（第 9、15、21 格合掌）；首尾歸零
    rig.begin('clap')
    cl_x = track((0, 0.15), (7, 0.15), (9, 0.045, S.ease_in), (12, 0.15, S.ease_out), (15, 0.045, S.ease_in), (18, 0.15, S.ease_out), (21, 0.045, S.ease_in), (24, 0.13, S.ease_out), (30, 0.13))
    cl_w = track((0, 0), (7, 1), (23, 1), (30, 0))
    cl_sp = track((0, 0), (7, 0.03), (23, 0.03), (30, 0))
    cl_hd = track((0, 0), (7, -0.03), (9, 0.03, S.ease_in), (12, -0.02), (15, 0.03, S.ease_in), (18, -0.02), (21, 0.03, S.ease_in), (24, 0), (30, 0))

    def clap_pose(f):
        sp_ = cl_sp(f); x = cl_x(f)
        arms = hands({'L': (x, -0.27, 0.665), 'R': (-x, -0.27, 0.665)}, sp_, hd={'L': (-0.25, -0.45, 0.85), 'R': (0.25, -0.45, 0.85)})
        return ({'spine': E(sp_), 'head': (cl_hd(f), 0, 0), **blend(ZERO, (arms, {}), cl_w(f))[0]}, {})
    bake(30, clap_pose, first=ZERO, last=ZERO)
    rig.end()
    # idle2：站著的變化動作（慢慢往左看、重心移到左腳 → 往右看、重心換到右腳 → 回正）；首尾歸零
    rig.begin('idle2')
    i_yaw = track((0, 0), (8, 0), (26, 0.38), (38, 0.36), (60, -0.34), (72, -0.32), (90, 0), (96, 0))
    i_nod = track((0, 0), (26, -0.03), (38, -0.03), (49, 0.05), (60, -0.02), (72, -0.02), (90, 0), (96, 0))
    i_dx = track((0, 0), (20, 0.02), (40, 0.02), (64, -0.02), (74, -0.02), (93, 0), (96, 0))

    def idle2_pose(f):
        k = breath(f, 48); th, hp = shift(i_dx(f)); yaw = i_yaw(f); lag = i_yaw(f - 3)
        return ({'head': (0.03 * k + i_nod(f), 0.5 * th + 0.06 * yaw, yaw), 'spine': (0.015 * k, -0.6 * th, 0.18 * lag), 'leg_L': (0, th, 0), 'leg_R': (0, th, 0),
                 'arm_L': (0.04 * lag, -0.05 * k, 0), 'arm_R': (-0.04 * lag, 0.05 * k, 0), 'fore_L': (-0.04 * k, 0, 0), 'fore_R': (-0.04 * k, 0, 0)},
                {'hips': hp, 'spine': (0, 0, -0.005 * k)})
    bake(96, idle2_pose, first=ZERO, last=ZERO)
    rig.end()

    for o in objs[2:]:
        o.hide_render = True
    if RENDER:
        rig.ob.animation_data.nla_tracks  # 預覽：放一個動作姿勢
    PZ = [(30, 'walk', 0), (30, 'walk', 4), (30, 'pray', 0), (60, 'bow', 12), (40, 'kneel', 0), (60, 'kowtow', 22), (40, 'throw', 14), (40, 'throw', 29),
          (30, 'shake', 3), (30, 'knock', 5), (30, 'offer', 18), (30, 'wash', 0), (20, 'wave', 6), (30, 'sit', 0), (30, 'wake', 24),
          # 念佛：chant 與 knock 各格（左手應該完全一樣）
          (30, 'chant', 0), (30, 'chant', 36), (30, 'knock', 0), (30, 'knock', 2), (30, 'knock', 7),
          (30, 'knock', 10), (-40, 'chant', 0), (-40, 'knock', 2), (-40, 'knock', 5), (-40, 'knock', 7),
          # 坐下／起身
          (40, 'sit_in', 0), (40, 'sit_in', 6), (40, 'sit_in', 12), (40, 'sit_in', 18), (40, 'sit_in', 24),
          (40, 'sit_out', 0), (40, 'sit_out', 6), (40, 'sit_out', 11), (40, 'sit_out', 16), (40, 'sit_out', 22),
          # 持香拜、點頭、歡呼、拍手
          (40, 'incense', 8), (60, 'incense', 17), (40, 'nod', 9), (30, 'cheer', 5), (30, 'cheer', 10),
          (30, 'cheer', 15), (30, 'clap', 7), (30, 'clap', 9), (30, 'clap', 12), (0, 'clap', 9),
          # 站姿變化與細修過的既有動作
          (20, 'idle', 12), (20, 'idle', 36), (20, 'idle2', 28), (20, 'idle2', 62), (0, 'idle2', 28),
          (60, 'bow', 3), (60, 'bow', 14), (60, 'bow', 23), (30, 'offer', 13), (30, 'offer', 23),
          (90, 'walk', 0), (90, 'walk', 4), (0, 'walk', 4), (0, 'walk', 12), (90, 'walk', 6)]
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
