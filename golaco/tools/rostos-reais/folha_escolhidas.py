# A FOLHA DAS ESCOLHIDAS (item 54): por candidata medida pelo avaliar_candidatas.py, a foto do TM | a candidata | o retângulo do
# rosto na textura, com a medida (SFace, lugar na galeria, manchas v2, nitidez, C20) — para OLHAR antes de aceitar: a pessoa
# certa, a expressão (o sorriso com os dentes passa no limite do sorriso e fica gravado na pele) e a textura (as órbitas pretas da
# foto escura, a sombra dura ao lado do nariz, o meio rosto desencontrado da foto pequena), que a régua não pega.
# Uso: python -I folha_escolhidas.py <pasta do avaliar_candidatas.py> <pasta das fotos do TM> <saida> [chave,chave,...]
import sys, os, json, glob
from PIL import Image, ImageDraw
aval, tm, saida = sys.argv[1:4]
so = sys.argv[4].split(',') if len(sys.argv) > 4 else None
T = 140
itens = []
for d in sorted(glob.glob(os.path.join(aval, '*__[0-9][0-9]'))):
    m = os.path.join(d, 'medida.json')
    if not os.path.exists(m): continue
    r = json.load(open(m)); nome = os.path.basename(d); chave = nome[:-4]
    if so and chave not in so: continue
    man = json.load(open(os.path.join(d, 'manifesto.json'))); e = next(iter(man.values()))['escolhida']
    itens.append((chave, nome[-2:], r, e['arquivo'], os.path.join(d, 'out', chave.split('-')[0], chave + '.rosto.webp')))
cols = 4; por = 36
os.makedirs(saida, exist_ok=True)
for i0 in range(0, len(itens), por):
    lote = itens[i0:i0 + por]; rows = (len(lote) + cols - 1) // cols
    fo = Image.new('RGB', (cols * 3 * T, rows * (T + 30)), (25, 25, 25)); d = ImageDraw.Draw(fo)
    for j, (chave, n, r, foto, ros) in enumerate(lote):
        x, y = (j % cols) * 3 * T, (j // cols) * (T + 30)
        for k, f in enumerate([os.path.join(tm, chave + '.jpg'), foto, ros]):
            if os.path.exists(f):
                im = Image.open(f).convert('RGB'); s = min(im.size); im = im.crop(((im.size[0] - s) // 2, 0, (im.size[0] - s) // 2 + s, s))
                fo.paste(im.resize((T, T)), (x + k * T, y))
        ok = 'erro' not in r
        txt = (f"{i0 + j} {chave.split('__')[1][:20]} {n}") 
        d.text((x + 2, y + T + 1), txt, fill=(255, 255, 255))
        d.text((x + 2, y + T + 15), (f"s {r['s']:.2f} r{r.get('rank')} m {100 * r['frac']:.1f}% n {r['qualidade']['nitidez']:.0f} c20 {r['c20']}" if ok else 'erro'), fill=(255, 220, 0))
    fo.save(os.path.join(saida, f'escolha-{i0 // por:02d}.jpg'), quality=88)
print(len(itens))
