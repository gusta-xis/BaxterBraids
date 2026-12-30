import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, CalendarDays, Check, Heart, Search, Sparkles, UserRound, MessageCircle } from 'lucide-react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { categories, priceLabel, type Service } from './data';
import { displayDay, isFutureSlot, localTime, requestMessage, times, type RequestDetails } from './booking';
import { hasTryOnReference } from './catalog';
import { BraidTryOn } from './BraidTryOn';
import { FavoriteNotice, LegalLinks, LegalPage, instagram, pages, whatsapp, whatsappNumber } from './Legal';
import { useFavorites, type Favorites } from './preferences';

import { Skeleton } from './loading';
import { connected, LiveBooking, LiveCatalog, useCatalog, CatalogSlots, useCatalogSync } from './Connected';

function Brand(){return <Link className="brand" to="/">Baxter Braids<span className="brand-mark" aria-hidden="true"/></Link>}
function Header(){return <header className="header"><Brand/><nav><Link to="/#sobre">Sobre</Link><Link to="/catalogo">Tranças</Link><Link to="/#contato">Contato</Link></nav><Link className="mini-cta" to="/catalogo">Estilos</Link></header>}
function Button({to,children,outline=false}:{to:string;children:React.ReactNode;outline?:boolean}){return <Link className={`button ${outline?'outline':''}`} to={to}>{children}<ArrowUpRight size={17}/></Link>}
function Reveal({children,className=''}:{children:React.ReactNode;className?:string}){return <motion.div className={className} initial={{opacity:0,y:35}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.18}} transition={{duration:.6,ease:[.22,1,.36,1]}}>{children}</motion.div>}
function ModelPhoto({ item, detail = false }: { item: Service; detail?: boolean }) {
  const frame = detail ? item.detailFrame : item.cardFrame;
  if (!frame || item.image.startsWith('/api/')) {
    return <img src={item.image} alt={item.name} style={{ width: '100%', height: '100%', inset: 0, objectFit: 'cover' }} />;
  }
  const [width, height, x, y] = frame;
  const frameWidth = detail ? 390 : 165;
  const frameHeight = detail ? 420 : 171;
  const style = {
    '--photo-width': `${width / frameWidth * 100}%`,
    '--photo-height': `${height / frameHeight * 100}%`,
    '--photo-left': `${x / frameWidth * 100}%`,
    '--photo-top': `${y / frameHeight * 100}%`,
  } as React.CSSProperties;
  return <img src={item.image} alt={item.name} style={style}
    className={detail && item.mirrorDetail ? 'mirrored' : undefined}
    loading={detail ? 'eager' : 'lazy'} decoding="async" />;
}

function ServiceCard({item,index=0}:{item:Service;index?:number}){return <motion.div initial={{opacity:0,y:28}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:(index%4)*.08,duration:.35}} whileHover={{y:-9}}><Link className="service-card" to={`/estilo/${item.id}`}><div className="card-media"><ModelPhoto item={item} /><span className="card-index">{String(index+1).padStart(2,'0')}</span><span className="card-arrow"><ArrowUpRight/></span></div><div className="card-copy"><h3>{item.name}</h3><p>{priceLabel(item)}</p></div></Link></motion.div>}
function Home(){const models = useCatalog(); return <><Header/><main>
  <section className="hero"><div className="hero-grid"/><motion.div className="hero-copy" initial={{opacity:0,x:-45}} animate={{opacity:1,x:0}} transition={{duration:.8}}><h1>Seu cabelo.<br/><em>Sua marca.</em></h1><p>Tranças autorais, acabamento preciso e estilos que duram. Feitos para marcar presença.</p><div className="actions"><Button to="/catalogo">Escolher meu estilo</Button><Button outline to="/catalogo">Ver estilos</Button></div></motion.div><motion.img className="hero-girl" src="/assets/home-04.png" alt="Ilustração Baxter Braids" initial={{opacity:0,scale:.92,x:60}} animate={{opacity:1,scale:1,x:0}} transition={{duration:1,ease:[.22,1,.36,1]}}/></section>
  <div className="marquee" aria-label="Seu cabelo, sua marca, sua presença, seu movimento"><div className="marquee-track"><span>SEU CABELO ✣ SUA MARCA ✣ SUA PRESENÇA ✣ SEU MOVIMENTO ✣ </span><span aria-hidden="true">SEU CABELO ✣ SUA MARCA ✣ SUA PRESENÇA ✣ SEU MOVIMENTO ✣ </span><span aria-hidden="true">SEU CABELO ✣ SUA MARCA ✣ SUA PRESENÇA ✣ SEU MOVIMENTO ✣ </span><span aria-hidden="true">SEU CABELO ✣ SUA MARCA ✣ SUA PRESENÇA ✣ SEU MOVIMENTO ✣ </span></div></div>
  <section className="featured wrap"><Reveal><div className="section-head"><div><h2>Tranças em destaque</h2><p>Escolha o estilo que combina com você.</p></div></div></Reveal><div className="featured-grid"><CatalogSlots/>{models.filter(s => s.featured !== false).slice(0,4).map((s,i)=><ServiceCard item={s} index={i} key={s.id}/>)}</div><div className="center"><Button to="/catalogo">Ver catálogo completo</Button></div></section>
  <section id="sobre" className="about wrap"><Reveal className="about-photo"><img src="/assets/home-07.jpg" alt="Detalhe de tranças"/><div className="stamp">FEITO À MÃO<br/>COM PRESENÇA</div></Reveal><Reveal className="about-copy"><span className="eyebrow">SOBRE A BAXTER BRAIDS</span><h2>Tranças que carregam <em>identidade</em></h2><p>Cada estilo é criado com técnica, cuidado e acabamento preciso para valorizar sua beleza e a forma como você ocupa o mundo.</p><div className="benefits"><span><UserRound/>Atendimento<br/>personalizado</span><span><Heart/>Técnica e<br/>cuidado</span><span><Sparkles/>Estilos<br/>autorais</span></div><Button to="/catalogo">Conheça nosso trabalho</Button></Reveal></section>
  <section className="process wrap"><Reveal><span className="eyebrow">SEM ENROLAÇÃO</span><h2>Como funciona</h2></Reveal><div className="process-grid">{[['01','Escolha seu estilo','Explore o catálogo e encontre sua próxima assinatura.'],['02','Escolha uma opção','Selecione a data, o horário e deixe uma observação.'],['03','Confirme no WhatsApp','A profissional confirma disponibilidade e detalhes.']].map((x,i)=><Reveal className="step" key={x[0]}><b>{x[0]}</b><h3>{x[1]}</h3><p>{x[2]}</p><span className="step-line" style={{width:`${30+i*18}%`}}/></Reveal>)}</div></section>
  <Reveal className="cta wrap"><div><h2>Marque presença.</h2></div><img src="/assets/home-04.png" alt=""/><div><p>Escolha seu estilo.<br/>O resto a gente constrói junto.</p><Button to="/catalogo">Escolher meu estilo</Button></div></Reveal>
 </main></>}
function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
}

function Catalog() {
  const models = useCatalog();
  const { pending } = useCatalogSync();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('Todos');
  const query = normalize(q);
  const filtered = models.filter(item =>
    (filter === 'Todos' || item.category === filter || (filter === 'Com cachos' && item.curls))
    && normalize(item.name).includes(query)
  );

  return <><Header /><main className="catalog wrap">
    <Reveal><span className="eyebrow">CATÁLOGO BAXTER BRAIDS</span>
      <h1>Encontre a trança perfeita<br /><em>para você</em></h1>
    </Reveal>
    <div className="search"><Search size={18} />
      <input aria-label="Buscar modelo" value={q} onChange={e => setQ(e.target.value)} placeholder="Busque por modelo ou estilo" />
    </div>
    <div className="filters">
      {['Todos', ...categories, 'Com cachos'].map(x =>
        <button aria-pressed={filter === x} className={filter === x ? 'active' : ''} onClick={() => setFilter(x)} key={x}>{x}</button>
      )}
    </div>
    <div className="catalog-meta" role="status">
      <span>{pending ? null : filtered.length === 1 ? '1 modelo encontrado' : filtered.length + ' modelos encontrados'}</span>
    </div>
    {!pending && !filtered.length && <button className="button outline" onClick={() => { setQ(''); setFilter('Todos'); }}>Limpar busca e filtros</button>}
    <div className="catalog-grid">
      <CatalogSlots />
      {filtered.map((s, i) => <ServiceCard item={s} index={i} key={s.id} />)}
    </div>
  </main></>;
}

function Detail({ favorites }: { favorites: Favorites }) {
  const { id } = useParams();
  const item = useCatalog().find(x => x.id === id);
  const { pending, verified, failed } = useCatalogSync();
  const viewed = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (connected && verified && item && viewed.current !== item.id) {
      viewed.current = item.id;
      void fetch('/api/panel/view', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id }),
      }).catch(() => {});
    }
  }, [item, verified]);
  if (failed && !item) return <><Header /><main className="confirmation"><Link to="/catalogo">Voltar ao catálogo</Link></main></>;
  if (pending || (!verified && !item)) return <><Header /><Skeleton kind="detail" /></>;
  if (!item) return <Navigate replace to="/catalogo" />;
  const fav = favorites.ids.has(item.id);

  return (
    <main className="detail">
      <div className="detail-photo">
        <ModelPhoto item={item} detail />
        <div className="detail-shade" />
        <Link className="round back" to="/catalogo" aria-label="Voltar ao catálogo"><ArrowLeft /></Link>
        <button className={`round fav ${fav ? 'on' : ''}`} onClick={() => favorites.toggle(item.id)} aria-pressed={fav} aria-label="Favoritar modelo">
          <Heart fill={fav ? 'currentColor' : 'none'} />
        </button>
      </div>
      <Header />
      <motion.section className="detail-copy" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }}>
        <span className="eyebrow">ESTILO SELECIONADO</span>
        <h1>{item.name}</h1>
        <p className="lead">{item.subtitle}</p>
        <div className="metrics">
          <div><small>Preço</small><b>{priceLabel(item)}</b></div>
          <div><small>Durabilidade</small><b>{item.duration}</b></div>
          <div><small>Manutenção</small><b>{item.maintenance}</b></div>
        </div>
        <h2>Sobre o modelo</h2>
        <p>{item.description}</p>
        <h2>Cuidados</h2>
        <p>{item.care}</p>
        <small>O valor pode variar conforme comprimento, volume e material.</small>
        <Link className="button full" to={`/agendar/${item.id}`}>Escolher este modelo</Link>
        {!connected && hasTryOnReference(item) && <BraidTryOn key={item.id} item={item} />}
      </motion.section>
      {fav && !favorites.choice && <FavoriteNotice favorites={favorites} />}
      {favorites.notice && <div className="favorite-status" role="status">{favorites.notice}</div>}
    </main>
  );
}
function Schedule({ onReview }: { onReview: (details: RequestDetails) => void }) {
  const { id } = useParams();
  const item = useCatalog().find(service => service.id === id);
  const { pending, verified } = useCatalogSync();
  const nav = useNavigate();
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');
  const [now, setNow] = useState(() => localTime());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(localTime()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  if (pending) return <><Header /><Skeleton kind="detail" /></>;
  if (!item) return <Navigate replace to="/catalogo" />;
  const valid = verified && isFutureSlot(day, time, now);
  return <><Header />
    <main><form className="schedule wrap" onSubmit={e => {
      e.preventDefault();
      if (!verified) return;
      if (!isFutureSlot(day, time)) {
        setNow(localTime());
        return;
      }
      onReview({ id: item.id, day, time, notes });
      nav(`/confirmacao/${item.id}`);
    }}>
      <section>
        <Link className="round" to={`/estilo/${item.id}`} aria-label="Voltar ao modelo"><ArrowLeft /></Link>
        <span className="eyebrow">SOLICITAR HORÁRIO</span>
        <h1>Escolha seu horário</h1>
        <h2><label htmlFor="day">Escolha uma data</label></h2>
        <input id="day" type="date" required min={now.slice(0, 10)} value={day}
          onChange={e => { setDay(e.target.value); setTime(''); }} />
        <h2>Horário de preferência</h2>
        <div className="times">
          {times.map(slot => <button type="button" key={slot} disabled={!isFutureSlot(day, slot, now)}
            className={time === slot && valid ? 'active' : ''} aria-pressed={time === slot && valid}
            onClick={() => setTime(slot)}>{slot}</button>)}
        </div>
        {day && !times.some(slot => isFutureSlot(day, slot, now)) &&
          <p role="status">Não há horários futuros nesse dia. Escolha outra data.</p>}
      </section>
      <section>
        <div className="summary">
          <span className="eyebrow">ESTILO SELECIONADO</span>
          <h3>{item.name}</h3><b>{priceLabel(item)}</b>
        </div>
        <h2><label htmlFor="notes">Alguma observação?</label></h2>
        <textarea id="notes" value={notes} maxLength={500} autoComplete="off" aria-describedby="notes-help" onChange={e => setNotes(e.target.value)}
          placeholder="Ex.: prefiro tranças mais finas e gostaria de conversar sobre a cor." />
        <small className="data-hint" id="notes-help">Opcional. Evite dados pessoais e de saúde. Você poderá revisar a mensagem antes de abrir o WhatsApp. <Link to="/privacidade" target="_blank" rel="noreferrer">Como usamos seus dados</Link></small>
        <button className="button full" disabled={!valid}>Revisar solicitação <CalendarDays size={17} /></button>
        <small className="helper">Horário de Brasília. A profissional confirma a disponibilidade pelo WhatsApp.</small>
      </section>
    </form></main>
  </>;
}

function Confirmation({ state }: { state: RequestDetails | null }) {
  const { id } = useParams();
  const item = useCatalog().find(service => service.id === id);
  const { pending, verified } = useCatalogSync();
  if (pending) return <><Header /><Skeleton kind="detail" /></>;
  if (!item) return <Navigate replace to="/catalogo" />;
  if (!state || state.id !== id || typeof state.notes !== 'string' || !isFutureSlot(state.day, state.time)) {
    return <Navigate replace to={`/agendar/${item.id}`} />;
  }

  return <main className="confirmation">
    <Header />
    <motion.div className="check" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }}><Check /></motion.div>
    <motion.div initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .2 }}>
      <h1>Solicitação pronta</h1>
      <p>Confirme o horário e o valor final com a profissional.</p>
      <div className="summary">
        <span className="eyebrow">RESUMO</span>
        <h3>{item.name}</h3>
        <p>{displayDay(state.day)} · {state.time}</p>
        <b>{priceLabel(item)}</b>
        {state.notes.trim() && <p className="notes">Observações: {state.notes.trim()}</p>}
      </div>
      {whatsappNumber && <p className="data-hint">Ao abrir o WhatsApp, o aplicativo recebe o modelo, a data, a hora e suas observações. A profissional só recebe a mensagem quando você a envia. <Link to="/privacidade" target="_blank" rel="noreferrer">Privacidade</Link></p>}
      {whatsappNumber ? (
        <button className="button full" disabled={!verified} type="button" onClick={() => {
          window.location.assign(whatsapp + '?text=' + encodeURIComponent(requestMessage(item.name, state)));
        }}>Abrir WhatsApp <MessageCircle size={17} /></button>
      ) : (
        <a className="button full" href={instagram} rel="noreferrer">Falar pelo Instagram</a>
      )}
      <Link className="button outline full" to="/" replace>Descartar solicitação</Link>
      <Link className="cancel-link" to="/cancelamento">Cancelar ou remarcar uma reserva</Link>
    </motion.div>
  </main>;
}
function Footer() {
  return <footer id="contato" className="site-footer">
    <img className="footer-signature" src="/assets/baxter-signature.svg" alt="Baxter Braids"/>
    <div className="footer-actions">
      {whatsappNumber && <a className="footer-whatsapp" href={whatsapp} rel="noreferrer">
        <img src="/assets/whatsapp.svg" alt=""/> Falar no WhatsApp
      </a>}
      <a className="footer-instagram" href={instagram} target="_blank" rel="noreferrer">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="6"/>
          <circle cx="12" cy="12" r="4.5"/>
          <circle cx="18" cy="6" r="1.25" fill="currentColor" stroke="none"/>
        </svg>
        Instagram <ArrowUpRight aria-hidden="true" strokeWidth={1.6}/>
      </a>
    </div>
    <LegalLinks />
    <small>© 2026 Baxter Braids</small>
  </footer>;
}
function ScrollToTop(){const {pathname,hash}=useLocation(); useEffect(()=>{if(hash){requestAnimationFrame(()=>document.getElementById(hash.slice(1))?.scrollIntoView())}else{window.scrollTo({top:0,left:0,behavior:'instant'})}},[pathname,hash]); return null}
function App() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });
  const favorites = useFavorites();
  const { pathname } = useLocation();
  const [draft, setDraft] = useState<RequestDetails | null>(null);
  useEffect(() => {
    if (!pathname.startsWith('/confirmacao/')) setDraft(null);
    const clearDraft = () => setDraft(null);
    window.addEventListener('pagehide', clearDraft);
    return () => window.removeEventListener('pagehide', clearDraft);
  }, [pathname]);

  return <LiveCatalog>
    <ScrollToTop />
    <motion.div className="progress" style={{ scaleX }} />
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/catalogo" element={<Catalog />} />
      <Route path="/estilo/:id" element={<Detail favorites={favorites} />} />
      <Route path="/agendar/:id" element={connected ? <><Header /><LiveBooking wa={whatsapp} /></> : <Schedule onReview={setDraft} />} />
      <Route path="/confirmacao/:id" element={connected ? <><Header /><LiveBooking review wa={whatsapp} /></> : <Confirmation state={draft} />} />
      {(Object.keys(pages) as (keyof typeof pages)[]).map(page =>
        <Route key={page} path={'/' + page} element={<><Header /><LegalPage page={page} favorites={favorites} /></>} />
      )}
      <Route path="*" element={<Navigate replace to="/catalogo" />} />
    </Routes>
    <Footer />
  </LiveCatalog>;
}
export default App;
