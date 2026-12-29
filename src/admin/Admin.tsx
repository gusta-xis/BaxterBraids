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
} from "lucide-react";
import { api, Context, err, fields, Query, type State } from "./ui";
import Catalog from "./Catalog";
import Agenda from "./Agenda";
import { Messages, Preferences } from "./Other";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/700.css";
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
    open(false);
    show("");
    search("");
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  useEffect(() => {
    let live = true;
    const expire = () => set(null);
    window.addEventListener("expired", expire);
    api("state")
      .then((d) => {
        if (live) set(d);
      })
      .catch((e) => {
        if (live && err(e) !== "Entre para continuar.") warn(err(e));
      })
      .finally(() => {
        if (live) load(false);
      });
    return () => {
      live = false;
      window.removeEventListener("expired", expire);
    };
  }, []);
  useEffect(() => {
    if (!data) return;
    const t = setInterval(() => {
      if (!lock.current)
        api("state")
          .then((d) => {
            if (!lock.current) set((old) => (old ? d : null));
          })
          .catch(() => warn("Não foi possível atualizar o painel."));
    }, 20000);
    return () => clearInterval(t);
  }, [!!data]);
  useEffect(() => {
    const t = setTimeout(() => tell(""), 3500);
    return () => clearTimeout(t);
  }, [info]);
  async function run(action: string, body: object, msg = "") {
    if (lock.current) return false;
    lock.current = true;
    wait(true);
    warn("");
    try {
      const d = await api(action, body);
      if (["logout", "password", "reset", "recover"].includes(action)) {
        set(null);
        reset(false);
        nav("/admin/login", { replace: true });
      } else set(d);
      tell(msg);
      return true;
    } catch (e) {
      warn(err(e));
      if (document.querySelector(".bb dialog[open]")) alert(err(e));
      return false;
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  const feedback = (error || info) && (
    <button
      className="toast"
      role="status"
      onClick={() => {
        warn("");
        tell("");
      }}
    >
      {error || info} ×
    </button>
  );
  if (loading) return <div className="bb empty">Carregando painel…</div>;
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
          <h2>
            {token
              ? "Nova senha"
              : recover
                ? "Recuperar senha"
                : "Painel administrativo"}
          </h2>
          {demo && <small>Demonstração local • dados fictícios</small>}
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
            <label>
              Senha
              <input
                required
                type="password"
                minLength={12}
                name="password"
                autoComplete={token ? "new-password" : "current-password"}
              />
            </label>
          )}
          <button className="primary" disabled={busy}>
            {token ? "Salvar senha" : recover ? "Enviar link" : "Entrar"}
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
    <Context.Provider value={{ data, run, busy }}>
      <div
        className="bb shell"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            open(false);
            show("");
          }
        }}
      >
        {menu && (
          <button
            aria-label="Fechar menu"
            className="veil"
            onClick={() => open(false)}
          />
        )}
        <aside className={menu ? "shown" : ""}>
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
        <main>
          <header className={"bar " + (home ? "home" : "")}>
            <button
              className="hamb"
              aria-label="Menu"
              onClick={() => open(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
            {home && (
              <Query
                value={q}
                set={search}
                label="Buscar por nome de trança..."
              />
            )}
            <button
              aria-label="Notificações"
              className="bell"
              onClick={() => show(pop === "bell" ? "" : "bell")}
            >
              <Bell />
              {!!data.notifications.length && <i />}
            </button>
            <button
              className="line"
              aria-label="Perfil"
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
                    <Link to="/admin/configuracoes">Configurações</Link>
                    <Link to="/">Ver site</Link>
                    <button onClick={logout}>Sair</button>
                  </>
                ) : (
                  <>
                    <b>Notificações</b>
                    {data.notifications.length ? (
                      <>
                        {data.notifications.map((x, i) => (
                          <span key={i}>{x}</span>
                        ))}
                        <button onClick={() => run("clear", {})}>
                          Marcar como lidas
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
        </main>
      </div>
    </Context.Provider>
  );
}
