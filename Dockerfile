# Stage 1: Install dependencies
FROM node:24-bookworm-slim AS deps

WORKDIR /app

ENV DATABASE_URL="postgresql://build:build@localhost:5432/supportdesk?schema=public"

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./

RUN npm ci


# Stage 2: Build application
FROM deps AS build

COPY tsconfig.json ./
COPY src ./src

RUN npx prisma generate
RUN npm run build


# Stage 3: Production image
FROM node:24-bookworm-slim AS production

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./

RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/node_modules/@prisma/client ./node_modules/@prisma/client

USER node

EXPOSE 3000

CMD ["node", "dist/server.js"]
