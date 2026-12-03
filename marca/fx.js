/* Modo pro de Tiniebla: intro de entrada + efectos al pasar el mouse.
   Lo carga marca/tiniebla.js solo en compus potentes (nunca en celular). La intro sirve además de
   prueba de fluidez: si el navegador no llega a ~45 cuadros por segundo, se anota "no" por 7 días
   y las próximas visitas cargan el sitio normal. */
(function(){
  const FX = window.TN_FX || {};
  const raiz = document.documentElement;
  const tapa = FX.tapa;
  if (tapa) tapa.dataset.viva = '1';

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = FX.base + 'fx.css';
  const cssListo = new Promise(ok => { css.onload = () => ok(true); css.onerror = () => ok(false); setTimeout(() => ok(false), 1500); });
  document.head.appendChild(css);

  /* ---------- Prueba de fluidez ---------- */
  function medir(){
    let cuadros = 0, corriendo = true;
    const t0 = performance.now();
    const paso = () => { cuadros++; if (corriendo) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
    return () => {
      corriendo = false;
      const seg = (performance.now() - t0) / 1000;
      return { fps: seg > 0 ? cuadros / seg : 0, seg };
    };
  }
  function juzgar(r){
    FX.medicion = r; // para inspeccionar desde la consola: TN_FX.medicion
    // Sin datos confiables (pestaña oculta, ventana tapada o el navegador frenando la página): no castigar.
    // Una compu floja de verdad da 20-40 fps; menos de 10 es casi siempre el navegador ahorrando.
    if (document.hidden || r.seg < 0.4 || r.fps < 10) return true;
    const ok = FX.forzado || r.fps >= 45;
    if (!FX.forzado) FX.ls.set('tn-fx', ok ? 'si' : 'no:' + Date.now());
    return ok;
  }

  /* ---------- Intro de entrada ---------- */
  const espera = ms => new Promise(ok => setTimeout(ok, ms));
  async function intro(){
    if (!(await cssListo)) { tapa.remove(); return pruebaSilenciosa(); }
    const ruta = location.pathname.replace(/^\/(tiniebla\/)?/, '').replace(/index\.html$/, '').replace(/\/$/, '');
    const portada = !ruta;
    const h1 = document.querySelector('h1');
    const titulo = portada ? 'Tiniebla Studio' : ((h1 && h1.textContent.trim()) || document.title.split(/[—|·-]/)[0].trim());
    const cmd = portada ? './tiniebla --start' : 'cd ~/' + ruta;

    tapa.className = 'tn-fx-tapa tn-fx-intro' + (portada ? ' es-portada' : '');
    tapa.removeAttribute('style');
    tapa.innerHTML =
      '<div class="tn-fx-tubo">' +
        (portada ? '<img class="tn-fx-perra" src="' + FX.base + 'perra-oscuro.svg" alt="" width="180" height="184">' : '') +
        '<b class="tn-fx-titulo" data-t=""></b>' +
        '<p class="tn-fx-cmd"><span class="tn-fx-user">tiniebla@studio</span>:<i>~</i>$ <span class="tn-fx-tipeo"></span><span class="tn-fx-cur"></span></p>' +
      '</div>';
    const $titulo = tapa.querySelector('.tn-fx-titulo');
    $titulo.textContent = titulo; $titulo.dataset.t = titulo;
    const $tipeo = tapa.querySelector('.tn-fx-tipeo');

    let saltar = false, salir;
    const corte = new Promise(ok => { salir = ok; });
    const alSaltar = () => { saltar = true; salir(); };
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, alSaltar, { once: true, passive: true }));
    const o = p => Promise.race([p, corte]);

    const fin = medir();
    tapa.classList.add('prende');                           // la línea del tubo se abre
    await o(espera(380));
    if (!saltar) { tapa.classList.add('glitch'); await o(espera(portada ? 260 : 120)); }
    for (const c of cmd) { if (saltar) break; $tipeo.textContent += c; await o(espera(portada ? 34 : 26)); }
    $tipeo.textContent = cmd;
    if (!saltar) await o(espera(portada ? 420 : 240));
    const fluido = juzgar(fin());

    tapa.classList.add('sale');
    await espera(saltar ? 160 : 420);
    tapa.remove();
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => removeEventListener(ev, alSaltar));
    return fluido;
  }

  async function pruebaSilenciosa(){
    if (FX.forzado || FX.ls.get('tn-fx') === 'si') return true;
    await espera(300);
    const fin = medir();
    await espera(600);
    return juzgar(fin());
  }

  /* ---------- Efectos al pasar el mouse ---------- */
  // [dónde se detecta el mouse, qué se inclina (null = el mismo), inclinación máxima en grados]
  const BLANCOS = [
    ['.fila', '.mini', 6],
    ['.portada-prod', null, 4],
    ['.card', null, 7],
    ['.shot', null, 4],
    ['.phone', null, 6],
    ['.figs img', null, 3.5],
  ];
  const SEL = BLANCOS.map(b => b[0]).join(',');

  function hover(){
    raiz.classList.add('tn-fx');
    let actual = null, cuadro = 0, ultimo = null;

    function soltar(){
      if (!actual) return;
      actual.el.classList.remove('tn-fx-on');
      actual.el.style.removeProperty('--fx-rx');
      actual.el.style.removeProperty('--fx-ry');
      actual = null;
    }
    function aplicar(){
      cuadro = 0;
      const e = ultimo;
      const zona = e.target.closest && e.target.closest(SEL);
      if (!zona) { soltar(); return; }
      if (!actual || actual.zona !== zona) {
        soltar();
        const b = BLANCOS.find(b => zona.matches(b[0]));
        const el = b[1] ? zona.querySelector(b[1]) : zona;
        if (!el) return;
        if (!el.dataset.fx) {
          el.dataset.fx = '1';
          if (el.tagName !== 'IMG') {
            if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
            const brillo = document.createElement('span');
            brillo.className = 'tn-fx-brillo';
            brillo.setAttribute('aria-hidden', 'true');
            el.appendChild(brillo);
          }
        }
        actual = { zona, el, max: b[2] };
        el.classList.add('tn-fx-on');
      }
      const pos = el => {
        const r = el.getBoundingClientRect();
        return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
                Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
      };
      const [x, y] = pos(actual.zona);               // inclinación según la zona entera
      const [bx, by] = pos(actual.el);               // brillo según el elemento que se inclina
      const s = actual.el.style;
      s.setProperty('--fx-ry', ((x - .5) * 2 * actual.max).toFixed(2) + 'deg');
      s.setProperty('--fx-rx', ((.5 - y) * 2 * actual.max).toFixed(2) + 'deg');
      s.setProperty('--fx-x', (bx * 100).toFixed(1) + '%');
      s.setProperty('--fx-y', (by * 100).toFixed(1) + '%');
    }
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      ultimo = e;
      if (!cuadro) cuadro = requestAnimationFrame(aplicar);
    }, { passive: true });
    document.addEventListener('pointerleave', soltar);
    addEventListener('blur', soltar);
  }

  (async () => {
    const fluido = (FX.intro && tapa) ? await intro() : await pruebaSilenciosa();
    if (fluido) hover();
  })();
})();
