import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { API_V1, enviar, seguir } from '../../shared/api/client';
import { type Busqueda, hrefBusqueda } from './busqueda';
import type { Clima, ClimaRequest, PaginaClima } from './tipos';

/** Igual al TTL de la caché Redis del backend (ADR001): revalidar antes no trae datos nuevos. */
const FRESCURA_CLIMA = 5 * 60 * 1000;

/**
 * Claves de TanStack Query. País y ciudad se normalizan como lo hace el backend
 * (sin espacios, sin distinguir mayúsculas), así `Medellín` y ` medellín ` comparten caché.
 */
export const clavesClima = {
  todas: ['clima'] as const,
  paginas: () => [...clavesClima.todas, 'pagina'] as const,
  pagina: (b: Busqueda) =>
    [
      ...clavesClima.paginas(),
      { pais: b.pais.trim().toLowerCase(), ciudad: b.ciudad.trim().toLowerCase(), page: b.page, size: b.size },
    ] as const,
};

/** Página de observaciones de una ciudad. Mantiene la página anterior visible mientras carga la nueva. */
export function usePaginaClima(busqueda: Busqueda | null) {
  return useQuery({
    queryKey: busqueda ? clavesClima.pagina(busqueda) : clavesClima.paginas(),
    queryFn: ({ signal }) => seguir<PaginaClima>(hrefBusqueda(busqueda as Busqueda), signal),
    enabled: busqueda !== null,
    staleTime: FRESCURA_CLIMA,
    placeholderData: keepPreviousData,
  });
}

/** Registra una observación. Al terminar invalida todas las páginas de clima (el backend también vacía su caché). */
export function useRegistrarClima() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (solicitud: ClimaRequest) => enviar<Clima>(`${API_V1}/clima`, solicitud),
    onSuccess: () => cliente.invalidateQueries({ queryKey: clavesClima.todas }),
  });
}
