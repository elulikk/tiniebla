"""Genera las subpáginas de funciones de MAGNETO: magneto/<area>/index.html.

Uso (desde la raíz del repo):
    python _herramientas/magneto_recortes.py     # primeros planos (si cambian las capturas)
    python _herramientas/magneto_subpaginas.py

El contenido sale de docs/changelog.md y docs/features.md del repo de MAGNETO.
Para agregar una función: sumar un bloque (con o sin "recorte") o un "extra" en AREAS.
"""
import json
from html import escape as E
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent / "magneto"
META = json.loads((RAIZ / "img" / "cerca" / "recortes.json").read_text(encoding="utf-8"))

NOMBRE_PANTALLA = {
    "medios-nodos": "Medios de pago", "vincular-drag": "Vincular drag & drop", "ribbon": "Ribbon de Publicidad",
    "backups": "Centro de backups", "tiendanube-dashboard": "Dashboard TiendaNube", "tiendanube-grilla": "Listado TiendaNube",
    "meli-listado": "Listado Mercado Libre", "reglas": "Reglas de categorización", "proveedores": "Artículos de proveedores",
    "vinculacion-inteligente": "Vinculación inteligente", "pedidos": "Pedidos por ingresar", "rma": "Editar orden de servicio",
    "eisenhower": "Tareas pendientes", "publicitus": "Publicitus", "db-integridad": "Asistente de integridad",
}

AREAS = [
  {
    "slug": "mostrador", "c": "#2ecc71", "corto": "Mostrador y caja",
    "titulo": "Mostrador, caja y <span>facturación</span>",
    "rotulo": "Funciones · Mostrador",
    "intro": "Todo lo que pasa del otro lado del mostrador: vender rápido, cobrar con cualquier medio, facturar con ARCA y cerrar la caja sabiendo de dónde salió cada peso.",
    "portada": "medios-nodos", "recorte_portada": "ribbon-areas",
    "resumen": "Venta sin perder artículos, medios de pago en árbol, facturación ARCA real, caja y cuentas corrientes.",
    "bloques": [
      {"t": "Los medios de pago, dibujados como un árbol", "r": "nodos-tarjetas",
       "p": "Tarjetas → Visa → 3 cuotas. Cada nodo hereda el recargo o descuento de su padre y lo ajusta, así un cambio en «Tarjetas» llega solo a todas las cuotas. Si hace falta editar rápido, el mismo árbol se ve como tabla.",
       "i": ["<b>Varios medios</b> en una misma venta", "<b>Pago descuadrado</b>: si el cliente paga de más o de menos, la diferencia va sola a su cuenta corriente", "<b>Arqueo</b> discriminado por medio de pago"],
       "cap": "Rama de tarjetas con recargos por cuota"},
      {"t": "Facturación electrónica con ARCA, de verdad", "r": None,
       "p": "Se configura desde la app: Monotributo o Exento (Factura C), Responsable Inscripto (A y B) o sin factura electrónica. Tiene modo prueba para practicar sin validez fiscal, un paso a paso para pedir el certificado y un botón para probar la conexión.",
       "i": ["<b>Letra controlada</b> según el cliente y su documento", "<b>Si ARCA no responde</b>, la factura queda pendiente y se reintenta sin duplicar el número, aunque se corte internet a mitad del pedido", "<b>Factura impresa</b> con el QR obligatorio, CAE, vencimiento e IVA contenido (Ley 27.743)", "<b>Presupuestos en PDF</b> idénticos al impreso"]},
      {"t": "Todo el sistema a un Ctrl+K", "r": "buscador-ctrl-k",
       "p": "La caja de búsqueda de la ribbon encuentra botones, opciones de menú y pestañas mientras escribís, sin importar tildes ni mayúsculas. Enter cambia a esa pestaña y ejecuta el botón.",
       "i": ["<b>Varias palabras</b> a la vez, en cualquier orden", "<b>Solo muestra</b> lo que tu usuario tiene permitido"],
       "cap": "Buscador global en la ribbon", "tira": True},
      {"t": "Cada área con su pestaña y su color", "r": "ribbon-areas",
       "p": "Clientes, Ventas, TiendaNube, Proveedores, RMA, Procedimientos, Administración, Tareas, Publicidad y Mercado Libre. Cada usuario ordena las pestañas a su gusto y ve solo los botones que su rol le permite.",
       "i": ["<b>Roles y permisos</b> que ocultan o bloquean funciones", "<b>Temas</b> por usuario: oscuro, claro, neón, material", "<b>Pestañas</b> que cargan recién cuando las abrís"],
       "cap": "Ribbon con una pestaña por área"},
      {"t": "Hasta la barra de abajo trabaja", "r": "barra-estado",
       "p": "Siempre a la vista: la cotización del dólar (Blue por fórmula, por ejemplo «Dólar Blue + 2 %»), la fecha y hora, y una calculadora escondida que se abre con doble clic.",
       "i": ["<b>Dólar por fórmula</b> que reajusta precios solo", "<b>Calculadora</b> con paréntesis, potencias y porcentaje"],
       "cap": "Barra de estado: dólar, hora y calculadora", "tira": True},
    ],
    "extras": [
      ("Venta que no se pierde", "Cambiás el cliente, el vendedor o el tipo de comprobante en plena venta sin perder un solo artículo cargado."),
      ("Buscador que adivina", "Detecta solo si ingresaste un código de barras, un CUIT, un cliente, un apodo o una descripción, y encuentra «Cable HDMI 2mts» aunque cambies el orden."),
      ("Duplicar comprobante", "Una venta nueva a partir de una anterior, con un clic, para clientes que compran siempre lo mismo."),
      ("Cuentas corrientes", "Saldo en tiempo real con colores, historial de ventas y pagos, y movimientos manuales que impactan en la caja."),
      ("Caja y arqueo", "Una sola tabla para ingresos y egresos, ventas registradas por medio de pago y sesiones de caja por terminal."),
      ("Puestos", "Otras PCs del local venden con la app MAGNETO PUESTO: buscan artículos, cobran, emiten ticket, remito o factura y abren su propia caja."),
      ("Historial de precios", "Cada cambio de precio queda registrado solo, con un gráfico y la variación."),
      ("Doble clic para editar", "En clientes, artículos, medios de pago y comprobantes, el doble clic abre la ficha."),
    ],
  },
  {
    "slug": "tiendas-online", "c": "#1fb6d6", "corto": "Tiendas online",
    "titulo": "TiendaNube y <span>Mercado Libre</span>, en piloto automático",
    "rotulo": "Funciones · Tiendas online",
    "intro": "MAGNETO decide qué se publica, a qué precio y en qué categoría. Las tiendas reciben el resultado y vos ves, antes de que pase, cuánto va a cambiar cada precio.",
    "portada": "tiendanube-grilla", "recorte_portada": "tn-tarjetas",
    "resumen": "Auto-sync con horarios, catálogo en grilla, cada costo de Mercado Libre a la vista y campañas que se borran solas.",
    "bloques": [
      {"t": "El canal online en cinco números", "r": "tn-kpis",
       "p": "Al abrir el tablero de TiendaNube ves cuántas publicaciones hay, cuántas tienen stock, cuántas tienen precio fijo a mano, cuántas tienen envío gratis y las ventas de los últimos 30 días.",
       "i": ["<b>Probar conexión</b> con la API en un clic", "<b>Refrescar métricas</b> sin salir de la pantalla"],
       "cap": "Métricas del tablero de TiendaNube", "tira": True},
      {"t": "Sincroniza solo, a la hora que digas", "r": "tn-autosync",
       "p": "El Auto-Sync corre en los horarios que elijas. Cada pasada usa el pipeline maestro: limpia, categoriza, calcula precios y sube solo lo que cambió. Todo queda en un registro de eventos en tiempo real.",
       "i": ["<b>Subir cambios</b> o <b>descargar todo</b> de la tienda a mano cuando quieras", "<b>Horarios e intervalos</b> configurables"],
       "cap": "Sincronización y pipelines"},
      {"t": "La tienda, vista como la ve el cliente", "r": "tn-tarjetas",
       "p": "La vista grilla muestra cada producto como en la web: foto, nombre, precio, 6 cuotas, categoría y etiquetas de Sin stock, Oculto, Envío gratis o Precio fijo. Las fotos bajan en miniatura recién cuando aparecen en pantalla.",
       "i": ["<b>Orden</b> por nombre, más nuevos, actualizados, precio o stock", "<b>Clic en un producto</b> y al costado ves su precio, envío y stock"],
       "cap": "Catálogo en grilla con etiquetas"},
      {"t": "Lo que falta salta a la vista", "r": "tn-categorias",
       "p": "La barra de categorías cuenta los productos de cada una y separa arriba, en color, los que no tienen foto o no tienen categoría. Un clic y quedan filtrados.",
       "i": ["<b>Filtros</b>: sin fotos, con una sola foto, no publicados, subidos en los últimos 30 días, sin actualizar hace más de 90", "<b>Exportar a Excel</b> el listado"],
       "cap": "Categorías con contadores y alertas"},
      {"t": "Mercado Libre: el estado de cada publicación", "r": "ml-estados",
       "p": "Al día, pausado o sin SKU, con color. Para cada una se ve el precio de MAGNETO, el precio de hoy en Mercado Libre y el que va a quedar en la próxima sincronización, con la flecha y el porcentaje si cambia.",
       "i": ["<b>Stock MAG → ML</b> lado a lado", "<b>Sync automática</b> en segundo plano: compara y manda solo precio y stock que difieren"],
       "cap": "Listado de Mercado Libre"},
      {"t": "Cada peso explicado antes de publicarlo", "r": "ml-precio",
       "p": "El inspector arma el precio paso a paso: base de MAGNETO, regla aplicada, costos de Mercado Libre, precio de hoy y de la próxima sync. Abajo, el desglose de comisión y del envío a tu cargo.",
       "i": ["<b>Precio directo</b> para fijar uno a mano", "<b>Ventas de ML</b> con comisión, impuestos, envío y neto real por orden"],
       "cap": "Inspector de precio y desglose de costos"},
      {"t": "El rubro del proveedor se vuelve tu categoría", "r": "reglas-tabla",
       "p": "Las reglas de categorización traducen «TONER» o «FUENTES» del proveedor a «Consumibles» o «Partes PC» de tu tienda, con prioridad. Se importan y exportan para no cargarlas dos veces.",
       "i": ["<b>Prioridad</b> por regla", "<b>Activar o pausar</b> reglas sin borrarlas"],
       "cap": "Reglas de categorización"},
    ],
    "extras": [
      ("Campañas", "Cyber Monday, Halloween o lo que sea: una categoría extra con fecha desde y hasta, que se suma y se quita sola en cada sincronización."),
      ("Hermes, envío gratis por reglas", "Las reglas de envío gratis se evalúan sobre todo el catálogo, no a mano producto por producto."),
      ("Fotos del fabricante", "Si un artículo no tiene foto, se busca en la web del fabricante con el código del proveedor y queda guardada."),
      ("Image Manager", "Cuadra, optimiza y sube fotos de forma masiva, con imágenes por defecto por categoría."),
      ("Comparador de precios", "Tu precio frente al de la competencia, para decidir antes de publicar."),
      ("Diccionario de colores", "Los colores escritos de mil formas por los proveedores se unifican antes de subir."),
    ],
  },
  {
    "slug": "proveedores", "c": "#16a085", "corto": "Proveedores y stock",
    "titulo": "Miles de artículos de proveedor, <span>un solo catálogo</span>",
    "rotulo": "Funciones · Proveedores y stock",
    "intro": "Las listas de precios llegan en cualquier formato. MAGNETO las lee, recuerda cómo, las vincula con tus artículos y desde ahí costo y disponibilidad se actualizan solos.",
    "portada": "vincular-drag", "recorte_portada": "drag-linea",
    "resumen": "Listas en cualquier formato, vinculación por arrastre o automática, pedidos por ingresar y reposición.",
    "bloques": [
      {"t": "Cada proveedor en una tarjeta", "r": "prov-tarjetas",
       "p": "Cuántos artículos trae, en cuántas categorías, cuántos con stock y cuántos son nuevos desde la última lista. Entrás a uno y ves su catálogo, en tabla o como tienda con fotos.",
       "i": ["<b>Novedades</b> marcadas con estrella", "<b>Solo con stock</b> en un tilde"],
       "cap": "Proveedores con artículos, stock y novedades"},
      {"t": "Vincular es arrastrar y soltar", "r": "drag-linea",
       "p": "A la izquierda, la lista del proveedor; a la derecha, tu catálogo. Arrastrás uno sobre el otro y quedan unidos. Clic derecho para desvincular o bloquear.",
       "i": ["<b>Búsqueda en las dos tablas</b> a la vez: SKU, descripción, marca, número de parte o EAN", "<b>Cada vínculo</b> guarda método, fecha y usuario"],
       "cap": "Vinculación por arrastre entre las dos listas"},
      {"t": "O que los encuentre solo", "r": "vinc-criterios",
       "p": "La vinculación inteligente prueba criterios en el orden que elijas (código de barras, número de parte) y te deja afinar la comparación: ignorar guiones, ignorar el voltaje al final, buscar el número de parte dentro del nombre.",
       "i": ["<b>Contadores</b> por método: código de barras, número de parte, nombre", "<b>Cambios de SKU</b> y vínculos <b>bloqueados por seguridad</b> separados"],
       "cap": "Criterios y opciones de la vinculación inteligente"},
      {"t": "Nada se guarda sin tu tilde", "r": "vinc-reglas",
       "p": "Buscar no guarda nada. Las coincidencias fuertes arrancan tildadas; las débiles y las bloqueadas, no. Lo que desvinculás queda como rechazado y la vinculación automática no lo vuelve a proponer.",
       "i": ["<b>Las ambiguas</b> nunca se eligen al azar"],
       "cap": "Reglas del registro de vinculación", "tira": True},
      {"t": "Pedidos por ingresar, con su estado", "r": "pedidos-estados",
       "p": "Cada pedido a proveedor con su estado en color: cargado, demorado, llegó. Pasás el cursor por la fecha y ves el día exacto y hace cuánto. Un pedido se importa desde Excel o pegando una captura con Ctrl+V, y la IA lee la foto.",
       "i": ["<b>Cambio de estado en bloque</b>", "<b>Reclamar envío</b> al proveedor desde el pedido"],
       "cap": "Pedidos con estados por color"},
      {"t": "Recibir, ítem por ítem", "r": "pedidos-total",
       "p": "Al llegar la mercadería, un botón ingresa todo al stock o lo hacés ítem por ítem. Otro actualiza los costos en MAGNETO con los del pedido.",
       "i": ["<b>Recepción</b> que no suma dos veces lo ya ingresado", "<b>Unidades y total</b> del pedido siempre a la vista"],
       "cap": "Acciones del detalle del pedido", "tira": True},
    ],
    "extras": [
      ("Importador universal", "Cualquier Excel o CSV, con las columnas en cualquier orden. Sugiere el mapeo, lo recuerda y actualiza lo existente mientras crea lo nuevo."),
      ("Códigos que cambian de formato", "Si el proveedor pasa de 414755 a 0414755, el vínculo se conserva."),
      ("Reposición sugerida", "Qué pedir y a quién, agrupado por proveedor real y comparando precios en la misma moneda."),
      ("Stock con historia", "Cada movimiento queda registrado: venta, ingreso, devolución, ajuste o inventario, con el stock anterior y el nuevo."),
      ("Cartelería y etiquetas A4", "Carteles y etiquetas de góndola a 300 DPI: 1, 2, 6 o 24 por hoja, con perfiles de diseño propios."),
      ("Reportes para el celular", "Reposición, pedidos en camino y planilla de depósito exportados en HTML que se leen bien en el teléfono."),
    ],
  },
  {
    "slug": "taller-y-equipo", "c": "#e74c3c", "corto": "Taller y equipo",
    "titulo": "El taller, las tareas y <span>las redes</span>",
    "rotulo": "Funciones · Servicio técnico y equipo",
    "intro": "El servicio técnico con la misma seriedad que la caja, las tareas del equipo ordenadas por prioridad y las piezas para redes sacadas directo del catálogo.",
    "portada": "rma", "recorte_portada": "eisen-cuadrante",
    "resumen": "Órdenes de servicio con repuestos del stock, tareas en Kanban y Eisenhower, y Publicitus para redes.",
    "bloques": [
      {"t": "Cada equipo entra con su ficha", "r": "rma-equipo",
       "p": "Tipo de equipo, marca, modelo, número de serie, color, contraseña, quién lo recibió, a quién se asignó y en cuántos días se entrega. El teléfono de contacto de la orden puede ser distinto al del cliente.",
       "i": ["<b>Línea de tiempo</b> auditable de cada cambio de estado", "<b>Marcas y tipos</b> que se agregan con un «+»"],
       "cap": "Datos del equipo en la orden de servicio", "tira": True},
      {"t": "Repuestos del stock y mano de obra", "r": "rma-repuestos",
       "p": "Los repuestos se eligen del stock real y lo descuentan. La mano de obra se carga por empleado. El costo del servicio se calcula solo y la orden pasa directo a la factura para cobrarla.",
       "i": ["<b>Problema y accesorios</b> registrados al ingreso", "<b>De RMA a factura</b> sin volver a cargar nada"],
       "cap": "Repuestos, mano de obra y costo del servicio"},
      {"t": "Las tareas del equipo, a la vista", "r": "eisen-barra",
       "p": "Total, pendientes, vencidas, urgentes y completadas arriba de todo. Filtros por estado, responsable y fecha, y tres formas de verlas: lista, tablero Kanban o matriz de Eisenhower.",
       "i": ["<b>Exportar</b> a HTML o Excel", "<b>Categorías</b> por área: Administración, RMA, etc."],
       "cap": "Barra de tareas con contadores y vistas", "tira": True},
      {"t": "Primero lo urgente e importante", "r": "eisen-cuadrante",
       "p": "La matriz de Eisenhower reparte las tareas en hacer ya, planificar, delegar y postergar. Cada tarjeta muestra el área, la prioridad y el responsable.",
       "i": ["<b>Prioridad</b> media, alta o urgente", "<b>Sin asignar</b> también queda visible"],
       "cap": "Cuadrante «Hacer ya» de la matriz"},
      {"t": "Del catálogo a la historia de Instagram", "r": "pub-pieza",
       "p": "Elegís un producto y Publicitus arma la pieza con su foto, el nombre y el precio en cuotas sacados del sistema, así nunca se publica un precio viejo. Historias 9:16, feed 1:1 y carruseles.",
       "i": ["<b>Modo productor en lote</b>: una plantilla sobre una cola de productos", "<b>Copiar al portapapeles</b> para pegar en WhatsApp o Instagram"],
       "cap": "Pieza 9:16 generada desde un producto"},
      {"t": "La foto, de donde esté", "r": "pub-herramientas",
       "p": "La imagen del producto se trae de TiendaNube, se pega del portapapeles o se elige de un archivo. El fondo se puede generar con IA y la capa se bloquea para no moverla sin querer.",
       "i": ["<b>Capas</b> editables con alineación", "<b>Exportar tanda</b> en un clic"],
       "cap": "Herramientas de imagen de Publicitus", "tira": True},
      {"t": "Las redes, en su pestaña", "r": "redes-ribbon",
       "p": "Publicitus, gestión social y un calendario global para planificar, con accesos a Instagram, TikTok y Facebook desde la misma ribbon.",
       "i": ["<b>Calendario global</b> de publicaciones"],
       "cap": "Pestaña Publicidad de la ribbon"},
    ],
    "extras": [
      ("Procedimientos", "El manual vivo del negocio: protocolos con fotos y pasos, categorías, responsable, versiones y prioridad."),
      ("Asistente con IA", "Un chat que conoce los procedimientos y responde dudas del día a día. Elegís el motor: Gemini, Claude, OpenAI o Groq."),
      ("Carruseles", "Apertura, productos y cierre, exportados como PNG numerados y un PDF."),
      ("Plantillas propias", "Presets de historia, cuadrado y carrusel, y plantillas tuyas guardadas."),
    ],
  },
  {
    "slug": "seguridad", "c": "#9b59b6", "corto": "Seguridad y conexiones",
    "titulo": "Backups, integridad y <span>conexiones</span>",
    "rotulo": "Funciones · Seguridad y conexiones",
    "intro": "Tu negocio entero cabe en un archivo, la base se revisa sola y las otras apps del local le piden los datos a MAGNETO por su propia API.",
    "portada": "backups", "recorte_portada": "back-componentes",
    "resumen": "Backups a medida y programados, asistente que repara la base, roles, API propia, ERIK y puestos.",
    "bloques": [
      {"t": "El estado de los backups, de un vistazo", "r": "back-kpis",
       "p": "Cuándo fue el último backup, cuándo es el próximo automático, si el ejecutor está activo y cuánto espacio ocupan, sin abrir ninguna carpeta.",
       "i": ["<b>Ejecutor automático</b> que se revisa solo", "<b>Espacio libre</b> del disco al lado"],
       "cap": "Resumen del centro de backups", "tira": True},
      {"t": "Elegís qué respaldar", "r": "back-componentes",
       "p": "Diez componentes con su tamaño actual: base de datos, configuración, datos y claves de la app, certificados de ARCA, mapeos y reglas, listas de proveedores, imágenes de pedidos, manuales y los datos e imágenes de TiendaNube. O un preset: completo, base + config, solo base.",
       "i": ["<b>Etiqueta</b>, compresión, cuántos conservar y copia extra a un pendrive o disco", "<b>Restaurar</b> todo o en partes"],
       "cap": "Componentes del backup con su tamaño"},
      {"t": "Te avisa antes de guardar claves", "r": "back-crear",
       "p": "Si el ZIP lleva contraseñas o certificados, lo dice en amarillo antes de crearlo, para que lo guardes en un lugar seguro.",
       "i": ["<b>Un botón</b> para el backup completo ahora", "<b>Historial</b> con duración, tamaño y resultado"],
       "cap": "Aviso de claves y botón de backup", "tira": True},
      {"t": "La base se revisa sola", "r": "integ-lista",
       "p": "El asistente de integridad compara cada tabla de tu base con el esquema original de la aplicación y marca en verde lo que está bien, en amarillo lo incompleto y en rojo lo que falta.",
       "i": ["<b>Revisa también</b> los paquetes de Python que necesita", "<b>Detalle técnico</b> de cada tabla"],
       "cap": "Tablas con su estado de sincronización"},
      {"t": "Y se repara con un botón", "r": "integ-botones",
       "p": "Sincronizar tablas crea lo que falta sin tocar tus datos. Después, volver a diagnosticar confirma que quedó bien.",
       "i": ["<b>Asistente de instalación</b> de la base con pasos claros"],
       "cap": "Reparar y volver a diagnosticar", "tira": True},
      {"t": "Una API para todo el local", "r": None,
       "p": "MAGNETO corre su propia API REST (FastAPI, puerto 8700) con documentación Swagger. Las otras apps no leen la base: le piden los datos a MAGNETO, y si necesitan algo nuevo, se agrega la ruta.",
       "i": ["<b>ERIK</b>, el asistente de ventas por WhatsApp, consulta stock, precios y arma presupuestos", "<b>MAGNETO PUESTO</b>: otras PCs que venden con su propia caja", "<b>Desde el celular</b> por un túnel seguro", "<b>Login con JWT</b> y contraseñas Argon2"]},
    ],
    "extras": [
      ("Backups programados", "Días y horarios fijos (viernes 20:00), cada N meses, cada N horas o una sola vez, con vista previa de los próximos."),
      ("Un ZIP, todo el negocio", "Base, configuración, certificados, listas e imágenes. Se restaura desde la app, por consola o con un doble clic."),
      ("Roles y permisos", "Cada rol ve solo sus botones. El buscador Ctrl+K también respeta los permisos."),
      ("Claves fuera del código", "Las claves van en un archivo aparte o en variables de entorno, nunca al repositorio ni a los logs."),
      ("IA a elección", "Gemini, Claude, OpenAI o Groq, y se cambia desde la configuración."),
      ("Puestos vinculados", "Cada PC nueva se suma con un código de vinculación y su propia clave, y cada vendedor entra con su usuario."),
    ],
  },
]

ICONO_LUPA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/></svg>'


def figura(nombre, cap, tira=False):
    m = META[nombre]
    o = m["origen"]
    return (f'<figure class="acerca{" tira" if tira else ""} revelar">'
            f'<div class="acerca-recorte" data-grande="../img/cerca/{nombre}.webp">'
            f'<img src="../img/cerca/{nombre}.webp" alt="{E(cap)} (primer plano de MAGNETO)" width="{m["w"]}" height="{m["h"]}" loading="lazy">'
            f'<span class="lupa" aria-hidden="true">{ICONO_LUPA}</span></div>'
            f'<figcaption><button class="mapa" type="button" data-grande="../img/{o}.webp" aria-label="Ver la pantalla completa: {E(NOMBRE_PANTALLA[o])}">'
            f'<img src="../img/{o}.webp" alt="" loading="lazy"><i style="left:{m["x"]}%;top:{m["y"]}%;width:{m["ancho"]}%;height:{m["alto"]}%"></i></button>'
            f'<span><strong>{E(cap)}</strong><small>Pantalla «{E(NOMBRE_PANTALLA[o])}» · tocá el mapa para verla entera</small></span></figcaption></figure>')


def pagina(a):
    nav = "".join(f'<a href="../{x["slug"]}/"{" aria-current=\"page\"" if x is a else ""}>{E(x["corto"])}</a>' for x in AREAS)
    indice = "".join(f'<a href="#b{i + 1}">{E(b["t"])}</a>' for i, b in enumerate(a["bloques"]))
    bloques = []
    for i, b in enumerate(a["bloques"]):
        lista = '<ul class="lista-tilde">' + "".join(f"<li>{x}</li>" for x in b["i"]) + "</ul>"
        txt = f'<div class="bloque-txt revelar"><span class="num">{i + 1:02d}</span><h2>{E(b["t"])}</h2><p>{E(b["p"])}</p>{lista}</div>'
        if b["r"]:
            clase = "bloque" + (" ancho" if b.get("tira") else (" alterno" if i % 2 else ""))
            bloques.append(f'<article class="{clase}" id="b{i + 1}">{txt}{figura(b["r"], b["cap"], b.get("tira"))}</article>')
        else:
            bloques.append(f'<article class="bloque solo" id="b{i + 1}">{txt}</article>')
    extras = "".join(f'<div class="extra revelar"><h3>{E(t)}</h3><p>{E(p)}</p></div>' for t, p in a["extras"])
    otras = "".join(f'<a class="otra" href="../{x["slug"]}/" style="--c:{x["c"]}"><small>Funciones</small><strong>{E(x["corto"])}</strong></a>'
                    for x in AREAS if x is not a)
    titulo_txt = a["titulo"].replace("<span>", "").replace("</span>", "")
    o = a["portada"]
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(a["corto"])} · MAGNETO</title>
<meta name="description" content="{E(a["intro"])}">
<meta property="og:title" content="MAGNETO · {E(titulo_txt)}">
<meta property="og:description" content="{E(a["resumen"])}">
<meta property="og:image" content="https://elulikk.github.io/tiniebla/magneto/img/cerca/{a["recorte_portada"]}.webp">
<meta name="theme-color" content="#0b0d10">
<link rel="icon" type="image/png" href="../img/icono.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../estilo.css">
</head>
<body style="--c:{a["c"]}">
<script>document.documentElement.classList.add('js')</script>

<header class="nav">
  <div class="contenedor">
    <a href="../" class="nav-logo" aria-label="MAGNETO, inicio"><img src="../img/logo.png" alt="MAGNETO" width="109" height="30"></a>
    <nav class="nav-enlaces" aria-label="Funciones de MAGNETO">{nav}</nav>
  </div>
  <div class="nav-tira" aria-hidden="true"><span style="background:{a["c"]}"></span></div>
</header>

<main>
<section class="sub-hero">
  <div class="contenedor">
    <div>
      <p class="migas revelar"><a href="../">MAGNETO</a> / <a href="../#funciones">Funciones</a> / {E(a["corto"])}</p>
      <p class="rotulo revelar">{E(a["rotulo"])}</p>
      <h1 class="revelar">{a["titulo"]}</h1>
      <p class="intro revelar">{E(a["intro"])}</p>
      <nav class="indice revelar" aria-label="En esta página">{indice}</nav>
    </div>
    <div class="ventana revelar" data-grande="../img/{o}.webp">
      <div class="ventana-barra"><img src="../img/icono.png" alt=""><em>MAGNETO — {E(NOMBRE_PANTALLA[o].upper())}</em><span class="ctrl">— ▢ ✕</span></div>
      <img src="../img/{o}.webp" alt="Pantalla de MAGNETO: {E(NOMBRE_PANTALLA[o])}">
    </div>
  </div>
</section>

<section class="bloques" style="padding-top:20px"><div class="contenedor">
{chr(10).join(bloques)}
</div></section>

<section class="ademas"><div class="contenedor">
  <p class="rotulo revelar">Y además</p>
  <h2 class="titulo revelar">Lo que no entra en una captura.</h2>
  <div class="ademas-grilla">{extras}</div>
</div></section>

<section class="otras"><div class="contenedor">
  <p class="rotulo revelar">Seguí recorriendo</p>
  <div class="otras-grilla">{otras}<a class="otra volver" href="../" style="--c:#e02b2b"><small>Volver</small><strong>Portada de MAGNETO</strong></a></div>
</div></section>
</main>

<footer>
  <div class="contenedor">
    <img src="../img/logo.png" alt="MAGNETO" width="80" height="22">
    <span>MAGNETO · By MAGNUM · © 2026 · Capturas reales del sistema en uso</span>
  </div>
</footer>

<div class="visor" id="visor" role="dialog" aria-modal="true" aria-label="Captura ampliada"><img alt=""><p>Clic o Esc para cerrar</p></div>
<script src="../subpagina.js"></script>
<!--tiniebla-bar--><div style="all:initial;display:block;background:#0B0A0D;border-top:3px solid #C61F2B;padding:22px 16px 26px;text-align:center;font:500 14px/1.6 Archivo,system-ui,sans-serif;color:#A59DAA"><a href="../../" style="display:inline-flex;align-items:center;gap:10px;color:#F2EDE4;text-decoration:none;font-weight:700"><img src="../../marca/favicon-48.png" alt="" width="28" height="28" style="display:block">Tiniebla Studio · ver todos los productos</a><div style="margin-top:6px">San Martín de los Andes, Argentina</div></div><!--/tiniebla-bar--></body>
</html>
"""


def tarjetas_portada():
    """HTML de la sección #funciones de la portada (se pega entre los marcadores)."""
    t = []
    for a in AREAS:
        t.append(f'<a class="area revelar" href="{a["slug"]}/" style="--c:{a["c"]}">'
                 f'<div class="area-img"><img src="img/cerca/{a["recorte_portada"]}.webp" alt="" loading="lazy"></div>'
                 f'<div class="area-txt"><small>{len(a["bloques"]) + len(a["extras"])} funciones</small><h3>{E(a["corto"])}</h3>'
                 f'<p>{E(a["resumen"])}</p><span class="ir">Ver en detalle</span></div></a>')
    return '<div class="areas">' + "".join(t) + "</div>"


def main():
    for a in AREAS:
        d = RAIZ / a["slug"]
        d.mkdir(exist_ok=True)
        (d / "index.html").write_text(pagina(a), encoding="utf-8", newline="\n")
        print("ok", a["slug"])
    idx = RAIZ / "index.html"
    s = idx.read_text(encoding="utf-8")
    ini, fin = "<!--areas-->", "<!--/areas-->"
    if ini in s:
        i, j = s.index(ini) + len(ini), s.index(fin)
        s = s[:i] + tarjetas_portada() + s[j:]
        idx.write_text(s, encoding="utf-8", newline="\n")
        print("ok portada")
    # Sello Tiniebla (fuentes, grano, barra de terminal) en las subpáginas recién generadas.
    import tiniebla_capa
    for a in AREAS:
        tiniebla_capa.aplicar(RAIZ / a["slug"] / "index.html")


if __name__ == "__main__":
    main()
