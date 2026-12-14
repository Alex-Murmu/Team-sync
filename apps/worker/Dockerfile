# syntax=docker/dockerfile:1

FROM node:22-alpine

# pnpm version comes from the root package.json "packageManager" field.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable

WORKDIR /app

# Copy the whole monorepo: apps import TypeScript sources from packages/.
COPY . .

RUN pnpm install --frozen-lockfile

ENV NODE_ENV=production

WORKDIR /app/apps/worker

# tsx lets Node run the TypeScript sources (including workspace packages).
CMD ["node", "--import", "tsx", "src/index.ts"]
