# Projeto Docker Compose — N-Lab (Gestor de Tarefas)

Este projecto segue a estrutura da **Figura 17 da monografia** (*"Estrutura do Projeto Docker Compose"*). Usa **Laravel + Blade** (gestão de tarefas), **MySQL 8.0**, **Redis 7.2**, **Nginx**, **PHP-FPM 8.3**, **Node.js/Vite** e **phpMyAdmin**.

---

## Estrutura de Directórios (Figura 17)

```text
projeto-docker-compose/
│
├── docker-compose.yml
├── README.md
│
├── docker/
│   ├── php/
│   │   ├── Dockerfile
│   │   └── fix-laravel-permissions.sh
│   │
│   ├── nginx/
│   │   ├── Dockerfile
│   │   ├── nginx.conf
│   │   └── node.conf
│   │
│   ├── node/
│   │   └── Dockerfile
│   │
│   └── mysql/
│       └── dados/
│
└── n-lab/
    ├── public/
    ├── routes/
    ├── resources/
    ├── config/
    └── composer.json
```

---

## Serviços e Containers (`app-network`)

| Serviço | Container | Imagem / Build | Porta anfitrião | Função |
|---|---|---|---|---|
| `php-env` | `php-env` | `docker/php/Dockerfile` (PHP 8.3-FPM) | Interna `9000` | Executa Laravel (`n-lab/`) e extensões MySQL/Redis |
| `node` | `node-dev` | `docker/node/Dockerfile` (Node 22 Alpine) | `5173:5173` | Servidor Vite para activos frontend e HMR |
| `nginx` | `nginx-server` | `docker/nginx/Dockerfile` (Nginx 1.27) | `8080:80`, `8081:8081` | Servidor web (`n-lab/public`) e proxy `node.conf` |
| `mysql_db` | `mysql-db` | `mysql:8.0` | `3306:3306` | Base de dados persistida em `docker/mysql/dados/` |
| `phpmyadmin` | `phpmyadmin` | `phpmyadmin/phpmyadmin:5.2` | `8082:80` | Interface web de administração do MySQL |
| `redis` | `redis31` | `redis:7.2-alpine` | `6379:6379` | Cache, sessões e filas da aplicação Laravel |

- **Rede Docker**: `app-network` (driver `bridge`).
- **Volume MySQL**: `mysql-data` (montado em `/var/lib/mysql` e vinculado a `./docker/mysql/dados/`).

---

## Pré-requisitos

- Docker Engine / Docker Desktop com **Docker Compose v2** (`docker compose`).
- Portas locais disponíveis: `8080`, `8081`, `8082`, `5173`, `3306` e `6379`.

---

## Execução Passo a Passo

### 1. Entrar no directório do projecto e validar o Compose

```bash
cd projeto-docker-compose
mkdir -p docker/mysql/dados
docker compose config
```

> **Windows (PowerShell)**: se `${PWD}` falhar em `volumes.mysql-data.driver_opts.device`, coloque o caminho absoluto em `device` ou troque para `./docker/mysql/dados:/var/lib/mysql` no serviço `mysql_db`.

### 2. Construir e iniciar os seis serviços

```bash
docker compose up -d --build
docker compose ps
```

Verifique se `php-env`, `node-dev`, `nginx-server`, `mysql-db`, `phpmyadmin` e `redis31` estão `Up` (`mysql-db` e `redis31` devem aparecer como `healthy`).

### 3. Instalar dependências Laravel e preparar o ambiente

```bash
# Cria o .env local a partir do modelo
cp n-lab/.env.example n-lab/.env

# Instala as dependências PHP do projecto
docker exec -it php-env composer install

# Gera a APP_KEY do Laravel
docker exec -it php-env php artisan key:generate

# Ajusta permissões das pastas onde o Laravel precisa de escrever
docker exec -it php-env /usr/local/bin/fix-laravel-permissions.sh /var/www/html

# Cria as tabelas no MySQL (sem dados de exemplo)
docker exec -it php-env php artisan migrate
```

### 4. Compilar recursos frontend com Vite

O `node-dev` já arranca o Vite na porta `5173` (também acessível em `http://localhost:8081`). Para gerar o build de produção:

```bash
docker exec -it node-dev npm run build
```

---

## URLs de Acesso

| Recurso | URL |
|---|---|
| Aplicação Laravel (Gestor de Tarefas) | `http://localhost:8080` |
| Endpoint de diagnóstico MySQL + Redis | `http://localhost:8080/estado-servicos` |
| Proxy Nginx → Vite / Node.js | `http://localhost:8081` |
| Vite HMR directo | `http://localhost:5173` |
| phpMyAdmin | `http://localhost:8082` |

**Credenciais locais do MySQL**:
- Servidor (no phpMyAdmin): `mysql_db`
- Base de dados: `nlab_tarefas`
- Utilizador: `laravel`
- Palavra-passe: `secret`
- Utilizador `root`: `rootsecret`

---

## Validação

### 1. Verificar árvore de directórios e caminhos

```bash
find . -maxdepth 3 -not -path './n-lab/vendor/*' -not -path './n-lab/node_modules/*'
```

### 2. Validar configuração do Docker Compose e do Nginx

```bash
docker compose config --quiet && echo "Compose OK"
docker exec nginx-server nginx -t
```

### 3. Confirmar os seis containers activos

```bash
docker compose ps
docker network inspect app-network --format '{{range .Containers}}{{.Name}} {{end}}'
docker volume inspect mysql-data
```

### 4. Testar operações CRUD no Gestor de Tarefas

Abra `http://localhost:8080` e teste:
1. **Criar**: clique em *Nova tarefa*, preencha título, descrição, prioridade e data limite.
2. **Listar**: veja se a tarefa aparece na tabela e actualiza os contadores.
3. **Pesquisar e filtrar**: use a pesquisa e os filtros de estado/prioridade.
4. **Concluir**: marque a tarefa como concluída e volte a pendente.
5. **Editar**: clique em *Editar*, mude o título ou prioridade e guarde.
6. **Eliminar**: clique em *Eliminar* e confirme.

### 5. Confirmar persistência dos dados MySQL

```bash
# Confirma que o MySQL gravou os ficheiros no anfitrião
ls -la docker/mysql/dados/

# Derruba e volta a subir os containers para testar a persistência
docker compose down
docker compose up -d

# Confirma que as tarefas continuam na base de dados
docker exec mysql-db mysql -ularavel -psecret -e "USE nlab_tarefas; SELECT id, titulo, prioridade, concluida FROM tarefas;"
```

### 6. Verificar comunicação com Redis

```bash
# Verifica se o Redis responde
docker exec redis31 redis-cli ping
# Esperado: PONG

# Testa a ligação ao Redis a partir do PHP (phpredis)
docker exec php-env php -r '$r = new Redis(); $r->connect("redis", 6379); echo $r->ping() . PHP_EOL;'

# Testa a integração completa (Nginx, PHP, MySQL e Redis)
curl -s http://localhost:8080/estado-servicos
# Esperado: {"mysql":"ok","redis":"PONG","cache_redis":"ok"}
```

### 7. Parar o ambiente

```bash
docker compose down
```

Os dados do MySQL ficam em `docker/mysql/dados/` e não são apagados por `docker compose down`.
