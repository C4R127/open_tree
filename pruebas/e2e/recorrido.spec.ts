import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const menu = (page: Page, nombre: RegExp) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: nombre }).filter({ visible: true }).click();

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
  await page.reload();
  await expect(page.getByLabel('Nombre del mueble')).toHaveValue('Lavadero');
  await page.getByRole('button', { name: 'Alto de cocina' }).click();
  await expect(page.getByLabel('Alto (H)')).toHaveValue('720');
  await menu(page, /Piezas/);
  await expect(page.getByText('Total de piezas').locator('..')).toContainText('19');
});

test('los parámetros editados cambian las medidas; los inválidos no', async ({ page }) => {
  await empezar(page);
  await menu(page, /Configuración|Ajustes/);
  await page.getByLabel('Encimera').fill('20');
  await page.getByLabel('Zócalo o patas').fill('abc');
  await expect(page.getByText('No es un valor válido. Se sigue usando 100.')).toBeVisible();
  await menu(page, /Configurar mueble|Mueble/);
  await expect(page.getByRole('table').first()).toContainText('780 × 577');
});

test('agrega un material y lo usa', async ({ page }) => {
  await empezar(page);
  await menu(page, /Configuración|Ajustes/);
  await page.getByRole('button', { name: 'Agregar material' }).click();
  await page.getByLabel('Nombre').fill('Tablero de prueba');
  await page.getByLabel('Espesor', { exact: true }).fill('15');
  await menu(page, /Configurar mueble|Mueble/);
  await page.getByLabel('Cuerpo', { exact: true }).selectOption({ label: 'Tablero de prueba 15 mm · Blanco (2440×2150)' });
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
  await menu(page, /Configuración|Ajustes/);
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
  for (const pantalla of ['inicio', 'configurar', 'piezas', 'configuracion']) {
    await page.goto(`/#${pantalla}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra, pantalla).toBeLessThanOrEqual(0);
  }
});
