# Guia Rápido — Ambiente Tradicional (Ubuntu Linux sem Docker)

## 1. Pré-requisitos e actualização do sistema

```bash
# Parar apenas os containers Docker activos, preservando containers, redes e volumes para retomar depois (evita conflitos nas portas 8080, 3306, 6379 e 5173)
docker compose stop

# Actualizar índices e pacotes do Ubuntu
sudo apt update && sudo apt upgrade -y

# Instalar utilitários base para repositórios, Composer e ACLs
sudo apt install -y software-properties-common curl ca-certificates gnupg lsb-release git unzip acl
```

## 2. Apache 2.4

```bash
# Instalar o servidor web Apache 2.4 e confirmar a versão
sudo apt install -y apache2
apache2 -v
```

## 3. PHP 8.3, extensões e OPcache

```bash
# Adicionar o repositório PPA para obter PHP 8.3 e actualizar índices
sudo add-apt-repository ppa:ondrej/php -y
sudo apt update

# Instalar PHP 8.3, módulo Apache e extensões exigidas pelo projecto
sudo apt install -y \
  php8.3 \
  php8.3-cli \
  libapache2-mod-php8.3 \
  php8.3-common \
  php8.3-mysql \
  php8.3-mbstring \
  php8.3-xml \
  php8.3-curl \
  php8.3-bcmath \
  php8.3-gd \
  php8.3-zip \
  php8.3-intl \
  php8.3-opcache \
  php8.3-redis

# Confirmar versão do PHP e extensões obrigatórias
php -v
php -m | grep -iE '^(PDO|pdo_mysql|mbstring|exif|pcntl|bcmath|gd|zip|intl|Zend OPcache|redis)$' | sort

# Alinhar configuração do OPcache do Apache com o ambiente Docker
sudo tee /etc/php/8.3/apache2/conf.d/99-nlab-opcache.ini > /dev/null <<'EOF'
opcache.enable=1
opcache.memory_consumption=128
opcache.validate_timestamps=1
opcache.revalidate_freq=0
EOF
```

## 4. MySQL 8.0

```bash
# Instalar servidor e cliente MySQL 8.0 e confirmar a versão
sudo apt install -y mysql-server mysql-client
mysql --version
```

## 5. Redis 7.2

```bash
# Descarregar e instalar a chave GPG oficial do repositório APT da Redis
curl -fsSL https://packages.redis.io/keys/deb | sudo gpg --dearmor --yes -o /usr/share/keyrings/redis-archive-keyring.gpg
sudo chmod 644 /usr/share/keyrings/redis-archive-keyring.gpg

# Verificar a fingerprint oficial antes de actualizar o APT (esperada: 7D18B3118601AE8E7164060C1DAFBC586C45B649)
gpg --show-keys --with-fingerprint /usr/share/keyrings/redis-archive-keyring.gpg

# Adicionar o repositório oficial da Redis
echo "deb [signed-by=/usr/share/keyrings/redis-archive-keyring.gpg] https://packages.redis.io/deb $(lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/redis.list

# Actualizar índices, instalar Redis e confirmar a versão
sudo apt update
sudo apt install -y redis-server redis-tools
redis-server --version

# Activar persistência AOF e confirmar bind, port e appendonly
sudo sed -i 's/^appendonly no/appendonly yes/' /etc/redis/redis.conf
sudo grep -E '^(bind|port|appendonly) ' /etc/redis/redis.conf
```

## 6. Composer 2.8

```bash
# Descarregar o instalador oficial do Composer e validar a assinatura SHA-384
cd ~
curl -sS https://getcomposer.org/installer -o composer-setup.php
EXPECTED_CHECKSUM="$(curl -sS https://composer.github.io/installer.sig)"
ACTUAL_CHECKSUM="$(php -r "echo hash_file('sha384', 'composer-setup.php');")"
if [ "$EXPECTED_CHECKSUM" != "$ACTUAL_CHECKSUM" ]; then
  echo "ERRO: Assinatura do instalador Composer inválida!" >&2
  rm -f composer-setup.php
  exit 1
fi

# Instalar Composer 2.8 globalmente, remover instalador e confirmar versão
sudo php composer-setup.php --install-dir=/usr/local/bin --filename=composer --version=2.8.6
rm -f composer-setup.php
composer --version
```

## 7. Node.js 22 e npm

```bash
# Configurar o repositório NodeSource 22.x LTS e instalar Node.js e npm
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v
npm -v
```

## 8. Activar serviços e módulo rewrite do Apache

```bash
# Activar mod_rewrite para as rotas amigáveis do Laravel
sudo a2enmod rewrite

# Activar arranque automático e iniciar MySQL, Redis e Apache
sudo systemctl enable --now mysql
sudo systemctl enable --now redis-server
sudo systemctl enable --now apache2

# Confirmar que os três serviços estão activos
sudo systemctl status mysql redis-server apache2 --no-pager -l | grep -E '(●|Active:)'
```

## 9. Base de dados MySQL

```bash
# Criar base de dados nlab_tarefas e utilizador laravel (substitua <DB_PASSWORD> pela password configurada)
sudo mysql <<'SQL'
CREATE DATABASE IF NOT EXISTS nlab_tarefas
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'laravel'@'127.0.0.1' IDENTIFIED BY '<DB_PASSWORD>';
CREATE USER IF NOT EXISTS 'laravel'@'localhost' IDENTIFIED BY '<DB_PASSWORD>';

GRANT ALL PRIVILEGES ON nlab_tarefas.* TO 'laravel'@'127.0.0.1';
GRANT ALL PRIVILEGES ON nlab_tarefas.* TO 'laravel'@'localhost';

FLUSH PRIVILEGES;
SQL

# Testar autenticação do utilizador laravel (será pedida a password)
mysql -h 127.0.0.1 -P 3306 -u laravel -p -e "SHOW DATABASES LIKE 'nlab_tarefas';"
```

## 10. Configuração da aplicação Laravel

```bash
# Definir caminho do projecto e entrar na pasta da aplicação Laravel
PROJECT_DIR="/home/vasconcelos/develop/projeto-docker-compose/projeto-docker-compose"
cd "$PROJECT_DIR/n-lab"

# Guardar backup da configuração Docker sem sobrescrever backups existentes
if [ -f .env ] && [ ! -f .env.docker.bak ]; then
  cp .env .env.docker.bak
fi

# Criar .env a partir do exemplo apenas se ainda não existir
if [ ! -f .env ]; then
  cp .env.example .env
fi

# Ajustar URL e hosts locais para o ambiente tradicional
sed -i 's/^APP_URL=.*/APP_URL=http:\/\/localhost:8080/' .env
sed -i 's/^DB_HOST=.*/DB_HOST=127.0.0.1/' .env
sed -i 's/^REDIS_HOST=.*/REDIS_HOST=127.0.0.1/' .env

# Confirmar variáveis principais sem expor palavras-passe
grep -E '^(APP_URL|DB_CONNECTION|DB_HOST|DB_PORT|DB_DATABASE|DB_USERNAME|SESSION_DRIVER|CACHE_STORE|QUEUE_CONNECTION|REDIS_CLIENT|REDIS_HOST|REDIS_PORT)=' .env

# Instalar dependências PHP (sem sudo)
composer install

# Gerar APP_KEY apenas se estiver vazia (preservar a mesma chave entre Docker e tradicional)
if grep -q '^APP_KEY=$' .env; then
  php artisan key:generate
fi

# Executar migrações sem dados fictícios (não usar --seed)
php artisan migrate

# Instalar dependências Node.js e compilar activos frontend (sem sudo)
npm install
npm run build
```

## 11. Permissões partilhadas e ACLs

```bash
# Garantir existência dos directórios graváveis do Laravel
cd "$PROJECT_DIR/n-lab"
mkdir -p \
  storage/app/public \
  storage/framework/cache/data \
  storage/framework/sessions \
  storage/framework/views \
  storage/logs \
  bootstrap/cache

# Conceder escrita ao grupo www-data e ao utilizador actual (evitar chmod 777)
sudo chgrp -R www-data storage bootstrap/cache
sudo chmod -R ug+rwx storage bootstrap/cache

# Permitir leitura do .env pelo Apache tradicional (executar chmod antes de setfacl)
sudo chgrp www-data .env
sudo chmod 640 .env

# Permitir leitura do mesmo .env pelo PHP-FPM do Docker (UID 82) no anfitrião Ubuntu
sudo setfacl -m u:82:r .env

# Verificar ACLs do .env e leitura efectiva pelo utilizador www-data
getfacl .env
sudo -u www-data test -r .env && echo "APACHE OK" || echo "APACHE SEM ACESSO"

# Conceder travessia (--x) a www-data nos directórios pai até ao projecto (acrescente pastas intermédias se existirem)
which setfacl
sudo setfacl -m u:www-data:--x "$HOME"
sudo setfacl -m u:www-data:--x "$(dirname "$PROJECT_DIR")"
sudo setfacl -m u:www-data:--x "$PROJECT_DIR"

# Conceder leitura e travessia à pasta pública do Laravel
sudo setfacl -R -m u:www-data:r-X "$PROJECT_DIR/n-lab/public"
```

## 12. VirtualHost Apache (`http://localhost:8080`)

```bash
# Configurar o Apache para escutar na porta 8080
grep -qxF 'Listen 8080' /etc/apache2/ports.conf || echo 'Listen 8080' | sudo tee -a /etc/apache2/ports.conf

# Criar VirtualHost apontando para n-lab/public
sudo tee /etc/apache2/sites-available/nlab-tarefas.conf > /dev/null <<EOF
<VirtualHost *:8080>
    ServerName localhost
    ServerAdmin webmaster@localhost

    DocumentRoot ${PROJECT_DIR}/n-lab/public

    <Directory ${PROJECT_DIR}/n-lab/public>
        Options Indexes FollowSymLinks
        AllowOverride All
        Require all granted

        <IfModule mod_rewrite.c>
            RewriteEngine On
            RewriteCond %{HTTP:Authorization} .
            RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]
            RewriteCond %{REQUEST_FILENAME} !-d
            RewriteCond %{REQUEST_URI} (.+)/$
            RewriteRule ^ %1 [L,R=301]
            RewriteCond %{REQUEST_FILENAME} !-d
            RewriteCond %{REQUEST_FILENAME} !-f
            RewriteRule ^ index.php [L]
        </IfModule>
    </Directory>

    <FilesMatch "^\.(?!well-known)">
        Require all denied
    </FilesMatch>

    ErrorLog \${APACHE_LOG_DIR}/nlab_tarefas_error.log
    CustomLog \${APACHE_LOG_DIR}/nlab_tarefas_access.log combined
</VirtualHost>
EOF

# Activar site, validar sintaxe e reiniciar Apache
sudo a2ensite nlab-tarefas.conf
sudo apache2ctl configtest
sudo systemctl restart apache2
```

## 13. Verificação e testes

```bash
# Limpar caches e listar rotas do Laravel
cd "$PROJECT_DIR/n-lab"
php artisan config:clear
php artisan cache:clear
php artisan route:list

# Confirmar estado das migrações e tabelas no MySQL
php artisan migrate:status
mysql -h 127.0.0.1 -u laravel -p -e "USE nlab_tarefas; SHOW TABLES;"

# Confirmar resposta do Redis via CLI e extensão phpredis
redis-cli ping
php -r '$r = new Redis(); $r->connect("127.0.0.1", 6379); echo $r->ping() . PHP_EOL;'

# Confirmar travessia até index.php e leitura do .env pelo Apache
namei -l "$PROJECT_DIR/n-lab/public/index.php"
sudo -u www-data test -r .env && echo "APACHE OK" || echo "APACHE SEM ACESSO"

# Testar integração completa via Apache -> Laravel -> MySQL + Redis
curl -i http://localhost:8080/estado-servicos

# Confirmar registos gravados na tabela tarefas
mysql -h 127.0.0.1 -u laravel -p -e "USE nlab_tarefas; SELECT id, titulo, prioridade, concluida, data_limite, created_at FROM tarefas;"
```

## 14. Resolução rápida de problemas

```bash
# Corrigir permissões de vendor (Composer) se ocorrer Permission denied
cd "$PROJECT_DIR/n-lab"
sudo chown -R "$(id -u):$(id -g)" vendor
chmod -R u+rwX vendor
composer install

# Corrigir permissões de storage e bootstrap/cache sem usar chmod 777
cd "$PROJECT_DIR/n-lab"
mkdir -p storage/logs bootstrap/cache
sudo chown -R "$(id -u):$(id -g)" storage bootstrap/cache
chmod -R u+rwX storage bootstrap/cache
composer install

# Corrigir permissões Node.js (node_modules, package-lock.json e public/build) sem sudo no npm
cd "$PROJECT_DIR/n-lab"
ls -l package.json package-lock.json
sudo chown -R "$USER":"$USER" node_modules
chmod -R u+rwX node_modules
sudo chown "$USER":"$USER" package.json package-lock.json
chmod u+rw package.json package-lock.json
if [ -d public/build ]; then
  sudo chown -R "$USER":"$USER" public/build
  chmod -R u+rwX public/build
fi
npm install
npm run build

# Diagnosticar erro de APP_KEY antes de regenerar uma chave existente
cd "$PROJECT_DIR/n-lab"
grep -q '^APP_KEY=.\+' .env && echo "APP_KEY definida" || echo "APP_KEY vazia/ausente"
sudo -u www-data test -r .env && echo "APACHE OK" || echo "APACHE SEM ACESSO"
getfacl .env

# Verificar se as portas 8080, 3306 ou 6379 estão ocupadas
sudo ss -tulpn '( sport = :8080 or sport = :3306 or sport = :6379 )'

# Activar extensão phpredis no Apache se ocorrer Class "Redis" not found
sudo apt install -y php8.3-redis && sudo phpenmod redis && sudo systemctl restart apache2
```

## 15. Gestão e alternância entre ambientes

```bash
# Parar o ambiente tradicional antes de iniciar o Docker Compose
sudo systemctl stop apache2
sudo systemctl stop mysql
sudo systemctl stop redis-server
sudo systemctl is-active apache2 mysql redis-server

# Alternar .env para o ambiente Docker preservando ambos os backups e a ACL do UID 82
cd "$PROJECT_DIR/n-lab"
if [ ! -f .env.tradicional.bak ]; then
  cp .env .env.tradicional.bak
fi
if [ -f .env.docker.bak ]; then
  cp .env.docker.bak .env
fi

# Parar os containers Docker preservando containers, redes e volumes antes de voltar ao tradicional (nunca usar docker compose down -v)
docker compose stop

# Iniciar novamente o ambiente tradicional
sudo systemctl start mysql
sudo systemctl start redis-server
sudo systemctl start apache2
sudo systemctl is-active mysql redis-server apache2

# Reiniciar serviços após alterações de configuração
sudo systemctl restart apache2
sudo systemctl restart mysql redis-server
```
