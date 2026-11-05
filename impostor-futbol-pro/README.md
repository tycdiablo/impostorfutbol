# ⚽🕵️ Impostor Fútbol PRO

La versión mejorada de Impostor Fútbol: todos saben de qué futbolista (o club, estadio, apodo…) se habla, menos el impostor.

## Qué trae de nuevo

- **46 categorías** y **~2.250 palabras**, en 6 grupos:
  - Jugadores: leyendas, cracks actuales, arqueros, jóvenes promesas, fútbol femenino, campeones del mundo 2022.
  - Por país: Argentina, Brasil, España, Uruguay, Colombia, Chile, México, Francia, Inglaterra, Italia, Alemania, Portugal, Países Bajos, África, Asia/Oceanía.
  - Ídolos de clubes: Boca, River, Real Madrid, Barcelona, Man United, Liverpool, Premier, Serie A, Bundesliga, entrenadores.
  - Clubes: Europa, Sudamérica, Argentina y el resto del mundo.
  - Selecciones y torneos: selecciones, estadios, trofeos, todos los Mundiales.
  - Cultura futbolera: apodos, momentos históricos, jugadas, posiciones, mascotas de Mundiales, objetos, fútbol y cultura pop.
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

Es el Impostor Fútbol original, igual que antes: las mismas pantallas, colores, textos y reglas (12 s para pensar, 30 s por pista, 45 s de discusión, 30 s de votación y 20 s de desempate). La diferencia es que usa todas las categorías nuevas: el admin elige en el lobby entre todas las categorías, un grupo o una sola.

También trae un **Modo Offline** con el mismo estilo. Se juega en un solo dispositivo que se van pasando: cada uno mira su rol, escribe su pista en su turno y vota en secreto.

## Cómo correrlo

```bash
cd impostor-futbol-pro
npm install
npm start        # http://localhost:3000
npm test         # simula partidas completas de cada modo con bots
```

## Deploy

- **Todo en Render** (lo más fácil): apuntá el servicio a la carpeta `impostor-futbol-pro`, con build `npm install` y start `npm start`. El mismo servidor sirve la web.
- **Web en Netlify + servidor en Render**: publicá `impostor-futbol-pro/public` en Netlify y en `public/config.js` poné
  `window.IMPOSTOR_SERVER_URL = 'https://tu-servidor.onrender.com';`
  Si querés restringir orígenes, definí `ALLOWED_ORIGINS=https://tu-sitio.netlify.app` en Render.

## Agregar palabras o categorías

Editá `public/data.js`. Cada categoría es una línea `[id, nombre, emoji, grupo, descripción, "palabra1|palabra2|..."]`. Los duplicados se eliminan solos.
