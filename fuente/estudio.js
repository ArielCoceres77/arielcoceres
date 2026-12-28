// El estudio de Ariel: biblioteca con sus tapas reales, dos guitarras, vinilos, casetes, CD, tocadiscos, radio y tele retro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import TAPAS from './tapas.jpg';
import GATO from './gato.jpg';

export const LIBROS = [
  ['El latido de la libertad', '2006', 'Mi primer libro: tres historias con mensaje.'],
  ['El simbión de los oprimidos', '2007', 'Zeus, Prometeo y la resistencia a los tiranos.'],
  ['SeRes', '2009', 'Relato sobre el poder, la educación y el Estado.'],
  ['Adustiones Libertarias', '2010', 'Poemas. Le dio nombre a la editorial.'],
  ['El latido de la libertad, historieta', '', 'Mi primer libro llevado a la historieta, con dibujos de Ramiro Gómez.'],
  ['La reina negra', '2011', 'El dios Nabh-i, el cemento y una isla sin memoria.'],
  ['Corazón de asfalto', '2012', 'Relatos de cemento: humanos asfálticos y humanos de hormigón.'],
  ['El escriDiente', '2013', 'Cuentos, ovnis, monte formoseño y crítica a la historia oficial.'],
  ['Entre Monovios y Poliovios', '2016', 'Libro y disco solista a la vez.'],
  ['El Unabomber Formoseño 1', '2022', 'Policial didáctico: se investiga por la forma de escribir.'],
  ['Úcrono', '2022', 'Relatos y poemas: el oeste formoseño, el Pilcomayo, El Colorado.'],
  ['La caverna de Zaratustra', '2023', 'Vida de Filareto Kavernido, médico anarquista.'],
  ['Ecos y Sombras', '2024', 'Cuatro cuentos oscuros de pueblo.'],
  ['El Unabomber Formoseño 2', '2024', 'Siguen las pistas: ahora, las modalidades del discurso.'],
  ['De la tiza al prompt 1', '2025', 'Cómo entra la inteligencia artificial al aula.'],
  ['De la tiza al prompt 2', '2025', 'Más ejemplos y estrategias para enseñar con IA.'],
  ['Pensar sin barandillas', '2026', 'Diálogo imposible con Hannah Arendt frente al Bermejo.'],
  ['Pedagogía del algoritmo', '2026', 'Diálogo imposible con Paulo Freire.'],
  ['La curiyú y la venganza del pantano', '2026', 'Fábulas Formoseñas N.º 12.'],
  ['Harpía: La Sombra del Monte', '2025', 'Lo que se nos apareció en la Ruta 9.'],
  ['La muerte de la tríada', '2026', 'Historieta sobre educación y pensamiento crítico.']
];
const COLS = 7, FILS = 3;
let sem = 1977; const rnd = () => (sem = sem*16807 % 2147483647)/2147483647, ra = (a, b) => a + rnd()*(b - a);
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const textura = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const cargar = (src) => { const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

/* ---- texturas pintadas ---- */
function ladrillo(){ const [c, x] = lienzo(1024, 1024); x.fillStyle = '#6d6052'; x.fillRect(0, 0, 1024, 1024);
  const H = 64, W = 170; for (let f = 0; f < 16; f++) for (let k = -1; k < 7; k++){ const X = k*W + (f % 2)*W/2 + 5, Y = f*H + 5, l = ra(26, 38);
    x.fillStyle = `hsl(${ra(9, 18)},${ra(42, 58)}%,${l}%)`; x.fillRect(X, Y, W - 10, H - 10);
    for (let q = 0; q < 4; q++){ x.fillStyle = `rgba(0,0,0,${ra(.05, .16)})`; x.fillRect(X, Y + 8 + q*13, W - 10, 3); }
    for (let q = 0; q < 14; q++){ x.fillStyle = `rgba(${rnd() > .5 ? '255,220,190' : '20,8,4'},${ra(.03, .12)})`; x.fillRect(X + rnd()*(W - 30), Y + rnd()*(H - 20), ra(4, 26), ra(2, 9)); } }
  return c; }
function madera(base, osc, tablas){ const [c, x] = lienzo(1024, 1024); const n = tablas || 1, w = 1024/n;
  for (let k = 0; k < n; k++){ x.fillStyle = base; x.fillRect(k*w, 0, w, 1024); x.fillStyle = `rgba(${rnd() > .5 ? '255,190,120' : '10,4,0'},${ra(.03, .16)})`; x.fillRect(k*w, 0, w, 1024);
    x.save(); x.beginPath(); x.rect(k*w, 0, w, 1024); x.clip(); for (let i = 0; i < 70/Math.sqrt(n); i++){ const X = k*w + rnd()*w, a = ra(2, 12), f = ra(.002, .009), p = rnd()*6; x.strokeStyle = osc; x.globalAlpha = ra(.06, .3); x.lineWidth = ra(.6, 3); x.beginPath(); for (let y = 0; y <= 1024; y += 32) x.lineTo(X + Math.sin(y*f + p)*a, y); x.stroke(); } x.restore(); x.globalAlpha = 1;
    if (n > 1){ x.fillStyle = 'rgba(0,0,0,.65)'; x.fillRect(k*w, 0, 3, 1024); x.fillRect(k*w, (k*397) % 1024, w, 3); } }
  return c; }
function alfombra(){ const [c, x] = lienzo(1024, 768); x.fillStyle = '#5c1717'; x.fillRect(0, 0, 1024, 768);
  const M = [['#d9b36a', 26], ['#1f2a3c', 44], ['#c4622d', 96], ['#e6d3a8', 108], ['#5c1717', 122]]; for (const [col, m] of M){ x.fillStyle = col; x.fillRect(m, m, 1024 - 2*m, 768 - 2*m); }
  const rombo = (X, Y, r, cols) => cols.forEach((q, i) => { const s = r*(1 - i/cols.length); x.fillStyle = q; x.beginPath(); x.moveTo(X, Y - s); x.lineTo(X + s*.72, Y); x.lineTo(X, Y + s); x.lineTo(X - s*.72, Y); x.fill(); });
  for (let i = 0; i < 3; i++) rombo(256 + i*256, 384, 210, ['#d9b36a', '#1f2a3c', '#c4622d', '#e6d3a8', '#5c1717', '#d9b36a']);
  for (let i = 0; i < 22; i++) for (const Y of [70, 698]) rombo(70 + i*42, Y, 19, ['#e6d3a8', '#c4622d']); for (let i = 0; i < 14; i++) for (const X of [70, 954]) rombo(X, 112 + i*42, 19, ['#e6d3a8', '#c4622d']);
  for (let i = 0; i < 26000; i++){ x.fillStyle = `rgba(${rnd() > .5 ? '255,235,200' : '0,0,0'},.09)`; x.fillRect(rnd()*1024, rnd()*768, 2, 5); } return c; }
function atardecer(){ const [c, x] = lienzo(768, 768); const g = x.createLinearGradient(0, 0, 0, 520); [[0, '#2b2a55'], [.35, '#8a3f63'], [.65, '#e8693a'], [.88, '#ffb648'], [1, '#ffe19a']].forEach(q => g.addColorStop(...q)); x.fillStyle = g; x.fillRect(0, 0, 768, 768);
  const s = x.createRadialGradient(430, 440, 10, 430, 440, 260); s.addColorStop(0, '#fff7d8'); s.addColorStop(.16, '#ffeaa8'); s.addColorStop(.2, 'rgba(255,190,90,.6)'); s.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = s; x.fillRect(0, 0, 768, 768);
  const w = x.createLinearGradient(0, 520, 0, 768); w.addColorStop(0, '#f09a52'); w.addColorStop(1, '#6b2a1c'); x.fillStyle = w; x.fillRect(0, 520, 768, 248); for (let i = 0; i < 90; i++){ x.fillStyle = `rgba(255,225,160,${ra(.1, .5)})`; const y = ra(524, 740), a = ra(20, 120); x.fillRect(430 - a/2 + ra(-90, 90)*(y - 500)/120, y, a, 2); }
  x.fillStyle = '#1c0f14'; x.beginPath(); x.moveTo(0, 530); for (let i = 0; i <= 768; i += 16) x.lineTo(i, 506 - Math.abs(Math.sin(i*.05))*14 - rnd()*12); x.lineTo(768, 530); x.fill();
  const palma = (X, Y, h) => { x.strokeStyle = x.fillStyle = '#150a10'; x.lineWidth = h*.028; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + h*.02, Y - h); x.stroke(); for (let i = 0; i < 17; i++){ const a = i/17*Math.PI*2; x.save(); x.translate(X + h*.02, Y - h); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(h*.13, -h*.05, h*.24, 0); x.quadraticCurveTo(h*.13, h*.03, 0, 0); x.fill(); x.restore(); } };
  palma(120, 540, 330); palma(235, 530, 210); palma(620, 545, 380); palma(705, 530, 240); palma(40, 530, 190); return c; }

/* ---- lomos: un solo atlas para libros, vinilos, casetes y CD ---- */
const T_LIBROS = ['ÚCRONO', 'EL ESCRIDIENTE', 'CORAZÓN DE ASFALTO', 'LA REINA NEGRA', 'SERES', 'UNABOMBER FORMOSEÑO', 'DE LA TIZA AL PROMPT', 'HARPÍA', 'ECOS Y SOMBRAS', 'KROPOTKIN', 'EMMA GOLDMAN', 'BAKUNIN', 'BAYER', 'SAUSSURE', 'PEIRCE', 'UMBERTO ECO', 'BORGES', 'CORTÁZAR', 'ROBERTO ARLT', 'RODOLFO WALSH', 'JUAN RULFO', 'ROA BASTOS', 'VAN BREDAM', 'PAULO FREIRE', 'HANNAH ARENDT', 'GRAMÁTICA', 'LINGÜÍSTICA', 'POESÍA', 'FORMOSA', 'PHILIP K. DICK', 'NIETZSCHE', 'DICCIONARIO'];
const T_MUSICA = ['AHISMA', 'CÁNCER DE ADAGIO', 'THE VITALICIOS', 'IMPULSO PERPETUO', 'MONOMIOS Y POLIOVIOS', 'DOCTRINA DE SOLEDADES', 'RE SONAR', 'PUNK VOL. 1', 'PUNK VOL. 2', 'JAZZ EN VIVO', 'JAZZ GUITARRA', 'BEBOP', 'ROCK NACIONAL', 'HARDCORE', 'CHAMAMÉ', 'FOLCLORE', 'MÁS ROCK 93.3', 'FUERA DEL SECTOR', 'RADIO DIVERSIDAD', 'BLUES', 'FUSIÓN', 'GRABADO DE LA RADIO', 'ENSAYO 2001', 'DEMO 2003', 'DEMO 2005', 'EN VIVO 2011', 'CANTAUTORES', 'SKA', 'POST PUNK', 'ACÚSTICO', 'MIX PARA EL VIAJE', 'LADO B'];
const PAL = ['#a3262a', '#e6d3a8', '#1f2a3c', '#c4622d', '#2f4a3a', '#141414', '#d9a441', '#6a3b5c', '#efe8da', '#3a6076', '#7a4a24', '#8f1d2c'];
function lomos(){ const [c, x] = lienzo(1024, 1024); const claro = (h) => ['#e6d3a8', '#efe8da', '#d9a441'].includes(h);
  for (let k = 0; k < 64; k++){ const libro = k < 32, X = (k % 32)*32, Y = libro ? 0 : 512, col = PAL[(k*5 + (k >> 3)) % PAL.length], tit = libro ? T_LIBROS[k] : T_MUSICA[k - 32];
    x.fillStyle = col; x.fillRect(X, Y, 32, 512); x.fillStyle = claro(col) ? 'rgba(90,20,20,.8)' : 'rgba(240,220,170,.85)'; if (libro){ x.fillRect(X, Y + 40, 32, 4); x.fillRect(X, Y + 452, 32, 4); } else x.fillRect(X, Y + 18, 32, 10);
    x.save(); x.translate(X + 16, Y + 256); x.rotate(Math.PI/2); x.textAlign = 'center'; x.textBaseline = 'middle'; let t = 25; do x.font = `bold ${t--}px Georgia, serif`; while (x.measureText(tit).width > 385); x.fillText(tit, 0, 1); x.restore(); }
  return c; }
/* ---- fundas de vinilo: diseños originales (4 x 4) ---- */
const FUNDAS = [['ENTRE MONOMIOS', 'Y POLIOVIOS'], ['RE SONAR', 'Ariel Cóceres'], ['AHISMA', '2001'], ['CÁNCER', 'DE ADAGIO'], ['THE', 'VITALICIOS'], ['IMPULSO', 'PERPETUO'], ['DOCTRINA', 'DE SOLEDADES'], ['FUERA', 'DEL SECTOR'], ['PUNK', 'en el monte'], ['JAZZ', 'en el Bermejo'], ['CHAMAMÉ', 'de la costa'], ['RUTA 9', 'lado A'], ['RADIO', 'DIVERSIDAD'], ['SIESTA', '45 grados'], ['MÁQUINA', 'MILITANTE'], ['TERERÉ', 'BLUES']];
function fundas(){ const [c, x] = lienzo(1024, 1024); FUNDAS.forEach(([a, b], k) => { const X = (k % 4)*256, Y = (k >> 2)*256, p = [0, 1, 2].map(i => PAL[(k*3 + i*5 + (k >> 2)) % PAL.length]); x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, 256, 256); x.clip(); x.fillStyle = p[0]; x.fillRect(0, 0, 256, 256); x.fillStyle = p[1] === p[0] ? '#efe8da' : p[1];
    const q = k % 6; if (q === 0) for (let i = 0; i < 9; i++){ x.beginPath(); x.arc(128, 105, 100 - i*11, 0, 7); x.fillStyle = i % 2 ? p[0] : p[1]; x.fill(); }
    else if (q === 1) for (let i = 0; i < 16; i++){ const h = 24 + Math.abs(Math.sin(i*1.3 + k))*120; x.fillRect(16 + i*14, 170 - h, 9, h); }
    else if (q === 2) for (let i = 0; i < 18; i += 2){ x.beginPath(); x.moveTo(128, 176); x.arc(128, 176, 260, Math.PI + i/18*Math.PI, Math.PI + (i + 1)/18*Math.PI); x.fill(); }
    else if (q === 3) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++){ x.beginPath(); x.arc(30 + i*39, 28 + j*39, 15, 0, 7); x.globalAlpha = (i + j + k) % 3 ? 1 : .35; x.fill(); }
    else if (q === 4){ x.save(); x.rotate(-.35); for (let i = 0; i < 7; i++) x.fillRect(-60, 20 + i*42, 400, 18); x.restore(); }
    else { x.beginPath(); x.moveTo(20, 175); x.lineTo(128, 20); x.lineTo(236, 175); x.fill(); x.fillStyle = p[2]; x.beginPath(); x.arc(128, 120, 34, 0, 7); x.fill(); }
    x.globalAlpha = 1; x.fillStyle = 'rgba(12,8,6,.86)'; x.fillRect(0, 184, 256, 72); x.fillStyle = '#f3e4c2'; x.textAlign = 'center'; let t = 30; do x.font = `900 ${t--}px Arial, sans-serif`; while (x.measureText(a).width > 232); x.fillText(a, 128, 214); t = 24; do x.font = `italic ${t--}px Georgia, serif`; while (x.measureText(b).width > 232); x.fillText(b, 128, 242);
    x.strokeStyle = 'rgba(255,240,210,.12)'; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 116, 0, 7); x.stroke(); x.restore(); }); return c; }

export function crearEstudio(){
  const g = new THREE.Group(), vivo = {}, tocables = [];
  const S = (o) => new THREE.MeshStandardMaterial(o);
  const m = {
    pared: S({ map:textura(ladrillo(), [2.2, 1.35]), roughness:.92 }), lado: S({ map:textura(ladrillo(), [2.4, 1]), roughness:.92 }), techo: S({ color:'#2a1c14', roughness:.95 }),
    piso: S({ map:textura(madera('#6b4023', '#1d0d05', 9), [1, 1.2]), roughness:.42 }), alfombra: S({ map:textura(alfombra()), roughness:1 }),
    mueble: S({ map:textura(madera('#7a4822', '#2a1206')), roughness:.5 }), fondo: S({ color:'#2a1710', roughness:.9 }),
    lomo: S({ map:textura(lomos()), roughness:.62 }), tapa: S({ map:cargar(TAPAS), roughness:.8, color:'#dcd6cc' }), funda: S({ map:textura(fundas()), roughness:.48 }),
    negro: S({ color:'#131110', roughness:.4 }), cromo: S({ color:'#d9d4c8', metalness:1, roughness:.42 }), laton: S({ color:'#b98a3e', metalness:1, roughness:.32 }), crema: S({ color:'#eadcb6', roughness:.5 }), rojo: S({ color:'#8f1d22', roughness:.45 }),
    tapaAc: S({ map:textura(madera('#d59a4e', '#8a4d18')), roughness:.28 }), aroAc: S({ color:'#5a2a14', roughness:.3 }), arce: S({ color:'#c98f48', roughness:.55 }), palo: S({ color:'#2a1610', roughness:.5 }), laca: S({ color:'#0b0a0c', roughness:.12, metalness:.1 }),
    vinilo: S({ color:'#0a0a0b', roughness:.24, metalness:.25 }), tela: S({ color:'#2b2622', roughness:1 }), azul: S({ color:'#1d3f8f', roughness:.45 }), pantalla: new THREE.MeshBasicMaterial({ color:new THREE.Color('#ffbf73').multiplyScalar(2.6) }), foco: new THREE.MeshBasicMaterial({ color:new THREE.Color('#ffcf8a').multiplyScalar(4) })
  };
  // Las piezas quietas se juntan en una malla por material: pocas llamadas de dibujo, liviano en celulares
  const bolsa = new Map(); const mat4 = new THREE.Matrix4(), eul = new THREE.Euler(), qua = new THREE.Quaternion(), uno = new THREE.Vector3(1, 1, 1);
  const P = (mt, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, padre) => { let q = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k in q.attributes) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); q.applyMatrix4(mat4.compose(new THREE.Vector3(x, y, z), qua.setFromEuler(eul.set(rx, ry, rz)), uno)); if (padre) q.applyMatrix4(padre); if (!bolsa.has(mt)) bolsa.set(mt, []); bolsa.get(mt).push(q); };
  const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d), cil = (a, b, h, s = 24) => new THREE.CylinderGeometry(a, b, h, s);
  const suelto = (geo, mt, x, y, z, p = g) => { const q = new THREE.Mesh(geo, mt); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
  // caja con un recorte del atlas en una cara (4 = frente, 2 = arriba) y el resto de un color del recorte
  const cajaUV = (w, h, d, [u, v, du, dv], cara = 4, giro = 0) => { const q = caja(w, h, d), a = q.attributes.uv; for (let i = 0; i < 24; i++){ const f = i >> 2; let s = a.getX(i), t = a.getY(i); if (f !== cara){ s = .06; t = .03; } else if (giro) [s, t] = [t, 1 - s]; a.setXY(i, u + s*du, v + t*dv); } return q; };
  const uvLomo = (k) => [(k % 32)/32 + .0015, k < 32 ? .5 : 0, 1/32 - .003, .5];
  const uvTapa = (i) => [(i % COLS)/COLS, 1 - (Math.floor(i/COLS) + 1)/FILS, 1/COLS, 1/FILS];
  const uvFunda = (k) => [(k % 4)/4, 1 - ((k >> 2) + 1)/4, .25, .25];

  /* habitación */
  const X = 2.75, Z0 = -1.35, Z1 = 5.3, Y = 2.95, L = Z1 - Z0, zc = (Z0 + Z1)/2;
  P(m.pared, new THREE.PlaneGeometry(2*X, Y), 0, Y/2, Z0); P(m.pared, new THREE.PlaneGeometry(2*X, Y), 0, Y/2, Z1, 0, Math.PI);
  P(m.lado, new THREE.PlaneGeometry(L, Y), -X, Y/2, zc, 0, Math.PI/2); P(m.lado, new THREE.PlaneGeometry(L, Y), X, Y/2, zc, 0, -Math.PI/2);
  P(m.piso, new THREE.PlaneGeometry(2*X, L), 0, 0, zc, -Math.PI/2); P(m.techo, new THREE.PlaneGeometry(2*X, L), 0, Y, zc, Math.PI/2);
  for (let i = 0; i < 5; i++) P(m.techo, caja(.13, .16, L), -2.2 + i*1.1, Y - .08, zc);
  for (const s of [-1, 1]) P(m.mueble, caja(.03, .12, L), s*(X - .015), .06, zc);
  P(m.alfombra, new THREE.BoxGeometry(2.5, .012, 1.85), 0, .007, .35);

  /* biblioteca: 8 columnas x 5 filas */
  const A = .44, H = .425, N = 8, F = 5, B0 = .07, PR = .32, zM = Z0 + PR/2 + .01, zF = Z0 + PR + .01, xC = (c) => (c - (N - 1)/2)*A;
  for (let c = 0; c <= N; c++) P(m.mueble, caja(.024, F*H + .03, PR), xC(c) - A/2, B0 + F*H/2, zM);
  for (let f = 0; f <= F; f++) P(m.mueble, caja(N*A + .03, .026, PR + .012), 0, B0 + f*H, zM);
  P(m.fondo, caja(N*A, F*H, .01), 0, B0 + F*H/2, Z0 + .012); P(m.mueble, caja(N*A, .07, .04), 0, .035, zF - .06);
  const tapasPos = []; const ponerTapas = (c, f, ids) => ids.forEach((id, k) => { const w = .186, h = .262, x = xC(c) + (ids.length > 1 ? (k ? .1 : -.1) : 0), y = B0 + f*H + .014 + h/2; P(m.tapa, cajaUV(w, h, .016, uvTapa(id)), x, y, zF - .055, -.1, ra(-.05, .05)); tapasPos[id] = [x, y, zF - .05]; });
  const lomosEn = (c, f, base, alto, prof, amin, amax, llena = 1) => { let x = xC(c) - A/2 + .018, fin = xC(c) + A/2 - .016; const lim = x + (fin - x)*llena; while (true){ const w = ra(amin, amax); if (x + w > lim) break; const h = alto*ra(base ? .97 : .82, 1), k = base + Math.floor(rnd()*32); P(m.lomo, cajaUV(w - .001, h, prof, uvLomo(k)), x + w/2, B0 + f*H + .014 + h/2, zF - .025 - prof/2 - ra(0, .018)); x += w; } };
  const orden = [[1, 4, [0, 1]], [2, 4, [2, 3]], [5, 4, [9, 13]], [6, 4, [14, 15]], [1, 3, [4, 5]], [2, 3, [10, 7]], [5, 3, [20, 19]], [6, 3, [16, 17]], [1, 2, [6, 8]], [6, 2, [18]], [0, 3, [11, 12]]]; orden.forEach(q => ponerTapas(...q));
  for (const [c, f] of [[0, 4], [3, 4], [4, 4], [7, 4], [3, 3], [4, 3], [7, 3], [3, 2], [4, 2]]) lomosEn(c, f, 0, .34, .2, .022, .05, c === 0 ? .86 : 1);
  { const c = 6, f = 2, x = xC(c) + .11; for (let i = 0; i < 4; i++) P(m.lomo, cajaUV(.17, .034, .24, uvLomo(i*7), 4, 1), x, B0 + f*H + .031 + i*.036, zF - .15, 0, ra(-.12, .12)); }
  // casetes: dos pilas por hueco, con el lomo a la vista
  for (const c of [0, 2, 7]) for (let p = 0; p < 3; p++) for (let i = 0; i < 20; i++) P(m.lomo, cajaUV(.112, .0172, .07, uvLomo(32 + Math.floor(rnd()*32)), 4, 1), xC(c) - .134 + p*.134 + ra(-.003, .003), B0 + 2*H + .024 + i*.0182, zF - .06);
  // CD: dos niveles por hueco
  for (const c of [5]) for (let n = 0; n < 2; n++){ if (n) P(m.mueble, caja(A - .03, .012, .2), xC(c), B0 + 2*H + .2, zF - .12); let x = xC(c) - .198; for (let i = 0; i < 34; i++){ P(m.lomo, cajaUV(.0104, .142, .125, uvLomo(32 + Math.floor(rnd()*32))), x, B0 + 2*H + (n ? .278 : .086), zF - .09); x += .0118; } }
  // vinilos: dos filas completas, con fundas de frente
  for (let f = 0; f < 2; f++) for (let c = 0; c < N; c++){ if ((c + f) % 2 === 0) lomosEn(c, f, 32, .325, .3, .006, .011, .97); else { lomosEn(c, f, 32, .325, .24, .006, .011, .97); const k = (c + f*4 + 1) % 16; P(m.funda, cajaUV(.315, .315, .008, uvFunda(k)), xC(c), B0 + f*H + .172, zF - .012, -.045); } }
  // arriba del mueble
  const yT = B0 + F*H + .013;

  /* guitarras */
  const guit = (x, z, ry, el) => { const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-.17, ry, 0, 'YXZ')).setPosition(x, .16, z), Q = (mt, geo, ...a) => P(mt, geo, ...[0, 0, 0, 0, 0, 0].map((d, i) => a[i] ?? d), M);
    const sh = new THREE.Shape();
    if (!el){ sh.moveTo(0, 0); sh.bezierCurveTo(.13, -.005, .2, .06, .2, .16); sh.bezierCurveTo(.2, .25, .125, .26, .125, .315); sh.bezierCurveTo(.125, .36, .15, .375, .15, .43); sh.bezierCurveTo(.15, .49, .09, .505, 0, .5); sh.bezierCurveTo(-.09, .505, -.15, .49, -.15, .43); sh.bezierCurveTo(-.15, .375, -.125, .36, -.125, .315); sh.bezierCurveTo(-.125, .26, -.2, .25, -.2, .16); sh.bezierCurveTo(-.2, .06, -.13, -.005, 0, 0); }
    else { sh.moveTo(0, 0); sh.bezierCurveTo(.12, -.01, .175, .05, .165, .14); sh.bezierCurveTo(.158, .2, .118, .21, .125, .27); sh.bezierCurveTo(.13, .32, .175, .35, .165, .4); sh.bezierCurveTo(.15, .44, .1, .39, .06, .345); sh.lineTo(-.05, .345); sh.bezierCurveTo(-.08, .4, -.13, .47, -.165, .44); sh.bezierCurveTo(-.19, .41, -.135, .33, -.13, .27); sh.bezierCurveTo(-.125, .21, -.175, .19, -.17, .12); sh.bezierCurveTo(-.165, .03, -.1, -.01, 0, 0); }
    const D = el ? .034 : .085; const cuerpo = new THREE.ExtrudeGeometry(sh, { depth:D, bevelEnabled:true, bevelSize:.007, bevelThickness:.006, bevelSegments:3, curveSegments:18 }); Q(el ? m.laca : m.aroAc, cuerpo, 0, 0, -D/2);
    if (!el){ const tp = new THREE.ShapeGeometry(sh, 20), uv = tp.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i)*1.4 + .5, uv.getY(i)*1.4); Q(m.tapaAc, tp, 0, 0, D/2 + .0068); Q(m.negro, new THREE.CircleGeometry(.05, 32), 0, .315, D/2 + .0075); for (const r of [.054, .061]) Q(m.crema, new THREE.TorusGeometry(r, .0018, 6, 40), 0, .315, D/2 + .008); Q(m.palo, caja(.16, .022, .012), 0, .135, D/2 + .012); Q(m.crema, caja(.08, .004, .006), 0, .139, D/2 + .02); }
    else { const pg = new THREE.Shape(); pg.moveTo(-.12, .3); pg.bezierCurveTo(-.1, .24, -.13, .18, -.1, .13); pg.bezierCurveTo(-.05, .1, .05, .12, .09, .05); pg.bezierCurveTo(.14, .05, .13, .13, .1, .18); pg.bezierCurveTo(.09, .24, .1, .3, .06, .335); pg.lineTo(-.05, .335); pg.closePath(); Q(m.crema, new THREE.ExtrudeGeometry(pg, { depth:.003, bevelEnabled:false, curveSegments:14 }), 0, 0, D/2 + .006); for (const y of [.13, .19, .25]) Q(m.negro, caja(.078, .017, .012), 0, y, D/2 + .012, 0, 0, y === .13 ? .16 : 0); Q(m.cromo, caja(.075, .034, .012), 0, .078, D/2 + .012); for (const [a, b] of [[.075, .115], [.095, .082], [.112, .05]]) Q(m.negro, cil(.0105, .012, .014, 16), a, b, D/2 + .014, Math.PI/2); }
    const y0 = el ? .3 : .345, LM = el ? .47 : .46; Q(el ? m.arce : m.aroAc, caja(.05, LM, .022), 0, y0 + LM/2, D/2 - .004); Q(el ? m.arce : m.palo, caja(.052, LM, .007), 0, y0 + LM/2, D/2 + .011); for (let i = 1; i < 18; i++) Q(m.cromo, caja(.052, .0016, .0025), 0, y0 + LM - .64*(1 - Math.pow(2, -i/12)), D/2 + .0152);
    const yC = y0 + LM; if (el){ const cz = new THREE.Shape(); cz.moveTo(-.026, 0); cz.lineTo(-.036, .05); cz.lineTo(-.034, .16); cz.bezierCurveTo(-.02, .19, .035, .19, .04, .155); cz.bezierCurveTo(.04, .12, .022, .1, .026, 0); Q(m.arce, new THREE.ExtrudeGeometry(cz, { depth:.014, bevelEnabled:false }), 0, yC, D/2 - .008); for (let i = 0; i < 6; i++) Q(m.cromo, cil(.006, .006, .02, 10), -.026, yC + .03 + i*.023, D/2 + .008, Math.PI/2), Q(m.cromo, caja(.018, .011, .008), -.049, yC + .03 + i*.023, D/2 - .004); }
    else { Q(m.aroAc, caja(.072, .16, .015), 0, yC + .08, D/2 - .002); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) Q(m.crema, cil(.008, .008, .02, 10), s*.05, yC + .035 + i*.045, D/2 - .002, 0, 0, Math.PI/2); }
    for (let i = 0; i < 6; i++) Q(m.cromo, cil(.0006, .0006, yC - .1, 4), -.0195 + i*.0078, .1 + (yC - .1)/2, D/2 + .021);
    for (const s of [-1, 1]) P(m.negro, cil(.009, .009, .46, 10), x + s*.12*Math.cos(ry), .2, z - .1 + s*-.12*Math.sin(ry), .3, 0, s*.12); P(m.negro, caja(.27, .02, .05), x + .02*Math.sin(ry), .128, z + .02, 0, ry); P(m.negro, cil(.009, .009, .3, 10), x, .1, z - .06, 1.2, ry);
    const zona = suelto(caja(.42, 1.15, .22), new THREE.MeshBasicMaterial({ visible:false }), x, .68, z); zona.castShadow = false; zona.userData = { tipo:'guitarras' }; tocables.push(zona); };
  guit(-.62, -.42, .3, false); guit(.63, -.42, -.3, true);
  // amplificador
  P(m.negro, caja(.44, .42, .24), 1.13, .22, -.55, 0, -.25); { const M = new THREE.Matrix4().makeRotationY(-.25).setPosition(1.13, .22, -.55); P(m.tela, caja(.39, .28, .01), 0, -.045, .122, 0, 0, 0, M); P(m.laton, caja(.41, .055, .01), 0, .155, .122, 0, 0, 0, M); for (let i = 0; i < 6; i++) P(m.crema, cil(.011, .012, .018, 14), -.15 + i*.052, .155, .134, Math.PI/2, 0, 0, M); P(m.foco, cil(.006, .006, .01, 10), .17, .155, .13, Math.PI/2, 0, 0, M); P(m.negro, caja(.14, .018, .03), 0, .22, 0, 0, 0, 0, M); }

  /* mesa derecha: tocadiscos */
  const mesa = (x, z, w, d, h, ry = 0) => { const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z); P(m.mueble, caja(w, .035, d), 0, h, 0, 0, 0, 0, M); P(m.mueble, caja(w - .06, .16, d - .05), 0, h - .1, 0, 0, 0, 0, M); for (const a of [-1, 1]) for (const b of [-1, 1]) P(m.mueble, cil(.02, .013, h - .16, 12), a*(w/2 - .07), (h - .16)/2, b*(d/2 - .07), b*.08, 0, a*-.08, M); return M; };
  { const M = mesa(2.12, .35, 1.05, .52, .68, -Math.PI/2 + .25); P(m.mueble, caja(.46, .09, .36), -.2, .745, 0, 0, 0, 0, M); P(m.negro, caja(.45, .006, .35), -.2, .793, 0, 0, 0, 0, M);
    const plato = new THREE.Group(); plato.position.set(-.245, .806, 0).applyMatrix4(M); g.add(plato); suelto(cil(.152, .152, .012, 48), m.cromo, 0, -.004, 0, plato); suelto(cil(.149, .149, .006, 64), m.vinilo, 0, .006, 0, plato); for (let i = 0; i < 6; i++){ const s = suelto(new THREE.TorusGeometry(.065 + i*.014, .0005, 4, 60), m.negro, 0, .0095, 0, plato); s.rotation.x = Math.PI/2; }
    const [c, x] = lienzo(128, 128); x.fillStyle = '#c4622d'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#f3e4c2'; x.font = 'bold 19px Arial'; x.textAlign = 'center'; x.fillText('RE SONAR', 64, 40); x.font = 'italic 15px Georgia'; x.fillText('Ariel Cóceres', 64, 98); x.fillStyle = '#111'; x.beginPath(); x.arc(64, 64, 5, 0, 7); x.fill(); const et = suelto(new THREE.CircleGeometry(.05, 32), S({ map:textura(c), roughness:.6 }), 0, .0098, 0, plato); et.rotation.x = -Math.PI/2; vivo.plato = plato;
    P(m.cromo, cil(.016, .018, .03, 16), -.02, .81, -.12, 0, 0, 0, M); P(m.cromo, cil(.004, .004, .22, 8), -.066, .826, -.025, Math.PI/2, .46, 0, M); P(m.negro, caja(.018, .012, .032), -.115, .822, .072, 0, -.46, 0, M);
    for (const k of [0, 1]) P(m.funda, cajaUV(.315, .315, .006, uvFunda([0, 6][k])), .24 + k*.07, .85, -.12 + k*.06, -.22, k*-.12, 0, M);
    const zona = suelto(caja(.5, .3, 1), new THREE.MeshBasicMaterial({ visible:false }), 2.12, .85, .35); zona.castShadow = false; zona.userData = { tipo:'vinilos' }; tocables.push(zona); }

  /* mesa izquierda: radio, casetera, tele y micrófono */
  { const M = mesa(-2.1, .3, 1.25, .5, .68, Math.PI/2 - .22), Q = (mt, geo, ...a) => P(mt, geo, ...[0, 0, 0, 0, 0, 0].map((d, i) => a[i] ?? d), M);
    // tele de tubo
    Q(m.mueble, caja(.5, .4, .36), -.33, .9, -.03); Q(m.negro, caja(.35, .3, .012), -.385, .905, .152); Q(m.crema, caja(.1, .34, .01), -.14, .9, .152); for (const y of [.99, .93]) Q(m.negro, cil(.024, .026, .025, 20), -.14, y, .165, Math.PI/2); for (let i = 0; i < 6; i++) Q(m.negro, caja(.07, .005, .006), -.14, .8 + i*.013, .158);
    for (const s of [-1, 1]) Q(m.cromo, cil(.0025, .0025, .36, 6), -.33 + s*.075, 1.26, -.03, 0, 0, -s*.45);
    const [c, x] = lienzo(256, 200); vivo.tv = { c, x, t:textura(c), n:0 }; const vid = new THREE.PlaneGeometry(.31, .25, 12, 10), pv = vid.attributes.position; for (let i = 0; i < pv.count; i++) pv.setZ(i, .022*(1 - (pv.getX(i)/.155)**2)*(1 - (pv.getY(i)/.125)**2)); vid.computeVertexNormals(); const tv = new THREE.Mesh(vid, new THREE.MeshBasicMaterial({ map:vivo.tv.t, color:new THREE.Color(1.5, 1.5, 1.6) })); tv.applyMatrix4(new THREE.Matrix4().multiplyMatrices(M, new THREE.Matrix4().makeTranslation(-.385, .905, .16))); g.add(tv);
    // radiograbador con casete girando
    Q(m.cromo, caja(.5, .24, .12), .26, .82, .02); Q(m.negro, caja(.48, .22, .012), .26, .82, .078); for (const s of [-1, 1]){ Q(m.tela, cil(.078, .078, .01, 32), .26 + s*.155, .8, .086, Math.PI/2); Q(m.cromo, new THREE.TorusGeometry(.08, .004, 8, 40), .26 + s*.155, .8, .09); Q(m.cromo, new THREE.SphereGeometry(.022, 16, 10), .26 + s*.155, .8, .082); }
    Q(m.crema, caja(.112, .07, .008), .26, .79, .086); Q(m.rojo, caja(.1, .022, .004), .26, .807, .091); Q(m.negro, caja(.07, .024, .004), .26, .782, .091); vivo.carretes = [-1, 1].map(s => { const q = suelto(new THREE.CylinderGeometry(.0095, .0095, .006, 6), m.crema, 0, 0, 0); q.position.set(.26 + s*.021, .782, .094).applyMatrix4(M); q.quaternion.setFromRotationMatrix(M).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2, 0, 0))); return q; });
    Q(m.foco, caja(.2, .012, .004), .26, .905, .087); for (let i = 0; i < 6; i++) Q(m.crema, caja(.02, .012, .022), .2 + i*.024, .946, .05); Q(m.cromo, new THREE.TorusGeometry(.2, .007, 8, 30, Math.PI), .26, .94, 0);
    // micrófono de locutor
    Q(m.cromo, cil(.05, .055, .014, 28), .575, .705, .12); Q(m.cromo, cil(.006, .006, .16, 10), .575, .785, .12); Q(m.cromo, new THREE.CapsuleGeometry(.03, .05, 6, 20), .575, .9, .12); for (let i = 0; i < 5; i++) Q(m.negro, new THREE.TorusGeometry(.0305, .0022, 6, 24), .575, .873 + i*.013, .12, Math.PI/2);
    const zona = suelto(caja(.5, .6, 1.2), new THREE.MeshBasicMaterial({ visible:false }), -2.1, .95, .3); zona.castShadow = false; zona.userData = { tipo:'radio' }; tocables.push(zona); }

  /* termo y mate de tereré, cajón de discos en el piso, puff */
  P(m.azul, cil(.062, .062, .22, 28), -1.12, .13, -.5); P(m.crema, cil(.055, .063, .05, 28), -1.12, .262, -.5); P(m.crema, new THREE.TorusGeometry(.045, .006, 8, 20, Math.PI), -1.12, .285, -.5); P(m.aroAc, cil(.03, .024, .085, 20), -.98, .055, -.42); P(m.cromo, cil(.0028, .0028, .13, 6), -.975, .125, -.42, 0, 0, -.25);
  for (const [cx, cz, ry] of [[1.42, 1.15, -.5], [-1.4, 1.25, .5]]){ const M = new THREE.Matrix4().makeRotationY(ry).setPosition(cx, 0, cz); for (const s of [-1, 1]){ for (let i = 0; i < 3; i++) P(m.mueble, caja(.36, .07, .012), 0, .05 + i*.09, s*.19, 0, 0, 0, M); P(m.mueble, caja(.012, .27, .38), s*.18, .135, 0, 0, 0, 0, M); } for (let i = 0; i < 15; i++) P(m.funda, cajaUV(.31, .31, .008, uvFunda((i*5 + (cx > 0 ? 3 : 0)) % 16)), 0, .185, .165 - i*.022, -.16, 0, ra(-.02, .02), M); }

  /* cuadros, bandera editorial, ventana, cartel */
  const cuadro = (id, x, y, z, ry, w = .5) => { const h = w*1.398, M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); P(m.negro, caja(w + .05, h + .05, .03), 0, 0, .012, 0, 0, 0, M); P(m.tapa, cajaUV(w, h, .006, uvTapa(id)), 0, 0, .03, 0, 0, 0, M); };
  cuadro(13, X, 1.78, 1.5, -Math.PI/2); cuadro(20, X, 1.78, 2.2, -Math.PI/2); cuadro(8, X, 1.78, 2.9, -Math.PI/2); cuadro(5, X, 1.78, .1, -Math.PI/2, .44); cuadro(19, -1.7, 1.72, Z1, Math.PI, .6); cuadro(18, -.9, 1.72, Z1, Math.PI, .6); cuadro(9, 1.75, 1.72, Z1, Math.PI, .6);
  const gato = S({ map:cargar(GATO), roughness:.85, side:THREE.DoubleSide }); P(gato, new THREE.PlaneGeometry(.95, .95), .45, 1.72, Z1 - .02, 0, Math.PI); 
  P(m.mueble, caja(1.3, .05, .3), .45, .8, Z1 - .15); for (let i = 0; i < 26; i++) P(m.lomo, cajaUV(.036, ra(.22, .3), .2, uvLomo(i)), -.05 + i*.039, .97, Z1 - .15, 0, Math.PI);
  const zV = 1.55, vent = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.35), new THREE.MeshBasicMaterial({ map:textura(atardecer()), color:new THREE.Color(1.9, 1.75, 1.6) })); vent.position.set(-X + .012, 1.62, zV); vent.rotation.y = Math.PI/2; g.add(vent);
  for (const z of [-.77, 0, .77]) P(m.mueble, caja(.06, 1.47, .05), -X + .03, 1.62, zV + z); for (const y of [.92, 1.62, 2.32]) P(m.mueble, caja(.06, .05, 1.59), -X + .03, y, zV);
  // rayos de sol que entran por la ventana
  const [cr, xr] = lienzo(64, 128); { const q = xr.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,190,110,.55)'); q.addColorStop(1, 'rgba(255,170,90,0)'); xr.fillStyle = q; xr.fillRect(0, 0, 64, 128); } const rayoM = new THREE.MeshBasicMaterial({ map:textura(cr), transparent:true, opacity:.11, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide });
  vivo.rayos = [-.55, -.2, .2, .55].map((z, i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(.3, 3.2), rayoM); q.position.set(-X + 1.3, 1.02, zV + z - .35); q.rotation.set(0, .28, 1.12, 'YXZ'); q.rotation.x = .5*(i % 2 ? 1 : -1); g.add(q); return q; });
  // lámpara de pie y guirnalda de focos
  P(m.laton, cil(.13, .14, .02, 28), -1.98, .01, -.85); P(m.laton, cil(.011, .011, 1.5, 12), -1.98, .76, -.85); P(m.pantalla, new THREE.CylinderGeometry(.12, .2, .24, 32, 1, true), -1.98, 1.6, -.85); m.pantalla.side = THREE.DoubleSide;
  for (let i = 0; i < 17; i++){ const u = i/16, x = -2.6 + u*5.2, y = 2.74 - .2*Math.abs(Math.sin(u*Math.PI*3)); P(m.foco, new THREE.SphereGeometry(.021, 10, 8), x, y - .035, Z0 + .16); P(m.negro, cil(.011, .011, .03, 8), x, y, Z0 + .16); if (i){ const u0 = (i - 1)/16, x0 = -2.6 + u0*5.2, y0 = 2.74 - .2*Math.abs(Math.sin(u0*Math.PI*3)), l = Math.hypot(x - x0, y - y0); P(m.negro, cil(.004, .004, l, 5), (x + x0)/2, (y + y0)/2 + .012, Z0 + .16, 0, 0, Math.atan2(x - x0, -(y - y0))); } }
  // neón de la editorial
  { const [c, x] = lienzo(1024, 160); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '78px Shrikhand, Georgia, serif'; x.shadowColor = '#ff3b30'; x.shadowBlur = 26; x.strokeStyle = '#ff5a48'; x.lineWidth = 7; x.strokeText('Adustiones Libertarias', 512, 82); x.shadowBlur = 0; x.strokeStyle = '#ffe2d6'; x.lineWidth = 2.4; x.strokeText('Adustiones Libertarias', 512, 82); const nm = new THREE.MeshBasicMaterial({ map:textura(c), transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, color:new THREE.Color(1.8, 1.5, 1.5) }); const n = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .297), nm); n.position.set(0, yT + .17, Z0 + .2); g.add(n); vivo.neon = nm; }

  for (const [mt, lista] of bolsa){ const q = new THREE.Mesh(mergeGeometries(lista), mt); q.castShadow = ![m.pared, m.lado, m.techo, m.piso, m.pantalla, m.foco, m.alfombra].includes(mt); q.receiveShadow = true; if (mt === m.tapa){ q.userData.tipo = 'libros'; tocables.push(q); } g.add(q); }
  const zonaV = suelto(caja(N*A, 2*H, .3), new THREE.MeshBasicMaterial({ visible:false }), 0, B0 + H, zM); zonaV.userData = { tipo:'vinilos' }; const zonaC = suelto(caja(3*A, H, .3), new THREE.MeshBasicMaterial({ visible:false }), xC(6), B0 + 2.5*H, zM - .1); zonaC.userData = { tipo:'casetes' }; for (const z of [zonaV, zonaC]){ z.castShadow = false; tocables.push(z); }
  // polvo en el aire
  const NP = 150, pp = new Float32Array(NP*3); for (let i = 0; i < NP; i++) pp.set([ra(-2.5, 2.3), ra(.2, 2.7), ra(-.9, 3.6)], i*3); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const polvo = new THREE.Points(pg, new THREE.PointsMaterial({ map:(() => { const [c, x] = lienzo(32, 32), q = x.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })(), color:'#ffd9a0', size:.011, transparent:true, opacity:.5, blending:THREE.AdditiveBlending, depthWrite:false })); g.add(polvo);

  function animar(t, energia){ vivo.plato.rotation.y = -t*3.49; vivo.carretes.forEach(q => q.rotateY(-.03)); vivo.neon.opacity = .93 + .07*Math.sin(t*31)*(Math.sin(t*.9) > .93 ? 1 : .1); polvo.position.set(Math.sin(t*.11)*.12, Math.sin(t*.17)*.1, Math.cos(t*.13)*.1);
    const V = vivo.tv; if (t - V.n > .09 || t < V.n){ V.n = t; const { c, x } = V; x.fillStyle = '#0d1b22'; x.fillRect(0, 0, 256, 200); x.strokeStyle = '#7ff0c8'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 256; i += 6) x.lineTo(i, 96 + Math.sin(i*.09 + t*7)*(5 + energia*46)*Math.sin(i/256*Math.PI) + Math.sin(i*.31 - t*11)*energia*16); x.stroke(); x.fillStyle = energia > .05 ? '#ff5a48' : '#7ff0c8'; x.font = 'bold 21px monospace'; x.textAlign = 'center'; x.fillText(energia > .05 ? 'AL AIRE' : 'RADIO DIVERSIDAD', 128, 176); x.fillStyle = 'rgba(0,0,0,.28)'; for (let y = (t*30 % 4); y < 200; y += 4) x.fillRect(0, y, 256, 1.6); V.t.needsUpdate = true; } }
  const libroEn = (uv) => { const c = Math.floor(uv.x*COLS), f = Math.floor((1 - uv.y)*FILS); return Math.min(20, f*COLS + c); };
  return { g, m, vivo, animar, tocables, tapasPos, libroEn, caja:{ x:X - .15, z0:zF + .15, z1:Z1 - .15, y0:.15, y1:Y - .25 }, sinRico:[m.tapa, m.funda, m.pantalla, m.foco] };
}
