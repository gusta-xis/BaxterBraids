import { useEffect, useState, createContext, useContext, useRef } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { MessageCircle, X } from "lucide-react";
import { api, read, err, fields, today, br, type Model } from "./admin/ui";
import { priceLabel, services, type Service } from "./data";
import "./connected.css";
import { Skeleton, Retry, useRefresh } from "./loading";
export const connected =
  import.meta.env.DEV &&
  (import.meta.env.MODE === "demo" || import.meta.env.VITE_PANEL_ENABLED === "true");
// A leitura de serviços em produção não habilita chat, rastreamento ou reservas da demo.
const remoteCatalog = connected || (import.meta.env.PROD && import.meta.env.VITE_LIVE_CATALOG === "true");
type PublicModel = Service &
  Partial<Pick<Model, "featured" | "minutes" | "subtitle">>;
const Catalog = createContext<PublicModel[]>(services);
const Sync = createContext({ pending: false, verified: true, failed: false });
export const useCatalog = () => useContext(Catalog);
export const useCatalogSync = () => useContext(Sync);
const key = "bb.catalog.v1";
const TTL = 30000;
function cached() {
  if (!connected) return;
  try {
    const entry = JSON.parse(sessionStorage.getItem(key) || "null");
    const age = Date.now() - entry?.at;
    if (
      age >= 0 &&
      age < TTL &&
      Array.isArray(entry?.rows) &&
      entry.rows.every(
        (s: PublicModel) =>
          typeof s?.id === "string" &&
          typeof s.name === "string" &&
          typeof s.price === "number" &&
          typeof s.image === "string",
      )
    )
      return entry.rows as PublicModel[];
  } catch {
    /* A consulta funciona mesmo com armazenamento bloqueado. */
  }
}
export function CatalogSlots() {
  const { pending, failed } = useCatalogSync();
  return pending && !failed ? <Skeleton kind="cards" /> : null;
}
export function LiveCatalog({ children }: { children: React.ReactNode }) {
  const [models, set] = useState<PublicModel[] | undefined>(cached);
  const [error, warn] = useState("");
  const [verified, verify] = useState(false);
  const stamp = useRef(0);
  const revision = useRef(0);
  const { pathname } = useLocation();
  async function refresh() {
    const n = ++revision.current;
    try {
      const rows = await read<PublicModel[]>("catalog");
      if (n !== revision.current) return;
      stamp.current = Date.now();
      set(rows);
      verify(true);
      warn("");
      if (connected) {
        try {
          sessionStorage.setItem(key, JSON.stringify({ at: stamp.current, rows }));
        } catch {
          /* Somente em memória. */
        }
      }
    } catch (e) {
      if (n === revision.current) {
        warn(err(e));
        verify(false);
      }
    }
  }
  useEffect(
    () => () => {
      revision.current++;
    },
    [],
  );
  useEffect(() => {
    if (remoteCatalog && Date.now() - stamp.current >= TTL) void refresh();
  }, [pathname]);
  useRefresh(remoteCatalog, TTL, refresh);
  if (!remoteCatalog) return children;
  return (
    <Catalog.Provider value={models ?? []}>
      <Sync.Provider value={{ pending: !models, verified, failed: !!error }}>
        {children}
        {error ? (
          <Retry
            message={
              error +
              (models
                ? " Catálogo da última consulta."
                : " Não foi possível consultar o catálogo.")
            }
            retry={refresh}
          />
        ) : models && !verified ? (
          <small className="bb-cached">Catálogo da última consulta</small>
        ) : null}
        {connected && <Chat />}
      </Sync.Provider>
    </Catalog.Provider>
  );
}
function Chat() {
  const [open, toggle] = useState(false),
    [log, set] = useState<{ text: string; mine: boolean }[]>([]),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const [syncError, report] = useState(""),
    [known, ready] = useState(false);
  const version = useRef(0);
  async function refresh() {
    if (busy) return;
    const n = ++version.current;
    try {
      const messages = await read<typeof log>("chat");
      if (n === version.current) {
        set(messages);
        report("");
        ready(true);
      }
    } catch (e) {
      if (n === version.current) report(err(e));
    }
  }
  useEffect(() => {
    if (open) void refresh();
    return () => {
      version.current++;
    };
  }, [open]);
  useRefresh(open, 8000, refresh);
  return (
    <div className="siteChat">
      {open && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget;
            wait(true);
            try {
              version.current++;
              set(await api("chat", fields(f)));
              report("");
              ready(true);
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
          {syncError && (
            <p role="alert">
              {syncError}{" "}
              <button
                type="button"
                className="button outline"
                onClick={refresh}
              >
                Tentar novamente
              </button>
            </p>
          )}
          {known && !log.length && (
            <input name="name" placeholder="Seu nome" required maxLength={80} />
          )}
          <input required name="text" placeholder="Mensagem" maxLength={2000} />
          {error}
          <button className="button" disabled={busy || !known}>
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
  const { pending, verified, failed } = useCatalogSync();
  if (failed && !item)
    return (
      <main className="confirmation">
        <Link className="button outline" to="/catalogo">
          Voltar ao catálogo
        </Link>
      </main>
    );
  if (pending || (!verified && !item)) return <Skeleton kind="detail" />;
  if (!item)
    return (
      <main className="confirmation">
        <div>
          <h1>Modelo indisponível</h1>
          <Link to="/catalogo">Ver catálogo</Link>
        </div>
      </main>
    );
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
        {priceLabel(item)} • {item.minutes} min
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
                  disabled={busy || !verified}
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
        <button className="button full" disabled={!verified}>
          Revisar solicitação
        </button>
      </section>
    </form>
  );
}
