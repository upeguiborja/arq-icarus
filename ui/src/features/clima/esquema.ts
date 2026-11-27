import type { DefaultValues } from 'react-hook-form';
import { z } from 'zod';
import { type ClimaRequest, CONDICIONES } from './tipos';

/** Tolerancia de desfase de reloj para `fechaObservacion`. */
const TOLERANCIA_FUTURO_MS = 60_000;

function rango(minimo: number, maximo: number, nombre: string, unidad = '') {
  const u = unidad ? ` ${unidad}` : '';
  return z
    .number({ error: `${nombre} debe ser un número` })
    .min(minimo, `${nombre} mínima es ${minimo}${u}`)
    .max(maximo, `${nombre} máxima es ${maximo}${u}`);
}

function obligatorio(minimo: number, maximo: number, nombre: string, unidad = '') {
  return z
    .number({ error: `${nombre} es obligatoria` })
    .min(minimo, `${nombre} mínima es ${minimo}${unidad ? ` ${unidad}` : ''}`)
    .max(maximo, `${nombre} máxima es ${maximo}${unidad ? ` ${unidad}` : ''}`);
}

/**
 * Reglas del formulario de registro. Replican las validaciones de `ClimaRequest` en el backend
 * (ADR002 §10) para avisar antes de enviar; el backend sigue siendo la fuente de verdad.
 */
export const esquemaRegistro = z.object({
  pais: z.string().trim().min(1, 'El país es obligatorio').max(120, 'El país no puede superar 120 caracteres'),
  ciudad: z.string().trim().min(1, 'La ciudad es obligatoria').max(120, 'La ciudad no puede superar 120 caracteres'),
  codigoPais: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[A-Za-z]{2}$/.test(v), 'Usa el código ISO de 2 letras, por ejemplo CO'),
  latitud: rango(-90, 90, 'La latitud').optional(),
  longitud: rango(-180, 180, 'La longitud').optional(),
  fechaObservacion: z
    .string()
    .optional()
    .refine((v) => !v || !Number.isNaN(Date.parse(v)), 'La fecha no es válida')
    .refine((v) => !v || Date.parse(v) <= Date.now() + TOLERANCIA_FUTURO_MS, 'La fecha no puede estar en el futuro'),
  condicion: z.enum(CONDICIONES, { error: 'La condición es obligatoria' }),
  temperatura: obligatorio(-90, 60, 'La temperatura', '°C'),
  sensacionTermica: rango(-100, 80, 'La sensación térmica', '°C').optional(),
  humedad: obligatorio(0, 100, 'La humedad', '%').int('La humedad debe ser un número entero'),
  presion: rango(300, 1100, 'La presión', 'hPa').optional(),
  velocidadViento: z
    .number({ error: 'La velocidad del viento debe ser un número' })
    .min(0, 'La velocidad del viento no puede ser negativa')
    .optional(),
  direccionViento: rango(0, 360, 'La dirección del viento', '°')
    .int('La dirección del viento debe ser un número entero')
    .optional(),
  precipitacion: z
    .number({ error: 'La precipitación debe ser un número' })
    .min(0, 'La precipitación no puede ser negativa')
    .optional(),
  descripcion: z.string().trim().max(255, 'La descripción no puede superar 255 caracteres'),
});

/** Valores tal como los edita el formulario. */
export type ValoresRegistro = z.input<typeof esquemaRegistro>;
/** Valores ya validados. */
export type RegistroValidado = z.output<typeof esquemaRegistro>;

export const VALORES_INICIALES: DefaultValues<ValoresRegistro> = {
  pais: '',
  ciudad: '',
  codigoPais: '',
  latitud: undefined,
  longitud: undefined,
  fechaObservacion: undefined,
  condicion: undefined,
  temperatura: undefined,
  sensacionTermica: undefined,
  humedad: undefined,
  presion: undefined,
  velocidadViento: undefined,
  direccionViento: undefined,
  precipitacion: undefined,
  descripcion: '',
};

/** Convierte los valores validados en el cuerpo del `POST`, omitiendo lo vacío. */
export function aSolicitud(v: RegistroValidado): ClimaRequest {
  return {
    pais: v.pais,
    ciudad: v.ciudad,
    ...(v.codigoPais && { codigoPais: v.codigoPais.toUpperCase() }),
    ...(v.latitud !== undefined && { latitud: v.latitud }),
    ...(v.longitud !== undefined && { longitud: v.longitud }),
    ...(v.fechaObservacion && { fechaObservacion: new Date(v.fechaObservacion).toISOString() }),
    temperatura: v.temperatura,
    ...(v.sensacionTermica !== undefined && { sensacionTermica: v.sensacionTermica }),
    humedad: v.humedad,
    ...(v.presion !== undefined && { presion: v.presion }),
    ...(v.velocidadViento !== undefined && { velocidadViento: v.velocidadViento }),
    ...(v.direccionViento !== undefined && { direccionViento: v.direccionViento }),
    ...(v.precipitacion !== undefined && { precipitacion: v.precipitacion }),
    condicion: v.condicion,
    ...(v.descripcion && { descripcion: v.descripcion }),
  };
}
