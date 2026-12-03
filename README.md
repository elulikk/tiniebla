# Tiniebla Studio

Sitio único con todos los productos de Tiniebla Studio. Se publica con GitHub Pages en
https://elulikk.github.io/tiniebla/

- `index.html`: sitio de una sola página con menú lateral (rubros y productos como subsecciones). Los productos y textos están en los arreglos `RUBROS`, `PRODUCTOS` y `PRINCIPIOS` al final del archivo.
- `<producto>/`: la landing de cada producto (antes vivían en repos sueltos).
- `marca/`: logo, perra y favicons del kit de marca, más la capa de estilo común.

## Estilo Tiniebla (heavy metal / programador / gamer)

`marca/tiniebla.css` y `marca/tiniebla.js` son la capa común de todo el sitio: títulos en gótica
(Grenze Gotisch), navegación y rótulos en JetBrains Mono, botones con esquinas cortadas, grano +
scanlines CRT, la barra de terminal del pie y el modo dios (↑↑↓↓←→←→ B A). Cada producto conserva
su color; Fixi conserva las tipografías de sus skins.

Para agregar un producto: crear su carpeta con `index.html`, sumar el producto al arreglo `PRODUCTOS`
de `index.html` y correr

    python _herramientas/tiniebla_capa.py   # mete la capa en el <head> y la barra al pie (no duplica)

San Martín de los Andes, Argentina

## MAGNETO: subpáginas de funciones

`magneto/` tiene cinco subpáginas (mostrador, tiendas-online, proveedores, taller-y-equipo, seguridad)
con primeros planos de las capturas. Se generan con:

    python _herramientas/magneto_recortes.py     # recortes en magneto/img/cerca/
    python _herramientas/magneto_subpaginas.py   # páginas + tarjetas de la portada

El texto de cada función está en `AREAS` dentro de `magneto_subpaginas.py`. El estilo compartido está en `magneto/estilo.css`.

## Caja de scripts

`caja-de-scripts/` muestra el código de los scripts del repo elulikk/caja-de-scripts. Se regenera con el clon al lado de este repo:

    python _herramientas/caja_de_scripts.py   # lee ../caja-de-scripts y aplica la capa Tiniebla

Para sumar un script: agregarlo al repo y a `SCRIPTS` en el generador.
