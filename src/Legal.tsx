import { useEffect } from 'react';
import { ArrowUpRight, Heart } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import type { Favorites } from './preferences';

export const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '');
export const whatsapp = 'https://wa.me/' + whatsappNumber;
export const instagram = 'https://instagram.com/baxter_braids';

export const pages = {
  privacidade: 'Política de privacidade',
  termos: 'Termos de uso',
  cookies: 'Cookies e preferências',
  cancelamento: 'Cancelamento e reembolso',
};
type Page = keyof typeof pages;

export function LegalLinks() {
  return <nav aria-label="Informações e atendimento" className="legal-links">
    {Object.entries(pages).map(([slug, title]) =>
      <NavLink key={slug} to={'/' + slug}>{title}</NavLink>)}
  </nav>;
}

function Contact({ topic, children }: { topic: string; children: string }) {
  return <a className="button outline" href={whatsappNumber ? whatsapp + '?text=' + encodeURIComponent(topic) : instagram}
    target="_blank" rel="noreferrer">{whatsappNumber ? children : 'Falar pelo Instagram'} <ArrowUpRight size={17} aria-hidden /></a>;
}

function Privacy() {
  return <>
    <p>A Baxter Braids é responsável por este site. Você pode consultar modelos e preços sem criar conta, enviar fotos ou informar seu nome.</p>
    <h2>Ao navegar</h2>
    <p>A Vercel hospeda o site. Para entregar as páginas e proteger o serviço, a infraestrutura recebe dados técnicos, como endereço IP, horário e navegador. A verificação de conexão com o Neon consulta um identificador do catálogo. Ela não envia seus favoritos ou observações ao banco.</p>
    <p>Os <Link to="/cookies">favoritos e as preferências</Link> ficam no navegador. Não usamos essas escolhas para direcionar anúncios.</p>
    <h2 id="provador">Sua foto no provador</h2>
    <p>Quando você abre o provador, consultamos a disponibilidade na Cloudflare. O serviço usa o IP para limitar tentativas. Escolher uma selfie exibe uma prévia local. Só enviamos a foto após sua autorização e o clique em “Gerar simulação grátis”.</p>
    <p>O navegador cria uma cópia JPEG de até 511 pixels no lado maior. A Cloudflare Workers AI processa essa cópia, uma imagem de referência e instruções sobre o estilo escolhido para gerar a simulação. O processamento pode ocorrer fora do Brasil. A <a href="https://developers.cloudflare.com/workers-ai/platform/data-usage/" target="_blank" rel="noreferrer">Cloudflare informa que não usa esse conteúdo para treinar modelos</a>.</p>
    <p>O site não salva a selfie ou o resultado no Neon. Para esse tipo de simulação, a Cloudflare informa que mantém as imagens apenas pelo tempo necessário para processar e entregar a resposta, ressalvadas obrigações legais. Para remover a prévia e retirar a autorização, use “Remover foto” ou feche o provador. Isso interrompe a espera e impede novos envios. Não desfaz o processamento que já chegou ao provedor. Cada nova foto exige nova autorização.</p>
    <h2>Por que usamos esses dados?</h2>
    <p>O provador e a gravação de favoritos dependem do seu consentimento. Respondemos a solicitações de horário para preparar a prestação do serviço a seu pedido. Usamos os dados técnicos necessários à operação e à proteção do site para prevenir abusos.</p>
    <h2>Ao pedir um horário</h2>
    <p>Usamos o modelo, a data, o horário e suas observações para atender ao seu pedido antes da contratação. Ao abrir o WhatsApp, o texto segue no endereço do link e pode permanecer no histórico do navegador. A profissional recebe a mensagem, seu número e os dados de perfil visíveis quando você a envia.</p>
    <p>O site descarta o rascunho quando você sai da revisão. Conversas enviadas ficam no canal de atendimento pelo tempo necessário ao pedido e às obrigações legais. WhatsApp e Instagram têm políticas próprias. Para pedir a exclusão de uma conversa, fale conosco.</p>
    <h2>Seus direitos</h2>
    <p>Você pode pedir confirmação de tratamento, acesso, correção, informações sobre compartilhamento e exclusão dos dados, ou revogar seu consentimento. Algumas informações podem precisar ser mantidas por obrigação legal. Informe apenas o necessário para localizarmos seu pedido.</p>
    <Contact topic="Olá! Quero falar sobre meus dados pessoais.">Falar sobre meus dados</Contact>
  </>;
}

function Terms() {
  return <>
    <p>Use o catálogo para escolher um estilo e solicitar atendimento à Baxter Braids. Você pode pedir um horário sem usar o provador ou salvar favoritos.</p>
    <h2>Valores e horários</h2>
    <p>Os preços estão em reais. “A partir de” indica o valor inicial. Comprimento, volume e material podem alterar o total. Confirme o valor final, os materiais incluídos e o tempo de atendimento com a profissional antes de contratar.</p>
    <p>A duração exibida no catálogo indica quanto o penteado costuma durar. Os horários seguem o fuso de Brasília e são sugestões. A reserva depende da confirmação da profissional pelo WhatsApp.</p>
    <h2>Provador virtual</h2>
    <p>A simulação por inteligência artificial é opcional e gratuita, sujeita à disponibilidade e a limites de uso. Cor, volume e acabamento podem variar no resultado real. Use somente uma foto sua, sem terceiros ou crianças. Se você for menor de idade, converse com seu responsável e peça orientação pelo atendimento antes de usar o provador.</p>
    <p>Consulte <Link to="/privacidade#provador">como usamos sua imagem</Link>. Não envie documentos ou informações de saúde no campo de observações.</p>
    <h2>Pagamento e desistência</h2>
    <p>O site não processa pagamentos, assinaturas ou renovações automáticas. Se já combinou um serviço e precisa mudar os planos, veja <Link to="/cancelamento">como cancelar ou pedir reembolso</Link>.</p>
  </>;
}

function Cancellation() {
  return <>
    <p>Para cancelar ou remarcar, fale com a Baxter Braids pelo canal em que fez a reserva. Informe o modelo e o dia combinado e peça a confirmação do cancelamento ou da nova data.</p>
    <Contact topic="Olá! Quero cancelar ou remarcar um horário.">Cancelar ou remarcar</Contact>
    <h2>Perguntas frequentes</h2>
    <details><summary>Escolhi um horário no site. Já estou com reserva?</summary>
      <p>Não. Se ainda não enviou a mensagem, basta sair da revisão. Se já enviou, avise a profissional no WhatsApp. A escolha no site não gera cobrança.</p></details>
    <details><summary>Como peço reembolso de um valor pago?</summary>
      <p>Informe a data da contratação, o serviço e o valor pago pelo canal de atendimento. Peça o protocolo, a forma e o prazo de devolução. Evite enviar senhas ou dados completos de cartão.</p>
      <Contact topic="Olá! Gostaria de solicitar reembolso de um serviço.">Solicitar reembolso</Contact></details>
    <details><summary>Quando vale o direito de arrependimento?</summary>
      <p>Para contratações fora do estabelecimento abrangidas pelo <a href="https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm#art49" target="_blank" rel="noreferrer">art. 49 do Código de Defesa do Consumidor</a>, o prazo é de sete dias a partir da assinatura ou do recebimento do serviço, conforme o caso. Nessa hipótese, os valores pagos devem ser devolvidos de imediato, com atualização monetária.</p>
      <p>Se esse prazo não se aplicar, fale com a profissional para verificar as condições combinadas e os direitos cabíveis.</p></details>
  </>;
}

function ChoiceButtons({ favorites }: { favorites: Favorites }) {
  return <div className="storage-options">
    <button type="button" aria-pressed={favorites.choice === 'visit'} onClick={() => favorites.choose('visit')}>
      {favorites.choice === 'device' ? 'Revogar e apagar favoritos' : 'Só nesta visita'}
    </button>
    <button type="button" aria-pressed={favorites.choice === 'device'} onClick={() => favorites.choose('device')}>Salvar neste aparelho</button>
  </div>;
}

export function FavoriteNotice({ favorites }: { favorites: Favorites }) {
  return <aside className="storage-prompt" aria-label="Preferências de favoritos">
    <strong><Heart size={18} aria-hidden /> Lembrar seus favoritos?</strong>
    <p>Podemos guardar os modelos neste navegador para a próxima visita. Se preferir, guarde apenas enquanto a página estiver aberta.</p>
    <ChoiceButtons favorites={favorites} />
    <Link to="/cookies">Cookies e preferências</Link>
  </aside>;
}

function Cookies({ favorites }: { favorites: Favorites }) {
  return <>
    <p>O catálogo não usa cookies de publicidade, pixels de marketing ou ferramentas de análise de audiência. Os favoritos usam o armazenamento local do navegador.</p>
    <h2>Onde guardar seus favoritos?</h2>
    <p>Por padrão, a seleção fica na memória da página e se perde ao recarregar ou fechar. Se escolher salvar, os identificadores dos modelos ficam disponíveis nas próximas visitas neste navegador.</p>
    <p>Salvar neste aparelho também recupera favoritos de versões anteriores, se existirem. Guardamos sua escolha e a data localmente para lembrar a preferência até você alterá-la ou apagar os dados do site. Escolher “Só nesta visita” remove também os favoritos salvos em versões anteriores.</p>
    <ChoiceButtons favorites={favorites} />
    <p role="status">{favorites.notice || (favorites.choice === 'device' ? 'Os favoritos são salvos neste navegador.' : 'Os favoritos ficam só nesta visita.')}</p>
    <h2>Serviços externos</h2>
    <p>O provador tem uma autorização própria para cada foto. Ao abrir WhatsApp ou Instagram, esses serviços podem usar cookies de acordo com as próprias políticas. Veja a <Link to="/privacidade">Política de privacidade</Link>.</p>
  </>;
}

export function LegalPage({ page, favorites }: { page: Page; favorites: Favorites }) {
  useEffect(() => {
    const original = document.title;
    document.title = pages[page] + ' | Baxter Braids';
    return () => { document.title = original; };
  }, [page]);

  return <main className="legal wrap">
    <div className="legal-intro">
      <span className="eyebrow">Baxter Braids</span>
      <h1>{pages[page]}</h1>
      <LegalLinks />
    </div>
    <article>
      {page === 'privacidade' && <Privacy />}
      {page === 'termos' && <Terms />}
      {page === 'cookies' && <Cookies favorites={favorites} />}
      {page === 'cancelamento' && <Cancellation />}
    </article>
  </main>;
}
