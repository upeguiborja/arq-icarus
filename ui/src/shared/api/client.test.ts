import { HttpResponse, http } from 'msw';
import { servidor } from '../../test/servidor';
import { ApiError, aRutaRelativa, enviar, seguir } from './client';
import { elementosDe, hrefDe } from './hal';

describe('aRutaRelativa', () => {
  it('quita el host del backend para pasar por el mismo origen', () => {
    expect(aRutaRelativa('http://app:8080/api/v1/clima?pais=Colombia&page=1')).toBe(
      '/api/v1/clima?pais=Colombia&page=1',
    );
  });

  it('deja intactas las rutas relativas', () => {
    expect(aRutaRelativa('/api/v1/ciudades/1')).toBe('/api/v1/ciudades/1');
  });
});

describe('seguir', () => {
  it('pide HAL y devuelve el cuerpo', async () => {
    let accept: string | null = null;
    servidor.use(
      http.get('*/api/v1/ciudades/7', ({ request }) => {
        accept = request.headers.get('Accept');
        return HttpResponse.json({ id: 7, _links: {} });
      }),
    );

    await expect(seguir('http://localhost:8080/api/v1/ciudades/7')).resolves.toMatchObject({ id: 7 });
    expect(accept).toBe('application/hal+json');
  });

  it('convierte un Problem Details en ApiError', async () => {
    servidor.use(
      http.get('*/api/v1/clima/5', () =>
        HttpResponse.json(
          { title: 'Recurso no encontrado', status: 404, detail: 'No existe un registro de clima con id 5' },
          { status: 404, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );

    const error = await seguir('/api/v1/clima/5').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, message: 'No existe un registro de clima con id 5' });
  });

  it('crea un ApiError aunque la respuesta no sea JSON', async () => {
    servidor.use(http.get('*/api/v1/clima/6', () => new HttpResponse('Bad Gateway', { status: 502 })));

    const error = await seguir('/api/v1/clima/6').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(502);
  });
});

describe('enviar', () => {
  it('envía JSON y expone los errores por campo', async () => {
    let tipo: string | null = null;
    servidor.use(
      http.post('*/api/v1/clima', ({ request }) => {
        tipo = request.headers.get('Content-Type');
        return HttpResponse.json(
          {
            title: 'Error de validacion',
            status: 400,
            detail: 'La solicitud no es valida',
            errores: { humedad: 'La humedad maxima es 100' },
          },
          { status: 400 },
        );
      }),
    );

    const error = (await enviar('/api/v1/clima', { humedad: 140 }).catch((e: unknown) => e)) as ApiError;
    expect(tipo).toBe('application/json');
    expect(error.errores).toEqual({ humedad: 'La humedad maxima es 100' });
  });
});

describe('hal', () => {
  it('toma la colección de _embedded sin depender de su nombre', () => {
    const pagina = {
      _embedded: { climaResponseList: [{ id: 1 }] },
      _links: {},
      page: { size: 1, totalElements: 1, totalPages: 1, number: 0 },
    };
    expect(elementosDe(pagina)).toEqual([{ id: 1 }]);
  });

  it('devuelve una lista vacía si la página no trae _embedded', () => {
    expect(elementosDe({ _links: {}, page: { size: 10, totalElements: 0, totalPages: 0, number: 0 } })).toEqual([]);
  });

  it('lee el href de una relación', () => {
    expect(hrefDe({ next: { href: '/x' } }, 'next')).toBe('/x');
    expect(hrefDe<string>({}, 'next')).toBeUndefined();
  });
});
