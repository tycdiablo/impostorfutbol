# ⚽🕵️ Impostor Fútbol PRO

La versión mejorada de Impostor Fútbol: todos saben de qué futbolista (o club, estadio, apodo…) se habla, menos el impostor.

## Qué trae de nuevo

- **69 categorías** y **~3.390 palabras** (todas las del original, ampliadas, más muchas nuevas):
  - Jugadores: leyendas, cracks actuales, arqueros, jóvenes promesas, fútbol femenino, campeones del mundo 2022.
  - Por país: Argentina, Brasil, España, Uruguay, Colombia, Chile, México, Francia, Inglaterra, Italia, Alemania, Portugal, Países Bajos, África, Asia/Oceanía.
  - Ídolos de clubes: Boca, River, Real Madrid, Barcelona, Man United, Liverpool, Premier, Serie A, Bundesliga, entrenadores.
  - Clubes: Europa, Sudamérica, Argentina y el resto del mundo.
  - Selecciones y torneos: selecciones, estadios, trofeos, todos los Mundiales.
  - Cultura futbolera: apodos, momentos históricos, jugadas, posiciones, mascotas de Mundiales, objetos, fútbol y cultura pop.
  - Juegos y otros deportes: Clash Royale, pilotos de F1, Pilotos CM (los 45 pilotos históricos de CM, categoría separada), Brawl Stars, NBA, tenistas, videojuegos.
  - Vida cotidiana: cosas cotidianas, tecnología, hogar, cocina, higiene, ropa, útiles, comidas, animales, profesiones, lugares.
  - Colegio: alumnos de 3ro, gente del colegio y profesores (iguales al original; en las salas online vienen desactivadas por defecto).
- **8 modos**: Clásico, Doble Impostor, Infiltrado, Relámpago, Caos, Solo Emojis, A Ciegas y Detective.
- **Modo local** para jugar con un solo celular pasándolo de mano en mano. Funciona sin servidor.
- **El impostor puede adivinar** la palabra en cualquier momento, y también tiene una última chance cuando lo expulsan.
- Voto **"Saltar"**, desempate automático, puntos acumulados y revancha con un toque.
- **10 fondos animados** (estadio nocturno, césped, neón retro, pizarra táctica, atardecer, azul y oro, banda roja, hielo, Mundial y noche) y 8 tipos de partículas.
- Animaciones: carta que se da vuelta, banners, confetti, sellos de "ERA IMPOSTOR", sacudidas y reacciones con emojis flotantes.
- Sonidos sintetizados (silbato, ticks, festejos) y vibración en el celular.
- Perfil con 40 avatares y colores, estadísticas, 17 logros y un mini-juego de calentamiento.
- Salas públicas y privadas, partida rápida, link de invitación (`?room=CODIGO`), chat, chat fantasma para eliminados, botón para echar jugadores y para pasar el admin.
- **Reconexión**: si se te bloquea el celular, tenés 45 segundos para volver sin perder la partida.
- Ya no hace falta MongoDB: toda la base está en `public/data.js`.

## 🕹️ Modo Legacy (`/legacy/`)

Es una copia exacta de **Palabras-Impostor-Futbol** (el juego original): mismas pantallas, colores, flechitas, rondas especiales y opción "el impostor sabe que es impostor". Las diferencias:
- **Jugadores de Fútbol** y **Clubes de Fútbol** incluyen la lista original más todos los futbolistas y clubes nuevos.
- El selector de "Tema de la Palabra" tiene las 14 categorías originales (ampliadas) y todas las nuevas.
- Se arregló un bug del original: el botón "Revelar Impostores" tiraba un error y no mostraba nada.

## 📱 Modo local (PRO)

Sigue el flujo del original:
1. Elegís cuántos jugadores (3 a 34) y cuántos impostores, con flechas, y cambiás los nombres si querés.
2. Elegís el tema de la palabra y las opciones: rondas especiales, si el impostor sabe que lo es y si ve la categoría.
3. Cada jugador ve su palabra en una carta que se da vuelta y pasa el celular.
4. Al final se discute (con reloj opcional) y se revelan los impostores.

## Cómo correrlo

```bash
cd impostor-futbol-pro
npm install
npm start        # http://localhost:3000
npm test         # simula partidas completas de cada modo con bots
```

## Deploy

- **Todo en Render** (lo más fácil): apuntá el servicio a la carpeta `impostor-futbol-pro`, con build `npm install` y start `npm start`. El mismo servidor sirve la web. También está el blueprint `render.yaml` en la raíz del repo, que crea el servicio solo.
- **Web en Netlify + servidor en Render**: publicá `impostor-futbol-pro/public` en Netlify y en `public/config.js` poné
  `window.IMPOSTOR_SERVER_URL = 'https://tu-servidor.onrender.com';`
  Si querés restringir orígenes, definí `ALLOWED_ORIGINS=https://tu-sitio.netlify.app` en Render.
  ⚠️ Si la web está en Netlify y `IMPOSTOR_SERVER_URL` quedó vacío, las salas públicas dicen "sin conexión": el navegador busca el Socket.IO en Netlify, donde no hay servidor. O desplegás todo junto en Render (y dejás `config.js` vacío) o ponés la URL del servidor en `config.js`.

## Agregar palabras o categorías

Editá `public/data.js`. Cada categoría es una línea `[id, nombre, emoji, grupo, descripción, "palabra1|palabra2|..."]`. Los duplicados se eliminan solos.
