FROM node:22-alpine AS build

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/validation/package.json packages/validation/package.json

RUN pnpm install --frozen-lockfile

COPY . .

RUN pnpm --filter @question-bank/validation build
RUN pnpm --filter @question-bank/database prisma:generate
RUN pnpm --filter @question-bank/database build
RUN pnpm --filter api build

FROM node:22-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable

COPY --from=build /app /app

EXPOSE 4000
CMD ["pnpm", "--filter", "api", "start:prod"]
