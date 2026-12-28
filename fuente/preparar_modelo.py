#!/usr/bin/env python3
"""Prepara el modelo de Ariel: afina la malla en la boca, calcula huesos y pesos, limpia la textura y arma figura.bin + piel.webp"""
import numpy as np,cv2,subprocess,ctypes,struct
d=np.load('malla.npz');P=d['P'].astype(float);N=d['N'].astype(float);U=d['U'].astype(float);I=d['I'].reshape(-1,3).astype(int)
CX,CY=.0133,.7127
s_=lambda p:p[:,1]-CY+.0022*((p[:,0]-CX)/.034)**2
def subdividir(zona):
    global P,N,U,I
    E=np.sort(np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]],1); ue,inv=np.unique(E,axis=0,return_inverse=True); inv=inv.reshape(-1).reshape(3,-1).T
    m=(P[ue[:,0]]+P[ue[:,1]])/2; l=np.linalg.norm(P[ue[:,0]]-P[ue[:,1]],axis=1); k=zona(m,l)
    idx=np.full(len(ue),-1); idx[k]=len(P)+np.arange(k.sum()); a,b=ue[k].T
    P=np.r_[P,m[k]]; n=N[a]+N[b]; N=np.r_[N,n/np.linalg.norm(n,axis=1,keepdims=True)]; U=np.r_[U,(U[a]+U[b])/2]
    R=[]; M=idx[inv]
    q=(M<0).all(1); base=I[q]
    for (a,b,c),(ab,bc,ca) in zip(I[~q],M[~q]):
        for _ in range(3): # rotar hasta un caso canónico
            t=(ab>=0,bc>=0,ca>=0)
            if t in((True,False,False),(True,True,False),(True,True,True)): break
            a,b,c,ab,bc,ca=b,c,a,bc,ca,ab
        if t==(True,)*3: R+=[(a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca)]
        elif t[1]: R+=[(a,ab,c),(ab,bc,c),(ab,b,bc)]
        else: R+=[(a,ab,c),(ab,b,c)]
    I=np.r_[base,np.array(R)]
for paso in range(6):
    def z(m,l):
        en=(abs(m[:,0]-CX)<.05)&(m[:,2]>.09)&(m[:,1]>.675)&(m[:,1]<.745); s=s_(m); ti=(abs(m[:,0]-CX)<.036)&(m[:,2]>.1)
        return (en&(l>.0042))|(ti&(abs(s)<.0045)&(l>.0017))|(ti&(abs(s)<.0018)&(l>.00065))
    subdividir(z); print(paso,len(P),len(I))
# --- huesos: 0 piernas 1 cintura 2 pecho 3 cabeza 4/5 hombro 6/7 antebrazo (− = derecha de Ariel)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
x,y,zz=P.T
import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc
E=np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]; _,uni=np.unique(P.round(5),axis=0,return_inverse=True); uni=uni.reshape(-1)
TOPE=.262; q=(y[E]<TOPE).all(1); e=uni[E[q]]; n=uni.max()+1; _,lab=cc(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)),False); lab=lab[uni]
abajo=np.zeros(len(P),bool)
for sg in(-1,1):
    j=np.argmin(np.linalg.norm(P-np.array([sg*.31,.05,.0]),axis=1)); c=lab==lab[j]; print('brazo',sg,c.sum(),P[c].min(0).round(3),P[c].max(0).round(3)); abajo|=c&(y<TOPE)
sube=ss(.165,.275,abs(x)+.10*ss(.42,.25,y)*0)*ss(.66,.5,y)
arm=np.where(y<TOPE,abajo.astype(float),sube)
# transición suave en la axila

# por encima de la axila el peso se difunde sobre la malla, sin escalones
A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[uni[E[:,0]],uni[E[:,1]]],np.r_[uni[E[:,1]],uni[E[:,0]]])),shape=(n,n)).tocsr(); A.data[:]=1; gr=np.asarray(A.sum(1)).ravel(); gr[gr==0]=1
v=np.zeros(n); v[uni]=arm; fijo=np.zeros(n,bool); fijo[uni]=(y<TOPE-.03)|(y>.62)|(abs(x)<.14)
for _ in range(60): v=np.where(fijo,v,A@v/gr)
arm=v[uni]
salto=(abs(arm[E[:,0]]-arm[E[:,1]])>.6); print('bordes con salto',salto.sum(), P[E[salto][:,0]][:5])
W=np.zeros((len(P),8)); cab=ss(.645,.735,y+.45*zz)*(y>.6)
ci=ss(-.12,.05,y); pe=ss(.05,.4,y); ab=ss(.215,.125,y)
L=(x>0); 
W[:,0]=1-ci; W[:,1]=ci*(1-pe); W[:,2]=ci*pe
W*= (1-arm)[:,None]; 
for k,m in((4,~L),(5,L)): W[m,k]=arm[m]*(1-ab[m]); W[m,k+2]=arm[m]*ab[m]
W*=(1-cab)[:,None]; W[:,3]=cab
o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); w8=np.round(w*255).astype(int); w8[:,0]+=255-w8.sum(1)
# --- mapa de posiciones en la textura
T=2048
open('/tmp/r.c','w').write('''#include <math.h>
void r(int n,const int*I,const double*U,const double*P,const double*N,int T,float*O){for(int k=0;k<n;k++){int a=I[3*k],b=I[3*k+1],c=I[3*k+2];double ax=U[2*a]*T,ay=U[2*a+1]*T,bx=U[2*b]*T,by=U[2*b+1]*T,cx=U[2*c]*T,cy=U[2*c+1]*T,D=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(fabs(D)<1e-9)continue;int x0=floor(fmin(ax,fmin(bx,cx)))-1,x1=ceil(fmax(ax,fmax(bx,cx)))+1,y0=floor(fmin(ay,fmin(by,cy)))-1,y1=ceil(fmax(ay,fmax(by,cy)))+1;for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){if(x<0||y<0||x>=T||y>=T)continue;double px=x+.5,py=y+.5,v=((px-ax)*(cy-ay)-(cx-ax)*(py-ay))/D,w=((bx-ax)*(py-ay)-(px-ax)*(by-ay))/D,u=1-v-w,e=-.15;if(u<e||v<e||w<e)continue;float*o=O+7*(y*T+x);if(o[6]>0&&!(u>=0&&v>=0&&w>=0))continue;for(int i=0;i<3;i++){o[i]=u*P[3*a+i]+v*P[3*b+i]+w*P[3*c+i];o[3+i]=u*N[3*a+i]+v*N[3*b+i]+w*N[3*c+i];}o[6]=1;}}}''')
subprocess.run('gcc -O3 -shared -fPIC -o /tmp/r.so /tmp/r.c -lm',shell=True,check=True); lib=ctypes.CDLL('/tmp/r.so'); O=np.zeros((T,T,7),np.float32); p_=lambda a:a.ctypes.data_as(ctypes.c_void_p)
Ii=I.astype(np.int32).copy('C'); lib.r(len(Ii),p_(Ii),p_(U.copy('C')),p_(P.copy('C')),p_(N.copy('C')),T,p_(O))
im=cv2.resize(cv2.imread('img0.jpeg'),(T,T),interpolation=cv2.INTER_CUBIC).astype(np.float32); X,Y,Z,NX,NY,NZ,V=[O[...,i] for i in range(7)]; V=V>0
lum=im.mean(2)
# 1) remera: se borra la estampa y va el logo de DIA
rem=V&(Y>-.02)&(Y<.62)&(abs(X)<.25)&(Z>-.03)&((im.max(2)-im.min(2))<48)&~((abs(X)>.2)&(Y<.25))
marca=cv2.dilate((rem&(lum>40)).astype(np.uint8),np.ones((9,9)))>0; marca&=rem
tela=np.median(im[rem&(lum<30)],0); print('tela',tela); arr=cv2.GaussianBlur(np.random.default_rng(3).normal(0,1,(T,T)).astype(np.float32),(0,0),1.2)*2
im[marca]=(tela+arr[...,None])[marca]
lg=cv2.imread('../fuente/logo.png',cv2.IMREAD_UNCHANGED).astype(np.float32); lh,lw=lg.shape[:2]; an=.21; al=an*lh/lw; cx0,cy0=0.0,.335
mx=((X-cx0)/an+.5)*lw; my=(.5-(Y-cy0)/al)*lh; zona=V&(Z>.05)&(NZ>.1)&(mx>-40)&(mx<lw+40)&(my>-40)&(my<lh+40)
pad=60; L2=cv2.copyMakeBorder(lg,pad,pad,pad,pad,cv2.BORDER_CONSTANT,value=(0,0,0,0)); halo=cv2.GaussianBlur(L2[...,3],(0,0),9)
sm=lambda a:cv2.remap(a,(mx+pad).astype(np.float32),(my+pad).astype(np.float32),cv2.INTER_LINEAR)
A=sm(L2)*1.0; ha=sm(halo)/255*.42; a=(A[...,3]/255)[...,None]; q=zona
im[q]=(im*(1-ha[...,None])+235*ha[...,None])[q]; im[q]=(im*(1-a)+A[...,:3]*a)[q]
# 2) cara afeitada: se aclara la barba hacia el tono de la piel de la mejilla
mej=V&(abs(Y-.76)<.012)&(abs(X-CX)>.035)&(abs(X-CX)<.06)&(Z>.08); piel=np.median(im[mej],0); print('piel BGR',piel)
frente=V&(Z>.02)&(Y>.64)&(Y<.76); s=Y-CY+.0022*((X-CX)/.034)**2; m=(X-CX)/.034
labio=np.exp(-(s/.0052)**2)*np.clip(1.25-abs(m)**3,0,1)
k=ss(.758,.735,Y)*ss(.64,.668,Y)*ss(.02,.07,Z)*(1-np.clip(labio*1.25,0,1)); osc=np.clip((piel.mean()-im.mean(2))/40,0,1); 
base=cv2.GaussianBlur(im,(0,0),14); piel2=piel*np.array([.9,.885,.88]); mezcla=.35*base+.65*piel2+(im-cv2.GaussianBlur(im,(0,0),5))*.55
kk=(k*(.5+.4*osc))[...,None]; im=np.where(frente[...,None],im*(1-kk)+mezcla*kk,im)
rojo=np.array([98,96,168],np.float32); kl=(labio*.38*frente*(abs(m)<1.12))[...,None]; im=im*(1-kl)+rojo*kl
# 3) ojos: se limpia el ojo pintado; el nuevo lo dibuja el sombreador
for ex in(-.0223,.046):
    e=((X-ex)/.0175)**2+((Y-.7885)/.0088)**2; ke=(np.clip(1.5-e,0,1)*(V&(Z>.08)))[...,None]; im=im*(1-ke)+piel*np.array([.8,.79,.82])*ke
# relleno fuera de las islas
im=np.clip(im,0,255).astype(np.uint8); m0=V.astype(np.uint8); 
for _ in range(10):
    dil=cv2.dilate(im*m0[...,None],np.ones((3,3))); m1=cv2.dilate(m0,np.ones((3,3))); n=(m1>0)&(m0==0); im[n]=dil[n]; m0=m1
from PIL import Image
Image.fromarray(im[...,::-1]).save('../fuente/piel.webp',quality=86,method=6); Image.open('img2.jpeg').save('../fuente/relieve.webp',quality=80); Image.open('img1.jpeg').resize((512,512)).save('../fuente/rugosidad.webp',quality=70)
# --- binario: posiciones u16, normales i8, uv u16, huesos u8, pesos u8, índices u32
lo,hi=P.min(0),P.max(0); f=open('../fuente/figura.bin','wb'); f.write(struct.pack('<II6f',len(P),I.size,*lo,*hi))
f.write(np.round((P-lo)/(hi-lo)*65535).astype('<u2').tobytes()+np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes()); f.write(b'\0'*(-f.tell()%4)); f.write(I.astype('<u4').tobytes()); f.write(np.c_[np.round(N*127).astype('i1'),np.zeros(len(N),'i1')].tobytes()+o.astype('u1').tobytes()+w8.astype('u1').tobytes()); f.close()
import os; print([(a,os.path.getsize('../fuente/'+a)//1024) for a in('figura.bin','piel.webp','relieve.webp','rugosidad.webp')])
