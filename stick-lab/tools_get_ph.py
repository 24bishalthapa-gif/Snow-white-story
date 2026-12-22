# Downloads Poly Haven (CC0) assets into public/ph/<id>/: models as glTF at a given resolution, HDRIs as .hdr.
#   python3 tools_get_ph.py <res, e.g. 1k> model:<id> ... hdri:<id> ... tex:<id> ...
import json, os, sys, urllib.request
UA = {'User-Agent': 'asset-fetch/1.0'}
open_ = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA))
res = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'video/public/ph')
def get(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not os.path.exists(path): open(path, 'wb').write(open_(url).read())
for a in sys.argv[2:]:
    kind, i = a.split(':')
    files = json.load(open_(f'https://api.polyhaven.com/files/{i}'))
    if kind == 'model':
        g = files['gltf'][res]['gltf']
        get(g['url'], f'{OUT}/{i}/{i}.gltf')
        for rel, inc in g.get('include', {}).items(): get(inc['url'], f'{OUT}/{i}/{rel}')
    elif kind == 'hdri':
        get(files['hdri'][res]['hdr']['url'], f'{OUT}/{i}.hdr')
    elif kind == 'tex':
        for m in ('Diffuse', 'nor_gl', 'Rough'):
            if m in files: get(files[m][res]['jpg']['url'], f'{OUT}/{i}/{m}.jpg')
    print('ok', a)
