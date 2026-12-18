# SPEC 01 — Cuatro fantasmas con comportamientos distintos

> **Estado:** Aprobado  
> **Dependencias:** Ninguna  
> **Fecha:** 2026-12-17  
> **Objetivo:** Que el jugador pueda reconocer a cada uno de los cuatro fantasmas por cómo se mueve y decidir cómo esquivarlo.

## Alcance

La partida tendrá exactamente cuatro fantasmas. Cada uno conservará su color y su comportamiento durante toda la partida:

| Fantasma | Empieza a salir | Comportamiento fuera del corral |
|---|---:|---|
| Rojo · Perseguidor | 0 s | Al llegar al centro de cada casilla, elige un paso por un camino de longitud mínima hasta la casilla actual de Pac-Man. Puede dar media vuelta, rodear una pared o usar el túnel. Conserva `GHOST_SPEED`. |
| Rosa · Emboscador | 1.5 s | Busca un camino hasta la casilla situada cuatro pasos por delante de Pac-Man en su dirección actual. Si una pared o la puerta impiden a Pac-Man avanzar esos cuatro pasos, apunta a la última casilla que podría alcanzar sin girar. |
| Cian · Patrullero | 3 s | Visita en orden los puntos de un circuito fijo. Al alcanzar el último vuelve al primero. Su destino no depende de Pac-Man. |
| Naranja · Impredecible | 4.5 s | Elige al azar entre las salidas transitables, excluida la dirección de regreso. Solo da media vuelta si no hay otra salida. |

Los tiempos se cuentan desde **Start**. Hasta su turno, cada fantasma permanece visible e inmóvil en su casilla del corral. Cuando le toca, se dirige a la puerta y empieza a usar su comportamiento propio una vez fuera.

Tras perder una vida, si quedan vidas, todos vuelven a sus posiciones iniciales, el reloj vuelve a cero y el cian retoma su circuito desde el primer destino. Se conservan el puntaje y los puntos pendientes. **Reiniciar** crea una partida nueva.

**Fuera del alcance:** cambios al laberinto, controles, poderes, niveles de dificultad y reglas de puntaje o victoria.

## Modelo de datos

- `GHOST_STARTS` en `src/js/maze.js`: cuatro entradas con `x`, `y`, `kind` y `releaseMs`. Los roles son `hunter`, `ambusher`, `patrol` y `random`; sus demoras son 0, 1500, 3000 y 4500 ms respectivamente.
- `PATROL_POINTS` en `src/js/maze.js`: secuencia de casillas `{ x, y }` transitables y conectadas fuera del corral.
- `game.ghosts` en `src/js/game.js`: cada fantasma conserva posición, dirección, velocidad y rol. Su fase puede ser `waiting`, `exiting` o `active`. El patrullero guarda además el índice de su siguiente destino.
- `game.roundElapsedMs`: tiempo de juego desde el inicio de la vida actual. No se guarda entre partidas.
- `GHOST_COLORS` en `src/js/render.js`: asigna el color por `kind`, independientemente del orden de dibujo.

## Plan de implementación

1. Ampliar `GHOST_STARTS` en `src/js/maze.js` con cuatro casillas distintas y asociar los colores a los roles en `src/js/render.js`. Verificar que se vean los cuatro al iniciar.
2. En `src/js/game.js`, enumerar los vecinos transitables para un fantasma y usar una búsqueda en anchura para elegir el siguiente paso del rojo. Los extremos del túnel cuentan como vecinos a un paso de distancia.
3. Reutilizar esa búsqueda para el objetivo anticipado del rosa y para los destinos sucesivos de `PATROL_POINTS`. Mantener la elección aleatoria del naranja independiente de los objetivos de los demás.
4. Pasar el tiempo transcurrido desde `src/js/main.js` a la actualización de la partida. En `src/js/game.js`, coordinar la espera y la salida por la puerta. Restablecer reloj, fases e índice de patrulla al restablecer las posiciones.

## Criterios de aceptación

- [ ] Al abrir `src/index.html` y pulsar **Start**, se ven exactamente cuatro fantasmas de colores distintos. Empiezan a salir en los segundos 0, 1.5, 3 y 4.5, en el orden de la tabla; ninguno se mueve antes de su turno.
- [ ] Si el único camino mínimo exige que el rojo se aleje primero de Pac-Man para rodear una pared, toma ese camino. Si el túnel es más corto, lo usa. Su velocidad sigue siendo 0,1 celdas por fotograma.
- [ ] En un pasillo despejado el rosa apunta cuatro casillas por delante de Pac-Man. Con una pared a dos casillas, apunta a la primera. Con una pared inmediatamente delante, apunta a la casilla de Pac-Man.
- [ ] El cian visita todos sus puntos en orden y vuelve al primero aunque Pac-Man cambie de dirección.
- [ ] En visitas repetidas al mismo cruce, el naranja puede elegir salidas distintas. En un callejón da media vuelta sin atravesar la pared.
- [ ] Un contacto cuesta una sola vida incluso si dos fantasmas alcanzan a Pac-Man a la vez. Si quedan vidas, vuelve a empezar la secuencia de salida sin recuperar puntos comidos ni perder puntaje.
- [ ] Tras ganar o perder, **Reiniciar** restaura tres vidas, puntaje cero, los puntos del laberinto y la secuencia inicial de los cuatro fantasmas.

## Decisiones

- La agresividad del rojo proviene de elegir la mejor ruta, no de aumentar su velocidad. Pac-Man conserva su ventaja en una recta.
- El naranja conserva el movimiento aleatorio actual: ofrece un contraste con los otros tres sin añadir otro perseguidor.
- Las salidas se escalonan cada 1.5 segundos para que el jugador pueda reconocer las conductas antes de enfrentar a los cuatro.

## Riesgos

- Si la búsqueda trata el túnel como un borde cerrado, el rojo puede descartar el camino más corto. La búsqueda y el movimiento deben compartir las mismas reglas de paso.
- Si la demora se mide en fotogramas, la salida dependerá de la frecuencia de la pantalla. El reloj de salida debe usar milisegundos de juego.
