# Ariel Cóceres, humano digital

![Ariel en su estudio](portada.jpg)

Conversá por voz con el humano digital de Ariel Cóceres: profe de Lengua y de IA, escritor, músico y locutor de El Colorado, Formosa. Te recibe en su estudio, entre sus libros, sus dos guitarras, sus vinilos, sus casetes y sus CD.

**Abrirlo:** https://arielcoceres77.github.io/arielcoceres/

## Cómo se usa
- **Hablar**: charla por voz (pide el micrófono y necesita internet). También se le puede escribir.
- **Libros, Guitarras, Vinilos, Casetes y CD, Radio, Familia**: recorren el estudio. También se puede tocar cualquier tapa.
- **Preguntarle por esto**: le manda la pregunta sobre lo que estás mirando.
- **Escuchar un saludo sin conectarse**: usa la voz del dispositivo y no gasta créditos.
- **Imagen**: cambia la calidad. En automática, se adapta sola a cada celular o computadora.

El estudio funciona sin internet; solo la conversación necesita conexión.

## Cómo está hecho
Un solo `index.html` con todo adentro. El código está en `fuente/`:

| Archivo | Qué es |
| --- | --- |
| `estudio.js` | La habitación, la biblioteca con las tapas, las guitarras y los objetos retro |
| `figura.js`, `figura.bin`, `piel.webp` | La figura, su esqueleto, la boca y los ojos |
| `cine3d.js` | Los efectos de cine: luz, sombras, resplandor, oclusión, tonos ACES |
| `app.js` | Arranque: muestra el retrato, abre el 3D y, si falla, deja la charla andando |
| `base.js` | Botones, conversación con ElevenLabs y sincronía de labios (no depende del 3D) |
| `escena.js` | Cámara, luces, animación y control de fallas del estudio 3D |
| `retrato.jpg` | La imagen que se ve al abrir y cuando el equipo no puede con el 3D |
| `armar.py` | Junta todo: `npm install && python3 armar.py` |

Copyleft · Adustiones Libertarias · DIA, Didáctica con IA
