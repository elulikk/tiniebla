# Tiniebla Studio

Sitio único con todos los productos de Tiniebla Studio. Se publica con GitHub Pages en
https://elulikk.github.io/tiniebla/

- `index.html`: portada con todos los productos, agrupados por rubro.
- `<producto>/`: la landing de cada producto (antes vivían en repos sueltos).
- `marca/`: logo, perra y favicons del kit de marca.

Cada landing lleva al pie la franja "Tiniebla Studio · ver todos los productos".
Para agregar un producto: crear su carpeta con `index.html`, sumar la tarjeta en la portada
y volver a poner la franja al pie.

San Martín de los Andes, Argentina

## MAGNETO: subpáginas de funciones

`magneto/` tiene cinco subpáginas (mostrador, tiendas-online, proveedores, taller-y-equipo, seguridad)
con primeros planos de las capturas. Se generan con:

    python _herramientas/magneto_recortes.py     # recortes en magneto/img/cerca/
    python _herramientas/magneto_subpaginas.py   # páginas + tarjetas de la portada

El texto de cada función está en `AREAS` dentro de `magneto_subpaginas.py`. El estilo compartido está en `magneto/estilo.css`.
