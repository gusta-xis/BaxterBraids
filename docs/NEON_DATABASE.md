# Baxter Braids no PostgreSQL

O painel de produção usa uma conexão restrita separada da função de saúde. A demonstração local usa dados em memória. O catálogo público lê os serviços ativos do painel quando VITE_LIVE_CATALOG está habilitado. O seed histórico não é a fonte atual de preços ou fotografias.

## Provisionamento

O responsável pela infraestrutura cria um projeto PostgreSQL no Neon e uma branch vazia de desenvolvimento. Em Connect, escolha branch, banco e papel. Use a conexão direta do proprietário para migrations e uma conexão do papel da aplicação para a API. Guarde a URL apenas no servidor. Confira o destino com `SELECT current_database(), current_user;` e confira a branch no console antes de escrever. Não use produção nos testes.

No SQL Editor da branch vazia execute primeiro [schema.sql](../database/schema.sql), depois [seed.sql](../database/seed.sql). Com psql configurado via PGSERVICE ou variáveis PGHOST, PGUSER, PGDATABASE e PGSSLMODE=verify-full e senha solicitada no terminal, a alternativa é

```sh
psql -X -v ON_ERROR_STOP=1 -f database/schema.sql
psql -X -v ON_ERROR_STOP=1 -f database/seed.sql
```

O schema é o retrato integral da versão 1. A migration 001 é equivalente. Execute apenas um dos dois. Em bases existentes consulte `SELECT max(version) FROM migrations`, aplique apenas os arquivos posteriores por ordem numérica em uma branch de teste e verifique os dados antes de solicitar aprovação. Cada migration registra a própria versão na mesma transação. Versione o novo retrato e atualize o teste de equivalência. Preserve backup e valide restauração antes de mudanças destrutivas.

## Modelo entidade-relacionamento

```mermaid
erDiagram
 user ||--o{ session : autentica
 user ||--o{ account : credenciais
 user ||--o| profiles : autoriza
 categories ||--o{ services : classifica
 services ||--o{ bookings : reserva
 clients ||--o{ bookings : solicita
 bookings ||--o| reviews : recebe
 clients ||--o| conversations : possui
 conversations ||--o{ messages : inclui
 profiles o|--o{ messages : responde
 profiles ||--o{ notifications : recebe
 bookings o|--o{ notifications : gera
 messages o|--o{ notifications : gera
 profiles ||--o{ audit : executa
```

- Better Auth gerencia user, account, session e verification (tokens temporários). profiles contém papel, telefone e preferências. Somente o provisionador deve atribuir admin. audit registra ação e alvo sem conteúdo privado.
- settings mantém os contatos comerciais. hours usa domingo 0 até sábado 6. Cadastre faixas separadas para intervalos. blocked fecha datas inteiras. Sem faixas não há vagas.
- services preserva os identificadores e caminhos públicos. photos armazena bytes, sem referência direta por chave estrangeira nesta versão. reference identifica o arquivo preparado pelo Worker. Modelos novos devem ficar sem referência até a inclusão e validação no Worker.
- bookings guarda o retrato do serviço, cliente, notas internas e chave única de requisição. O gatilho calcula o término em minutos e verifica o expediente em America/Sao_Paulo. A exclusão GiST permite horários adjacentes e libera cancelados. reviews admite uma nota por reserva.
- conversations usa hash de segredo por cliente. messages sem autor administrativo são da cliente. notifications aponta para uma mensagem ou reserva por destinatário.
- migrations controla as versões. Restrinja a função da API às operações necessárias nas tabelas e sequências, sem DDL nem escrita em profiles.role. Não compartilhe a credencial do proprietário. Defina retenção e acesso a backups, contatos, fotos e conversas antes do uso real.

## Dados a revisar

O arquivo `database/seed.sql` preserva a carga histórica v1. Os IDs continuam compatíveis, mas há diferenças de preços, imagens e categorias em relação ao site atual. A reaplicação preserva edições. Para revisar uma proposta para uma base vazia, `node --experimental-strip-types scripts/seed.mjs` imprime SQL sem alterar arquivos nem conectar ao banco. A proposta deixa `minutes` nulo até a validação dos tempos de atendimento.

Na carga histórica, as faixas de 2–3h e 4–6h reservam preventivamente 180 e 360 minutos. A duração “até 1 mês e meio” permanece com minutes nulo e impede reservas nos seguintes serviços.

| ID | Modelo |
|---|---|
| estilo-3 | Boxeadora com jumbo |
| estilo-6 | Nagô topo |
| estilo-9 | Knotless com cachos |
| estilo-12 | Big knotless com cachos |
| estilo-15 | Trança rasteira com jumbo |
| estilo-18 | Fulani braids com cachos |

O catálogo atual usa `duration` para a durabilidade do penteado e `minutes` para os minutos de atendimento. Valide os dois valores separadamente antes de habilitar reservas reais.

## Conexão e primeiro acesso

Use Node 24, npm ci e copie .env.example para .env. DATABASE_URL usa o papel baxter_health_reader com apenas SELECT (id) em services. PANEL_DATABASE_URL usa o papel baxter_panel_runtime. BETTER_AUTH_SECRET um segredo aleatório de no mínimo 32 caracteres, APP_ORIGIN a origem exata e SMTP_URL e MAIL_FROM o transporte e remetente para recuperação. Nunca use prefixo VITE_ nesses campos.

Somente no terminal local, use uma conexão de provisionamento em `PROVISION_DATABASE_URL` durante a criação de uma conta. Nunca configure essa variável na Vercel. Remova-a após o uso. Execute `npm run admin:create -- email@example.org "Nome"` em terminal privado. Substitua os argumentos. Digite e confirme a senha no prompt de entrada oculta. Não passe a senha por argumento. Volte ao papel restrito para o servidor. Não versione .env.

## Validação

Rode npm test para PostgreSQL isolado (PGlite), sem acesso ao Neon. Na branch Neon confira `SELECT count(*), count(minutes) FROM services` (18 e 12 na carga inicial), `SELECT version FROM migrations` e após provisionamento `SELECT role,count(*) FROM profiles GROUP BY role`. Teste a criação do administrador apenas em desenvolvimento. A validação remota ainda depende da infraestrutura da equipe.
