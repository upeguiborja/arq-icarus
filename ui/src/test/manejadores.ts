import { HttpResponse, http } from 'msw';
import type { Ciudad } from '../features/ciudades';
import type { Clima, PaginaClima } from '../features/clima/tipos';

/**
 * Respuestas HAL con la misma forma que produce Spring HATEOAS en el backend: enlaces absolutos
 * (host del backend), colección en `_embedded.climaResponseList` y `_embedded` ausente si está vacía.
 */
export const HOST = 'http://localhost:8080';

export const medellin: Ciudad = {
  id: 1,
  nombre: 'Medellín',
  pais: 'Colombia',
  codigoPais: 'CO',
  latitud: 6.2442,
  longitud: -75.5812,
  _links: { self: { href: `${HOST}/api/v1/ciudades/1` } },
};

export function observacion(id: number, extra: Partial<Clima> = {}): Clima {
  return {
    id,
    ciudadId: 1,
    fechaObservacion: `2026-11-27T${String(10 + (id % 10)).padStart(2, '0')}:00:00Z`,
    temperatura: 20 + id,
    sensacionTermica: 21 + id,
    humedad: 60 + id,
    presion: 1012,
    velocidadViento: 8,
    direccionViento: 135,
    precipitacion: 0,
    condicion: 'NUBLADO',
    descripcion: `Observación ${id}`,
    _links: {
      self: { href: `${HOST}/api/v1/clima/${id}` },
      ciudad: { href: `${HOST}/api/v1/ciudades/1` },
    },
    ...extra,
  };
}

const TOTAL_MEDELLIN = 25;

function enlace(pais: string, ciudad: string, page: number, size: number) {
  const params = new URLSearchParams({ pais, ciudad, page: String(page), size: String(size) });
  return { href: `${HOST}/api/v1/clima?${params}` };
}

/** Página de Medellín como la arma `ClimaController.consultar`. */
export function paginaMedellin(page: number, size: number, pais = 'Colombia', ciudad = 'Medellín'): PaginaClima {
  const totalPaginas = Math.ceil(TOTAL_MEDELLIN / size);
  const ultima = Math.max(totalPaginas - 1, 0);
  const desde = page * size;
  const ids = Array.from({ length: Math.max(0, Math.min(size, TOTAL_MEDELLIN - desde)) }, (_, i) => desde + i + 1);
  return {
    ...(ids.length > 0 && { _embedded: { climaResponseList: ids.map((id) => observacion(id)) } }),
    _links: {
      self: enlace(pais, ciudad, page, size),
      first: enlace(pais, ciudad, 0, size),
      ...(page > 0 && { prev: enlace(pais, ciudad, Math.min(page - 1, ultima), size) }),
      ...(page + 1 < totalPaginas && { next: enlace(pais, ciudad, page + 1, size) }),
      last: enlace(pais, ciudad, ultima, size),
      ciudad: { href: `${HOST}/api/v1/ciudades/1` },
    },
    page: { size, totalElements: TOTAL_MEDELLIN, totalPages: totalPaginas, number: page },
  };
}

function problema(status: number, title: string, detail: string, extra: Record<string, unknown> = {}) {
  return HttpResponse.json(
    { type: 'about:blank', title, status, detail, instance: '/api/v1/clima', ...extra },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

export const manejadores = [
  http.get('*/api/v1/clima', ({ request }) => {
    const url = new URL(request.url);
    const pais = url.searchParams.get('pais') ?? '';
    const ciudad = url.searchParams.get('ciudad') ?? '';
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 10);
    if (pais.toLowerCase() === 'colombia' && ciudad.toLowerCase() === 'medellín') {
      return HttpResponse.json(paginaMedellin(page, size, pais, ciudad), {
        headers: { 'Content-Type': 'application/hal+json' },
      });
    }
    return problema(404, 'Recurso no encontrado', `No existe la ciudad '${ciudad}' en el pais '${pais}'`);
  }),

  http.get('*/api/v1/ciudades/1', () =>
    HttpResponse.json(medellin, { headers: { 'Content-Type': 'application/hal+json' } }),
  ),

  http.post('*/api/v1/clima', async ({ request }) => {
    const cuerpo = (await request.json()) as Record<string, unknown>;
    const creado = observacion(99, { temperatura: cuerpo.temperatura as number, humedad: cuerpo.humedad as number });
    return HttpResponse.json(creado, {
      status: 201,
      headers: { 'Content-Type': 'application/hal+json', Location: `${HOST}/api/v1/clima/99` },
    });
  }),
];

export { problema };
