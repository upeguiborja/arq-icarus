import { useQuery } from '@tanstack/react-query';
import { API_V1, aRutaRelativa, seguir } from '../../shared/api/client';
import { hrefDe, recorrerPaginas } from '../../shared/api/hal';
import type { PagedModel } from '../../shared/api/types';
import type { Ciudad, Pais } from './tipos';

/** El catálogo solo cambia con un despliegue (ADR003): se considera fresco durante 30 minutos. */
const FRESCURA_CATALOGO = 30 * 60 * 1000;

/** Tamaño de página al recorrer el catálogo; el backend acepta hasta 100. */
const TAMANO_CATALOGO = 100;

export const clavesCiudad = {
  todas: ['ciudad'] as const,
  porHref: (href: string) => ['ciudad', aRutaRelativa(href)] as const,
  paises: ['catalogo', 'paises'] as const,
  ciudadesDe: (hrefCiudades: string) => ['catalogo', 'ciudades', aRutaRelativa(hrefCiudades)] as const,
};

/**
 * Carga una ciudad siguiendo el enlace HAL que la referencia (`_links.ciudad`).
 * Si el recurso de origen no publica el enlace (`href` indefinido), no hace la petición.
 */
export function useCiudad(href: string | undefined) {
  return useQuery({
    queryKey: clavesCiudad.porHref(href ?? ''),
    queryFn: ({ signal }) => seguir<Ciudad>(href as string, signal),
    enabled: Boolean(href),
    staleTime: FRESCURA_CATALOGO,
  });
}

/** Todos los países del catálogo (punto de entrada: `GET /api/v1/paises`). */
export function usePaises() {
  return useQuery({
    queryKey: clavesCiudad.paises,
    queryFn: ({ signal }) =>
      recorrerPaginas<Pais>(`${API_V1}/paises?size=${TAMANO_CATALOGO}`, (href) =>
        seguir<PagedModel<Pais, string>>(href, signal),
      ),
    staleTime: FRESCURA_CATALOGO,
  });
}

/** Todas las ciudades de un país, siguiendo su enlace `ciudades` y luego los `next`. */
export function useCiudadesDe(pais: Pais | undefined) {
  const href = hrefDe(pais?._links, 'ciudades');
  return useQuery({
    queryKey: clavesCiudad.ciudadesDe(href ?? ''),
    queryFn: ({ signal }) =>
      recorrerPaginas<Ciudad>(href as string, (h) => seguir<PagedModel<Ciudad, string>>(h, signal)),
    enabled: Boolean(href),
    staleTime: FRESCURA_CATALOGO,
  });
}
