# ちきゅうぎ の りく の かたち（science/js/labs/space/land.js）を、ちずの へや の せかいちず（chizu/js/map-world.js、Natural Earth）から つくる。
# つかいかた：pip install shapely && python3 science/tools/make-land.py
import json, math, os, re
from shapely.geometry import Polygon
from shapely.ops import unary_union
R = os.path.join(os.path.dirname(__file__), '..', '..')
src = open(os.path.join(R, 'chizu/js/map-world.js'), encoding='utf8').read()
KW = float(re.search(r'KW\s*=\s*([\d.]+)', open(os.path.join(R, 'chizu/tools/make-maps.py'), encoding='utf8').read()).group(1))
my = lambda lat: 1.25 * math.log(math.tan(math.pi / 4 + .4 * math.radians(lat)))
def inv(x, y):
    m = my(84) - y / KW * math.pi / 180
    return x / KW - 25, math.degrees((math.atan(math.exp(m / 1.25)) - math.pi / 4) / .4)
ps = []
for d in re.findall(r'"d":"([^"]+)"', src):
    for ring in d.split('Z'):
        q = [inv(*map(float, p.split())) for p in re.split('[ML]', ring) if p.strip()]
        if len(q) > 2:
            p = Polygon(q).buffer(0)
            if not p.is_empty: ps.append(p)
u = unary_union([p.buffer(.5) for p in ps]).buffer(-.45)
out = []
for g in sorted(getattr(u, 'geoms', [u]), key=lambda g: -g.area):
    if g.area < 9: continue
    s = Polygon(g.exterior).simplify(1.1).segmentize(9)
    out.append([[round(x, 1) if x <= 180 else round(x - 360, 1), round(y, 1)] for x, y in s.exterior.coords[:-1]])
out.append([[x, -70 - 4 * (x % 60 == 0)] for x in range(-180, 180, 12)])   # なんきょく（だいたい の かたち）
with open(os.path.join(R, 'science/js/labs/space/land.js'), 'w', encoding='utf8') as f:
    f.write('/* 自動で つくった ファイル（science/tools/make-land.py）。もとの データ：Natural Earth（パブリックドメイン）。りく の かたち [けいど, いど] */\nexport const LAND = ' + json.dumps(out, separators=(',', ':')) + ';\n')
print(len(out), sum(map(len, out)), [min(p[1] for q in out for p in q), max(p[1] for q in out for p in q)])
