# ---- Etapa 1: compilar la UI ----
# Imagen glibc (no alpine): TypeScript 7 y rolldown traen binarios nativos solo para glibc.
FROM node:22-slim AS build
WORKDIR /ui
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ---- Etapa 2: servir estáticos con nginx y reenviar /api al backend ----
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /ui/dist /usr/share/nginx/html
EXPOSE 80
