#!/usr/bin/env python3
"""Compila el juego.

  python3 build.py        -> dist/index.html (un solo archivo, sirve como artefacto)
                             y la web completa en la raíz de docs/ para GitHub Pages
                             (index.html, sw.js para jugar sin conexión, manifiesto, iconos y version.json)
"""
import os, re, json, hashlib, shutil, base64

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
ORDER = ['core/qr.js', 'core/util.js', 'core/net.js', 'core/fx.js', 'juego/mundo_v1.js', 'juego/mundo.js', 'juego/espana.js', 'juego/mapa.js', 'juego/reglas.js', 'juego/bots.js', 'juego/expansiones.js', 'juego/vista.js', 'juego/extras.js', 'juego/escena.js', 'juego/notas.js', 'juego/juego.js', 'core/mesa.js', 'core/core.js', 'core/web.js']

def main():
    js = '\n'.join(open(os.path.join(SRC, f), encoding='utf-8').read() for f in ORDER)
    game = open(os.path.join(SRC, 'juego/juego.js'), encoding='utf-8').read()
    title = re.search(r"title:'([^']+)'", game).group(1).title()
    gid = re.search(r"id:'([^']+)'", game).group(1)
    html = open(os.path.join(SRC, 'index.html'), encoding='utf-8').read()
    html = html.replace('__TITLE__', title).replace('__SCRIPTS__', js.replace('</script', '<\\/script'))
    # sonidos: dentro del archivo en dist/ y sueltos, con su huella en el nombre, en docs/a/
    rec, adir = os.path.join(ROOT, 'recursos'), os.path.join(ROOT, 'docs/a')
    shutil.rmtree(adir, ignore_errors=True); os.makedirs(adir)
    emb, url = {}, {}
    for f in sorted(os.listdir(rec)):
        b = open(os.path.join(rec, f), 'rb').read(); k = f[:-4]
        url[k] = 'a/%s.%s.mp3' % (k, hashlib.sha1(b).hexdigest()[:8]); open(os.path.join(ROOT, 'docs', url[k]), 'wb').write(b)
        emb[k] = 'data:audio/mpeg;base64,' + base64.b64encode(b).decode()
    snd = lambda d: '<script>window.__SND=%s</script>' % json.dumps(d)
    os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
    open(os.path.join(ROOT, 'dist/index.html'), 'w', encoding='utf-8').write(html.replace('<head>', '<head><script>window.__ART=1</script>' + snd(emb), 1))

    # ---- web ----
    V = hashlib.sha1((html + json.dumps(url)).encode()).hexdigest()[:8]
    out = os.path.join(ROOT, 'docs')
    os.makedirs(out, exist_ok=True)
    web = html.replace('<head>', '<head><script>window.__BUILD="%s"</script><link rel="manifest" href="manifest.webmanifest">'
                       '<meta name="theme-color" content="#0b1424"><link rel="apple-touch-icon" href="icon-192.png">' % V + snd(url), 1)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(web)
    for f in ['icon-192.png', 'icon-512.png', 'icon-mask.png']:
        shutil.copy(os.path.join(ROOT, 'iconos', f), os.path.join(out, f))
    man = {"name": title, "short_name": title[:12], "start_url": "./", "scope": "./", "display": "standalone",
           "background_color": "#0b1424", "theme_color": "#0b1424", "lang": "es",
           "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
                     {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
                     {"src": "icon-mask.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
    open(os.path.join(out, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps(man, ensure_ascii=False))
    files = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-mask.png']
    # si el juego tiene recursos (sonidos, texturas), ponlos en docs/a/ y se guardarán para jugar sin conexión
    adir = os.path.join(out, 'a')
    if os.path.isdir(adir):
        files += sorted('a/' + f for f in os.listdir(adir))
    sw = open(os.path.join(ROOT, 'sw_tpl.js'), encoding='utf-8').read().replace('__V__', V).replace('__ID__', gid).replace('__FILES__', json.dumps(files))
    open(os.path.join(out, 'sw.js'), 'w', encoding='utf-8').write(sw)
    open(os.path.join(out, 'version.json'), 'w').write(json.dumps({'v': V}))
    print('ok', title, 'versión', V, '·', len(html) // 1024, 'KB')

if __name__ == '__main__':
    main()
