FROM node:22-bookworm-slim

# Instalar dependencias del sistema por si better-sqlite3 requiere compilación
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copiar manifiestos e instalar dependencias
COPY package.json package-lock.json ./
RUN npm ci

# Copiar código fuente y compilar el frontend de producción (Vite -> dist/)
COPY . .
RUN npm run build

# Configurar entorno de producción y zona horaria de Bolivia (UTC-4)
ENV NODE_ENV=production
ENV TZ=America/La_Paz
ENV PORT=3001

EXPOSE 3001

# Iniciar servidor unificado (Express API + Frontend React estático + SQLite)
CMD ["node", "server/index.js"]

