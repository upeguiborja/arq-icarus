import type { ProblemDetails } from './types';

/** Raíz de la API. Es la única URL que la UI conoce de antemano (ADR002 §8). */
export const API_V1 = '/api/v1';

const HAL = 'application/hal+json';

/** Error de la API con el Problem Details (RFC 9457) que devolvió el backend. */
export class ApiError extends Error {
  readonly status: number;
  readonly problema: ProblemDetails;

  constructor(problema: ProblemDetails) {
    super(problema.detail ?? problema.title ?? `Error ${problema.status}`);
    this.name = 'ApiError';
    this.status = problema.status;
    this.problema = problema;
  }

  /** Errores de validación por campo (`errores` del backend), o un objeto vacío. */
  get errores(): Record<string, string> {
    return this.problema.errores ?? {};
  }
}

/**
 * Convierte un `href` HAL (absoluto, con el host que vio el backend) en una ruta relativa al
 * origen actual. Así toda petición pasa por el mismo origen (proxy de Vite o nginx, ADR002 §9).
 */
export function aRutaRelativa(href: string): string {
  const url = new URL(href, window.location.origin);
  return url.pathname + url.search;
}

async function leerCuerpo(respuesta: Response): Promise<unknown> {
  const texto = await respuesta.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return texto;
  }
}

function aProblema(respuesta: Response, cuerpo: unknown): ProblemDetails {
  if (cuerpo && typeof cuerpo === 'object' && 'status' in cuerpo) {
    return cuerpo as ProblemDetails;
  }
  return {
    status: respuesta.status,
    title: respuesta.statusText || 'Error de red',
    detail: typeof cuerpo === 'string' && cuerpo ? cuerpo : undefined,
  };
}

/** `fetch` delgado: pide HAL, resuelve rutas relativas y convierte errores en `ApiError`. */
export async function solicitar<T>(href: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', HAL);
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const respuesta = await fetch(aRutaRelativa(href), { ...init, headers });
  const cuerpo = await leerCuerpo(respuesta);
  if (!respuesta.ok) {
    throw new ApiError(aProblema(respuesta, cuerpo));
  }
  return cuerpo as T;
}

/** Sigue un enlace HAL con GET. */
export function seguir<T>(href: string, signal?: AbortSignal): Promise<T> {
  return solicitar<T>(href, signal ? { signal } : {});
}

/** POST de un cuerpo JSON. */
export function enviar<T>(href: string, cuerpo: unknown): Promise<T> {
  return solicitar<T>(href, { method: 'POST', body: JSON.stringify(cuerpo) });
}
