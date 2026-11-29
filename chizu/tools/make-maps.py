#!/usr/bin/env python3
"""ちずの へや の 地図データ（chizu/js/map-jp.js・map-world.js）を つくる。
もとの データ：Natural Earth（パブリックドメイン）https://www.naturalearthdata.com/
  ne_10m_admin_1_states_provinces.geojson（日本の 47都道府県）
  ne_110m_admin_0_countries.geojson（せかいの くに）
つかいかた：python3 make-maps.py <admin1.geojson> <countries110.geojson> <出力フォルダ>
"""
import json, math, sys

def dp(pts, tol):
    """Douglas-Peucker で 点を へらす"""
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    st = [(0, len(pts) - 1)]
    while st:
        a, b = st.pop(); ax, ay = pts[a]; bx, by = pts[b]; dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy) or 1e-9
        md, mi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs(dy * px - dx * py + bx * ay - by * ax) / L if (dx or dy) else math.hypot(px - ax, py - ay)
            if d > md: md, mi = d, i
        if md > tol: keep[mi] = True; st += [(a, mi), (mi, b)]
    return [p for p, k in zip(pts, keep) if k]

def area(r):
    return sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r))) / 2

def centroid(r):
    A = area(r) or 1e-9; cx = cy = 0
    for i in range(len(r)):
        x0, y0 = r[i - 1]; x1, y1 = r[i]; c = x0 * y1 - x1 * y0; cx += (x0 + x1) * c; cy += (y0 + y1) * c
    return cx / (6 * A), cy / (6 * A)

def inside(r, x, y):
    c = False
    for i in range(len(r)):
        x0, y0 = r[i - 1]; x1, y1 = r[i]
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0: c = not c
    return c

def label(r):
    """ラベルの いち：じゅうしん（なかに なければ なかの てんを さがす）"""
    x, y = centroid(r)
    if inside(r, x, y): return x, y
    xs = [p[0] for p in r]; ys = [p[1] for p in r]; best = None
    for i in range(1, 20):
        for j in range(1, 20):
            px = min(xs) + (max(xs) - min(xs)) * i / 20; py = min(ys) + (max(ys) - min(ys)) * j / 20
            if inside(r, px, py):
                d = min(math.hypot(px - a, py - b) for a, b in r)
                if not best or d > best[0]: best = (d, px, py)
    return (best[1], best[2]) if best else (x, y)

def path(rings):
    return ''.join('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in r) + 'Z' for r in rings)

def polys(geom):
    return geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]

def build(feats, proj, tol, minA, keep=lambda f, lon, lat: True, extra=lambda f: {}):
    out = []; allx = []; ally = []
    for fid, f in feats:
        rings = []
        for poly in polys(f['geometry']):
            ring = poly[0]
            lon = sum(p[0] for p in ring) / len(ring); lat = sum(p[1] for p in ring) / len(ring)
            if not keep(fid, lon, lat): continue
            r = dp([proj(p[0], p[1], fid, lon, lat) for p in ring], tol)
            if len(r) >= 4 and abs(area(r)) >= minA: rings.append(r)
        if not rings: continue
        big = max(rings, key=lambda r: abs(area(r)))
        lx, ly = label(big)
        xs = [p[0] for r in rings for p in r]; ys = [p[1] for r in rings for p in r]
        allx += xs; ally += ys
        o = {'id': fid}; o.update(extra(f))
        o.update({'lx': round(lx, 1), 'ly': round(ly, 1),
                  'box': [round(min(xs), 1), round(min(ys), 1), round(max(xs) - min(xs), 1), round(max(ys) - min(ys), 1)], 'd': path(rings)})
        out.append(o)
    return out, [min(allx), min(ally), max(allx), max(ally)]

def main(a1, c110, outdir):
    # ---- にほん ----
    jp = [(f['properties']['iso_3166_2'], f) for f in json.load(open(a1))['features'] if f['properties'].get('adm0_a3') == 'JPN']
    K = 62; C = math.cos(math.radians(36.5))
    def pj(lon, lat, fid, clon, clat):
        if fid == 'JP-47':  # おきなわは ひだりうえの はこに（にほんちずで よく ある かきかた）
            lon += 4.2; lat += 15.0
        return ((lon - 128.6) * C * K, (45.8 - lat) * K)
    def kj(fid, lon, lat):
        if fid == 'JP-47': return lon > 127.5 and lat > 26  # おきなわ ほんとう と まわり
        if fid == 'JP-13': return lat > 34.6                  # いずしょとう・おがさわらは のせない
        if fid == 'JP-46': return lat > 30                    # あまみは のせない（やくしま まで）
        return True
    jpo, jb = build(jp, pj, .45, 2.0, kj)
    # ---- せかい（にほんが まんなかの ちず）----
    W = [(f['properties']['ADM0_A3'], f) for f in json.load(open(c110))['features'] if f['properties']['ADM0_A3'] not in ('ATA', 'ATF')]
    KW = 2.9
    def my(lat):
        lat = max(-58, min(82, lat)); return 1.25 * math.log(math.tan(math.pi / 4 + .4 * math.radians(lat)))
    def pw(lon, lat, fid, clon, clat):
        if clon < -25: lon += 360
        return ((lon + 25) * KW, (my(84) - my(lat)) * 180 / math.pi * KW)
    CC = {'Asia': 'as', 'Europe': 'eu', 'Africa': 'af', 'North America': 'na', 'South America': 'sa', 'Oceania': 'oc'}
    wo, wb = build(W, pw, .35, 1.5, extra=lambda f: {'c': CC.get(f['properties']['CONTINENT'], '')})
    for name, data, b in (('map-jp.js', jpo, jb), ('map-world.js', wo, wb)):
        var = 'MAP_JP' if name == 'map-jp.js' else 'MAP_WORLD'
        with open(f'{outdir}/{name}', 'w') as fp:
            fp.write(f'/* 自動で つくった ファイル（chizu/tools/make-maps.py）。もとの データ：Natural Earth（パブリックドメイン）*/\n')
            fp.write(f"const {var} = {{ box: {json.dumps([round(v, 1) for v in b])}, list: [\n")
            for o in data: fp.write(json.dumps(o, ensure_ascii=False, separators=(',', ':')) + ',\n')
            fp.write(']};\n')
        print(name, len(data), b)

if __name__ == '__main__':
    main(*sys.argv[1:4])
