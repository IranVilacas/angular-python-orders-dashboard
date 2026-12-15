# Guia de entrevista — Angular + Python Orders Dashboard

Projeto de **estudo/portfólio** para praticar Angular + Python (requisitos
comuns em vagas web). Não apresentar como experiência profissional nem como
sistema usado por clientes/empresa.

## Como explicar em 1 minuto

"É um dashboard de pedidos full-stack. O frontend é Angular standalone com
TypeScript: componentes separados (cartões, filtros, tabela, formulário),
um serviço com HttpClient e estado com signals. O backend é Python só com a
biblioteca padrão — `http.server` servindo uma API REST JSON e SQLite
guardando os pedidos. O fluxo de status (pendente → pago → enviado →
entregue) é validado no front para retorno rápido e de novo na API, que é
quem manda. Dinheiro é sempre centavos inteiros. Tem testes nos dois lados
e CI no GitHub Actions."

## Perguntas prováveis (e onde olhar no código)

- **Por que componentes standalone?** É o padrão atual do Angular, sem
  NgModules: cada componente declara seus `imports`. Veja
  `frontend/src/app/pages/dashboard/dashboard.component.ts`.
- **Como o front conversa com a API?** `OrdersService` usa HttpClient com
  caminho relativo `/api`; em dev, o proxy do `ng serve`
  (`src/proxy.conf.json`) encaminha para o Python em `127.0.0.1:8000`.
- **Signals vs. RxJS?** O serviço devolve `Observable` (HttpClient); a
  página guarda o estado em `signal` e deriva lista filtrada/resumo com
  `computed`. Filtro e resumo são funções puras em `core/order-logic.ts`.
- **Por que Python sem framework?** Para rodar em qualquer lugar só com
  Python e entender o HTTP "na mão". Sei que em produção usaria
  FastAPI/Flask/Django — a estrutura (regras / repositório / servidor) já
  separa as responsabilidades para essa troca.
- **Como evita erro de dinheiro com float?** Centavos inteiros no banco,
  na API e no front; formatação `R$` só na exibição (`formatBRL`).
- **E se o usuário pular um status?** A tabela só mostra os próximos status
  válidos (`nextStatuses`) e a API rejeita transição inválida com 400
  (`backend/app/orders.py: validate_status_change`).
- **Testes?** Backend: 22 testes `unittest` (regras + API HTTP real com
  banco temporário). Frontend: lógica pura com 8 testes via Node sem
  instalar nada, mais specs Jasmine do serviço e da tabela para o
  `ng test`. CI roda testes Python, testes de lógica e build do Angular.

## Limitações para falar com honestidade

- Sem login/autenticação, sem paginação, sem deploy — projeto local.
- SQLite e CORS liberado são escolhas de desenvolvimento local.
- Próximos passos que eu faria: autenticação, paginação na lista,
  migrar o backend para FastAPI e publicar com Docker.
