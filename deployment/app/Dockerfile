# Multi-stage Dockerfile для оптимальной сборки
# Stage 1: Dependencies (кешируется отдельно от кода)
FROM node:20-alpine AS deps

WORKDIR /app

# Копируем только package файлы для кеширования
COPY package.json package-lock.json ./

# Устанавливаем зависимости (этот layer пересобирается только при изменении package.json)
RUN npm ci

# Stage 2: Development
FROM node:20-alpine AS dev

WORKDIR /app

# Копируем node_modules из deps stage
COPY --from=deps /app/node_modules ./node_modules

# Копируем остальные файлы (этот layer меняется часто)
COPY . .

# Открываем порт
EXPOSE 8080

# Запускаем Vite dev server
CMD ["npm", "run", "dev"]
