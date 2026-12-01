# Control de huevos

Planilla diaria para la granja: conteo por nave, control de huevos para desinfectar y resumen. La interfaz está en español y se puede usar en el teléfono o en el escritorio. Los datos del día se sincronizan con Cloud Firestore del proyecto **huevios-af440**.

## Requisitos

- Node.js 22 o superior
- npm

## Arranque local

```bash
npm install
npm start
```

La app queda en `http://localhost:4200`.

Si todavía no pegó la configuración de Firebase, verá un aviso arriba y la planilla se guarda en el navegador (no se pierde al recargar). No hace falta la clave para revisar la pantalla ni exportar el CSV.

## Configuración de Firebase

1. En la [consola](https://console.firebase.google.com/) abra el proyecto `huevios-af440`.
2. Cree la app web si aún no existe (Configuración del proyecto → Tus apps).
3. Copie el objeto de configuración en los dos archivos:
   - `src/environments/environment.ts`
   - `src/environments/environment.production.ts`
4. Sustituya `TU_API_KEY`, `TU_SENDER_ID` y `TU_APP_ID`. El `projectId` debe seguir siendo `huevios-af440`.
5. Active **Authentication → Anónimo**. Las reglas solo dejan pasar a un usuario autenticado; la app inicia esa sesión sola, sin formulario.
6. Cree la base de Cloud Firestore (modo de producción, región cercana a la granja) si el proyecto todavía no tiene una. El despliegue de reglas sustituye las reglas temporales de la consola.

Mientras la clave sea el marcador `TU_…`, la app no llama a Firebase y no se cae.

## Qué se guarda

- `produccionDiaria/{YYYY-MM-DD}`: conteos de las cuatro naves, cámara, hora de cierre y ajuste.
- `configuracion/naves`: nombres editables. Por defecto `Nave 1`, `Nave 2`, `Nave 3` y `Nave 5`.

Los cambios se escriben solos, con una breve espera, y el indicador de la cabecera dice si están guardados, sincronizados o solo en el dispositivo.

## Cálculos

- En cada nave, buenos + rotos + sucios + chicos + grandes + deformados debe coincidir con huevos totales. Los huevos de suelo van aparte.
- El acumulado de cierre suma desde las 6:00 hasta la hora elegida (18:00 por defecto). El total del día llega hasta las 19:00.
- En la cámara, el subtotal de una nave acumula desde las 6:00. TOTALES de esa hora es la suma de los cuatro subtotales.
- El ajuste (por ejemplo `+60`) se suma al TOTALES de las 19:00: `6475 + 60 = 6535`.
- El resumen resta los huevos buenos del día al total de la cámara.

La misma explicación está en la pantalla, en **Cómo se calcula**.

## Comandos

```bash
npm start          # desarrollo
npm run build      # producción en dist/huevios/browser
npm test           # pruebas unitarias
```

## Despliegue en Firebase Hosting

Hace falta una sesión de la CLI en una cuenta con acceso a `huevios-af440`:

```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest use huevios-af440
npx -y firebase-tools@latest deploy --only hosting,firestore:rules --project huevios-af440
```

`firebase.json` compila la app antes de publicar Hosting y publica también `firestore.rules`. El sitio queda en el hosting del proyecto `huevios-af440`.

Las reglas del repositorio son un prototipo: cualquier usuario autenticado puede leer y escribir la planilla. Antes de abrirla fuera de la granja, desactive el acceso anónimo y restrinja por correo o por un claim. El comentario al inicio de `firestore.rules` muestra el cambio. Conviene revisarlas antes de dar la URL a más gente.
