# Almas del Ocaso

Juego arcade de peleas 2D. Es un sitio estático de HTML, CSS y JavaScript. La interfaz usa los archivos locales de React y React DOM, sin npm ni compilación.

- `public/index.html` abre el juego.
- `public/css/game.css` define la presentación.
- `public/js/app.mjs` controla la interfaz, el teclado y el dibujo.
- `public/js/engine.mjs` contiene las reglas del combate.
- `public/js/audio.mjs` genera los efectos de combate y de la arena. Los diálogos de entrada aparecen como texto.
- `public/assets/fighters/` tiene una carpeta por personaje.
- `public/assets/arenas/` y `public/assets/props/` guardan el escenario y los accesorios.
- `tests/` comprueba las reglas de combate.

## Movimiento

- A/D o ←/→ para caminar. Pulsa dos veces la misma dirección para hacer dash.
- W, ↑ o Espacio para saltar.
- J + K para rodar. Usa una dirección mientras pulsas los dos botones para elegir hacia dónde rodar. Si estás junto al rival, la rodada puede cambiarte de lado.
- ↓ o S + J/K para atacar bajo o en picada. L para bloquear o hacer parry al pulsarlo justo antes del golpe.

Para jugar en local, ejecuta `python -m http.server 8000 --directory public` y abre `http://localhost:8000`. Para probar el motor, ejecuta `node tests/engine.test.mjs`.

En Vercel importa el repositorio desde GitHub. La configuración sirve `public/` desde `main` como un sitio estático.
