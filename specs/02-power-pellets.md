# SPEC 02 — Power Pellets

> **Estado:** Aprobado  
> **Dependencias:** SPEC 01 — Cuatro fantasmas con comportamientos distintos  
> **Fecha:** 2026-12-21  
> **Objetivo:** Al comer un Power Pellet, Pac-Man dispone de 8 segundos para perseguir y comerse a los fantasmas fuera del corral.

## Alcance

- **Laberinto y victoria.** Cuatro Power Pellets sustituyen puntos normales en las casillas `(1,3)`, `(26,3)`, `(1,23)` y `(26,23)`. Se dibujan más grandes. Para ganar hay que recoger todos los puntos y pellets; no hace falta comerse ningún fantasma.
- **Activación.** Cada pellet otorga **50 puntos** y activa el poder de inmediato. Si Pac-Man recoge otro mientras el poder está activo, el reloj vuelve a 8 segundos y el combo empieza de cero. Si recoge un pellet justo al tocar un fantasma, el pellet tiene prioridad.
- **Huida.** Mientras dura el poder, los fantasmas fuera del corral se vuelven azules. En cada cruce eligen la salida que más los aleje de Pac-Man por un camino transitable, incluido el túnel. Parpadean durante los últimos 2 segundos. Un fantasma que sale del corral con el poder activo también se vuelve vulnerable.
- **Capturas.** Los fantasmas comidos durante un mismo combo otorgan **200, 400, 800 y 1600 puntos**, en ese orden. Cada fantasma capturado vuelve inmediatamente al corral y espera allí hasta que termine el poder, incluso si otro pellet prolonga la espera.
- **Fin del poder.** Los fantasmas recuperan su color y comportamiento habituales. Los capturados pueden volver a salir. **Reiniciar** restaura los cuatro pellets y deja el reloj y el combo en cero.

**Fuera del alcance:** colocación aleatoria de pellets y animación de ojos que regresan al corral.

## Modelo de datos

- `MAZE_STR` en `src/js/maze.js`: el símbolo `o` representa un Power Pellet. Al consumirlo, se vacía la casilla en `game.grid`, la copia de la partida.
- `game.powerRemainingMs` en `src/js/game.js`: milisegundos de poder restantes. Cero indica que no hay poder activo.
- `game.ghostCombo` en `src/js/game.js`: cantidad de fantasmas capturados desde el último pellet durante el poder activo.
- La fase de cada fantasma distingue la espera tras una captura de la espera inicial para salir del corral. Su rol se conserva en ambos casos.

## Plan de implementación

1. En `src/js/maze.js`, colocar y reconocer los cuatro pellets. En `src/js/render.js`, dibujarlos más grandes que un punto normal. En `src/js/game.js`, otorgar 50 puntos al consumir uno e incluirlo en el conteo de coleccionables pendientes.
2. En `src/js/game.js`, activar el reloj y reiniciar el combo al consumir un pellet. Usar tiempo de juego en milisegundos, no fotogramas. Resolver el consumo antes de las colisiones para aplicar la captura y el puntaje correctos.
3. Añadir la huida temporal y la espera tras una captura. Restaurar el comportamiento propio de cada fantasma al expirar el reloj. En `src/js/render.js`, usar ese mismo reloj para el color y el parpadeo.

## Criterios de aceptación

- [ ] Al pulsar **Start** se distinguen cuatro pellets. Recoger uno lo elimina y suma exactamente 50 puntos.
- [ ] Si Pac-Man recoge un pellet y toca un fantasma en el mismo instante, conserva la vida y gana 250 puntos: 50 por el pellet y 200 por la captura.
- [ ] En un cruce con dos salidas a distinta distancia de Pac-Man, un fantasma vulnerable elige la que lo deja más lejos por camino transitable.
- [ ] Tras 6 segundos comienza el parpadeo. Al cumplirse 8 segundos, un fantasma que siga fuera recupera su color y vuelve a ser peligroso.
- [ ] Comer otro pellet a falta de 1 segundo deja **8 segundos**, no 9. La siguiente captura vuelve a valer 200 puntos.
- [ ] Comer los cuatro fantasmas con un solo pellet suma **3050 puntos** contando el pellet. Ninguno vuelve a salir antes de que termine el poder.
- [ ] Si solo queda un pellet, la partida continúa hasta recogerlo. Tras **Reiniciar**, vuelven los cuatro pellets, las tres vidas y el puntaje cero.

## Decisiones

- Los pellets tienen posiciones fijas para que el jugador pueda planear su ruta.
- Un segundo pellet renueva el poder sin acumular tiempo. El parpadeo avisa cuándo termina la oportunidad de perseguir fantasmas.
- El combo premia encadenar capturas. El regreso inmediato al corral y la espera impiden puntuar repetidamente con el mismo fantasma durante el poder.
