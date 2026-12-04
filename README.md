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

- A/D o ←/→ para caminar. Pulsa dos veces la misma dirección para hacer dash. Mantén el segundo toque de un dash hacia el rival para correr. Puedes encadenar otro dash al terminar el anterior. El dash hacia atrás recorre un 25 % más.
- W o ↑ para saltar. Mantén W con A/D o una flecha lateral para volver a saltar al aterrizar.
- Espacio para rodar. Hacia el rival, la rodada atraviesa su posición y termina del otro lado, incluso junto al borde. Si mantienes la dirección contraria, la rodada se aleja.
- U/I para puño medio y fuerte. J/K para patada media y fuerte. Mantén ↓ o S para atacar bajo o en picada. L bloquea; ↓ + L bloquea agachado. L justo antes del golpe activa el parry.
- El rival CPU juega con pausas largas para practicar.

En el selector, usa ←/→ para recorrer combatientes y ↑/↓ para mover la selección del rival. La pista del menú cambia con el jugador resaltado: Itza usa `public/assets/itza.mp3`, David usa `public/assets/david.mp3` y María usa `public/assets/menu.mp3`. Al empezar cada round se elige al azar la pista de uno de los dos combatientes y se reproduce a menor volumen que en el menú. Si el navegador bloquea la reproducción automática, se activa al interactuar con el menú.

Para jugar en local, ejecuta `python -m http.server 8000 --directory public` y abre `http://localhost:8000`. Para probar el motor, ejecuta `node tests/engine.test.mjs`.

En Vercel importa el repositorio desde GitHub. La configuración sirve `public/` desde `main` como un sitio estático.

- O para agarrar de frente a corta distancia. Al conectar, usa izquierda o derecha para lanzar. El parry aturde 1 segundo y el tercero consecutivo, 3 segundos.

- Para disparar, pulsa abajo y luego izquierda o derecha con U o I. También funciona con S y luego A o D con cualquiera de los dos puños. Itza lanza una media luna ondulante (8), David un dardo veloz (5) y María una llamarada a la altura del puño (10). Los valores entre paréntesis indican daño sin bloqueo.

## Versiones

La primera versión numerada es 1.0.0. Antes de publicar cada actualización, ajusta gameVersion en public/js/app.mjs. Sube el último número para correcciones, el intermedio para funciones compatibles y el primero para cambios incompatibles. Al subir un número, reinicia a cero los que quedan a su derecha.
