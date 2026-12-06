# Quijote · Línea 1605

Novela visual sobre *Don Quijote de la Mancha*, inspirada en el género de las novelas visuales "científicas" (medidor de líneas temporales, encrucijadas, finales alternativos), pero con su propio planteamiento y fiel al texto de Cervantes.

## Cómo jugar
**Jugar en línea:** https://ismaelconejo2004-wq.github.io/Novela-Visual-Quijote/

O abre `index.html` en el navegador (doble clic). No necesita instalar nada.

- **Avanzar:** clic, Espacio o Intro.
- **Las tres voces:** en cada encrucijada hablan la voz del **Caballero**, la de la **Razón** y la de **Sancho**. Solo una cuenta lo que de verdad pasó en la novela. Teclas 1-2-3.
- **El Fiel de Cide Hamete:** el medidor de arriba. **1.605000** (año de la primera parte) = historia verdadera. **1.614000** (año del Quijote falso de Avellaneda) = historia apócrifa.
- Si eliges mal, lees la versión "apócrifa" y el manuscrito vuelve a la encrucijada (la opción queda tachada). Algunas elecciones llevan a un **final alternativo**.
- Teclas: A automático · S saltar (o mantener Ctrl) · L historial · C cuaderno · Q florilegio · H ocultar el texto · F pantalla completa · Esc menú.

## Contenido
- Prólogo + 14 capítulos, de la primera salida (I, 1) a la muerte de Alonso Quijano (II, 74), con el retablo de maese Pedro (II, 25-27).
- **7 finales**: 1 verdadero y 6 apócrifos (entre ellos el de Avellaneda: la Casa del Nuncio).
- **Cuaderno del segundo autor**: 58 notas que explican palabras y nombres de la época.
- **Florilegio de Cervantes**: reúne, por capítulo, las 237 citas literales a medida que se leen.
- **Sobre la obra**: contexto (1605 · 1614 · 1615) y qué parte del texto es de Cervantes y cuál es adaptación.
- Las frases marcadas con ❦ son **texto literal de Cervantes**, con su parte y capítulo. El resto resume o adapta la novela; las ramas falsas están avisadas como apócrifas.
- El progreso, los finales y 6 huecos de partida (con su historial) se guardan en el navegador.

## Estructura del código
- `index.html` → la página.
- `css/estilos.css` → aspecto visual.
- `js/datos.js` → personajes, voces, cuaderno, finales y hitos.
- `js/guion.js` → **el guion completo** (para corregir o añadir texto, se toca solo este archivo).
- `js/fondos.js` → fondos dibujados por código (SVG que se convierte en pixel art de 400×225 con tramado).
- `js/ambiente.js` → animación ambiental sobre el fondo (polvo, estrellas, luciérnagas, lluvia, velas, pájaros…).
- `js/motor.js` → el motor que lo hace funcionar.
- `herramientas/validar.js` → comprueba el guion: `node herramientas/validar.js` (ramas, notas, personajes, imágenes, finales).
- `docs/ANALISIS.md` → análisis de la novela y de las mejoras, pensado para la memoria del TFG.
- `assets/fuentes/` → fuente IM Fell incluida en el proyecto (licencia OFL), sin depender de Google Fonts.
- `assets/` → sprites copiados de `proyectos/Proyecto DQ/Sprites/` (versiones pequeñas `_1x`). Don Quijote a caballo y Sancho con el rucio salen de los archivos de Piskel.
