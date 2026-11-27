import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../shared/api/client';

/** Reintenta solo errores transitorios: un 4xx (400, 404…) no cambia por insistir. */
function debeReintentar(intentos: number, error: Error): boolean {
  if (error instanceof ApiError && error.status < 500) return false;
  return intentos < 2;
}

export function crearQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: debeReintentar, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
}
