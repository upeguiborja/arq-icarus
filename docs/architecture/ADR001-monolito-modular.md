---
status: accepted
date: 2026-11-27
---

# ADR001: Monolito modular desplegado con Docker Compose

## Contexto

Icarus expone una API RESTful de clima por ciudad ([TAREA.md](../../TAREA.md)). Debe cumplir con URI versioning, HATEOAS, OpenAPI, JSON, paginación, caché con Redis, contenedores Docker, observabilidad completa y un frontend opcional. El equipo es pequeño, el dominio es reducido (Ciudad y Clima) y el criterio principal es que el sistema **sea sencillo de desplegar**: un único `docker compose up`.

## Decisión

1. **Backend: monolito modular.** Un solo artefacto Spring Boot 4 (Java 21) dividido en módulos de dominio (`ciudad`, `clima`, `shared`). **Spring Modulith** hace cumplir las fronteras entre módulos con un test de verificación. `clima` solo usa la API pública de `ciudad` (`CiudadService`) y nunca accede a sus repositorios ni a sus entidades internas.
2. **Frontend: un proyecto React independiente** en la carpeta `ui/` (Vite + React). Se compila a estáticos y se sirve desde su propio contenedor nginx, que además actúa como reverse proxy de `/api` hacia el backend. Así no se necesita CORS y el navegador tiene un solo origen.
3. **Persistencia y caché.** PostgreSQL con Spring Data JPA y migraciones Flyway. Redis se usa como caché a través de Spring Cache: las consultas paginadas por `pais + ciudad + page + size` se guardan con un TTL de 5 minutos y un `POST` borra las entradas de esa ciudad.
4. **API.** Spring Web MVC + Spring HATEOAS (`application/hal+json`), con versionamiento por URI (`/api/v1/...`). La paginación usa `Pageable` y la respuesta es un `PagedModel`. Los errores siguen RFC 9457 (Problem Details). La documentación se genera con springdoc-openapi (Swagger UI).
5. **Observabilidad: OpenTelemetry (OTLP) con destino a Grafana Cloud.** La instrumentación es la automática de Spring Boot (`spring-boot-starter-opentelemetry` y Micrometer Observation). Captura métricas, trazas y logs de HTTP, JDBC, Redis y JVM sin código manual, y los exporta por OTLP.
   - **Local / evaluación:** las señales van al contenedor `grafana/otel-lgtm`, que incluye OTel Collector, Prometheus, Loki, Tempo y Grafana.
   - **Grafana Cloud:** se cambian `OTEL_EXPORTER_OTLP_ENDPOINT` y `OTEL_EXPORTER_OTLP_HEADERS` por el gateway OTLP del stack y se apaga el perfil `lgtm` de Compose. No cambia nada en el código.
6. **Diagramas en Mermaid**, porque GitHub los muestra directamente en el repositorio sin herramientas adicionales.

### Endpoints v1

| Método | Ruta | Respuesta |
|---|---|---|
| `GET` | `/api/v1/clima?pais={pais}&ciudad={ciudad}&page=&size=` | `200` con `PagedModel` y enlaces `self/next/prev/first/last/ciudad` · `400` si faltan parámetros · `404` si la ciudad no existe |
| `POST` | `/api/v1/clima` | `201` con `Location` y el recurso con sus enlaces · `400` si la validación falla. ~~Crea la ciudad si no existe~~ (reemplazado por [ADR003](./ADR003-catalogo-cerrado-de-ciudades.md): solo ciudades del catálogo, `422` si no existe) |
| `GET` | `/api/v1/clima/{id}` | `200` · `404` |
| `GET` | `/api/v1/ciudades/{id}` | `200` · `404` |

### Modelo de datos

- **Ciudad:** `id`, `nombre`, `pais`, `codigoPais` (ISO 3166-1 alfa-2), `latitud`, `longitud`. La combinación (`pais`, `nombre`) es única.
- **Clima:** `id`, `ciudad_id` (FK), `fechaObservacion`, `temperatura` (°C), `sensacionTermica` (°C), `humedad` (%), `presion` (hPa), `velocidadViento` (km/h), `direccionViento` (°), `precipitacion` (mm), `condicion` (enum: DESPEJADO, NUBLADO, LLUVIA, TORMENTA, NIEVE, NIEBLA), `descripcion`.

## Diagrama de componentes

```mermaid
flowchart LR
  user([Usuario / Navegador])

  subgraph ui["ui (React + Vite)"]
    pages[Páginas: consulta y registro de clima]
    apiClient[Cliente API HAL]
    pages --> apiClient
  end

  subgraph app["icarus (Spring Boot 4 · monolito modular)"]
    subgraph clima["módulo clima"]
      cc[ClimaController /api/v1/clima]
      ca[ClimaModelAssembler]
      cs[ClimaService]
      cr[ClimaRepository]
      cc --> cs
      cc --> ca
      cs --> cr
    end
    subgraph ciudad["módulo ciudad"]
      cic[CiudadController /api/v1/ciudades]
      cis[CiudadService - API pública]
      cir[CiudadRepository]
      cic --> cis
      cis --> cir
    end
    subgraph shared["módulo shared"]
      err[Manejo de errores RFC 9457]
      oas[Config OpenAPI]
      cachecfg[Config Redis Cache]
    end
    otel[OpenTelemetry auto-instrumentación]
    cs -->|usa| cis
    cs -. "@Cacheable / @CacheEvict" .-> cachecfg
  end

  user --> pages
  apiClient -->|HTTP JSON/HAL| cc
  apiClient -->|HTTP JSON/HAL| cic
  cr --> pg[(PostgreSQL)]
  cir --> pg
  cachecfg --> rd[(Redis)]
  otel -->|OTLP| obs[Backend de observabilidad<br/>otel-lgtm o Grafana Cloud]
```

## Diagrama de despliegue

```mermaid
flowchart TB
  browser([Navegador])

  subgraph host["Host Docker · docker compose up"]
    subgraph net["red icarus-net"]
      uic["icarus-ui<br/>nginx:alpine<br/>:80 · estáticos + proxy /api"]
      appc["icarus-app<br/>eclipse-temurin:21-jre<br/>:8080"]
      pgc[("postgres:17<br/>:5432<br/>volumen pg-data")]
      rdc[("redis:7-alpine<br/>:6379")]
      lgtm["grafana/otel-lgtm<br/>perfil: lgtm<br/>:4317/:4318 OTLP · :3000 Grafana"]
    end
  end

  cloud["Grafana Cloud<br/>OTLP gateway<br/>(Mimir · Loki · Tempo)"]

  browser -->|":80"| uic
  browser -->|":8080 Swagger UI"| appc
  browser -->|":3000"| lgtm
  uic -->|"/api/*"| appc
  appc -->|JDBC| pgc
  appc -->|RESP| rdc
  appc -->|"OTLP (local)"| lgtm
  appc -.->|"OTLP + auth (cloud)"| cloud
```

## Consecuencias

- El despliegue completo cabe en un solo `compose.yaml`: 4 contenedores fijos más `otel-lgtm` como opcional. El backend y la UI tienen Dockerfiles multi-stage.
- Si un módulo crece, puede extraerse a un servicio aparte con poco esfuerzo, porque Spring Modulith ya garantiza que las dependencias entre módulos pasan solo por APIs públicas.
- El requisito de Prometheus (#13) se cumple con el almacenamiento de métricas compatible con Prometheus que traen `otel-lgtm` y Grafana Cloud (Mimir). Además, se mantiene `/actuator/prometheus` expuesto por si se quiere hacer scraping directo.
- Las credenciales de Grafana Cloud se pasan por variables de entorno (`.env`, que no se versiona) y nunca se guardan en la imagen.

## Opciones consideradas

- **Microservicios (ciudad y clima por separado):** se descartó porque agrega complejidad de red, despliegue y consistencia que un dominio de dos entidades no justifica.
- **Frontend empaquetado dentro del JAR:** se descartó para mantener la UI como un proyecto independiente con su propio ciclo de build.
- **Prometheus y Grafana como contenedores separados con scraping:** se descartó en favor de OTLP, que cubre métricas, trazas y logs, y que permite pasar a Grafana Cloud solo cambiando configuración.
- **Agente Java de OpenTelemetry (zero-code):** es una alternativa válida, pero se prefirió la instrumentación nativa de Spring Boot porque no necesita montar un agente en la imagen y se configura con las propiedades estándar de Spring.
- **PlantUML:** su notación UML es más formal, pero GitHub no la renderiza directamente.
