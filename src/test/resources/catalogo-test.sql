-- Catalogo minimo para las pruebas (H2). En produccion lo cargan las migraciones Flyway V2 y V3.
INSERT INTO ciudad (id, nombre, pais, codigo_pais, latitud, longitud) VALUES
    (1,  'Medellín',  'Colombia', 'CO',   6.2442, -75.5812),
    (2,  'Bogotá',    'Colombia', 'CO',   4.7110, -74.0721),
    (3,  'Cali',      'Colombia', 'CO',   3.4516, -76.5320),
    (4,  'Pereira',   'Colombia', 'CO',   4.8133, -75.6961),
    (5,  'Armenia',   'Colombia', 'CO',   4.5339, -75.6811),
    (6,  'Santiago',  'Chile',    'CL', -33.4489, -70.6693),
    (7,  'Lima',      'Peru',     'PE', -12.0464, -77.0428),
    (8,  'Quito',     'Ecuador',  'EC',  -0.1807, -78.4678),
    (9,  'Monterrey', 'Mexico',   'MX',  25.6866, -100.3161);
