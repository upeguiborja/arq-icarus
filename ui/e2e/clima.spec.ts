import { expect, type Page, test } from '@playwright/test';

/**
 * Recorrido e2e contra la app real (UI + backend + PostgreSQL + Redis). Usa los datos de ejemplo
 * de la migración V2 (Medellín tiene 25 observaciones). Las capturas quedan en el reporte HTML
 * (`npx playwright show-report`) como evidencia de funcionamiento (TAREA #9).
 */

async function evidencia(page: Page, nombre: string) {
  await test.info().attach(nombre, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
}

test('consulta el clima de una ciudad y navega las páginas con los enlaces HATEOAS', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'País' }).fill('Colombia');
  await page.getByRole('textbox', { name: 'Ciudad' }).fill('medellín');
  await page.getByRole('button', { name: 'Buscar' }).click();

  await expect(page.getByRole('heading', { level: 2, name: 'Medellín' })).toBeVisible();
  await expect(page.getByText(/observaciones · página 1 de \d+/)).toBeVisible();
  await expect(page).toHaveURL(/\?pais=Colombia&ciudad=medell%C3%ADn$/);
  await evidencia(page, '01-consulta-medellin');

  const paginacion = page.getByRole('navigation', { name: 'Paginación' });
  await paginacion.getByRole('button', { name: 'Siguiente' }).click();
  await expect(page.getByText(/página 2 de \d+/)).toBeVisible();
  await expect(page).toHaveURL(/page=1/);
  await evidencia(page, '02-pagina-2');

  // La URL se puede compartir: abrirla directamente muestra la misma página.
  await page.reload();
  await expect(page.getByText(/página 2 de \d+/)).toBeVisible();

  // El botón atrás vuelve a la página anterior.
  await page.goBack();
  await expect(page.getByText(/página 1 de \d+/)).toBeVisible();
});

test('registra la primera observación de una ciudad nueva', async ({ page }) => {
  const ciudad = `Prueba ${Date.now()}`;
  await page.goto(`/?${new URLSearchParams({ pais: 'Colombia', ciudad })}`);

  await expect(page.getByRole('heading', { name: 'Ciudad no encontrada' })).toBeVisible();
  await evidencia(page, '03-ciudad-no-encontrada');
  await page.getByRole('link', { name: 'Registrar observación' }).click();

  await expect(page.getByRole('textbox', { name: 'Ciudad' })).toHaveValue(ciudad);
  await page.getByRole('textbox', { name: /Código de país/ }).fill('CO');
  await page.getByRole('spinbutton', { name: 'Temperatura' }).fill('24.5');
  await page.getByRole('spinbutton', { name: 'Humedad' }).fill('68');
  await page.getByRole('spinbutton', { name: /Presión/ }).fill('1013');
  await page.getByRole('combobox', { name: 'Condición' }).click();
  await page.getByRole('option', { name: 'Lluvia' }).click();
  await page.getByRole('textbox', { name: /Descripción/ }).fill('Registro desde la prueba e2e');
  await evidencia(page, '04-formulario');

  await page.getByRole('button', { name: 'Registrar', exact: true }).click();

  await expect(page.getByText('Observación registrada')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: ciudad })).toBeVisible();
  await expect(page.getByText('1 observación · página 1 de 1')).toBeVisible();
  await expect(page.getByText('Registro desde la prueba e2e')).toBeVisible();
  await evidencia(page, '05-registrada');
});

test('el formulario valida antes de enviar', async ({ page }) => {
  await page.goto('/registrar');
  await page.getByRole('button', { name: 'Registrar', exact: true }).click();

  await expect(page.getByText('El país es obligatorio').first()).toBeVisible();
  await expect(page.getByText('La temperatura es obligatoria').first()).toBeVisible();
  await evidencia(page, '06-validacion');
});
