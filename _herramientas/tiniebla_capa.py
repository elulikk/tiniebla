"""Aplica la capa Tiniebla a todas las páginas del sitio (menos la portada, que la trae puesta).

Mete en el <head> las fuentes + marca/tiniebla.css + marca/tiniebla.js, y reemplaza la barra del pie
por la línea de terminal. Se puede correr las veces que haga falta: usa marcadores para no duplicar.

    python _herramientas/tiniebla_capa.py
"""
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FUENTES = ("https://fonts.googleapis.com/css2?family=Grenze+Gotisch:wght@600;700;800"
           "&family=JetBrains+Mono:wght@400;700&display=swap")


def capa(p):
    return (f'<!--tiniebla-capa--><link rel="stylesheet" href="{FUENTES}">'
            f'<link rel="stylesheet" href="{p}marca/tiniebla.css">'
            f'<script src="{p}marca/tiniebla.js" defer></script><!--/tiniebla-capa-->')


def barra(p, ruta):
    return ('<!--tiniebla-bar--><div class="tn-grano" aria-hidden="true"></div>'
            '<div class="tn-barra" role="contentinfo" aria-label="Tiniebla Studio">'
            f'<div class="tn-term"><span><span class="tn-user">tiniebla@studio</span>:<span class="tn-ruta">~/{ruta}</span>$</span>'
            f'<a href="{p}">cd ~ <span class="tn-com"># ver todos los productos</span></a><span class="tn-cursor" aria-hidden="true"></span></div>'
            f'<div class="tn-pie"><img src="{p}marca/favicon-48.png" alt="" width="22" height="22"><b>Tiniebla Studio</b>'
            '<i>//</i><span>San Martín de los Andes, Argentina</span><i>\\m/</i></div></div><!--/tiniebla-bar-->')


def aplicar(f):
    rel = f.parent.relative_to(RAIZ)
    p = "../" * len(rel.parts)
    ruta = rel.as_posix()
    s = f.read_text(encoding="utf-8")
    s = re.sub(r"<!--tiniebla-capa-->.*?<!--/tiniebla-capa-->", "", s, flags=re.S)
    # Algunas páginas (Fixi) omiten </head> y </body>, que en HTML son opcionales.
    if "</head>" in s:
        s = s.replace("</head>", capa(p) + "</head>", 1)
    else:
        s = s.replace("<head>", "<head>" + capa(p), 1)
    nueva = barra(p, ruta)
    if "<!--tiniebla-bar-->" in s:
        s = re.sub(r"<!--tiniebla-bar-->.*?<!--/tiniebla-bar-->", lambda m: nueva, s, flags=re.S)
    elif "</body>" in s:
        s = s.replace("</body>", nueva + "</body>", 1)
    else:
        s = s.rstrip() + "\n" + nueva + "\n"
    f.write_text(s, encoding="utf-8", newline="\n")
    return ruta


def main():
    for f in sorted(RAIZ.glob("*/**/index.html")):
        if f.parent.name.startswith(("_", ".")) or f.parent.name == "marca":
            continue
        print("ok", aplicar(f))


if __name__ == "__main__":
    main()
