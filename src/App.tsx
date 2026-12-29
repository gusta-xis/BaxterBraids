import { useEffect, useMemo, useState, useRef } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, CalendarDays, Check, Heart, Search, Sparkles, UserRound, MessageCircle } from 'lucide-react';
import { Link, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { money, Service, services as originals } from './data';
import { BraidTryOn } from './BraidTryOn';

import {Skeleton} from "./loading";
import {connected,LiveBooking,LiveCatalog,useCatalog,CatalogSlots,useCatalogSync} from './Connected';
const WA_NUMBER=(import.meta.env.VITE_WHATSAPP_NUMBER||'').replace(/\D/g,'');
const WA=WA_NUMBER?`https://wa.me/${WA_NUMBER}`:'https://wa.me/';
function Brand(){return <Link className="brand" to="/">Baxter Braids<span className="brand-mark" aria-hidden="true"/></Link>}
function Header(){return <header className="header"><Brand/><nav><Link to="/#sobre">Sobre</Link><Link to="/catalogo">Tranças</Link><Link to="/#contato">Contato</Link></nav><Link className="mini-cta" to="/catalogo">Estilos</Link></header>}
function Button({to,children,outline=false}:{to:string;children:React.ReactNode;outline?:boolean}){return <Link className={`button ${outline?'outline':''}`} to={to}>{children}<ArrowUpRight size={17}/></Link>}
function Reveal({children,className=''}:{children:React.ReactNode;className?:string}){return <motion.div className={className} initial={className?{opacity:0,y:35}:false} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.18}} transition={{duration:.6,ease:[.22,1,.36,1]}}>{children}</motion.div>}
function ServiceCard({item,index=0}:{item:Service;index?:number}){return <motion.div initial={false} transition={{duration:.2}} whileHover={{y:-9}}><Link className="service-card" to={`/estilo/${item.id}`}><div className="card-media"><img loading={index<4?"eager":"lazy"} decoding="async" src={item.image} alt={item.name}/><span className="card-index">{String(index+1).padStart(2,'0')}</span><span className="card-arrow"><ArrowUpRight/></span></div><div className="card-copy"><h3>{item.name}</h3><p>{money(item.price)}</p></div></Link></motion.div>}
function Home(){const services=useCatalog();return <><Header/><main>
  <section className="hero"><div className="hero-grid"/><motion.div className="hero-copy" initial={false} animate={{opacity:1,x:0}} transition={{duration:.8}}><h1>Seu cabelo.<br/><em>Sua marca.</em></h1><p>Tranças autorais, acabamento preciso e estilos que duram. Feitos para marcar presença.</p><div className="actions"><Button to="/catalogo">Escolher meu estilo</Button><Button outline to="/catalogo">Ver estilos</Button></div></motion.div><motion.img className="hero-girl" src="/assets/home-04.png" alt="Ilustração Baxter Braids" initial={false} fetchPriority="high" width="1230" height="1278" style={{height:"auto"}} animate={{opacity:1,scale:1,x:0}} transition={{duration:1,ease:[.22,1,.36,1]}}/></section>
  <div className="marquee" aria-label="Seu cabelo, sua marca, sua presença, seu movimento"><div className="marquee-track"><span>SEU CABELO ✣ SUA MARCA ✣ SUA PRESENÇA ✣ SEU MOVIMENTO ✣ </span><span aria-hidden="true">SEU CABELO ✣ SUA MARCA ✣ SUA PRESENÇA ✣ SEU MOVIMENTO ✣ </span><span aria-hidden="true">SEU CABELO ✣ SUA MARCA ✣ SUA PRESENÇA ✣ SEU MOVIMENTO ✣ </span><span aria-hidden="true">SEU CABELO ✣ SUA MARCA ✣ SUA PRESENÇA ✣ SEU MOVIMENTO ✣ </span></div></div>
  <section className="featured wrap"><Reveal><div className="section-head"><div><h2>Tranças em destaque</h2><p>Escolha o estilo que combina com você.</p></div></div></Reveal><div className="featured-grid"><CatalogSlots/>{services.filter(s=>s.featured!==false).slice(0,4).map((s,i)=><ServiceCard item={s} index={i} key={s.id}/>)}</div><div className="center"><Button to="/catalogo">Ver catálogo completo</Button></div></section>
  <section id="sobre" className="about wrap"><Reveal className="about-photo"><img src="/assets/home-07.jpg" alt="Detalhe de tranças"/><div className="stamp">FEITO À MÃO<br/>COM PRESENÇA</div></Reveal><Reveal className="about-copy"><span className="eyebrow">SOBRE A BAXTER BRAIDS</span><h2>Tranças que carregam <em>identidade</em></h2><p>Cada estilo é criado com técnica, cuidado e acabamento preciso para valorizar sua beleza e a forma como você ocupa o mundo.</p><div className="benefits"><span><UserRound/>Atendimento<br/>personalizado</span><span><Heart/>Técnica e<br/>cuidado</span><span><Sparkles/>Estilos<br/>autorais</span></div><Button to="/catalogo">Conheça nosso trabalho</Button></Reveal></section>
  <section className="process wrap"><Reveal><span className="eyebrow">SEM ENROLAÇÃO</span><h2>Como funciona</h2></Reveal><div className="process-grid">{[['01','Escolha seu estilo','Explore o catálogo e encontre sua próxima assinatura.'],['02','Escolha uma opção','Selecione a data, o horário e deixe uma observação.'],['03','Confirme no WhatsApp','A profissional confirma disponibilidade e detalhes.']].map((x,i)=><Reveal className="step" key={x[0]}><b>{x[0]}</b><h3>{x[1]}</h3><p>{x[2]}</p><span className="step-line" style={{width:`${30+i*18}%`}}/></Reveal>)}</div></section>
  <Reveal className="cta wrap"><div><h2>Marque presença.</h2></div><img src="/assets/home-04.png" alt=""/><div><p>Escolha seu estilo.<br/>O resto a gente constrói junto.</p><Button to="/catalogo">Escolher meu estilo</Button></div></Reveal>
 </main><Footer/></>}
function Catalog(){const {pending}=useCatalogSync();const services=useCatalog();const [q,setQ]=useState(''); const [filter,setFilter]=useState('Todos'); const filtered=useMemo(()=>services.filter(s=>(filter==='Todos'||s.category===filter)&&s.name.toLowerCase().includes(q.toLowerCase())),[q,filter,services]); return <><Header/><main className="catalog wrap"><Reveal><span className="eyebrow">CATÁLOGO BAXTER BRAIDS</span><h1>Encontre a trança perfeita<br/><em>para você</em></h1></Reveal><div className="search"><Search size={18}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Busque por modelo ou estilo"/></div><div className="filters">{['Todos','Box braids','Nagô','Com cachos'].map(x=><button className={filter===x?'active':''} onClick={()=>setFilter(x)} key={x}>{x}</button>)}</div><div className="catalog-meta"><span>{!pending&&filtered.length+" modelos encontrados"}</span><span>Ordenar: <b>destaques</b></span></div><div className="catalog-grid"><CatalogSlots/><AnimatePresence>{filtered.map((s,i)=><ServiceCard item={s} index={i} key={s.id}/>)}</AnimatePresence></div></main><Footer/></>}
function Detail() {
  const { id } = useParams();
  const nav = useNavigate();
  const item = useCatalog().find(x => x.id === id);
  const [fav, setFav] = useState(false);
  const {pending,verified,failed}=useCatalogSync();
  const viewed=useRef<string|undefined>(undefined);
  useEffect(()=>{if(connected&&verified&&item&&viewed.current!==id){viewed.current=id;void fetch('/api/panel/view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})}).catch(()=>{})}},[id,!!item,verified])
  if(failed&&!item)return <><Header/><main className="confirmation"><Link to="/catalogo">Voltar ao catálogo</Link></main></>
  if(pending||(!verified&&!item))return <><Header/><Skeleton kind="detail"/></>
  if(!item)return <main className="confirmation"><div><h1>Modelo indisponível</h1><Link className="button" to="/catalogo">Ver catálogo</Link></div></main>

  return (
    <main className="detail">
      <div className="detail-photo">
        <img src={item.image} alt={item.name} />
        <div className="detail-shade" />
        <button className="round back" onClick={() => nav(-1)}><ArrowLeft /></button>
        <button className={`round fav ${fav ? 'on' : ''}`} onClick={() => setFav(!fav)}>
          <Heart fill={fav ? 'currentColor' : 'none'} />
        </button>
      </div>
      <Header />
      <motion.section className="detail-copy" initial={false} animate={{ opacity: 1, x: 0 }}>
        <span className="eyebrow">ESTILO SELECIONADO</span>
        <h1>{item.name}</h1>
        <p className="lead">{item.subtitle||'Volumosa, confortável e com acabamento que chama atenção sem pedir licença.'}</p>
        <div className="metrics">
          <div><small>Preço</small><b>{money(item.price)}</b></div>
          <div><small>Duração</small><b>{item.duration}</b></div>
          <div><small>Manutenção</small><b>{item.maintenance}</b></div>
        </div>
        {originals.some(s=>s.id===item.id&&s.image===item.image)&&<BraidTryOn key={item.id} item={item} />}
        <h2>Sobre o modelo</h2>
        <p>{item.description}</p>
        <h2>Cuidados</h2>
        <p>{item.care}</p>
        <small>O valor pode variar conforme comprimento, volume e material escolhido.</small>
        <Link className="button full" to={`/agendar/${item.id}`}>Escolher este modelo <ArrowUpRight size={17} /></Link>
      </motion.section>
    </main>
  );
}
function Schedule(){const {id}=useParams(); const nav=useNavigate(); const item=originals.find(x=>x.id===id)||originals[0]; const [day,setDay]=useState('20'); const [time,setTime]=useState('14:00'); const [notes,setNotes]=useState(''); return <><Header/><main className="schedule wrap"><section><button className="round" onClick={()=>nav(-1)}><ArrowLeft/></button><span className="eyebrow">SOLICITAR HORÁRIO</span><h1>Escolha seu horário</h1><h2>Escolha uma data</h2><div className="choices">{[['18','SEG'],['19','TER'],['20','QUA'],['21','QUI'],['22','SEX']].map(x=><button className={day===x[0]?'active':''} onClick={()=>setDay(x[0])} key={x[0]}><b>{x[0]}</b><small>{x[1]}</small></button>)}</div><h2>Horários disponíveis</h2><div className="times">{['09:00','11:00','14:00','16:30'].map(x=><button className={time===x?'active':''} onClick={()=>setTime(x)} key={x}>{x}</button>)}</div></section><section><div className="summary"><span className="eyebrow">RESUMO</span><h3>{item.name}</h3><p>{money(item.price)} · aprox. {item.duration}</p><b>Estilo selecionado</b></div><h2>Alguma observação?</h2><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Ex.: prefiro tranças mais finas e gostaria de conversar sobre a cor."/><button className="button full" onClick={()=>nav(`/confirmacao/${item.id}`,{state:{day,time,notes}})}>Revisar solicitação <CalendarDays size={17}/></button><small className="helper">O horário só será confirmado pela profissional no WhatsApp.</small></section></main></>}
function Confirmation(){const {id}=useParams(); const item=originals.find(x=>x.id===id)||originals[0]; const location=useLocation(); const state=location.state as {day?:string,time?:string}|null; const text=encodeURIComponent(`Olá! Gostaria de solicitar ${item.name}, dia ${state?.day||'20'} às ${state?.time||'14:00'}.`); return <main className="confirmation"><Header/><motion.div className="check" initial={{scale:0,rotate:-20}} animate={{scale:1,rotate:0}}><Check/></motion.div><motion.div initial={false} animate={{opacity:1,y:0}} transition={{delay:.2}}><h1>Solicitação pronta</h1><p>Envie os dados pelo WhatsApp para confirmar a disponibilidade.</p><div className="summary"><span className="eyebrow">RESUMO</span><h3>{item.name}</h3><p>Dia {state?.day||'20'} · {state?.time||'14:00'} · aprox. {item.duration}</p><b>{money(item.price)}</b></div><a className="button full" href={`${WA}?text=${text}`}>Enviar pelo WhatsApp <MessageCircle size={17}/></a><Link className="button outline full" to="/">Voltar para o início</Link></motion.div></main>}
function Footer(){return <footer id="contato"><div><Brand/><p>Escolha seu estilo. A confirmação do horário acontece pelo WhatsApp.</p></div><div className="social"><a href="https://instagram.com/baxter_braids" target="_blank" rel="noreferrer"><img src="/assets/instagram.svg" alt=""/> Instagram</a><a href={WA}><img src="/assets/whatsapp.svg" alt=""/> WhatsApp</a></div><div className="footer-signature" aria-hidden="true"><img src="/assets/baxter-signature.svg" alt=""/></div><small>© 2026 Baxter Braids. Todos os direitos reservados.</small></footer>}
function ScrollToTop(){const {pathname,hash}=useLocation(); useEffect(()=>{if(hash){requestAnimationFrame(()=>document.getElementById(hash.slice(1))?.scrollIntoView())}else{window.scrollTo({top:0,left:0,behavior:'instant'})}},[pathname,hash]); return null}
function App(){const {scrollYProgress}=useScroll(); const scaleX=useSpring(scrollYProgress,{stiffness:100,damping:30}); return <LiveCatalog><ScrollToTop/><motion.div className="progress" style={{scaleX}}/><Routes><Route path="/" element={<Home/>}/><Route path="/catalogo" element={<Catalog/>}/><Route path="/estilo/:id" element={<Detail/>}/><Route path="/agendar/:id" element={connected?<><Header/><LiveBooking wa={WA}/></>:<Schedule/>}/><Route path="/confirmacao/:id" element={connected?<LiveBooking review wa={WA}/>:<Confirmation/>}/></Routes></LiveCatalog>}
export default App;
