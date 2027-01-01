import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const ir = (page: Page, pantalla: string) => page.goto(`/#${pantalla}`);
const empezar = async (page: Page, tipo = 'Bajo de cocina') => {
  await page.goto('/');
  await page.getByRole('button', { name: new RegExp(tipo) }).first().click();
  await expect(page.getByRole('heading', { name: 'Configurar mueble' })).toBeVisible();
};
const total = (page: Page) => page.getByRole('article').filter({ hasText: 'Total para el cliente' });
const bajarPdf = async (page: Page, boton: string) => {
  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: boton }).click();
  const archivo = await descarga;
  const contenido = await readFile(await archivo.path());
  expect(contenido.subarray(0, 5).toString()).toBe('%PDF-');
  return archivo.suggestedFilename();
};

test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => {
    throw e;
  });
});

test('el ejemplo de la especificación da S/ 733.54', async ({ page }) => {
  await empezar(page);
  await ir(page, 'configuracion');
  for (const [campo, precio] of [
    ['Melamina MDP 18 mm · Blanco', '200'], ['MDF 3 mm · Blanco', '30'], ['Canto grueso', '3'], ['Canto delgado', '1'],
    ['Bisagra', '5'], ['Pata regulable', '3'], ['Soporte de repisa', '0.5'],
  ] as const) {
    await page.getByRole('group', { name: campo.includes('mm') ? 'Materiales' : 'Cantos y herrajes' }).getByLabel(campo, { exact: true }).fill(precio);
  }
  await ir(page, 'cotizacion');
  await page.getByLabel('Importe de mano de obra').fill('150');
  await expect(total(page)).toContainText('S/ 733.54');
  await expect(page.getByRole('row', { name: /^Costo/ })).toContainText('S/ 435.15');
  await expect(page.getByText('Falta el precio de: Jalador, Tornillo de armado.')).toBeVisible();

  const cliente = page.getByRole('article', { name: 'Vista previa' });
  await expect(cliente).toContainText('S/ 733.54');
  await expect(cliente).not.toContainText(/435\.15|margen|utilidad|costo/i);
  await page.reload();
  await expect(total(page)).toContainText('S/ 733.54');
});

test('un precio cambiado vale solo para el proyecto y se puede volver atrás', async ({ page }) => {
  await empezar(page, 'Mesa');
  await ir(page, 'cotizacion');
  await page.getByLabel(/^Precio de Pino/).fill('10');
  await expect(total(page)).not.toContainText('S/ 0.00');
  await ir(page, 'configuracion');
  await expect(page.getByRole('group', { name: 'Materiales' }).getByLabel('Pino 25 mm · Natural')).toHaveValue('0');
  await ir(page, 'cotizacion');
  await page.getByRole('button', { name: 'Volver a Configuración' }).click();
  await expect(total(page)).toContainText('S/ 0.00');
});

test('margen, impuesto y cobro por área cambian el total', async ({ page }) => {
  await empezar(page);
  await ir(page, 'cotizacion');
  await page.getByLabel('Importe de otros').fill('100');
  await page.getByLabel('Impuesto', { exact: true }).fill('0');
  await expect(total(page)).toContainText('S/ 142.86');
  await expect(page.getByText('un costo de S/ 100.00 se vende a S/ 142.86')).toBeVisible();
  await page.getByLabel('Margen', { exact: true }).fill('100');
  await expect(page.getByText('No es un valor válido. Se sigue usando 30.')).toBeVisible();
  await page.getByLabel('Margen', { exact: true }).fill('50');
  await expect(total(page)).toContainText('S/ 200.00');
  await page.getByRole('button', { name: 'Área usada + merma' }).click();
  await expect(page.getByText('+ 15 % de merma').first()).toBeVisible();
});

test('descarga el PDF del cliente y el de taller', async ({ page }) => {
  await empezar(page, 'Ropero');
  await ir(page, 'cotizacion');
  await page.getByLabel('Cliente', { exact: true }).fill('Ana 🪑');
  await page.getByLabel('Notas').fill('Incluye instalación.\nSin flete.');
  expect(await bajarPdf(page, 'PDF para el cliente')).toBe('proyecto-1-cotizacion.pdf');
  for (const pantalla of ['piezas', 'plano', 'herrajes']) {
    await ir(page, pantalla);
    expect(await bajarPdf(page, 'PDF de taller')).toBe('proyecto-1-taller.pdf');
  }
});

test('copia el resumen sin costos ni margen', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await empezar(page);
  await ir(page, 'cotizacion');
  await page.getByLabel('Importe de mano de obra').fill('100');
  await page.getByRole('button', { name: 'Copiar resumen para WhatsApp' }).click();
  await expect(page.getByText('Copiado.')).toBeVisible();
  const texto = await page.evaluate(() => navigator.clipboard.readText());
  expect(texto).toContain('*Total: S/ 168.57*');
  expect(texto).not.toMatch(/costo|margen|mano de obra|100\.00/i);
});

test('con errores no se entrega una cotización incompleta', async ({ page }) => {
  await empezar(page);
  await page.getByLabel('Largo (L)').fill('');
  await ir(page, 'cotizacion');
  await expect(page.getByText('Lista incompleta: «Bajo de cocina»')).toBeVisible();
  await expect(page.getByRole('button', { name: 'PDF para el cliente' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Copiar resumen para WhatsApp' })).toBeDisabled();
  await expect(page.locator('body')).not.toContainText('NaN');
});

test('los datos del taller salen en la cotización', async ({ page }) => {
  await empezar(page);
  await ir(page, 'configuracion');
  await page.getByLabel('Nombre del taller').fill('Taller Uno');
  await ir(page, 'cotizacion');
  await expect(page.getByRole('article', { name: 'Vista previa' })).toContainText('Taller Uno');
});
