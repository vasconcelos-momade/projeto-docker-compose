FROM node:22-alpine

# Ferramentas auxiliares para scripts npm e healthcheck
RUN apk add --no-cache bash curl

WORKDIR /var/www/html

EXPOSE 5173

CMD ["sh", "-c", "if [ ! -d node_modules ] || [ -z \"$(ls -A node_modules 2>/dev/null)\" ]; then npm install; fi && npm run dev -- --host 0.0.0.0 --port 5173"]
