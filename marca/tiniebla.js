/* Capa Tiniebla: saludo en la consola, modo dios (código Konami) y modo "adentro del sitio". */
(function(){
  const yo = document.currentScript;
  /* Abierta dentro del marco de la portada: sin barra del pie ni grano (ya los pone la portada),
     y los links a otros sitios (GitHub, descargas externas) se abren en una pestaña nueva. */
  let embebida = false;
  try { embebida = window.top !== window && window.top.location.origin === location.origin; } catch (e) {}
  if (embebida){
    document.documentElement.classList.add('tn-embebida');
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin){ a.target = '_blank'; a.rel = 'noopener'; }
    }, true);
  }

  try {
    console.log('%c TINIEBLA STUDIO %c \\m/ ',
      'background:#C61F2B;color:#F2EDE4;font:700 14px monospace;padding:4px 2px',
      'background:#0B0A0D;color:#7CFF6B;font:700 14px monospace;padding:4px 2px');
    console.log('%c// Hola, colega. Si llegaste hasta acá, probá ↑ ↑ ↓ ↓ ← → ← → B A\n// El código: https://github.com/elulikk', 'color:#A59DAA;font:12px monospace');
  } catch (e) {}

  const codigo = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let pos = 0, aviso = null, timer = 0;
  addEventListener('keydown', e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = k === codigo[pos] ? pos + 1 : (k === codigo[0] ? 1 : 0);
    if (pos < codigo.length) return;
    pos = 0;
    if (!aviso){
      aviso = document.createElement('div');
      aviso.className = 'tn-aviso';
      aviso.setAttribute('role', 'status');
      aviso.innerHTML = 'Modo dios<small>+30 VIDAS · \\m/</small>';
      document.documentElement.appendChild(aviso); // fuera del body, que tiembla (y un transform rompe position:fixed)
    }
    const raiz = document.documentElement;
    raiz.classList.remove('tn-dios'); void raiz.offsetWidth; raiz.classList.add('tn-dios');
    clearTimeout(timer); timer = setTimeout(() => raiz.classList.remove('tn-dios'), 2200);
  });

  /* Modo pro (intro + efectos al pasar el mouse): solo en compus potentes.
     En celular, tablet o compu floja no se descarga nada y el sitio queda como siempre.
     Para probar: ?fx=on fuerza el modo pro, ?fx=off lo apaga, ?fx=auto vuelve a detectar. */
  const ls = {
    get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v){ try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  };
  const pedido = new URLSearchParams(location.search).get('fx');
  if (pedido === 'on' || pedido === 'off') ls.set('tn-fx-forzar', pedido);
  if (pedido === 'auto') { ls.set('tn-fx-forzar', null); ls.set('tn-fx', null); }
  const forzar = ls.get('tn-fx-forzar');
  const mm = q => matchMedia(q).matches;
  const potente = () => {
    if (!mm('(hover: hover) and (pointer: fine) and (min-width: 1024px)')) return false; // celular / tablet
    if (mm('(prefers-reduced-motion: reduce)')) return false;
    if (navigator.connection && navigator.connection.saveData) return false;
    if ((navigator.hardwareConcurrency || 0) < 8) return false;
    if (navigator.deviceMemory && navigator.deviceMemory < 8) return false;
    const medido = ls.get('tn-fx'); // "si", o "no:<fecha>" si la última prueba de fluidez falló
    if (medido && medido.startsWith('no:') && Date.now() - Number(medido.slice(3)) < 7 * 864e5) return false;
    return true;
  };
  if (forzar !== 'off' && (forzar === 'on' || potente())) {
    const base = (yo && yo.src || '').replace(/tiniebla\.js[^/]*$/, '');
    let intro = false;
    if (!embebida) {
      const clave = 'tn-intro:' + location.pathname;
      try { intro = !document.documentElement.hasAttribute('data-sin-intro') && !sessionStorage.getItem(clave); sessionStorage.setItem(clave, '1'); } catch (e) {}
    }
    let tapa = null;
    if (intro) { // pantalla negra al instante; fx.js arranca la intro encima
      tapa = document.createElement('div');
      tapa.className = 'tn-fx-tapa';
      tapa.setAttribute('aria-hidden', 'true');
      tapa.style.cssText = 'position:fixed;inset:0;background:#0B0A0D;z-index:2147483000';
      document.documentElement.appendChild(tapa);
      setTimeout(() => { if (tapa.isConnected && !tapa.dataset.viva) tapa.remove(); }, 2500);
    }
    window.TN_FX = { base, intro, tapa, embebida, forzado: forzar === 'on', ls };
    const s = document.createElement('script');
    s.src = base + 'fx.js';
    s.onerror = () => { if (tapa) tapa.remove(); };
    document.head.appendChild(s);
  }
})();
