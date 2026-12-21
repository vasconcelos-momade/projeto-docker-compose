# Guia de Instalação Manual (Ambiente Tradicional — Ubuntu Linux sem Docker)

Este documento descreve, passo a passo, como instalar, configurar, executar e testar a aplicação **Gestor de Tarefas** (`n-lab/`) directamente no **Ubuntu Linux** (testado como referência para **Ubuntu 22.04 LTS** e **Ubuntu 24.04 LTS**), **sem Docker nem Docker Compose**.

O objectivo é servir de base prática para a **comparação académica** entre a instalação tradicional directamente no sistema operativo anfitrião e a arquitectura em containers documentada em `README.md` e `docker-compose.yml`.

---

## 1. Arquitectura do Ambiente Tradicional

Para garantir uma comparação justa com o ambiente Docker Compose (`docker-compose.yml`), as versões dos componentes foram alinhadas com os ficheiros existentes no projecto:

| Componente | Ambiente Docker (referência) | Ambiente Tradicional (Ubuntu) | Origem da versão |
|---|---|---|---|
| Sistema Operativo | Imagens Alpine / Debian | Ubuntu 22.04 LTS ou 24.04 LTS | Anfitrião |
| Servidor Web | Nginx 1.27 (`nginx-server`) | Apache 2.4 (`apache2`) | Repositório oficial Ubuntu |
| PHP | `php:8.3-fpm-alpine` (`php-env`) | PHP 8.3 + `libapache2-mod-php8.3` | PPA `ppa:ondrej/php` |
| Extensões PHP | `pdo`, `pdo_mysql`, `mbstring`, `exif`, `pcntl`, `bcmath`, `gd`, `zip`, `intl`, `opcache`, `redis` | Mesmas 11 extensões | `docker/php/Dockerfile` |
| Gestor PHP | `composer:2.8` | Composer 2.8 | Instalador oficial Composer |
| Base de Dados | `mysql:8.0` (`mysql-db`, porta `3306`) | MySQL 8.0 (`mysql-server`, porta `3306`) | Repositório oficial Ubuntu |
| Cache / Sessões | `redis:7.2-alpine` (`redis31`, porta `6379`) | Redis 7.2 (`redis-server`, porta `6379`) | Repositório oficial Redis |
| Node.js / npm | `node:22-alpine` (`node-dev`, porta `5173`) | Node.js 22.x LTS + npm | Repositório oficial NodeSource |
| Aplicação | Laravel `^11.31` + Blade + Vite `^6.0` | Laravel `^11.31` + Blade + Vite `^6.0` | `n-lab/composer.json` e `n-lab/package.json` |
| URL local | `http://localhost:8080` | `http://localhost:8080` | `n-lab/.env.example` |

> **Importante**: se tiver o ambiente Docker em execução na mesma máquina, pare os containers antes de iniciar os serviços tradicionais (`docker compose down`), pois ambos utilizam as portas `8080`, `3306`, `6379` e `5173`.

---

## 2. Pré-requisitos e Actualização do Ubuntu

Execute os comandos abaixo para actualizar a lista de pacotes, instalar actualizações de segurança e adicionar utilitários essenciais (necessários para adicionar repositórios externos e descarregar o Composer).

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y software-properties-common curl ca-certificates gnupg lsb-release git unzip acl
```

**O que faz**:
- `apt update && apt upgrade`: actualiza os índices e pacotes base do sistema.
- `software-properties-common`: fornece o comando `add-apt-repository` (necessário para o PPA do PHP 8.3).
- `curl`, `ca-certificates`, `gnupg`, `lsb-release`: permitem adicionar de forma segura os repositórios oficiais do Node.js 22 e do Redis 7.2.
- `git` e `unzip`: exigidos pelo Composer para instalar pacotes PHP.

**Resultado esperado**: conclusão sem erros de instalação.

---

## 3. Instalação do Servidor Web Apache 2.4

O Apache 2.4 será o servidor web responsável por servir a pasta pública do Laravel (`n-lab/public`) na porta `8080`.

```bash
sudo apt install -y apache2
apache2 -v
```

**O que faz**: instala o servidor HTTP Apache 2.4 e confirma a versão instalada.

**Resultado esperado**: linha semelhante a `Server version: Apache/2.4.58 (Ubuntu)`.

---

## 4. Instalação do PHP 8.3 e Extensões Obrigatórias

O Ubuntu 22.04 LTS traz PHP 8.1 nos repositórios padrão, pelo que é necessário adicionar o repositório **Ondřej Surý (`ppa:ondrej/php`)** para obter exactamente o **PHP 8.3** (mesma versão definida em `docker/php/Dockerfile`). No Ubuntu 24.04 LTS, o PPA também assegura disponibilidade de todas as extensões actualizadas.

```bash
sudo add-apt-repository ppa:ondrej/php -y
sudo apt update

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
```

**O que faz**: instala o PHP 8.3, a integração directa com o Apache (`libapache2-mod-php8.3`) e todas as extensões exigidas pelo Laravel e presentes em `docker/php/Dockerfile`.

> **Nota sobre `pdo`, `exif` e `pcntl`**: no Ubuntu, a extensão `pdo` vem incluída em `php8.3-common`, `pdo_mysql` em `php8.3-mysql`, e `exif` e `pcntl` vêm compiladas/activadas nos pacotes base do PHP 8.3 (`php8.3-common` e `php8.3-cli`).

Confirme a versão do PHP e todas as 11 extensões obrigatórias:

```bash
php -v
php -m | grep -iE '^(PDO|pdo_mysql|mbstring|exif|pcntl|bcmath|gd|zip|intl|Zend OPcache|redis)$' | sort
```

**Resultado esperado**:
- `PHP 8.3.x (cli)`
- Presença na saída de: `bcmath`, `exif`, `gd`, `intl`, `mbstring`, `pcntl`, `PDO`, `pdo_mysql`, `redis`, `Zend OPcache`, `zip`.

### 4.1. Alinhar configuração do OPcache com `docker/php/Dockerfile`

No ficheiro `docker/php/Dockerfile`, o OPcache está configurado com `memory_consumption=128`, `validate_timestamps=1` e `revalidate_freq=0`. Aplique a mesma configuração no ambiente tradicional:

```bash
sudo tee /etc/php/8.3/apache2/conf.d/99-nlab-opcache.ini > /dev/null <<'EOF'
opcache.enable=1
opcache.memory_consumption=128
opcache.validate_timestamps=1
opcache.revalidate_freq=0
EOF
```

**O que faz**: garante comportamento equivalente de cache de bytecode no Apache, recarregando automaticamente ficheiros PHP alterados durante o desenvolvimento.

---

## 5. Instalação do MySQL 8.0

O MySQL 8.0 está disponível nos repositórios oficiais do Ubuntu 22.04 e 24.04.

```bash
sudo apt install -y mysql-server mysql-client
mysql --version
```

**O que faz**: instala o servidor e o cliente MySQL 8.0 para armazenar de forma persistente os registos da tabela `tarefas`.

**Resultado esperado**: saída contendo `Ver 8.0.x`.

---

## 6. Instalação e Configuração do Redis 7.2

Os repositórios padrão do Ubuntu 22.04 trazem o Redis 6.0 (e o 24.04 traz o Redis 7.0). Para aproximar ou igualar exactamente o **Redis 7.2** utilizado no `docker-compose.yml` (`redis:7.2-alpine`), adicione o repositório oficial da Redis (`packages.redis.io`).

```bash
curl -fsSL https://packages.redis.io/keys/deb | sudo gpg --dearmor --yes -o /usr/share/keyrings/redis-archive-keyring.gpg
sudo chmod 644 /usr/share/keyrings/redis-archive-keyring.gpg

echo "deb [signed-by=/usr/share/keyrings/redis-archive-keyring.gpg] https://packages.redis.io/deb $(lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/redis.list

sudo apt update
sudo apt install -y redis-server redis-tools
redis-server --version
```

**O que faz**: configura o repositório oficial da Redis e instala a série 7.x mais próxima/compatível (incluindo Redis 7.2 quando disponível para a distribuição).

> **Alternativa caso o repositório externo esteja indisponível**: pode instalar a versão padrão do Ubuntu com `sudo apt install -y redis-server redis-tools`. O Laravel com `phpredis` funciona com Redis 6.0+, mas registe a versão obtida no relatório comparativo da monografia.

### 6.1. Configuração da chave GPG do repositório Redis

Caso necessite apenas de configurar ou actualizar a chave de autenticação do repositório APT oficial da Redis (por exemplo, para corrigir o erro `NO_PUBKEY 1DAFBC586C45B649` após a rotação da chave), execute os comandos abaixo:

```bash
curl -fsSL https://packages.redis.io/keys/deb | sudo gpg --dearmor --yes -o /usr/share/keyrings/redis-archive-keyring.gpg

sudo chmod 644 /usr/share/keyrings/redis-archive-keyring.gpg

gpg --show-keys --with-fingerprint /usr/share/keyrings/redis-archive-keyring.gpg
```

**O que faz**:
- O primeiro comando descarrega a chave pública oficial da Redis a partir de `https://packages.redis.io/keys/deb` e converte-a para um *keyring* GPG em `/usr/share/keyrings/redis-archive-keyring.gpg`.
- O segundo comando define as permissões adequadas (`644`) para que o APT possa ler o ficheiro da chave.
- O terceiro comando exibe a *fingerprint* da chave instalada para verificação.

**Fingerprint esperada**:

```text
7D18B3118601AE8E7164060C1DAFBC586C45B649
```

> **Nota de segurança**: verifique sempre se a *fingerprint* exibida coincide exactamente com o valor acima **antes** de avançar com a actualização dos repositórios APT (`sudo apt update`). Estes comandos configuram apenas a autenticação do repositório — **não** instalam nem actualizam o Redis.

### 6.2. Activar persistência AOF (equivalente a `--appendonly yes`)

No `docker-compose.yml`, o serviço `redis` é iniciado com `redis-server --appendonly yes`. Para replicar o mesmo comportamento no Ubuntu:

```bash
sudo sed -i 's/^appendonly no/appendonly yes/' /etc/redis/redis.conf

sudo grep -E '^(bind|port|appendonly) ' /etc/redis/redis.conf
```

**O que faz**: activa a persistência *Append-Only File* e confirma que o Redis escuta em `127.0.0.1` na porta `6379`.

**Resultado esperado**: `bind 127.0.0.1 -::1`, `port 6379` e `appendonly yes`.

---

## 7. Instalação do Composer 2.8

No `docker/php/Dockerfile`, o projecto copia `composer:2.8`. Instale o Composer oficial e garanta a versão **2.8.x** para compatibilidade exacta:

```bash
cd ~
curl -sS https://getcomposer.org/installer -o composer-setup.php
EXPECTED_CHECKSUM="$(curl -sS https://composer.github.io/installer.sig)"
ACTUAL_CHECKSUM="$(php -r "echo hash_file('sha384', 'composer-setup.php');")"

if [ "$EXPECTED_CHECKSUM" != "$ACTUAL_CHECKSUM" ]; then
  echo "ERRO: Assinatura do instalador Composer inválida!" >&2
  rm -f composer-setup.php
  exit 1
fi

sudo php composer-setup.php --install-dir=/usr/local/bin --filename=composer --version=2.8.6
rm -f composer-setup.php
composer --version
```

**O que faz**: descarrega o instalador oficial, verifica a integridade via SHA-384 e instala o Composer 2.8 globalmente em `/usr/local/bin/composer`.

> **Nota**: se pretender outra revisão da série 2.8, consulte as versões disponíveis em `https://getcomposer.org/download/` e ajuste `--version=2.8.x` (ou execute `sudo composer self-update 2.8.6`).

**Resultado esperado**: `Composer version 2.8.x ...`.

---

## 8. Instalação do Node.js 22 e npm

O ficheiro `docker/node/Dockerfile` utiliza a imagem `FROM node:22-alpine`. Os repositórios padrão do Ubuntu não fornecem o Node.js 22, pelo que se utiliza o repositório oficial **NodeSource**.

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v
npm -v
```

**O que faz**: adiciona o repositório NodeSource para o ramo 22.x LTS e instala o `node` e o `npm` necessários para executar o **Vite 6** e o **Tailwind CSS 4** (`n-lab/package.json`).

**Resultado esperado**: `v22.x.x` para o Node.js e `10.x.x` (ou superior) para o npm.

---

## 9. Activar e Iniciar os Serviços e o Módulo `rewrite` do Apache

```bash
# Activar módulo rewrite do Apache (obrigatório para as rotas amigáveis do Laravel)
sudo a2enmod rewrite

# Activar arranque automático e iniciar serviços
sudo systemctl enable --now mysql
sudo systemctl enable --now redis-server
sudo systemctl enable --now apache2

# Confirmar estado dos três serviços
sudo systemctl status mysql redis-server apache2 --no-pager -l | grep -E '(●|Active:)'
```

**O que faz**: habilita o `mod_rewrite` no Apache, activa os serviços no boot e inicia imediatamente MySQL, Redis e Apache.

**Resultado esperado**: os três serviços em estado `active (running)`.

---

## 10. Configuração do MySQL (`nlab_tarefas`)

Use exactamente os mesmos parâmetros definidos em `docker-compose.yml`:
- **Base de dados**: `nlab_tarefas`
- **Utilizador**: `laravel`
- **Palavra-passe**: `secret`
- **Host (tradicional)**: `127.0.0.1`
- **Porta**: `3306`

Execute o cliente MySQL como `root` local e crie a base de dados e o utilizador:

```bash
sudo mysql <<'SQL'
CREATE DATABASE IF NOT EXISTS nlab_tarefas
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'laravel'@'127.0.0.1' IDENTIFIED BY 'secret';
CREATE USER IF NOT EXISTS 'laravel'@'localhost' IDENTIFIED BY 'secret';

GRANT ALL PRIVILEGES ON nlab_tarefas.* TO 'laravel'@'127.0.0.1';
GRANT ALL PRIVILEGES ON nlab_tarefas.* TO 'laravel'@'localhost';

FLUSH PRIVILEGES;
SQL
```

**O que faz**: cria a base de dados com codificação UTF-8 completa (`utf8mb4`), cria o utilizador `laravel` com acesso local (`127.0.0.1` e `localhost`) e aplica as permissões apenas à base de dados `nlab_tarefas`.

> **Nota sobre fuso horário e autenticação**: o `docker-compose.yml` define `TZ: Europe/Lisbon` e `mysql_native_password`. No MySQL 8.0 do Ubuntu, o método padrão `caching_sha2_password` é totalmente suportado pelo `php8.3-mysql` (`pdo_mysql`). Caso encontre erros antigos de autenticação, pode ajustar o utilizador com `ALTER USER 'laravel'@'127.0.0.1' IDENTIFIED WITH mysql_native_password BY 'secret';`.

Teste a autenticação do novo utilizador:

```bash
mysql -h 127.0.0.1 -P 3306 -u laravel -psecret -e "SHOW DATABASES LIKE 'nlab_tarefas';"
```

**Resultado esperado**: listagem contendo `nlab_tarefas`.

---

## 11. Configuração da Aplicação Laravel (`n-lab/`)

### 11.1. Entrar no directório da aplicação

Defina a variável `PROJECT_DIR` com o caminho absoluto do projecto (`/home/vasconcelos/develop/projeto-docker-compose/projeto-docker-compose`) e entre na pasta `n-lab/`:

```bash
PROJECT_DIR="/home/vasconcelos/develop/projeto-docker-compose/projeto-docker-compose"
cd "$PROJECT_DIR/n-lab"
```

**O que faz**: define a variável de caminho absoluto reutilizada nos passos seguintes e entra na pasta `n-lab/`.

### 11.2. Fazer cópia de segurança do `.env` existente (antes de alterar)

**Nunca sobrescreva um ficheiro `.env` ou uma cópia de segurança existente sem confirmação.**

Identifique e preserve sempre ambos os ficheiros de salvaguarda ao alternar entre ambientes:
- `.env.docker.bak`: configuração destinada ao ambiente **Docker Compose** (com `DB_HOST=mysql_db` e `REDIS_HOST=redis`).
- `.env.tradicional.bak`: configuração destinada ao ambiente **tradicional** (com `DB_HOST=127.0.0.1` e `REDIS_HOST=127.0.0.1`).

```bash
# Preserva o .env actual em .env.docker.bak apenas se o backup ainda não existir
if [ -f .env ] && [ ! -f .env.docker.bak ]; then
  cp .env .env.docker.bak
  echo "Cópia de segurança criada em n-lab/.env.docker.bak"
elif [ -f .env.docker.bak ]; then
  echo "n-lab/.env.docker.bak já existe. Nenhuma sobrescrita realizada."
fi

# Copiar o modelo .env.example apenas se ainda não existir .env
if [ ! -f .env ]; then
  cp .env.example .env
else
  echo "n-lab/.env já existe. Verifique antes de alterar para não perder a APP_KEY."
fi
```

**O que faz**: cria a salvaguarda da configuração Docker sem sobrescrever backups já existentes e evita substituir inadvertidamente um `.env` activo.

> **Como alternar de volta para o Docker preservando ambas as configurações**:
> ```bash
> cd "$PROJECT_DIR/n-lab"
>
> # Guardar a configuração tradicional sem sobrescrever um backup anterior
> if [ ! -f .env.tradicional.bak ]; then
>   cp .env .env.tradicional.bak
>   echo "Cópia de segurança criada em n-lab/.env.tradicional.bak"
> fi
>
> # Restaurar o ambiente Docker apenas se o backup existir
> if [ -f .env.docker.bak ]; then
>   cp .env.docker.bak .env
> fi
> ```
> Depois de restaurar ou alternar o `.env`, confirme sempre que a mesma `APP_KEY` foi mantida e reaplique/valide as permissões da secção 11.8.

### 11.3. Ajustar o `.env` para o ambiente tradicional (`127.0.0.1`)

No ambiente Docker, os hosts são os nomes dos serviços (`mysql_db` e `redis`). No ambiente tradicional, ambos correm na mesma máquina (`127.0.0.1`).

Actualize apenas as linhas necessárias no `.env`:

```bash
sed -i 's/^APP_URL=.*/APP_URL=http:\/\/localhost:8080/' .env
sed -i 's/^DB_HOST=.*/DB_HOST=127.0.0.1/' .env
sed -i 's/^REDIS_HOST=.*/REDIS_HOST=127.0.0.1/' .env
```

Confirme os valores resultantes:

```bash
grep -E '^(APP_URL|DB_CONNECTION|DB_HOST|DB_PORT|DB_DATABASE|DB_USERNAME|DB_PASSWORD|SESSION_DRIVER|CACHE_STORE|QUEUE_CONNECTION|REDIS_CLIENT|REDIS_HOST|REDIS_PORT)=' .env
```

**Resultado esperado**:
```env
APP_URL=http://localhost:8080
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nlab_tarefas
DB_USERNAME=laravel
DB_PASSWORD=secret
SESSION_DRIVER=redis
CACHE_STORE=redis
QUEUE_CONNECTION=redis
REDIS_CLIENT=phpredis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
```

### 11.4. Instalar dependências PHP com o Composer

```bash
composer install
```

**O que faz**: instala o Laravel 11 e todas as dependências declaradas em `n-lab/composer.json` dentro de `n-lab/vendor/`.

#### Correcção de permissões da pasta vendor do Composer

Durante a instalação das dependências do Laravel, o Composer pode apresentar o erro `Permission denied` ao tentar escrever ficheiros dentro da pasta `vendor/composer/`. Isto pode acontecer quando alguns ficheiros foram criados por outro utilizador, por exemplo, durante a execução da aplicação através do Docker.

Para corrigir o problema, primeiro aceda à pasta da aplicação Laravel:

```bash
cd /home/vasconcelos/develop/projeto-docker-compose/projeto-docker-compose/n-lab
```

Depois, execute:

```bash
sudo chown -R "$(id -u):$(id -g)" vendor
chmod -R u+rwX vendor
```

Em seguida, execute novamente:

```bash
composer install
```

**Notas importantes**:
- O comando `chown` altera o proprietário (utilizador e grupo) da pasta `vendor` para o utilizador actual (`$(id -u):$(id -g)`).
- O comando `chmod` concede ao utilizador actual as permissões necessárias de leitura (`r`), escrita (`w`) e acesso/travessia de directórios (`X`).
- Recomenda-se executar sempre o Composer como utilizador normal, **sem `sudo`**.
- Esta correcção aplica-se especificamente ao ambiente tradicional no Ubuntu.

#### Correcção de permissões das pastas storage e bootstrap/cache

Após a instalação das dependências com `composer install`, o Laravel pode apresentar erros de permissão durante a execução de `php artisan package:discover`. Isso pode acontecer quando as pastas `storage` e `bootstrap/cache` foram anteriormente utilizadas pelo Docker e pertencem a outro utilizador.

O erro pode indicar que o Laravel não consegue escrever no ficheiro `storage/logs/laravel.log` ou que a pasta `bootstrap/cache` não está disponível para escrita.

Para corrigir o problema, aceda à pasta da aplicação:

```bash
cd /home/vasconcelos/develop/projeto-docker-compose/projeto-docker-compose/n-lab
```

Execute os seguintes comandos:

```bash
mkdir -p storage/logs bootstrap/cache

sudo chown -R "$(id -u):$(id -g)" storage bootstrap/cache

chmod -R u+rwX storage bootstrap/cache
```

Depois, execute novamente:

```bash
composer install
```

**O que faz cada comando**:
- `mkdir -p`: garante que os directórios necessários (`storage/logs` e `bootstrap/cache`) existem.
- `chown`: atribui a propriedade desses directórios ao utilizador actual do Ubuntu (`$(id -u):$(id -g)`).
- `chmod`: concede ao utilizador actual as permissões necessárias de leitura (`r`), escrita (`w`) e acesso/travessia de directórios (`X`).
- `composer install`: volta a executar a geração do *autoload* e a descoberta de pacotes do Laravel (`package:discover`), sem necessidade de usar `sudo composer install`.

**Notas importantes**:
- Esta correcção destina-se ao ambiente tradicional no Ubuntu.
- O problema é comum ao alternar entre o ambiente Docker e o ambiente tradicional, pois os ficheiros podem ter sido criados por um utilizador diferente.
- Não utilize `chmod -R 777` nem execute `sudo composer install`.

#### Correcção de permissões da pasta node_modules

Durante a execução de `npm install`, pode surgir o erro `EACCES: permission denied` quando ficheiros dentro da pasta `node_modules` pertencem a outro utilizador — por exemplo, após utilizar o ambiente Docker.

Para corrigir o problema no ambiente tradicional do Ubuntu, execute os seguintes comandos:

```bash
cd ~/develop/projeto-docker-compose/projeto-docker-compose/n-lab

sudo chown -R "$USER":"$USER" node_modules

chmod -R u+rwX node_modules
```

Em seguida, tente novamente a instalação das dependências e a compilação dos activos frontend:

```bash
npm install
npm run build
```

**O que faz cada comando**:
- `chown`: atribui a propriedade da pasta `node_modules` ao utilizador actual (`"$USER":"$USER"`).
- `chmod`: concede ao proprietário permissões de leitura (`r`), escrita (`w`) e execução/travessia apropriada de directórios (`X`).
- `npm install`: reinstala ou verifica as dependências Node.js do projecto.
- `npm run build`: compila os activos frontend utilizando o Vite.

> **Nota importante**: não execute `npm install` nem `npm run build` com `sudo`, pois isso pode criar ficheiros pertencentes ao utilizador `root` e provocar novos problemas de permissões.

**Erro de permissão no ficheiro package-lock.json**

Durante a instalação das dependências, o comando `npm install` pode ainda falhar com o erro:

`EACCES: permission denied, open '.../package-lock.json'`

Isto ocorre quando o utilizador actual não possui permissões de escrita nos ficheiros `package.json` ou `package-lock.json`.

Para corrigir as permissões desses ficheiros (sem apagar nem regenerar `package-lock.json`), execute:

```bash
cd ~/develop/projeto-docker-compose/projeto-docker-compose/n-lab

sudo chown "$USER":"$USER" package.json package-lock.json

chmod u+rw package.json package-lock.json
```

Se necessário, corrija também as permissões dos ficheiros gerados pela compilação do Vite:

```bash
sudo chown -R "$USER":"$USER" public/build
chmod -R u+rwX public/build
```

**Resultado de validação observado**

- O comando `npm install` ainda apresentou erro de permissão ao tentar abrir o ficheiro `package-lock.json`.
- O comando `npm run build` foi concluído com sucesso.
- Versão do Vite reportada: `6.4.6`.
- `61` módulos transformados.
- Ficheiros gerados:
  - `public/build/manifest.json`
  - `public/build/assets/app-BR5IHh-0.css`
  - `public/build/assets/app-Bt3gUtvL.js`
- Tempo de compilação: `2.69` segundos.

**Causa identificada: package-lock.json pertence ao root**

O diagnóstico real através de `ls -l` confirmou a origem exacta do erro:

```text
-rw-r--r-- 1 vasconcelos vasconcelos   346 Dec 21 19:37 package.json
-rw-r--r-- 1 root        root        85801 Dec 21 21:07 package-lock.json
drwxrwxr-x 12 vasconcelos vasconcelos 4096 Dec 21 23:43 node_modules
```

O ficheiro `package-lock.json` pertencia ao utilizador e grupo `root`, enquanto os comandos estavam a ser executados pelo utilizador `vasconcelos`. Por esse motivo, o `npm` não conseguia escrever no ficheiro de bloqueio e devolvia:

`EACCES: permission denied, open '.../package-lock.json'`

**Correcção específica recomendada**

```bash
cd ~/develop/projeto-docker-compose/projeto-docker-compose/n-lab

sudo chown vasconcelos:vasconcelos package-lock.json

ls -l package-lock.json
```

O comando `sudo chown vasconcelos:vasconcelos package-lock.json` altera o proprietário do ficheiro para `vasconcelos`, e `ls -l package-lock.json` verifica a correcção aplicada.

Propriedade esperada após a correcção:

```text
-rw-r--r-- 1 vasconcelos vasconcelos ...
```

**Próximos passos de validação**

```bash
npm install
npm run build
```

### 11.5. Verificar/gerar a chave da aplicação (`APP_KEY`)

Verifique sempre se a `APP_KEY` já existe antes de gerar uma nova:

```bash
if grep -q '^APP_KEY=$' .env; then
    php artisan key:generate
else
    echo "APP_KEY já configurada. Nenhuma alteração realizada."
fi
```

**O que faz**: gera uma chave criptográfica segura apenas quando `APP_KEY=` estiver vazia no `.env`, preservando chaves existentes.

**Notas importantes sobre a `APP_KEY`**:
- A **mesma `APP_KEY`** deve ser preservada ao alternar entre o ambiente tradicional e o ambiente Docker Compose.
- **Não** gere uma chave nova apenas porque mudou de Docker para tradicional ou vice-versa.
- Substituir uma `APP_KEY` já em uso pode invalidar sessões activas e impedir a desencriptação de dados previamente criptografados.

### 11.6. Executar as migrações da base de dados (sem dados fictícios)

```bash
php artisan migrate
```

**O que faz**: cria a tabela `tarefas` (e demais tabelas estruturais de migração) no MySQL **sem** inserir dados de demonstração ou registos fictícios. O painel inicia com todos os contadores a `0`.

> **Importante**: não execute `--seed`. O `DatabaseSeeder` e o `TarefaSeeder` deste projecto estão propositadamente vazios para garantir que apenas dados reais criados pelo utilizador sejam exibidos.

### 11.7. Instalar dependências Node.js e compilar os recursos frontend (Vite)

```bash
npm install
npm run build
```

**O que faz**: instala `vite`, `tailwindcss`, `@tailwindcss/vite`, `laravel-vite-plugin` e `axios` definidos em `n-lab/package.json` e compila os ficheiros CSS/JS para `n-lab/public/build/` (incluindo o manifesto usado pela directiva `@vite` no Blade).

**Resultado esperado**: geração sem erros de `public/build/manifest.json` e dos activos CSS/JS.

> **Opcional (modo de desenvolvimento com HMR)**: durante edições activas em `resources/css/app.css` ou `resources/js/app.js`, pode correr `npm run dev` num terminal separado (porta `5173`, conforme `n-lab/vite.config.js`). Para demonstração normal via Apache sem depender de um processo extra, `npm run build` é suficiente.

### 11.8. Configurar permissões de ficheiros e directórios

Configure as permissões partilhadas entre o **Apache tradicional** (`www-data` no anfitrião Ubuntu) e o **PHP-FPM do Docker** (UID `82` no contentor), executando os comandos abaixo no **anfitrião Ubuntu** (dentro de `$PROJECT_DIR/n-lab`):

```bash
# Garantir que os directórios graváveis existem
mkdir -p \
  storage/app/public \
  storage/framework/cache/data \
  storage/framework/sessions \
  storage/framework/views \
  storage/logs \
  bootstrap/cache

# Permitir escrita pelo Apache e pelo utilizador actual
sudo chgrp -R www-data storage bootstrap/cache
sudo chmod -R ug+rwx storage bootstrap/cache

# Permitir leitura do .env pelo Apache tradicional
sudo chgrp www-data .env
sudo chmod 640 .env

# Permitir leitura do .env pelo PHP-FPM do Docker (UID 82)
sudo setfacl -m u:82:r .env

# Confirmar permissões e ACL
getfacl .env

# Confirmar acesso pelo Apache
sudo -u www-data test -r .env \
  && echo "APACHE CONSEGUE LER .env" \
  || echo "APACHE NÃO CONSEGUE LER .env"
```

**Explicação detalhada**:
- `www-data` é o utilizador sob o qual o Apache executa no Ubuntu.
- O grupo `www-data` recebe permissão de leitura (`640`) ao ficheiro `.env` para que o Apache tradicional o possa ler.
- O **UID `82`** corresponde ao utilizador do PHP-FPM utilizado dentro do contentor Docker.
- A entrada ACL `u:82:r` permite ao PHP-FPM do Docker ler o mesmo ficheiro físico `.env` partilhado via *bind mount* (execute o comando `setfacl` no anfitrião Ubuntu, e não dentro do contentor).
- `chmod 640` deve ser executado **antes** de `setfacl`, pois executar `chmod` depois pode alterar a máscara ACL efectiva e bloquear o acesso.
- **Não utilize `chmod 777`.**
- **Não remova a ACL do UID `82`** ao alternar entre o ambiente tradicional e o Docker Compose.
- A ACL do ficheiro `.env` **não** substitui as permissões de travessia dos directórios pai (`/home/vasconcelos`, `develop`, `projeto-docker-compose` e `projeto-docker-compose/projeto-docker-compose`); mantenha as ACLs específicas documentadas na secção 14 (**Correcção de permissões de acesso ao projecto com ACL**), sem as substituir por permissões globais inseguras.

> **Alternativa rápida**: se preferir utilizar o script já existente no projecto:
> ```bash
> sudo "$PROJECT_DIR/docker/php/fix-laravel-permissions.sh" "$PROJECT_DIR/n-lab"
> ```
> Nota: o script define o proprietário como `www-data:www-data`; se precisar de editar ficheiros ou correr comandos Artisan com o seu utilizador, adicione-o ao grupo `www-data` (`sudo usermod -aG www-data $USER`) ou utilize `sudo -u www-data php artisan ...`.

---

## 12. Configuração do VirtualHost Apache 2.4 (`http://localhost:8080`)

### 12.1. Configurar o Apache para escutar na porta `8080`

Adicione `Listen 8080` em `/etc/apache2/ports.conf` (caso ainda não exista):

```bash
grep -qxF 'Listen 8080' /etc/apache2/ports.conf || echo 'Listen 8080' | sudo tee -a /etc/apache2/ports.conf
```

**O que faz**: instrui o Apache a aceitar ligações HTTP na porta `8080`, mantendo o mesmo URL utilizado na arquitectura Docker Compose.

### 12.2. Criar o ficheiro de VirtualHost `nlab-tarefas.conf`

O comando abaixo utiliza `/home/vasconcelos/develop/projeto-docker-compose/projeto-docker-compose` através da variável `PROJECT_DIR` definida na secção 11.1 (se manteve a variável aberta no mesmo terminal, a substituição é automática):

```bash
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

    # Bloqueia acesso directo a ficheiros ocultos (excepto .well-known)
    <FilesMatch "^\.(?!well-known)">
        Require all denied
    </FilesMatch>

    ErrorLog \${APACHE_LOG_DIR}/nlab_tarefas_error.log
    CustomLog \${APACHE_LOG_DIR}/nlab_tarefas_access.log combined
</VirtualHost>
EOF
```

**O que faz**:
- Aponta o `DocumentRoot` directamente para `n-lab/public`.
- Activa `AllowOverride All` (respeita `n-lab/public/.htaccess`) e as regras `mod_rewrite` para o controlador frontal `index.php` do Laravel.
- Integra o PHP 8.3 através do módulo `libapache2-mod-php8.3` instalado no passo 4.
- Cria logs dedicados em `/var/log/apache2/nlab_tarefas_*.log`.

### 12.3. Activar o site, validar a sintaxe e reiniciar o Apache

```bash
sudo a2ensite nlab-tarefas.conf
sudo apache2ctl configtest
sudo systemctl restart apache2
```

**O que faz**: activa o VirtualHost, valida toda a configuração do Apache antes de aplicar e reinicia o serviço.

**Resultado esperado**: `Syntax OK` no `apache2ctl configtest`.

---

## 13. Execução, Verificação e Testes

### 13.1. Limpar e actualizar caches do Laravel

```bash
cd "$PROJECT_DIR/n-lab"
php artisan config:clear
php artisan cache:clear
php artisan route:list
```

**Resultado esperado**: listagem das rotas `tarefas.index`, `tarefas.create`, `tarefas.store`, `tarefas.show`, `tarefas.edit`, `tarefas.update`, `tarefas.destroy`, `tarefas.concluir` e `estado.servicos`.

### 13.2. Verificar ligação ao MySQL

```bash
cd "$PROJECT_DIR/n-lab"
php artisan migrate:status
mysql -h 127.0.0.1 -u laravel -psecret -e "USE nlab_tarefas; SHOW TABLES;"
```

**Resultado esperado**: a migração `2025_01_01_000001_create_tarefas_table` deve aparecer como `Ran` e a tabela `tarefas` deve existir.

### 13.3. Verificar ligação ao Redis

```bash
# 1. Teste directo ao servidor Redis
redis-cli ping
# Saída esperada: PONG

# 2. Teste através do PHP (extensão phpredis)
php -r '$r = new Redis(); $r->connect("127.0.0.1", 6379); echo $r->ping() . PHP_EOL;'
# Saída esperada: 1 ou +PONG

# 3. Validar permissões de leitura do .env pelo Apache e ACL partilhada
cd "$PROJECT_DIR/n-lab"
sudo -u www-data test -r .env \
  && echo "APACHE OK" \
  || echo "APACHE SEM ACESSO"

getfacl .env

# 4. Teste integrado via Apache -> Laravel -> MySQL + Redis
curl -i http://localhost:8080/estado-servicos
# Saída esperada: HTTP 200 e {"mysql":"ok","redis":"PONG","cache_redis":"ok"}
```

> **Nota sobre testes CLI vs. Apache**: comandos CLI como `php artisan migrate:status` são executados com o seu utilizador de terminal, pelo que o seu sucesso **não** garante, por si só, que o Apache (`www-data`) consiga ler o `.env` ou atravessar os directórios pai. Valide sempre também através do `sudo -u www-data test -r .env` e do pedido HTTP via `curl -i http://localhost:8080/estado-servicos`.

### 13.4. Testar a aplicação no navegador

Abra **`http://localhost:8080`** no navegador e execute os seguintes testes:

1. **Estado inicial vazio**: confirme que os contadores apresentam `Total de tarefas: 0`, `Pendentes: 0`, `Concluídas: 0` e a mensagem *"Nenhuma tarefa encontrada. Crie a sua primeira tarefa."*
2. **Criar tarefa**: clique em **Nova tarefa**, preencha título, descrição, prioridade e data limite, e clique em **Guardar**. Confirme a notificação de sucesso e o incremento dos contadores.
3. **Listar e ver detalhes**: clique no título ou em **Ver** para abrir os detalhes reais carregados do MySQL.
4. **Concluir / Reabrir**: alterne o estado da tarefa entre **Pendente** e **Concluída** e confirme a actualização dos contadores.
5. **Editar tarefa**: clique em **Editar**, altere o título ou prioridade e clique em **Guardar**.
6. **Pesquisar e filtrar**: teste o campo **Pesquisar** e os filtros de estado e prioridade.
7. **Eliminar tarefa**: clique em **Eliminar**, confirme no modal e verifique que o registo desaparece da lista e os contadores diminuem.

### 13.5. Confirmar que os registos foram realmente gravados no MySQL

```bash
mysql -h 127.0.0.1 -u laravel -psecret -e "USE nlab_tarefas; SELECT id, titulo, prioridade, concluida, data_limite, created_at FROM tarefas;"
```

**Resultado esperado**: exactamente as tarefas que criou através da interface web.

### 13.6. Gerir (iniciar e parar) os serviços

```bash
# Parar os serviços do ambiente tradicional
sudo systemctl stop apache2 mysql redis-server

# Iniciar novamente
sudo systemctl start mysql redis-server apache2

# Reiniciar apenas o Apache após alterações no VirtualHost ou PHP
sudo systemctl restart apache2
```

> **Persistência**: ao parar e reiniciar o serviço `mysql`, todos os registos permanecem guardados em `/var/lib/mysql/nlab_tarefas/` no disco local.

---

## 14. Resolução de Problemas Comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| `403 Forbidden` ao abrir `http://localhost:8080` | Apache sem permissão de travessia em `/home/vasconcelos` ou `Require all granted` em falta | Aplique as ACLs de travessia `setfacl -m u:www-data:--x` nos directórios pai (ver subsecção **Correcção de permissões de acesso ao projecto com ACL** abaixo) e confirme `apache2ctl configtest` |
| `404 Not Found` em `/tarefas/create` | Módulo `rewrite` desactivado ou `AllowOverride All` ausente | Execute `sudo a2enmod rewrite && sudo systemctl restart apache2` e reveja o VirtualHost |
| `500 Internal Server Error` ou tela branca | Falta de permissão em `storage/`, `.env` ilegível pelo Apache ou `APP_KEY` vazia | Corrija permissões (secção 11.8), verifique `APP_KEY` (secção 11.5 — não gere nova chave se já existir uma válida) e leia `storage/logs/laravel.log` e `/var/log/apache2/nlab_tarefas_error.log` |
| `No application encryption key has been specified` | `APP_KEY` vazia/ausente, Apache (`www-data`) sem leitura do `.env` ou falta de travessia nos directórios pai | Execute os comandos de diagnóstico da subsecção **Erro `No application encryption key has been specified`** abaixo antes de alterar a chave |
| `SQLSTATE[HY000] [2002] Connection refused` | MySQL parado ou `DB_HOST` ainda definido como `mysql_db` | Confirme `sudo systemctl status mysql` e defina `DB_HOST=127.0.0.1` em `n-lab/.env` |
| `SQLSTATE[HY000] [1045] Access denied for user 'laravel'` | Utilizador MySQL não criado ou palavra-passe diferente | Repita a secção 10 e teste com `mysql -h 127.0.0.1 -u laravel -psecret` |
| `Connection refused [tcp://127.0.0.1:6379]` ou erro de sessão | Redis parado ou `REDIS_HOST` ainda definido como `redis` | Confirme `sudo systemctl status redis-server`, teste `redis-cli ping` e defina `REDIS_HOST=127.0.0.1` em `n-lab/.env` |
| `Class "Redis" not found` | Extensão `php8.3-redis` não instalada/activada no Apache | Execute `sudo apt install -y php8.3-redis && sudo phpenmod redis && sudo systemctl restart apache2` |
| `Vite manifest not found` | Faltam os activos compilados em `n-lab/public/build/` | Entre em `n-lab/` e execute `npm install && npm run build` |
| Porta `8080`, `3306` ou `6379` já em uso | Containers Docker ainda em execução | Execute `docker compose down` (sem `-v`) na pasta `projeto-docker-compose/` ou verifique com `sudo ss -tulpn \| grep -E ':(8080\|3306\|6379)'` |

### Erro `No application encryption key has been specified`

Este erro pode ocorrer pelos seguintes motivos:
- `APP_KEY` vazia ou ausente no ficheiro `.env`.
- Utilizador do Apache (`www-data`) sem permissão de leitura sobre o `.env`.
- Problemas de permissões de travessia nos directórios pai até `n-lab/`.

Execute os comandos de diagnóstico abaixo a partir de `$PROJECT_DIR/n-lab`:

```bash
grep '^APP_KEY=' .env

sudo -u www-data test -r .env \
  && echo "APACHE CONSEGUE LER .env" \
  || echo "APACHE NÃO CONSEGUE LER .env"

getfacl .env
```

> **Importante**: **não** execute `php artisan key:generate` se `grep '^APP_KEY=' .env` mostrar que já existe uma chave válida configurada. Nesse caso, corrija apenas as permissões do `.env` (secção 11.8) e das ACLs dos directórios pai (subsecção abaixo).

### Correcção de permissões de acesso ao projecto com ACL

**Problema observado**

- O Apache executa sob o utilizador `www-data`.
- O projecto Laravel encontra-se em `/home/vasconcelos/develop/projeto-docker-compose/projeto-docker-compose/n-lab`.
- O directório `/home/vasconcelos` apresentava permissões `drwxr-x---`, impedindo o utilizador `www-data` de o atravessar.
- O Apache devolveu `403 Forbidden` ao aceder a `http://localhost:8080/estado-servicos`.
- A configuração do VirtualHost era sintacticamente válida e o `DocumentRoot` apontava para `n-lab/public`.
- O utilitário `setfacl` já estava instalado em `/usr/bin/setfacl`.

**Procedimento de correcção**

Primeiro, confirme a disponibilidade do utilitário `setfacl`:

```bash
which setfacl
```

De seguida, conceda ao utilizador `www-data` apenas permissão de travessia (`--x`) nos directórios pai até ao projecto:

```bash
sudo setfacl -m u:www-data:--x /home/vasconcelos

sudo setfacl -m u:www-data:--x /home/vasconcelos/develop

sudo setfacl -m u:www-data:--x /home/vasconcelos/develop/projeto-docker-compose

sudo setfacl -m u:www-data:--x /home/vasconcelos/develop/projeto-docker-compose/projeto-docker-compose
```

Estas entradas ACL permitem que o Apache atravesse os directórios pai para alcançar `n-lab/public`, sem conceder permissão geral de listagem do conteúdo desses directórios.

Em seguida, conceda permissões de leitura e travessia à pasta pública do Laravel:

```bash
sudo setfacl -R -m u:www-data:r-X "$PROJECT_DIR/n-lab/public"
```

A permissão `r-X` concede leitura e travessia em directórios, aplicando permissão de execução apenas aos ficheiros que já sejam executáveis.

*(Não utilize `chmod 777` nem alargue permissões globais fora do necessário.)*

**Comandos de validação**

```bash
sudo apache2ctl configtest
sudo systemctl restart apache2

curl -i http://localhost:8080/estado-servicos
```

Verifique também o caminho completo e as permissões herdadas até ao ponto de entrada do Laravel:

```bash
namei -l "$PROJECT_DIR/n-lab/public/index.php"
```

**Resultado esperado**: o Apache consegue atravessar todos os directórios pai, ler o ficheiro `n-lab/public/index.php`, e o pedido HTTP a `http://localhost:8080/estado-servicos` deixa de devolver `403 Forbidden`.

---

## 15. Comparação: Ambiente Tradicional vs. Docker Compose

| Critério de Comparação | Ambiente Tradicional (Ubuntu Linux) | Ambiente Docker Compose (`docker-compose.yml`) |
|---|---|---|
| **Instalação inicial** | Manual: múltiplos comandos `apt`, PPAs (`ondrej/php`, NodeSource, Redis), SQL e VirtualHost | Automatizada: `docker compose up -d --build` |
| **Tempo de preparação** | Maior (dependência de downloads, configuração de serviços e permissões no anfitrião) | Reduzido e previsível após o primeiro build |
| **Reprodutibilidade** | Baixa a média (varia entre versões do Ubuntu, pacotes locais e bibliotecas do anfitrião) | Elevada (versões fixas em Dockerfiles e imagens) |
| **Isolamento** | Baixo (PHP, Apache, MySQL, Redis e Node.js partilham o mesmo sistema operativo) | Alto (cada serviço corre no seu próprio container na rede `app-network`) |
| **Conflitos de versão** | Frequentes quando existem vários projectos com versões diferentes de PHP ou Node.js | Praticamente eliminados |
| **Consumo de recursos** | Menor overhead de memória/CPU (execução nativa no kernel sem camada de daemon/virtualização) | Ligeiramente superior (processos isolados, rede virtual e volume Docker) |
| **Servidor web** | Apache 2.4 com `libapache2-mod-php8.3` | Nginx 1.27 (`nginx-server`) + PHP 8.3-FPM (`php-env`) + proxy `node.conf` |
| **Base de dados e persistência** | MySQL 8.0 nativo em `/var/lib/mysql/` | MySQL 8.0 (`mysql-db`) com volume `mysql-data` ligado a `docker/mysql/dados/` |
| **Administração MySQL** | Apenas CLI (`mysql`) ou instalação manual extra de ferramenta gráfica | `phpmyadmin` pré-configurado em `http://localhost:8082` |
| **Redis** | `redis-server` nativo (`127.0.0.1:6379`, AOF activado manualmente) | `redis31` (`redis:7.2-alpine`, `--appendonly yes` automático) |
| **Frontend (Vite / Node 22)** | Instalado no anfitrião via NodeSource; `npm run build` ou `npm run dev` manual | Container `node-dev` isolado com Vite HMR em `5173` / proxy `8081` |
| **Portabilidade entre máquinas** | Requer repetir todo o guia em cada computador | Basta copiar o projecto e executar Docker Compose |
| **Manutenção e remoção** | Desinstalar/reverter cada serviço e ficheiro de configuração manualmente | `docker compose down` pára e remove containers mantendo os dados |

---

## 16. Gestão e Alternância dos Serviços do Ambiente Tradicional

Estes procedimentos evitam conflitos nas portas `8080`, `3306` e `6379` ao alternar entre o ambiente tradicional no anfitrião Ubuntu e o ambiente Docker Compose.

**Parar o ambiente tradicional antes de iniciar Docker Compose:**

```bash
sudo systemctl stop apache2
sudo systemctl stop mysql
sudo systemctl stop redis-server

sudo systemctl is-active apache2 mysql redis-server
```

**Resultado esperado**: `inactive` nos três serviços.

**Iniciar novamente o ambiente tradicional:**

```bash
sudo systemctl start mysql
sudo systemctl start redis-server
sudo systemctl start apache2
```

> **Aviso de segurança de dados**: ao parar o ambiente Docker antes de voltar ao ambiente tradicional, utilize `docker compose down` **sem** a opção `-v`. **Não utilize `docker compose down -v`**, pois isso pode eliminar volumes de dados persistentes.
