# Angular + Python Orders Dashboard

[Português](#português) · [English](#english)

---

## Português

Dashboard de pedidos full-stack feito como **projeto de estudo/portfólio**
para praticar requisitos comuns de vagas de desenvolvimento web:
**Angular (TypeScript)** no frontend e **Python** no backend, com API REST,
banco **SQLite**, testes automatizados e CI. Os dados de exemplo são
fictícios; não é um sistema em produção nem experiência profissional.

### O que o projeto faz

- Lista pedidos com busca por cliente/produto e filtro por status
- Cartões de resumo: total de pedidos, receita, pendentes e ticket médio
- Cadastro de novo pedido (preço digitado em reais, guardado em centavos)
- Fluxo de status validado nos dois lados:
  `pending → paid → shipped → delivered`, com cancelamento antes do envio
- Exclusão de pedidos e estados de carregamento/erro na interface

### Arquitetura

```text
angular-python-orders-dashboard/
├── backend/                 # Python 3.10+ — somente biblioteca padrão
│   ├── app/
│   │   ├── orders.py        # regras de domínio: validação, transições, resumo
│   │   ├── repository.py    # persistência SQLite (+ dados de exemplo)
│   │   ├── server.py        # API HTTP JSON (http.server)
│   │   └── __main__.py      # python3 -m app
│   └── tests/               # 22 testes (unittest): domínio + API real
├── frontend/                # Angular 19 standalone + TypeScript
│   ├── src/app/
│   │   ├── models/          # tipos compartilhados (Order, OrderStatus…)
│   │   ├── core/            # lógica pura testável (filtro, resumo, formatação)
│   │   ├── services/        # OrdersService (HttpClient)
│   │   ├── components/      # cartões, filtros, tabela e formulário
│   │   └── pages/dashboard/ # página com signals + computed
│   └── tests/               # 8 testes da lógica pura via Node (sem instalar nada)
└── .github/workflows/ci.yml # CI: testes Python, testes de lógica e build Angular
```

### Como rodar

Pré-requisitos: Python 3.10+ e Node.js 20+ (para o frontend).

**1. Backend** (terminal 1) — nada para instalar:

```bash
cd backend
python3 -m app            # http://127.0.0.1:8000  (banco: orders.db)
```

Na primeira execução o banco é criado e populado com 6 pedidos fictícios.
Opções: `--host`, `--port`, `--db` (ou variáveis `HOST`, `PORT`, `ORDERS_DB`).

**2. Frontend** (terminal 2):

```bash
cd frontend
npm install
npm start                 # http://localhost:4200
```

O `ng serve` usa `src/proxy.conf.json` para encaminhar `/api` para o
backend, então o código do frontend não fixa host nem porta da API.

### API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/health` | `{"status": "ok"}` |
| `GET` | `/api/orders?status=paid&q=teclado&sort=created_at&order=desc` | Lista com filtro, busca e ordenação |
| `POST` | `/api/orders` | Cria pedido (201) |
| `GET` | `/api/orders/{id}` | Um pedido |
| `PATCH` | `/api/orders/{id}` | Muda o status: `{"status": "paid"}` |
| `DELETE` | `/api/orders/{id}` | Exclui (204) |
| `GET` | `/api/stats` | Totais do dashboard |

Exemplo de criação (valores sempre em **centavos inteiros**, para não
depender de ponto flutuante com dinheiro):

```bash
curl -X POST http://127.0.0.1:8000/api/orders \
  -H 'Content-Type: application/json' \
  -d '{"customer": "Ana Souza", "product": "Teclado mecânico",
       "quantity": 1, "unit_price_cents": 34990}'
```

Erros voltam como JSON `{"error": "mensagem"}` com status 400/404.

### Testes

```bash
# Backend — 22 testes, sem dependências
cd backend && python3 -m unittest discover -s tests -v

# Lógica pura do frontend — 8 testes, sem npm install (Node 22.6+)
cd frontend && npm run test:logic

# Testes Angular (Jasmine/Karma) e build — exigem npm install
cd frontend && npm test
cd frontend && npm run build
```

### Decisões e limitações

- **Backend sem framework**: `http.server` + `sqlite3` da biblioteca padrão,
  para o projeto rodar em qualquer máquina só com Python. Em produção, o
  passo natural seria FastAPI/Flask ou Django com um banco servidor.
- **Dinheiro em centavos inteiros** no banco, na API e no frontend;
  a formatação `R$ 349,90` acontece só na exibição.
- **Regras duplicadas de propósito**: o frontend valida para dar retorno
  rápido, mas quem manda é a API (transições de status inválidas → 400).
- **Lógica pura separada dos componentes** (`core/order-logic.ts`), testável
  sem navegador; componentes standalone com `signals`/`computed`.
- Sem autenticação, paginação ou deploy: é um projeto local de estudo.
  O CORS liberado (`*`) existe só para desenvolvimento local.

### Licença

MIT — veja [LICENSE](LICENSE).

---

## English

Full-stack orders dashboard built as a **study/portfolio project** to
practice common web-development job requirements: **Angular (TypeScript)**
on the frontend and **Python** on the backend, with a REST API, **SQLite**
storage, automated tests and CI. Sample data is fictitious; this is not a
production system or professional experience.

### What it does

- Lists orders with customer/product search and status filter
- Summary cards: total orders, revenue, pending count and average ticket
- Creates orders (price typed in reais, stored as integer cents)
- Status flow validated on both sides:
  `pending → paid → shipped → delivered`, cancellable before shipping
- Deletes orders; loading and error states in the UI

### How to run

Requirements: Python 3.10+ and Node.js 20+ (frontend).

```bash
# Terminal 1 — backend, nothing to install
cd backend && python3 -m app        # http://127.0.0.1:8000

# Terminal 2 — frontend
cd frontend && npm install && npm start   # http://localhost:4200
```

The Angular dev server proxies `/api` to the backend
(`src/proxy.conf.json`), so the frontend code hard-codes no API host.
On first run the SQLite database is created and seeded with 6 fictitious
orders.

### API

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/health` | `{"status": "ok"}` |
| `GET` | `/api/orders?status=paid&q=teclado&sort=created_at&order=desc` | List with filter, search and sorting |
| `POST` | `/api/orders` | Create order (201) |
| `GET` | `/api/orders/{id}` | One order |
| `PATCH` | `/api/orders/{id}` | Change status: `{"status": "paid"}` |
| `DELETE` | `/api/orders/{id}` | Delete (204) |
| `GET` | `/api/stats` | Dashboard aggregates |

Money is always **integer cents** (`unit_price_cents`, `total_cents`);
errors are JSON `{"error": "message"}` with status 400/404.

### Tests

```bash
cd backend && python3 -m unittest discover -s tests -v   # 22 tests, no deps
cd frontend && npm run test:logic                        # 8 pure-logic tests, no install
cd frontend && npm test                                  # Angular Jasmine/Karma (needs install)
cd frontend && npm run build                             # production build (needs install)
```

### Decisions and limitations

- **Framework-free backend**: standard-library `http.server` + `sqlite3`,
  so it runs anywhere Python does. In production the natural step would be
  FastAPI/Flask or Django with a server database.
- **Integer cents** for money across database, API and frontend; currency
  formatting happens only at display time.
- **Rules mirrored on purpose**: the frontend validates for fast feedback,
  but the API is the source of truth (invalid transitions → 400).
- **Pure logic separated from components** (`core/order-logic.ts`),
  testable without a browser; standalone components with
  `signals`/`computed`.
- No authentication, pagination or deployment: a local study project.
  Permissive CORS (`*`) exists for local development only.

### License

MIT — see [LICENSE](LICENSE).

---
<!-- marca-iran-vilacas -->
### ✦ Marca do autor

<p align="center"><img src="https://raw.githubusercontent.com/IranVilacas/IranVilacas/main/assets/marca-iran.jpg" alt="Marca de Iran Vilacas" width="420"></p>

**Iran Vilacas** — Analista de Desenvolvimento Jr. | Sistemas de Informação  
[GitHub](https://github.com/IranVilacas) · [LinkedIn](https://www.linkedin.com/in/iran-vilacas-0ba99320a/) · Rio das Ostras/RJ, Brasil

> Construído com curiosidade, código e persistência. — **Iran Vilacas**
