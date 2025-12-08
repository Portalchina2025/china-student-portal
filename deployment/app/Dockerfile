# Multi-stage Dockerfile
# ==============================================

# Stage 1: Dependencies
FROM node:20-alpine AS deps

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ==============================================
# Stage 2: Development (Vite dev server с HMR)
# ==============================================
FROM node:20-alpine AS dev

WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

EXPOSE 8080
CMD ["npm", "run", "dev"]

# ==============================================
# Stage 3: Build (собираем production статику)
# ==============================================
FROM node:20-alpine AS build

WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_APP_HOSTNAME

ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
ENV VITE_APP_HOSTNAME=$VITE_APP_HOSTNAME

RUN npm run build

# ==============================================
# Stage 4: Production (только копируем статику)
# Статика будет в /app/dist, Caddy её смонтирует
# ==============================================
FROM alpine:latest AS prod

# Копируем собранную статику
COPY --from=build /app/dist /srv

# Контейнер просто держит файлы, Caddy их раздаёт
# Можно использовать как init контейнер или volume source
CMD ["echo", "Static files ready in /srv"]
