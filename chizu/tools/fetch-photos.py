#!/usr/bin/env python3
"""ちずの へや「もっと しる」の しゃしん を Wikimedia Commons から とってくる（かいはつ よう。アプリは つかわない）。
- つかって よい ライセンス だけ（パブリックドメイン・CC0・CC BY・CC BY-SA。NC・ND・GFDL だけ は つかわない）
- よこ 640px の JPEG に して chizu/photos/ に おく。さくしゃ・ライセンス・もとの ページ を chizu/js/photos.js に かく
- えらんだ あと かならず め で たしかめる（しらない ひとの かおが おおきく うつって いる もの などは pick で かえる）
つかいかた：python3 fetch-photos.py            … QUERIES の ぜんぶ（すでに ある ものは とばす）
           python3 fetch-photos.py なまえ 2     … その なまえの こうほ 2ばんめ（0から）に かえる
"""
import json, os, re, sys, time, urllib.parse, urllib.request, io
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'photos'); JS = os.path.join(ROOT, 'js', 'photos.js')
UA = 'moko-house-dev/1.0 (children learning app; https://github.com/tyatan240/game)'
API = 'https://commons.wikimedia.org/w/api.php'
OK_LIC = re.compile(r'^(cc0|public domain|pd\b|pd-|cc by(-sa)? (1\.0|2\.0|2\.5|3\.0|4\.0))', re.I)

# え の なまえ（desc.js と おなじ） → Commons の けんさく ことば
QUERIES = {
    'いせえび': 'Panulirus japonicus', 'いせ じんぐう': 'Ise Jingu Ujibashi', 'しんじゅ': 'Akoya pearls', 'まつさか うし': 'Matsusaka beef',
    'しがらきやきの たぬき': 'Shigaraki tanuki', 'びわこ': 'Lake Biwa', 'ふなずし': 'Funazushi', 'やつはし': 'Yatsuhashi',
    'きんかくじ': 'Kinkaku-ji', 'ぎおん まつり': 'Gion Matsuri yamaboko', 'あまのはしだて': 'Amanohashidate', 'たこやき': 'Takoyaki',
    'おおさかじょう': 'Osaka Castle', 'だいせん こふん': 'Daisen Kofun', 'つうてんかく': 'Tsutenkaku', 'こうべ ぎゅう': 'Kobe beef',
    'ひめじじょう': 'Himeji Castle', 'こうべ いじんかん': 'Kitano Ijinkan Kobe', 'あかしの たこ': 'Akashi octopus', 'しか': 'Nara Park deer',
    'ならの だいぶつ': 'Todai-ji Daibutsu', 'かき（くだもの）': 'Diospyros kaki fruit', 'ほうりゅうじ': 'Horyu-ji pagoda', 'うめぼし': 'Umeboshi',
    'みかん': 'Citrus unshiu fruit', 'パンダが うまれた どうぶつえん': 'Adventure World Shirahama panda', 'くまの こどう': 'Kumano Kodo',
    'おすし': 'Nigirizushi', 'ふじさん': 'Mount Fuji', 'キムチ': 'Baechu-kimchi', 'パンダ': 'Giant panda bamboo', 'ばんりの ちょうじょう': 'Great Wall of China Mutianyu',
    'カレー': 'Indian curry', 'タージ・マハル': 'Taj Mahal', 'ぞう': 'Asian elephant Thailand', 'バナナ': 'Bananas bunch', 'らくだ': 'Dromedary camel',
    'マトリョーシカ': 'Matryoshka dolls', 'たまねぎ やねの きょうかい': "Saint Basil's Cathedral", 'こうちゃ': 'Cup of black tea',
    'ビッグ・ベン（とけいとう）': 'Elizabeth Tower Big Ben', 'エッフェルとう': 'Eiffel Tower', 'クロワッサン': 'Croissant', 'ソーセージ': 'Bratwurst',
    'ノイシュバンシュタインじょう': 'Neuschwanstein Castle', 'ピザ': 'Pizza Margherita', 'ピサの しゃとう': 'Leaning Tower of Pisa',
    'チューリップ': 'Tulip fields Netherlands', 'ふうしゃ': 'Kinderdijk windmills', 'サンタクロース': 'Santa Claus Village Rovaniemi',
    'オーロラ': 'Aurora borealis Finland', 'ピラミッド': 'Giza pyramids', 'キリン': 'Masai giraffe', 'ライオン': 'Lion Masai Mara',
    'ハンバーガー': 'Hamburger', 'じゆうの めがみ': 'Statue of Liberty', 'メープルシロップ': 'Maple syrup', 'サボテン': 'Cactus Mexico',
    'タコス': 'Tacos al pastor', 'サッカー': 'Maracana stadium', 'コーヒー': 'Coffee cherries', 'アルパカ': 'Alpaca Peru', 'マチュピチュ': 'Machu Picchu',
    'カンガルー': 'Red kangaroo', 'コアラ': 'Koala', 'オペラハウス': 'Sydney Opera House', 'キウイ（とり）': 'Apteryx kiwi bird', 'ひつじ': 'Sheep New Zealand',
}


def fetch_url(url, tries=6):   # 429（おおすぎ）・403（ネットの せってい まち）は まって やりなおす
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
                return r.read()
        except Exception as e:
            if k == tries - 1: raise
            time.sleep(5 * (k + 1))


def get(params):
    q = urllib.parse.urlencode({**params, 'format': 'json'})
    return json.loads(fetch_url(API + '?' + q))


def strip(h):
    t = re.sub(r'<[^>]+>', '', h or '').strip()
    return re.sub(r'\s+', ' ', t)[:60]


def candidates(query):
    d = get({'action': 'query', 'generator': 'search', 'gsrsearch': query + ' filetype:bitmap', 'gsrnamespace': 6, 'gsrlimit': 15,
             'prop': 'imageinfo', 'iiprop': 'url|size|mime|extmetadata', 'iiurlwidth': 960})   # Wikimedia の ひょうじゅんの おおきさ（ほかの おおきさは せいげん される）
    pages = sorted((d.get('query') or {}).get('pages', {}).values(), key=lambda p: p.get('index', 99))
    out = []
    for p in pages:
        ii = (p.get('imageinfo') or [{}])[0]; m = ii.get('extmetadata') or {}
        lic = (m.get('LicenseShortName') or {}).get('value', '')
        if not OK_LIC.match(lic) or re.search(r'\b(nc|nd)\b', lic, re.I): continue
        if ii.get('mime') not in ('image/jpeg', 'image/png') or ii.get('width', 0) < 800: continue
        ratio = ii['width'] / max(1, ii['height'])
        if not .9 <= ratio <= 2.0: continue
        out.append({'title': p['title'], 'thumb': ii.get('thumburl'), 'page': ii.get('descriptionurl'), 'lic': lic,
                    'artist': strip((m.get('Artist') or {}).get('value')) or '不明'})
    return out


def load_js():
    if not os.path.exists(JS): return {}
    t = open(JS, encoding='utf-8').read()
    return json.loads(t[t.index('{'):t.rindex('}') + 1])


def save_js(data):
    with open(JS, 'w', encoding='utf-8') as f:
        f.write('/* 「もっと しる」の しゃしん（Wikimedia Commons。chizu/tools/fetch-photos.py で とってきた）。\n')
        f.write('   f：ファイル（chizu/photos/）、a：さくしゃ、l：ライセンス、u：もとの ページ（クレジットに だす）*/\n')
        f.write('const PHOTO = ' + json.dumps(data, ensure_ascii=False, indent=1) + ';\n')


def fetch(name, idx=0):
    c = candidates(QUERIES[name])
    if len(c) <= idx: print('NONE', name); return None
    x = c[idx]
    im = Image.open(io.BytesIO(fetch_url(x['thumb']))).convert('RGB')
    if im.width > 640: im = im.resize((640, round(im.height * 640 / im.width)), Image.LANCZOS)
    fn = 'p%03d.jpg' % (list(QUERIES).index(name) + 1)
    im.save(os.path.join(OUT, fn), 'JPEG', quality=72, optimize=True, progressive=True)
    print('OK', name, x['title'], x['lic'], x['artist'])
    return {'f': fn, 'a': x['artist'], 'l': x['lic'], 'u': x['page'], 't': x['title']}


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); data = load_js()
    if len(sys.argv) >= 3:
        r = fetch(sys.argv[1], int(sys.argv[2]))
        if r: data[sys.argv[1]] = r
    else:
        for name in QUERIES:
            if name in data: continue
            try:
                r = fetch(name)
                if r: data[name] = r
            except Exception as e: print('ERR', name, e)
            time.sleep(2.5)
    save_js(data)
