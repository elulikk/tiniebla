/* Subpáginas de funciones de MAGNETO: aparición al hacer scroll y visor de capturas. */
(function(){
  /* ---------- Aparición ---------- */
  const elementos = document.querySelectorAll('.revelar');
  if ('IntersectionObserver' in window){
    const obs = new IntersectionObserver(entradas => {
      entradas.forEach(en => { if (en.isIntersecting){ en.target.classList.add('visto'); obs.unobserve(en.target); } });
    }, {threshold:.12, rootMargin:'0px 0px -40px 0px'});
    elementos.forEach((el, i) => { el.style.transitionDelay = (i % 3) * 70 + 'ms'; obs.observe(el); });
  } else elementos.forEach(el => el.classList.add('visto'));

  /* ---------- Visor: primer plano o pantalla completa ---------- */
  const visor = document.getElementById('visor'), visorImg = visor.querySelector('img');
  function abrir(src, alt){ visorImg.src = src; visorImg.alt = alt || ''; visor.classList.add('abierto'); }
  document.querySelectorAll('[data-grande]').forEach(el => el.addEventListener('click', e => {
    e.stopPropagation();
    const im = el.querySelector('img:last-of-type');
    abrir(el.dataset.grande, im ? im.alt : '');
  }));
  visor.addEventListener('click', () => visor.classList.remove('abierto'));
  addEventListener('keydown', e => { if (e.key === 'Escape') visor.classList.remove('abierto'); });
})();
