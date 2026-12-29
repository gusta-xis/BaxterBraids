import { useEffect, useState, createContext, useContext } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { MessageCircle, X } from "lucide-react";
import { api, err, fields, today, br, type Model } from "./admin/ui";
import { money, services, type Service } from "./data";
import "./connected.css";
export const connected =
  (import.meta.env.DEV && import.meta.env.MODE === "demo") ||
  import.meta.env.VITE_PANEL_ENABLED === "true";
type PublicModel = Service &
  Partial<Pick<Model, "featured" | "minutes" | "subtitle">>;
const Catalog = createContext<PublicModel[]>(services);
export const useCatalog = () => useContext(Catalog);
export function LiveCatalog({ children }: { children: React.ReactNode }) {
  const [models, set] = useState<PublicModel[]>(),
    [error, warn] = useState("");
  const { pathname } = useLocation();
  useEffect(() => {
    if (!connected) return;
    let active = true;
    function refresh() {
      api("catalog")
        .then((d) => {
          if (active) {
            set(d);
            warn("");
          }
        })
        .catch((e) => {
          if (active) warn(err(e));
        });
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [pathname]);
  if (!connected) return children;
  if (!models) return <p role="status">{error || "Carregando catálogo…"}</p>;
  return (
    <Catalog.Provider value={models}>
      {children}
      <Chat />
    </Catalog.Provider>
  );
}
function Chat() {
  const [open, toggle] = useState(false),
    [log, set] = useState<{ text: string; mine: boolean }[]>([]),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    if (!open) return;
    let active = true;
    function refresh() {
      api("chat")
        .then((d) => {
          if (active) set(d);
        })
        .catch((e) => warn(err(e)));
    }
    refresh();
    const t = setInterval(refresh, 8000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [open]);
  return (
    <div className="siteChat">
      {open && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget;
            wait(true);
            try {
              set(await api("chat", fields(f)));
              f.reset();
              warn("");
            } catch (e) {
              warn(err(e));
            } finally {
              wait(false);
            }
          }}
        >
          <h3>Converse com a Baxter</h3>
          <small>Histórico vinculado a este navegador.</small>
          <div>
            {log.map((m, i) => (
              <p key={i}>
                <b>{m.mine ? "Baxter" : "Você"} · </b>
                {m.text}
              </p>
            ))}
          </div>
          {!log.length && (
            <input name="name" placeholder="Seu nome" required maxLength={80} />
          )}
          <input required name="text" placeholder="Mensagem" maxLength={2000} />
          {error}
          <button className="button" disabled={busy}>
            Enviar
          </button>
        </form>
      )}
      <button
        className="round"
        aria-label="Conversa com a Baxter"
        onClick={() => toggle(!open)}
      >
        {open ? <X /> : <MessageCircle />}
      </button>
    </div>
  );
}
export function LiveBooking({ review, wa }: { review?: boolean; wa: string }) {
  const { id } = useParams(),
    item = useCatalog().find((s) => s.id === id),
    nav = useNavigate(),
    loc = useLocation();
  const [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [sent, mark] = useState(false);
  const b = loc.state;
  if (!item?.minutes)
    return (
      <main className="confirmation">
        <div>
          <h1>Horário sob consulta</h1>
          <p>A duração deste modelo precisa ser revisada pela equipe.</p>
          <a className="button" href={wa}>
            Consultar pelo WhatsApp
          </a>{" "}
          <Link to="/catalogo">Ver catálogo</Link>
        </div>
      </main>
    );
  const summary = (
    <div className="summary">
      <h3>{item.name}</h3>
      <p>
        {money(item.price)} • {item.duration}
      </p>
      {review && b && (
        <b>
          {br(b.day)} às {b.time}
        </b>
      )}
    </div>
  );
  if (review)
    return (
      <main className="confirmation">
        <div>
          <h1>{sent ? "Solicitação pendente" : "Revisar solicitação"}</h1>
          {summary}
          {b && (
            <>
              <p>A confirmação depende da profissional.</p>
              {sent ? (
                <a
                  className="button full"
                  href={
                    wa +
                    "?text=" +
                    encodeURIComponent(
                      "Olá! Solicitei " +
                        item.name +
                        " para " +
                        br(b.day) +
                        " às " +
                        b.time +
                        ".",
                    )
                  }
                >
                  Continuar pelo WhatsApp
                </a>
              ) : (
                <button
                  className="button full"
                  disabled={busy}
                  onClick={async () => {
                    wait(true);
                    try {
                      await api("book", { ...b, service: id });
                      mark(true);
                    } catch (e) {
                      warn(err(e));
                    } finally {
                      wait(false);
                    }
                  }}
                >
                  Solicitar horário
                </button>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <Link
            className="button outline full"
            to={sent ? "/catalogo" : "/agendar/" + id}
          >
            {sent ? "Ver catálogo" : "Escolher horário"}
          </Link>
        </div>
      </main>
    );
  return (
    <form
      className="schedule wrap liveForm"
      onSubmit={(e) => {
        e.preventDefault();
        nav("/confirmacao/" + id, { state: fields(e.currentTarget) });
      }}
    >
      <section>
        <Link to={"/estilo/" + id}>← Voltar</Link>
        <h1>Escolha seu horário</h1>
        <label>
          Data
          <input type="date" required name="day" min={today()} />
        </label>
        <label>
          Horário de Brasília
          <input type="time" required name="time" />
        </label>
      </section>
      <section>
        {summary}
        <label>
          Seu nome
          <input required name="name" maxLength={80} />
        </label>
        <label>
          Telefone
          <input required name="phone" type="tel" maxLength={25} />
        </label>
        <label>
          Observações
          <textarea name="notes" maxLength={1000} />
        </label>
        <button className="button full">Revisar solicitação</button>
      </section>
    </form>
  );
}
