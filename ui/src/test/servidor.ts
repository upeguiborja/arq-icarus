import { setupServer } from 'msw/node';
import { manejadores } from './manejadores';

/** Servidor MSW compartido por las pruebas: simula la API v1 con respuestas HAL. */
export const servidor = setupServer(...manejadores);
