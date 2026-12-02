/* Capa Tiniebla: saludo en la consola y el modo dios (código Konami). */
(function(){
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
})();
