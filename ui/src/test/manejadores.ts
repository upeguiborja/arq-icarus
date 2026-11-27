import { HttpResponse, http } from 'msw';
import type { Ciudad, Pais } from '../features/ciudades';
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

/** Catálogo simulado (ADR003). Leticia existe pero no tiene observaciones. */
const CATALOGO: Record<string, { codigo: string; ciudades: { id: number; nombre: string }[] }> = {
  Colombia: {
    codigo: 'CO',
    ciudades: [
      { id: 2, nombre: 'Bogotá' },
      { id: 3, nombre: 'Leticia' },
      { id: 1, nombre: 'Medellín' },
    ],
  },
  España: { codigo: 'ES', ciudades: [{ id: 10, nombre: 'Madrid' }] },
};

function ciudadDelCatalogo(pais: string, id: number, nombre: string): Ciudad {
  return {
    id,
    nombre,
    pais,
    codigoPais: CATALOGO[pais]?.codigo ?? null,
    latitud: null,
    longitud: null,
    _links: { self: { href: `${HOST}/api/v1/ciudades/${id}` } },
  };
}

function buscarEnCatalogo(pais: string, ciudad?: string) {
  const nombrePais = Object.keys(CATALOGO).find((p) => p.toLowerCase() === pais.trim().toLowerCase());
  if (!nombrePais) return { nombrePais: undefined, ciudad: undefined };
  const encontrada = ciudad
    ? CATALOGO[nombrePais]?.ciudades.find((c) => c.nombre.toLowerCase() === ciudad.trim().toLowerCase())
    : undefined;
  return { nombrePais, ciudad: encontrada };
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

const HAL = { headers: { 'Content-Type': 'application/hal+json' } };

export const manejadores = [
  http.get('*/api/v1/paises', () => {
    const paises: Pais[] = Object.entries(CATALOGO).map(([nombre, { codigo, ciudades }]) => ({
      nombre,
      codigoPais: codigo,
      ciudades: ciudades.length,
      _links: {
        ciudades: { href: `${HOST}/api/v1/ciudades?${new URLSearchParams({ pais: nombre, page: '0', size: '2' })}` },
      },
    }));
    return HttpResponse.json(
      {
        _embedded: { paisResponseList: paises },
        _links: { self: { href: `${HOST}/api/v1/paises?page=0&size=100` } },
        page: { size: 100, totalElements: paises.length, totalPages: 1, number: 0 },
      },
      HAL,
    );
  }),

  // Ciudades de a 2 por página, para que la UI tenga que seguir los enlaces `next`.
  http.get('*/api/v1/ciudades', ({ request }) => {
    const url = new URL(request.url);
    const { nombrePais } = buscarEnCatalogo(url.searchParams.get('pais') ?? '');
    if (!nombrePais) return problema(404, 'Recurso no encontrado', 'No existe el pais en el catalogo');
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 2);
    const todas = CATALOGO[nombrePais]?.ciudades ?? [];
    const enPagina = todas.slice(page * size, page * size + size);
    const enlace = (p: number) => ({
      href: `${HOST}/api/v1/ciudades?${new URLSearchParams({ pais: nombrePais, page: String(p), size: String(size) })}`,
    });
    const totalPaginas = Math.ceil(todas.length / size);
    return HttpResponse.json(
      {
        _embedded: { ciudadResponseList: enPagina.map((c) => ciudadDelCatalogo(nombrePais, c.id, c.nombre)) },
        _links: { self: enlace(page), ...(page + 1 < totalPaginas && { next: enlace(page + 1) }) },
        page: { size, totalElements: todas.length, totalPages: totalPaginas, number: page },
      },
      HAL,
    );
  }),

  http.get('*/api/v1/clima', ({ request }) => {
    const url = new URL(request.url);
    const pais = url.searchParams.get('pais') ?? '';
    const ciudad = url.searchParams.get('ciudad') ?? '';
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 10);
    if (pais.toLowerCase() === 'colombia' && ciudad.toLowerCase() === 'medellín') {
      return HttpResponse.json(paginaMedellin(page, size, pais, ciudad), HAL);
    }
    const encontrada = buscarEnCatalogo(pais, ciudad).ciudad;
    if (encontrada) {
      const params = new URLSearchParams({ pais, ciudad, page: String(page), size: String(size) });
      return HttpResponse.json(
        {
          _links: {
            self: { href: `${HOST}/api/v1/clima?${params}` },
            first: { href: `${HOST}/api/v1/clima?${params}` },
            last: { href: `${HOST}/api/v1/clima?${params}` },
            ciudad: { href: `${HOST}/api/v1/ciudades/${encontrada.id}` },
          },
          page: { size, totalElements: 0, totalPages: 0, number: page },
        },
        HAL,
      );
    }
    return problema(404, 'Recurso no encontrado', `No existe la ciudad '${ciudad}' en el pais '${pais}'`);
  }),

  http.get('*/api/v1/ciudades/:id', ({ params }) => {
    if (params.id === '1') return HttpResponse.json(medellin, HAL);
    const id = Number(params.id);
    for (const [pais, { ciudades }] of Object.entries(CATALOGO)) {
      const c = ciudades.find((x) => x.id === id);
      if (c) return HttpResponse.json(ciudadDelCatalogo(pais, c.id, c.nombre), HAL);
    }
    return problema(404, 'Recurso no encontrado', `No existe una ciudad con id ${id}`);
  }),

  http.post('*/api/v1/clima', async ({ request }) => {
    const cuerpo = (await request.json()) as Record<string, unknown>;
    const { nombrePais, ciudad } = buscarEnCatalogo(String(cuerpo.pais ?? ''), String(cuerpo.ciudad ?? ''));
    if (!ciudad) {
      const campo = nombrePais ? 'ciudad' : 'pais';
      return problema(422, 'Referencia inexistente', `El ${campo} no esta en el catalogo`, {
        errores: { [campo]: `El ${campo} no esta en el catalogo` },
      });
    }
    const creado = observacion(99, { temperatura: cuerpo.temperatura as number, humedad: cuerpo.humedad as number });
    return HttpResponse.json(creado, {
      status: 201,
      headers: { 'Content-Type': 'application/hal+json', Location: `${HOST}/api/v1/clima/99` },
    });
  }),
];

export { problema };
