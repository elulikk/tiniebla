/* Descenso al infierno: la portada como un menú 3D a lo Swift 3D / Flash.
   Scrollear no baja la página: mueve una cámara por una caverna de lava y los menúes
   de cada rubro vienen flotando, colgados de cadenas, hasta quedar de frente.
   El fondo (rocas, portales de pinchos, brasas) se dibuja en un canvas con la misma
   proyección que la perspectiva CSS de las placas, así todo vive en el mismo mundo.
   Sin dependencias. Se carga antes que la página: si no está (o hay "reducir movimiento"),
   la portada queda plana como siempre. */
(function(){
  'use strict';
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!(window.CSS && CSS.supports && CSS.supports('transform-style', 'preserve-3d'))) return;

  const P = 900;          // perspectiva en px (la misma que usa el CSS)
  const PASO = 1900;      // distancia entre niveles
  const SEG = 1.35;       // pantallas de scroll por nivel
  const PISO = 470, TECHO = -600;
  const LEJOS = 7000;
  const celu = !matchMedia('(hover: hover) and (pointer: fine)').matches;

  let S = null;           // escena montada
  const raton = {x: 0, y: 0};
  addEventListener('pointermove', e => {
    raton.x = e.clientX / innerWidth * 2 - 1;
    raton.y = e.clientY / innerHeight * 2 - 1;
  }, {passive: true});

  let semilla = 666;
  const rnd = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
  const entre = (a, b) => a + (b - a) * rnd();
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ---------- mallas (coordenadas de mundo en px, y hacia abajo) ---------- */
  function malla(v, f, c, brillo){
    const n = v.length;
    return {v, f, c, brillo: brillo || 0, cen: [0, 1, 2].map(k => v.reduce((s, p) => s + p[k], 0) / n)};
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
    for (let a = 0; a < anillos; a++) for (let i = 0; i < lados; i++){
      const j = (i + 1) % lados;
      f.push([a * lados + i, a * lados + j, (a + 1) * lados + j, (a + 1) * lados + i]);
    }
    return malla(v, f, [52, 24, 28]);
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
    const v = [], f = [], m = n * 2;
    for (let i = 0; i < m; i++){
      const a = i / m * Math.PI * 2;
      for (const [rr, dz] of [[R * 1.18, -50], [R * 1.18, 50], [R * .98, 50], [R * .98, -50]])
        v.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .78, z + dz]);
    }
    for (let i = 0; i < m; i++){
      const a = i * 4, b = ((i + 1) % m) * 4;
      for (let k = 0; k < 4; k++) f.push([a + k, a + (k + 1) % 4, b + (k + 1) % 4, b + k]);
    }
    out.push(malla(v, f, [40, 16, 20]));
    return out;
  }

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
    return {mallas, brasas};
  }

  /* ---------- montaje ---------- */
  function montar(){
    const d = document.querySelector('.descenso');
    if (!d){
      if (S){ S = null; document.documentElement.style.removeProperty('--prof'); }
      return null;
    }
    if (S && S.d === d) return S;
    const esc = d.querySelector('.escenario'), cv = d.querySelector('.infierno-fondo');
    const niveles = Array.prototype.slice.call(d.querySelectorAll('.nivel'));
    niveles.forEach((n, i) => {
      n._i = i;
      n._z = i * PASO;
      n._x = i === 0 ? 0 : (i % 2 ? 1 : -1);
      n._y = i === 0 ? 0 : (i % 2 ? -40 : 40);
    });
    d.querySelector('.mundo').style.perspective = P + 'px';
    S = {d, esc, cv, g: cv.getContext('2d'), camara: d.querySelector('.camara'),
      hudProf: d.querySelector('.hud-prof'), hudNivel: d.querySelector('.hud-nivel'),
      niveles, camZ: 0, camX: 0, camY: 0, roll: 0, vx: 0, actual: -1, W: 0, H: 0, top: 0, mundo: null};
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
    const dpr = Math.min(devicePixelRatio || 1, celu ? 1.25 : 1.75);
    S.cv.width = Math.round(S.W * dpr); S.cv.height = Math.round(S.H * dpr); S.dpr = dpr;
    /* separación lateral de las placas según el ancho disponible */
    const sep = Math.min(280, S.W * .14);
    S.niveles.forEach((n, i) => { if (i) n._x = (i % 2 ? 1 : -1) * sep; });
    S.d.style.height = Math.round((S.niveles.length - 1) * SEG * S.H + S.H) + 'px';
    S.top = S.d.getBoundingClientRect().top + scrollY;
  }
  addEventListener('resize', () => { if (S) medir(); });

  /* Volar a un nivel (lo usan la sonda del menú lateral, el HUD y el foco del teclado) */
  function ir(i, modo){
    if (!S) return;
    i = lim(i, 0, S.niveles.length - 1);
    window.scrollTo({top: S.top + i * SEG * S.H + .12 * SEG * S.H * (i ? 1 : 0), behavior: modo || 'smooth'});
  }

  /* ---------- fondo ---------- */
  function dibujar(t, dt){
    const {g, W, H, camX, camY, camZ, dpr} = S;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    const prof = z => P + z - camZ;
    const pr = (x, y, d) => [cx + (x - camX) * P / d, cy + (y - camY) * P / d];

    /* resplandor de lava en el horizonte */
    const hy = cy + (PISO - camY) * P / (P + LEJOS);
    let gr = g.createRadialGradient(cx, hy, 10, cx, hy, Math.max(W, H) * .75);
    gr.addColorStop(0, 'rgba(255,90,30,.38)'); gr.addColorStop(.35, 'rgba(198,31,43,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);

    /* piso: basalto con grietas de lava que respiran */
    const yPiso = pr(0, PISO, P + 60)[1];
    gr = g.createLinearGradient(0, hy, 0, Math.max(yPiso, hy + 1));
    gr.addColorStop(0, 'rgba(60,8,10,.0)'); gr.addColorStop(1, 'rgba(26,6,8,.9)');
    g.fillStyle = gr; g.fillRect(0, hy, W, H - hy);
    const pulso = .75 + .25 * Math.sin(t * 2.1);
    const paso = 300, z0 = Math.ceil((camZ - P + 80) / paso) * paso;
    g.lineCap = 'round';
    for (let k = 0; k < 24; k++){
      const z = z0 + k * paso, d = prof(z);
      if (d < 60) continue;
      const niebla = 1 - lim((d - P) / LEJOS, 0, 1);
      const a = pr(-2600, PISO, d), b = pr(2600, PISO, d);
      g.strokeStyle = `rgba(255,${80 + 40 * pulso | 0},30,${.10 * niebla})`; g.lineWidth = 5 * P / d + 1;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      g.strokeStyle = `rgba(255,${120 + 60 * pulso | 0},50,${.45 * niebla * pulso})`; g.lineWidth = Math.max(.6, 1.4 * P / d);
      g.stroke();
    }
    for (let x = -2600; x <= 2600; x += 325){
      const d1 = P - 20, d2 = P + LEJOS;
      const a = pr(x + Math.sin(x) * 40, PISO, d1 + 80), b = pr(x, PISO, d2);
      gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
      gr.addColorStop(0, `rgba(255,110,40,${.4 * pulso})`); gr.addColorStop(1, 'rgba(198,31,43,0)');
      g.strokeStyle = gr; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }

    /* polígonos: columnas, estalactitas y portales, de atrás para adelante */
    const caras = [];
    for (const m of S.mundo.mallas){
      const dc = prof(m.cen[2]);
      if (dc < -500 || dc > LEJOS + P) continue;
      const q = m.v.map(p => [p[0] - camX, p[1] - camY, prof(p[2])]);
      const mc = [m.cen[0] - camX, m.cen[1] - camY, dc];
      for (const f of m.f){
        let fuera = false;
        const pts = f.map(i => { if (q[i][2] < 40) fuera = true; return q[i]; });
        if (fuera) continue;
        const a = pts[0], b = pts[1], c = pts[2];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const fc = [0, 1, 2].map(k => pts.reduce((s, p) => s + p[k], 0) / pts.length);
        if (n[0] * (fc[0] - mc[0]) + n[1] * (fc[1] - mc[1]) + n[2] * (fc[2] - mc[2]) < 0) n = n.map(x => -x); // hacia afuera
        if (n[0] * fc[0] + n[1] * fc[1] + n[2] * fc[2] >= 0) continue; // de espaldas
        const nl = Math.hypot(n[0], n[1], n[2]) || 1;
        const ny = n[1] / nl, nz = n[2] / nl, nx = n[0] / nl;
        /* luz de lava desde abajo + un contraluz rojo desde la cámara */
        const lava = Math.max(0, ny * .95 + nz * -.15);
        const frente = Math.max(0, -nz);
        const k = lava * pulso;
        /* sombreado plano en 3 escalones, como el render vectorial de Swift 3D */
        const esc = k > .55 ? 1 : k > .22 ? .6 : .25;
        let r = m.c[0] * (.55 + .5 * frente) + 255 * esc * .55 + 255 * m.brillo * frente;
        let gg = m.c[1] * (.55 + .5 * frente) + 85 * esc * .55 + 40 * m.brillo * frente;
        let bb = m.c[2] * (.55 + .5 * frente) + 30 * esc * .55 + 50 * m.brillo * frente;
        const niebla = lim((fc[2] - P * .9) / LEJOS, 0, 1);
        r = r + (28 - r) * niebla; gg = gg + (4 - gg) * niebla; bb = bb + (8 - bb) * niebla;
        caras.push({p: pts.map(p => [cx + p[0] * P / p[2], cy + p[1] * P / p[2]]), d: fc[2],
          col: `rgb(${lim(r, 0, 255) | 0},${lim(gg, 0, 255) | 0},${lim(bb, 0, 255) | 0})`, linea: 1 - niebla});
      }
    }
    caras.sort((a, b) => b.d - a.d);
    g.lineJoin = 'round';
    for (const c of caras){
      g.fillStyle = c.col;
      g.beginPath(); g.moveTo(c.p[0][0], c.p[0][1]);
      for (let i = 1; i < c.p.length; i++) g.lineTo(c.p[i][0], c.p[i][1]);
      g.closePath(); g.fill();
      g.strokeStyle = `rgba(0,0,0,${.85 * c.linea})`; g.lineWidth = 1.5; g.stroke();
    }

    /* brasas que suben */
    g.globalCompositeOperation = 'lighter';
    for (const e of S.mundo.brasas){
      e.y -= e.v * dt; e.x += Math.sin(t * 1.3 + e.f) * 18 * dt;
      if (e.y < TECHO) { e.y = PISO; e.x = entre(-1600, 1600); }
      if (e.z < camZ - P + 60) e.z += LEJOS + P;
      else if (e.z > camZ + LEJOS) e.z -= LEJOS + P;
      const d = prof(e.z);
      if (d < 60) continue;
      const s = e.s * P / d, p = pr(e.x, e.y, d);
      if (p[0] < -10 || p[0] > W + 10 || p[1] < -10 || p[1] > H + 10) continue;
      const titila = .6 + .4 * Math.sin(t * 9 + e.f * 7);
      const a = (1 - lim((d - P) / LEJOS, 0, 1)) * titila;
      g.fillStyle = `rgba(255,${110 + 80 * titila | 0},40,${a * .25})`;
      g.beginPath(); g.arc(p[0], p[1], s * 3, 0, 6.283); g.fill();
      g.fillStyle = `rgba(255,${200 + 55 * titila | 0},140,${a})`;
      g.beginPath(); g.arc(p[0], p[1], Math.max(.6, s * .8), 0, 6.283); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  }

  /* ---------- placas flotantes ---------- */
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
      const flota = Math.sin(t * 1.25 + n._i * 1.7) * (6 + 22 * lejos);
      const ry = -lado * 34 * Math.min(1, lejos) + (dz < 0 ? lado * dz / P * 30 : 0);
      const rx = 10 * Math.min(1, lejos) + Math.sin(t * .9 + n._i) * 1.2;
      const rz = lado * 6 * Math.min(1, lejos) + Math.sin(t * .7 + n._i * 2) * .8;
      const x = n._x * (1 + lejos * 1.4) - camX, y = n._y - camY + flota + lejos * 60;
      n.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${(-dz).toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      let op = dz < 0 ? 1 + dz / (P * .55) : 1 - lim((dz - PASO * 1.1) / (PASO * 1.4), 0, 1);
      n.style.opacity = lim(op, 0, 1).toFixed(3);
      /* el brillo de "estás acá" y la interacción, solo para la placa de frente */
      const frente = Math.abs(dz) < 380;
      if (n._frente !== frente){
        n._frente = frente;
        n.classList.toggle('de-frente', frente);
        n.style.pointerEvents = frente ? 'auto' : 'none';
      }
    }
  }

  /* ---------- bucle ---------- */
  let antes = performance.now(), scrollAntes = scrollY;
  function cuadro(ahora){
    requestAnimationFrame(cuadro);
    if (!montar() || document.hidden) return;
    const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora;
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
    const xAntes = S.camX;
    S.camZ += (objZ - S.camZ) * k;
    S.camX += (objX - S.camX) * k;
    S.camY += (objY - S.camY) * k;
    S.vx += ((S.camX - xAntes) / Math.max(dt, .001) - S.vx) * .1;
    const vel = scrollY - scrollAntes; scrollAntes = scrollY;
    const objRoll = lim(-S.vx * .004, -3, 3) + Math.sin(t * .6) * .35 + lim(vel * .01, -1, 1);
    S.roll += (objRoll - S.roll) * Math.min(1, dt * 4);
    S.camara.style.transform = `rotate(${S.roll.toFixed(2)}deg) scale(1.06)`;

    dibujar(t, dt);
    placas(t);

    /* profundidad: el HUD, la sonda del menú lateral y el nivel actual */
    const prog = S.camZ / ((n - 1) * PASO);
    document.documentElement.style.setProperty('--prof', prog.toFixed(4));
    const metros = Math.round(prog * 666);
    if (metros !== S._m){
      S._m = metros;
      const txt = '-' + String(metros).padStart(3, '0') + ' m';
      if (S.hudProf) S.hudProf.textContent = txt;
      const sm = document.getElementById('sonda-m'); if (sm) sm.textContent = txt;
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

  window.TN_INFIERNO = {ir};
})();
