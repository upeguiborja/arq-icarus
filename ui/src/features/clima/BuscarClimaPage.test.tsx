import { screen, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { paginaMedellin } from '../../test/manejadores';
import { parametrosActuales, renderizarApp } from '../../test/renderizar';
import { servidor } from '../../test/servidor';

const URL_MEDELLIN = '/?pais=Colombia&ciudad=Medell%C3%ADn';

describe('BuscarClimaPage', () => {
  it('invita a buscar cuando la URL no trae criterios', async () => {
    renderizarApp('/');
    expect(await screen.findByRole('heading', { name: 'Busca una ciudad' })).toBeInTheDocument();
  });

  it('muestra la ciudad (siguiendo el enlace HAL) y la primera página', async () => {
    renderizarApp(URL_MEDELLIN);

    expect(await screen.findByRole('heading', { level: 2, name: 'Medellín' })).toBeInTheDocument();
    expect(screen.getByText('Colombia')).toBeInTheDocument();
    expect(screen.getByText('Observación 1')).toBeInTheDocument();
    expect(screen.getByText('25 observaciones · página 1 de 3')).toBeInTheDocument();
  });

  it('pagina siguiendo los enlaces next/prev y guarda la página en la URL', async () => {
    const { router, usuario } = renderizarApp(URL_MEDELLIN);
    const paginacion = await screen.findByRole('navigation', { name: 'Paginación' });

    expect(within(paginacion).getByRole('button', { name: 'Anterior' })).toHaveAttribute('aria-disabled', 'true');
    await usuario.click(within(paginacion).getByRole('button', { name: 'Siguiente' }));

    expect(await screen.findByText('Observación 11')).toBeInTheDocument();
    expect(parametrosActuales(router).get('page')).toBe('1');
    expect(screen.getByText('25 observaciones · página 2 de 3')).toBeInTheDocument();

    await usuario.click(within(paginacion).getByRole('button', { name: 'Última' }));
    expect(await screen.findByText('Observación 25')).toBeInTheDocument();
    expect(within(paginacion).getByRole('button', { name: 'Siguiente' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('deshabilita "Siguiente" cuando la API no publica el enlace next', async () => {
    servidor.use(
      http.get('*/api/v1/clima', () => {
        const pagina = paginaMedellin(0, 10);
        delete pagina._links.next;
        return HttpResponse.json(pagina);
      }),
    );
    renderizarApp(URL_MEDELLIN);
    const paginacion = await screen.findByRole('navigation', { name: 'Paginación' });
    expect(within(paginacion).getByRole('button', { name: 'Siguiente' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('busca desde el formulario y deja la búsqueda en la URL', async () => {
    const { router, usuario } = renderizarApp('/');

    await usuario.type(await screen.findByRole('textbox', { name: 'País' }), 'Colombia');
    await usuario.type(screen.getByRole('textbox', { name: 'Ciudad' }), 'Medellín');
    await usuario.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(await screen.findByText('Observación 1')).toBeInTheDocument();
    expect(parametrosActuales(router).toString()).toBe('pais=Colombia&ciudad=Medell%C3%ADn');
  });

  it('valida que país y ciudad no estén vacíos', async () => {
    const { usuario } = renderizarApp('/');
    await usuario.click(await screen.findByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText('Escribe el país')).toBeInTheDocument();
    expect(screen.getByText('Escribe la ciudad')).toBeInTheDocument();
  });

  it('ofrece registrar la primera observación cuando la ciudad no existe', async () => {
    renderizarApp('/?pais=Colombia&ciudad=Gotham');

    expect(await screen.findByRole('heading', { name: 'Ciudad no encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Registrar observación' })).toHaveAttribute(
      'href',
      '/registrar?pais=Colombia&ciudad=Gotham',
    );
  });

  it('muestra un error recuperable si el servidor falla', async () => {
    servidor.use(
      http.get('*/api/v1/clima', () =>
        HttpResponse.json(
          { title: 'Error interno', status: 500, detail: 'Ocurrio un error inesperado' },
          { status: 500 },
        ),
      ),
    );
    renderizarApp(URL_MEDELLIN);

    expect(await screen.findByText('No pudimos consultar el clima', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});
