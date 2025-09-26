# TagMe Backend

Sistema backend para gerenciamento de produtos desenvolvido com NestJS, TypeORM, MongoDB e cache com Redis. Inclui upload de imagens para MinIO, sistema de logs com Winston, documentação automática com Swagger, monitoramento com Prometheus e Grafana.

## Tecnologias Utilizadas

- **NestJS** - Framework Node.js para construção de aplicações escaláveis
- **TypeORM** - ORM para TypeScript e JavaScript
- **MongoDB** - Banco de dados NoSQL orientado a documentos
- **Redis** - Sistema de cache em memória
- **MinIO** - Armazenamento de objetos compatível com S3
- **Winston** - Biblioteca de logging
- **Swagger** - Documentação automática da API
- **Prometheus** - Sistema de monitoramento e alertas
- **Grafana** - Plataforma de visualização e monitoramento
- **Docker** - Containerização da aplicação

## Funcionalidades

### Gerenciamento de Produtos
- **Criação**: Cadastrar novos produtos com título, descrição e imagem
- **Listagem**: Listar produtos com paginação e cache otimizado
- **Busca**: Encontrar produtos específicos por ID
- **Atualização**: Modificar produtos existentes com nova imagem
- **Exclusão**: Remover produtos do sistema

### Sistema de Cache
- Cache automático com Redis para otimização de performance
- Controle de idempotência em operações sensíveis
- Invalidação inteligente de cache em atualizações

### Upload de Imagens
- Upload seguro de imagens para MinIO
- Validação de tipos de arquivo (JPEG, PNG, GIF, WebP)
- Limitação de tamanho máximo (5MB)
- URLs públicas para acesso às imagens

### Logs e Monitoramento
- Sistema de logs estruturado com Winston
- Métricas customizadas com Prometheus
- Dashboards pré-configurados no Grafana
- Interceptadores para logging automático de requisições

### Validação e Documentação
- Validação robusta de dados com DTOs e class-validator
- Documentação interativa da API com Swagger
- Tratamento global de erros com filtros personalizados

## Estrutura do Projeto

```
src/
├── common/                   # Componentes compartilhados
│   ├── filters/              # Filtros globais de exceção
│   └── interceptors/         # Interceptadores de logs e métricas
├── config/                   # Configurações da aplicação
│   ├── app.config.ts         # Configurações gerais
│   ├── database.config.ts    # Configuração do MongoDB
│   ├── logger.config.ts      # Configuração do Winston
│   ├── minio.config.ts       # Configuração do MinIO
│   ├── minio.service.ts      # Serviço do MinIO
│   ├── metrics.service.ts    # Serviço de métricas
│   └── redis.config.ts       # Configuração do Redis
├── metrics/                  # Módulo de métricas
│   ├── metrics.controller.ts # Controller de métricas
│   └── metrics.module.ts     # Módulo de métricas
├── modules/
│   └── items/                # Módulo de produtos
│       ├── dto/              # Data Transfer Objects
│       ├── entities/         # Entidades do banco
│       ├── services/         # Lógica de negócio
│       ├── items.controller.ts # Controller de produtos
│       └── items.module.ts   # Módulo de produtos
├── app.module.ts             # Módulo principal
└── main.ts                   # Ponto de entrada da aplicação
```

## Configuração do Ambiente

### Variáveis de Ambiente

Crie um arquivo `.env` baseado no `.env.exemplo`:

```env
# Database
DATABASE_URL=mongodb://localhost:27017/tagme

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# MinIO
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET_NAME=tagme-images

# App
PORT=3000
NODE_ENV=development

# Prometheus
PROMETHEUS_PORT=9090
```

## Executando com Docker

### Pré-requisitos
- Docker
- Docker Compose

### Subindo todos os serviços

1. **Construir e executar todos os serviços:**
```bash
docker-compose up --build
```

2. **Executar em segundo plano:**
```bash
docker-compose up -d --build
```

### Serviços Disponíveis

Após executar o `docker-compose up`, os seguintes serviços estarão disponíveis:

| Serviço | Porta | Acesso |
|---------|-------|---------|
| API Principal | 3000 | http://localhost:3000 |
| Documentação Swagger | 3000 | http://localhost:3000/api/docs |
| MongoDB | 27017 | mongodb://localhost:27017 |
| Redis | 6379 | localhost:6379 |
| MinIO | 9000 | http://localhost:9000 |
| MinIO Console | 9001 | http://localhost:9001 |
| Prometheus | 9090 | http://localhost:9090 |
| Grafana | 3001 | http://localhost:3001 |

### Credenciais Padrão

- **MinIO**: `minioadmin` / `minioadmin`
- **Grafana**: `admin` / `admin`

## Executando Localmente (Desenvolvimento)

### Pré-requisitos
- Node.js 18+
- MongoDB
- Redis
- MinIO

### Instalação

1. **Instalar dependências:**
```bash
npm install
```

2. **Configurar variáveis de ambiente:**
```bash
cp .env.exemplo .env
# Editar o arquivo .env com suas configurações
```

3. **Executar em modo de desenvolvimento:**
```bash
npm run start:dev
```

4. **Executar testes:**
```bash
npm run test
```

5. **Build para produção:**
```bash
npm run build
```

## Endpoints da API

### Produtos

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/items` | Listar produtos com paginação |
| GET | `/items/:id` | Buscar produto por ID |
| POST | `/items` | Criar novo produto |
| PATCH | `/items/:id` | Atualizar produto |
| DELETE | `/items/:id` | Remover produto |

### Monitoramento

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/metrics` | Métricas do Prometheus |
| GET | `/api/docs` | Documentação Swagger |

### Exemplo de Uso

**Criar um produto:**
```bash
curl -X POST "http://localhost:3000/items" \
  -F "titulo=Produto Teste" \
  -F "descricao=Descrição do produto teste" \
  -F "image=@imagem.jpg"
```

**Listar produtos:**
```bash
curl "http://localhost:3000/items?page=1&limit=10"
```

## Monitoramento e Logs

### Prometheus
- Coleta métricas da aplicação automaticamente
- Endpoint: `/metrics`
- Configuração: `prometheus.yml`

### Grafana
- Dashboards pré-configurados para visualizar métricas
- Datasource conectado ao Prometheus
- Login padrão: admin/admin

### Logs
- Sistema de logs estruturado com Winston
- Logs salvos em `./logs/`
- Diferentes níveis de log (error, warn, info, debug)

## Testes

O projeto inclui testes unitários para as principais funcionalidades:

```bash
# Executar todos os testes
npm run test

# Executar testes em modo watch
npm run test:watch

# Executar testes com coverage
npm run test:cov

# Executar testes e2e
npm run test:e2e
```



## Desenvolvimento

### Scripts Disponíveis

```bash
# Desenvolvimento
npm run start:dev      # Inicia com hot reload
npm run start:debug    # Inicia com debug

# Build
npm run build          # Build de produção
npm run start:prod     # Inicia versão de produção

# Qualidade de código
npm run lint           # Executa ESLint
npm run format         # Formata código com Prettier

# Testes
npm run test           # Testes unitários
npm run test:watch     # Testes em modo watch
npm run test:cov       # Coverage dos testes
```
