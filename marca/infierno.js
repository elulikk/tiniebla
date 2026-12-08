/* El pasillo del trono: la portada como un menú 3D a lo Swift 3D / Flash.
   Scrollear no baja la página: mueve una cámara por un pasillo recto, con una hilera de
   columnas a cada lado, acantilados rojos detrás y el trono al fondo, visible desde la entrada.
   Los menúes de cada rubro vienen flotando por el pasillo hasta quedar de frente.
   El fondo se dibuja en un canvas con la misma proyección que la perspectiva CSS de las placas,
   así todo vive en el mismo mundo.
   Solo en compus (mouse y pantalla ancha). En el celu, o con "reducir movimiento", no se arma:
   la portada queda en su versión liviana, sin animación.

   Rendimiento:
   - La geometría es fija: normales, iluminación y colores se calculan una sola vez.
   - Cada cuadro no crea objetos: buffers reutilizados y colores cacheados como texto.
   - Solo se recorren las figuras dentro del tramo visible (orden por profundidad + búsqueda binaria);
     el trono se dibuja siempre, por lejos que esté.
   - Cielo y piso pre-pintados, brasas y resplandores como sprites pre-dibujados.
   - Calidad adaptativa: si los cuadros tardan, baja la resolución del canvas y la cantidad de brasas
     (y se acuerda para la próxima visita). Quieto, el fondo se redibuja a medio ritmo.
   - Al DOM solo se escribe lo que cambió. */
(function(){
  'use strict';
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!(window.CSS && CSS.supports && CSS.supports('transform-style', 'preserve-3d'))) return;
  /* celu, tablet o ventana angosta: versión liviana (sin 3D) */
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || Math.min(innerWidth, screen.width || innerWidth) < 760) return;

  const P = 900;          // perspectiva en px (la misma que usa el CSS)
  const PASO = 1900;      // distancia entre niveles
  const SEG = 1.35;       // pantallas de scroll por nivel
  const PISO = 470;       // altura del piso (y hacia abajo)
  const LEJOS = 7000;
  const CERCA = 40;
  const ANCHO = 950;      // medio ancho del pasillo, hasta el eje de las columnas
  const CAMINO = 560;     // medio ancho del camino de losas
  const TRONO_DZ = 2500;  // el trono, detrás de la última placa

  /* colores base */
  const COLUMNA = [128, 40, 44], CAPITEL = [150, 52, 48];
  const ROCA = [128, 6, 26], CORNISA = [255, 124, 36];
  const TRONO = [62, 16, 22], ORO = [236, 150, 52], PIEDRA = [92, 26, 30];
  const NIEBLA = [178, 38, 30];   // el rojo del horizonte: lo lejano se funde en él

  /* Niveles de calidad: resolución del canvas (relativa a CSS px) y fracción de brasas */
  const CALIDADES = [
    {dpr: 1.5, brasas: 1},
    {dpr: 1, brasas: 1},
    {dpr: .8, brasas: .6},
    {dpr: .62, brasas: .35}
  ];
  const ls = {
    get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v){ try { localStorage.setItem(k, v); } catch (e) {} }
  };
  let calidad = (function(){
    const guardada = parseInt(ls.get('tn-inf-q'), 10);
    if (guardada >= 0 && guardada < CALIDADES.length) return guardada;
    return (devicePixelRatio || 1) >= 1.5 && (navigator.hardwareConcurrency || 4) >= 8 ? 0 : 1;
  })();

  let S = null;           // escena montada
  const raton = {x: 0, y: 0};
  let ultimoMov = 0;
  addEventListener('pointermove', e => {
    raton.x = e.clientX / innerWidth * 2 - 1;
    raton.y = e.clientY / innerHeight * 2 - 1;
    ultimoMov = performance.now();
  }, {passive: true});

  let semilla = 666;
  const rnd = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
  const entre = (a, b) => a + (b - a) * rnd();
  const lim = (v, a, b) => v < a ? a : v > b ? b : v;
  const suave = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ---------- mallas (coordenadas de mundo en px, y hacia abajo) ---------- */
  /* ref: punto opcional por cara para orientar la normal hacia afuera (los cilindros abiertos) */
  function malla(v, f, c, brillo, ref){
    const n = v.length;
    return {v, f, c, brillo: brillo || 0, ref,
      cen: [0, 1, 2].map(k => v.reduce((s, p) => s + p[k], 0) / n)};
  }
  /* caja alineada a los ejes: y0 arriba, y1 abajo */
  function caja(x0, x1, y0, y1, z0, z1, c, brillo){
    const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    return malla(v, [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [4, 5, 1, 0], [3, 2, 6, 7]], c, brillo);
  }
  /* pirámide de base cuadrada que apunta hacia arriba */
  function pincho(x, yBase, z, r, largo, c, brillo){
    const v = [[x - r, yBase, z - r], [x + r, yBase, z - r], [x + r, yBase, z + r], [x - r, yBase, z + r], [x, yBase - largo, z]];
    return malla(v, [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], c, brillo);
  }
  /* Columna de templo: plinto, fuste octogonal que se afina y capitel. Algunas, rotas. */
  function columna(x, z, r, alto, rota){
    const out = [];
    const yPie = PISO - r * .55;
    out.push(caja(x - r * 1.5, x + r * 1.5, yPie, PISO, z - r * 1.5, z + r * 1.5, CAPITEL));
    out.push(caja(x - r * 1.25, x + r * 1.25, yPie - r * .35, yPie, z - r * 1.25, z + r * 1.25, COLUMNA));
    const lados = 8, y0 = yPie - r * .35, y1 = PISO - alto + (rota ? 0 : r * 1.1);
    const v = [], f = [], ref = [];
    for (let a = 0; a < 2; a++){
      const rr = r * (a ? .84 : 1);
      for (let i = 0; i < lados; i++){
        const ang = (i + .5) / lados * Math.PI * 2;
        /* rota: el borde de arriba queda en bisel, como partida */
        const y = a ? y1 + (rota ? (Math.sin(ang) * .7 + Math.cos(ang * 2) * .3) * r * .9 : 0) : y0;
        v.push([x + Math.cos(ang) * rr, y, z + Math.sin(ang) * rr]);
      }
    }
    for (let i = 0; i < lados; i++){
      const j = (i + 1) % lados;
      f.push([i, j, lados + j, lados + i]);
      ref.push([x, (y0 + y1) / 2, z]);
    }
    out.push(malla(v, f, COLUMNA, 0, ref));
    if (!rota){
      const yc = PISO - alto;
      out.push(caja(x - r * 1.2, x + r * 1.2, yc + r * .55, yc + r * 1.1, z - r * 1.2, z + r * 1.2, CAPITEL));
      out.push(caja(x - r * 1.6, x + r * 1.6, yc, yc + r * .55, z - r * 1.6, z + r * 1.6, CAPITEL, .04));
    }
    return out;
  }
  /* Acantilado: un bloque rojo oscuro con la cornisa naranja encendida arriba, como en el dibujo */
  function acantilado(lado, a, b, z0, z1, alto){
    const x0 = Math.min(lado * a, lado * b), x1 = Math.max(lado * a, lado * b);
    const top = PISO - alto, cor = entre(70, 140), sobra = entre(20, 60);
    return [
      caja(x0, x1, top + cor * .6, PISO + 40, z0, z1, ROCA),
      caja(x0 - sobra, x1 + sobra, top, top + cor, z0 - sobra, z1 + sobra, CORNISA, .2)
    ];
  }
  /* El trono: estrado de tres escalones, asiento, apoyabrazos, respaldo alto coronado de pinchos
     y dos braseros a los costados. */
  function trono(zT){
    const out = [];
    for (let i = 0; i < 3; i++){
      const w = 840 - i * 170;
      out.push(caja(-w, w, PISO - 120 * (i + 1), PISO - 120 * i, zT - w * .9, zT + 560, PIEDRA));
    }
    const y = PISO - 360;   // arriba del estrado
    out.push(caja(-240, 240, y - 210, y, zT - 170, zT + 190, TRONO, .05));          // asiento
    out.push(caja(-250, 250, y - 250, y - 210, zT - 190, zT + 190, ORO, .12));       // borde del asiento
    for (const s of [-1, 1]){
      out.push(caja(s > 0 ? 240 : -340, s > 0 ? 340 : -240, y - 360, y, zT - 200, zT + 190, TRONO, .05));
      out.push(caja(s > 0 ? 230 : -350, s > 0 ? 350 : -230, y - 400, y - 360, zT - 230, zT + 190, ORO, .12));
    }
    out.push(caja(-280, 280, y - 1000, y - 210, zT + 190, zT + 320, TRONO, .08));   // respaldo
    out.push(caja(-190, 190, y - 900, y - 280, zT + 172, zT + 190, [96, 20, 28], .04)); // tablero del respaldo
    out.push(caja(-190, 190, y - 930, y - 900, zT + 160, zT + 190, ORO, .15));        // marco de oro del tablero
    out.push(caja(-190, 190, y - 280, y - 250, zT + 160, zT + 190, ORO, .15));
    out.push(caja(-310, 310, y - 1060, y - 1000, zT + 175, zT + 335, ORO, .12));    // remate
    for (const [x, l] of [[-250, 170], [-125, 270], [0, 420], [125, 270], [250, 170]])
      out.push(pincho(x, y - 1060, zT + 255, x ? 44 : 60, l, ORO, .12));
    const fuegos = [];
    for (const s of [-1, 1]){
      const bx = s * 700;
      out.push(caja(bx - 60, bx + 60, y - 560, y, zT - 60, zT + 60, PIEDRA));
      out.push(caja(bx - 130, bx + 130, y - 640, y - 560, zT - 130, zT + 130, ORO, .1));
      fuegos.push([bx, y - 700, zT]);
    }
    out.forEach(m => { m.trono = true; });
    return {mallas: out, fuegos, luz: [0, y - 620, zT + 450]};
  }

  /* Pasa las mallas a una forma lista para dibujar: todo lo que no depende de la cámara, precalculado */
  const NIEBLAS = 16;
  function compilar(mallas){
    const lista = mallas.map(m => {
      const nv = m.v.length;
      const v = new Float64Array(nv * 3);
      let zmin = Infinity, zmax = -Infinity;
      m.v.forEach((p, i) => { v[i*3] = p[0]; v[i*3+1] = p[1]; v[i*3+2] = p[2]; zmin = Math.min(zmin, p[2]); zmax = Math.max(zmax, p[2]); });
      const caras = m.f.map((f, fi) => {
        const pts = f.map(i => m.v[i]);
        const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
        const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
        const cz = pts.reduce((s, p) => s + p[2], 0) / pts.length;
        const a = pts[0], b = pts[1], c = pts[2];
        const u = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], w = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
        let n = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]];
        const r = m.ref ? m.ref[fi] : m.cen;
        if (n[0]*(cx-r[0]) + n[1]*(cy-r[1]) + n[2]*(cz-r[2]) < 0) n = [-n[0], -n[1], -n[2]];
        const nl = Math.hypot(n[0], n[1], n[2]) || 1;
        const nx = n[0]/nl, ny = n[1]/nl, nz = n[2]/nl;
        /* luz fija (la cámara no rota): cielo rojo desde arriba, resplandor del trono desde el fondo
           que pega en las caras que miran al centro del pasillo, y brasas desde el piso */
        const arriba = Math.max(0, -ny), frente = Math.max(0, -nz), abajo = Math.max(0, ny);
        const alCentro = Math.max(0, -nx * Math.sign(cx || 1));
        const sombra = .4 + .3 * frente + .28 * alCentro + .7 * arriba;
        /* los 3 escalones del sombreado plano (como el render vectorial de Swift 3D) */
        const base = [0, 1, 2].map(s => {
          const esc = s === 2 ? 1.12 : s === 1 ? 1 : .9;
          return [
            m.c[0] * sombra * esc + 255 * m.brillo * (frente + arriba) + 110 * abajo * esc,
            m.c[1] * sombra * esc + 120 * m.brillo * (frente + arriba) + 30 * abajo * esc,
            m.c[2] * sombra * esc + 40 * m.brillo * (frente + arriba) + 12 * abajo * esc];
        });
        return {i: Int16Array.from(f), cx, cy, cz, nx, ny, nz, lava: .3 + .45 * abajo + .3 * alCentro, base,
          trono: !!m.trono, cache: new Array(3 * NIEBLAS)};
      });
      return {v, nv, caras, zmin, zmax};
    });
    lista.sort((a, b) => a.zmin - b.zmin);
    return {lista, zmins: Float64Array.from(lista.map(m => m.zmin)),
      maxZext: lista.reduce((s, m) => Math.max(s, m.zmax - m.zmin), 0),
      nCaras: lista.reduce((s, m) => s + m.caras.length, 0),
      maxV: lista.reduce((s, m) => Math.max(s, m.nv), 0)};
  }
  function colorCara(c, escalon, niebla){
    const k = escalon * NIEBLAS + niebla;
    let s = c.cache[k];
    if (s) return s;
    const b = c.base[escalon], f = niebla / (NIEBLAS - 1);
    s = 'rgb(' + (lim(b[0] + (NIEBLA[0] - b[0]) * f, 0, 255) | 0) + ',' + (lim(b[1] + (NIEBLA[1] - b[1]) * f, 0, 255) | 0) + ',' + (lim(b[2] + (NIEBLA[2] - b[2]) * f, 0, 255) | 0) + ')';
    return (c.cache[k] = s);
  }
  const CONTORNO = Array.from({length: NIEBLAS}, (_, i) => 'rgba(20,0,4,' + (.8 * (1 - i / (NIEBLAS - 1))).toFixed(3) + ')');

  /* Sprites pre-dibujados: brasa y resplandor; dibujarlos es un drawImage */
  function sprite(px, paradas){
    const c = document.createElement('canvas'); c.width = c.height = px;
    const g = c.getContext('2d'), h = px / 2, gr = g.createRadialGradient(h, h, 0, h, h, h);
    paradas.forEach(p => gr.addColorStop(p[0], p[1]));
    g.fillStyle = gr; g.fillRect(0, 0, px, px);
    return c;
  }
  const BRASA = sprite(48, [[0, 'rgba(255,236,190,1)'], [.12, 'rgba(255,190,110,.95)'], [.3, 'rgba(255,120,40,.35)'], [1, 'rgba(255,70,20,0)']]);
  const HALO = sprite(256, [[0, 'rgba(255,200,110,.85)'], [.18, 'rgba(255,140,50,.5)'], [.5, 'rgba(255,70,30,.18)'], [1, 'rgba(255,40,20,0)']]);

  function generar(niveles){
    semilla = 666;
    const ultimo = (niveles.length - 1) * PASO, zT = ultimo + TRONO_DZ, fin = zT + 1800;
    const mallas = [];
    /* las dos hileras de columnas, hasta el estrado del trono */
    for (let z = -300; z < zT - 1100; z += 700){
      for (const lado of [-1, 1]){
        const rota = z > 900 && rnd() < .14;
        mallas.push(...columna(lado * ANCHO, z, 92, rota ? entre(380, 720) : 1180, rota));
      }
    }
    /* los acantilados detrás de las columnas, a cada lado, hasta pasar el trono */
    for (const lado of [-1, 1]){
      for (let z = -900; z < fin;){
        const largo = entre(650, 1150), a = entre(1450, 1900);
        mallas.push(...acantilado(lado, a, a + entre(900, 1700), z, z + largo, entre(950, 1750)));
        z += largo * entre(.8, 1.02);
      }
    }
    const tr = trono(zT);
    const brasas = [];
    for (let i = 0; i < 130; i++) brasas.push({
      x: entre(-1500, 1500), y: entre(-700, PISO), z: entre(-P, LEJOS), v: entre(40, 140), s: entre(1.5, 4.5), f: entre(0, 6.28)
    });
    const geo = compilar(mallas), geoTrono = compilar(tr.mallas);
    const total = geo.nCaras + geoTrono.nCaras, maxV = Math.max(geo.maxV, geoTrono.maxV);
    return {geo, geoTrono, zT, fuegos: tr.fuegos, luz: tr.luz, brasas,
      /* buffers reutilizados en cada cuadro */
      buf: {px: new Float32Array(maxV), py: new Float32Array(maxV), pd: new Float32Array(maxV),
        cara: new Array(total), prof: new Float32Array(total), orden: new Int32Array(total),
        pts: new Float32Array(total * 8), npts: new Uint8Array(total)}};
  }

  /* ---------- montaje ---------- */
  function montar(){
    const d = document.querySelector('.descenso');
    if (!d){ S = null; return null; }
    if (S && S.d === d) return S;
    const esc = d.querySelector('.escenario'), cv = d.querySelector('.infierno-fondo');
    const niveles = Array.prototype.slice.call(d.querySelectorAll('.nivel'));
    const ult = niveles.length - 1;
    niveles.forEach((n, i) => {
      n._i = i;
      n._z = i * PASO;
      n._x = 0;
      n._y = i === 0 || i === ult ? 0 : (i % 2 ? -30 : 30);
      n._dy = 0;
      n._t = ''; n._o = ''; n._vis = null; n._frente = null;
    });
    d.querySelector('.mundo').style.perspective = P + 'px';
    S = {d, esc, cv, g: cv.getContext('2d', {alpha: false}), camara: d.querySelector('.camara'),
      hudProf: d.querySelector('.hud-prof'), hudNivel: d.querySelector('.hud-nivel'),
      sonda: document.getElementById('sonda'), sondaM: document.getElementById('sonda-m'),
      niveles, camZ: 0, camX: 0, camY: 0, roll: 0, vx: 0, actual: -1, W: 0, H: 0, top: 0,
      _roll: NaN, _prof: NaN, _m: NaN, cuadro: 0, fondoCache: null};
    S.mundo = generar(niveles);
    medir();
    S.camX = S.niveles[0]._x;
    d.addEventListener('focusin', e => {
      const n = e.target.closest && e.target.closest('.nivel');
      if (n && n._i !== S.actual) ir(n._i, 'auto');
    });
    return S;
  }
  function medir(){
    if (!S) return;
    const r = S.esc.getBoundingClientRect();
    S.W = r.width; S.H = r.height;
    ajustarCanvas();
    /* las placas entran por un costado y por el otro, alternando, según el ancho disponible */
    const sep = Math.min(170, S.W * .09), ult = S.niveles.length - 1;
    S.niveles.forEach((n, i) => { if (i && i < ult) n._x = (i % 2 ? 1 : -1) * sep; });
    /* la última placa se apoya abajo, para que el trono quede a la vista detrás */
    const fin = S.niveles[ult];
    fin._dy = Math.max(0, S.H / 2 - fin.offsetHeight / 2 - 54);
    S.d.style.height = Math.round(ult * SEG * S.H + S.H) + 'px';
    S.top = S.d.getBoundingClientRect().top + scrollY;
  }
  function ajustarCanvas(){
    const dpr = Math.min(devicePixelRatio || 1, CALIDADES[calidad].dpr);
    S.dpr = dpr;
    S.cv.width = Math.max(1, Math.round(S.W * dpr)); S.cv.height = Math.max(1, Math.round(S.H * dpr));
    S.fondoCache = null;
  }
  let esperaResize = 0;
  addEventListener('resize', () => { clearTimeout(esperaResize); esperaResize = setTimeout(() => { if (S) medir(); }, 120); });

  /* Ir a un nivel (lo usan la sonda del menú lateral, el botón de volver y el foco del teclado) */
  function ir(i, modo){
    if (!S) return;
    i = lim(i, 0, S.niveles.length - 1);
    window.scrollTo({top: S.top + i * SEG * S.H + .12 * SEG * S.H * (i ? 1 : 0), behavior: modo || 'smooth'});
  }

  /* ---------- fondo ---------- */
  /* Cielo + resplandor + piso pre-pintados en un canvas aparte: cada cuadro es un solo drawImage.
     Se rehacen solo si el horizonte se mueve más de 2 px. */
  function fondoEstatico(W, H, cx, hy){
    const fc = S.fondoCache;
    if (fc && Math.abs(fc.hy - hy) < 2 && Math.abs(fc.cx - cx) < 2) return fc;
    const lienzo = (fc && fc.lienzo) || document.createElement('canvas');
    const dpr = S.dpr;
    lienzo.width = Math.max(1, Math.round(W * dpr)); lienzo.height = Math.max(1, Math.round(H * dpr));
    const g = lienzo.getContext('2d', {alpha: false});
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cielo = g.createLinearGradient(0, 0, 0, hy);
    cielo.addColorStop(0, '#2a0306'); cielo.addColorStop(.45, '#6e0b12'); cielo.addColorStop(.85, '#b5241f'); cielo.addColorStop(1, '#d8402a');
    g.fillStyle = cielo; g.fillRect(0, 0, W, hy + 1);
    const piso = g.createLinearGradient(0, hy, 0, H);
    piso.addColorStop(0, '#a52a1c'); piso.addColorStop(.12, '#6e1014'); piso.addColorStop(.5, '#3c070c'); piso.addColorStop(1, '#22040a');
    g.fillStyle = piso; g.fillRect(0, hy, W, H - hy);
    const radial = g.createRadialGradient(cx, hy, 4, cx, hy, Math.max(W, H) * .7);
    radial.addColorStop(0, 'rgba(255,150,60,.55)'); radial.addColorStop(.18, 'rgba(255,90,40,.22)'); radial.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = radial; g.fillRect(0, 0, W, H);
    return (S.fondoCache = {hy, cx, lienzo});
  }
  const VETAS = 4; // grupos de niebla para las juntas del camino
  const vetaAlfa = Array.from({length: VETAS}, (_, i) => 1 - (i + .5) / VETAS);

  /* junta las caras visibles de una geometría en los buffers del cuadro; devuelve cuántas hay */
  function juntar(geo, buf, n, ojo, camX, camY, cx, cy, zDesde, zHasta){
    const {lista, zmins} = geo, {px, py, pd, cara, prof, orden, pts, npts} = buf;
    let lo = 0, hi = zmins.length;
    while (lo < hi){ const mid = (lo + hi) >> 1; if (zmins[mid] < zDesde) lo = mid + 1; else hi = mid; }
    for (let mi = lo; mi < lista.length; mi++){
      const m = lista[mi];
      if (m.zmin > zHasta) break;
      if (m.zmax - ojo < CERCA) continue;
      /* proyectar los vértices de esta malla una sola vez */
      const v = m.v;
      for (let i = 0, j = 0; i < m.nv; i++, j += 3){
        const d = v[j + 2] - ojo;
        pd[i] = d;
        if (d >= CERCA){ const e = P / d; px[i] = cx + (v[j] - camX) * e; py[i] = cy + (v[j + 1] - camY) * e; }
      }
      for (const c of m.caras){
        /* de espaldas a la cámara: afuera sin proyectar nada más */
        if ((c.cx - camX) * c.nx + (c.cy - camY) * c.ny + (c.cz - ojo) * c.nz >= 0) continue;
        const idx = c.i;
        let ok = true;
        for (let k = 0; k < idx.length; k++) if (pd[idx[k]] < CERCA){ ok = false; break; }
        if (!ok) continue;
        const o = n * 8;
        for (let k = 0; k < idx.length; k++){ pts[o + k * 2] = px[idx[k]]; pts[o + k * 2 + 1] = py[idx[k]]; }
        npts[n] = idx.length;
        cara[n] = c;
        prof[n] = c.cz - ojo;
        orden[n] = n;
        n++;
      }
    }
    return n;
  }

  function dibujar(t, dt){
    const {g, W, H, camX, camY, camZ, dpr} = S;
    const mundo = S.mundo, buf = mundo.buf;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = W / 2, cy = H / 2;
    const ojo = camZ - P;   // la cámara está a P detrás del plano de las placas
    const pulso = .75 + .25 * Math.sin(t * 2.1);

    /* cielo rojo + horizonte encendido + piso (canvas opaco: no hace falta limpiar) */
    const hy = cy + (PISO - camY) * P / (P + 60000);
    const fe = fondoEstatico(W, H, cx, hy);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(fe.lienzo, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    /* el camino de losas hacia el trono */
    const yPiso = d => cy + (PISO - camY) * P / d;
    const xEn = (x, d) => cx + (x - camX) * P / d;
    const dN = 70, dF = 90000;
    g.beginPath();
    g.moveTo(xEn(-CAMINO, dN), yPiso(dN)); g.lineTo(xEn(CAMINO, dN), yPiso(dN));
    g.lineTo(xEn(CAMINO, dF), yPiso(dF)); g.lineTo(xEn(-CAMINO, dF), yPiso(dF));
    g.closePath();
    g.fillStyle = 'rgba(255,120,60,.09)';
    g.fill();
    /* juntas de las losas, agrupadas por niebla */
    const paso = 300, z0 = Math.ceil((ojo + 80) / paso) * paso;
    g.lineCap = 'butt';
    for (let veta = 0; veta < VETAS; veta++){
      g.beginPath();
      let alguna = false;
      for (let k = 0; k < 24; k++){
        const d = z0 + k * paso - ojo;
        if (d < 60) continue;
        if ((lim((d - P) / LEJOS, 0, .999) * VETAS | 0) !== veta) continue;
        g.moveTo(xEn(-CAMINO, d), yPiso(d)); g.lineTo(xEn(CAMINO, d), yPiso(d));
        alguna = true;
      }
      if (!alguna) continue;
      g.strokeStyle = 'rgba(20,0,4,' + (.5 * vetaAlfa[veta]).toFixed(3) + ')';
      g.lineWidth = Math.max(.6, 2 * vetaAlfa[veta]);
      g.stroke();
    }
    /* canaletas de lava a los dos lados del camino: brillo y núcleo */
    for (let pasada = 0; pasada < 2; pasada++){
      g.beginPath();
      for (const x of [-CAMINO - 40, CAMINO + 40]){ g.moveTo(xEn(x, dN), yPiso(dN)); g.lineTo(xEn(x, dF), yPiso(dF)); }
      if (pasada === 0){ g.strokeStyle = 'rgba(255,' + (90 + 40 * pulso | 0) + ',30,' + (.16 * pulso).toFixed(3) + ')'; g.lineWidth = 9; }
      else { g.strokeStyle = 'rgba(255,' + (150 + 60 * pulso | 0) + ',70,' + (.7 * pulso).toFixed(3) + ')'; g.lineWidth = 1.6; }
      g.stroke();
    }

    /* el resplandor detrás del trono, que se ve desde la entrada */
    g.globalCompositeOperation = 'lighter';
    const L = mundo.luz, dl = L[2] - ojo;
    if (dl > CERCA){
      const e = P / dl, r = Math.max(60, 1500 * e) * (.92 + .08 * pulso);
      g.globalAlpha = .85;
      g.drawImage(HALO, cx + (L[0] - camX) * e - r, cy + (L[1] - camY) * e - r, r * 2, r * 2);
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = 'source-over';

    /* polígonos visibles: el tramo cercano del pasillo y, siempre, el trono */
    let n = juntar(mundo.geo, buf, 0, ojo, camX, camY, cx, cy, ojo + CERCA - mundo.geo.maxZext - 10, camZ + LEJOS);
    n = juntar(mundo.geoTrono, buf, n, ojo, camX, camY, cx, cy, -Infinity, Infinity);
    const {cara, prof, orden, pts, npts} = buf;
    const ord = orden.subarray(0, n);
    ord.sort((a, b) => prof[b] - prof[a]);
    g.lineJoin = 'round';
    g.lineWidth = 1.5;
    let ultRelleno = '', ultContorno = '';   // el estado del canvas solo se toca si cambia
    for (let k = 0; k < n; k++){
      const q = ord[k], c = cara[q], o = q * 8, d = prof[q];
      let niebla = lim(((d - P * .9) / LEJOS) * NIEBLAS | 0, 0, NIEBLAS - 1);
      if (c.trono && niebla > 8) niebla = 8;   // el trono se recorta oscuro contra el horizonte
      const luz = c.lava * pulso;
      const relleno = colorCara(c, luz > .55 ? 2 : luz > .3 ? 1 : 0, niebla);
      if (relleno !== ultRelleno){ g.fillStyle = relleno; ultRelleno = relleno; }
      g.beginPath(); g.moveTo(pts[o], pts[o + 1]);
      for (let i = 1; i < npts[q]; i++) g.lineTo(pts[o + i * 2], pts[o + i * 2 + 1]);
      g.closePath(); g.fill();
      const contorno = CONTORNO[niebla];
      if (contorno !== ultContorno){ g.strokeStyle = contorno; ultContorno = contorno; }
      g.stroke();
    }

    /* fuego de los braseros y brasas que suben: sprites, sumando luz */
    g.globalCompositeOperation = 'lighter';
    for (const f of mundo.fuegos){
      const d = f[2] - ojo;
      if (d < CERCA) continue;
      const e = P / d;
      for (let j = 0; j < 3; j++){
        const r = Math.max(4, (190 - j * 45) * e) * (.85 + .15 * Math.sin(t * (7 + j * 3) + j + f[0]));
        g.globalAlpha = .9 - j * .2;
        g.drawImage(j ? BRASA : HALO, cx + (f[0] - camX) * e - r, cy + (f[1] - j * 40 - camY) * e - r, r * 2, r * 2);
      }
    }
    const brasas = mundo.brasas, cuantas = Math.round(brasas.length * CALIDADES[calidad].brasas);
    for (let i = 0; i < cuantas; i++){
      const e = brasas[i];
      e.y -= e.v * dt; e.x += Math.sin(t * 1.3 + e.f) * 18 * dt;
      if (e.y < -800){ e.y = PISO; e.x = entre(-1500, 1500); }
      if (e.z < ojo + 60) e.z += LEJOS + P;
      else if (e.z > camZ + LEJOS) e.z -= LEJOS + P;
      const d = e.z - ojo;
      if (d < 60) continue;
      const es = P / d, sx = cx + (e.x - camX) * es, sy = cy + (e.y - camY) * es;
      if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
      const titila = .6 + .4 * Math.sin(t * 9 + e.f * 7);
      g.globalAlpha = (1 - lim((d - P) / LEJOS, 0, 1)) * titila;
      const r = Math.max(1.2, e.s * es * 3.2);
      g.drawImage(BRASA, sx - r, sy - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  /* ---------- placas flotantes (solo se escribe al DOM lo que cambió) ---------- */
  function placas(t){
    const {niveles, camX, camY, camZ} = S;
    for (const n of niveles){
      const dz = n._z - camZ;          // > 0: todavía adelante
      if (dz < -P * .8 || dz > PASO * 2.6){
        if (n._vis !== false){ n.style.visibility = 'hidden'; n._vis = false; }
        continue;
      }
      if (n._vis !== true){ n.style.visibility = 'visible'; n._vis = true; }
      const lejos = lim(dz / PASO, 0, 1.6);       // 0 = de frente, para leer
      const lado = n._x > 0 ? 1 : n._x < 0 ? -1 : 0;
      const l1 = lejos < 1 ? lejos : 1;
      const flota = Math.sin(t * 1.25 + n._i * 1.7) * (5 + 16 * lejos);
      const ry = -lado * 30 * l1 + (dz < 0 ? (lado || 1) * dz / P * 30 : 0);
      const rx = 6 * l1 + Math.sin(t * .9 + n._i) * 1;
      const rz = lado * 4 * l1 + Math.sin(t * .7 + n._i * 2) * .6;
      /* de lejos vienen desde la hilera de columnas de su lado */
      const x = n._x + lado * lejos * 520 - camX, y = n._y - camY + flota + lejos * 40 + n._dy;
      const tr = 'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,' + (-dz).toFixed(1) + 'px) rotateY(' + ry.toFixed(2) + 'deg) rotateX(' + rx.toFixed(2) + 'deg) rotateZ(' + rz.toFixed(2) + 'deg)';
      if (tr !== n._t){ n.style.transform = tr; n._t = tr; }
      const op = lim(dz < 0 ? 1 + dz / (P * .55) : 1 - lim((dz - PASO * 1.1) / (PASO * 1.4), 0, 1), 0, 1).toFixed(2);
      if (op !== n._o){ n.style.opacity = op; n._o = op; }
      /* el brillo de "estás acá" y la interacción, solo para la placa de frente */
      const frente = Math.abs(dz) < 380;
      if (n._frente !== frente){
        n._frente = frente;
        n.classList.toggle('de-frente', frente);
        n.style.pointerEvents = frente ? 'auto' : 'none';
      }
    }
  }

  /* ---------- calidad adaptativa ---------- */
  const medida = {suma: 0, n: 0, lentas: 0, rapidas: 0};
  function vigilar(dtMs){
    if (dtMs > 100) return;                  // pestaña en pausa o salto: no cuenta
    medida.suma += dtMs; medida.n++;
    if (medida.n < 45) return;
    const prom = medida.suma / medida.n;
    medida.suma = 0; medida.n = 0;
    if (prom > 24){ medida.lentas++; medida.rapidas = 0; }      // menos de ~40 cuadros por segundo
    else if (prom < 14){ medida.rapidas++; medida.lentas = 0; }
    else { medida.lentas = 0; medida.rapidas = 0; }
    if (medida.lentas >= 2 && calidad < CALIDADES.length - 1){
      calidad++; medida.lentas = 0; ls.set('tn-inf-q', calidad); if (S) ajustarCanvas();
    } else if (medida.rapidas >= 6 && calidad > 0 && !S.subio){
      calidad--; S.subio = true; medida.rapidas = 0; ls.set('tn-inf-q', calidad); if (S) ajustarCanvas(); // sube una sola vez por visita
    }
  }

  /* ---------- bucle ---------- */
  let antes = performance.now(), scrollAntes = scrollY, ultimoScroll = 0;
  addEventListener('scroll', () => { ultimoScroll = performance.now(); }, {passive: true});
  function cuadro(ahora){
    requestAnimationFrame(cuadro);
    if (!montar() || document.hidden){ antes = ahora; return; }
    const dtMs = ahora - antes;
    const dt = Math.min(.05, dtMs / 1000); antes = ahora;
    const t = ahora / 1000, n = S.niveles.length;

    /* scroll -> posición en el pasillo, con una pausa en cada nivel para leer */
    const seg = SEG * S.H;
    const p = lim((scrollY - S.top) / seg, 0, n - 1);
    const i = Math.min(n - 2, Math.floor(p)), f = p - i;
    const viaje = suave(lim((f - .3) / .7, 0, 1));
    const A = S.niveles[i], B = S.niveles[Math.min(n - 1, i + 1)];
    const objZ = A._z + (B._z - A._z) * viaje;
    const objX = A._x + (B._x - A._x) * viaje + raton.x * 46;
    /* pasos: la cámara sube y baja apenas al caminar */
    const objY = A._y + (B._y - A._y) * viaje + raton.y * 26 - Math.abs(Math.sin(viaje * Math.PI * 3)) * 14;
    const k = Math.min(1, dt * 5.5);
    const xAntes = S.camX, zAntes = S.camZ;
    S.camZ += (objZ - S.camZ) * k;
    S.camX += (objX - S.camX) * k;
    S.camY += (objY - S.camY) * k;
    S.vx += ((S.camX - xAntes) / Math.max(dt, .001) - S.vx) * .1;
    const vel = scrollY - scrollAntes; scrollAntes = scrollY;
    const objRoll = lim(-S.vx * .003, -2, 2) + Math.sin(t * .6) * .2 + lim(vel * .006, -.6, .6);
    S.roll += (objRoll - S.roll) * Math.min(1, dt * 4);
    if (Math.abs(S.roll - S._roll) > .02){
      S._roll = S.roll;
      S.camara.style.transform = 'rotate(' + S.roll.toFixed(2) + 'deg) scale(1.05)';
    }

    /* quieto (sin scroll, sin mouse, cámara asentada): el fondo va a medio ritmo */
    const quieto = Math.abs(S.camZ - zAntes) < .3 && ahora - ultimoScroll > 1500 && ahora - ultimoMov > 1500;
    S.cuadro++;
    if (!quieto || S.cuadro % 2 === 0) dibujar(t, quieto ? dt * 2 : dt);
    placas(t);
    if (!quieto) vigilar(dtMs);

    /* recorrido: el HUD, la sonda del menú lateral y el nivel actual */
    const prog = lim(S.camZ / ((n - 1) * PASO), 0, 1);
    if (S.sonda && Math.abs(prog - S._prof) > .002){
      S._prof = prog;
      S.sonda.style.setProperty('--prof', prog.toFixed(3)); // en la sonda, no en la raíz: no recalcula toda la página
    }
    const metros = Math.round((1 - prog) * 666);
    if (metros !== S._m){
      S._m = metros;
      const txt = String(metros).padStart(3, '0') + ' m';
      if (S.hudProf) S.hudProf.textContent = txt;
      if (S.sondaM) S.sondaM.textContent = txt;
    }
    const actual = Math.round(S.camZ / PASO);
    if (actual !== S.actual){
      S.actual = actual;
      const nv = S.niveles[actual];
      if (S.hudNivel && nv) S.hudNivel.textContent = nv.getAttribute('data-nombre') || '';
      document.dispatchEvent(new CustomEvent('tn-nivel', {detail: {i: actual, rubro: nv ? nv.getAttribute('data-rubro') || '' : ''}}));
    }
  }
  requestAnimationFrame(cuadro);

  window.TN_INFIERNO = {ir, calidad: () => calidad};
})();
