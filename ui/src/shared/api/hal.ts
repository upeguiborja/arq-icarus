import type { Links, PagedModel } from './types';

/**
 * Elementos de una página HAL. Spring HATEOAS nombra la colección según el tipo del recurso,
 * así que se toma la primera lista de `_embedded` en lugar de depender del nombre.
 */
export function elementosDe<T>(pagina: PagedModel<T, string> | undefined): T[] {
  const embebido = pagina?._embedded;
  if (!embebido) return [];
  return Object.values(embebido).find(Array.isArray) ?? [];
}

/** `href` de una relación, o `undefined` si el recurso no la publica. */
export function hrefDe<Rel extends string>(links: Links<Rel> | undefined, rel: Rel): string | undefined {
  return links?.[rel]?.href;
}

/** Parámetros de consulta de un `href` HAL. */
export function parametrosDe(href: string): URLSearchParams {
  return new URL(href, window.location.origin).searchParams;
}

/** Tope de páginas al recorrer una colección completa, para no quedar en un ciclo si la API se equivoca. */
const MAXIMO_PAGINAS = 50;

/**
 * Trae todos los elementos de una colección paginada siguiendo los enlaces `next` (ADR002 §8):
 * la UI no calcula números de página, solo navega lo que la API publica.
 */
export async function recorrerPaginas<T>(
  href: string,
  traer: (href: string) => Promise<PagedModel<T, string>>,
): Promise<T[]> {
  const elementos: T[] = [];
  let siguiente: string | undefined = href;
  for (let i = 0; siguiente && i < MAXIMO_PAGINAS; i++) {
    const pagina: PagedModel<T, string> = await traer(siguiente);
    elementos.push(...elementosDe(pagina));
    siguiente = hrefDe(pagina._links, 'next');
  }
  return elementos;
}
