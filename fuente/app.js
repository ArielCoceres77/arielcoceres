
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ============================================================
   CONFIGURACIÓN
   - agente: tu agente de ElevenLabs (o ?agente=ID en la URL)
   - modelo: si subís "modelo.glb" al repo, se usa en lugar de la figura procedural
   ============================================================ */
/* ============================================================
   FICHA DEL PERSONAJE
   El Creador de humanos digitales reemplaza este bloque entero.
   ============================================================ */
import PERSONA from './persona.json';
import { cine } from './cine3d.js';
import { crearEstudio, LIBROS } from './estudio.js';
import { crearFigura } from './figura.js';

const params = new URLSearchParams(location.search);
const CONFIG = {
  agente: params.get('agente') || PERSONA.agente || '',
};
const menosMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const AMP = menosMovimiento ? 0.35 : 1;

/* ---------------- Interfaz ---------------- */
const $ = id => document.getElementById(id);
const ui = { hablar:$('btnHablar'), demo:$('btnDemo'), form:$('formTexto'), texto:$('texto'), estado:$('estado'), estadoTxt:$('estadoTxt'), sub:$('subtitulo'), panel:$('panel'), preguntar:$('btnPreguntar') };
const NOMBRES_MODO = { inactivo:'En silencio', conectando:'Conectando…', listening:'Te escucha', speaking:'Habla' };
const estado = { modo:'inactivo', conv:null, demoHasta:0 };
// Textos según la ficha
document.title = `${PERSONA.corto} | ${PERSONA.subtitulo}`;
document.querySelector('meta[name=description]')?.setAttribute('content', PERSONA.descripcion || '');
document.querySelector('.cabecera h1').textContent = PERSONA.corto;
document.querySelector('.cabecera p').textContent = PERSONA.subtitulo;
ui.sub.textContent = 'Bienvenido a mi estudio. Tocá «Hablar» y charlamos, o recorré mis libros y mi música.';
document.querySelector('label[for=texto]').textContent = `Escribile a ${PERSONA.corto}`;
$('ayuda').textContent = 'Arrastrá para mirar el estudio. Tocá un libro o una guitarra.';
NOMBRES_MODO.speaking = `Habla ${PERSONA.corto}`;
if (PERSONA.vista) document.body.classList.add('vista');
function ponerModo(m){ estado.modo = m; ui.estado.dataset.modo = m; ui.estadoTxt.textContent = NOMBRES_MODO[m] || m; }
function subtitular(txt, pie){
  ui.sub.innerHTML = '';
  const p = document.createElement('span'); p.textContent = txt; ui.sub.append(p);
  if (pie){ const s = document.createElement('small'); s.textContent = pie; ui.sub.append(s); }
  ui.sub.scrollTop = 0;
}

/* ---------------- Renderer y cámara ---------------- */
const contenedor = $('escena');
const renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
contenedor.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
const estudio = crearEstudio(); scene.add(estudio.g);
const MIRA = new THREE.Vector3(0, 0.92, 0);
const controles = new OrbitControls(camera, renderer.domElement);
Object.assign(controles, { enableDamping:true, dampingFactor:0.08, enablePan:false, rotateSpeed:0.55, zoomSpeed:0.7,
  minDistance:0.75, maxDistance:7, minPolarAngle:0.5, maxPolarAngle:1.72 });
controles.target.copy(MIRA);
const vista = { inicial:new THREE.Vector3(), viaje:null, enCasa:true, ultimaInteraccion:-1e9, ancho:1 };
// Hasta dónde se puede alejar la cámara sin atravesar una pared del estudio
function tope(mira, dir){
  const K = estudio.caja; let m = 7;
  for (const [o, d, a, b] of [[mira.x, dir.x, -K.x, K.x], [mira.y, dir.y, K.y0, K.y1], [mira.z, dir.z, K.z0, K.z1]]) if (Math.abs(d) > 1e-4){ const s = ((d > 0 ? b : a) - o)/d; if (s > 0) m = Math.min(m, s); }
  return m;
}
// Distancia para que entre un ancho y un alto dados en la parte libre de la pantalla
const distancia = (ancho, alto) => { const k = Math.tan(THREE.MathUtils.degToRad(camera.fov/2)); return Math.max(ancho/2/(k*vista.ancho), alto/2/(k*vista.alto)); };
function encuadrar(){
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h);
  const r = ui.panel.getBoundingClientRect(), lateral = r.top < 10 && r.width < w*0.6;
  if (lateral){ const P = r.width*0.92; camera.fov = 34; camera.aspect = (w + P)/h; camera.setViewOffset(w + P, h, P, 0, w, h); vista.ancho = (w - P)/h; vista.alto = 1; }
  else { const P = r.height*0.98; camera.fov = 44; camera.aspect = w/(h + P); camera.setViewOffset(w, h + P, 0, P, w, h); vista.ancho = w/(h + P); vista.alto = (h - P)/(h + P); }
  camera.updateProjectionMatrix();
  { const k = Math.tan(THREE.MathUtils.degToRad(camera.fov/2)), d = Math.min(distancia(1.3, 2.2), 5.1); MIRA.y = Math.max(0.92, 1.93 - d*k*vista.alto); } // la cabeza siempre entra, con aire arriba
  vista.inicial.copy(MIRA).add(new THREE.Vector3(0.05, 0.1, 1).normalize().multiplyScalar(Math.min(distancia(1.3, 2.2), 5.1)));
  if (vista.enCasa && !vista.viaje){ camera.position.copy(vista.inicial); controles.target.copy(MIRA); }
  controles.update();
}
// Viaje suave de la cámara a un rincón del estudio
function viajar(pos, mira, casa = false){ vista.enCasa = casa; vista.viaje = { t0:performance.now(), dur:menosMovimiento ? 1 : 1500, p0:camera.position.clone(), m0:controles.target.clone(), p1:pos.clone(), m1:mira.clone() }; ayuda.classList.add('visto'); }
function mirarRincon(x, y, z, ancho, alto, dir){ const m = new THREE.Vector3(x, y, z), d = new THREE.Vector3(...dir).normalize(); viajar(m.clone().addScaledVector(d, Math.min(distancia(ancho, alto), tope(m, d))), m); }
const ayuda = $('ayuda'), btnFrente = $('btnFrente');
controles.addEventListener('start', () => { vista.viaje = null; vista.enCasa = false; vista.ultimaInteraccion = performance.now(); ayuda.classList.add('visto'); });
controles.addEventListener('change', () => { if (!vista.viaje && !vista.enCasa) vista.ultimaInteraccion = performance.now(); });
btnFrente.addEventListener('click', () => { ui.preguntar.hidden = true; viajar(vista.inicial, MIRA, true); });
// Con el teclado: flechas para girar, + y − para acercarse
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea')) return;
  const giro = { ArrowLeft:-0.2, ArrowRight:0.2 }[e.key], zoom = { '+':0.88, '=':0.88, '-':1.13 }[e.key];
  if (giro === undefined && zoom === undefined) return;
  const off = camera.position.clone().sub(controles.target);
  if (giro !== undefined) off.applyAxisAngle(new THREE.Vector3(0, 1, 0), giro);
  if (zoom !== undefined) off.setLength(clamp(off.length()*zoom, controles.minDistance, controles.maxDistance));
  camera.position.copy(controles.target).add(off); controles.update();
  vista.enCasa = false; vista.viaje = null; vista.ultimaInteraccion = performance.now(); ayuda.classList.add('visto'); e.preventDefault();
});
const dirV = new THREE.Vector3();
function actualizarVista(dt){
  const V = vista.viaje;
  if (V){ const k = Math.min(1, (performance.now() - V.t0)/V.dur), e = k*k*(3 - 2*k); camera.position.lerpVectors(V.p0, V.p1, e); controles.target.lerpVectors(V.m0, V.m1, e); if (k >= 1) vista.viaje = null; }
  controles.update();
  dirV.copy(camera.position).sub(controles.target); const l = dirV.length(), m = tope(controles.target, dirV.divideScalar(l)); if (l > m) camera.position.copy(controles.target).addScaledVector(dirV, m);
  btnFrente.hidden = vista.enCasa;
}
addEventListener('resize', encuadrar);

/* ---------------- Luces del estudio ---------------- */
const escenario = new THREE.Group(); scene.add(escenario);
const luzClave = new THREE.DirectionalLight(0xffdcb4, 3.0); // la tarde entra por la ventana
luzClave.position.set(-2.3, 2.7, 3.9); luzClave.target.position.set(0, 1, -0.3); luzClave.castShadow = true;
Object.assign(luzClave.shadow.camera, { left:-2.9, right:2.9, top:2.3, bottom:-2.3, near:0.3, far:9 }); luzClave.shadow.bias = -0.0005; luzClave.shadow.normalBias = 0.012; luzClave.shadow.radius = 3;
escenario.add(luzClave, luzClave.target);
const lampara = new THREE.PointLight(0xff9a4a, 2.6, 5, 1.5); lampara.position.set(-1.8, 1.6, -0.35);
const neonLuz = new THREE.PointLight(0xff5a48, 0.8, 3, 1.6); neonLuz.position.set(0, 2.45, -0.75);
const relleno = new THREE.PointLight(0x9ab4ff, 3.4, 8, 1.4); relleno.position.set(2.1, 2.1, 1.9);
const frente = new THREE.PointLight(0xffe4c4, 5.5, 8, 1.3); frente.position.set(0.5, 2.05, 3);
scene.add(lampara, neonLuz, relleno, frente, new THREE.HemisphereLight(0xffe6cc, 0x4a2c1c, 0.85));

/* ---------------- Efectos de cine ---------------- */
const CELULAR = matchMedia('(pointer: coarse)').matches;
const C = cine(renderer, scene, camera, { sol:luzClave, lejos:40, nivelAgua:-5 });
C.agua.visible = false; C.cielo.visible = false; C.U.cau.value = 0; C.U.hum.value = 0;
C.ricoTodo(estudio.g, { sss:0.03, borde:0.07, relieve:0.3, escala:1.5, humedo:0, manchas:0.55 });
// La cáscara de la habitación no tapa la luz de la tarde
estudio.g.traverse(q => { if (q.isMesh && ['pared', 'lado', 'techo', 'piso', 'alfombra', 'pantalla', 'foco'].some(k => estudio.m[k] === q.material)) q.castShadow = false; });
C.atmosfera({ dir:new THREE.Vector3(-3.4, 2.7, 4.5), color:'#ffb878', intensidad:1.1, borde:0.75, bruma:0.012, nubes:0, niebla:0.016, exposicion:0.84, base:40 });
let nivelFijo = null; try { nivelFijo = JSON.parse(localStorage.getItem('estudio-nivel')); } catch {}
const NOMBRE_NIVEL = ['Liviana', 'Media', 'Cine', 'Cine alta'];
function alCambiarNivel(n){ renderer.setPixelRatio(Math.min(devicePixelRatio, [1, 1.25, CELULAR ? 1 : 1.25, CELULAR ? 1.25 : 1.5][n])); encuadrar(); }
let calidad;
function usarCalidad(){ calidad = C.auto(nivelFijo ?? 3, nivelFijo ?? (CELULAR ? 2 : 3), alCambiarNivel); if (nivelFijo !== null) calidad = { get nivel(){ return nivelFijo; }, medir(){} }; alCambiarNivel(calidad.nivel); $('txtCalidad').textContent = 'Imagen: ' + (nivelFijo === null ? 'automática' : NOMBRE_NIVEL[nivelFijo].toLowerCase()); }

/* ---------------- Conexión con ElevenLabs ---------------- */
async function cargarSDK(){
  for (const url of ['https://cdn.jsdelivr.net/npm/@elevenlabs/client@1.26.0/+esm', 'https://esm.sh/@elevenlabs/client@1.26.0']){
    try { const m = await import(url); if (m.Conversation) return m; } catch (e){ console.warn('SDK no disponible en', url, e); }
  }
  throw new Error('sdk');
}
async function iniciarConversacion(){
  if (!CONFIG.agente){ subtitular('Este humano digital todavía no tiene agente de voz.', 'Probá «Escucharlo sin conectarse», o cargá el ID del agente en el Creador.'); return; }
  try { speechSynthesis.cancel(); } catch {} estado.demoHasta = 0; cortarLinea();
  ponerModo('conectando'); ui.hablar.disabled = true;
  try { await navigator.mediaDevices.getUserMedia({ audio:true }); }
  catch { ponerModo('inactivo'); ui.hablar.disabled = false; subtitular('Para conversar hace falta el micrófono.', 'Permitilo en el candado de la barra de direcciones y volvé a tocar «Hablar».'); return; }
  try {
    const { Conversation } = await cargarSDK();
    estado.conv = await Conversation.startSession({
      agentId: CONFIG.agente,
      connectionType: 'websocket',
      onConnect: () => { ponerModo('listening'); ui.hablar.setAttribute('aria-pressed', 'true'); ui.hablar.textContent = 'Terminar'; },
      onDisconnect: () => terminarUI(),
      onError: (e) => { console.error(e); subtitular(`La conexión con ${PERSONA.corto} se cortó.`, 'Revisá tu internet y volvé a tocar «Hablar».'); },
      onModeChange: ({ mode }) => ponerModo(mode === 'speaking' ? 'speaking' : 'listening'),
      onConversationMetadata: (m) => { if (m?.agent_output_audio_format) linea.formato = m.agent_output_audio_format; },
      onAudioAlignment: (al) => { linea.pendiente = al; },
      onAudio: (b64) => { try { llegaAudio(b64); } catch {} },
      onInterruption: () => cortarLinea(),
      onMessage: (m) => { const quien = m.source || m.role, txt = m.message || m.text || ''; if (!txt) return; (quien === 'ai' || quien === 'agent') ? subtitular(txt) : subtitular(txt, 'Vos'); }
    });
  } catch (e){
    console.error(e); terminarUI();
    subtitular('No se pudo conectar con el agente.', e.message === 'sdk' ? 'No cargó la librería de ElevenLabs: revisá la conexión.' : 'Revisá que el agente sea público en ElevenLabs (pestaña Security).');
  } finally { ui.hablar.disabled = false; }
}
function terminarUI(){ estado.conv = null; cortarLinea(); audio.an = null; ponerModo('inactivo'); ui.hablar.setAttribute('aria-pressed', 'false'); ui.hablar.textContent = 'Hablar'; }
async function terminarConversacion(){ try { await estado.conv?.endSession(); } catch {} terminarUI(); }
ui.hablar.addEventListener('click', () => estado.conv ? terminarConversacion() : iniciarConversacion());
ui.form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const t = ui.texto.value.trim(); if (!t) return;
  if (!estado.conv) await iniciarConversacion();
  if (estado.conv?.sendUserMessage){ estado.conv.sendUserMessage(t); subtitular(t, 'Vos'); ui.texto.value = ''; }
  else if (estado.conv){ subtitular('Esta conexión solo admite voz.', 'Hacele la pregunta en voz alta.'); }
});
ui.demo.addEventListener('click', () => {
  demoHablar();
  subtitular(FRASE_DEMO, 'Demostración sin conexión, con la voz de tu dispositivo');
});

/* ---------------- Sincronía de labios ----------------
   Dos fuentes que se combinan:
   1) La alineación letra por letra que manda ElevenLabs con cada trozo de audio
      (qué letra suena y cuándo). Da la FORMA de la boca según el fonema.
   2) El análisis del audio que efectivamente suena (energía y formantes).
      Da la AMPLITUD y corrige la forma cuando no llega alineación.
   La línea de tiempo se ancla al primer instante en que el analizador oye voz. */
const VISEMAS = { // abrir, ancho, redondo, cerrar
  a:[1,0.15,0,0], e:[0.5,0.75,0,0], i:[0.26,1,0,0], o:[0.6,0,0.85,0], u:[0.28,0,1,0], w:[0.25,0,0.9,0],
  m:[0,0,0,1], b:[0,0,0,1], p:[0,0,0,1], v:[0,0,0,1],
  f:[0.08,0.35,0,0.55], s:[0.14,0.55,0,0], z:[0.14,0.55,0,0], c:[0.16,0.5,0,0], x:[0.16,0.5,0,0], y:[0.2,0.6,0,0],
  j:[0.3,0.3,0,0], g:[0.3,0.25,0,0], k:[0.32,0.2,0,0], q:[0.3,0.1,0.3,0], l:[0.3,0.25,0,0], n:[0.22,0.25,0,0],
  d:[0.25,0.25,0,0], t:[0.22,0.3,0,0], r:[0.3,0.2,0,0], 'ñ':[0.22,0.3,0,0]
};
const SILENCIO = [0, 0, 0, 0.3];
function visemaDe(ch){
  if (!ch) return SILENCIO;
  const l = ch.toLowerCase();
  if (l === 'ñ') return VISEMAS['ñ'];
  const b = l.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (b === 'h') return null;                 // muda: toma la forma de la letra siguiente
  return VISEMAS[b] || (/\p{L}/u.test(b) ? [0.25, 0.2, 0, 0] : SILENCIO);
}

const linea = { tramos:[], fin:0, anclado:true, formato:'pcm_16000', pendiente:null, ultimaAlineacion:-9 };
const ahoraS = () => performance.now()/1000;
function duracionAudio(b64){
  const bytes = b64.length*3/4 - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0);
  const [tipo, tasa] = String(linea.formato).split('_'); const r = +tasa || 16000;
  return tipo === 'ulaw' ? bytes/r : bytes/2/r;
}
function llegaAudio(b64){
  const ahora = ahoraS(), dur = duracionAudio(b64);
  if (ahora > linea.fin + 0.25){ linea.anclado = false; linea.fin = ahora + 0.05; }  // empieza una frase nueva
  const t0 = linea.fin; linea.fin = t0 + dur;
  const al = linea.pendiente; linea.pendiente = null;
  if (al && al.chars?.length){
    linea.tramos.push({ t0, dur, escala:1, chars:al.chars, ini:al.char_start_times_ms, dura:al.char_durations_ms });
    linea.ultimaAlineacion = ahora;
  }
  linea.tramos = linea.tramos.filter(T => T.t0 + T.dur > ahora - 1);
}
function cortarLinea(){ linea.tramos = []; linea.fin = 0; linea.pendiente = null; }
function anclar(ahora){ // el analizador acaba de oír voz: la línea arranca ahora
  const T = linea.tramos.find(T => T.t0 + T.dur > ahora - 0.5);
  if (T){ const d = ahora - 0.02 - T.t0; for (const X of linea.tramos) X.t0 += d; linea.fin += d; }
  linea.anclado = true;
}
function visemaTexto(t){
  for (const T of linea.tramos){
    const ms = (t - T.t0)*1000/T.escala;
    if (ms < 0 || ms > T.dur*1000/T.escala + 40) continue;
    let i = 0; while (i < T.ini.length - 1 && T.ini[i+1] <= ms) i++;
    const k = Math.min(1, Math.max(0, (ms - T.ini[i])/Math.max(20, T.dura[i] || 60)));
    let v = visemaDe(T.chars[i]), j = i + 1;
    while (!v && j < T.chars.length) v = visemaDe(T.chars[j++]);
    let w = null; while (!w && j < T.chars.length + 1){ w = visemaDe(T.chars[j]); j++; if (j > i + 4) break; }
    v = v || SILENCIO; w = w || SILENCIO;
    // coarticulación: al final de la letra ya se prepara la siguiente (las bilabiales sostienen el cierre)
    const mezcla = v[3] >= 0.9 ? k**4*0.4 : k*k*0.45;
    const letra = /\p{L}/u.test(T.chars[i] || '');
    return { forma:v.map((x, n) => x + (w[n] - x)*mezcla), letra };
  }
  return null;
}

// Analizador del audio de salida
const audio = { an:null, frec:null, td:null, pico:0.03, ultimaVoz:-9 };
function prepararAnalizador(c){
  const an = c?.output?.getAnalyser?.() || c?.output?.analyser || null;
  if (an && an !== audio.an){
    audio.an = an; try { an.smoothingTimeConstant = 0.3; } catch {}
    audio.frec = new Uint8Array(an.frequencyBinCount); audio.td = new Float32Array(an.fftSize);
  }
}
function rasgosAudio(c, dt){
  let rms = 0, banda = null;
  prepararAnalizador(c);
  const an = audio.an;
  if (an){
    const sr = an.context.sampleRate;
    an.getFloatTimeDomainData(audio.td);
    const n = Math.min(audio.td.length, Math.round(sr*0.03)); let s = 0;
    for (let i = audio.td.length - n; i < audio.td.length; i++) s += audio.td[i]*audio.td[i];
    rms = Math.sqrt(s/n);
    an.getByteFrequencyData(audio.frec);
    const hz = sr/2/audio.frec.length, mn = an.minDecibels, rango = an.maxDecibels - an.minDecibels, f = audio.frec;
    banda = (f0, f1) => { const i0 = Math.floor(f0/hz), i1 = Math.min(f.length, Math.max(i0 + 1, Math.floor(f1/hz))); let p = 0; for (let i = i0; i < i1; i++) p += Math.pow(10, (mn + f[i]/255*rango)/10); return p/(i1 - i0); };
  } else if (c?.getOutputByteFrequencyData){
    // respaldo: el SDK entrega 1024 valores repartidos entre 100 y 8000 Hz
    const f = c.getOutputByteFrequencyData(); if (!f?.length) return null;
    const hz = 7900/f.length;
    banda = (f0, f1) => { const i0 = Math.max(0, Math.floor((f0 - 100)/hz)), i1 = Math.min(f.length, Math.max(i0 + 1, Math.floor((f1 - 100)/hz))); let p = 0; for (let i = i0; i < i1; i++) p += Math.pow(10, (-100 + f[i]/255*70)/10); return p/(i1 - i0); };
    try { rms = (c.getOutputVolume?.() ?? 0)*0.35; } catch {}
  } else return null;
  audio.pico = Math.max(rms, audio.pico*Math.exp(-dt/4), 0.012);
  const E = rms < 0.003 ? 0 : clamp(rms/(audio.pico*0.7));
  const b1 = banda(250, 480), b2 = banda(550, 1000), b3 = banda(650, 1150), b4 = banda(1650, 2800);
  const fr = banda(3500, 7500), tot = banda(90, 4000), na = banda(90, 330);
  return { E, abertura: b2/(b1 + b2 + 1e-12), frente: b4/(b3 + b4 + 1e-12), fric: fr/(fr + tot + 1e-12), nasal: na/(tot + 1e-12) };
}
function formaAudio(r){
  const fric = suavizar(0.2, 0.5, r.fric), ancho = suavizar(0.08, 0.3, r.frente);
  const nasal = suavizar(7, 13, r.nasal)*(1 - ancho);
  const abierto = suavizar(0.05, 0.75, r.abertura);
  return [
    (0.2 + 0.8*abierto)*(1 - 0.7*fric)*(1 - 0.8*nasal),
    Math.max(ancho*(1 - 0.5*suavizar(0.5, 0.85, r.abertura)), 0.6*fric),
    (1 - ancho)*(1 - suavizar(0.4, 0.8, r.abertura))*(1 - fric)*(1 - nasal),
    nasal
  ];
}

const salida = { abrir:0, ancho:0, redondo:0, cerrar:0, vol:0 };
function leerVoz(t, dt){
  const ahora = ahoraS(), c = estado.conv;
  let forma = null, E = 0;
  const enDemo = performance.now() < estado.demoHasta;
  if (c && estado.modo === 'speaking'){
    const r = rasgosAudio(c, dt);
    if (r){ E = r.E; if (E > 0.12){ audio.ultimaVoz = ahora; if (!linea.anclado) anclar(ahora); } }
    const vt = visemaTexto(ahora + 0.03);
    const fa = r ? formaAudio(r) : null;
    if (vt && fa){
      forma = vt.forma.map((x, n) => x*0.75 + fa[n]*0.25);
      const cierra = suavizar(0.5, 0.9, vt.forma[3]);   // M, B, P: los labios se juntan del todo aunque el audio siga sonando
      forma[0] *= 1 - 0.9*cierra; forma[3] = Math.max(forma[3], vt.forma[3]);
    }
    else forma = vt?.forma || fa;
    if (!r){ E = vt?.letra ? 0.7 : 0; }        // sin analizador: la alineación marca el ritmo
  } else if (enDemo){
    const vt = visemaTexto(ahora + 0.02);
    if (vt){ forma = vt.forma; E = vt.letra ? 0.55 + 0.35*Math.abs(Math.sin(t*9)) : 0; }
  }
  if (!forma) forma = [0, 0, 0, 0];
  const gate = suavizar(0.03, 0.15, E), amp = 0.65 + 0.45*E;
  const reciente = suavizar(0.6, 0.15, ahora - audio.ultimaVoz)*(estado.modo === 'speaking' ? 1 : 0);
  salida.abrir = clamp(forma[0]*gate*amp, 0, 1);
  salida.ancho = clamp(forma[1]*gate, 0, 1);
  salida.redondo = clamp(forma[2]*gate, 0, 1);
  salida.cerrar = clamp(Math.max(forma[3]*gate, (1 - gate)*reciente*0.6), 0, 1);
  salida.vol = E;
  return salida;
}

/* Demostración sin conexión: dice la frase elegida en el Creador.
   Si el navegador tiene una voz en castellano, la usa y sincroniza la boca con cada palabra. */
const FRASE_DEMO = PERSONA.fraseDemo || `Hola, soy ${PERSONA.nombre}.`;
function elegirVozLocal(){
  const voces = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang));
  const pref = [/es-AR/i, /es-(UY|CL|PY)/i, /es-(MX|US|419)/i, /es/i];
  const masc = /diego|jorge|juan|carlos|pablo|enrique|tom[aá]s|andr[eé]s|male|hombre/i;
  for (const p of pref){ const c = voces.filter(v => p.test(v.lang)); if (c.length) return c.find(v => masc.test(v.name)) || c[0]; }
  return null;
}
function demoHablar(){
  const chars = [...FRASE_DEMO], ini = [], dura = []; let ms = 0;
  for (const ch of chars){ const d = /[,.;:]/.test(ch) ? 280 : ch === ' ' ? 55 : /[aeiouáéíóú]/i.test(ch) ? 92 : 68; ini.push(ms); dura.push(d); ms += d; }
  const T = { t0:ahoraS() + 0.25, dur:ms/1000, escala:1, chars, ini, dura };
  linea.tramos = [T];
  estado.demoHasta = performance.now() + ms + 900;
  if (!estado.conv) ponerModo('speaking');
  const fin = () => { estado.demoHasta = Math.min(estado.demoHasta, performance.now() + 300); setTimeout(() => { if (!estado.conv && performance.now() >= estado.demoHasta) ponerModo('inactivo'); }, 400); };
  setTimeout(() => { if (!estado.conv && performance.now() >= estado.demoHasta) ponerModo('inactivo'); }, ms + 1000);
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(FRASE_DEMO);
    const v = elegirVozLocal(); if (v){ u.voice = v; u.lang = v.lang; } else u.lang = 'es-AR';
    u.rate = 0.95; u.pitch = 0.82;
    let previo = null;
    u.onstart = () => { T.t0 = ahoraS(); };
    u.onboundary = (e) => {
      if (e.name && e.name !== 'word') return;
      const i = Math.min(e.charIndex, ini.length - 1), ahora = ahoraS();
      if (previo && i > previo.i){ const real = (ahora - previo.t)*1000, est = ini[i] - ini[previo.i]; T.escala = clamp(T.escala*0.5 + clamp(real/est, 0.5, 2)*0.5, 0.5, 2); }
      T.t0 = ahora - ini[i]*T.escala/1000; T.dur = ms*T.escala/1000;
      estado.demoHasta = performance.now() + (ms - ini[i])*T.escala + 600;
      previo = { i, t:ahora };
    };
    u.onend = fin;
    speechSynthesis.speak(u);
  } catch {}
}

const voz = { abrir:0, ancho:0, redondo:0, cerrar:0, energia:0, gesto:0, pico:0 };

/* ---------------- Figura ---------------- */
const clamp = (x, a=0, b=1) => Math.min(b, Math.max(a, x));
const suave = (actual, obj, vel, dt) => actual + (obj - actual)*(1 - Math.exp(-vel*dt));
const suavizar = (a, b, x) => { const t = clamp((x - a)/(b - a)); return t*t*(3 - 2*t); };
const figura = crearFigura(); scene.add(figura.raiz);
const H = figura.h;
// Gestos chicos, como en una charla: hombro adelante, hombro afuera, giro y codo
const GESTOS = { reposo:[0.03, 0, 0, 0.1], abierta:[0.2, 0.05, -0.25, 1.05], contar:[0.32, 0.02, 0.2, 1.3], marcar:[0.12, 0.03, 0, 0.75], lejos:[0.42, 0.14, -0.3, 0.7] };
const brazos = [{ h:H.hombroD, c:H.codoD, s:-1, p:[...GESTOS.reposo], g:'reposo', prox:0.4 }, { h:H.hombroI, c:H.codoI, s:1, p:[...GESTOS.reposo], g:'reposo', prox:1.7 }];
const pose = { cx:0, cy:0, cz:0, px:0, py:0, pz:0, ox:0, oy:0, peso:0 };
let proximoParpadeo = 2, parpadeoT = -1, proximaMirada = 1, mx = 0, my = 0, bocaFija = null, gestoFijo = null, avisado = false;
const vCab = new THREE.Vector3();
let antesMs = performance.now(), tiempo = 0;

/* ---------------- Bucle de animación ---------------- */
function animar(){
  const ms = performance.now(), dt = Math.min((ms - antesMs)/1000, 0.05); antesMs = ms; tiempo += dt; const t = tiempo;
  const a = leerVoz(t, dt);
  const hablando = estado.modo === 'speaking' || ms < estado.demoHasta, escuchando = estado.modo === 'listening';
  const vel = (obj, act, sube, baja) => obj > act ? sube : baja;
  voz.abrir = suave(voz.abrir, a.abrir, vel(a.abrir, voz.abrir, 30, 18), dt); voz.ancho = suave(voz.ancho, a.ancho, vel(a.ancho, voz.ancho, 22, 14), dt);
  voz.redondo = suave(voz.redondo, a.redondo, vel(a.redondo, voz.redondo, 20, 13), dt); voz.cerrar = suave(voz.cerrar, a.cerrar, vel(a.cerrar, voz.cerrar, 32, 18), dt);
  voz.energia = suave(voz.energia, hablando ? clamp(a.vol*1.1) : 0, hablando ? 3 : 1.2, dt); voz.pico = suave(voz.pico, clamp(a.vol*1.4 - voz.energia), 9, dt);
  if (bocaFija) Object.assign(voz, bocaFija);
  figura.U.boca.value.set(voz.abrir, voz.ancho, voz.redondo, voz.cerrar);
  figura.U.cejas.value = suave(figura.U.cejas.value, clamp(voz.pico*1.8 + (escuchando ? 0.35 : 0)), 7, dt);

  // Parpadeo
  proximoParpadeo -= dt; if (proximoParpadeo <= 0 && parpadeoT < 0){ parpadeoT = 0; proximoParpadeo = Math.random() < 0.15 ? 0.3 : 2.2 + Math.random()*3.6; }
  let cierre = 0; if (parpadeoT >= 0){ parpadeoT += dt; cierre = Math.sin(Math.min(parpadeoT/0.18, 1)*Math.PI); if (parpadeoT > 0.18) parpadeoT = -1; }

  // Mirada: primero los ojos, después la cabeza y al final el torso
  vCab.set(0, figura.alturaCabeza, 0); const dx = camera.position.x - vCab.x, dy = camera.position.y - vCab.y, dz = camera.position.z - vCab.z;
  const rel = Math.atan2(dx, dz), conversa = hablando || escuchando || ms - vista.ultimaInteraccion < 5000 || vista.enCasa, alcanza = conversa ? 1 - suavizar(1.5, 2.3, Math.abs(rel)) : 0;
  const cy = clamp(rel*0.72, -0.62, 0.62)*alcanza, sube = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.4, 0.4)*alcanza;
  proximaMirada -= dt; if (proximaMirada <= 0){ mx = (Math.random() - 0.5)*(hablando ? 0.7 : 0.35); my = (Math.random() - 0.5)*0.4; proximaMirada = 0.6 + Math.random()*2.2; }
  pose.ox = suave(pose.ox, clamp((rel*alcanza - pose.cy - pose.py)*2.2, -1, 1) + mx*0.5, 18, dt); pose.oy = suave(pose.oy, clamp((sube + pose.cx)*1.5, -1, 1) + my*0.4, 18, dt);
  figura.U.ojos.value.set(pose.ox, pose.oy, cierre, 0);
  pose.cy = suave(pose.cy, cy + (0.05*Math.sin(t*0.41) + (hablando ? 0.07*Math.sin(t*0.93) : 0))*AMP, 3.2, dt);
  pose.cx = suave(pose.cx, -sube*0.55 + (escuchando ? 0.05 : 0) + (voz.pico*0.12 + voz.energia*0.05*Math.sin(t*2.7))*AMP, 7, dt);
  pose.cz = suave(pose.cz, (escuchando ? 0.075 : 0.014*Math.sin(t*0.53)) + (hablando ? 0.04*Math.sin(t*0.77) : 0), 2.6, dt);

  // Cuerpo: respira, cambia el peso de pierna y acompaña la palabra
  const resp = Math.sin(t*1.35); pose.peso = suave(pose.peso, Math.sin(t*0.23)*0.9, 0.8, dt);
  pose.py = suave(pose.py, clamp(rel, -0.5, 0.5)*0.16*alcanza + (hablando ? 0.05*Math.sin(t*0.6) : 0.02*Math.sin(t*0.31)), 1.8, dt);
  pose.px = suave(pose.px, (hablando ? 0.035 + voz.energia*0.03 : escuchando ? 0.045 : 0.01), 2, dt); pose.pz = pose.peso*0.014*AMP;
  H.cintura.rotation.set(pose.px*0.45, pose.py*0.5, -pose.pz); H.cintura.position.x = pose.peso*0.006*AMP;
  H.pecho.rotation.set(pose.px*0.55 - resp*0.007, pose.py*0.5, pose.pz*0.6); const inf = 1 + resp*0.006; H.pecho.scale.set(inf, 1, 1 + resp*0.011); H.cabeza.scale.set(1/inf, 1, 1/(1 + resp*0.011));
  H.cabeza.rotation.set(pose.cx, pose.cy, pose.cz, 'YXZ');

  // Brazos: cada uno con su ritmo; el énfasis de la voz marca el antebrazo
  for (const B of brazos){
    B.prox -= dt; if (hablando && B.prox <= 0){ const op = B.s < 0 ? ['abierta', 'contar', 'marcar', 'lejos', 'abierta', 'reposo'] : ['reposo', 'marcar', 'abierta', 'reposo', 'contar']; B.g = op[Math.floor(Math.random()*op.length)]; B.prox = 1.5 + Math.random()*2.4; } if (!hablando) B.g = 'reposo';
    const G = GESTOS[gestoFijo || B.g]; for (let i = 0; i < 4; i++) B.p[i] = suave(B.p[i], G[i]*(i ? AMP : 1), hablando ? 3.4 : 2.2, dt);
    const golpe = B.p[3] > 0.4 ? (voz.pico*0.22 + voz.energia*0.07*Math.sin(t*4.3 + B.s))*AMP : 0, vaiven = 0.012*Math.sin(t*0.9 + B.s);
    B.h.rotation.set(-B.p[0] - vaiven, 0, B.s*(B.p[1] + resp*0.006)); B.c.rotation.set(-B.p[3] - golpe, B.s*B.p[2], 0, 'YXZ');
  }
  estudio.animar(t, voz.energia); actualizarVista(dt);
  C.dibujar({ t, mov:menosMovimiento ? 0 : 0.3, vol:C.q > 2 ? 1 : 0 }); calidad.medir();
  if (!avisado){ avisado = true; try { parent.postMessage({ tipo:'motor-listo' }, '*'); } catch {} }
  requestAnimationFrame(animar);
}

C.ricoTodo(figura.raiz, { sss:0.1, borde:0.28, relieve:0, escala:2, humedo:0, manchas:0 }); figura.animable();
// Los reflejos salen del propio estudio, no de un salón genérico
{ figura.raiz.visible = false; const viejo = scene.environment; scene.environment = null; const e = new THREE.PMREMGenerator(renderer).fromScene(scene, 0.03, 0.1, 30, { position:new THREE.Vector3(0, 1.5, 1.2) }); scene.environment = e.texture; scene.environmentIntensity = 1.3; viejo.dispose(); figura.raiz.visible = true; }

/* ---------------- Recorrido del estudio ---------------- */
let pregunta = '', ladoLibros = 0;
function presentar(titulo, pie, preg){ subtitular(titulo, pie); pregunta = preg; ui.preguntar.hidden = false; if (estado.conv?.sendUserMessage){ estado.conv.sendUserMessage(preg); ui.preguntar.hidden = true; } }
const RINCONES = {
  libros(){ const s = ladoLibros++ % 2 ? 1 : -1; mirarRincon(s*0.88, 1.74, -1.05, 1.0, 1.15, [s*0.02, 0.03, 1]); presentar('Mis libros', 'Más de veinte publicados. Tocá una tapa.', '¿De qué se tratan tus libros?'); },
  guitarras(){ mirarRincon(0, 0.95, -0.35, 1.72, 2.05, [0.03, 0.06, 1]); presentar('Mis dos guitarras', 'Acústica para cantar, eléctrica para el ruido.', 'Contame de tus guitarras y de tus bandas.'); },
  vinilos(){ mirarRincon(-1.1, 0.55, -1.05, 1.15, 1.0, [0.12, 0.25, 1]); presentar('Mis vinilos', 'Dos filas completas y el tocadiscos girando.', '¿Qué música escuchás en vinilo?'); },
  casetes(){ mirarRincon(1.1, 1.14, -1.05, 1.36, 0.6, [0.1, 0.12, 1]); presentar('Mis casetes y mis CD', 'Radio, demos de las bandas y mucho lado B.', 'Contame de tu disco y de tu época de casetes.'); },
  radio(){ mirarRincon(-2.05, 0.92, 0.3, 1.3, 0.95, [1, 0.16, 0.1]); presentar('La radio', 'Hago radio desde los 14 años.', 'Contame de tu vida en la radio.'); },
  familia(){ viajar(vista.inicial, MIRA, true); presentar('Mi familia', 'Eso te lo cuento charlando.', 'Contame de tu familia.'); }
};
document.querySelectorAll('[data-rincon]').forEach(b => b.addEventListener('click', () => RINCONES[b.dataset.rincon]()));
ui.preguntar.addEventListener('click', async () => { const q = pregunta; ui.preguntar.hidden = true; if (!estado.conv) await iniciarConversacion(); if (estado.conv?.sendUserMessage){ estado.conv.sendUserMessage(q); subtitular(q, 'Vos'); } else ui.preguntar.hidden = false; });
function libro(i){ const [ti, an, de] = LIBROS[i], p = estudio.tapasPos[i]; if (p) mirarRincon(p[0], p[1], p[2], 0.42, 0.46, [0.02, 0.05, 1]); presentar(an ? `${ti} (${an})` : ti, de, `Contame de tu libro «${ti}».`); }
{ const rayo = new THREE.Raycaster(), n = new THREE.Vector2(); let ini = null; const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { ini = [e.clientX, e.clientY, performance.now()]; });
  cv.addEventListener('pointerup', e => { if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 8 || performance.now() - ini[2] > 500) return; ini = null; tocar(e.clientX, e.clientY); });
  function tocar(x, y){ n.set(x/innerWidth*2 - 1, 1 - y/innerHeight*2); rayo.setFromCamera(n, camera); if (rayo.intersectObject(figura.raiz, true).length) return; const h = rayo.intersectObjects(estudio.tocables, false); const tapa = h.find(q => q.object.userData.tipo === 'libros'); if (tapa && tapa.distance < h[0].distance + 0.4) return libro(estudio.libroEn(tapa.uv)); if (h.length) RINCONES[h[0].object.userData.tipo](); }
  window.TOCAR = tocar; }
$('btnCalidad').addEventListener('click', () => { nivelFijo = nivelFijo === null ? 0 : nivelFijo === 3 ? null : nivelFijo + 1; try { localStorage.setItem('estudio-nivel', JSON.stringify(nivelFijo)); } catch {} C.nivel(nivelFijo ?? (CELULAR ? 2 : 3)); usarCalidad(); avisar($('txtCalidad').textContent); });
let avisoT = 0; function avisar(x){ ayuda.textContent = x; ayuda.classList.remove('visto'); clearTimeout(avisoT); avisoT = setTimeout(() => ayuda.classList.add('visto'), 1800); }
encuadrar(); usarCalidad(); setTimeout(() => ayuda.classList.add('visto'), 9000);
document.fonts?.ready.then(encuadrar);
requestAnimationFrame(animar);
addEventListener('beforeunload', () => { try { estado.conv?.endSession(); } catch {} });
window.HD = { C, scene, renderer, camera, controles, estudio, figura, RINCONES, libro, vista, voz, pose, boca:b => { bocaFija = b; }, gesto:g => { gestoFijo = g; }, ojos:v => { parpadeoT = v; } };
