# Privacidade e atendimento no Baxter Braids

## Escopo da versão

A vitrine usa o catálogo local. A API da Vercel testa a conexão com o Neon. O Worker da Cloudflare executa o provador e tem publicação separada. A confirmação de horário ocorre pelo WhatsApp. A revisão abaixo cobre o código da aplicação.

| Área | Situação | Evidência e critério de revisão |
| --- | --- | --- |
| Avisos e canais | Verificado | O rodapé oferece privacidade, termos, cookies e cancelamento em todas as rotas. Marca, WhatsApp e Instagram são os contatos autorizados. |
| Identificação comercial | Pendente | Validar a identificação do fornecedor e o endereço exigíveis para a oferta antes de ampliar a contratação digital. Conferir os dados com a responsável e revisar o rodapé em tela pequena. |
| Favoritos | Verificado | A primeira seleção fica em memória. O navegador registra a escolha, sua data e versão. A recusa remove os favoritos persistidos. A revogação em /cookies preserva dados alheios ao recurso. |
| Rastreamento | Não aplicável à versão atual | Não há integração de publicidade, pixel ou analytics no código. As fontes são locais. Reavaliar antes de habilitar novos scripts, inclusive integrações da hospedagem. |
| Fotos | Verificado no código | A escolha vale para a foto aberta. A troca reinicia o aceite. O Worker verifica a versão do aviso antes de ler a imagem. A versão declarada pelo cliente não comprova identidade. Não há trilha individual permanente de consentimento. |
| Tratamento externo | Pendente | Conferir com a responsável as regras para menores, transferências internacionais, retenção de mensagens e registros de infraestrutura, comprovação do consentimento e atendimento aos pedidos de exclusão. Validar os contratos dos operadores e ensaiar uma solicitação sem dados reais. |
| Reserva e cancelamento | Verificado | A revisão não grava as observações no histórico do React Router. Abrir o WhatsApp leva o texto na URL externa. Conferir o destinatário e revisar o resumo sem enviar a mensagem. A FAQ explica como cancelar e pedir reembolso. |
| Recorrência | Não aplicável | O site não possui checkout, assinatura ou renovação automática. Confirmar condições de pagamentos externos diretamente no atendimento. |
| Isolamento de dados por pessoa | Não aplicável ao endpoint público atual | A única consulta SQL é fixa, somente leitura, sem parâmetros do visitante. Lê um ID de serviço e retorna apenas o estado da conexão. Não há API de leitura ou escrita de clientes, fotos ou reservas. |
| Privilégios do banco | Pendente | Confirmar que a credencial de produção tem somente os privilégios necessários. Uma transação de leitura não restringe a credencial. Antes de publicar dados privados, definir autorização no servidor e políticas por linha (RLS) e testar com duas contas e o papel real da aplicação em ambiente isolado. Verificar leitura e alteração cruzadas negadas. |

## Validação e publicação

1. Executar `node --experimental-strip-types --test scripts/catalog.test.mjs scripts/privacy.test.mjs` e `npm run build`.
2. Em um perfil limpo, abrir um modelo, favoritar e conferir em Armazenamento que não há favorito persistido. Escolher “Só nesta visita” e recarregar. Depois autorizar em /cookies, favoritar e recarregar. Revogar e conferir a remoção das chaves de favoritos.
3. No provador, usar imagem sintética e interceptar o POST durante testes. Exigir caixa desmarcada a cada troca, nenhum envio antes de autorizar e remoção da prévia ao fechar. Verificar a ausência de conteúdo de imagem em logs e armazenamento da aplicação.
4. Conferir o build publicado na Vercel e /api/health. Na primeira atualização do contrato do provador, publicar o Worker depois do site. Em caso de falha, voltar às versões compatíveis das duas implantações, preservando a exigência de autorização ou suspendendo o provador até corrigir. A versão não exige alteração do esquema SQL.

## Referências para revisão

Consultar a [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm), o [guia da ANPD sobre cookies](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_orientativo_cookies_e_protecao_de_dados_pessoais), o [Decreto do comércio eletrônico](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm), o [CDC](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm#art49) e as [condições do Workers AI](https://developers.cloudflare.com/workers-ai/platform/data-usage/). A análise técnica não certifica conformidade jurídica.
