CREATE TABLE ciudad (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre       VARCHAR(120)     NOT NULL,
    pais         VARCHAR(120)     NOT NULL,
    codigo_pais  VARCHAR(2),
    latitud      DOUBLE PRECISION,
    longitud     DOUBLE PRECISION
);

-- La combinacion (pais, nombre) es unica sin distinguir mayusculas
CREATE UNIQUE INDEX ux_ciudad_pais_nombre ON ciudad (LOWER(pais), LOWER(nombre));

CREATE TABLE clima (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ciudad_id          BIGINT           NOT NULL REFERENCES ciudad (id),
    fecha_observacion  TIMESTAMPTZ      NOT NULL,
    temperatura        DOUBLE PRECISION NOT NULL,
    sensacion_termica  DOUBLE PRECISION,
    humedad            INTEGER          NOT NULL CHECK (humedad BETWEEN 0 AND 100),
    presion            DOUBLE PRECISION,
    velocidad_viento   DOUBLE PRECISION,
    direccion_viento   INTEGER          CHECK (direccion_viento BETWEEN 0 AND 360),
    precipitacion      DOUBLE PRECISION,
    condicion          VARCHAR(20)      NOT NULL,
    descripcion        VARCHAR(255)
);

CREATE INDEX ix_clima_ciudad_fecha ON clima (ciudad_id, fecha_observacion DESC);
