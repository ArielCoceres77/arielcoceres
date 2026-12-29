// Interfaz, conversación y sincronía de labios. No depende del 3D: si la escena falla, esto sigue andando.
import PERSONA from './persona.json';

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


/* ---------------- Cuentas chicas ---------------- */
const clamp = (x, a=0, b=1) => Math.min(b, Math.max(a, x));
const suave = (actual, obj, vel, dt) => actual + (obj - actual)*(1 - Math.exp(-vel*dt));
const suavizar = (a, b, x) => { const t = clamp((x - a)/(b - a)); return t*t*(3 - 2*t); };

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
  try { (await navigator.mediaDevices.getUserMedia({ audio:true })).getTracks().forEach(p => p.stop()); }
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


/* ---------------- Recorrido del estudio ---------------- */
let pregunta = '';
function presentar(titulo, pie, preg){ subtitular(titulo, pie); pregunta = preg; ui.preguntar.hidden = false; if (estado.conv?.sendUserMessage){ estado.conv.sendUserMessage(preg); ui.preguntar.hidden = true; } }
// Los textos andan siempre; la escena 3D, si está, agrega el viaje de la cámara
const viajes = {};
const RINCONES = {
  libros(){ viajes.libros?.(); presentar('Mis libros', 'Más de veinte publicados. Tocá una tapa.', '¿De qué se tratan tus libros?'); },
  guitarras(){ viajes.guitarras?.(); presentar('Mis dos guitarras', 'Acústica para cantar, eléctrica para el ruido.', 'Contame de tus guitarras y de tus bandas.'); },
  vinilos(){ viajes.vinilos?.(); presentar('Mis vinilos', 'Dos filas completas y el tocadiscos girando.', '¿Qué música escuchás en vinilo?'); },
  casetes(){ viajes.casetes?.(); presentar('Mis casetes y mis CD', 'Radio, demos de las bandas y mucho lado B.', 'Contame de tu disco y de tu época de casetes.'); },
  radio(){ viajes.radio?.(); presentar('La radio', 'Hago radio desde los 14 años.', 'Contame de tu vida en la radio.'); },
  familia(){ viajes.familia?.(); presentar('Mi familia', 'Eso te lo cuento charlando.', 'Contame de tu familia.'); }
};
document.querySelectorAll('[data-rincon]').forEach(b => b.addEventListener('click', () => RINCONES[b.dataset.rincon]()));
ui.preguntar.addEventListener('click', async () => { const q = pregunta; ui.preguntar.hidden = true; if (!estado.conv) await iniciarConversacion(); if (estado.conv?.sendUserMessage){ estado.conv.sendUserMessage(q); subtitular(q, 'Vos'); } else ui.preguntar.hidden = false; });
addEventListener('beforeunload', () => { try { estado.conv?.endSession(); } catch {} });

export { PERSONA, $, ui, estado, menosMovimiento, AMP, clamp, suave, suavizar, voz, leerVoz, presentar, viajes, RINCONES };
