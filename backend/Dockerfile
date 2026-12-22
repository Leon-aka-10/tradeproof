FROM php:8.4-fpm-bookworm

ARG HOST_UID=1000
ARG HOST_GID=1000

RUN apt-get update && apt-get install -y \
    git curl unzip zip libpq-dev libzip-dev libicu-dev \
 && docker-php-ext-install \
    pdo_pgsql bcmath intl pcntl zip opcache \
 && pecl install redis \
 && docker-php-ext-enable redis \
 && apt-get clean \
 && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
ENV COMPOSER_HOME=/tmp/composer

RUN groupmod -o -g ${HOST_GID} www-data \
 && usermod -o -u ${HOST_UID} -g ${HOST_GID} www-data

WORKDIR /var/www/html
COPY . .

RUN mkdir -p vendor storage/framework/cache \
    storage/framework/sessions storage/framework/views \
    storage/logs bootstrap/cache \
 && chown -R www-data:www-data vendor storage bootstrap/cache

EXPOSE 9000
CMD ["php-fpm"]