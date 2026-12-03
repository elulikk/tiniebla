"""Genera caja-de-scripts/index.html a partir del repo elulikk/caja-de-scripts.

El código de cada script se lee del clon local (por defecto ../caja-de-scripts, al lado de este repo)
y se muestra tal cual en la página. Para sumar un script: agregarlo al repo y a SCRIPTS, y correr

    python _herramientas/caja_de_scripts.py [ruta-al-clon]
"""
import html
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CLON = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ.parent / "caja-de-scripts"
REPO = "https://github.com/elulikk/caja-de-scripts"

SCRIPTS = [
    {
        "id": "aplanar",
        "nombre": "AplanarCarpetas",
        "chips": [".bat", "Windows", "sin instalar"],
        "resumen": "Trae a una sola carpeta todos los archivos que están desparramados en sus subcarpetas, y después borra las subcarpetas que quedaron vacías.",
        "pasos": [
            "Copiá <code>AplanarCarpetas.bat</code> adentro de la carpeta que querés aplanar.",
            "Doble clic. Va mostrando cada archivo que mueve y cada carpeta vacía que borra.",
            "Al final queda todo junto en esa carpeta, sin subcarpetas.",
        ],
        "ojo": "Mueve archivos de verdad. Usalo solo en la carpeta que querés aplanar: nunca en el escritorio, en Documentos entero ni en una carpeta del sistema. Si dos archivos se llaman igual, deja el primero y avisa del segundo, sin pisar nada. Los nombres con <code>!</code> no se mueven.",
        "archivos": ["windows/AplanarCarpetas.bat"],
    },
    {
        "id": "firewall",
        "nombre": "Firewall en el clic derecho",
        "chips": [".reg", "Windows", "pide admin"],
        "resumen": "Suma al clic derecho de cualquier .exe un menú «Windows Defender Firewall» para bloquearle la entrada, la salida o las dos, y para sacar esas reglas. Sirve para que un programa o un juego no salga a internet sin abrir la consola del Firewall.",
        "pasos": [
            "Doble clic en <code>Firewall-Block-via-Context-Menu.reg</code> y aceptá el aviso de Windows.",
            "Clic derecho en un <code>.exe</code> → <b>Windows Defender Firewall</b> → <b>Block Inbound</b>, <b>Block Outbound</b> o <b>Block In-Out</b>.",
            "Para deshacerlo: mismo menú → <b>Remove Rules</b>.",
            "Para sacar el menú del clic derecho: doble clic en <code>Firewall-Quitar-Menu.reg</code>.",
        ],
        "ojo": "Modifica el registro de Windows y cada opción pide permisos de administrador. En Windows 11 el menú aparece en «Mostrar más opciones». Las reglas se llaman como el .exe, con IN para entrada y OUT para salida.",
        "archivos": ["windows/Firewall-Block-via-Context-Menu.reg", "windows/Firewall-Quitar-Menu.reg"],
    },
    {
        "id": "matrix",
        "nombre": "matrixstyle",
        "chips": [".py", "Python 3", "consola"],
        "resumen": "La lluvia de caracteres verdes de Matrix, en la consola. Cada columna cae a su ritmo, con estelas de largo distinto y un degradé de diez verdes.",
        "pasos": [
            "Abrí una consola con colores (Windows Terminal, o la de Windows 10/11).",
            "Corré <code>python matrixstyle.py</code>. Se adapta al tamaño de la ventana.",
            "Ctrl+C para cortarlo: limpia la pantalla y vuelve el cursor.",
        ],
        "ojo": "Las letras que caen salen de <code>MATRIX_CHARS</code>, al principio del archivo: cambialas por las que quieras.",
        "archivos": ["python/matrixstyle.py"],
    },
]

COMENTARIO = {".bat": ("::", "rem ", "REM "), ".reg": (";",), ".py": ("#",)}


def codigo(ruta):
    """Lee el archivo y lo devuelve escapado, con los comentarios atenuados."""
    texto = (CLON / ruta).read_bytes().decode("utf-8-sig").replace("\r\n", "\n").rstrip("\n")
    pref = COMENTARIO.get(Path(ruta).suffix.lower(), ())
    lineas = []
    for ln in texto.split("\n"):
        e = html.escape(ln)
        lineas.append(f'<span class="com">{e}</span>' if pref and ln.lstrip().startswith(pref) else e)
    return "\n".join(lineas), texto.count("\n") + 1


def ventana(ruta):
    cuerpo, n = codigo(ruta)
    nombre = Path(ruta).name
    return (f'<figure class="term"><figcaption><span class="pts" aria-hidden="true"><i></i><i></i><i></i></span>'
            f'<b>{html.escape(nombre)}</b><small>{n} líneas</small>'
            f'<button type="button" class="copiar" data-copiar>Copiar</button>'
            f'<a href="{REPO}/blob/main/{ruta}">GitHub ↗</a></figcaption>'
            f'<pre tabindex="0"><code>{cuerpo}</code></pre></figure>')


def bloque(i, s):
    chips = "".join(f"<span>{html.escape(c)}</span>" for c in s["chips"])
    pasos = "".join(f"<li>{p}</li>" for p in s["pasos"])
    ventanas = "".join(ventana(a) for a in s["archivos"])
    return (f'<section class="script" id="{s["id"]}"><div class="info">'
            f'<p class="num">// {i:02d}</p><h2>{html.escape(s["nombre"])}</h2><div class="chips">{chips}</div>'
            f'<p class="resumen">{html.escape(s["resumen"])}</p>'
            f'<h3>Cómo se usa</h3><ol>{pasos}</ol>'
            f'<p class="ojo"><b>Ojo:</b> {s["ojo"]}</p></div>'
            f'<div class="codigo">{ventanas}</div></section>')


def pagina():
    nav = "".join(f'<a href="#{s["id"]}">{html.escape(s["nombre"])}</a>' for s in SCRIPTS)
    bloques = "".join(bloque(i + 1, s) for i, s in enumerate(SCRIPTS))
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Caja de scripts · Tiniebla Studio</title>
<meta name="description" content="Scripts sueltos de Windows y Python: aplanar carpetas, bloquear programas en el Firewall desde el clic derecho y la lluvia de Matrix en la consola. Con el código a la vista.">
<meta name="theme-color" content="#0B0A0D">
<link rel="icon" type="image/png" href="../marca/favicon-32.png">
<style>
:root{{--bg:#0B0A0D;--bg2:#121016;--card:#16141A;--line:#2A2630;--ink:#F2EDE4;--mut:#A59DAA;--dim:#6E6675;--red:#C61F2B;--red2:#E0343F;--verde:#7CFF6B;
  --mono:'JetBrains Mono',ui-monospace,Consolas,monospace;--body:system-ui,-apple-system,'Segoe UI',sans-serif}}
*{{box-sizing:border-box}}
html{{scroll-behavior:smooth}}
body{{margin:0;color:var(--ink);font:16px/1.6 var(--body);background:radial-gradient(900px 480px at 90% -8%,rgba(124,255,107,.07),transparent 60%),var(--bg)}}
a{{color:inherit}}
:focus-visible{{outline:2px solid var(--verde);outline-offset:3px}}
.wrap{{max-width:1120px;margin:0 auto;padding:0 20px}}
nav{{position:sticky;top:0;z-index:5;background:rgba(11,10,13,.9);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}}
nav .wrap{{display:flex;gap:18px;align-items:center;height:52px;overflow-x:auto;white-space:nowrap;scrollbar-width:none}}
nav b{{margin-right:auto;font-family:var(--mono);color:var(--verde)}}
nav a{{color:var(--mut);text-decoration:none;font-size:.86rem}}
nav a:hover{{color:var(--ink)}}
header{{padding:64px 0 34px}}
.prompt{{font:400 .86rem var(--mono);color:var(--mut);margin:0 0 14px}}
.prompt b{{color:var(--verde);font-weight:400}}.prompt i{{font-style:normal;color:#6CB6FF}}
h1{{margin:0 0 14px;font-size:clamp(2.6rem,7vw,4.4rem);line-height:1}}
.lead{{margin:0;max-width:62ch;color:var(--mut);font-size:1.12rem}}
.cta{{display:flex;flex-wrap:wrap;gap:12px;margin:26px 0 0}}
.btn{{display:inline-block;padding:12px 20px;border:2px solid var(--verde);color:var(--verde);font:700 .84rem var(--mono);letter-spacing:.06em;text-transform:uppercase;text-decoration:none}}
.btn:hover{{background:var(--verde);color:#08140a}}
.indice{{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:34px 0 0}}
.indice a{{display:block;padding:14px 16px;background:var(--card);border:1px solid var(--line);border-left:3px solid var(--verde);text-decoration:none}}
.indice a:hover{{background:#1c1920}}
.indice b{{display:block;font-family:var(--mono);font-size:.92rem}}
.indice span{{color:var(--dim);font:400 .76rem var(--mono)}}
.script{{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:36px;align-items:start;padding:64px 0;border-top:1px solid var(--line)}}
.info{{position:sticky;top:76px}}
.num{{margin:0 0 4px;font:400 .82rem var(--mono);color:var(--verde)}}
h2{{margin:0 0 12px;font-size:clamp(1.9rem,3.6vw,2.5rem);line-height:1.05}}
.chips{{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 16px}}
.chips span{{font:400 .74rem var(--mono);color:var(--mut);border:1px solid var(--line);padding:2px 10px}}
.resumen{{margin:0 0 20px;color:var(--ink);font-size:1.05rem}}
h3{{margin:0 0 8px;font:700 .8rem var(--mono);text-transform:uppercase;letter-spacing:.1em;color:var(--mut)}}
ol{{margin:0 0 20px;padding-left:22px;color:var(--mut)}}
ol li{{margin:5px 0}}
ol b{{color:var(--ink)}}
code{{font-family:var(--mono);font-size:.88em;color:var(--ink)}}
.ojo{{margin:0;padding:12px 14px;background:rgba(198,31,43,.08);border-left:3px solid var(--red);color:var(--mut);font-size:.94rem}}
.ojo b{{color:var(--red2)}}
.codigo{{display:grid;gap:18px;min-width:0}}
.term{{margin:0;background:#07090a;border:1px solid #1f2a22;box-shadow:0 18px 50px rgba(0,0,0,.45);min-width:0}}
.term figcaption{{display:flex;align-items:center;gap:10px;padding:8px 10px 8px 12px;background:#0f1411;border-bottom:1px solid #1f2a22;font:400 .78rem var(--mono);color:var(--mut)}}
.pts{{display:flex;gap:5px}}.pts i{{width:9px;height:9px;border-radius:50%;background:#2a332c}}.pts i:first-child{{background:var(--red)}}
.term figcaption b{{color:var(--verde);font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}
.term figcaption small{{color:var(--dim);margin-right:auto;white-space:nowrap}}
.term figcaption a,.copiar{{font:inherit;color:var(--mut);background:transparent;border:1px solid #2a332c;padding:3px 9px;text-decoration:none;cursor:pointer;white-space:nowrap}}
.term figcaption a:hover,.copiar:hover{{color:var(--verde);border-color:var(--verde)}}
.copiar.ok{{color:var(--verde);border-color:var(--verde)}}
pre{{margin:0;padding:16px 18px;max-height:520px;overflow:auto;font:400 .8rem/1.55 var(--mono);color:#cfe9d2;tab-size:4}}
pre .com{{color:#5e7a63;font-style:italic}}
@media(max-width:900px){{
  .script{{grid-template-columns:1fr;gap:22px;padding:48px 0}}
  .info{{position:static}}
  header{{padding:40px 0 24px}}
  .term figcaption small{{display:none}}
  .term figcaption b{{margin-right:auto}}
}}
</style>
</head>
<body>
<nav><div class="wrap"><b>caja-de-scripts</b>{nav}<a href="{REPO}">GitHub ↗</a></div></nav>
<header><div class="wrap">
  <p class="prompt"><b>tiniebla@studio</b>:<i>~/caja-de-scripts</i>$ ls</p>
  <h1>Caja de scripts</h1>
  <p class="lead">Scripts sueltos que fui armando para el día a día de la compu y el taller. Cada uno se explica solo, no hace falta instalar nada y el código está a la vista: leelo antes de correrlo.</p>
  <div class="cta"><a class="btn" href="{REPO}">&lt;/&gt; Repo en GitHub</a></div>
  <div class="indice">{"".join(f'<a href="#{s["id"]}"><b>{html.escape(s["nombre"])}</b><span>{html.escape(" · ".join(s["chips"]))}</span></a>' for s in SCRIPTS)}</div>
</div></header>
<main class="wrap">
{bloques}
</main>
<script>
document.querySelectorAll('[data-copiar]').forEach(function(b){{
  b.addEventListener('click',function(){{
    var t=b.closest('figure').querySelector('pre').innerText;
    var listo=function(){{b.textContent='Copiado';b.classList.add('ok');setTimeout(function(){{b.textContent='Copiar';b.classList.remove('ok')}},1600)}};
    if(navigator.clipboard)navigator.clipboard.writeText(t).then(listo,function(){{}});
  }});
}});
</script>
</body>
</html>
"""


def main():
    d = RAIZ / "caja-de-scripts"
    d.mkdir(exist_ok=True)
    (d / "index.html").write_text(pagina(), encoding="utf-8", newline="\n")
    sys.path.insert(0, str(Path(__file__).parent))
    import tiniebla_capa
    tiniebla_capa.aplicar(d / "index.html")
    print("ok", d / "index.html")


if __name__ == "__main__":
    main()
