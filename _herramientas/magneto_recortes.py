"""Genera los primeros planos de MAGNETO (magneto/img/cerca/*.webp) y recortes.json.

Uso: python _herramientas/magneto_recortes.py   (desde la raíz del repo)
Cada recorte: (origen, x0, y0, x1, y1) en píxeles de la captura original.
"""
import json
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent / "magneto" / "img"
RECORTES = {
    # Mostrador
    "nodos-tarjetas": ("medios-nodos", 625, 175, 1040, 470),
    "buscador-ctrl-k": ("vincular-drag", 805, 3, 1140, 33),
    "ribbon-areas": ("ribbon", 0, 0, 1000, 115),
    "barra-estado": ("backups", 0, 862, 830, 893),
    # Tiendas online
    "tn-kpis": ("tiendanube-dashboard", 20, 155, 1232, 335),
    "tn-autosync": ("tiendanube-dashboard", 590, 430, 1210, 648),
    "tn-tarjetas": ("tiendanube-grilla", 235, 108, 825, 410),
    "tn-categorias": ("tiendanube-grilla", 8, 80, 222, 335),
    "tn-filtros": ("tiendanube-grilla", 480, 36, 1275, 66),
    "ml-estados": ("meli-listado", 10, 220, 775, 500),
    "ml-precio": ("meli-listado", 805, 560, 1245, 1000),
    "reglas-tabla": ("reglas", 10, 65, 740, 360),
    # Proveedores y stock
    "prov-tarjetas": ("proveedores", 22, 250, 960, 440),
    "drag-linea": ("vincular-drag", 300, 395, 905, 650),
    "vinc-criterios": ("vinculacion-inteligente", 12, 105, 1252, 318),
    "vinc-reglas": ("vinculacion-inteligente", 12, 765, 1252, 830),
    "pedidos-estados": ("pedidos", 0, 140, 610, 420),
    "pedidos-total": ("pedidos", 625, 40, 960, 92),
    # Taller y equipo
    "rma-equipo": ("rma", 10, 205, 1265, 345),
    "rma-repuestos": ("rma", 10, 465, 1265, 850),
    "eisen-cuadrante": ("eisenhower", 10, 115, 640, 365),
    "eisen-barra": ("eisenhower", 10, 40, 1270, 108),
    "pub-pieza": ("publicitus", 665, 85, 1068, 795),
    "pub-herramientas": ("publicitus", 10, 262, 460, 320),
    "redes-ribbon": ("ribbon", 0, 40, 470, 115),
    # Seguridad y conexiones
    "back-kpis": ("backups", 440, 48, 1255, 128),
    "back-componentes": ("backups", 30, 330, 730, 612),
    "back-crear": ("backups", 778, 690, 1246, 792),
    "back-presets": ("backups", 30, 232, 740, 322),
    "integ-lista": ("db-integridad", 10, 130, 650, 420),
    "integ-botones": ("db-integridad", 675, 788, 1250, 840),
}


def main():
    sal = RAIZ / "cerca"
    sal.mkdir(exist_ok=True)
    meta = {}
    for nombre, (orig, x0, y0, x1, y1) in RECORTES.items():
        im = Image.open(RAIZ / f"{orig}.webp").convert("RGB")
        W, H = im.size
        r = im.crop((x0, y0, x1, y1))
        w, h = r.size
        k = min(3.0, max(1.0, 1100 / w))
        if k > 1:
            r = r.resize((round(w * k), round(h * k)), Image.LANCZOS)
        r.save(sal / f"{nombre}.webp", quality=88, method=6)
        meta[nombre] = {"origen": orig, "w": r.size[0], "h": r.size[1],
                        "x": round(x0 / W * 100, 2), "y": round(y0 / H * 100, 2),
                        "ancho": round((x1 - x0) / W * 100, 2), "alto": round((y1 - y0) / H * 100, 2)}
    (sal / "recortes.json").write_text(json.dumps(meta, indent=1), encoding="utf-8")
    print(len(meta), "recortes")


if __name__ == "__main__":
    main()
