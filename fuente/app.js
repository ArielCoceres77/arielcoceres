// Arranque: primero el retrato y la charla; después, el estudio en 3D.
import { $, ui } from './base.js';

const retrato = $('retrato'), CLAVE = 'estudio-arranque';
const guardar = v => { try { v ? localStorage.setItem(CLAVE, v) : localStorage.removeItem(CLAVE); } catch {} };
let limpieza = 0, trabado = false; try { trabado = localStorage.getItem(CLAVE) === '1'; } catch {}

// Sin 3D: queda el retrato, y se puede charlar y recorrer igual
function sinEscena(motivo){
  console.warn('Sin escena 3D:', motivo);
  $('escena').hidden = true; $('btnCalidad').hidden = $('btnFrente').hidden = true; retrato.classList.remove('visto'); $('ayuda').textContent = 'Tu navegador no pudo abrir el estudio en 3D, pero podemos charlar igual.';
  $('ayuda').classList.remove('visto'); setTimeout(() => $('ayuda').classList.add('visto'), 7000);
}
async function arrancar(){
  guardar('1');
  try {
    const { iniciarEscena } = await import('./escena.js');
    iniciarEscena({ trabado, alMostrar(){ $('ayuda').textContent = 'Arrastrá para mirar el estudio. Tocá un libro o una guitarra.'; retrato.classList.add('visto'); limpieza = setTimeout(() => guardar(''), 4000); }, alFallar(m){ clearTimeout(limpieza); guardar('1'); sinEscena(m); } });
  } catch (e){ guardar(''); sinEscena(e); }
}
$('ayuda').textContent = 'Abriendo el estudio…';
// Dos cuadros de espera para que el retrato ya se vea mientras se arma el 3D
requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(arrancar, 30)));
