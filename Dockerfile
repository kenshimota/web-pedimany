FROM node:24-alpine AS builder

ARG VERSION=dev
ARG VITE_API_BASE_URL=/
LABEL org.opencontainers.image.version=$VERSION

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runner

ARG VERSION=dev
LABEL org.opencontainers.image.version=$VERSION

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
