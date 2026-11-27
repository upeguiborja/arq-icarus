import { API_V1 } from '../../shared/api/client';
import { parametrosDe } from '../../shared/api/hal';

/**
 * Criterios de búsqueda de clima. Viven en los search params de la URL (ADR002 §7) con los
 * mismos nombres que la API, así un enlace HAL de paginación se copia tal cual a la URL.
 */
export interface Busqueda {
  pais: string;
  ciudad: string;
  /** Página base 0, como en la API. */
  page: number;
  size: number;
}

export const TAMANOS_PAGINA = [5, 10, 20, 50] as const;
export const TAMANO_POR_DEFECTO = 10;

const PARAMETROS = ['pais', 'ciudad', 'page', 'size'] as const;

function entero(valor: string | null, porDefecto: number, minimo: number): number {
  const n = valor === null ? Number.NaN : Number.parseInt(valor, 10);
  return Number.isFinite(n) && n >= minimo ? n : porDefecto;
}

/** Lee la búsqueda de la URL; `null` si falta el país o la ciudad. */
export function leerBusqueda(params: URLSearchParams): Busqueda | null {
  const pais = params.get('pais')?.trim() ?? '';
  const ciudad = params.get('ciudad')?.trim() ?? '';
  if (!pais || !ciudad) return null;
  return {
    pais,
    ciudad,
    page: entero(params.get('page'), 0, 0),
    size: entero(params.get('size'), TAMANO_POR_DEFECTO, 1),
  };
}

/** Search params de la URL de la app para una búsqueda (omite valores por defecto). */
export function aParametros(busqueda: Busqueda): URLSearchParams {
  const params = new URLSearchParams({ pais: busqueda.pais, ciudad: busqueda.ciudad });
  if (busqueda.page > 0) params.set('page', String(busqueda.page));
  if (busqueda.size !== TAMANO_POR_DEFECTO) params.set('size', String(busqueda.size));
  return params;
}

/** Punto de partida de la navegación: la búsqueda inicial es la única URL de la API que arma la UI. */
export function hrefBusqueda(busqueda: Busqueda): string {
  const params = new URLSearchParams({
    pais: busqueda.pais,
    ciudad: busqueda.ciudad,
    page: String(busqueda.page),
    size: String(busqueda.size),
  });
  return `${API_V1}/clima?${params}`;
}

/** Search params de la app a partir de un enlace HAL de paginación (`next`, `prev`, …). */
export function parametrosDesdeEnlace(href: string): URLSearchParams {
  const deEnlace = parametrosDe(href);
  const params = new URLSearchParams();
  for (const nombre of PARAMETROS) {
    const valor = deEnlace.get(nombre);
    if (valor !== null) params.set(nombre, valor);
  }
  const busqueda = leerBusqueda(params);
  return busqueda ? aParametros(busqueda) : params;
}
