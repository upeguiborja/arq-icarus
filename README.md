# Icarus: API RESTful de clima por ciudad

Solución del taller de Arquitectura de Software (ver [TAREA.md](TAREA.md)). La arquitectura y sus decisiones están en [ADR001](docs/architecture/ADR001-monolito-modular.md).

## Demo

Pruebas e2e con playwright ejecutando todo el ambiente desde docker compose.

https://github.com/user-attachments/assets/2841a85f-ac9b-4def-af16-9beef0965d96



## Qué incluye

- **Backend:** Spring Boot 4 (Java 21), monolito modular con módulos `ciudad`, `clima` y `shared`. Spring Modulith verifica las fronteras con un test.
- **API:** REST con HATEOAS (`application/hal+json`), versionamiento por URI (`/api/v1`), paginación, errores RFC 9457 y documentación OpenAPI.
- **Datos:** PostgreSQL con migraciones Flyway (esquema y datos de ejemplo).
- **Caché:** Redis con Spring Cache. Las consultas paginadas se guardan por país, ciudad, página y tamaño, con TTL de 5 minutos. Un POST invalida la caché.
- **Observabilidad:** OpenTelemetry (OTLP) hacia `grafana/otel-lgtm` (Prometheus, Loki, Tempo y Grafana) o hacia Grafana Cloud, y `/actuator/prometheus` para scraping directo.
- **Frontend:** React + Vite en `ui/`, servido por nginx que reenvía `/api` al backend.
- **Contenedores:** `compose.yaml` con `postgres`, `redis`, `app`, `ui` y `lgtm`.

## Arranque

Requisito: Docker Desktop corriendo.

```bash
cp .env.example .env     # en Windows: copy .env.example .env  (y cambia las claves)
docker compose up --build -d
docker compose ps        # todos los servicios deben estar running / healthy
```

| Servicio | URL |
|---|---|
| UI (React) | http://localhost |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| OpenAPI (JSON) | http://localhost:8080/v3/api-docs |
| Salud | http://localhost:8080/actuator/health |
| Métricas Prometheus | http://localhost:8080/actuator/prometheus |
| Grafana (usuario `admin`, clave `admin`) | http://localhost:3000 |

Para detener: `docker compose down` (con `-v` borra también los datos).

## Endpoints v1

| Método | Ruta | Respuesta |
|---|---|---|
| `GET` | `/api/v1/clima?pais=&ciudad=&page=&size=` | `200` con `PagedModel` y enlaces `self`, `first`, `prev`, `next`, `last`, `ciudad`. `400` si faltan parámetros o `size` no está entre 1 y 100. `404` si la ciudad no existe |
| `POST` | `/api/v1/clima` | `201` con `Location` y el recurso con enlaces. `400` si la validación falla. Crea la ciudad si no existe |
| `GET` | `/api/v1/clima/{id}` | `200` o `404` |
| `GET` | `/api/v1/ciudades/{id}` | `200` o `404` |

## Ejemplos

```bash
# Consulta paginada (la migración V2 trae 25 observaciones para Medellín)
curl "http://localhost:8080/api/v1/clima?pais=Colombia&ciudad=Medell%C3%ADn&page=0&size=5"

# Registrar clima (crea la ciudad si no existe)
curl -i -X POST http://localhost:8080/api/v1/clima -H "Content-Type: application/json" -d '{
  "pais":"Colombia","ciudad":"Cali","codigoPais":"CO","latitud":3.4516,"longitud":-76.5320,
  "temperatura":27.5,"sensacionTermica":29.0,"humedad":70,"presion":1011.0,
  "velocidadViento":9.5,"direccionViento":180,"precipitacion":0.0,
  "condicion":"NUBLADO","descripcion":"Cielo parcialmente nublado"}'

# Errores
curl -i "http://localhost:8080/api/v1/clima?pais=Narnia&ciudad=Cair"    # 404
curl -i "http://localhost:8080/api/v1/clima?pais=Colombia"              # 400
```

## Modelo de datos

- **Ciudad:** `id`, `nombre`, `pais`, `codigoPais`, `latitud`, `longitud`. Única por (`pais`, `nombre`) sin distinguir mayúsculas.
- **Clima:** `id`, `ciudad_id`, `fechaObservacion`, `temperatura` (°C), `sensacionTermica` (°C), `humedad` (%), `presion` (hPa), `velocidadViento` (km/h), `direccionViento` (°), `precipitacion` (mm), `condicion` (DESPEJADO, NUBLADO, LLUVIA, TORMENTA, NIEVE, NIEBLA), `descripcion`.

## Pruebas

```bash
mvn test        # usa H2 y caché en memoria, no necesita Docker
```

Incluye pruebas de la API (códigos HTTP, HATEOAS, paginación, validación, invalidación de caché) y `ModularidadTest`, que falla si un módulo usa clases internas de otro.

## Grafana Cloud

En `.env` quita `lgtm` de `COMPOSE_PROFILES` y, en el servicio `app` de `compose.yaml`, define `OTEL_EXPORTER_OTLP_ENDPOINT` (gateway OTLP del stack) y agrega `OTEL_EXPORTER_OTLP_HEADERS` (por ejemplo `Authorization=Basic ...`). No cambia nada en el código. Las credenciales van en `.env`, que no se versiona.

## Estructura

```
src/main/java/com/udea/icarus/
  ciudad/    API pública: CiudadService, CiudadController, DTO. internal/: entidad y repositorio
  clima/     ClimaController, ClimaService, DTO. internal/: entidad, repositorio y assembler
  shared/    errores RFC 9457, OpenAPI y configuración de caché
src/main/resources/db/migration/   migraciones Flyway
ui/                                frontend React + nginx
docs/                              ADR, guía de evidencias
```
