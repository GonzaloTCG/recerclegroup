# Movimiento de la web de Recercle

Animaciones a medida, sin librerías. La idea única es el círculo que se cierra (la C del logotipo).

- `motion.css` y `motion.js`: todo el movimiento. Detecta los bloques por su forma (círculos, filas con filete, cifras), así que el contenido nuevo hecho con las mismas clases también se anima.
- `deploy.py`: lo publica en WordPress como fragmento de Elementor Pro > Custom Code, "Recercle - Movimiento".

Para quitar las animaciones, pasa ese fragmento a borrador y vacía la caché de LiteSpeed. Edita aquí y publica con el script; lo que se cambie a mano en WordPress se pierde en la siguiente publicación.

Con "reducir movimiento" activado en el dispositivo no se anima nada, y dentro del editor de Elementor tampoco.
