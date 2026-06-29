# Build stage
FROM node:22 AS build
WORKDIR /app

# Restore deps first for layer caching
COPY package*.json ./
RUN npm ci

# Build the production bundle
COPY . ./
RUN npm run build

# Serve stage
FROM nginx:alpine
COPY --from=build /app/dist/ticketing-client/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80