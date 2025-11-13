FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache openssl1.1-compat || apk add --no-cache openssl
COPY package.json package-lock.json* ./
RUN npm ci || npm i

FROM node:20-alpine AS build
WORKDIR /app
RUN apk add --no-cache openssl1.1-compat || apk add --no-cache openssl
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:20-alpine
WORKDIR /app
RUN apk add --no-cache openssl1.1-compat || apk add --no-cache openssl
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/scripts ./scripts
EXPOSE 4000
RUN chmod +x ./scripts/start.sh || true
CMD ["sh", "-c", "./scripts/start.sh"]


