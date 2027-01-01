import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const menu = (page: Page, nombre: RegExp) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: nombre }).filter({ visible: true }).click();

/** En celular, Configuración está arriba, fuera del menú principal. */
const irAConfiguracion = (page: Page) => page.getByRole('link', { name: 'Configuración', exact: true }).filter({ visible: true }).click();

const empezar = async (page: Page, tipo = 'Bajo de cocina') => {
  await page.goto('/');
  await page.getByRole('button', { name: new RegExp(tipo) }).click();
  await expect(page.getByRole('heading', { name: 'Configurar mueble' })).toBeVisible();
};

/** Contenido visible de una pieza: fila en computadora, tarjeta en celular. */
const pieza = (page: Page, nombre: string) =>
  page.locator('tbody tr, li').filter({ visible: true }).filter({ has: page.getByText(nombre, { exact: true }) });

/** Cuántos proyectos hay en el almacenamiento del navegador. */
const proyectosGuardados = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((listo) => {
        const abrir = indexedDB.open('trazado');
        abrir.onsuccess = () => {
          const db = abrir.result;
          const cuenta = db.transaction('proyectos').objectStore('proyectos').count();
          cuenta.onsuccess = () => {
            db.close();
            listo(cuenta.result);
          };
        };
      }),
  );

test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => {
    throw e;
  });
});

test('obtiene las piezas de un mueble bajo y las exporta', async ({ page }) => {
  await empezar(page);
  await menu(page, /Piezas/);
  await expect(pieza(page, 'Puerta')).toContainText('753 × 393');
  await expect(pieza(page, 'Puerta')).toContainText('757 × 397');
  await expect(pieza(page, 'Lateral')).toContainText('760 × 577');

  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar CSV' }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toBe('proyecto-1-bajo-de-cocina-piezas.csv');
  expect(await readFile(await archivo.path(), 'utf8')).toContain('Bajo de cocina,Puerta,2,753,393,18');
});

test('recalcula al escribir, con coma decimal y con separador de miles', async ({ page }) => {
  await empezar(page);
  const resumen = page.getByRole('table').first();
  await page.getByLabel('Largo (L)').fill('1000,5');
  await expect(resumen).toContainText('964.5 × 577');
  await page.getByLabel('Largo (L)').fill('1,200');
  await expect(resumen).toContainText('1164 × 577');
  await expect(page.getByText('La repisa puede pandearse')).toBeVisible();
});

test('un campo vacío da un error claro y se recupera', async ({ page }) => {
  await empezar(page);
  await page.getByLabel('Alto (H)').fill('');
  await expect(page.getByText('Alto: escribe un número mayor que cero.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar CSV' })).toBeDisabled();
  await expect(page.locator('body')).not.toContainText('NaN');
  await page.getByLabel('Alto (H)').fill('900');
  await expect(page.getByRole('table').first()).toContainText('760 × 577');
});

test('cajones, hueco y material cambian el resultado', async ({ page }) => {
  await empezar(page);
  await page.getByLabel('Largo (L)').fill('600');
  await page.getByRole('button', { name: 'Cajones', exact: true }).click();
  const tabla = page.getByRole('table').first();
  await expect(tabla).toContainText('593 × 246.3');
  await expect(page.getByText('550 mm', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Hueco de obra' }).click();
  await expect(tabla).toContainText('583 × 246.3');
  await page.getByRole('button', { name: 'Usar Melamina RH en el cuerpo' }).click();
  await expect(page.getByLabel('Cuerpo', { exact: true })).toHaveValue('rh-blanco-18');
});

test('conserva el proyecto con varios muebles al recargar', async ({ page }) => {
  await empezar(page);
  await page.getByLabel('Nombre del mueble').fill('Lavadero');
  await page.getByRole('button', { name: 'Agregar mueble' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Alto de cocina' }).click();
  await expect(page.getByLabel('Alto (H)')).toHaveValue('700');
  await page.getByLabel('Alto (H)').fill('720');
  // Escribir en el disco toma unos milisegundos; nadie recarga antes.
  await page.waitForTimeout(50);
  await page.reload();
  await expect(page.getByLabel('Nombre del mueble')).toHaveValue('Lavadero');
  await page.getByRole('button', { name: 'Alto de cocina' }).click();
  await expect(page.getByLabel('Alto (H)')).toHaveValue('720');
  await menu(page, /Piezas/);
  await expect(page.getByText('Total de piezas').locator('..')).toContainText('19');
});

test('los parámetros editados cambian las medidas; los inválidos no', async ({ page }) => {
  await empezar(page);
  await irAConfiguracion(page);
  await page.getByLabel('Encimera').fill('20');
  await page.getByLabel('Zócalo o patas').fill('abc');
  await expect(page.getByText('No es un valor válido. Se sigue usando 100.')).toBeVisible();
  await menu(page, /Configurar mueble|Mueble/);
  await expect(page.getByRole('table').first()).toContainText('780 × 577');
});

test('agrega un material y lo usa', async ({ page }) => {
  await empezar(page);
  await irAConfiguracion(page);
  await page.getByRole('button', { name: 'Agregar material' }).click();
  await page.getByLabel('Nombre', { exact: true }).fill('Tablero de prueba');
  await page.getByLabel('Espesor', { exact: true }).fill('15');
  await menu(page, /Configurar mueble|Mueble/);
  await page.getByLabel('Cuerpo', { exact: true }).selectOption({ label: 'Tablero de prueba 15 mm · Blanco' });
  await expect(page.getByRole('table').first()).toContainText('770 × 577');
});

test('descarga el proyecto, lo vuelve a abrir y rechaza un archivo dañado', async ({ page }) => {
  await empezar(page);
  await page.getByLabel('Largo (L)').fill('777');
  await menu(page, /Inicio/);
  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar Proyecto 1' }).click();
  const ruta = await (await descarga).path();

  const entrada = page.getByLabel('Archivo de proyecto');
  await entrada.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(page.getByText('Este archivo no es un proyecto de Trazado.')).toBeVisible();

  await entrada.setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: await readFile(ruta) });
  await expect(page.getByLabel('Largo (L)')).toHaveValue('777');
  await menu(page, /Inicio/);
  await expect(page.getByRole('button', { name: /^Descargar/ })).toHaveCount(2);
});

test('un archivo con otra configuración pregunta antes de reemplazar la propia', async ({ page }) => {
  await empezar(page);
  await menu(page, /Inicio/);
  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar Proyecto 1' }).click();
  const ruta = await (await descarga).path();
  await irAConfiguracion(page);
  await page.getByLabel('Encimera').fill('20');
  await menu(page, /Inicio/);
  await page.getByLabel('Archivo de proyecto').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: await readFile(ruta) });
  await page.getByRole('button', { name: 'Usar la del archivo' }).click();
  await expect(page.getByRole('table').first()).toContainText('760 × 577');
});

test('sin almacenamiento sigue calculando y avisa', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { value: { open: () => { throw new Error('bloqueado'); } } });
  });
  await empezar(page);
  await expect(page.getByText('Este navegador no deja guardar.')).toBeVisible();
  await expect(page.getByRole('table').first()).toContainText('760 × 577');
});

test('eliminar pide confirmación', async ({ page }) => {
  await empezar(page);
  await menu(page, /Inicio/);
  await page.getByRole('button', { name: 'Eliminar Proyecto 1' }).click();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('button', { name: 'Eliminar Proyecto 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar Proyecto 1' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.getByText('Proyectos guardados')).toBeHidden();
  await expect.poll(() => proyectosGuardados(page)).toBe(0);
  await page.reload();
  await expect(page.getByText('Proyectos guardados')).toBeHidden();
});

test('ninguna pantalla se desborda a lo ancho', async ({ page }) => {
  await empezar(page);
  for (const pantalla of ['inicio', 'configurar', 'piezas', 'plano', 'herrajes', 'cotizacion', 'configuracion']) {
    await page.goto(`/#${pantalla}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra, pantalla).toBeLessThanOrEqual(0);
  }
});

for (const [tipo, detalle] of [
  ['Ropero', '2293 × 443'],
  ['Estante', '862 × 297'],
  ['Cómoda', '993 × 188.5'],
  ['Escritorio', '390 × 142'],
  ['Mesa', '725 × 70'],
] as const) {
  test(`${tipo}: se elige, se calcula y no desborda la pantalla`, async ({ page }) => {
    await empezar(page, tipo);
    await expect(page.getByRole('table').first()).toContainText(detalle);
    await expect(page.locator('body')).not.toContainText('NaN');
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra).toBeLessThanOrEqual(0);
    await menu(page, /Piezas/);
    await expect(page.getByText(detalle).filter({ visible: true }).first()).toBeVisible();
  });
}

test('el ropero cambia de sistema de puertas y valida los módulos', async ({ page }) => {
  await empezar(page, 'Ropero');
  await page.getByLabel('Puertas', { exact: true }).fill('3');
  await expect(page.getByText('Con 2 módulos, usa un múltiplo de 2')).toBeVisible();
  await page.getByRole('button', { name: 'Corredizas' }).click();
  await page.getByLabel('Hojas').fill('2');
  await expect(page.getByRole('table').first()).toContainText('2215 × 890.5');
  await expect(page.getByText('Los descuentos de rieles, alto y traslape son provisionales.')).toBeVisible();
  await page.getByRole('button', { name: 'Sin puertas' }).click();
  await expect(page.getByLabel('Hojas')).toBeHidden();
  await expect(page.getByRole('table').first()).toContainText('871 × 597');
});

test('al pasar de tablero a mesa y volver, el material se ajusta', async ({ page }) => {
  await empezar(page);
  await page.getByRole('button', { name: 'Mesa', exact: true }).click();
  await expect(page.getByLabel('Madera')).toHaveValue('pino-25');
  await page.getByLabel('Madera').selectOption('cedro-25');
  await page.getByRole('button', { name: 'Escritorio', exact: true }).click();
  await expect(page.getByLabel('Cuerpo', { exact: true })).toHaveValue('mdp-blanco-18');
  await page.getByLabel('Lleva cajonera').uncheck();
  await expect(page.getByRole('table').first()).toContainText('1164 × 300');
  await expect(page.getByLabel('Fondo', { exact: true })).toBeHidden();
});

test('abre lo que se guardó con la versión anterior', async ({ page }) => {
  await empezar(page);
  await expect.poll(() => proyectosGuardados(page)).toBe(1);
  // Deja el almacenamiento como lo escribía la versión de las fases 1 y 2.
  await page.evaluate(
    () =>
      new Promise<void>((listo) => {
        const abrir = indexedDB.open('trazado');
        abrir.onsuccess = () => {
          const db = abrir.result;
          const tx = db.transaction(['proyectos', 'ajustes'], 'readwrite');
          const proyectos = tx.objectStore('proyectos');
          const leer = proyectos.getAll();
          leer.onsuccess = () => {
            const [p] = leer.result;
            p.muebles[0].opciones = { frente: 'puertas', puertas: 3, repisas: 1, cajones: 3, llegaAlTecho: false };
            proyectos.put(p);
          };
          tx.objectStore('ajustes').put({ parametros: { tc: 20 }, materiales: [
            { id: 'mdp-blanco-18', nombre: 'Mi melamina', color: 'Blanco', tipo: 'tablero', espesor: 18, plancha: { largo: 2440, ancho: 2150 }, conVeta: false, admiteCanto: true, resisteHumedad: false, densidad: 550, activo: true },
          ] }, 'configuracion');
          tx.oncomplete = () => {
            db.close();
            listo();
          };
        };
      }),
  );
  await page.reload();
  await expect(page.getByLabel('Puertas', { exact: true })).toHaveValue('3');
  await expect(page.getByRole('table').first()).toContainText('780 × 577');
  await expect(page.getByLabel('Cuerpo', { exact: true }).locator('option:checked')).toHaveText('Mi melamina 18 mm · Blanco');
  await page.getByRole('button', { name: 'Mesa', exact: true }).click();
  await expect(page.getByRole('table').first()).toContainText('725 × 70');
});

test('herrajes: suma el proyecto, guarda las cantidades cambiadas y exporta', async ({ page }) => {
  await empezar(page, 'Ropero');
  await page.getByRole('button', { name: 'Agregar mueble' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Bajo de cocina' }).click();
  await menu(page, /Herrajes/);

  // Ropero 28.234 + bajo 4.616 = 32.85 m netos; con 10 % son 36.14 m.
  await expect(page.getByRole('row', { name: /Grueso/ })).toContainText('32.85 m');
  await expect(page.getByRole('row', { name: /Grueso/ })).toContainText('36.14 m');
  const bisagras = page.getByLabel(/^Cantidad de bisagra/);
  await expect(bisagras).toHaveValue('24');
  await expect(page.getByText('5 × 4 = 20')).toBeVisible();

  await bisagras.fill('30');
  await expect(page.getByRole('button', { name: 'Volver a las sugeridas' })).toBeVisible();
  await bisagras.fill('1.5');
  await expect(page.getByText('No es un valor válido. Se sigue usando 30.')).toBeVisible();
  await bisagras.blur();
  await page.reload();
  await expect(bisagras).toHaveValue('30');

  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar lista' }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toBe('proyecto-1-compra.csv');
  const csv = await readFile(await archivo.path(), 'utf8');
  expect(csv).toContain('Bisagra,Cazoleta de 35 mm,30,u.');
  expect(csv).toContain('Canto grueso 2 mm,Blanco,36.14,m');

  await page.getByRole('button', { name: 'Volver a las sugeridas' }).click();
  await expect(bisagras).toHaveValue('24');
});

test('herrajes: el modo de tapacantos vale para todo el proyecto', async ({ page }) => {
  await empezar(page);
  await menu(page, /Herrajes/);
  await expect(page.getByRole('row', { name: /Delgado/ })).toContainText('5.91 m');
  await page.getByRole('button', { name: 'Todos los cantos' }).click();
  await expect(page.getByRole('row', { name: /Delgado/ })).toContainText('17.51 m');
  await menu(page, /Configurar mueble|Mueble/);
  await expect(page.getByLabel('Tapacantos', { exact: true })).toHaveValue('todos');
});

test('herrajes: avisa si un mueble con errores queda fuera, y si no hay nada que comprar', async ({ page }) => {
  await empezar(page, 'Mesa');
  await menu(page, /Herrajes/);
  await expect(page.getByText('no llevan cantos ni herrajes')).toBeVisible();
  await menu(page, /Configurar mueble|Mueble/);
  await page.getByLabel('Largo (L)').fill('');
  await menu(page, /Herrajes/);
  await expect(page.getByText('Lista incompleta: «Mesa»')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar lista' })).toBeDisabled();
});

test('plano: dibuja el ropero en 3 planchas de 18 mm y 3 de fondo', async ({ page }) => {
  await empezar(page, 'Ropero');
  await menu(page, /Plano/);
  await expect(page.getByRole('article').filter({ hasText: 'Melamina MDP Blanco 18 mm' })).toContainText('3 planchas81.8 % usado');
  await expect(page.getByRole('article').filter({ hasText: 'MDF Blanco 3 mm' })).toContainText('3 planchas');

  // Entre las tres planchas están las 27 piezas de tablero, y el dibujo coincide con la lista.
  let piezas = 0;
  for (const n of [1, 2, 3]) {
    await page.getByRole('button', { name: new RegExp(`^Plancha ${n} `) }).click();
    const enLista = await page.locator('aside li button').count();
    expect(await page.locator('figure svg g:has(> title)').count()).toBe(enLista);
    piezas += enLista;
  }
  expect(piezas).toBe(27);

  await page.locator('aside li button').first().click();
  await expect(page.getByRole('region', { name: 'Pieza elegida' })).toContainText('Medida de corte');
  await page.getByRole('button', { name: /MDF Blanco 3 mm/ }).click();
  await expect(page.locator('figcaption')).toContainText('Plancha 1 de 3 · 2440 × 1220 mm');
});

test('plano: se actualiza con cada cambio y avisa lo que queda fuera', async ({ page }) => {
  await empezar(page);
  await page.getByLabel('Cantidad').fill('10');
  await menu(page, /Plano/);
  const tablero = page.getByRole('article').filter({ hasText: 'Melamina MDP Blanco 18 mm' });
  await expect(tablero).not.toContainText('1 plancha');
  await menu(page, /Configurar mueble|Mueble/);
  await page.getByLabel('Cantidad').fill('1');
  await page.getByRole('button', { name: 'Agregar mueble' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Mesa' }).click();
  await menu(page, /Plano/);
  await expect(tablero).toContainText('1 plancha');
  await expect(page.getByText('9 piezas de madera maciza no aparecen aquí')).toBeVisible();
});

test('plano: funciona aunque el navegador no permita trabajadores', async ({ page }) => {
  await page.addInitScript(() => {
    window.Worker = class {
      constructor() {
        throw new Error('bloqueado');
      }
    } as unknown as typeof Worker;
  });
  await empezar(page, 'Ropero');
  await menu(page, /Plano/);
  await expect(page.getByRole('article').filter({ hasText: 'Melamina MDP Blanco 18 mm' })).toContainText('3 planchas');
});

test('la veta de los cajones se elige solo si el frente tiene veta', async ({ page }) => {
  await empezar(page, 'Cómoda');
  await expect(page.getByLabel('Veta en frentes de cajón')).toBeHidden();
  await page.getByLabel('Puertas y frentes', { exact: true }).selectOption('mdp-roble-18');
  await page.getByLabel('Veta en frentes de cajón').selectOption('vertical');
  await menu(page, /Plano/);
  await page.getByRole('button', { name: /Melamina MDP Roble/ }).click();
  await expect(page.locator('figure')).toContainText('las piezas no se giran');
});

test('plano: la medida de la plancha se cambia solo para el proyecto', async ({ page }) => {
  await empezar(page, 'Ropero');
  await menu(page, /Plano/);
  const fila = page.getByRole('article', { name: 'Melamina MDP Blanco 18 mm' });
  await expect(fila).toContainText('3 planchas');
  await fila.getByLabel('Ancho de plancha').fill('1220');
  await expect(fila).toContainText(/[5-7] planchas/);
  await expect(page.locator('figcaption')).toContainText('2440 × 1220 mm');

  // La cotización cobra las mismas planchas, y se conserva al recargar.
  const planchas = (await fila.textContent())!.match(/\d+ planchas/)![0];
  await page.goto('/#cotizacion');
  await expect(page.getByRole('row', { name: /^Melamina MDP Blanco 18 mm/ })).toContainText(planchas);
  await page.waitForTimeout(50);
  await page.reload();
  await page.goto('/#plano');
  await expect(fila.getByLabel('Ancho de plancha')).toHaveValue('1220');

  // Otro proyecto sigue con la medida de Configuración.
  await menu(page, /Inicio/);
  await page.getByRole('button', { name: /Cómoda/ }).click();
  await menu(page, /Plano/);
  await expect(fila.getByLabel('Ancho de plancha')).toHaveValue('2150');
});

test('plano: si una pieza no cabe lo explica y se puede corregir ahí mismo', async ({ page }) => {
  await empezar(page, 'Ropero');
  await menu(page, /Plano/);
  const fila = page.getByRole('article', { name: 'Melamina MDP Blanco 18 mm' });
  await expect(fila).toContainText('3 planchas');
  await fila.getByLabel('Ancho de plancha').fill('1220');
  await fila.getByLabel('Largo de plancha').fill('1830');
  await expect(page.getByText('Lateral: no cabe en la plancha')).toBeVisible();
  await expect(fila).toContainText('sin calcular');
  await fila.getByLabel('Largo de plancha').fill('5');
  await expect(fila).toContainText('No es un valor válido. Se sigue usando 1830.');
  await fila.getByRole('button', { name: 'Volver a 2440 × 2150 mm' }).click();
  await expect(fila).toContainText('3 planchas');
  await expect(page.getByText('no cabe en la plancha')).toBeHidden();
});
