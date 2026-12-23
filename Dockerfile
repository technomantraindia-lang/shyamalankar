FROM php:8.2-apache

# Enable Apache mod_rewrite for /admin and clean URLs
RUN a2enmod rewrite

# Allow .htaccess overrides in /var/www/html
RUN sed -i 's/AllowOverride None/AllowOverride All/g' /etc/apache2/apache2.conf

WORKDIR /var/www/html
COPY . /var/www/html

# Ensure writable directories for Admin Panel uploads & JSON data
RUN mkdir -p /var/www/html/data /var/www/html/imagesss/uploads \
    && chown -R www-data:www-data /var/www/html/data /var/www/html/imagesss/uploads \
    && chmod -R 775 /var/www/html/data /var/www/html/imagesss/uploads

EXPOSE 80

# Bind Apache to Render's dynamic $PORT (falls back to 80 locally)
CMD ["sh", "-c", "sed -i \"s/Listen 80/Listen ${PORT:-80}/g\" /etc/apache2/ports.conf && sed -i \"s/:80>/:${PORT:-80}>/g\" /etc/apache2/sites-available/000-default.conf && apache2-foreground"]
