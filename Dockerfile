FROM oven/bun:1.3.12-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY api/package.json api/
COPY web/package.json web/
COPY contract/package.json contract/
# The project links the framework from a folder next to it. The image takes it from npm.
RUN sed -i 's/"link:compose-typescript"/"^0.2.1"/' web/package.json && bun install
COPY . .
RUN bun run build

# The only package of the API is `contract`, a folder of this project.
FROM oven/bun:1.3.12-alpine AS api
WORKDIR /app/api
ENV RUKUN_DATABASE=/data/rukun.db RUKUN_UPLOADS=/data/uploads
RUN mkdir /data && chown bun:bun /data
COPY contract /app/node_modules/rukun-contract
COPY api/package.json ./
COPY api/src src
COPY api/seed seed
COPY api/migrations migrations
USER bun
VOLUME /data
EXPOSE 8788
CMD ["bun", "src/main.ts"]

FROM nginxinc/nginx-unprivileged:1-alpine-slim AS web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/web/dist /usr/share/nginx/html
EXPOSE 8080
