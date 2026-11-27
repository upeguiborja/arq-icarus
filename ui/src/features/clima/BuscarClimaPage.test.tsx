import { screen, waitFor, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { paginaMedellin } from '../../test/manejadores';
import { parametrosActuales, renderizarApp } from '../../test/renderizar';
import { campoSelector, seleccionar } from '../../test/seleccionar';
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
    expect(screen.getByText('6,2442° N, 75,5812° O')).toBeInTheDocument();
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

  it('busca eligiendo país y ciudad de los dropdowns del catálogo', async () => {
    const { router, usuario } = renderizarApp('/');

    await seleccionar(usuario, 'País', 'Colombia');
    // Medellín está en la segunda página de ciudades: la UI tuvo que seguir el enlace `next`.
    await seleccionar(usuario, 'Ciudad', 'Medellín');
    await usuario.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(await screen.findByText('Observación 1')).toBeInTheDocument();
    expect(parametrosActuales(router).toString()).toBe('pais=Colombia&ciudad=Medell%C3%ADn');
  });

  it('la ciudad queda deshabilitada hasta elegir un país y se limpia al cambiarlo', async () => {
    const { usuario } = renderizarApp('/?pais=Colombia&ciudad=Medell%C3%ADn');
    const ciudad = await waitFor(() => campoSelector('Ciudad'));
    await screen.findByText('Observación 1');
    expect(ciudad).toHaveTextContent('Medellín');

    await seleccionar(usuario, 'País', 'España');
    expect(campoSelector('Ciudad')).not.toHaveTextContent('Medellín');
  });

  it('pide elegir país y ciudad antes de buscar', async () => {
    const { usuario } = renderizarApp('/');
    await usuario.click(await screen.findByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText('Elige un país')).toBeInTheDocument();
    expect(screen.getByText('Elige una ciudad')).toBeInTheDocument();
  });

  it('avisa si la ciudad de la URL no está en el catálogo', async () => {
    renderizarApp('/?pais=Colombia&ciudad=Gotham');

    expect(await screen.findByRole('heading', { name: 'Ciudad no encontrada' })).toBeInTheDocument();
    expect(screen.getByText(/no está en el catálogo/)).toBeInTheDocument();
  });

  it('ofrece registrar la primera observación de una ciudad sin datos', async () => {
    renderizarApp('/?pais=Colombia&ciudad=Leticia');

    expect(await screen.findByRole('heading', { name: 'Sin observaciones' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Registrar observación' })).toHaveAttribute(
      'href',
      '/registrar?pais=Colombia&ciudad=Leticia',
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
