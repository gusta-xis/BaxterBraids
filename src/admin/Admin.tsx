import { useState, useEffect, useRef } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Routes,
  Route,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Bell,
  Menu,
  ChevronDown,
  House,
  LayoutGrid,
  CalendarDays,
  MessagesSquare,
  Settings,
  LogOut,
  X,
  CircleCheck,
  CircleAlert,
  UserRound,
  ExternalLink,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  api,
  read,
  AccessDenied,
  Context,
  err,
  fields,
  Query,
  Modal,
  Icon,
  type State,
} from "./ui";
import Catalog from "./Catalog";
import { Skeleton, Retry, useRefresh } from "../loading";
import Agenda from "./Agenda";
import { Messages, Preferences } from "./Other";
import "./admin.css";
const demo = import.meta.env.DEV && import.meta.env.MODE === "demo";
function Logo() {
  return (
    <Link to="/" className="logo">
      <img src="/assets/home-04.png" alt="" />
      <b>
        Baxter <span>Braids</span> <i />
      </b>
    </Link>
  );
}
const links = [
  ["", "Dashboard", House],
  ["/trancas", "Minhas Tranças", LayoutGrid],
  ["/agendamentos", "Agendamentos", CalendarDays],
  ["/mensagens", "Mensagens", MessagesSquare],
  ["/configuracoes", "Configurações", Settings],
] as const;
export default function Admin() {
  const [visible, reveal] = useState(false);
  const [question, confirm] = useState<{
    title: string;
    description: string;
    action: string;
    resolve: (yes: boolean) => void;
  }>();
  const ask = (title: string, description: string, action: string) =>
    new Promise<boolean>((resolve) =>
      confirm({ title, description, action, resolve }),
    );
  function answer(yes: boolean) {
    question?.resolve(yes);
    confirm(undefined);
  }
  const menuButton = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLElement>(null);
  const [data, set] = useState<State | null>(null),
    [loading, load] = useState(true),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [menu, open] = useState(false),
    [pop, show] = useState(""),
    [q, search] = useState(""),
    [info, tell] = useState(""),
    [recover, reset] = useState(false);
  const loc = useLocation(),
    nav = useNavigate(),
    lock = useRef(false);
  const home = loc.pathname === "/admin" || loc.pathname === "/admin/",
    token = loc.hash.slice(1);
  useEffect(() => {
    if (!pop) return;
    const hide = (event: Event) => {
      if (!bar.current?.contains(event.target as Node)) show("");
    };
    document.addEventListener("pointerdown", hide);
    document.addEventListener("focusin", hide);
    return () => {
      document.removeEventListener("pointerdown", hide);
      document.removeEventListener("focusin", hide);
    };
  }, [pop]);
  useEffect(() => {
    if (!menu) return;
    const wide = matchMedia("(min-width:1081px)");
    const dismiss = () => open(false);
    wide.addEventListener("change", dismiss);
    document.querySelector<HTMLButtonElement>(".bb .closeMenu")?.focus();
    return () => {
      wide.removeEventListener("change", dismiss);
      menuButton.current?.focus();
    };
  }, [menu]);
  useEffect(() => {
    open(false);
    show("");
    search("");
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  const [syncError, syncWarn] = useState("");
  const revision = useRef(0);
  const lastSync = useRef(0);
  function expire() {
    revision.current++;
    set(null);
    syncWarn("");
    load(false);
    confirm(undefined);
    open(false);
    show("");
    reveal(false);
  }
  async function validate() {
    if (lock.current) return;
    const version = ++revision.current;
    try {
      const next = await read<State>("state");
      if (version !== revision.current) return;
      lastSync.current = Date.now();
      set(next);
      syncWarn("");
    } catch (e) {
      if (version !== revision.current) return;
      if (e instanceof AccessDenied) {
        expire();
        if (data || e.message !== "Entre para continuar.")
          warn(data ? "Sessão encerrada. Entre novamente." : e.message);
      } else syncWarn(err(e));
    } finally {
      if (version === revision.current) load(false);
    }
  }
  useEffect(() => {
    window.addEventListener("expired", expire);
    void validate();
    return () => {
      revision.current++;
      window.removeEventListener("expired", expire);
    };
  }, []);
  useRefresh(Boolean(data || syncError), 20000, () => {
    if (syncError || Date.now() - lastSync.current > 2000) void validate();
  });
  useEffect(() => {
    const t = setTimeout(() => tell(""), 3500);
    return () => clearTimeout(t);
  }, [info]);
  async function run(action: string, body: object, msg = "") {
    if (lock.current) return false;
    lock.current = true;
    revision.current++;
    wait(true);
    warn("");
    tell("");
    try {
      const d = await api(action, body);
      syncWarn("");
      lastSync.current = Date.now();
      if (["save", "archive", "toggle", "copy"].includes(action)) {
        try {
          sessionStorage.removeItem("bb.catalog.v1");
        } catch {
          /* armazenamento indisponível */
        }
      }
      if (["logout", "password", "reset", "recover"].includes(action)) {
        set(null);
        reveal(false);
        reset(false);
        nav("/admin/login", { replace: true });
      } else set(d);
      tell(msg);
      return true;
    } catch (e) {
      warn(err(e));
      return false;
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  const feedback = (error || info) && (
    <div
      className={"toast line " + (error ? "failure" : "")}
      role={error ? "alert" : "status"}
    >
      {error ? <CircleAlert /> : <CircleCheck />}
      <span>{error || info}</span>
      <Icon
        icon={X}
        label="Dispensar aviso"
        click={() => {
          warn("");
          tell("");
        }}
      />
    </div>
  );
  if (loading)
    return (
      <Skeleton kind={loc.pathname === "/admin/login" ? "login" : "panel"} />
    );
  if (!data && syncError)
    return (
      <Retry
        message={"Não foi possível validar a sessão. " + syncError}
        retry={validate}
      />
    );
  if (!data)
    return (
      <div className="bb login">
        {loc.pathname !== "/admin/login" && (
          <Navigate to="/admin/login" replace />
        )}
        <form
          className="surface stack"
          onSubmit={(e) => {
            e.preventDefault();
            const b = fields(e.currentTarget);
            void run(
              token ? "reset" : recover ? "recover" : "login",
              token ? { ...b, token } : b,
              token ? "Senha alterada." : recover ? "Confira seu e-mail." : "",
            );
          }}
        >
          <Logo />
          <h1>
            {token
              ? "Nova senha"
              : recover
                ? "Recuperar senha"
                : "Painel administrativo"}
          </h1>
          {demo && <small>Demonstração local • dados fictícios</small>}
          {token && <small>Use pelo menos 12 caracteres. Depois, entre com seu e-mail e a nova senha.</small>}
          {!token && (
            <label>
              E-mail
              <input
                required
                type="email"
                name="email"
                autoComplete="username"
              />
            </label>
          )}
          {!recover && (
            <div className="password">
              <label htmlFor="login-password">Senha</label>
              <input
                key={token ? "new" : "login"}
                id="login-password"
                required
                type={visible ? "text" : "password"}
                minLength={12}
                name="password"
                autoComplete={token ? "new-password" : "current-password"}
              />
              <Icon
                icon={visible ? EyeOff : Eye}
                label={visible ? "Ocultar senha" : "Mostrar senha"}
                click={() => reveal(!visible)}
              />
            </div>
          )}
          <button className="primary" disabled={busy}>
            {busy
              ? "Aguarde…"
              : token
                ? "Salvar senha"
                : recover
                  ? "Enviar link"
                  : "Entrar"}
          </button>
          {demo ? (
            <small>
              A senha temporária aparece no terminal ao iniciar npm run demo.
            </small>
          ) : (
            <button
              type="button"
              onClick={() => {
                reset(!recover && !token);
                nav("/admin/login");
              }}
            >
              {recover || token ? "Voltar" : "Esqueci minha senha"}
            </button>
          )}
          <Link to="/">Voltar ao site</Link>
        </form>
        {feedback}
      </div>
    );
  const p = data.profile,
    logout = () => run("logout", {});
  return (
    <Context.Provider
      value={{ data, run, busy, error, warn, ask, stale: !!syncError }}
    >
      <div
        className="bb shell"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            if (pop)
              bar.current
                ?.querySelector<HTMLButtonElement>("button[aria-expanded=true]")
                ?.focus();
            open(false);
            show("");
          }
        }}
      >
        {menu && (
          <button
            aria-label="Fechar menu"
            tabIndex={-1}
            className="veil"
            onClick={() => open(false)}
          />
        )}
        <aside
          id="navigation"
          className={menu ? "shown" : ""}
          aria-label="Navegação administrativa"
        >
          <button
            className="closeMenu"
            aria-label="Recolher menu"
            onClick={() => open(false)}
          >
            <X />
          </button>
          <Logo />
          <nav>
            {links.map(([url, label, I]) => (
              <NavLink
                key={url}
                end
                to={"/admin" + url}
                onClick={() => open(false)}
              >
                <I />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="motto">
            Beleza, identidade e estilo em cada detalhe.
          </div>
          <button className="exit" onClick={logout}>
            <LogOut /> Sair
          </button>
        </aside>
        <main inert={menu}>
          {syncError && (
            <Retry
              message={
                syncError + " Os dados do painel podem estar desatualizados."
              }
              retry={validate}
            />
          )}
          <header ref={bar} className={"bar " + (home ? "home" : "")}>
            <button
              className="hamb"
              aria-label="Menu"
              ref={menuButton}
              aria-expanded={menu}
              aria-controls="navigation"
              onClick={() => open(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
            {home && (
              <Query
                value={q}
                set={search}
                label="Buscar por nome de trança..."
                compact="Buscar trança"
              />
            )}
            <button
              aria-label="Notificações"
              aria-expanded={pop === "bell"}
              aria-description={
                data.notifications.length + " novas notificações"
              }
              className="bell"
              onClick={() => show(pop === "bell" ? "" : "bell")}
            >
              <Bell />
              {!!data.notifications.length && <i />}
            </button>
            <button
              className="line"
              aria-label="Perfil"
              aria-expanded={pop === "user"}
              onClick={() => show(pop === "user" ? "" : "user")}
            >
              <span className="avatar">
                {p.photo ? (
                  <img src={p.photo} alt="" />
                ) : (
                  p.name
                    .split(" ")
                    .map((x) => x[0])
                    .join("")
                    .slice(0, 2)
                )}
              </span>
              <ChevronDown size={18} />
            </button>
            {pop && (
              <div className="surface popup stack">
                {pop === "user" ? (
                  <>
                    <b>{p.name}</b>
                    <Link to="/admin/configuracoes" onClick={() => show("")}>
                      <UserRound />
                      Configurações
                    </Link>
                    <Link to="/">
                      <ExternalLink />
                      Ver site
                    </Link>
                    <button onClick={logout}>
                      <LogOut />
                      Sair
                    </button>
                  </>
                ) : (
                  <>
                    <b>Notificações</b>
                    {data.notifications.length ? (
                      <>
                        {data.notifications.map((x, i) => (
                          <span key={i}>
                            <Bell />
                            {x}
                          </span>
                        ))}
                        <button
                          disabled={busy}
                          onClick={() => run("clear", {})}
                        >
                          <CircleCheck /> Marcar como lidas
                        </button>
                      </>
                    ) : (
                      "Nenhuma novidade."
                    )}
                  </>
                )}
              </div>
            )}
          </header>
          <Routes>
            <Route
              index
              element={<Catalog dashboard q={q} search={search} />}
            />
            <Route path="trancas" element={<Catalog q={q} search={search} />} />
            <Route path="agendamentos" element={<Agenda />} />
            <Route path="mensagens" element={<Messages />} />
            <Route path="configuracoes" element={<Preferences />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
          {feedback}
          {question && (
            <Modal title={question.title} close={() => answer(false)}>
              <div className="decision stack">
                <p>{question.description}</p>
                <div className="line">
                  <button className="secondary" onClick={() => answer(false)}>
                    Voltar
                  </button>
                  <button className="danger" onClick={() => answer(true)}>
                    {question.action}
                  </button>
                </div>
              </div>
            </Modal>
          )}
        </main>
      </div>
    </Context.Provider>
  );
}
