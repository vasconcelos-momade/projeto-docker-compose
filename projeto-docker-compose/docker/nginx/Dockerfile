FROM nginx:1.27-alpine

# Remove a configuração padrão para aplicar nginx.conf e node.conf da monografia
RUN rm -f /etc/nginx/conf.d/default.conf

COPY docker/nginx/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/nginx/node.conf /etc/nginx/conf.d/node.conf

WORKDIR /var/www/html

EXPOSE 80 8081

CMD ["nginx", "-g", "daemon off;"]
