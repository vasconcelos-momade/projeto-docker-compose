FROM php:8.3-fpm-alpine

# Argumentos para alinhar UID/GID com o utilizador anfitrião (Linux)
ARG WWW_USER=www-data
ARG WWW_GROUP=www-data

# Dependências de sistema necessárias para extensões Laravel e Redis
RUN apk add --no-cache \
    bash \
    curl \
    git \
    unzip \
    libpng-dev \
    libjpeg-turbo-dev \
    freetype-dev \
    libzip-dev \
    icu-dev \
    oniguruma-dev \
    linux-headers \
    mysql-client \
    $PHPIZE_DEPS

# Configuração e instalação das extensões PHP para Laravel + MySQL + Redis
RUN docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo \
        pdo_mysql \
        mbstring \
        exif \
        pcntl \
        bcmath \
        gd \
        zip \
        intl \
        opcache \
    && pecl install redis \
    && docker-php-ext-enable redis \
    && apk del $PHPIZE_DEPS

# Configuração recomendada de OPcache para ambiente de demonstração
RUN { \
        echo 'opcache.enable=1'; \
        echo 'opcache.memory_consumption=128'; \
        echo 'opcache.validate_timestamps=1'; \
        echo 'opcache.revalidate_freq=0'; \
    } > /usr/local/etc/php/conf.d/opcache.ini

# Instalar Composer oficial
COPY --from=composer:2.8 /usr/bin/composer /usr/bin/composer

# Script de correcção de permissões do Laravel
COPY docker/php/fix-laravel-permissions.sh /usr/local/bin/fix-laravel-permissions.sh

RUN chmod 755 /usr/local/bin/fix-laravel-permissions.sh

WORKDIR /var/www/html

EXPOSE 9000

CMD ["sh", "-c", "/usr/local/bin/fix-laravel-permissions.sh && exec php-fpm"]
