import { expect, type Page, test } from '@playwright/test';

/**
 * Recorrido e2e contra la app real (UI + backend + PostgreSQL + Redis). Usa el catálogo de ciudades
 * de las migraciones V2 y V3 (Medellín tiene 25 observaciones de ejemplo). Las capturas quedan en el
 * reporte HTML (`npx playwright show-report`) como evidencia de funcionamiento (TAREA #9).
 */

async function evidencia(page: Page, nombre: string) {
  await test.info().attach(nombre, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
}

/**
 * Dropdown de Astryx: sin búsqueda el disparador es un `combobox`; con búsqueda es un botón cuyo
 * nombre empieza por la etiqueta.
 */
async function seleccionar(page: Page, etiqueta: string, opcion: string) {
  const nombre = new RegExp(`^${etiqueta}`);
  await page
    .getByRole('combobox', { name: nombre })
    .or(page.getByRole('button', { name: nombre }))
    .click();
  await page.getByRole('option', { name: opcion, exact: true }).click();
}

test('consulta el clima de una ciudad y navega las páginas con los enlaces HATEOAS', async ({ page }) => {
  await page.goto('/');
  await seleccionar(page, 'País', 'Colombia');
  await seleccionar(page, 'Ciudad', 'Medellín');
  await evidencia(page, '01-dropdowns');
  await page.getByRole('button', { name: 'Buscar' }).click();

  await expect(page.getByRole('heading', { level: 2, name: 'Medellín' })).toBeVisible();
  await expect(page.getByText(/observaciones · página 1 de \d+/)).toBeVisible();
  await expect(page).toHaveURL(/\?pais=Colombia&ciudad=Medell%C3%ADn$/);
  await evidencia(page, '02-consulta-medellin');

  const paginacion = page.getByRole('navigation', { name: 'Paginación' });
  await paginacion.getByRole('button', { name: 'Siguiente' }).click();
  await expect(page.getByText(/página 2 de \d+/)).toBeVisible();
  await expect(page).toHaveURL(/page=1/);
  await evidencia(page, '03-pagina-2');

  // La URL se puede compartir: abrirla directamente muestra la misma página.
  await page.reload();
  await expect(page.getByText(/página 2 de \d+/)).toBeVisible();

  // El botón atrás vuelve a la página anterior.
  await page.goBack();
  await expect(page.getByText(/página 1 de \d+/)).toBeVisible();
});

test('el catálogo trae países y ciudades de la API', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^País/ }).click();
  for (const pais of ['Argentina', 'Colombia', 'España', 'México']) {
    await expect(page.getByRole('option', { name: pais, exact: true })).toBeVisible();
  }
  await page.getByRole('option', { name: 'México', exact: true }).click();
  await page.getByRole('button', { name: /^Ciudad/ }).click();
  await expect(page.getByRole('option', { name: 'Ciudad de México', exact: true })).toBeVisible();
  await evidencia(page, '04-catalogo-mexico');
});

test('registra una observación de una ciudad del catálogo', async ({ page }) => {
  const descripcion = `Registro e2e ${Date.now()}`;
  await page.goto('/registrar');

  await seleccionar(page, 'País', 'Argentina');
  await seleccionar(page, 'Ciudad', 'Ushuaia');
  await page.getByRole('spinbutton', { name: 'Temperatura' }).fill('4.5');
  await page.getByRole('spinbutton', { name: 'Humedad' }).fill('80');
  await page.getByRole('spinbutton', { name: /Presión/ }).fill('1003');
  await seleccionar(page, 'Condición', 'Nieve');
  await page.getByRole('textbox', { name: /Descripción/ }).fill(descripcion);
  await evidencia(page, '05-formulario');

  await page.getByRole('button', { name: 'Registrar', exact: true }).click();

  await expect(page.getByText('Observación registrada')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Ushuaia' })).toBeVisible();
  await expect(page.getByText(descripcion)).toBeVisible();
  await evidencia(page, '06-registrada');
});

test('el formulario valida antes de enviar', async ({ page }) => {
  await page.goto('/registrar');
  await page.getByRole('button', { name: 'Registrar', exact: true }).click();

  await expect(page.getByText('Elige un país').first()).toBeVisible();
  await expect(page.getByText('La temperatura es obligatoria').first()).toBeVisible();
  await evidencia(page, '07-validacion');
});
