import { screen, waitFor } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { parametrosActuales, renderizarApp } from '../../test/renderizar';
import { campoSelector, seleccionar } from '../../test/seleccionar';
import { servidor } from '../../test/servidor';

async function escribirNumero(usuario: UserEvent, etiqueta: RegExp, valor: string) {
  const campo = screen.getByRole('spinbutton', { name: etiqueta });
  await usuario.clear(campo);
  await usuario.type(campo, valor);
  await usuario.tab();
}

async function llenarObligatorios(usuario: UserEvent) {
  await escribirNumero(usuario, /^Temperatura/, '24.5');
  await escribirNumero(usuario, /^Humedad/, '68');
  await seleccionar(usuario, 'Condición', 'Nublado');
}

describe('RegistrarClimaPage', () => {
  it('prellena país y ciudad desde la URL', async () => {
    renderizarApp('/registrar?pais=Colombia&ciudad=Leticia');
    await waitFor(() => expect(campoSelector('País')).toHaveTextContent('Colombia'));
    await waitFor(() => expect(campoSelector('Ciudad')).toHaveTextContent('Leticia'));
  });

  it('valida en el navegador antes de enviar', async () => {
    let enviado = false;
    servidor.use(
      http.post('*/api/v1/clima', () => {
        enviado = true;
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    const { usuario } = renderizarApp('/registrar');

    await usuario.click(await screen.findByRole('button', { name: 'Registrar' }));

    expect(await screen.findByText('Elige un país')).toBeInTheDocument();
    expect(screen.getByText('La temperatura es obligatoria')).toBeInTheDocument();
    expect(screen.getByText('La condición es obligatoria')).toBeInTheDocument();
    expect(enviado).toBe(false);
  });

  it('envía la observación y vuelve a la consulta de esa ciudad', async () => {
    let cuerpo: Record<string, unknown> | undefined;
    servidor.use(
      http.post('*/api/v1/clima', async ({ request }) => {
        cuerpo = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          { id: 99, _links: { self: { href: 'http://localhost:8080/api/v1/clima/99' } } },
          { status: 201 },
        );
      }),
    );
    const { router, usuario } = renderizarApp('/registrar');

    await seleccionar(usuario, 'País', 'Colombia');
    await seleccionar(usuario, 'Ciudad', 'Medellín');
    await llenarObligatorios(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Registrar' }));

    expect(await screen.findByText('Observación registrada')).toBeInTheDocument();
    expect(cuerpo).toEqual({
      pais: 'Colombia',
      ciudad: 'Medellín',
      temperatura: 24.5,
      humedad: 68,
      condicion: 'NUBLADO',
    });
    expect(router.state.location.pathname).toBe('/');
    expect(parametrosActuales(router).toString()).toBe('pais=Colombia&ciudad=Medell%C3%ADn');
  });

  it('muestra en cada campo los errores 400 del backend', async () => {
    servidor.use(
      http.post('*/api/v1/clima', () =>
        HttpResponse.json(
          {
            title: 'Error de validacion',
            status: 400,
            detail: 'La solicitud no es valida',
            errores: { temperatura: 'La temperatura maxima es 60 C' },
          },
          { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    const { usuario } = renderizarApp('/registrar?pais=Colombia&ciudad=Medell%C3%ADn');

    await waitFor(() => campoSelector('Ciudad'));
    await llenarObligatorios(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Registrar' }));

    const temperatura = screen.getByRole('spinbutton', { name: 'Temperatura' });
    await waitFor(() => expect(temperatura).toHaveAccessibleDescription(/La temperatura maxima es 60 C/));
    expect(screen.queryByText('No se pudo registrar la observación')).not.toBeInTheDocument();
  });

  it('muestra un aviso general si el servidor falla', async () => {
    servidor.use(
      http.post('*/api/v1/clima', () =>
        HttpResponse.json(
          { title: 'Error interno', status: 500, detail: 'Ocurrio un error inesperado' },
          { status: 500 },
        ),
      ),
    );
    const { usuario } = renderizarApp('/registrar?pais=Colombia&ciudad=Medell%C3%ADn');

    await waitFor(() => campoSelector('Ciudad'));
    await llenarObligatorios(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Registrar' }));

    expect(await screen.findByText('No se pudo registrar la observación')).toBeInTheDocument();
    expect(screen.getByText('Ocurrio un error inesperado')).toBeInTheDocument();
  });

  it('muestra en el campo Ciudad el 422 de una ciudad fuera del catálogo', async () => {
    const { usuario } = renderizarApp('/registrar?pais=Colombia&ciudad=Gotham');

    await waitFor(() => campoSelector('Ciudad'));
    await llenarObligatorios(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Registrar' }));

    const ciudad = campoSelector('Ciudad');
    await waitFor(() => expect(ciudad).toHaveAccessibleDescription(/El ciudad no esta en el catalogo/));
  });
});
