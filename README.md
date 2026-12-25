# Fronteras 🗺️📺📱

Juego de conquista de territorios para la tele, con cada móvil como mando privado (2 a 8 jugadores, con bots).
Hecho sobre la plantilla `FNHA/plantilla-juegos`. Web: https://fnha.github.io/Fronteras/

- **Mapas:** el mundo (50 territorios, 9 regiones) o un archipiélago nuevo en cada partida.
- **Objetivos:** misión secreta, dominar el 60% o conquista total. Rondas máximas opcionales.
- **Móvil:** mapa propio con zoom, refuerzos, ataques con probabilidad exacta, misión y cartas en privado.

## Archivos del juego (`src/juego/`)
| Archivo | Qué hace |
|---|---|
| `mundo.js` | Mapa del mundo ya calculado. Lo genera `herramientas/mundo.js` con Natural Earth (dominio público). |
| `mapa.js` | Trazado de fronteras y generador de archipiélagos a partir de una semilla (tele y móviles dibujan el mismo). |
| `reglas.js` | Reglas, probabilidades, misiones, validación de jugadas y bots. |
| `vista.js` | Relieve, fichas, flechas, batalla y carteles. |
| `juego.js` | Objeto `GAME`: turnos, mandos de tele y móvil. |

## Compilar y probar
```bash
python3 build.py
cd tests && npm install
node sim.js        # reglas delicadas y partidas completas con bots
node moviles.mjs   # tele + 2 móviles con servidor local (URL=... para probar en directo)
node sinred.mjs    # copia sin conexión
node capturas.mjs  # imágenes para revisar
```
Publicar: **Settings → Pages**, rama `main`, carpeta `/docs`.

## Cambios respecto a la plantilla (útiles para llevarlos a ella)
`GAME.can` (validar jugadas con parámetros), `GAME.dead` (saltar eliminados), `GAME.botDelay`, `GAME.tvRender`/`tvSide` y
`GAME.padMount`/`padUpdate` (el tablero y el mapa del móvil no se redibujan enteros), `GAME.onCmd`, botón de pantalla completa y modo vertical.
