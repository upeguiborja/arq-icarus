import type { Recurso } from '../../shared/api/types';

/** `CiudadResponse` del backend. */
export interface CiudadDatos {
  id: number;
  nombre: string;
  pais: string;
  codigoPais: string | null;
  latitud: number | null;
  longitud: number | null;
}

export type Ciudad = Recurso<CiudadDatos, 'self'>;
