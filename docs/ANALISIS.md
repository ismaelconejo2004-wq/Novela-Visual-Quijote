# Análisis de *Quijote · Línea 1605*

Documento de trabajo para la propuesta de TFG. Recoge qué es la novela visual, cómo está construida, qué tiene de valioso, qué fallos se encontraron al analizarla y qué se ha mejorado. Al final hay propuestas para seguir y una idea de cómo plantearlo en la memoria.

---

## 1. Qué es

Una novela visual para navegador que adapta *Don Quijote de la Mancha* desde la primera salida (I, 1) hasta la muerte de Alonso Quijano (II, 74). Toma prestado el esquema de las novelas visuales «de líneas temporales»: un medidor que indica en qué línea de la historia estás, encrucijadas y finales alternativos.

La idea central es convertir en mecánica de juego algo que está en el propio libro: **la lucha entre la historia verdadera y la apócrifa**.

- **El Fiel de Cide Hamete** marca 1.605000 (año de la primera parte) cuando la lectura sigue a Cervantes y se acerca a 1.614000 (año del Quijote de Avellaneda) cuando se desvía.
- **Las tres voces** (el Caballero, la Razón y Sancho) son las tres opciones de cada encrucijada. Solo una cuenta lo que pasa en la novela.
- **El Impostor**, una sombra de tinta, personifica a Avellaneda y aparece cuando la historia se tuerce.
- Si se elige mal, se lee una rama «apócrifa» y el manuscrito vuelve atrás («la tinta se retira»). Algunas ramas llevan a uno de los 6 finales apócrifos.

El planteamiento aprovecha recursos metaficcionales del Quijote: Cide Hamete como autor ficticio, el segundo autor que compra los cartapacios en el Alcaná, la conciencia de los personajes de ser leídos (II, 3), la denuncia del libro falso (II, 59 y II, 72) y la péñola colgada de la espetera (II, 74).

## 2. Cifras

| | |
|---|---|
| Capítulos | Prólogo + 14 |
| Líneas de texto (camino principal) | 392 (518 contando las ramas) |
| Citas literales de Cervantes | 237 (140 de la Primera parte, 96 de la Segunda, 1 en una rama) |
| Proporción de texto literal | 46 % de todas las líneas |
| Encrucijadas | 15 (una por capítulo) |
| Finales | 7: 1 verdadero, 1 «sin historia», 5 apócrifos |
| Notas del cuaderno (glosario) | 58 |
| Hitos | 5 |
| Fondos | 30, todos dibujados con código (SVG) |
| Personajes con dibujo | 26 (25 sprites distintos) |

Reparto de la voz correcta: **Caballero 9 · Razón 3 · Sancho 3**. Tiene sentido narrativo (la novela la mueve la locura de don Quijote), pero hace que el jugador pueda acertar casi siempre eligiendo al Caballero. Ver §6.

Las citas se concentran al principio (31 de 35 líneas del capítulo I) y escasean en la Segunda parte (6 de 20 en el cap. VIII, 7 de 26 en el retablo), donde se resume más.

## 3. Arquitectura técnica

Es una web estática, sin dependencias ni compilación: HTML, CSS y JavaScript «a pelo». Se abre con doble clic o se publica en GitHub Pages.

```
index.html          la página: escenario de 1600×900 escalado con una variable CSS (--k)
css/estilos.css     aspecto: marcos pixelados (border-image), animaciones, ventanas
js/datos.js         personajes, voces, glosario, finales, hitos, lugares
js/guion.js         el guion completo, escrito en un pequeño lenguaje propio
js/fondos.js        30 fondos generados en SVG con funciones y pasados a pixel art (400×225)
js/ambiente.js      partículas animadas a la misma resolución que el fondo
js/motor.js         el intérprete del guion: estado, texto, encrucijadas, guardado, menús
herramientas/       validar.js: comprobación automática del guion
```

**El guion como datos.** Cada capítulo es una lista de pasos creados con funciones de una letra: `N` (narración), `D` (diálogo), `F` (fondo), `E`/`S` (entra/sale personaje), `V` (encrucijada), `C`/`X` (opción correcta / apócrifa), `ET` (etiqueta), `REL` (volver a la encrucijada), `FIN`, `GL` (nota al cuaderno), `DIV` (ajustar el Fiel)… Una línea con referencia (`'I-8'`) es cita literal y el juego la marca con ❦. Separar guion y motor permite corregir el texto sin tocar el código, y es lo que hace posibles el validador y el Florilegio.

**El motor** es una máquina de estados sencilla. El estado de la partida (`S`) guarda capítulo, paso, escena (fondo, actores, objeto), valor del Fiel, opciones ya tachadas y una copia de la última encrucijada para poder volver. El progreso global (finales, notas, líneas leídas, partidas) va a `localStorage`, con migraciones de versión cuando cambia el guion.

**Recursos**: sprites en pixel art propios (personajes, retratos, objetos, iconos de lugares y logros, marcos de interfaz) y sonidos sintetizados con Web Audio, sin archivos de audio.

## 4. Puntos fuertes

1. **Fidelidad comprobable.** Casi la mitad del texto es literal y cada cita lleva parte y capítulo. Se revisaron las citas contra el texto: son correctas, salvo el dato del retablo que se corrige más abajo.
2. **La mecánica sale del libro.** El Fiel 1605/1614, el Impostor y la declaración de Álvaro Tarfe no son adornos: escenifican la respuesta de Cervantes a Avellaneda. El final cierra el círculo con el testamento («perdone la ocasión…») y la péñola.
3. **Los errores enseñan.** Cada rama apócrifa termina con una frase de la péñola que explica *por qué* esa no es la historia («Un caballero que no se ofende no llega nunca a caballero»). Equivocarse es otra forma de leer.
4. **Hilos que atraviesan la obra**: Ginés («¿cómo puede estar acabado, si aún no está acabada mi vida?») reaparece en el retablo y en la muerte de don Quijote; la mujer de Sancho con tres nombres anticipa la crítica a Avellaneda; «seguid vuestra historia línea recta» conecta con el Fiel.
5. **Valor didáctico**: glosario de 58 términos de época que se desbloquean al leer.
6. **Técnicamente ligera y accesible**: sin instalar nada, funciona sin conexión, guarda partidas y tiene las funciones típicas del género (auto, saltar lo leído, historial, ocultar interfaz).

## 5. Problemas encontrados y corregidos

El análisis se hizo leyendo todo el código y el guion, con un validador automático y con una lectura completa en un navegador automatizado (Playwright), con capturas en escritorio y en móvil.

| Problema | Corrección |
|---|---|
| **Las ventanas abiertas desde la pantalla de título** (Cuaderno, Finales, Ajustes…) quedaban por debajo del título, que se veía encima del texto. | Se pone la capa de ventanas por encima (`z-index`). |
| **Los avisos del cuaderno se apilaban** en el centro de arriba: al principio salían cinco a la vez, tapaban la barra de botones y la pregunta de la encrucijada. | Se agrupan las notas que llegan juntas en un solo aviso, se colocan a la izquierda bajo el Fiel, se muestran como mucho tres y se ocultan durante encrucijadas, carteles y finales. |
| La caja de texto y las ventanas mostraban **manchas claras**: la textura de 32 px del marco se estiraba a todo el panel. | Se dibuja solo el marco y el interior es un color liso. |
| **Dato erróneo en el retablo**: decía «cuatro reales y medio por Melisendra». En II, 26 ese es el precio del rey Marsilio; Melisendra cuesta «dos reales y doce maravedís». | Corregido. |
| **La respuesta correcta estaba en la carta central en 8 de 15 encrucijadas.** | Se reordenan tres encrucijadas (caps. III, VIII y XIII): ahora 5 / 5 / 5. Una migración mantiene bien las partidas guardadas. |
| «Lectura perfecta» se podía conseguir empezando desde el último capítulo. | Solo cuenta si la lectura empezó en el prólogo. |
| Al cargar una partida se perdía el historial. | El historial (últimas 80 líneas) se guarda con la partida. |
| Tras pulsar un botón con el ratón, Espacio lo volvía a pulsar; y con el teclado no se podía pulsar ningún botón de la barra. | Se quita el foco tras el clic; con Tab se puede usar cualquier botón. |
| En móvil vertical todo se veía diminuto. | Aviso para girar el dispositivo, con opción de seguir igualmente. |

## 6. Mejoras añadidas

- **Florilegio de Cervantes** (tecla Q y menú principal): reúne por capítulo todas las citas literales que el lector ya ha leído, con quién las dice y su referencia. Se genera solo a partir del guion.
- **Sobre la obra**: contexto histórico (1605 · 1614 · 1615), cómo se lee el Fiel y, sobre todo, **qué texto es de Cervantes y cuál es adaptación**, incluido el aviso de que Bárbara, Bramidán y la Casa del Nuncio resumen el Quijote de Avellaneda.
- **Accesibilidad**: los lectores de pantalla reciben cada línea completa (no letra a letra) y la pregunta de cada encrucijada; las ventanas se anuncian como diálogos y reciben el foco; contorno visible al navegar con teclado; etiquetas en los botones que solo tienen icono; si el sistema pide menos movimiento, se quitan temblores y parpadeos.
- **Validador del guion** (`node herramientas/validar.js`): comprueba que cada encrucijada tiene una sola opción correcta, que todas las ramas existen y terminan en vuelta atrás o en final, que existen todos los personajes, notas, hitos, fondos e imágenes, y que todos los finales se pueden alcanzar. Da también las cifras del §2.
- Menú principal en dos columnas para que quepan las nuevas opciones.
- **Renovación visual**:
  - Los fondos SVG se convierten en pixel art de verdad: se pasan a 400×225 con un tramado ordenado (Bayer 4×4), así que encajan con los sprites. También se ha añadido textura al suelo y a las paredes, y bruma en el horizonte.
  - Una capa de ambiente animado cambia según el lugar: polvo al sol, estrellas, luciérnagas, lluvia, brillos del mar, niebla, luz temblorosa de velas, tinta mágica y bandadas de pájaros. Se desactiva si el sistema pide menos movimiento.
  - Los personajes apoyan los pies en una misma línea de suelo, tienen sombra, respiran levemente, entran desde su lado y se oscurecen cuando no hablan.
  - Interfaz rediseñada:
    - paneles oscuros con filete dorado y esquinas ornamentadas, y una placa carmesí con el nombre de quien habla;
    - el Fiel tiene forma de contador de latón;
    - las voces se distinguen por color (Caballero naranja, Razón azul, Sancho verde);
    - carteles de capítulo con cinta;
    - pantalla de final con rayos;
    - ajustes con deslizadores e interruptores propios;
    - en el título, las siluetas de los dos protagonistas.
  - Se aprovechan imágenes que no se usaban: cinta, esquinas, florones, iconos de logros y mapa, y pergamino.

## 7. Lo que queda por hacer (propuestas)

Ordenadas de más a menos importante para un trabajo académico:

1. **Declarar la edición de referencia.** Las citas modernizan la ortografía de forma parecida a las ediciones actuales, pero en ningún sitio se dice de cuál salen. Para la memoria conviene fijarla (por ejemplo, la del Instituto Cervantes dirigida por Francisco Rico) y comprobar las citas contra ella.
2. **Evaluación con lectores.** El TFG ganaría mucho con una prueba con usuarios: un cuestionario antes y después (comprensión de episodios, vocabulario del cuaderno, conocimiento de Avellaneda) y una escala de usabilidad como la SUS. El propio juego ya registra en el navegador líneas leídas, finales y notas; se podría añadir una exportación anónima de esos datos.
3. **Equilibrar las voces.** El Caballero acierta 9 de 15 veces. Hay episodios donde la Razón o Sancho son los que llevan la historia (Sancho como juez en Barataria, el engaño de los duques, la cueva de Montesinos) y que podrían convertirse en encrucijadas.
4. **Huecos en la Primera parte.** Entre los caps. X y XVI (Marcela y Grisóstomo, los yangüeses) y entre XXIII y LII (Cardenio, Dorotea, el curioso impertinente, el cautivo) solo hay resumen. Son justo las novelas intercaladas, que podrían tratarse como «historias dentro de la historia».
5. ~~**Fuente tipográfica local.**~~ *Hecho:* la fuente IM Fell (licencia OFL) va ahora en `assets/fuentes/`; antes se descargaba de Google Fonts, que recibía la IP de cada lector (un tribunal de Múnich lo consideró contrario al RGPD en 2022).
6. **Imágenes sin usar**: hay iconos de lugares (Puerto Lápice, Campo de Criptana, Madrid, Sigüenza, Ateca) que no aparecen. Varios capítulos no tienen lugar asignado.
7. **Créditos y licencia**: indicar autoría de los sprites y del código, la licencia del proyecto y que el texto de Cervantes es de dominio público.
8. **Música y sonido ambiente**, hoy solo hay efectos sintetizados muy simples.
9. **Funcionar sin conexión** (aplicación web instalable), útil para usarla en un aula.

## 8. Cómo plantearlo en la propuesta de TFG

Una posible estructura:

- **Objetivo general**: diseñar y desarrollar una novela visual que acerque el Quijote a lectores jóvenes sin renunciar a la fidelidad al texto, convirtiendo en mecánica de juego su metaficción (Cide Hamete, Avellaneda).
- **Objetivos específicos**: adaptación del texto con criterio explícito de fidelidad (literal / resumen / invención señalada); diseño de la mecánica de las tres voces y del Fiel; implementación web accesible y sin instalación; evaluación con lectores.
- **Marco teórico**: metaficción en el Quijote; el Quijote de Avellaneda y la respuesta de Cervantes en la Segunda parte; adaptación y transmedialidad; novela visual y juegos narrativos; aprendizaje basado en juegos.
- **Metodología**: diseño iterativo (prototipo → prueba → corrección), con el validador automático como garantía de coherencia del guion y pruebas automatizadas en navegador.
- **Evaluación**: cuestionario previo y posterior, escala SUS y los datos de lectura que ya guarda el juego.
- **Resultados esperados**: la obra publicada, el análisis de fidelidad (las cifras del §2) y los resultados de la evaluación.
