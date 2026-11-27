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
