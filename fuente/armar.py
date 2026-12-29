#!/usr/bin/env python3
"""Junta todo en un solo index.html que anda sin internet: python3 armar.py"""
import subprocess,base64,pathlib
D=pathlib.Path(__file__).parent; b=lambda f,m:f'data:{m};base64,'+base64.b64encode((D/f).read_bytes()).decode()
subprocess.run(['node_modules/.bin/esbuild','app.js','--bundle','--minify','--format=iife','--target=es2022','--charset=utf8','--loader:.jpg=dataurl','--loader:.webp=dataurl','--loader:.bin=binary','--outfile=/tmp/app.min.js','--log-level=error'],cwd=D,check=True)
h=(D/'tpl.html').read_text(); F='node_modules/@fontsource/'
for k,v in {'__RETRATO__':b('retrato.jpg','image/jpeg'),'__ICONO__':b('icono.png','image/png'),'__F1__':b(F+'shrikhand/files/shrikhand-latin-400-normal.woff2','font/woff2'),'__F2__':b(F+'alegreya-sans/files/alegreya-sans-latin-400-normal.woff2','font/woff2'),'__F3__':b(F+'alegreya-sans/files/alegreya-sans-latin-700-normal.woff2','font/woff2'),'__JS__':pathlib.Path('/tmp/app.min.js').read_text().replace('</script','<\\/script')}.items(): h=h.replace(k,v)
(D.parent/'index.html').write_text(h); print('index.html',len(h)//1024,'KB')
