# 神民產生器・造型模組庫：臉、耳、髮、冠帽、鬚、身體、袖手、持物、背光、座台
# 每個模組只吃「色票名稱」與「骨頭名稱」，換神明＝換模組組合＋換色票（見 specs.py）。
import math
from mathutils import Vector, Euler
from shenmin import face_to

PI = math.pi
RX90 = Euler((PI / 2, 0, 0)).to_matrix()     # 把躺平的環立起來（面向前方）
SIDES = ((1, 'L'), (-1, 'R'))                # 角色的左手在 +X


def head_deform(x, y, z):
    k = 1 + 0.11 * max(0.0, min(1.0, 0.25 - z)) * (1 - z * z)   # 下半臉較寬＝嬰兒肥
    return x * k, y * (0.94 if y < 0 else 1.0), z * (0.95 if z < 0 else 1.0)


class Ctx:
    """頭部座標系：所有臉部／冠帽模組都用頭的比例定位，換頭的大小不用改模組。"""

    def __init__(self, g, hc, hr):
        self.g, self.hc, self.hr, self.u = g, Vector(hc), hr, hr[0]

    def H(self, x, y, z):
        a, b, c = self.hr
        return self.hc + Vector((x * a, y * b, z * c))

    def surf(self, az, el, out=0.0):
        d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
        x, y, z = head_deform(*d); a, b, c = self.hr
        n = Vector((d.x / a, d.y / b, d.z / c)).normalized()
        return self.hc + Vector((x * a, y * b, z * c)) + n * out, n

    def section(self, ny, nz, d, scale=1.0, n=40):
        """頭部橢球被平面 (0,ny,nz)·p=d 切出的那一圈（單位球空間），回傳世界座標點列。"""
        nn = Vector((0, ny, nz)).normalized(); r = math.sqrt(max(1e-4, 1 - d * d))
        e1 = Vector((1, 0, 0)); e2 = nn.cross(e1)
        a, b, c = self.hr
        out = []
        for i in range(n):
            t = 2 * PI * i / n
            p = nn * d + (e1 * math.cos(t) + e2 * math.sin(t)) * r
            x, y, z = head_deform(*p)
            out.append(self.hc + Vector((x * a * scale, y * b * scale, z * c * scale)))
        return out


# ══════════ 臉 ══════════
def face(c, o):
    g, u = c.g, c.u
    g.ell(c.hc, c.hr, 'skin', 'head', seg=(36, 24), deform=head_deform)
    # 耳：大、圓、位置低
    for s, _ in SIDES:
        e = c.H(s * 0.99, 0.10, -0.24)
        g.ell(e, (0.16 * u, 0.10 * u, 0.25 * u), 'skin', 'head', rot=(0, 0, -s * 0.4), seg=(14, 10))
        g.ell(e + Vector((s * 0.035 * u, -0.055 * u, 0)), (0.095 * u, 0.05 * u, 0.16 * u), 'skin2', 'head', rot=(0, 0, -s * 0.4), seg=(12, 8))
        if o.get('ears') == 'long':   # 福耳（佛菩薩）
            g.ell(e + Vector((s * 0.01 * u, 0, -0.27 * u)), (0.085 * u, 0.07 * u, 0.17 * u), 'skin', 'head', seg=(10, 8))
    # 眼
    kind = o.get('eyes', 'round')
    rx, ry, rz = 0.20 * u, 0.075 * u, 0.235 * u
    for s, _ in SIDES:
        p, n = c.surf(s * 0.50, -0.10)
        R = face_to(n)
        if kind == 'smile':           # ∩ 笑眼
            g.torus(p + n * 0.012 * u, 0.125 * u, 0.03 * u, 'eye', 'head', rot=R @ RX90, arc=(0.3, PI - 0.3), nv=6)
            continue
        cen = p - n * (ry * 0.5)
        g.ell(cen + R @ Vector((s * 0.04 * u, 0, 0.005 * u)), (rx * 1.05, ry * 0.82, rz * 1.03), 'eyew', 'head', rot=R, seg=(18, 12))
        g.ell(cen, (rx, ry, rz), 'eye', 'head', rot=R, seg=(22, 14))
        for hx, hz, hs in ((-0.36, 0.40, 0.30), (0.38, -0.42, 0.14)):   # 高光：同側（光從左上來）
            dd = math.sqrt(max(0.05, 1 - hx * hx - hz * hz))
            g.ell(cen + R @ Vector((hx * rx, -dd * ry, hz * rz)), (hs * rx, ry * 0.4, hs * rz * 0.95), 'hi', 'head', rot=R, seg=(10, 8))
        if kind in ('serene', 'fierce'):   # 眼皮：垂目（慈）或內低外高（威）
            tilt = 0.0 if kind == 'serene' else -s * 0.42
            lvl = 0.26 if kind == 'serene' else 0.40
            Rl = R @ Euler((0, tilt, 0)).to_matrix()
            g.ell(cen, (rx * 1.12, ry * 1.3, rz * 1.1), 'skin', 'head', rot=Rl, seg=(22, 14), cut=lambda x, y, z: z < lvl or y > 0.15)
            g.torus(cen - Rl @ Vector((0, ry * 1.05, -lvl * rz * 1.05)), rx * 1.0, 0.016 * u, 'eye', 'head', rot=Rl @ RX90, arc=(PI + 0.9, 2 * PI - 0.9), nv=6, sy=0.22)
        else:                              # 上睫毛線
            g.torus(cen - n * (ry * 0.15), rx * 0.98, 0.017 * u, 'eye', 'head', rot=R @ RX90, arc=(0.75, PI - 0.75), nv=6, sy=rz / rx)
    # 眉
    bk = o.get('brows', 'bold')
    for s, _ in SIDES:
        P = lambda az, el, out=0.012: c.surf(s * az, el, out * u)[0]
        if bk == 'bold':
            g.cap(P(0.25, 0.30), P(0.66, 0.43), 0.047 * u, 0.028 * u, 'brow', 'head', nu=8, h=3)
        elif bk == 'fierce':
            g.cap(P(0.15, 0.23), P(0.70, 0.52), 0.062 * u, 0.034 * u, 'brow', 'head', nu=8, h=3)
        elif bk == 'gentle':
            g.tube([P(0.24, 0.37), P(0.44, 0.43), P(0.66, 0.40), P(0.80, 0.32)], (0.024 * u, 0.012 * u), 'brow', 'head', nv=6)
        elif bk == 'elder':
            g.tube([P(0.20, 0.40, 0.02), P(0.50, 0.42, 0.03), P(0.82, 0.28, 0.03), P(0.95, 0.10, 0.03)], (0.05 * u, 0.03 * u), 'brow', 'head', nv=6)
    # 鼻、嘴、腮紅、白毫
    p, n = c.surf(0, -0.27)
    g.ell(p - n * 0.008 * u, (0.036 * u, 0.03 * u, 0.028 * u), 'skin2', 'head', seg=(8, 6))
    mk = o.get('mouth', 'smile')
    p, n = c.surf(0, -0.43)
    if mk == 'smile':
        g.torus(p + n * 0.004 * u + Vector((0, 0, 0.035 * u)), 0.055 * u, 0.013 * u, 'mouth', 'head', rot=face_to(n) @ RX90, arc=(PI + 0.55, 2 * PI - 0.55), nv=6)
    elif mk == 'dot':
        g.ell(p, (0.03 * u, 0.02 * u, 0.014 * u), 'mouth', 'head', seg=(8, 6))
    if o.get('blush', True):
        for s, _ in SIDES:
            p, n = c.surf(s * 0.90, -0.37)
            g.ell(p - n * 0.006 * u, (0.15 * u, 0.02 * u, 0.10 * u), 'blush', 'head', rot=face_to(n), seg=(14, 8))
    if o.get('urna'):
        p, n = c.surf(0, 0.36)
        g.ell(p, 0.03 * u, 'gold', 'head', seg=(8, 6))


# ══════════ 髮 ══════════
def hair_shell(c, hairline=0.42, scale=1.07, color='hair', ears=True, nape=-0.62):
    def cut(x, y, z):
        if z < nape:
            return True
        if ears and abs(x) > 0.80 and z < 0.02 and y < 0.42:
            return True
        return y < -0.12 and z < hairline - 0.20 * x * x
    a, b, cc = c.hr
    c.g.ell(c.hc, (a * scale, b * (scale + 0.01), cc * scale), color, 'head', seg=(32, 22), deform=head_deform, cut=cut)


def bangs(c, n=5, el=0.52, spread=0.92, color='hair', size=1.0):
    """瀏海：一撮一撮厚實的髮束，蓋住髮際線。"""
    u = c.u
    for i in range(n):
        t = (i / (n - 1) - 0.5) * 2
        p, nn = c.surf(t * spread, el - 0.12 * t * t, 0.01 * u)
        R = face_to(nn) @ Euler((0, -t * 0.45 + (0.22 if i % 2 else -0.18), 0)).to_matrix()
        c.g.ell(p, (0.20 * u * size, 0.10 * u, 0.25 * u * size), color, 'head', rot=R, seg=(12, 8))
    for s, _ in SIDES:      # 鬢角
        p, nn = c.surf(s * 1.25, 0.10, 0.0)
        c.g.ell(p, (0.11 * u, 0.09 * u, 0.26 * u), color, 'head', rot=face_to(nn), seg=(10, 8))


def hair_part(c, color='hair'):
    """中分瀏海（神明用）：兩片往兩側順下去的髮片。"""
    u = c.u
    for s, _ in SIDES:
        for az, el, tilt, sz in ((0.34, 0.60, 0.55, 1.0), (0.86, 0.42, 0.95, 0.9)):
            p, nn = c.surf(s * az, el, 0.01 * u)
            R = face_to(nn) @ Euler((0, s * tilt, 0)).to_matrix()
            c.g.ell(p, (0.30 * u * sz, 0.09 * u, 0.17 * u), color, 'head', rot=R, seg=(12, 8))
        p, nn = c.surf(s * 1.25, 0.10, 0.0)
        c.g.ell(p, (0.10 * u, 0.08 * u, 0.24 * u), color, 'head', rot=face_to(nn), seg=(10, 8))


def pilgrim_hair(c, style):
    """信眾髮型：0 短髮 1 包包頭 2 長髮 3 平頭 4 馬尾。"""
    g, u = c.g, c.u
    if style == 3:
        hair_shell(c, hairline=0.62, scale=1.035)
        return
    hair_shell(c, hairline=0.50)
    bangs(c)
    if style == 0:
        g.ell(c.H(0.1, 0.0, 1.06), (0.2 * u, 0.2 * u, 0.1 * u), 'hair', 'head', rot=(0, 0.5, 0), seg=(10, 8))
        g.ell(c.H(-0.25, 0.1, 1.02), (0.2 * u, 0.2 * u, 0.1 * u), 'hair', 'head', rot=(0, -0.5, 0), seg=(10, 8))
    if style == 1:
        for s, _ in SIDES:
            g.ell(c.H(s * 0.78, 0.15, 0.92), 0.27 * u, 'hair', 'head', seg=(14, 10))
            g.torus(c.H(s * 0.66, 0.13, 0.78), 0.13 * u, 0.025 * u, 'red', 'head', rot=(0, s * 0.7, 0), nu=14, nv=6)
    if style == 2:
        g.ell(c.H(0, 0.55, -0.55), (0.80 * u, 0.42 * u, 0.85 * u), 'hair', 'head', seg=(18, 12))
        for s, _ in SIDES:
            g.cap(c.H(s * 0.92, -0.15, 0.1), c.H(s * 0.86, -0.22, -1.05), 0.12 * u, 0.07 * u, 'hair', 'head', nu=8, h=3)
    if style == 4:
        g.ell(c.H(0, 0.98, 0.45), 0.16 * u, 'hair', 'head', seg=(10, 8))
        g.torus(c.H(0, 1.0, 0.40), 0.10 * u, 0.03 * u, 'red', 'head', rot=(PI / 2 - 0.4, 0, 0), nu=12, nv=6)
        g.tube([c.H(0, 1.05, 0.40), c.H(0, 1.45, 0.05), c.H(0, 1.40, -0.65)], (0.17 * u, 0.06 * u), 'hair', 'head', nv=8)


def pilgrim_hat(c, kind):
    g, u = c.g, c.u
    if kind == 1:      # 斗笠
        g.lathe(c.H(0, 0, 0.42), [(1.42 * u, 0), (1.45 * u, 0.03 * u), (0.75 * u, 0.36 * u), (0.05 * u, 0.62 * u)], 'straw', 'head', nu=24,
                colors=['straw2', 'straw', 'straw'])
        g.torus(c.H(0, 0, 0.42), 1.43 * u, 0.025 * u, 'straw2', 'head', nu=28, nv=6)
        g.ell(c.H(0, 0, 0.42) + Vector((0, 0, 0.62 * u)), 0.06 * u, 'straw2', 'head', seg=(8, 6))
    if kind == 2:      # 進香帽
        a, b, cc = c.hr
        g.ell(c.hc, (a * 1.12, b * 1.13, cc * 1.13), 'cap', 'head', seg=(28, 18), deform=head_deform, cut=lambda x, y, z: z < 0.36)
        g.tube(c.section(0, 1, 0.36, 1.125), 0.022 * u, 'gold', 'head', nv=6, closed=True)
        g.ell(c.H(0, -1.15, 0.40), (0.62 * u, 0.42 * u, 0.045 * u), 'cap', 'head', rot=(0.18, 0, 0), seg=(16, 8))
        g.ell(c.H(0, 0, 1.12), 0.06 * u, 'gold', 'head', seg=(8, 6))
        p, n = c.surf(0, 0.62, 0.075 * u)
        g.ell(p, (0.15 * u, 0.02 * u, 0.10 * u), 'red', 'head', rot=face_to(n), sq=0.5, seg=(10, 8))


# ══════════ 冠帽（神明） ══════════
def ruyi(g, p, n, size, bone, color='gold'):
    """如意雲紋：三顆圓＋一道底，整套造型共用的吉祥紋。"""
    R = face_to(n)
    for dx, dz, r in ((-0.55, 0, 0.5), (0.55, 0, 0.5), (0, 0.5, 0.58)):
        g.ell(Vector(p) + R @ Vector((dx * size, 0, dz * size)), (r * size, 0.3 * size, r * size), color, bone, rot=R, seg=(10, 8))
    g.cap(Vector(p) + R @ Vector((-0.9 * size, 0, -0.45 * size)), Vector(p) + R @ Vector((0.9 * size, 0, -0.45 * size)), 0.2 * size, 0.2 * size, color, bone, nu=6, h=2)


def dome(c, color, level=0.30, scale=1.10, tilt=0.0):
    """蓋住頭頂的帽體，回傳帽緣那一圈點（拿來滾金邊）。"""
    a, b, cc = c.hr
    c.g.ell(c.hc, (a * scale, b * (scale + 0.01), cc * scale), color, 'head', seg=(30, 20), deform=head_deform,
            cut=lambda x, y, z: z + tilt * y < level)
    return c.section(tilt, 1, level / math.hypot(tilt, 1), scale + 0.012)


def headwear(c, kind, o):
    g, u = c.g, c.u
    if kind in (None, 'bald'):
        return
    if kind == 'veil':         # 觀音：白頭巾＋小金冠＋披到背後的白衣
        hair_shell(c, hairline=0.55); hair_part(c)
        hz0 = c.hc.z - 1.50
        g.ell((0, 0.16, hz0 + 0.62), (0.74, 0.50, 0.84), 'ivory', 'spine', seg=(22, 16), cut=lambda x, y, z: y < -0.30 or z < -0.72)
        g.tube([(math.cos(t) * 0.74 * math.sqrt(1 - 0.72 ** 2), 0.16 + math.sin(t) * 0.50 * math.sqrt(1 - 0.72 ** 2), hz0 + 0.62 - 0.72 * 0.84)
                for t in [(-0.32 + i * (PI + 0.64) / 20) for i in range(21)]], 0.022, 'gold', 'spine', nv=5)
        ruyi(g, (0, 0.66, hz0 + 0.42), (0, 1, 0), 0.09, 'spine')
        a, b, cc = c.hr
        sc = 1.17
        g.ell(c.hc, (a * sc, b * sc, cc * sc), 'ivory', 'head', seg=(30, 20), deform=head_deform, cut=lambda x, y, z: y < -0.22 - 0.42 * z)
        nn = math.hypot(1, 0.42)
        g.tube(c.section(1 / nn, 0.42 / nn, -0.22 / nn, sc + 0.01), 0.03 * u, 'gold', 'head', nv=6, closed=True)
        for t, h in ((0, 0.30), (-0.34, 0.22), (0.34, 0.22)):
            p, n = c.surf(t, 0.66, 0.08 * u)
            g.ell(p + Vector((0, 0, h * u * 0.5)), (0.09 * u, 0.045 * u, h * u), 'gold', 'head', rot=face_to(n), seg=(10, 8))
        g.ell(c.H(0, 0.05, 1.26), 0.1 * u, 'gold', 'head', seg=(10, 8))
        return
    if kind == 'crown5':       # 菩薩五佛冠
        hair_shell(c, hairline=0.55); hair_part(c)
        rim = c.section(0.12, 1, 0.50, 1.10)
        g.tube(rim, 0.07 * u, 'gold', 'head', nv=8, closed=True)
        for t in (-0.9, -0.45, 0, 0.45, 0.9):
            p, n = c.surf(t, 0.62, 0.10 * u)
            hgt = (0.36 - 0.10 * abs(t)) * u
            g.ell(p + Vector((0, 0, hgt * 0.6)), (0.12 * u, 0.045 * u, hgt), 'gold', 'head', rot=face_to(n), seg=(10, 8))
            g.ell(p + Vector((0, 0, hgt * 0.5)) + n * 0.04 * u, 0.04 * u, 'accent', 'head', seg=(8, 6))
        g.ell(c.H(0, 0.1, 1.1), 0.22 * u, 'hair', 'head', seg=(12, 10))
        g.ell(c.H(0, 0.1, 1.45), 0.08 * u, 'gold', 'head', seg=(8, 6))
        return
    if kind == 'mian':         # 媽祖：冕旒
        hair_shell(c, hairline=0.55); hair_part(c)
        g.tube(c.section(0.1, 1, 0.50, 1.10), 0.065 * u, 'gold', 'head', nv=8, closed=True)
        top = c.H(0, 0.05, 0.74)
        g.lathe(top, [(0.66 * u, 0), (0.58 * u, 0.36 * u), (0.58 * u, 0.41 * u), (0.0, 0.41 * u)], 'main', 'head', nu=22, colors=['main', 'gold', 'gold'])
        p0, n0 = c.surf(0, 0.72, 0.12 * u)
        ruyi(g, p0 + Vector((0, 0, 0.12 * u)), n0, 0.09 * u, 'head')
        bd = top + Vector((0, -0.04 * u, 0.46 * u))
        g.ell(bd, (0.66 * u, 1.06 * u, 0.05 * u), 'gold', 'head', rot=(0.10, 0, 0), sq=0.42, seg=(16, 10))
        for k in range(5):     # 前後珠簾
            x = (k - 2) * 0.24 * u
            for j in range(4):
                g.ell(bd + Vector((x, -1.0 * u, -0.17 * u - j * 0.125 * u)), 0.052 * u, 'red' if j % 2 == 0 else 'gold', 'head', seg=(6, 4))
            for j in range(3):
                g.ell(bd + Vector((x, 1.0 * u, 0.04 * u - j * 0.125 * u)), 0.052 * u, 'gold' if j % 2 == 0 else 'red', 'head', seg=(6, 4))
        for s, _ in SIDES:
            g.ell(c.H(s * 1.04, -0.05, 0.50), 0.085 * u, 'red', 'head', seg=(8, 6))
            g.cap(c.H(s * 1.06, -0.05, 0.42), c.H(s * 1.12, -0.08, -0.30), 0.024 * u, 0.034 * u, 'gold', 'head', nu=6, h=2)
        return
    if kind == 'phoenix':      # 鳳冠（娘娘）
        hair_shell(c, hairline=0.55); hair_part(c)
        g.tube(c.section(0.1, 1, 0.50, 1.10), 0.075 * u, 'gold', 'head', nv=8, closed=True)
        p, n = c.surf(0, 0.70, 0.10 * u)
        g.ell(p + Vector((0, 0, 0.16 * u)), (0.24 * u, 0.06 * u, 0.30 * u), 'gold', 'head', rot=face_to(n), seg=(12, 8))
        g.ell(p + Vector((0, 0, 0.2 * u)) + n * 0.05 * u, 0.07 * u, 'red', 'head', seg=(8, 6))
        for t in (-0.75, -0.4, 0.4, 0.75):
            p, n = c.surf(t, 0.64, 0.10 * u)
            g.ell(p + Vector((0, 0, 0.1 * u)), 0.075 * u, 'accent' if abs(t) < 0.5 else 'gold', 'head', seg=(8, 6))
        g.ell(c.H(0, 0.1, 1.08), 0.2 * u, 'hair', 'head', seg=(12, 10))
        for s, _ in SIDES:
            g.cap(c.H(s * 1.06, -0.05, 0.42), c.H(s * 1.12, -0.08, -0.30), 0.022 * u, 0.03 * u, 'gold', 'head', nu=6, h=2)
            g.ell(c.H(s * 1.12, -0.08, -0.36), 0.06 * u, 'red', 'head', seg=(8, 6))
        return
    if kind == 'emperor':      # 帝冠（王爺、帝君）
        hair_shell(c, hairline=0.55)
        g.tube(dome(c, 'gold', 0.50, 1.09), 0.05 * u, 'gold2', 'head', nv=8, closed=True)
        g.ell(c.H(0, 0.45, 1.12), (0.36 * u, 0.10 * u, 0.30 * u), 'gold', 'head', sq=0.6, seg=(12, 8))
        for t in (-0.5, 0, 0.5):
            p, n = c.surf(t, 0.74, 0.10 * u)
            g.ell(p + Vector((0, 0, 0.14 * u)), (0.09 * u, 0.05 * u, (0.26 - 0.08 * abs(t) * 2) * u), 'gold', 'head', rot=face_to(n), seg=(8, 6))
        p, n = c.surf(0, 0.60, 0.11 * u)
        g.ell(p, 0.06 * u, 'red', 'head', seg=(8, 6))
        for s, _ in SIDES:
            g.cap(c.H(s * 0.55, 0.0, 1.05), c.H(s * 0.85, -0.05, 1.32), 0.018 * u, 0.018 * u, 'gold', 'head', nu=6, h=2)
            g.ell(c.H(s * 0.88, -0.05, 1.38), 0.11 * u, 'red', 'head', seg=(10, 8))
        return
    if kind == 'warrior':      # 關公：綠巾
        hair_shell(c, hairline=0.55)
        rim = dome(c, 'main', 0.42, 1.11, tilt=0.12)
        g.ell(c.H(0, 0.30, 0.95), (0.62 * u, 0.50 * u, 0.42 * u), 'main', 'head', seg=(16, 12))
        g.tube(rim, 0.05 * u, 'gold', 'head', nv=8, closed=True)
        p, n = c.surf(0, 0.60, 0.12 * u)
        ruyi(g, p, n, 0.10 * u, 'head')
        g.ell(c.H(0, 0.2, 1.42), 0.13 * u, 'red', 'head', seg=(10, 8))
        g.ell(c.H(0, 1.02, -0.25), (0.42 * u, 0.10 * u, 0.42 * u), 'main', 'head', rot=(-0.2, 0, 0), sq=0.7, seg=(12, 8))
        return
    if kind == 'official':     # 烏紗帽（文昌、城隍）
        rim = dome(c, 'dark', 0.42, 1.09, tilt=0.10)
        g.ell(c.H(0, 0.38, 1.02), (0.50 * u, 0.36 * u, 0.36 * u), 'dark', 'head', sq=0.7, seg=(14, 10))
        g.tube(rim, 0.035 * u, 'gold', 'head', nv=6, closed=True)
        p, n = c.surf(0, 0.60, 0.10 * u)
        g.ell(p, (0.09 * u, 0.03 * u, 0.09 * u), 'gold', 'head', rot=face_to(n), sq=0.6, seg=(8, 6))
        for s, _ in SIDES:
            g.ell(c.H(s * 1.45, 0.62, 0.62), (0.48 * u, 0.03 * u, 0.11 * u), 'dark', 'head', seg=(12, 6))
            g.tube([c.H(s * 0.98, 0.62, 0.62), c.H(s * 1.9, 0.62, 0.62)], 0.018 * u, 'gold', 'head', nv=5)
        return
    if kind == 'scholar':      # 儒巾（華佗）
        rim = dome(c, 'sub', 0.44, 1.09, tilt=0.10)
        g.ell(c.H(0, 0.25, 1.0), (0.45 * u, 0.40 * u, 0.36 * u), 'sub', 'head', sq=0.75, seg=(14, 10))
        g.tube(rim, 0.04 * u, 'ivory', 'head', nv=6, closed=True)
        for s, _ in SIDES:
            g.cap(c.H(s * 0.25, 1.05, 0.5), c.H(s * 0.35, 1.2, -0.45), 0.06 * u, 0.04 * u, 'sub', 'head', nu=6, h=2)
        return
    if kind == 'yuanwai':      # 員外帽（土地公）
        rim = dome(c, 'dark', 0.40, 1.10, tilt=0.10)
        g.ell(c.H(0, 0.1, 1.02), (0.55 * u, 0.50 * u, 0.30 * u), 'dark', 'head', sq=0.7, seg=(14, 10))
        g.tube(rim, 0.045 * u, 'gold', 'head', nv=6, closed=True)
        p, n = c.surf(0, 0.58, 0.12 * u)
        g.ell(p, 0.085 * u, 'gold', 'head', seg=(10, 8))
        g.ell(p + n * 0.05 * u, 0.04 * u, 'red', 'head', seg=(8, 6))
        for s, _ in SIDES:
            g.ell(c.H(s * 1.08, 0.25, 0.30), (0.05 * u, 0.26 * u, 0.26 * u), 'dark', 'head', seg=(10, 8))
        return
    if kind == 'elder':        # 白髮髻（月老）
        hair_shell(c, hairline=0.58, color='white')
        g.ell(c.H(0, 0.1, 1.12), 0.22 * u, 'white', 'head', seg=(12, 10))
        g.torus(c.H(0, 0.1, 0.95), 0.17 * u, 0.04 * u, 'red', 'head', nu=14, nv=6)
        return
    if kind == 'buns':         # 雙髻（太子爺）
        hair_shell(c, hairline=0.50)
        bangs(c, n=3, spread=0.6)
        for s, _ in SIDES:
            g.ell(c.H(s * 0.62, 0.05, 1.05), 0.24 * u, 'hair', 'head', seg=(12, 10))
            g.torus(c.H(s * 0.55, 0.05, 0.88), 0.13 * u, 0.035 * u, 'red', 'head', rot=(0, s * 0.5, 0), nu=14, nv=6)
        return
    if kind == 'helmet':       # 將軍盔（韋馱、伽藍）
        rim = dome(c, 'gold', 0.38, 1.10, tilt=0.12)
        g.tube(rim, 0.05 * u, 'gold2', 'head', nv=8, closed=True)
        g.lathe(c.H(0, 0.05, 1.05), [(0.16 * u, 0), (0.10 * u, 0.12 * u), (0.05 * u, 0.34 * u)], 'gold', 'head', nu=10)
        g.ell(c.H(0, 0.05, 1.05) + Vector((0, 0, 0.42 * u)), 0.12 * u, 'red', 'head', seg=(10, 8))
        p, n = c.surf(0, 0.58, 0.12 * u)
        ruyi(g, p, n, 0.09 * u, 'head', 'gold2')
        for s, _ in SIDES:
            g.ell(c.H(s * 1.04, 0.05, 0.05), (0.07 * u, 0.30 * u, 0.36 * u), 'gold', 'head', seg=(10, 8))
        return
    raise ValueError(kind)


# ══════════ 鬚 ══════════
def beard(c, kind):
    g, u = c.g, c.u
    if not kind:
        return
    col = 'white' if kind.startswith('white') else 'hair'
    for s, _ in SIDES:     # 八字鬍
        a = c.surf(s * 0.05, -0.36, 0.02 * u)[0]; b = c.surf(s * 0.42, -0.46, 0.03 * u)[0]
        g.cap(a, b, 0.045 * u, 0.02 * u, col, 'head', nu=8, h=3)
    chin = c.surf(0, -0.72, 0)[0]
    if kind == 'short':
        g.cap(chin, chin + Vector((0, -0.05 * u, -0.32 * u)), 0.10 * u, 0.03 * u, col, 'beard', nu=8, h=3)
    elif kind == 'white_long':   # 蓬鬆白鬚
        g.ell(chin + Vector((0, -0.05 * u, -0.22 * u)), (0.42 * u, 0.20 * u, 0.42 * u), col, 'beard', seg=(14, 10))
        g.ell(chin + Vector((0, -0.10 * u, -0.62 * u)), (0.26 * u, 0.15 * u, 0.36 * u), col, 'beard', seg=(12, 10))
        for s, _ in SIDES:
            g.ell(c.surf(s * 0.75, -0.62, 0)[0], (0.2 * u, 0.14 * u, 0.26 * u), col, 'beard', seg=(10, 8))
    else:                        # 五綹長鬚（關公）／三綹
        strands = (-0.62, -0.32, 0, 0.32, 0.62) if kind == 'black_long' else (-0.4, 0, 0.4)
        ln = 1.0 if kind == 'black_long' else 0.6
        for t in strands:
            a = c.surf(t, -0.62 + 0.10 * abs(t), 0.0)[0]
            g.tube([a, a + Vector((t * 0.05 * u, -0.10 * u, -0.45 * ln * u)), a + Vector((t * 0.02 * u, -0.08 * u, -(0.95 - 0.25 * abs(t)) * ln * u))],
                   (0.13 * u, 0.05 * u), col, 'beard', nv=8)


# ══════════ 身體（神明） ══════════
def bean(x, y, z):
    k = 1 + 0.16 * max(0.0, -z)
    return x * k, y * k, z


def ring_pts(center, axis, r, n=20):
    axis = Vector(axis).normalized(); e = axis.orthogonal().normalized(); f = axis.cross(e)
    return [Vector(center) + (e * math.cos(2 * PI * i / n) + f * math.sin(2 * PI * i / n)) * r for i in range(n)]


def deity_body(g, hz, o):
    posture = o.get('posture', 'lotus')
    armor = o.get('armor', False)
    g.ell((0, 0, hz + 0.58), (0.45, 0.37, 0.48), 'main', 'spine', seg=(22, 16), deform=bean)
    # 交領：左右兩片內襯＋金邊
    for s, _ in SIDES:
        g.tube([(s * 0.26, -0.22, hz + 0.98), (s * 0.10, -0.345, hz + 0.78), (-s * 0.10, -0.40, hz + 0.50)], (0.065, 0.075), 'inner', 'spine', nv=8)
        g.tube([(s * 0.30, -0.235, hz + 0.985), (s * 0.15, -0.37, hz + 0.78), (-s * 0.04, -0.435, hz + 0.50)], 0.02, 'gold', 'spine', nv=5)
    g.torus((0, 0, hz + 1.0), 0.23, 0.05, 'inner', 'spine', nu=20, nv=6)
    # 腰帶與胸前如意
    g.torus((0, 0, hz + 0.34), 0.49, 0.055, 'dark' if armor else 'gold', 'spine', nu=24, nv=6, sy=0.84)
    ruyi(g, (0, -0.445, hz + 0.34), (0, -1, 0), 0.085, 'spine')
    if armor:   # 金甲：胸甲＋肩甲（肩甲跟上臂動）
        g.ell((0, -0.16, hz + 0.62), (0.34, 0.26, 0.30), 'gold', 'spine', seg=(16, 12))
        for s, sd in SIDES:
            g.ell((s * 0.52, 0, hz + 0.92), (0.24, 0.22, 0.17), 'gold', f'arm_{sd}', seg=(14, 10))
            g.torus((s * 0.52, 0, hz + 0.87), 0.225, 0.03, 'gold2', f'arm_{sd}', nu=16, nv=6, sy=0.92)
    if posture == 'lotus':        # 盤坐：兩顆大膝蓋＋中間衣襬
        g.ell((0, -0.16, hz + 0.20), (0.66, 0.52, 0.25), 'inner', 'hips', seg=(22, 14))
        for s, _ in SIDES:
            g.ell((s * 0.62, -0.26, hz + 0.19), (0.40, 0.36, 0.235), 'inner', 'hips', seg=(18, 12))
            g.tube([(s * 0.95, -0.40, hz + 0.10), (s * 0.55, -0.66, hz + 0.16), (0, -0.60, hz + 0.33)], 0.022, 'gold', 'hips', nv=5)
        g.ell((0, -0.50, hz + 0.20), (0.34, 0.22, 0.24), 'main', 'hips', seg=(16, 10))   # 前襬
        g.tube([(-0.30, -0.66, hz + 0.10), (0, -0.74, hz + 0.06), (0.30, -0.66, hz + 0.10)], 0.022, 'gold', 'hips', nv=5)
        ruyi(g, (0, -0.725, hz + 0.20), (0, -1, 0.2), 0.07, 'hips')
    elif posture == 'chair':      # 垂足坐：大腿向前、小腿垂下、雲頭靴
        g.ell((0, -0.20, hz + 0.16), (0.62, 0.52, 0.26), 'main', 'hips', seg=(22, 14))
        for s, _ in SIDES:
            g.ell((s * 0.34, -0.52, hz + 0.10), (0.30, 0.34, 0.26), 'main', 'hips', seg=(16, 12))
            g.lathe((s * 0.34, -0.66, hz - 0.62), [(0.27, 0), (0.30, 0.10), (0.26, 0.62)], 'inner', 'hips', nu=16)
            g.torus((s * 0.34, -0.66, hz - 0.60), 0.285, 0.025, 'gold', 'hips', nu=18, nv=5)
            g.ell((s * 0.34, -0.80, hz - 0.66), (0.20, 0.30, 0.13), 'dark', 'hips', seg=(14, 10))
            g.torus((s * 0.34, -0.80, hz - 0.745), 0.19, 0.03, 'gold', 'hips', nu=16, nv=5, sy=1.5)
        g.ell((0, -0.60, hz - 0.12), (0.22, 0.14, 0.44), 'main', 'hips', sq=0.8, seg=(12, 10))   # 蔽膝
        g.tube([(-0.2, -0.735, hz - 0.5), (0, -0.75, hz - 0.56), (0.2, -0.735, hz - 0.5)], 0.02, 'gold', 'hips', nv=5)
        ruyi(g, (0, -0.745, hz - 0.2), (0, -1, 0), 0.075, 'hips')
    else:                         # 立姿：長袍到地
        g.lathe((0, 0, hz - 0.95), [(0.62, 0), (0.64, 0.06), (0.50, 0.60), (0.46, 1.25)], 'main', 'hips', nu=22, sy=0.86, colors=['gold', 'main', 'main'])
        g.ell((0, -0.50, hz - 0.45), (0.20, 0.10, 0.52), 'inner', 'hips', sq=0.8, seg=(12, 10))
        g.tube([(-0.2, -0.56, hz - 0.92), (-0.2, -0.56, hz - 0.1)], 0.018, 'gold', 'hips', nv=5)
        g.tube([(0.2, -0.56, hz - 0.92), (0.2, -0.56, hz - 0.1)], 0.018, 'gold', 'hips', nv=5)
        for s, _ in SIDES:
            g.ell((s * 0.26, -0.50, hz - 0.92), (0.19, 0.28, 0.11), 'dark', 'hips', seg=(12, 8))


WRIST = {   # 持物 → 手腕位置（相對髖高；x 乘上左右）
    'rest': (0.50, -0.52, 0.40), 'palm': (0.27, -0.56, 0.50), 'up': (0.40, -0.52, 0.70), 'pole': (0.76, -0.40, 0.62),
    'center': (0.11, -0.60, 0.60), 'beard': (0.20, -0.62, 0.84), 'low': (0.12, -0.62, 0.44),
}
GRIP = {'vase': 'palm', 'ingot': 'palm', 'book': 'palm', 'gourd': 'palm', 'peach': 'palm', 'pearl': 'palm',
        'willow': 'up', 'brush': 'up', 'lotus': 'up', 'sword': 'up', 'ruyi': 'up', 'ring': 'up',
        'staff': 'pole', 'guandao': 'pole', 'xizhang': 'pole', 'spear': 'pole', 'thread_staff': 'pole',
        'tablet': 'center', 'beard': 'beard', 'vajra': 'low', None: 'rest'}


def arm_joints(hz, s, held, posture):
    S = Vector((s * 0.50, 0.0, hz + 0.86))
    w = WRIST[GRIP.get(held, 'rest')]
    W = Vector((s * w[0], w[1], hz + w[2]))
    if held is None and posture != 'lotus':
        W = Vector((s * 0.46, -0.50, hz + 0.44))
    mid = (S + W) / 2
    E = mid + Vector((s * 0.75, 0.30, -0.55)).normalized() * 0.20
    return S, E, W


def deity_arm(g, s, sd, S, E, W, o):
    up, fo, ha = f'arm_{sd}', f'fore_{sd}', f'hand_{sd}'
    d = (W - E).normalized()
    g.cap(S, E, 0.17, 0.175, 'main', up, nu=12, h=4)
    g.cap(E, W - d * 0.02, 0.175, 0.215, 'main', fo, nu=12, h=4)                      # 寬袖
    g.ell(W + Vector((0, 0.03, -0.17)) - d * 0.06, (0.17, 0.20, 0.24), 'main', fo, seg=(14, 10))   # 垂袖
    g.tube(ring_pts(W + d * 0.005, d, 0.205, 18), 0.022, 'gold', fo, nv=5, closed=True)
    g.ell(W + d * 0.02, (0.15, 0.15, 0.15), 'ivory', fo, seg=(10, 8))                  # 內袖
    hp = W + d * 0.15
    g.ell(hp, (0.125, 0.125, 0.125), 'skin', ha, seg=(14, 10))
    g.ell(hp + Vector((-s * 0.08, -0.03, 0.07)), 0.055, 'skin', ha, seg=(8, 6))        # 拇指
    return hp


# ══════════ 持物 ══════════
def held_item(g, kind, hp, s, sd, hz, base_z):
    """hp＝手心位置；回傳 None。base_z＝地面高度（長柄兵器拄地用）。"""
    b = f'hand_{sd}'
    P = Vector(hp)
    if kind == 'vase':        # 淨瓶
        g.lathe(P + Vector((0, 0, 0.10)), [(0.07, 0), (0.15, 0.06), (0.17, 0.16), (0.10, 0.30), (0.055, 0.38), (0.065, 0.48), (0.085, 0.50)], 'white', b, nu=14)
        g.torus(P + Vector((0, 0, 0.60)), 0.08, 0.014, 'gold', b, nu=12, nv=5)
        g.ell(P + Vector((0, -0.165, 0.27)), (0.05, 0.015, 0.05), 'gold', b, seg=(8, 6))
    elif kind == 'willow':    # 楊柳枝
        pts = [P + Vector((0, 0, -0.05)), P + Vector((s * 0.03, 0, 0.35)), P + Vector((s * 0.14, -0.03, 0.62)), P + Vector((s * 0.32, -0.06, 0.72))]
        g.tube(pts, (0.022, 0.012), 'leaf2', b, nv=5)
        for i, (dx, dz) in enumerate(((0.05, 0.30), (0.12, 0.48), (0.20, 0.60), (0.30, 0.64), (0.36, 0.55), (0.24, 0.42))):
            g.ell(P + Vector((s * dx, -0.05, dz - 0.10)), (0.045, 0.02, 0.13), 'leaf', b, rot=(0, s * (0.3 + 0.12 * i), 0), seg=(8, 6))
    elif kind == 'tablet':    # 圭（雙手捧）
        c = Vector((0, P.y - 0.02, P.z + 0.22))
        g.ell(c, (0.085, 0.04, 0.44), 'gold', b, sq=0.6, seg=(10, 10))
        g.ell(c + Vector((0, -0.03, 0.05)), (0.05, 0.02, 0.30), 'ivory', b, sq=0.6, seg=(8, 8))
    elif kind in ('staff', 'thread_staff'):   # 木杖（月老另繫紅線）
        x = P.x
        g.tube([(x, P.y, base_z), (x, P.y, P.z + 0.3), (x + s * 0.02, P.y, hz + 1.70), (x - s * 0.10, P.y, hz + 1.92), (x - s * 0.22, P.y, hz + 1.80)], (0.05, 0.04), 'wood', b, nv=8)
        if kind == 'thread_staff':
            g.torus((x - s * 0.05, P.y, hz + 1.55), 0.13, 0.022, 'red', b, rot=RX90, nu=14, nv=5)
            g.tube([(x - s * 0.05, P.y - 0.02, hz + 1.42), (x - s * 0.10, P.y - 0.04, hz + 1.15), (x, P.y - 0.05, hz + 0.95)], 0.014, 'red', b, nv=5)
    elif kind == 'xizhang':   # 錫杖
        x = P.x
        g.tube([(x, P.y, base_z), (x, P.y, hz + 1.85)], 0.035, 'gold', b, nv=8)
        g.torus((x, P.y, hz + 2.02), 0.16, 0.028, 'gold', b, rot=RX90, nu=16, nv=6)
        for dx in (-0.16, 0.16):
            g.torus((x + dx, P.y, hz + 1.90), 0.06, 0.014, 'gold2', b, rot=RX90, nu=10, nv=5)
        g.ell((x, P.y, hz + 2.22), 0.05, 'gold', b, seg=(8, 6))
    elif kind in ('guandao', 'spear'):
        x = P.x
        g.tube([(x, P.y, base_z + 0.05), (x, P.y, hz + 1.55)], 0.04, 'dark', b, nv=8)
        g.lathe((x, P.y, base_z), [(0.02, 0), (0.07, 0.08), (0.05, 0.16)], 'gold', b, nu=8)
        g.lathe((x, P.y, hz + 1.50), [(0.06, 0), (0.09, 0.05), (0.06, 0.12)], 'gold', b, nu=10)
        if kind == 'guandao':   # 偃月刀：白玉刀身＋金刀背
            pts = [(x, P.y, hz + 1.60), (x + s * 0.03, P.y, hz + 1.95), (x - s * 0.04, P.y, hz + 2.28), (x - s * 0.20, P.y, hz + 2.52)]
            g.ell((x - s * 0.12, P.y, hz + 2.02), (0.20, 0.035, 0.46), 'white', b, rot=(0, -s * 0.16, 0), seg=(14, 12))
            g.tube(pts, (0.04, 0.02), 'gold', b, nv=6)
            ruyi(g, (x - s * 0.06, P.y - 0.045, hz + 1.78), (0, -1, 0), 0.05, b)
        else:
            g.lathe((x, P.y, hz + 1.60), [(0.07, 0), (0.09, 0.10), (0.0, 0.45)], 'gold', b, nu=8)
            g.ell((x, P.y, hz + 1.56), (0.13, 0.13, 0.08), 'red', b, seg=(10, 6))
    elif kind == 'ingot':     # 元寶
        c = P + Vector((0, 0, 0.14))
        g.ell(c, (0.21, 0.13, 0.09), 'gold', b, seg=(14, 8))
        g.ell(c + Vector((0, 0, 0.07)), 0.10, 'gold', b, seg=(10, 8))
        for k in (-1, 1):
            g.ell(c + Vector((k * 0.19, 0, 0.05)), (0.07, 0.11, 0.09), 'gold', b, seg=(8, 6))
    elif kind == 'book':      # 簿冊
        c = P + Vector((0, 0, 0.12))
        g.ell(c, (0.20, 0.15, 0.045), 'sub', b, sq=0.4, seg=(10, 8))
        g.ell(c + Vector((0, -0.005, 0.0)), (0.185, 0.155, 0.03), 'ivory', b, sq=0.4, seg=(10, 8))
        g.ell(c + Vector((s * 0.1, 0, 0.045)), (0.035, 0.11, 0.01), 'ivory', b, sq=0.5, seg=(8, 4))
    elif kind == 'gourd':     # 葫蘆
        c = P + Vector((0, 0, 0.12))
        g.ell(c, 0.15, 'amber', b, seg=(12, 10)); g.ell(c + Vector((0, 0, 0.20)), 0.10, 'amber', b, seg=(12, 10))
        g.torus(c + Vector((0, 0, 0.12)), 0.075, 0.018, 'red', b, nu=12, nv=5)
        g.cap(c + Vector((0, 0, 0.28)), c + Vector((0.02, 0, 0.35)), 0.02, 0.015, 'wood', b, nu=6, h=2)
    elif kind == 'peach':     # 壽桃
        c = P + Vector((0, 0, 0.15))
        g.ell(c, (0.15, 0.15, 0.16), 'peach', b, seg=(12, 10)); g.ell(c + Vector((0, 0, 0.14)), (0.06, 0.06, 0.07), 'peach', b, seg=(8, 6))
        g.ell(c + Vector((0.08, 0, -0.12)), (0.10, 0.03, 0.05), 'leaf', b, rot=(0, 0.4, 0), seg=(8, 6))
    elif kind == 'pearl':     # 寶珠
        g.ell(P + Vector((0, 0, 0.16)), 0.12, 'white', b, seg=(14, 10))
    elif kind == 'brush':     # 筆
        g.tube([P + Vector((0, 0, -0.10)), P + Vector((0, 0, 0.40))], 0.022, 'wood', b, nv=6)
        g.lathe(P + Vector((0, 0, 0.40)), [(0.03, 0), (0.04, 0.05), (0.0, 0.16)], 'dark', b, nu=8)
    elif kind == 'sword':     # 智慧劍
        g.tube([P + Vector((0, 0, -0.12)), P + Vector((0, 0, 0.08))], 0.028, 'gold', b, nv=6)
        g.ell(P + Vector((0, 0, 0.10)), (0.13, 0.04, 0.03), 'gold', b, seg=(8, 6))
        g.ell(P + Vector((0, 0, 0.52)), (0.05, 0.016, 0.42), 'white', b, seg=(8, 10))
    elif kind == 'lotus':     # 蓮花
        g.tube([P + Vector((0, 0, -0.08)), P + Vector((s * 0.05, 0, 0.40))], 0.018, 'leaf2', b, nv=5)
        c = P + Vector((s * 0.05, 0, 0.46))
        for i in range(6):
            a = 2 * PI * i / 6
            g.ell(c + Vector((math.cos(a) * 0.07, math.sin(a) * 0.07, 0.03)), (0.06, 0.06, 0.10), 'accent', b, seg=(8, 6))
        g.ell(c + Vector((0, 0, 0.05)), 0.05, 'gold', b, seg=(8, 6))
    elif kind == 'ruyi':      # 如意
        g.tube([P + Vector((0, 0, -0.12)), P + Vector((0, -0.02, 0.2)), P + Vector((0, -0.08, 0.42))], 0.028, 'gold', b, nv=6)
        ruyi(g, P + Vector((0, -0.11, 0.50)), (0, -1, 0.3), 0.07, b)
    elif kind == 'ring':      # 乾坤圈
        g.torus(P + Vector((s * 0.05, 0, 0.12)), 0.24, 0.035, 'gold', b, rot=(PI / 2, 0, 0.3), nu=20, nv=6)
    elif kind == 'vajra':     # 降魔杵（雙手按杵拄地）
        g.tube([(0, P.y - 0.02, base_z + 0.12), (0, P.y - 0.02, P.z + 0.12)], 0.04, 'gold', b, nv=8)
        g.lathe((0, P.y - 0.02, base_z), [(0.0, 0), (0.09, 0.14), (0.04, 0.24)], 'gold', b, nu=8)
        g.ell((0, P.y - 0.02, P.z + 0.16), (0.10, 0.10, 0.08), 'gold', b, seg=(10, 8))
    elif kind in (None, 'beard'):
        pass
    else:
        raise ValueError(kind)


# ══════════ 背光：一個大細環＋一小段金（整套畫風的簽名） ══════════
def halo(g, center, R=1.2):
    c = Vector(center)
    g.torus(c, R, 0.042, 'accent', 'halo', rot=RX90, nu=56, nv=8)
    g.torus(c, R, 0.058, 'gold', 'halo', rot=RX90, arc=(PI * 1.08, PI * 1.30), nu=56, nv=8)
    for a in (PI * 1.08, PI * 1.30):
        g.ell(c + Vector((math.cos(a) * R, 0, math.sin(a) * R)), 0.066, 'gold', 'halo', seg=(8, 6))


# ══════════ 座台 ══════════
def seat(g, kind):
    """回傳髖部高度（坐面高）。"""
    if kind == 'lotus':
        g.lathe((0, 0, 0), [(1.02, 0), (1.06, 0.05), (1.0, 0.10), (0.9, 0.12)], 'gold', 'root', nu=28)
        for ring, (n, r, z, sz, tilt, col) in enumerate(((10, 0.86, 0.26, 0.26, 0.55, 'petal'), (10, 0.74, 0.44, 0.25, 0.25, 'petal2'))):
            for i in range(n):
                a = 2 * PI * (i + 0.5 * ring) / n
                R = Euler((0, 0, a - PI / 2)).to_matrix() @ Euler((-tilt, 0, 0)).to_matrix()
                g.ell((math.cos(a) * r, math.sin(a) * r, z), (0.30, 0.13, sz), col, 'root', rot=R, seg=(12, 8))
        g.lathe((0, 0, 0.50), [(0.80, 0), (0.84, 0.08), (0.78, 0.13), (0.0, 0.13)], 'gold', 'root', nu=24)
        return 0.62
    if kind == 'throne':
        g.ell((0, 0.05, 0.50), (0.98, 0.72, 0.30), 'throne', 'root', sq=0.42, seg=(16, 12))
        g.ell((0, 0.05, 0.80), (1.02, 0.76, 0.05), 'gold', 'root', sq=0.42, seg=(16, 6))
        g.ell((0, 0.74, 1.25), (0.88, 0.09, 0.55), 'throne', 'root', sq=0.5, seg=(14, 10))
        g.tube([(-0.86, 0.74, 0.8), (-0.86, 0.74, 1.62), (-0.6, 0.74, 1.84), (0.6, 0.74, 1.84), (0.86, 0.74, 1.62), (0.86, 0.74, 0.8)], 0.055, 'gold', 'root', nv=8)
        ruyi(g, (0, 0.84, 1.3), (0, 1, 0), 0.16, 'root')
        for s, _ in SIDES:
            g.ell((s * 0.94, 0.05, 1.0), (0.07, 0.55, 0.20), 'throne', 'root', sq=0.5, seg=(10, 8))
            g.tube([(s * 0.94, 0.62, 1.24), (s * 0.94, -0.52, 1.24)], 0.06, 'gold', 'root', nv=8)
            g.ell((s * 0.94, -0.56, 1.24), 0.12, 'gold', 'root', seg=(10, 8))
            for y in (-0.5, 0.55):
                g.lathe((s * 0.82, y, 0), [(0.10, 0), (0.12, 0.06), (0.08, 0.22)], 'gold', 'root', nu=10)
        return 0.86
    # 立姿用的雲座
    g.lathe((0, 0, 0), [(0.86, 0), (0.90, 0.05), (0.84, 0.12), (0.70, 0.16), (0.0, 0.16)], 'gold', 'root', nu=24)
    for i in range(7):
        a = 2 * PI * i / 7
        g.ell((math.cos(a) * 0.62, math.sin(a) * 0.55, 0.24), (0.30, 0.28, 0.17), 'white', 'root', seg=(10, 8))
    return 0.30
