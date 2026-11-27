---
status: accepted
date: 2026-11-27
---

# ADR003: Catálogo cerrado de ciudades y endpoints para listarlo

## Contexto

Hasta ahora `POST /api/v1/clima` creaba la ciudad si no existía ([ADR001](./ADR001-monolito-modular.md), tabla de endpoints). Eso tiene dos problemas:

- **Datos sucios.** Un error de tipeo ("Medelin", "medellín ") crea una ciudad nueva, y las observaciones quedan repartidas entre duplicados.
- **No hay manera de saber qué ciudades existen.** La API solo expone `GET /api/v1/ciudades/{id}`. La UI ([ADR002](./ADR002-frontend-spa-react.md)) necesita listas de países y ciudades para ofrecer dropdowns en vez de texto libre.

## Decisión

1. **Las ciudades son un catálogo de solo lectura.** Se cargan con migraciones Flyway (seed data) y la API no las crea, modifica ni borra.
   - `CiudadService` deja de ofrecer `obtenerOCrear`. Valida que la ciudad exista y, si no, lanza un error.
   - La entidad `Ciudad` se marca como `@Immutable` y no tiene setters. `CiudadRepository` extiende `Repository` (no `JpaRepository`), así que ni siquiera tiene `save`.
   - Agregar una ciudad significa escribir una nueva migración.
2. **`POST /api/v1/clima` solo acepta ciudades del catálogo.** El cuerpo identifica la ciudad con `pais` y `ciudad` (sin distinguir mayúsculas). Los campos `codigoPais`, `latitud` y `longitud` salen del request porque ya vienen en el catálogo. Si el país o la ciudad no existen, responde **`422 Unprocessable Content`** con Problem Details y `errores` indicando el campo afectado (`pais` o `ciudad`).
3. **Nuevos endpoints de lectura**, paginados y con HATEOAS como el resto de la API v1:

   | Método | Ruta | Respuesta |
   |---|---|---|
   | `GET` | `/api/v1/paises?page=&size=` | `200` con `PagedModel` de países (`nombre`, `codigoPais`, `ciudades`, que es el número de ciudades). Cada país enlaza a sus ciudades (`rel=ciudades`). |
   | `GET` | `/api/v1/ciudades?pais=&page=&size=` | `200` con `PagedModel` de ciudades ordenadas por nombre. `pais` es opcional; sin él se listan todas. Cada ciudad trae su enlace `self`. `404` si el país no existe en el catálogo. |

   - `size` va de 1 a 100 y por defecto es 20. Los países se derivan de la tabla `ciudad` (`DISTINCT pais, codigo_pais`); no hay una tabla `pais` aparte.
   - Ambas consultas se cachean en Redis con el mismo TTL de 5 minutos. El catálogo solo cambia con un despliegue, así que no hace falta invalidar la caché.
4. **Seed inicial (`V3`):** Colombia y tres países más (España, Argentina y México), con alrededor de 20 ciudades cada uno, incluyendo código ISO y coordenadas.
5. **La UI usa dropdowns.** País y ciudad se eligen de las listas de la API, tanto en la búsqueda como en el registro. Para llenar cada dropdown, la UI sigue los enlaces `next` hasta traer todas las páginas.

## Consecuencias

- Este ADR **reemplaza** la regla de ADR001 de "crea la ciudad si no existe".
- Un cliente que enviaba `codigoPais`, `latitud` o `longitud` sigue funcionando, porque Jackson ignora los campos desconocidos, pero esos valores ya no tienen efecto.
- Las pruebas del backend (H2 sin Flyway) cargan sus ciudades con un script SQL de prueba, porque la API ya no puede crearlas.
- Las ciudades que se hayan creado antes con el comportamiento anterior siguen en la base y forman parte del catálogo.

## Opciones consideradas

- **Lista fija en el frontend:** se descartó porque se desincroniza de la base. Habría ciudades en el dropdown sin datos en la base, y ciudades en la base que no aparecen en el dropdown.
- **Seguir creando ciudades en el `POST` y agregar solo el listado:** se descartó porque mantiene el problema de duplicados por errores de tipeo.
- **Responder `400` o `404` cuando la ciudad no existe:** el cuerpo es JSON válido y bien formado; lo que falla es una referencia a un dato que no existe, y `422` describe exactamente eso. `404` se reserva para cuando no existe el recurso de la URL.
- **Tabla `pais` separada:** se descartó por ahora. Derivar los países de `ciudad` basta para listarlos, y evita mantener dos tablas sincronizadas.
