<h1 align="center">💈 BaxterBraids</h1>

<p align="center">
  <strong>Landing Page estratégica para profissionalização, divulgação e atração de clientes para serviços de tranças.</strong>
</p>

---

## 📖 Descrição do Projeto

Este projeto consiste no desenvolvimento de uma Landing Page moderna, responsiva e de alta conversão para a marca **Baxter Braids**. A aplicação foi projetada para valorizar a arte do trançado profissional, apresentar o portfólio de serviços, otimizar o fluxo de atendimento e facilitar o contato com potenciais clientes.

A interface está sendo desenvolvida com foco em **experiência do usuário (UX)**, aplicando design visual premium (Dark Mode elegante, tons terrosos, tipografia refinada e micro-animações) e acessibilidade em múltiplos dispositivos.

---

## 🎯 Objetivos Principais

*   **Aumentar a visibilidade:** Estabelecer um ponto de contato centralizado que transmita confiança, higiene e alto profissionalismo.
*   **Otimizar a conversão:** Simplificar o processo de orçamento e agendamento.
*   **Educar o cliente:** Minimizar o esforço operacional da profissional fornecendo orientações de cuidados e durabilidade diretamente na página.

---

## 🔍 Diagnóstico e Problemas Resolvidos

A página foi planejada para mitigar diretamente as dores da profissional no dia a dia:

| Ponto de Dor Identificado | Solução na Landing Page | Impacto no Negócio |
| :--- | :--- | :--- |
| **Excesso de perguntas repetitivas** | Seção interativa de Cuidados e FAQ detalhado. | Redução da sobrecarga de mensagens básicas no WhatsApp. |
| **Desistência no momento do preço** | Tabela de preços transparente acompanhada de valor agregado. | Filtro natural de leads e leads mais qualificados. |
| **Dúvidas sobre durabilidade e cuidados** | Guia interativo Pré e Pós-trança. | Aumento da segurança do cliente antes de agendar. |

---

## 👥 Público-Alvo

Mulheres e homens interessados em tranças e estética capilar que buscam:
*   Estilo, identidade visual marcante e personalização.
*   Praticidade no cuidado diário do cabelo.
*   Transparência em relação ao investimento necessário e à manutenção do visual.

---

## 🚀 Requisitos e Funcionalidades da Página

1.  **Catálogo de Estilos Interativo:** Galeria de modelos categorizados (Feminino, Masculino, Todos) com imagens reais e detalhes de cada estilo.
2.  **Guia de Cuidados (Pré e Pós-trança):** Abas interativas detalhando como preparar o cabelo e como mantê-lo após o serviço.
3.  **FAQ Estratégico:** Acordeão de perguntas frequentes sobre durabilidade, tipos de fibra e prazos.
4.  **Tabela de Preços e Estimativas:** Seção transparente apresentando a base de preços dos serviços principais.
5.  **Assistente de Agendamento Inteligente (Modal):** Formulário interativo onde o cliente escolhe o estilo, comprimento e sugere datas, gerando uma mensagem pré-formatada para enviar diretamente no WhatsApp da profissional.

---

## 📊 Indicadores de Sucesso (KPIs)

*   Redução no tempo gasto respondendo dúvidas elementares em canais de atendimento.
*   Taxa de cliques (CTR) nos botões de conversão e início de agendamento.
*   Aumento no volume de solicitações de orçamentos qualificadas.

---

## 🛠️ Tecnologias Utilizadas

*   **HTML5** (Semântico e estruturado)
*   **CSS3** (Estilização Vanilla com variáveis, HSL, Glassmorphism e animações)
*   **JavaScript** (Interatividade e lógica do assistente de agendamento)

---

## 👥 Equipe do Projeto

*   Lidian
*   Luiz
*   Jhonata

---

🚧 *Projeto em Desenvolvimento*

---

## Painel em produção

Acesse `/admin` no domínio de produção. A interface envia solicitações à função `/api/panel?route=...`. O servidor verifica sessão e papel de administrador antes de liberar catálogo, agenda, configurações, mensagens e fotos. Não há cadastro público. Em produção, o site e o painel consultam os mesmos serviços do Neon. A função pública `GET /api/catalog` retorna somente modelos ativos e não arquivados. O provador e a solicitação pelo WhatsApp continuam independentes da agenda administrativa. O painel não importa pedidos do WhatsApp.

Na Vercel configure apenas no servidor `APP_ORIGIN` (origem HTTPS exata), `BETTER_AUTH_SECRET` e `PANEL_DATABASE_URL` (credencial de execução independente de `DATABASE_URL`, sem permissão de promover usuários). A função de saúde aceita apenas o papel `baxter_health_reader` e o painel na Vercel exige `baxter_panel_runtime`. A recuperação por e-mail requer `SMTP_URL` e `MAIL_FROM`. Mantenha as credenciais locais apenas em arquivos ignorados pelo Git. Não use a senha da demonstração. Antes de usar a agenda, configure os horários e revise os tempos de atendimento no catálogo do painel.

## Painel administrativo em demonstração

O site integrado à agenda de demonstração só fica disponível em desenvolvimento. A demonstração usa tempos de atendimento fictícios e não envia fotos ao provador.

Use Node 24 e execute `npm ci` e `npm run demo`. Abra [o login local](http://127.0.0.1:5174/admin/login) e use o e-mail e a senha aleatória impressos no terminal. O servidor vincula apenas 127.0.0.1 e recusa NODE_ENV=production ou DATABASE_URL no processo. Não exponha a porta por túnel. Use exclusivamente dados fictícios. Pare com Ctrl+C. Reiniciar limpa as fotos, conversas, pedidos, credenciais e edições.

O [site na mesma porta](http://127.0.0.1:5174/) recebe alterações do catálogo ao navegar ou recuperar o foco. Para testar, faça um pedido em /agendar/estilo-1 com data futura em dia útil, por exemplo às 10h. Confira a solicitação pendente no mês correspondente. O link do WhatsApp é opcional e não confirma a reserva. Use o balão do site para conversar e uma janela anônima para testar uma segunda cliente. A conversa depende do cookie desse navegador. O painel consulta atualizações a cada 20 segundos.

No painel, clique na etiqueta de status para ativar ou desativar um modelo. A estrela de destaque é controlada pela opção Destaque ao editar. No calendário, clique novamente no dia para limpar a seleção. O botão + abre o agendamento manual. Fotos de até 5 MB são convertidas em JPEG pelo servidor. O provador só é oferecido para fotos originais com referência conhecida. A geração remota requer a configuração do Worker.

### Testes

- `npm test` testa catálogo, horários, privacidade, a função de saúde simulada e o PostgreSQL em memória.
- `npm run test:panel` inicia uma instância descartável na porta 5186, testa a API e os fluxos no Edge e encerra a instância. Os testes não dependem da senha da porta 5174.
- `npm run test:loading` verifica a contagem de requisições, o cache público, a sessão, falhas de conexão e a recuperação com rede lenta na mesma porta isolada.
- `npm run test:visual` usa a mesma porta isolada. Execute os dois comandos em sequência. O teste salva capturas em `.wrangler/depois`, mede a largura do conteúdo em seis resoluções e executa verificações de acessibilidade com axe-core em 390 e 1440 pixels. Ambos usam Microsoft Edge em modo headless. Defina CHANNEL=chrome para usar Chrome instalado.
- `npm run build` valida os tipos e gera o frontend sem o servidor de demonstração.

### Integração definitiva pendente

Com `VITE_LIVE_CATALOG=true` no build da Vercel, a aba ativa consulta os serviços a cada 30 segundos e também ao recuperar foco ou conexão. Uma falha oferece nova tentativa, sem substituir edições por dados antigos. A demonstração local usa cache temporário da aba.

O site e o painel usam o ID público para manter a ordem do catálogo original, os recortes das fotos, o filtro de cachos e a indicação de preço inicial. Novos modelos entram depois dos originais. Uma troca de foto desativa o provador daquele estilo até a preparação e validação de uma nova referência. O arquivo `src/data.ts` mantém a apresentação original e o modo local. Não reaplique a carga histórica sobre o catálogo de produção.

As respostas privadas não são persistidas no navegador pela aplicação. O painel valida a sessão antes de exibir os dados e consulta o estado a cada 20 segundos com a aba visível. Uma resposta 401 ou 403 remove o conteúdo protegido. O chat público aberto atualiza a cada 8 segundos. As leituras simultâneas do mesmo recurso compartilham uma requisição.

No modo local, o cliente usa a API em memória de server/demo.mjs na mesma origem. Nunca publique o servidor de demonstração. A API de produção fica em api/panel.js.

A flag `VITE_PANEL_ENABLED=true` só é considerada no desenvolvimento. Não configure a flag na Vercel. A demonstração não envia e-mails, não acessa o Neon e não envia mensagens ao WhatsApp automaticamente.

## Deploy na Vercel

Para a camada PostgreSQL em desenvolvimento, consulte [NeonDB, migrations e provisionamento](docs/NEON_DATABASE.md). Use Node 24, `npm ci`, `npm test` e `npm run build`. A publicação estática abaixo cobre somente o frontend.

O projeto está configurado como uma SPA Vite. O arquivo `vercel.json` define o build, a pasta de saída e o fallback necessário para que rotas como `/catalogo`, `/estilo/:id` e `/agendar/:id` funcionem quando abertas diretamente.

1. Envie o repositório para o GitHub.
2. Na Vercel, selecione **Add New → Project** e importe o repositório.
3. Mantenha o preset **Vite**. As configurações já estão no `vercel.json`:
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Em **Settings → Environment Variables**, crie:
   - Nome: `VITE_WHATSAPP_NUMBER`
   - Valor: número completo com DDI e DDD, somente algarismos. Exemplo: `5511999999999`
   - Ambientes: Production, Preview e Development
5. Faça o deploy. Se alterar a variável depois, execute um novo deploy para ela entrar no bundle.

O número do WhatsApp é público por natureza e será incluído no JavaScript enviado ao navegador. Não coloque senhas, tokens ou outras credenciais em variáveis iniciadas por `VITE_`.

## Testar o provador generativo

Com o Worker conectado, o botão **Experimentar na minha foto** aparece nas páginas de todos os modelos do catálogo. Cada simulação é gerada pelo FLUX.2 Klein 4B usando a foto enviada pela pessoa e a referência do modelo selecionado.

Para gerar com sua selfie localmente, use Node.js 22.12 ou superior e uma conta Cloudflare no plano **Workers Free**.

```sh
npm ci
npx --yes wrangler@4.168.0 login
npm run dev:provador
```

Abra `http://localhost:8787/estilo/estilo-3` e selecione **Experimentar na minha foto**. O comando inicia o Worker local com a conexão remota ao Workers AI.

O build de produção usa `VITE_PROVADOR_API_URL` e `VITE_WHATSAPP_NUMBER` configurados na Vercel. No desenvolvimento copie `.env.example` para `.env.local` e preencha os valores públicos. O site usa `VITE_PROVADOR_API_URL` para se conectar a `/api/provador` do Worker. Essa variável é pública e pode ser sobrescrita na Vercel para trocar o endpoint. No Worker, configure `TRY_ON_ALLOWED_ORIGIN` com a origem exata do site: protocolo e domínio, sem barra final. `wrangler.jsonc` já contém a origem pública atual do BaxterBraids.

Para publicar alterações no Worker ou nas fotos do catálogo, rode `npm run deploy:provador`. Na introdução do consentimento, publique o site primeiro para que a versão nova já envie o sinal esperado pelo Worker. O comando prepara uma referência JPEG de até 511 px para cada modelo a partir da própria foto do catálogo.

Depois de autorizar o uso da foto e clicar em **Gerar simulação grátis**, o navegador reduz a selfie para até 511 px e a envia ao Worker. O Worker seleciona a referência do catálogo e pede a edição à Cloudflare. O Worker exige a versão do aviso de consentimento definida em `src/tryOnCatalog.ts` antes de ler o corpo do pedido. Esse sinal não autentica a pessoa nem substitui um registro auditável. A aplicação não salva as imagens e responde com `Cache-Control: private, no-store`. A saída é limitada a 512 px em cada lado, e cada endereço tem até três tentativas por minuto por localidade do Worker.

Mantenha a conta no plano Free para impedir cobranças por excedente. A cota gratuita é compartilhada pela conta. Quando ela acaba, o provador informa a indisponibilidade e mantém o atalho para agendar. [Cota do Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Política de uso de dados](https://developers.cloudflare.com/workers-ai/platform/data-usage/)
