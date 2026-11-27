import { aSolicitud, esquemaRegistro } from './esquema';

const minimo = {
  pais: ' Colombia ',
  ciudad: 'Bogotá',
  condicion: 'NUBLADO' as const,
  temperatura: 13.2,
  humedad: 81,
  descripcion: '',
};

function erroresDe(valores: unknown) {
  const resultado = esquemaRegistro.safeParse(valores);
  if (resultado.success) return {};
  return Object.fromEntries(resultado.error.issues.map((i) => [i.path.join('.'), i.message]));
}

describe('esquemaRegistro', () => {
  it('acepta solo los campos obligatorios', () => {
    expect(esquemaRegistro.safeParse(minimo).success).toBe(true);
  });

  it('exige país, ciudad, condición, temperatura y humedad', () => {
    const errores = erroresDe({ pais: '', ciudad: '', descripcion: '' });
    expect(errores).toMatchObject({
      pais: 'Elige un país',
      ciudad: 'Elige una ciudad',
      condicion: 'La condición es obligatoria',
      temperatura: 'La temperatura es obligatoria',
      humedad: 'La humedad es obligatoria',
    });
  });

  it('aplica los mismos rangos que el backend', () => {
    const errores = erroresDe({
      ...minimo,
      temperatura: 61,
      humedad: 101,
      presion: 200,
      direccionViento: 361,
    });
    expect(errores).toMatchObject({
      temperatura: 'La temperatura máxima es 60 °C',
      humedad: 'La humedad máxima es 100 %',
      presion: 'La presión mínima es 300 hPa',
      direccionViento: 'La dirección del viento máxima es 360 °',
    });
  });

  it('rechaza fechas en el futuro', () => {
    const futuro = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    expect(erroresDe({ ...minimo, fechaObservacion: futuro })).toMatchObject({
      fechaObservacion: 'La fecha no puede estar en el futuro',
    });
  });
});

describe('aSolicitud', () => {
  it('omite los campos vacíos y recorta país y ciudad', () => {
    const valores = esquemaRegistro.parse({ ...minimo, presion: 1015 });
    expect(aSolicitud(valores)).toEqual({
      pais: 'Colombia',
      ciudad: 'Bogotá',
      temperatura: 13.2,
      humedad: 81,
      presion: 1015,
      condicion: 'NUBLADO',
    });
  });

  it('envía la fecha en UTC', () => {
    const valores = esquemaRegistro.parse({ ...minimo, fechaObservacion: '2026-11-27T08:30:00-05:00' });
    expect(aSolicitud(valores).fechaObservacion).toBe('2026-11-27T13:30:00.000Z');
  });
});
