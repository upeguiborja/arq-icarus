import { useQuery } from '@tanstack/react-query';
import { aRutaRelativa, seguir } from '../../shared/api/client';
import type { Ciudad } from './tipos';

/** Una ciudad cambia muy poco: se considera fresca durante 30 minutos. */
const FRESCURA_CIUDAD = 30 * 60 * 1000;

export const clavesCiudad = {
  todas: ['ciudad'] as const,
  porHref: (href: string) => ['ciudad', aRutaRelativa(href)] as const,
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
    staleTime: FRESCURA_CIUDAD,
  });
}
