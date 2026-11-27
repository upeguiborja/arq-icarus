-- Datos de ejemplo para que el GET responda desde el primer arranque (borrar esta migracion en produccion)
INSERT INTO ciudad (nombre, pais, codigo_pais, latitud, longitud) VALUES
    ('Medellín',     'Colombia',  'CO',   6.2442, -75.5812),
    ('Bogotá',       'Colombia',  'CO',   4.7110, -74.0721),
    ('Madrid',       'España',    'ES',  40.4168,  -3.7038),
    ('Buenos Aires', 'Argentina', 'AR', -34.6037, -58.3816);

-- 25 observaciones horarias para Medellín (permite probar la paginacion)
INSERT INTO clima (ciudad_id, fecha_observacion, temperatura, sensacion_termica, humedad, presion,
                   velocidad_viento, direccion_viento, precipitacion, condicion, descripcion)
SELECT c.id,
       now() - (g * INTERVAL '1 hour'),
       21.0 + (g % 6),
       22.0 + (g % 6),
       60 + (g % 25),
       1012.0 - (g % 4),
       6.0 + (g % 9),
       (g * 15) % 360,
       CASE WHEN g % 5 = 0 THEN 1.2 ELSE 0.0 END,
       CASE WHEN g % 5 = 0 THEN 'LLUVIA' WHEN g % 2 = 0 THEN 'NUBLADO' ELSE 'DESPEJADO' END,
       'Observación de ejemplo'
FROM ciudad c, generate_series(1, 25) AS g
WHERE c.nombre = 'Medellín';

INSERT INTO clima (ciudad_id, fecha_observacion, temperatura, sensacion_termica, humedad, presion,
                   velocidad_viento, direccion_viento, precipitacion, condicion, descripcion)
SELECT c.id, now() - INTERVAL '30 minutes', 14.5, 13.0, 72, 1015.0, 12.0, 200, 0.0, 'NUBLADO', 'Observación de ejemplo'
FROM ciudad c WHERE c.nombre IN ('Bogotá', 'Madrid', 'Buenos Aires');
