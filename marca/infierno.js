/* Descenso al infierno: la portada como un menú 3D a lo Swift 3D / Flash.
   Scrollear no baja la página: mueve una cámara por una caverna de lava y los menúes
   de cada rubro vienen flotando, colgados de cadenas, hasta quedar de frente.
   El fondo (rocas, portales de pinchos, brasas) se dibuja en un canvas con la misma
   proyección que la perspectiva CSS de las placas, así todo vive en el mismo mundo.
   Sin dependencias. Se carga antes que la página: si no está (o hay "reducir movimiento"),
   la portada queda plana como siempre.

   Rendimiento:
   - La geometría es fija: normales, iluminación y colores se calculan una sola vez.
   - Cada cuadro no crea objetos: buffers reutilizados y colores cacheados como texto.
   - Solo se recorren las figuras dentro del tramo visible (orden por profundidad + búsqueda binaria).
   - Piso en pocos trazos agrupados, brasas como sprite pre-dibujado.
   - Calidad adaptativa: si los cuadros tardan, baja la resolución del canvas y la cantidad de brasas
     (y se acuerda para la próxima visita). Quieto, el fondo se redibuja a medio ritmo.
   - Al DOM solo se escribe lo que cambió. */
(function(){
  'use strict';
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!(window.CSS && CSS.supports && CSS.supports('transform-style', 'preserve-3d'))) return;

  const P = 900;          // perspectiva en px (la misma que usa el CSS)
  const PASO = 1900;      // distancia entre niveles
  const SEG = 1.35;       // pantallas de scroll por nivel
  const PISO = 470, TECHO = -600;
  const LEJOS = 7000;
  const CERCA = 40;
  const celu = !matchMedia('(hover: hover) and (pointer: fine)').matches;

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
    if (celu) return 2;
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
  /* ref: punto opcional por cara para orientar la normal hacia afuera (los anillos no son convexos) */
  function malla(v, f, c, brillo, ref){
    const n = v.length;
    return {v, f, c, brillo: brillo || 0, ref,
      cen: [0, 1, 2].map(k => v.reduce((s, p) => s + p[k], 0) / n)};
  }
  function columna(x, z, r, lados){
    const v = [], f = [], anillos = 5;
    for (let a = 0; a <= anillos; a++){
      const y = TECHO - 200 + (PISO - TECHO + 200) * a / anillos;
      const rr = r * (a === 0 || a === anillos ? 1.45 : entre(.75, 1.1));
      for (let i = 0; i < lados; i++){
        const ang = i / lados * Math.PI * 2 + a * .35;
        v.push([x + Math.cos(ang) * rr * entre(.85, 1.15), y, z + Math.sin(ang) * rr * entre(.85, 1.15)]);
      }
    }
    const ref = [];
    for (let a = 0; a < anillos; a++) for (let i = 0; i < lados; i++){
      const j = (i + 1) % lados;
      f.push([a * lados + i, a * lados + j, (a + 1) * lados + j, (a + 1) * lados + i]);
      ref.push([x, TECHO - 200 + (PISO - TECHO + 200) * (a + .5) / anillos, z]); // el eje, a la altura de la cara
    }
    return malla(v, f, [52, 24, 28], 0, ref);
  }
  function punta(x, z, r, largo, desdePiso){
    const y0 = desdePiso ? PISO : TECHO, tip = desdePiso ? PISO - largo : TECHO + largo;
    const v = [[x - r, y0, z - r], [x + r, y0, z - r], [x + r, y0, z + r], [x - r, y0, z + r],
      [x + entre(-r, r) * .5, tip, z + entre(-r, r) * .5]];
    return malla(v, [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], desdePiso ? [70, 26, 28] : [44, 20, 26]);
  }
  /* Portal: anillo de pinchos que apuntan al centro. Se atraviesa entre nivel y nivel. */
  function portal(cx, cy, z, R, n){
    const out = [];
    for (let i = 0; i < n; i++){
      const a = i / n * Math.PI * 2 + .2, da = Math.PI / n * .85, largo = entre(.2, .42) * R, t = entre(30, 60);
      const p = ang => [cx + Math.cos(ang) * R, cy + Math.sin(ang) * R * .78];
      const p1 = p(a - da), p2 = p(a + da);
      const tip = [cx + Math.cos(a) * (R - largo), cy + Math.sin(a) * (R - largo) * .78];
      const v = [[p1[0], p1[1], z - t], [p2[0], p2[1], z - t], [p2[0], p2[1], z + t], [p1[0], p1[1], z + t], [tip[0], tip[1], z]];
      out.push(malla(v, [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]], [150, 22, 32], .18));
    }
    /* el aro de roca que sostiene los pinchos */
    const v = [], f = [], ref = [], m = n * 2;
    for (let i = 0; i < m; i++){
      const a = i / m * Math.PI * 2;
      for (const [rr, dz] of [[R * 1.18, -50], [R * 1.18, 50], [R * .98, 50], [R * .98, -50]])
        v.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .78, z + dz]);
    }
    for (let i = 0; i < m; i++){
      const a = i * 4, b = ((i + 1) % m) * 4, am = (i + .5) / m * Math.PI * 2;
      const centro = [cx + Math.cos(am) * R * 1.08, cy + Math.sin(am) * R * 1.08 * .78, z];
      for (let k = 0; k < 4; k++){ f.push([a + k, a + (k + 1) % 4, b + (k + 1) % 4, b + k]); ref.push(centro); }
    }
    out.push(malla(v, f, [40, 16, 20], 0, ref));
    return out;
  }

  /* Pasa las mallas a una forma lista para dibujar: todo lo que no depende de la cámara, precalculado */
  function compilar(mallas){
    let maxV = 0;
    const lista = mallas.map(m => {
      const nv = m.v.length;
      maxV = Math.max(maxV, nv);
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
        /* luz de lava desde abajo + un contraluz desde adelante: ambas fijas porque la cámara no rota */
        const lava = Math.max(0, ny * .95 + nz * -.15);
        const frente = Math.max(0, -nz);
        /* los 3 escalones del sombreado plano (como el render vectorial de Swift 3D), sin niebla */
        const base = [0, 1, 2].map(s => {
          const esc = s === 2 ? 1 : s === 1 ? .6 : .25;
          return [
            m.c[0] * (.55 + .5 * frente) + 255 * esc * .55 + 255 * m.brillo * frente,
            m.c[1] * (.55 + .5 * frente) + 85 * esc * .55 + 40 * m.brillo * frente,
            m.c[2] * (.55 + .5 * frente) + 30 * esc * .55 + 50 * m.brillo * frente];
        });
        return {i: Int16Array.from(f), cx, cy, cz, nx, ny, nz, lava, base, cache: new Array(3 * NIEBLAS)};
      });
      return {v, nv, caras, zmin, zmax};
    });
    lista.sort((a, b) => a.zmin - b.zmin);
    const nCaras = lista.reduce((s, m) => s + m.caras.length, 0);
    return {lista, zmins: Float64Array.from(lista.map(m => m.zmin)),
      maxZext: lista.reduce((s, m) => Math.max(s, m.zmax - m.zmin), 0),
      /* buffers reutilizados en cada cuadro */
      px: new Float32Array(maxV), py: new Float32Array(maxV), pd: new Float32Array(maxV),
      cara: new Array(nCaras), prof: new Float32Array(nCaras), orden: new Int32Array(nCaras),
      pts: new Float32Array(nCaras * 8), npts: new Uint8Array(nCaras)};
  }
  const NIEBLAS = 16;
  function colorCara(c, escalon, niebla){
    const k = escalon * NIEBLAS + niebla;
    let s = c.cache[k];
    if (s) return s;
    const b = c.base[escalon], f = niebla / (NIEBLAS - 1);
    s = 'rgb(' + (lim(b[0] + (28 - b[0]) * f, 0, 255) | 0) + ',' + (lim(b[1] + (4 - b[1]) * f, 0, 255) | 0) + ',' + (lim(b[2] + (8 - b[2]) * f, 0, 255) | 0) + ')';
    return (c.cache[k] = s);
  }
  const CONTORNO = Array.from({length: NIEBLAS}, (_, i) => 'rgba(0,0,0,' + (.85 * (1 - i / (NIEBLAS - 1))).toFixed(3) + ')');

  /* Brasa: un sprite con el brillo ya dibujado; dibujarla es un drawImage */
  const SPRITE = (function(){
    const c = document.createElement('canvas'); c.width = c.height = 48;
    const g = c.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(.12, 'rgba(255,190,110,.95)');
    gr.addColorStop(.3, 'rgba(255,120,40,.35)'); gr.addColorStop(1, 'rgba(255,70,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
    return c;
  })();

  function generar(niveles){
    semilla = 666;
    const mallas = [], fin = (niveles.length - 1) * PASO + LEJOS;
    for (let z = -400; z < fin; z += entre(520, 760)){
      for (const lado of [-1, 1]){
        if (rnd() < .82) mallas.push(columna(lado * entre(1100, 1500), z + entre(-120, 120), entre(80, 150), celu ? 5 : 6));
      }
    }
    const nPunta = celu ? .55 : 1;
    for (let z = -200; z < fin; z += entre(200, 330) / nPunta){
      mallas.push(punta(entre(-1300, 1300), z, entre(40, 90), entre(140, 380), false));
      if (rnd() < .6) mallas.push(punta(entre(-1300, 1300) * (rnd() < .5 ? 1 : .6), z + 90, entre(50, 110), entre(90, 260), true));
    }
    for (let i = 0; i < niveles.length - 1; i++){
      const a = niveles[i], b = niveles[i + 1];
      mallas.push(...portal((a._x + b._x) / 2, (a._y + b._y) / 2, a._z + PASO * .6, celu ? 900 : 1150, celu ? 11 : 15));
    }
    const brasas = [];
    for (let i = 0; i < (celu ? 70 : 160); i++) brasas.push({
      x: entre(-1600, 1600), y: entre(TECHO, PISO), z: entre(-P, LEJOS), v: entre(40, 140), s: entre(1.5, 4.5), f: entre(0, 6.28)
    });
    return {geo: compilar(mallas), brasas};
  }

  /* ---------- montaje ---------- */
  function montar(){
    const d = document.querySelector('.descenso');
    if (!d){ S = null; return null; }
    if (S && S.d === d) return S;
    const esc = d.querySelector('.escenario'), cv = d.querySelector('.infierno-fondo');
    const niveles = Array.prototype.slice.call(d.querySelectorAll('.nivel'));
    niveles.forEach((n, i) => {
      n._i = i;
      n._z = i * PASO;
      n._x = i === 0 ? 0 : (i % 2 ? 1 : -1);
      n._y = i === 0 ? 0 : (i % 2 ? -40 : 40);
      n._t = ''; n._o = ''; n._vis = null; n._frente = null;
    });
    d.querySelector('.mundo').style.perspective = P + 'px';
    S = {d, esc, cv, g: cv.getContext('2d', {alpha: false}), camara: d.querySelector('.camara'),
      hudProf: d.querySelector('.hud-prof'), hudNivel: d.querySelector('.hud-nivel'),
      sonda: document.getElementById('sonda'), sondaM: document.getElementById('sonda-m'),
      niveles, camZ: 0, camX: 0, camY: 0, roll: 0, vx: 0, actual: -1, W: 0, H: 0, top: 0,
      _roll: NaN, _prof: NaN, _m: NaN, cuadro: 0, fondoCache: null};
    medir();
    S.mundo = generar(niveles);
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
    /* separación lateral de las placas según el ancho disponible */
    const sep = Math.min(280, S.W * .14);
    S.niveles.forEach((n, i) => { if (i) n._x = (i % 2 ? 1 : -1) * sep; });
    S.d.style.height = Math.round((S.niveles.length - 1) * SEG * S.H + S.H) + 'px';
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

  /* Volar a un nivel (lo usan la sonda del menú lateral, el HUD y el foco del teclado) */
  function ir(i, modo){
    if (!S) return;
    i = lim(i, 0, S.niveles.length - 1);
    window.scrollTo({top: S.top + i * SEG * S.H + .12 * SEG * S.H * (i ? 1 : 0), behavior: modo || 'smooth'});
  }

  /* ---------- fondo ---------- */
  /* Degradés del cielo y del piso: dependen solo del horizonte; se rehacen si se mueve más de 2 px */
  /* Cielo + resplandor + piso pre-pintados en un canvas aparte: cada cuadro es un solo drawImage */
  function fondoEstatico(W, H, cx, hy){
    const fc = S.fondoCache;
    if (fc && Math.abs(fc.hy - hy) < 2 && Math.abs(fc.cx - cx) < 2) return fc;
    const lienzo = (fc && fc.lienzo) || document.createElement('canvas');
    const dpr = S.dpr;
    lienzo.width = Math.max(1, Math.round(W * dpr)); lienzo.height = Math.max(1, Math.round(H * dpr));
    const g = lienzo.getContext('2d', {alpha: false});
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const radial = g.createRadialGradient(cx, hy, 10, cx, hy, Math.max(W, H) * .75);
    radial.addColorStop(0, 'rgba(255,90,30,.38)'); radial.addColorStop(.35, 'rgba(198,31,43,.16)'); radial.addColorStop(1, 'rgba(0,0,0,0)');
    const cielo = g.createRadialGradient(cx, H * .58, 0, cx, H * .58, Math.max(W, H) * .9);
    cielo.addColorStop(0, '#2b0608'); cielo.addColorStop(.42, '#14040a'); cielo.addColorStop(.78, '#08050b'); cielo.addColorStop(1, '#08050b');
    const piso = g.createLinearGradient(0, hy, 0, H);
    piso.addColorStop(0, 'rgba(60,8,10,0)'); piso.addColorStop(.35, 'rgba(26,6,8,.9)'); piso.addColorStop(1, 'rgba(20,5,7,.95)');
    g.fillStyle = cielo; g.fillRect(0, 0, W, H);
    g.fillStyle = radial; g.fillRect(0, 0, W, H);
    g.fillStyle = piso; g.fillRect(0, hy, W, H - hy);
    return (S.fondoCache = {hy, cx, lienzo});
  }
  const VETAS = 4; // grupos de niebla para el piso
  const vetaAlfa = Array.from({length: VETAS}, (_, i) => 1 - (i + .5) / VETAS);

  function dibujar(t, dt){
    const {g, W, H, camX, camY, camZ, dpr} = S;
    const geo = S.mundo.geo;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = W / 2, cy = H / 2;
    const ojo = camZ - P;   // la cámara está a P detrás del plano de las placas

    /* cielo + resplandor de lava en el horizonte + piso (canvas opaco: no hace falta limpiar) */
    const hy = cy + (PISO - camY) * P / (P + LEJOS);
    const fe = fondoEstatico(W, H, cx, hy);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(fe.lienzo, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    /* grietas de lava: líneas transversales agrupadas por niebla, en 2 pasadas (brillo + núcleo) */
    const pulso = .75 + .25 * Math.sin(t * 2.1);
    const paso = 300, z0 = Math.ceil((camZ - P + 80) / paso) * paso;
    g.lineCap = 'butt';
    for (let pasada = 0; pasada < 2; pasada++){
      for (let veta = 0; veta < VETAS; veta++){
        g.beginPath();
        let alguna = false;
        for (let k = 0; k < 24; k++){
          const z = z0 + k * paso, d = z - ojo;
          if (d < 60) continue;
          const nb = lim((d - P) / LEJOS, 0, .999);
          if ((nb * VETAS | 0) !== veta) continue;
          const e = P / d, y = cy + (PISO - camY) * e;
          g.moveTo(cx + (-2600 - camX) * e, y); g.lineTo(cx + (2600 - camX) * e, y);
          alguna = true;
        }
        if (!alguna) continue;
        const a = vetaAlfa[veta];
        if (pasada === 0){ g.strokeStyle = 'rgba(255,' + (80 + 40 * pulso | 0) + ',30,' + (.10 * a).toFixed(3) + ')'; g.lineWidth = 4 * a + 1.5; }
        else { g.strokeStyle = 'rgba(255,' + (120 + 60 * pulso | 0) + ',50,' + (.45 * a * pulso).toFixed(3) + ')'; g.lineWidth = Math.max(.6, 1.5 * a); }
        g.stroke();
      }
    }
    /* líneas hacia el fondo: 3 tramos de brillo decreciente, un trazo por tramo */
    const tramos = [[P - 20 + 80, P + 900, .4], [P + 900, P + 2600, .22], [P + 2600, P + LEJOS, .08]];
    g.lineWidth = 1.4;
    for (const [d1, d2, al] of tramos){
      g.beginPath();
      const e1 = P / d1, e2 = P / d2, y1 = cy + (PISO - camY) * e1, y2 = cy + (PISO - camY) * e2;
      for (let x = -2600; x <= 2600; x += 325){
        g.moveTo(cx + (x - camX) * e1, y1); g.lineTo(cx + (x - camX) * e2, y2);
      }
      g.strokeStyle = 'rgba(255,110,40,' + (al * pulso).toFixed(3) + ')';
      g.stroke();
    }

    /* polígonos visibles: búsqueda binaria del primer objeto dentro del tramo */
    const {lista, zmins, px, py, pd, cara, prof, orden, pts, npts} = geo;
    const zDesde = ojo + CERCA - geo.maxZext - 10, zHasta = camZ + LEJOS;
    let lo = 0, hi = zmins.length;
    while (lo < hi){ const mid = (lo + hi) >> 1; if (zmins[mid] < zDesde) lo = mid + 1; else hi = mid; }
    let n = 0;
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
    const ord = orden.subarray(0, n);
    ord.sort((a, b) => prof[b] - prof[a]);
    g.lineJoin = 'round';
    g.lineWidth = 1.5;
    let ultRelleno = '', ultContorno = '';   // el estado del canvas solo se toca si cambia
    for (let k = 0; k < n; k++){
      const q = ord[k], c = cara[q], o = q * 8, d = prof[q];
      const niebla = lim(((d - P * .9) / LEJOS) * NIEBLAS | 0, 0, NIEBLAS - 1);
      const luz = c.lava * pulso;
      const relleno = colorCara(c, luz > .55 ? 2 : luz > .22 ? 1 : 0, niebla);
      if (relleno !== ultRelleno){ g.fillStyle = relleno; ultRelleno = relleno; }
      g.beginPath(); g.moveTo(pts[o], pts[o + 1]);
      for (let i = 1; i < npts[q]; i++) g.lineTo(pts[o + i * 2], pts[o + i * 2 + 1]);
      g.closePath(); g.fill();
      const contorno = CONTORNO[niebla];
      if (contorno !== ultContorno){ g.strokeStyle = contorno; ultContorno = contorno; }
      g.stroke();
    }

    /* brasas que suben: sprite pre-dibujado, sumando luz */
    g.globalCompositeOperation = 'lighter';
    const brasas = S.mundo.brasas, cuantas = Math.round(brasas.length * CALIDADES[calidad].brasas);
    for (let i = 0; i < cuantas; i++){
      const e = brasas[i];
      e.y -= e.v * dt; e.x += Math.sin(t * 1.3 + e.f) * 18 * dt;
      if (e.y < TECHO){ e.y = PISO; e.x = entre(-1600, 1600); }
      if (e.z < ojo + 60) e.z += LEJOS + P;
      else if (e.z > camZ + LEJOS) e.z -= LEJOS + P;
      const d = e.z - ojo;
      if (d < 60) continue;
      const es = P / d, sx = cx + (e.x - camX) * es, sy = cy + (e.y - camY) * es;
      if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
      const titila = .6 + .4 * Math.sin(t * 9 + e.f * 7);
      g.globalAlpha = (1 - lim((d - P) / LEJOS, 0, 1)) * titila;
      const r = Math.max(1.2, e.s * es * 3.2);
      g.drawImage(SPRITE, sx - r, sy - r, r * 2, r * 2);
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
      const lado = n._x >= 0 ? 1 : -1;
      const l1 = lejos < 1 ? lejos : 1;
      const flota = Math.sin(t * 1.25 + n._i * 1.7) * (6 + 22 * lejos);
      const ry = -lado * 34 * l1 + (dz < 0 ? lado * dz / P * 30 : 0);
      const rx = 10 * l1 + Math.sin(t * .9 + n._i) * 1.2;
      const rz = lado * 6 * l1 + Math.sin(t * .7 + n._i * 2) * .8;
      const x = n._x * (1 + lejos * 1.4) - camX, y = n._y - camY + flota + lejos * 60;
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

    /* scroll -> posición en el recorrido, con una pausa en cada nivel para leer */
    const seg = SEG * S.H;
    const p = lim((scrollY - S.top) / seg, 0, n - 1);
    const i = Math.min(n - 2, Math.floor(p)), f = p - i;
    const viaje = suave(lim((f - .3) / .7, 0, 1));
    const A = S.niveles[i], B = S.niveles[Math.min(n - 1, i + 1)];
    const objZ = A._z + (B._z - A._z) * viaje;
    const objX = A._x + (B._x - A._x) * viaje + raton.x * 46;
    const objY = A._y + (B._y - A._y) * viaje + raton.y * 30 - Math.sin(viaje * Math.PI) * 120;
    const k = Math.min(1, dt * 5.5);
    const xAntes = S.camX, zAntes = S.camZ;
    S.camZ += (objZ - S.camZ) * k;
    S.camX += (objX - S.camX) * k;
    S.camY += (objY - S.camY) * k;
    S.vx += ((S.camX - xAntes) / Math.max(dt, .001) - S.vx) * .1;
    const vel = scrollY - scrollAntes; scrollAntes = scrollY;
    const objRoll = lim(-S.vx * .004, -3, 3) + Math.sin(t * .6) * .35 + lim(vel * .01, -1, 1);
    S.roll += (objRoll - S.roll) * Math.min(1, dt * 4);
    if (Math.abs(S.roll - S._roll) > .02){
      S._roll = S.roll;
      S.camara.style.transform = 'rotate(' + S.roll.toFixed(2) + 'deg) scale(1.06)';
    }

    /* quieto (sin scroll, sin mouse, cámara asentada): el fondo va a medio ritmo */
    const quieto = Math.abs(S.camZ - zAntes) < .3 && ahora - ultimoScroll > 1500 && ahora - ultimoMov > 1500;
    S.cuadro++;
    if (!quieto || S.cuadro % 2 === 0) dibujar(t, quieto ? dt * 2 : dt);
    placas(t);
    if (!quieto) vigilar(dtMs);

    /* profundidad: el HUD, la sonda del menú lateral y el nivel actual */
    const prog = S.camZ / ((n - 1) * PASO);
    if (S.sonda && Math.abs(prog - S._prof) > .002){
      S._prof = prog;
      S.sonda.style.setProperty('--prof', prog.toFixed(3)); // en la sonda, no en la raíz: no recalcula toda la página
    }
    const metros = Math.round(prog * 666);
    if (metros !== S._m){
      S._m = metros;
      const txt = '-' + String(metros).padStart(3, '0') + ' m';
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
