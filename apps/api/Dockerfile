FROM node:22-alpine AS build
WORKDIR /app

COPY package.json ./
COPY tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/openclaw-adapter/package.json packages/openclaw-adapter/package.json

RUN npm install

COPY packages/core packages/core
COPY packages/openclaw-adapter packages/openclaw-adapter
COPY apps/api apps/api

RUN npm run build --workspace @clawsentinel/core \
 && npm run build --workspace @clawsentinel/openclaw-adapter \
 && npm run build --workspace @clawsentinel/api

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/package.json ./apps/api/package.json
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/packages/core/package.json ./packages/core/package.json
COPY --from=build /app/packages/core/dist ./packages/core/dist

WORKDIR /app/apps/api
EXPOSE 8080
CMD ["node", "dist/server.js"]
