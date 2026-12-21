# Projeto Docker Compose — N-Lab (Gestor de Tarefas)

Este projecto reproduz rigorosamente a estrutura de directórios e ficheiros apresentada na **Figura 17 da monografia** (*"Estrutura do Projeto Docker Compose"*), demonstrando a arquitectura com uma aplicação **Laravel + Blade** funcional de gestão de tarefas, **MySQL 8.0**, **Redis 7.2**, **Nginx**, **PHP-FPM 8.3**, **Node.js/Vite** e **phpMyAdmin**.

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

> **Nota para Windows (PowerShell)**: caso `${PWD}` não seja resolvido automaticamente na secção `volumes.mysql-data.driver_opts.device`, substitua o valor de `device` pelo caminho absoluto ou utilize o bind mount directo `./docker/mysql/dados:/var/lib/mysql` no serviço `mysql_db`.

### 2. Construir e iniciar os seis serviços

```bash
docker compose up -d --build
docker compose ps
```

Confirme que `php-env`, `node-dev`, `nginx-server`, `mysql-db`, `phpmyadmin` e `redis31` aparecem com estado `Up` (e `healthy` para `mysql-db` e `redis31`).

### 3. Instalar dependências Laravel e preparar o ambiente

```bash
# Copiar ficheiro de variáveis de ambiente
cp n-lab/.env.example n-lab/.env

# Instalar dependências PHP (Composer) dentro do container php-env
docker exec -it php-env composer install

# Gerar chave da aplicação
docker exec -it php-env php artisan key:generate

# Aplicar permissões da aplicação
docker exec -it php-env /usr/local/bin/fix-laravel-permissions.sh /var/www/html

# Criar tabela tarefas na base de dados MySQL (sem dados fictícios)
docker exec -it php-env php artisan migrate
```

### 4. Compilar recursos frontend com Vite

O container `node-dev` inicia automaticamente o servidor de desenvolvimento Vite na porta `5173` (e acessível via proxy Nginx em `http://localhost:8081`). Para gerar a compilação estática de produção:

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

**Credenciais MySQL de demonstração**:
- Servidor (no phpMyAdmin): `mysql_db`
- Base de dados: `nlab_tarefas`
- Utilizador: `laravel`
- Palavra-passe: `secret`
- Utilizador `root`: `rootsecret`

---

## Validação Obrigatória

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

Aceda a `http://localhost:8080` e execute:
1. **Criar**: clique em *Nova tarefa*, preencha título, descrição, prioridade e data limite.
2. **Listar**: confirme a tarefa na tabela principal e nos contadores de resumo.
3. **Pesquisar e filtrar**: utilize o campo de pesquisa e os filtros de estado/prioridade.
4. **Concluir**: clique no botão de verificação da tarefa para alternar entre pendente e concluída.
5. **Editar**: clique em *Editar*, altere o título/prioridade e guarde.
6. **Eliminar**: clique em *Eliminar* e confirme a remoção.

### 5. Confirmar persistência dos dados MySQL

```bash
# Verificar ficheiros físicos criados em docker/mysql/dados/
ls -la docker/mysql/dados/

# Reiniciar todos os containers
docker compose down
docker compose up -d

# Confirmar que os registos permanecem intactos
docker exec mysql-db mysql -ularavel -psecret -e "USE nlab_tarefas; SELECT id, titulo, prioridade, concluida FROM tarefas;"
```

### 6. Verificar comunicação com Redis

```bash
# Teste directo no container redis31
docker exec redis31 redis-cli ping
# Saída esperada: PONG

# Teste a partir do PHP/Laravel (extensão phpredis)
docker exec php-env php -r '$r = new Redis(); $r->connect("redis", 6379); echo $r->ping() . PHP_EOL;'

# Teste HTTP integrado via Nginx -> PHP-FPM -> MySQL + Redis
curl -s http://localhost:8080/estado-servicos
# Saída esperada: {"mysql":"ok","redis":"PONG","cache_redis":"ok"}
```

### 7. Parar o ambiente

```bash
docker compose down
```

Os dados da base de dados MySQL permanecem guardados em `docker/mysql/dados/` e não são removidos por `docker compose down`.
