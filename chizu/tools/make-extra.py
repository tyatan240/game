#!/usr/bin/env python3
"""ちきゅうぎ（chizu/js/globe.js）だけ で つかう くに を つくる → chizu/js/map-extra.js
   ひらいた ちず（make-maps.py）に ない もの：なんきょく たいりく（110m の ATA）と、110m に ない ちいさな くに（50m から）。
   けいど・いど の まま（ずほう なし）。もとの データ：Natural Earth（パブリックドメイン）
   つかいかた：python3 make-extra.py ne_110m_admin_0_countries.geojson ne_50m_admin_0_countries.geojson ../js
"""
import json, sys, math

# ちいさな くに（どくりつ こく）：id → [なまえ, たいりく]
SMALL = {
    'SGP': ['シンガポール', 'as'], 'BHR': ['バーレーン', 'as'], 'MDV': ['モルディブ', 'as'],
    'MLT': ['マルタ', 'eu'], 'AND': ['アンドラ', 'eu'], 'LIE': ['リヒテンシュタイン', 'eu'], 'MCO': ['モナコ', 'eu'], 'SMR': ['サンマリノ', 'eu'], 'VAT': ['バチカン', 'eu'],
    'MUS': ['モーリシャス', 'af'], 'SYC': ['セーシェル', 'af'], 'COM': ['コモロ', 'af'], 'CPV': ['カーボベルデ', 'af'], 'STP': ['サントメ・プリンシペ', 'af'],
    'BRB': ['バルバドス', 'na'], 'LCA': ['セントルシア', 'na'], 'VCT': ['セントビンセント', 'na'], 'GRD': ['グレナダ', 'na'], 'DMA': ['ドミニカこく', 'na'], 'ATG': ['アンティグア・バーブーダ', 'na'], 'KNA': ['セントクリストファー・ネービス', 'na'],
    'WSM': ['サモア', 'oc'], 'TON': ['トンガ', 'oc'], 'KIR': ['キリバス', 'oc'], 'FSM': ['ミクロネシア', 'oc'], 'MHL': ['マーシャルしょとう', 'oc'], 'PLW': ['パラオ', 'oc'], 'NRU': ['ナウル', 'oc'], 'TUV': ['ツバル', 'oc'],
}

def dp(pts, tol):
    """ダグラス・ポイカー（かず を へらす）"""
    if len(pts) < 4: return pts
    a, b = pts[0], pts[-1]; dmax, idx = 0, 0
    for i in range(1, len(pts) - 1):
        p = pts[i]; dx, dy = b[0] - a[0], b[1] - a[1]
        d = abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / (math.hypot(dx, dy) or 1)
        if d > dmax: dmax, idx = d, i
    if dmax <= tol: return [a, b]
    return dp(pts[:idx + 1], tol)[:-1] + dp(pts[idx:], tol)

def rings(geom, tol, minpts=3):
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    out = []
    for poly in polys:
        ring = poly[0]; h = len(ring) // 2   # とじた わ（はじめ＝おわり）は 2つ に わけて へらす
        r = (dp(ring[:h + 1], tol)[:-1] + dp(ring[h:], tol)) if tol and len(ring) > 8 else ring
        if len(r) >= minpts: out.append([round(v, 2) for p in r for v in p])
    return out

def main(f110, f50, outdir):
    a = {f['properties']['ADM0_A3']: f for f in json.load(open(f110))['features']}
    b = {f['properties']['ADM0_A3']: f for f in json.load(open(f50))['features']}
    out = []
    ata = a['ATA']
    out.append({'id': 'ATA', 'c': 'an', 'n': 'なんきょく たいりく', 'lab': [0, -80], 'rings': rings(ata['geometry'], 0.4)})
    for k, (n, c) in SMALL.items():
        f = b.get(k)
        if not f: print('no', k); continue
        p = f['properties']; r = rings(f['geometry'], 0)
        if not r: continue
        out.append({'id': k, 'c': c, 'n': n, 'lab': [round(p.get('LABEL_X') or r[0][0], 2), round(p.get('LABEL_Y') or r[0][1], 2)], 'rings': r})
    with open(f'{outdir}/map-extra.js', 'w') as fp:
        fp.write('/* 自動で つくった ファイル（chizu/tools/make-extra.py）。ちきゅうぎ だけ で つかう：なんきょく たいりく と ちいさな くに（けいど・いど）。もとの データ：Natural Earth（パブリックドメイン）*/\n')
        fp.write('const MAP_EXTRA = [\n')
        for o in out: fp.write(json.dumps(o, ensure_ascii=False, separators=(',', ':')) + ',\n')
        fp.write('];\n')
    print(len(out), 'shapes', sum(len(r) for o in out for r in o['rings']) // 2, 'points')

if __name__ == '__main__':
    main(*sys.argv[1:4])
