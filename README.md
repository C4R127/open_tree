# Trazado

Web para calcular las piezas de un mueble. Se elige el mueble, se escriben largo, alto y ancho en
milímetros, y se obtiene la lista de piezas con sus medidas de corte.

Funciona completa en el navegador: los proyectos se guardan en el equipo de quien la usa.

## Estado

| Fase | Contenido | Estado |
| --- | --- | --- |
| 1 | Motor: mueble bajo y alto de cocina | Lista |
| 2 | Pantallas, guardado local, archivo de proyecto y CSV | Lista |
| 3 | Ropero, estante, cómoda, escritorio y mesa | Lista |
| 4 | Metros de canto y herrajes | Lista |
| 5 | Plano de corte | Lista |
| 6 | Vista 3D | Lista |
| 7 | Cotización y PDF | Lista |

Las holguras y descuentos son valores de partida. Antes de producir, fabrica un mueble pequeño con
estas medidas para confirmarlos en tu taller.

## Uso

Requiere Node 22 o posterior.

```bash
npm install
npm run dev      # abrir la web en el equipo
npm test         # pruebas del cálculo
npm run e2e      # recorrido en navegador, computadora y celular
npm run build    # versión para publicar, en dist/
```

La primera vez, `npm run e2e` necesita el navegador: `npx playwright install chromium`.

## Publicación

Cada cambio en `main` pasa las pruebas y se publica solo en <https://c4r127.github.io/open_tree/>.
Cada PR pasa las mismas pruebas, sin publicar.

La primera vez hay que activar Pages: en el repositorio, **Settings → Pages → Build and deployment →
Source → GitHub Actions**. Para publicar sin un cambio nuevo: **Actions → Comprobar y publicar → Run workflow**.

## Organización

```text
src/
  motor/        fórmulas y validaciones; funciones puras, sin interfaz
  corte/        optimizador del plano de corte, en segundo plano
  visor3d/      modelo 3D y vistas planas con cotas
  catalogo/     muebles, materiales y parámetros iniciales
  costos/       cotización y lo que ve el cliente
  exportar/     CSV, PDF y archivo de proyecto
  interfaz/     pantallas y componentes
  almacen.ts    guardado en el navegador (IndexedDB)
  proyecto.ts   crear, duplicar y cambiar muebles
pruebas/        cálculo, archivos y recorrido en navegador (e2e/)
docs/           diseño y plan
```

Para agregar un mueble: escribe su fórmula en `src/motor`, regístrala en `src/motor/index.ts`, agrega su
ficha en `src/catalogo/muebles.ts` y sus campos en `src/interfaz/componentes/OpcionesMueble.tsx`.
