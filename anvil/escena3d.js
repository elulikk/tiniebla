/* ANVIL · hero en 3D: una barra olímpica cargada con discos IWF, chispas de fragua y luz de horno.
   Gira sola, sigue al mouse (o al dedo), se levanta al bajar la página y larga chispas al tocarla.
   Si no hay WebGL o la red no trae three.js, el hero queda con su fondo de siempre. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const lienzo = document.getElementById('c3d');
const hero = document.querySelector('.hero');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const chico = matchMedia('(max-width: 760px), (pointer: coarse)').matches;

const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: !chico, alpha: true, powerPreference: 'high-performance' });
render.setPixelRatio(Math.min(devicePixelRatio, chico ? 1.5 : 2));
render.outputColorSpace = THREE.SRGBColorSpace;
render.toneMapping = THREE.ACESFilmicToneMapping;
render.toneMappingExposure = 1.05;

const escena = new THREE.Scene();
escena.fog = new THREE.Fog(0x0F2340, 5, 12);
const pm = new THREE.PMREMGenerator(render);
escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;

const camara = new THREE.PerspectiveCamera(30, 2, 0.1, 50);

/* ---------- Luces: horno naranja abajo, frío azul atrás ---------- */
escena.add(new THREE.HemisphereLight(0x9fb8e0, 0x1a0d05, 0.6));
const fragua = new THREE.PointLight(0xff7a1a, 14, 6, 1.6); fragua.position.set(0, -0.9, 0.9); escena.add(fragua);
const borde = new THREE.DirectionalLight(0x6ca8ff, 2.2); borde.position.set(-2, 2, -3); escena.add(borde);
const llave = new THREE.DirectionalLight(0xffffff, 1.4); llave.position.set(2.5, 3, 4); escena.add(llave);

/* ---------- Materiales ---------- */
function moleteado(){ // la textura cruzada del agarre
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#fff'; g.lineWidth = 2;
  for (let i = -128; i < 256; i += 8){
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
    g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 3);
  return t;
}
const cromo = new THREE.MeshStandardMaterial({ color: 0xe8edf2, metalness: 1, roughness: 0.14 });
const acero = new THREE.MeshStandardMaterial({ color: 0xa6afba, metalness: 0.95, roughness: 0.42, bumpMap: moleteado(), bumpScale: 1.2 });
const hierro = new THREE.MeshStandardMaterial({ color: 0x2b3440, metalness: 0.85, roughness: 0.35 });
const goma = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.58, metalness: 0.02 });
const blanco = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 });

/* ---------- La barra (armada sobre el eje Y y después acostada) ---------- */
const barra = new THREE.Group();
const cil = (r, h, m, seg = 48) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
barra.add(cil(0.014, 1.31, acero, 32));
function disco(t, color){ // perfil de disco de goma con bisel, aro de acero y anillo blanco
  const g = new THREE.Group(), R = 0.225, h = t / 2;
  const perfil = [[0.088, -h * .74], [0.19, -h * .86], [0.214, -h], [R, -h + .005], [R, h - .005], [0.214, h], [0.19, h * .86], [0.088, h * .74]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(perfil, 72), goma(color)));
  g.add(cil(0.09, t * 0.76, hierro, 48));
  g.add(cil(0.034, t * 0.8, cromo, 32));
  for (const s of [-1, 1]){
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.0016, 6, 90), blanco);
    anillo.rotation.x = Math.PI / 2; anillo.position.y = s * h * 0.83; g.add(anillo);
  }
  return g;
}
const carga = [[0.066, 0xd62a2a], [0.054, 0x1f5fd6], [0.043, 0xf2c21b], [0.03, 0x1f9e4a]]; // 25 · 20 · 15 · 10 kg
for (const s of [-1, 1]){
  const tope = cil(0.031, 0.03, cromo); tope.position.y = s * (0.655 + 0.015); barra.add(tope);
  const manga = cil(0.025, 0.415, cromo); manga.position.y = s * (0.685 + 0.2075); barra.add(manga);
  const fin = cil(0.026, 0.008, cromo); fin.position.y = s * (0.685 + 0.415); barra.add(fin);
  let y = 0.69;
  for (const [t, c] of carga){ const d = disco(t, c); d.position.y = s * (y + t / 2); barra.add(d); y += t + 0.002; }
  const traba = cil(0.042, 0.055, cromo); traba.position.y = s * (y + 0.03); barra.add(traba);
  const palanca = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.07), hierro);
  palanca.position.set(0, s * (y + 0.03), 0.06); barra.add(palanca);
}
barra.rotation.z = Math.PI / 2;
const pivote = new THREE.Group(); pivote.add(barra); escena.add(pivote);

/* ---------- Brillo del horno en el piso ---------- */
function mancha(){
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,140,40,.9)'); gr.addColorStop(.35, 'rgba(255,90,20,.35)'); gr.addColorStop(1, 'rgba(255,60,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
const piso = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.8), new THREE.MeshBasicMaterial({ map: mancha(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
piso.rotation.x = -Math.PI / 2; piso.position.y = -0.55; escena.add(piso);

/* ---------- Chispas ---------- */
const N = quieto ? 0 : (chico ? 160 : 380);
const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), vida = new Float32Array(N), dura = new Float32Array(N), tam = new Float32Array(N);
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
geo.setAttribute('vida', new THREE.BufferAttribute(vida, 1));
geo.setAttribute('tam', new THREE.BufferAttribute(tam, 1));
const chispas = new THREE.Points(geo, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { escala: { value: 1 } },
  vertexShader: `attribute float vida; attribute float tam; varying float v; uniform float escala;
    void main(){ v = vida; vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = tam * escala * (1.0 - v * 0.6) / -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying float v;
    void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
      vec3 c = mix(vec3(1.0, 0.85, 0.5), vec3(1.0, 0.38, 0.04), smoothstep(0.0, 0.3, v));
      c = mix(c, vec3(0.7, 0.08, 0.02), smoothstep(0.55, 1.0, v));
      float a = (1.0 - smoothstep(0.0, 0.5, d)) * (1.0 - v);
      gl_FragColor = vec4(c, a * 0.9); }`
}));
escena.add(chispas);
function nacer(i, x, y, z, fuerza){
  pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
  const a = Math.random() * Math.PI * 2, f = fuerza * (0.4 + Math.random());
  vel[i * 3] = Math.cos(a) * f * 0.7; vel[i * 3 + 1] = (0.8 + Math.random() * 1.2) * fuerza; vel[i * 3 + 2] = Math.sin(a) * f * 0.5;
  dura[i] = 0.9 + Math.random() * 2; vida[i] = 0; tam[i] = 4 + Math.random() * 9;
}
for (let i = 0; i < N; i++){ nacer(i, (Math.random() - .5) * 3, -0.55, (Math.random() - .5) * 1.2, 0.9); vida[i] = Math.random(); }
let rafaga = 0; // chispas extra después de un toque
function golpe(){
  for (let k = 0; k < Math.min(N, 90); k++){
    const i = Math.floor(Math.random() * N), s = Math.random() < .5 ? -1 : 1;
    nacer(i, s * (0.75 + Math.random() * 0.25), (Math.random() - .5) * 0.3, (Math.random() - .5) * 0.3, 1.8);
  }
  rafaga = 1;
}

/* ---------- Tamaño y encuadre ---------- */
function medir(){
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  if (!w || !h) return;
  render.setSize(w, h, false);
  camara.aspect = w / h;
  const d = Math.max(2.5, 2.3 / (2 * Math.tan(THREE.MathUtils.degToRad(15)) * camara.aspect));
  camara.position.set(0, d * 0.2, d);
  camara.lookAt(0, camara.aspect < 1.2 ? -0.18 : -0.02, 0);
  camara.updateProjectionMatrix();
  chispas.material.uniforms.escala.value = h * render.getPixelRatio() / 260;
}
new ResizeObserver(medir).observe(lienzo);
medir();

/* ---------- Mouse, toque y scroll ---------- */
let mx = 0, my = 0, ax = 0, ay = 0, sube = 0;
addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
hero.addEventListener('pointerdown', e => { if (!e.target.closest('a, button')) golpe(); });

/* ---------- Bucle ---------- */
let visible = true, t0 = performance.now(), ult = t0;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) pedir(); }).observe(hero);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { ult = performance.now(); pedir(); } });
let pedido = 0;
function pedir(){ if (!pedido) pedido = requestAnimationFrame(cuadro); }
function cuadro(ahora){
  pedido = 0;
  const dt = Math.min(0.05, (ahora - ult) / 1000); ult = ahora;
  const t = (ahora - t0) / 1000;
  const p = Math.min(1, Math.max(0, scrollY / Math.max(1, hero.offsetHeight * 0.6)));
  sube += (p - sube) * 0.12;
  ax += (mx - ax) * 0.05; ay += (my - ay) * 0.05;

  pivote.rotation.y = (quieto ? 0.45 : Math.sin(t * 0.32) * 0.55) + ax * 0.5;
  pivote.rotation.x = 0.12 + ay * 0.18 - sube * 0.5;
  pivote.rotation.z = (quieto ? 0 : Math.sin(t * 0.6) * 0.03) - ax * 0.05;
  pivote.position.y = (quieto ? 0 : Math.sin(t * 1.1) * 0.03) + sube * 0.9;
  barra.rotation.x = rafaga * Math.sin(t * 40) * 0.02; // tiembla un toque después del golpe
  rafaga *= 0.92;
  fragua.intensity = 12 + Math.sin(t * 7) * 1.5 + Math.sin(t * 13.3) * 1 + rafaga * 30;
  piso.material.opacity = 0.75 + Math.sin(t * 5) * 0.08 + rafaga * 0.4;
  lienzo.style.opacity = String(1 - sube * 0.85);

  for (let i = 0; i < N; i++){
    vida[i] += dt / dura[i];
    if (vida[i] >= 1){ nacer(i, (Math.random() - .5) * 3, -0.55, (Math.random() - .5) * 1.2, 0.9); continue; }
    vel[i * 3 + 1] -= 0.9 * dt; // gravedad
    vel[i * 3] *= 0.99; vel[i * 3 + 2] *= 0.99;
    pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
  }
  if (N){ geo.attributes.position.needsUpdate = true; geo.attributes.vida.needsUpdate = true; geo.attributes.tam.needsUpdate = true; }

  render.render(escena, camara);
  hero.classList.add('con3d');
  if (!quieto && visible && !document.hidden) pedir();
}
pedir();
if (quieto) addEventListener('scroll', pedir, { passive: true });
