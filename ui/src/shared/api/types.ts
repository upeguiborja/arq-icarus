/**
 * Tipos HAL y RFC 9457 que devuelve la API v1 (ADR002 §8: escritos a mano, sin generación).
 */

/** Enlace HAL. */
export interface Link {
  href: string;
  templated?: boolean;
  title?: string;
  type?: string;
  name?: string;
}

/** Relaciones de navegación de una página (IANA). */
export type RelPaginacion = 'self' | 'first' | 'prev' | 'next' | 'last';

/** Mapa de enlaces HAL indexado por `rel`. */
export type Links<Rel extends string = string> = Partial<Record<Rel, Link>>;

/** Un recurso HAL: sus propios campos más `_links`. */
export type Recurso<T, Rel extends string = string> = T & { _links: Links<Rel> };

/** Metadatos de paginación de Spring HATEOAS. */
export interface PageMetadata {
  size: number;
  totalElements: number;
  totalPages: number;
  /** Página actual, base 0. */
  number: number;
}

/**
 * Página HAL. Spring HATEOAS nombra la colección dentro de `_embedded` según el tipo
 * (p. ej. `climaResponseList`), así que no se asume el nombre: ver `elementosDe`.
 * `_embedded` no aparece cuando la página está vacía.
 */
export interface PagedModel<T, Rel extends string = RelPaginacion> {
  _embedded?: Record<string, T[]>;
  _links: Links<Rel>;
  page: PageMetadata;
}

/** Problem Details (RFC 9457) con la extensión `errores` (campo → mensaje) del backend. */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  instance?: string;
  errores?: Record<string, string>;
}
