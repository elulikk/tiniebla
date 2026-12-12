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

## Modo pro (intro + efectos al pasar el mouse)

`marca/tiniebla.js` decide si la compu es potente (mouse, pantalla de 1024 px o más, 8+ núcleos,
8 GB si el navegador lo informa, sin "reducir movimiento" ni ahorro de datos). Solo entonces carga
`marca/fx.js` + `marca/fx.css`: una intro tipo tubo CRT (una vez por sesión y por página, se saltea
con un clic o una tecla) e inclinación 3D con brillo en miniaturas, tarjetas y capturas. En celular,
tablet o compu floja no se descarga nada. La intro mide la fluidez: si no llega a ~45 fps se anota
"no" por 7 días.

Para probar: `?fx=on` fuerza el modo pro, `?fx=off` lo apaga, `?fx=auto` vuelve a detectar.
Una página con `<html data-sin-intro>` no muestra la intro (la usa MAGNETO).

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
