# syntax=docker/dockerfile:1

FROM node:22-alpine

# pnpm version comes from the root package.json "packageManager" field.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable

WORKDIR /app

# Copy the whole monorepo: apps import TypeScript sources from packages/.
COPY . .

RUN pnpm install --frozen-lockfile

# Prisma Client is generated, not committed. `generate` never connects, so a
# throwaway URL satisfies the config loader during the image build.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    pnpm --filter @team-sync/database exec prisma generate

ENV NODE_ENV=production

EXPOSE 4000

WORKDIR /app/apps/api

# tsx lets Node run the TypeScript sources (including workspace packages).
CMD ["node", "--import", "tsx", "src/index.ts"]
