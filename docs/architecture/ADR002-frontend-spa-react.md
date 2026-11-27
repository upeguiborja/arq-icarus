---
status: accepted
date: 2026-11-27
---

# ADR002: Frontend SPA con React, Vite, TanStack Query y Astryx

## Contexto

[ADR001](./ADR001-monolito-modular.md) define el frontend como un proyecto independiente en `ui/`. Ese proyecto se compila a archivos estáticos y lo sirve un contenedor nginx, que además hace de proxy de `/api` hacia el backend. La UI es pequeña: consultar el clima de una ciudad y registrar observaciones. Toda la información viene de la API REST. No hay requisitos de SEO ni de contenido público indexable. Lo que se busca es que el despliegue sea simple y el desarrollo rápido.

## Decisión

1. **React + Vite.** React 19 es la librería de UI. Vite se usa como servidor de desarrollo y como bundler de producción, y `vite build` deja los estáticos en `ui/dist`.
2. **Renderizado 100 % en el cliente (CSR), sin SSR.** El resultado del build son solo archivos estáticos (`index.html` y sus assets) que nginx sirve tal cual. Cualquier ruta desconocida se redirige a `index.html` (`try_files $uri /index.html`) para que el enrutamiento lo resuelva el navegador. En producción no hay un servidor Node.
3. **Estado del servidor con TanStack Query (React Query) v5.** Toda lectura y escritura contra la API pasa por `useQuery` y `useMutation`, siguiendo el patrón stale-while-revalidate: primero se muestra lo que hay en caché y luego se revalida, con reintentos y deduplicación de peticiones. Cada registro de clima (`POST`) invalida las consultas de esa ciudad. No se usa un store global (Redux, Zustand) para los datos remotos.
4. **Librería de componentes: [Astryx](https://github.com/meta/astryx) (Meta).** Se usan `@astryxdesign/core` con el tema `@astryxdesign/theme-neutral`, y `@stylexjs/stylex` como dependencia par. La librería trae más de 150 componentes accesibles, tipados en TypeScript, con temas basados en design tokens y modo oscuro. Viene precompilada, así que Vite no necesita plugins. Requiere React 19 o superior.
5. **TypeScript en modo `strict`.** Todo el código de `ui/src` es `.ts`/`.tsx`, y el build ejecuta `tsc --noEmit` antes de `vite build`.
6. **Enrutamiento con React Router en modo librería** (`createBrowserRouter` y `RouterProvider`), sin data loaders de servidor. Lo que se trae del backend lo maneja TanStack Query. Rutas iniciales: `/` para consultar y `/registrar` para crear.
7. **Estado de la UI en la URL.** Los criterios de búsqueda (`pais`, `ciudad`, `page`, `size`, `sort`) viven en los search params (`useSearchParams`). Así una búsqueda se puede compartir por enlace, el botón atrás funciona y los search params forman parte de la `queryKey`. El estado efímero (inputs, diálogos) usa `useState`, y no hay store global.
8. **Cliente HTTP propio y tipos escritos a mano.**
   - Un wrapper delgado sobre `fetch` (`shared/api`) envía `Accept: application/hal+json` y convierte las respuestas `application/problem+json` en un error tipado (`ProblemDetails`).
   - Los tipos de la API (`Clima`, `Ciudad`, `PagedModel<T>`, `Link`, `ProblemDetails`) se escriben a mano en `shared/api/types.ts`. No se genera código desde OpenAPI.
   - **HATEOAS:** la UI construye a mano solo el punto de entrada (`/api/v1`) y la búsqueda inicial. A partir de ahí navega los `_links` (`self`, `ciudad`, `historial`, `first/prev/next/last`) siempre que existan. La paginación, por ejemplo, usa `_links.next.href` en vez de calcular `page + 1`. Si un enlace no viene, el control correspondiente se deshabilita.
9. **Configuración independiente del entorno.** La UI solo usa URLs relativas (`/api/v1`). En desarrollo las reenvía el `server.proxy` de Vite y en producción las reenvía nginx. La misma imagen funciona en cualquier entorno sin recompilar, y no hay variables `VITE_*` con URLs.
10. **Formularios con React Hook Form + Zod.** El esquema Zod de cada formulario replica las reglas del backend (obligatorios, rangos de temperatura, humedad, presión, etc.) y genera los tipos del formulario con `z.infer`. Los errores `400` del backend se asignan a los campos con `setError`.
11. **Sin observabilidad en el frontend, por ahora.** La UI no envía telemetría. La forma de recibir errores, Web Vitals y trazas del navegador (Grafana Faro u otra opción) se decidirá en un ADR posterior. Mientras tanto, la observabilidad del sistema la cubre el backend (ADR001).
12. **Calidad.**
    - Pruebas unitarias y de componentes con **Vitest** + **Testing Library**, simulando la API con **MSW** y respuestas HAL realistas.
    - Un recorrido e2e mínimo con **Playwright** contra `docker compose up` (consultar, registrar y paginar). Sus capturas y reportes se anexan como evidencia (TAREA #9).
    - **Biome** para lint y formato.
13. **Tooling: npm + Node 22 LTS.** El `package-lock.json` se versiona, la imagen Docker instala con `npm ci` y la versión de Node se fija en `.nvmrc` y en `engines` de `package.json`.
14. **Estructura por feature**, siguiendo los módulos del backend:

    ```text
    ui/src/
    ├── app/            # router, providers (QueryClient, Theme de Astryx)
    ├── features/
    │   ├── clima/      # búsqueda, listado paginado, formulario de registro
    │   └── ciudades/   # detalle de ciudad, historial
    └── shared/
        ├── api/        # cliente fetch, tipos HAL/Problem, helpers de enlaces
        └── ui/         # componentes compartidos sobre Astryx
    ```

    Una feature no importa archivos internos de otra; lo que se comparte va en `shared/`.
15. **Solo español, sin librería de i18n.** Los textos van directamente en los componentes. Fechas y números se formatean con `Intl` y el locale `es-CO`.

## Consecuencias

- Como el build son solo estáticos, el contenedor de la UI es nginx con `ui/dist` adentro y no se ejecuta JavaScript en el servidor. La primera carga depende de que el navegador descargue el bundle, lo cual es aceptable para esta aplicación.
- La caché de TanStack Query, en el navegador, se suma a la caché de Redis, en el servidor (ADR001). Hay que alinear los `staleTime` con el TTL de 5 minutos del backend para no revalidar más de lo que vale la pena.
- **Astryx está en beta (v0.x).** Puede haber cambios incompatibles entre versiones menores, así que las versiones se fijan exactas (`-E`) y el CLI se mantiene en la misma versión que `core`. Su paquete de gráficas (`@astryxdesign/charts`) aún no tiene versión estable; si hacen falta gráficas, se decidirá aparte.
- Mientras no haya observabilidad en el frontend, los errores que ocurran solo en el navegador no quedan registrados. Lo único visible es lo que llega al backend.
- Al navegar con HATEOAS, la UI depende de que el backend publique los enlaces. Si un enlace se renombra o desaparece, se rompe la navegación aunque las URLs sigan existiendo, así que los `rel` forman parte del contrato.
- Elegir Astryx obliga a usar React 19 o superior y StyleX para estilos propios, lo que condiciona las dependencias que se agreguen después.

## Opciones consideradas

- **SSR o meta-frameworks (Next.js, React Router en modo framework):** se descartaron porque requieren un runtime Node en producción y no aportan nada sin requisitos de SEO.
- **SWR (Vercel):** cubre el mismo patrón. Se prefirió TanStack Query por su soporte más completo de mutaciones, invalidación por clave y paginación (`placeholderData: keepPreviousData`).
- **Generar tipos desde OpenAPI (`openapi-typescript`):** se descartó por ahora. El dominio es pequeño y escribir los tipos a mano evita un paso de generación en el build.
- **TanStack Router:** tiene tipado fuerte de rutas y search params, pero se prefirió React Router por ser más conocido por el equipo.
- **pnpm:** se descartó para usar el gestor que trae Node y no agregar herramientas.
- **ESLint + Prettier:** se descartaron porque Biome cubre ambos con una sola herramienta y una sola configuración.
- **MUI, Mantine, shadcn/ui:** son más maduras. Se prefirió Astryx por su accesibilidad, sus temas por tokens y su catálogo de patrones (tablas, formularios, layouts), aceptando el riesgo de que esté en beta.
