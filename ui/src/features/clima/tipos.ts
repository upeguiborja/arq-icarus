import type { PagedModel, Recurso, RelPaginacion } from '../../shared/api/types';

/** Enum `Condicion` del backend. */
export const CONDICIONES = ['DESPEJADO', 'NUBLADO', 'LLUVIA', 'TORMENTA', 'NIEVE', 'NIEBLA'] as const;
export type Condicion = (typeof CONDICIONES)[number];

/**
 * `ClimaResponse` del backend. Es `type` (no `interface`) para que sea asignable a
 * `Record<string, unknown>`, que es lo que exige `Table` de Astryx.
 */
export type ClimaDatos = {
  id: number;
  ciudadId: number;
  /** ISO 8601 (UTC). */
  fechaObservacion: string;
  temperatura: number;
  sensacionTermica: number | null;
  humedad: number;
  presion: number | null;
  velocidadViento: number | null;
  direccionViento: number | null;
  precipitacion: number | null;
  condicion: Condicion;
  descripcion: string | null;
};

/** Observación de clima con sus enlaces: `self` y `ciudad`. */
export type Clima = Recurso<ClimaDatos, 'self' | 'ciudad'>;

/** Página de `GET /api/v1/clima`: enlaces de paginación más `ciudad`. */
export type PaginaClima = PagedModel<Clima, RelPaginacion | 'ciudad'>;

/** Cuerpo de `POST /api/v1/clima` (`ClimaRequest` del backend). */
export interface ClimaRequest {
  pais: string;
  ciudad: string;
  codigoPais?: string;
  latitud?: number;
  longitud?: number;
  fechaObservacion?: string;
  temperatura: number;
  sensacionTermica?: number;
  humedad: number;
  presion?: number;
  velocidadViento?: number;
  direccionViento?: number;
  precipitacion?: number;
  condicion: Condicion;
  descripcion?: string;
}
