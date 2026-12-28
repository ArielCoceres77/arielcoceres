// Ariel: su modelo 3D con esqueleto propio, boca que se abre, ojos que miran y parpadean, respiración y gestos.
import * as THREE from 'three';
import DATOS from './figura.bin'; import PIEL from './piel.webp'; import RELIEVE from './relieve.webp';

const ESC = 0.925, ALTO = 0.9519; // el modelo mide 1,90; se lleva a 1,76 m con los pies en el piso
export const HUESOS = { piernas:[0, -0.1, 0], cintura:[0, -0.05, 0], pecho:[0, 0.2, 0], cabeza:[0.012, 0.69, -0.005], hombroD:[-0.215, 0.53, -0.055], hombroI:[0.215, 0.53, -0.07], codoD:[-0.303, 0.165, -0.012], codoI:[0.308, 0.165, -0.045] };
const PADRE = { cintura:'piernas', pecho:'cintura', cabeza:'pecho', hombroD:'pecho', hombroI:'pecho', codoD:'hombroD', codoI:'hombroI' };

export function crearFigura(){
  const b = DATOS.buffer.slice(DATOS.byteOffset, DATOS.byteOffset + DATOS.byteLength), v = new DataView(b), n = v.getUint32(0, true), ni = v.getUint32(4, true), lo = [8, 12, 16].map(o => v.getFloat32(o, true)), hi = [20, 24, 28].map(o => v.getFloat32(o, true));
  let o = 32; const pq = new Uint16Array(b, o, n*3); o += n*6; const uv = new Uint16Array(b, o, n*2); o += n*4; o += (4 - o % 4) % 4; const idx = new Uint32Array(b, o, ni); o += ni*4; const nor = new Int8Array(b, o, n*4); o += n*4; const hu = new Uint8Array(b, o, n*4); o += n*4; const pe = new Uint8Array(b, o, n*4);
  const pos = new Float32Array(n*3); for (let i = 0; i < n*3; i++) pos[i] = lo[i % 3] + pq[i]/65535*(hi[i % 3] - lo[i % 3]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(hu, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(pe, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const tex = (s, color) => { const t = new THREE.TextureLoader().load(s); t.flipY = false; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mat = new THREE.MeshStandardMaterial({ map:tex(PIEL, 1), normalMap:tex(RELIEVE), normalScale:new THREE.Vector2(0.45, 0.45), roughness:0.86, metalness:0 });
  const U = { boca:{ value:new THREE.Vector4() }, ojos:{ value:new THREE.Vector4(0, 0, 0, 0) }, cejas:{ value:0 } }; // boca: abrir, ancho, redondo, cerrar · ojos: mirada x/y, cierre
  const h = {}; const lista = Object.keys(HUESOS).map(k => { const q = new THREE.Bone(); q.name = k; h[k] = q; return q; });
  for (const k in HUESOS){ const p = HUESOS[k], pp = PADRE[k] ? HUESOS[PADRE[k]] : [0, 0, 0]; h[k].position.set(p[0] - pp[0], p[1] - pp[1], p[2] - pp[2]); if (PADRE[k]) h[PADRE[k]].add(h[k]); }
  // orden de los pesos: 0 piernas, 1 cintura, 2 pecho, 3 cabeza, 4 hombroD, 5 hombroI, 6 codoD, 7 codoI
  const malla = new THREE.SkinnedMesh(g, mat); malla.add(h.piernas); malla.bind(new THREE.Skeleton(lista)); malla.castShadow = malla.receiveShadow = true; malla.frustumCulled = false; malla.scale.setScalar(ESC); malla.position.y = ALTO*ESC + 0.013;
  const raiz = new THREE.Group(); raiz.add(malla);

  // Se llama después de aplicar los efectos de cine: agrega boca y ojos al mismo material
  function animable(){
    const antes = mat.onBeforeCompile, clave = mat.customProgramCacheKey;
    mat.customProgramCacheKey = () => clave.call(mat) + 'ariel';
    mat.onBeforeCompile = (s, r) => { antes.call(mat, s, r); Object.assign(s.uniforms, { uBoca:U.boca, uOjos:U.ojos, uCejas:U.cejas });
      const comun = 'varying vec3 vR;float lineaBoca(vec3 p){float m=(p.x-.0133)/.034;return p.y-.7127+.0022*m*m;}\n';
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uBoca;uniform float uCejas;' + comun).replace('#include <begin_vertex>', `#include <begin_vertex>
 vR=position;{vec3 p=position;float fr=smoothstep(.03,.1,p.z)*step(.6,p.y);if(fr>0.){float m=(p.x-.0133)/.034,E=sqrt(max(1.-m*m,0.)),s=lineaBoca(p),ab=uBoca.x*(1.-.75*uBoca.w),cr=smoothstep(.0009,-.0009,s);
 float cara=1.-smoothstep(.035,.085,abs(p.x-.0133)),abajo=smoothstep(.0,-.012,s)*smoothstep(-.085,-.045,s);
 float baja=mix(E,1.,smoothstep(-.004,-.03,s))*cr*cara*smoothstep(-.088,-.05,s);
 transformed.y-=ab*.0135*baja*fr;transformed.z-=ab*.004*baja*fr;
 transformed.y+=(ab*.0028+uBoca.z*.0012)*E*(1.-cr)*exp(-max(s,0.)*70.)*fr;
 float lab=exp(-abs(s)*55.)*fr*(1.-smoothstep(1.,1.9,abs(m)));
 transformed.x+=(p.x-.0133)*(uBoca.y*.11-uBoca.z*.3)*lab;transformed.z+=(uBoca.z*.0055-uBoca.y*.0012)*lab*(1.-.5*m*m);
 transformed.y+=uBoca.y*.0016*smoothstep(.5,1.1,abs(m))*lab;
 float ce=exp(-pow((p.y-.806)/.008,2.))*fr*smoothstep(.062,.045,abs(p.x-.0118));transformed.y+=uCejas*.0032*ce;}}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uBoca,uOjos;float brilloOjo=0.;' + comun).replace('#include <color_fragment>', `#include <color_fragment>
 if(vR.z>.08&&vR.y>.66){float s=lineaBoca(vR),m=(vR.x-.0133)/.034,E=sqrt(max(1.-m*m,0.)),ab=uBoca.x*(1.-.75*uBoca.w)*E;
  float v=s/.0009;float hueco=smoothstep(1.,.9,abs(v))*smoothstep(.05,.16,ab);if(hueco>0.){vec3 c=vec3(.028,.006,.006);c=mix(c,vec3(.55,.49,.4)*(1.-.45*m*m),smoothstep(.22,.3,v)*smoothstep(1.02,.9,abs(m)*1.25)*smoothstep(.1,.35,ab));c=mix(c,vec3(.24,.055,.05),smoothstep(-.3,-.55,v)*(1.-smoothstep(.3,.75,abs(m))));diffuseColor.rgb=mix(diffuseColor.rgb,c,hueco);}
  else diffuseColor.rgb*=1.-.42*exp(-pow(s/.0011,2.))*step(abs(m),1.)*E;
  for(int k=0;k<2;k++){vec2 c=k==0?vec2(-.0223,.7885):vec2(.0458,.7885);vec2 q=vR.xy-c;float u=q.x/.0142,lid=1.-u*u;if(abs(u)<1.25&&abs(q.y)<.014){
   float ap=(1.-uOjos.z),arr=.0050*max(lid,0.)*mix(-.75,1.,ap),abj=-.0036*max(lid,0.);float aa=.0005;float den=smoothstep(arr+aa,arr-aa,q.y)*smoothstep(abj-aa,abj+aa,q.y)*step(abs(u),1.);
   vec2 g=q-uOjos.xy*vec2(.0034,.0014)-vec2(0.,.0004);float r=length(g);vec3 ojo=vec3(.62,.57,.52)*(1.-.35*u*u);ojo=mix(ojo,vec3(.052,.024,.011),smoothstep(.0050,.0044,r));ojo=mix(ojo,vec3(.10,.048,.02),smoothstep(.0044,.0034,r)*.6);ojo=mix(ojo,vec3(.004),smoothstep(.0022,.0018,r));ojo*=mix(.45,1.,smoothstep(0.,.0032,arr-q.y));ojo+=vec3(.9)*smoothstep(.0008,.0004,length(g-vec2(-.0014,.0016)));
   diffuseColor.rgb=mix(diffuseColor.rgb,ojo,den);brilloOjo=max(brilloOjo,den);
   diffuseColor.rgb*=1.-.8*exp(-pow((q.y-arr)/.0008,2.))*smoothstep(1.08,.9,abs(u));diffuseColor.rgb*=1.-.3*exp(-pow((q.y-abj)/.0007,2.))*smoothstep(1.,.8,abs(u));diffuseColor.rgb*=1.-.28*exp(-pow((q.y-arr-.0026)/.0008,2.))*smoothstep(1.1,.8,abs(u));}}
 }`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n roughnessFactor=mix(roughnessFactor,.18,brilloOjo);'); };
    mat.needsUpdate = true;
  }
  return { raiz, malla, h, U, mat, animable, alturaCabeza:(HUESOS.cabeza[1] + ALTO + 0.1)*ESC };
}
