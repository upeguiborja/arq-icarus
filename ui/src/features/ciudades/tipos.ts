import type { Recurso } from '../../shared/api/types';

/** `CiudadResponse` del backend. Es `type` para que sea asignable a `Record<string, unknown>`. */
export type CiudadDatos = {
  id: number;
  nombre: string;
  pais: string;
  codigoPais: string | null;
  latitud: number | null;
  longitud: number | null;
};

export type Ciudad = Recurso<CiudadDatos, 'self'>;

/** `PaisResponse` del backend: país del catálogo (ADR003). */
export type PaisDatos = {
  nombre: string;
  codigoPais: string | null;
  /** Número de ciudades del país en el catálogo. */
  ciudades: number;
};

/** País con el enlace a sus ciudades (`rel=ciudades`). */
export type Pais = Recurso<PaisDatos, 'ciudades'>;
