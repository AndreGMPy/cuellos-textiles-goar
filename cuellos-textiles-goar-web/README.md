# Cuellos y Textiles GOAR

Sitio estático en Astro. No usa base de datos, cuentas ni servicios de pago. Necesita Node 22.12 o más reciente.

```
npm install
npm run dev              # http://localhost:4430
npm run build            # genera dist/ y el catálogo en PDF
npm run preview          # sirve dist/ en el puerto 4430
npm test                 # precios, cotización, catálogo
npm run test:navegador   # Chrome: anchos, accesibilidad y flujos (después de build)
npx playwright test --project=webkit    # Safari (requiere npx playwright install webkit)
npx playwright test --project=firefox   # Firefox (requiere npx playwright install firefox)
```

## Cambios comunes

| Quiero | Archivo |
|---|---|
| Cambiar un precio | `src/data/precios.json`. Se actualiza en todo el sitio y en el PDF |
| Confirmar la unidad de un precio | Mismo archivo: corrige `unidad` y pon `unidadConfirmada: true`. Desde ahí se calcula el importe |
| Cambiar teléfono, correo o dirección | `src/data/negocio.json` |
| Editar o agregar un producto | `src/data/es/productos.json` (`publicado`, `propuesta` o `borrador`) |
| Diseños de partida y combinaciones del estudio | `src/data/es/estudio.json`. Las miniaturas se generan solas |
| Editar una página por tipo de negocio (`/para/...`) | `sectores` en `src/data/es/catalogo.json` |
| Cambiar categorías, sectores, proceso o preguntas | `src/data/es/catalogo.json` |
| Agregar una foto de producto | Archivo en `src/assets/productos/` y registro en `src/data/es/imagenes.json` (`tipo: "real"` si es una foto del taller) |
| Publicar fotos del interior del taller | Archivos en `src/assets/taller/galeria/` y registro en `src/data/galeria-taller.json`: `[{ "archivo": "", "alt": "", "pie": "" }]`. La sección aparece sola |

En los textos, `{{id-del-precio}}` se sustituye por el precio vigente. No escribas precios a mano.

## Activar una propuesta

Hay 10 productos con foto que el taller todavía no confirma. No aparecen en el sitio, el PDF ni el mapa del sitio, y sus fotos no se publican.

1. Revísalos con `npm run dev` en http://localhost:4430/interno/propuestas/. Esa hoja sólo existe en desarrollo e incluye la pregunta que hay que hacer en el taller.
2. En `src/data/es/propuestas.json` cambia `aprobada` a `true`. Si ya hay precio, escribe `precio` y `unidad`; si no, queda "A cotizar".
3. Ejecuta `npm run build`. Se crean solos la ficha, el catálogo, el buscador, el PDF y el SEO. Las pruebas que cuentan productos y propuestas pedirán actualizar el número: es a propósito, para que nada se publique sin querer.

## Imágenes de Codex

El sitio lee los WebP directo de `assets-goar-v2/`, sin copiarlos. `originales/` y `previews/` no se suben al repositorio por su peso (unos 130 MB). Guárdalas aparte.

El estudio dibuja la puntada por código en lugar de usar las fotos de textura: así el color, las franjas y las letras caen exactamente en cada punto y el acercamiento no pierde nitidez. Las fotos de textura sirvieron de referencia para el relieve.

## Dependencias

`overrides` en `package.json` fija versiones corregidas de `css-select`, `css-what` y `domutils`, que Astro usa sólo al compilar. Se puede quitar cuando `svgo` las actualice.

## Analítica

Está apagada. Para usarla, habilita Web Analytics en Vercel y define `PUBLIC_ANALYTICS=1`. No se envían nombres, teléfonos ni textos del cliente.

## Inglés

Los textos del catálogo viven en `src/data/es/`. Para otra versión: duplica esa carpeta como `en/`, agrega las rutas `/en/` y traduce los textos de las páginas.
