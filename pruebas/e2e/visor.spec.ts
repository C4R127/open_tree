import { expect, test, type Page } from '@playwright/test';

const empezar = async (page: Page, tipo: string) => {
  await page.goto('/');
  await page.getByRole('button', { name: new RegExp(tipo) }).first().click();
};
const visor = (page: Page) => page.getByRole('region', { name: /^Modelo de/ });

test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => {
    throw e;
  });
});

test('tocar el modelo resalta la tabla, y la tabla resalta el modelo', async ({ page }) => {
  await empezar(page, 'Bajo de cocina');
  const lienzo = visor(page).locator('canvas');
  await expect(lienzo).toBeVisible();
  await page.waitForTimeout(300); // La escena se dibuja después de montar el lienzo.
  const { width, height } = (await lienzo.boundingBox())!;
  await lienzo.click({ position: { x: width * 0.45, y: height / 2 } });
  await expect(visor(page)).toContainText('Puerta: 757 × 397 × 18 mm terminada.');
  await expect(page.getByRole('row', { name: /Puerta/ }).getByRole('button')).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('row', { name: /Zócalo/ }).getByRole('button').click();
  await expect(visor(page)).toContainText('Zócalo: 800 × 98 × 18 mm terminada.');
  await page.getByRole('button', { name: 'Quitar selección' }).click();
  await expect(page.getByRole('row', { name: /Zócalo/ }).getByRole('button')).toHaveAttribute('aria-pressed', 'false');
});

test('girar el modelo no elige una pieza, y el despiece lo cambia', async ({ page }) => {
  await empezar(page, 'Ropero');
  const lienzo = visor(page).locator('canvas');
  await expect(lienzo).toBeVisible();
  await page.waitForTimeout(300);
  const antes = await lienzo.screenshot();
  const caja = (await lienzo.boundingBox())!;
  await page.mouse.move(caja.x + 120, caja.y + 120);
  await page.mouse.down();
  await page.mouse.move(caja.x + 200, caja.y + 125, { steps: 4 });
  await page.mouse.up();
  await expect(visor(page)).toContainText('toca una pieza para reconocerla');
  await page.waitForTimeout(100);
  const girado = await lienzo.screenshot();
  expect(girado.equals(antes)).toBe(false);
  await visor(page).getByLabel('Despiece').fill('80');
  await expect(visor(page)).toContainText('80 %');
  await page.waitForTimeout(100);
  expect((await lienzo.screenshot()).equals(girado)).toBe(false);
});

test('las vistas planas dibujan todas las piezas, con cotas', async ({ page }) => {
  await empezar(page, 'Ropero');
  for (const [vista, cotas] of [['Frontal', ['1800', '2400']], ['Lateral', ['600', '2400']], ['Superior', ['1800', '600']]] as const) {
    await visor(page).getByRole('button', { name: vista, exact: true }).click();
    await expect(visor(page).locator('rect[data-pieza]')).toHaveCount(32);
    for (const cota of cotas) await expect(visor(page).locator('svg text', { hasText: cota })).toHaveCount(1);
  }
  // 4 puertas y 3 frentes de cajón menos.
  await visor(page).getByLabel('Ocultar puertas y frentes').check();
  await expect(visor(page).locator('rect[data-pieza]')).toHaveCount(25);
  await visor(page).getByRole('button', { name: 'Frontal' }).click();
  await page.getByRole('row', { name: /Divisor/ }).getByRole('button').click();
  await expect(visor(page).locator('svg text', { hasText: '2264' })).toHaveCount(1);
});

test('en Piezas el modelo sigue a la pieza elegida entre muebles', async ({ page }) => {
  await empezar(page, 'Bajo de cocina');
  await page.getByRole('button', { name: 'Agregar mueble' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Mesa' }).click();
  await expect(visor(page)).toBeVisible();
  await page.goto('/#piezas');
  await expect(visor(page)).toHaveAccessibleName('Modelo de Bajo de cocina');
  await page.getByRole('button', { name: 'Pata', exact: true }).filter({ visible: true }).click();
  await expect(visor(page)).toHaveAccessibleName('Modelo de Mesa');
  await expect(visor(page)).toContainText('Pata: 725 × 70 × 70 mm terminada.');
});

test('sin aceleración 3D quedan las vistas planas', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await empezar(page, 'Mesa');
  await expect(visor(page).locator('rect[data-pieza]')).toHaveCount(9);
  await visor(page).getByRole('button', { name: '3D' }).click();
  await expect(visor(page)).toContainText('no puede mostrar el modelo 3D');
});
