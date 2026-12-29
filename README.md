# Fronteras 🗺️📺📱

Juego de conquista de territorios para la tele, con cada móvil como mando privado (2 a 8 jugadores, con bots).
Hecho sobre la plantilla `FNHA/plantilla-juegos`. Web: https://fnha.github.io/Fronteras/

- **Mapas:** el mundo real con países y provincias (60 territorios, 6 continentes) España por provincias (51 territorios) o un archipiélago nuevo en cada partida.
- **Expansiones:** 21 módulos combinables (`src/juego/expansiones.js`): capitales, castillo, ciudades, fortalezas, generales, cartas de mando, misiles, monedas, facciones, dioses, Luna, colonias submarinas, niebla, ventiscas, portales, peste, zombis, sucesos, caravana, alianzas y legado. Además, equipos.
- **Experiencia** (`src/juego/extras.js`): dados del defensor y apuestas secretas desde el móvil, preparar el turno, sucesos del eliminado, cámara de batalla, resumen final con gráfica y premios, liga de amigos, campaña de 5 capítulos, partida exprés, explicaciones y tutorial.
- **La mesa** (`src/core/mesa.js`): el primer móvil que entra dirige 👑 (jugadores, modo, empezar, pausa, ritmo, relevo por un bot, revancha) y puede pasar el mando; nombres desde el móvil; cada asiento es de quien se sentó; si alguien se levanta o pierde la conexión, un bot juega por él hasta que vuelva.
- **Escena** (`src/juego/escena.js`): conquistas, tropas en marcha, barcos, nubes, humo, cambio de turno, bots que hablan, victoria con fuegos artificiales y repetición de la partida; modos de un toque; turno resumido de los bots y final rápido. `?diag` enseña los fotogramas por segundo.
- **Bots** (`src/juego/bots.js`): el difícil planea cadenas de conquistas con probabilidades exactas. Sus pesos salen de `herramientas/entrenar.js`.
- **Narrador:** corresponsal de guerra con sonido de radio (`herramientas/voz.py`, voz Piper davefx, CC0). Frases en `src/juego/frases.json`.
- **Sonido:** `herramientas/sonidos.py` compone la música en tres capas y los efectos en `recursos/`, con muestras CC0. `build.py` los copia a `docs/a/` y los incrusta en `dist/`.
- **Objetivos:** misión secreta, dominar el 60%, capitales (hay que conservarlas hasta tu siguiente turno), objetivos públicos, asesino secreto o conquista total. Rondas máximas opcionales.
- **Móvil:** mapa propio con zoom, refuerzos, ataques con probabilidad exacta (con dados o bombardeo directo), misión y cartas en privado.

## Archivos del juego (`src/juego/`)
| Archivo | Qué hace |
|---|---|
| `mundo.js` | Mapa del mundo ya calculado. Lo genera `herramientas/mundo.js` con Natural Earth (dominio público). |
| `mundo_v1.js` | Mapa de la primera versión, para terminar partidas ya empezadas. |
| `espana.js` | Mapa de España por provincias. Lo genera `herramientas/espana.js`. |
| `mapa.js` | Trazado de fronteras y generador de archipiélagos a partir de una semilla (tele y móviles dibujan el mismo). |
| `reglas.js` | Reglas, probabilidades, misiones, validación de jugadas y bots. |
| `vista.js` | Relieve, fichas, flechas, batalla y carteles. |
| `juego.js` | Objeto `GAME`: turnos, mandos de tele y móvil. |

## Compilar y probar
```bash
python3 build.py
cd tests && npm install
node sim.js        # reglas delicadas y partidas completas con bots
node bots.js       # ninguna partida eterna, niveles de los bots y regla de las capitales
node mesa.mjs      # 3 móviles: anfitrión, nombres, asientos, pausa, relevo y revancha (URL=... en directo)
node ritmo.mjs     # turno resumido, final rápido, panel lateral, victoria y repetición
node moviles.mjs   # tele + 2 móviles con servidor local (URL=... para probar en directo)
node sinred.mjs    # copia sin conexión
node zoom.mjs     # capturas del zoom y de la elección de color
node extras.mjs # tele y 3 móviles: defensa, apuestas, liga, campaña…
node expansiones.mjs # capturas de expansiones y España
node capturas.mjs  # imágenes para revisar
```
Publicar: **Settings → Pages**, rama `main`, carpeta `/docs`.

## Cambios respecto a la plantilla (útiles para llevarlos a ella)
`GAME.can` (validar jugadas con parámetros), `GAME.dead` (saltar eliminados), `GAME.botDelay`, `GAME.tvRender`/`tvSide` y
`GAME.padMount`/`padUpdate` (el tablero y el mapa del móvil no se redibujan enteros), `GAME.onCmd`, botón de pantalla completa y modo vertical.

## Ideas de los jugadores
Al salir de la pantalla final, la tele pregunta si alguien tiene una idea para mejorar el juego; se puede saltar. Los móviles la mandan escrita. Se guardan en el navegador de la tele, con las de los demás juegos, y se leen en la página de inicio (botón 💡). El archivo `ideas.js` es el mismo en todos.
