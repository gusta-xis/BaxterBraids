import { useEffect, useRef, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Send,
  MessagesSquare,
  ArrowLeft,
  UserRound,
  Store,
  Bell,
  ShieldCheck,
  ImagePlus,
  X,
  CheckCheck,
  Check,
} from "lucide-react";
import { Heading, Query, Icon, usePanel, fields, upload, err, br } from "./ui";
const time = (n: number) =>
  new Date(n).toLocaleTimeString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  });
export function Messages() {
  const { data, run, busy, ask, stale } = usePanel(),
    [id, set] = useState(""),
    [q, search] = useState(""),
    [filter, choose] = useState("");
  const current = data.chats.find((c) => c.id === id);
  const history = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (history.current)
      history.current.scrollTop = history.current.scrollHeight;
  }, [id, current?.messages.length]);
  useEffect(() => {
    if (id && matchMedia("(max-width:940px)").matches) back.current?.focus();
  }, [id]);
  const list = data.chats
    .filter(
      (c) =>
        c.archived === (filter === "Arquivadas") &&
        c.name.toLowerCase().includes(q.toLowerCase()) &&
        (filter !== "Não lidas" || c.messages.some((m) => !m.mine && !m.seen)),
    )
    .sort((a, b) => b.messages.at(-1)!.at - a.messages.at(-1)!.at);
  return (
    <>
      <Heading
        title="Mensagens"
        sub="Responda suas clientes e acompanhe conversas."
      >
        {!stale&&<span className="online">Online</span>}
      </Heading>
      <div className={"chats " + (current ? "reading" : "")}>
        <section className="surface">
          <div className="line">
            <Query value={q} set={search} label="Buscar" />
            <select
              aria-label="Conversas"
              onChange={(e) => {
                choose(e.target.value);
                set("");
              }}
            >
              <option>Todas</option>
              <option>Não lidas</option>
              <option>Arquivadas</option>
            </select>
          </div>
          {list.map((c) => {
            const last = c.messages.at(-1)!;
            return (
              <button
                key={c.id}
                className={"contact " + (c.id === id ? "picked" : "")}
                aria-pressed={c.id === id}
                onClick={() => {
                  set(c.id);
                  void run("read", { id: c.id });
                }}
              >
                <div className="flex">
                  <b>{c.name}</b>
                  {c.messages.some((m) => !m.mine && !m.seen) && (
                    <i role="img" aria-label="Não lida" />
                  )}
                  <small>{time(last.at)}</small>
                </div>
                <p>{last.text}</p>
              </button>
            );
          })}
          {!list.length && <p className="empty">Nenhuma conversa.</p>}
        </section>
        {current ? (
          <section className="surface conversation">
            <div className="flex">
              <button
                className="backChat"
                ref={back}
                aria-label="Voltar às conversas"
                onClick={() => set("")}
              >
                <ArrowLeft />
              </button>
              <h3>{current.name}</h3>
              <Icon
                icon={current.archived ? ArchiveRestore : Archive}
                label={current.archived ? "Restaurar" : "Arquivar"}
                click={async () => {
                  if (
                    (current.archived ||
                      (await ask(
                        "Arquivar conversa?",
                        "Você poderá consultar o histórico de " +
                          current.name +
                          " no filtro Arquivadas.",
                        "Arquivar",
                      ))) &&
                    (await run("hide", { id }))
                  )
                    set("");
                }}
              />
            </div>
            <div
              className="history"
              role="log"
              ref={history}
              aria-label="Histórico da conversa"
            >
              {current.messages.map((m, i) => (
                <p className={m.mine ? "mine" : ""} key={i}>
                  {m.text}
                  <small>
                    {time(m.at)}{" "}
                    {m.mine && (
                      <>
                        {m.seen ? (
                          <CheckCheck size={16} />
                        ) : (
                          <Check size={16} />
                        )}
                        {m.seen ? "Lida" : "Enviada"}
                      </>
                    )}
                  </small>
                </p>
              ))}
            </div>
            <form
              className="line"
              key={id}
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.currentTarget;
                if (await run("send", { id, ...fields(f) })) f.reset();
              }}
            >
              <input
                required
                maxLength={2000}
                name="text"
                placeholder="Escreva uma mensagem"
                aria-label="Mensagem"
              />
              <button className="primary" aria-label="Enviar" disabled={busy}>
                <Send />
              </button>
            </form>
          </section>
        ) : (
          <div className="empty">
            <MessagesSquare size={48} />
            <p>Selecione uma conversa.</p>
          </div>
        )}
      </div>
    </>
  );
}
export function Preferences() {
  const { data, run, busy, warn } = usePanel(),
    p = data.profile,
    [photo, set] = useState(p.photo),
    [waiting, wait] = useState(false);
  const [blocked, block] = useState(() =>
    p.blocked
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  );
  const [date, pickDate] = useState("");
  function field(
    k: keyof typeof p,
    title: string,
    type = "text",
    required = false,
  ) {
    return (
      <label>
        {title}
        <input
          type={type}
          required={required}
          defaultValue={String(p[k])}
          name={k}
          readOnly={k === "email"}
        />
      </label>
    );
  }
  return (
    <>
      <Heading
        title="Configurações"
        sub="Gerencie seu perfil, horários e segurança."
      />
      <form
        className="stack prefs"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget,
            d = new FormData(f);
          void run(
            "profile",
            {
              ...fields(f),
              photo,
              blocked: blocked.join(","),
              days: d.getAll("days").map(Number),
              alerts: d.getAll("alerts"),
            },
            "Configurações salvas.",
          );
        }}
      >
        <section className="surface stack">
          <h3>
            <UserRound /> Perfil
          </h3>
          <div className="line">
            {photo ? (
              <img src={photo} alt="Perfil" />
            ) : (
              <span className="avatar">{p.name.slice(0, 1)}</span>
            )}
            <label className="profileUpload secondary">
              <ImagePlus />
              {waiting ? "Enviando…" : "Foto de perfil"}
              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    wait(true);
                    try {
                      set(await upload(f));
                    } catch (e) {
                      warn(err(e));
                    } finally {
                      wait(false);
                    }
                  }
                }}
              />
            </label>
          </div>
          <div className="pairs">
            {field("name", "Nome", "text", true)}
            {field("email", "E-mail", "email", true)}
            {field("phone", "Telefone", "tel")}
          </div>
        </section>
        <section className="surface stack">
          <h3>
            <Store /> Informações do negócio
          </h3>
          <div className="pairs">
            {field("business", "Nome comercial", "text", true)}
            {field("whatsapp", "WhatsApp", "tel")}
            {field("instagram", "Instagram")}
            {field("address", "Endereço")}
            {field("open", "Abertura", "time", true)}
            {field("close", "Fechamento", "time", true)}
            {field("pause", "Início do intervalo", "time")}
            {field("resume", "Fim do intervalo", "time")}
          </div>
          <b>Dias de atendimento</b>
          <div className="line checks">
            {"Dom Seg Ter Qua Qui Sex Sáb".split(" ").map((d, i) => (
              <label key={i}>
                <input
                  type="checkbox"
                  name="days"
                  value={i}
                  defaultChecked={p.days.includes(i)}
                />{" "}
                {d}
              </label>
            ))}
          </div>
          <div className="checks line">
            <label>
              Bloquear data
              <input
                type="date"
                value={date}
                onChange={(e) => pickDate(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="secondary"
              disabled={!date || blocked.includes(date)}
              onClick={() => {
                block([...blocked, date].sort());
                pickDate("");
              }}
            >
              Adicionar data
            </button>
            {blocked.map((d) => (
              <button
                type="button"
                className="secondary"
                key={d}
                aria-label={"Desbloquear " + br(d)}
                onClick={() => block(blocked.filter((v) => v !== d))}
              >
                {br(d)}
                <X size={18} />
              </button>
            ))}
          </div>
        </section>
        <section className="surface stack">
          <h3>
            <Bell /> Notificações
          </h3>
          <div className="line checks">
            {["Reservas", "Mensagens", "Alterações", "Cancelamentos"].map(
              (a) => (
                <label key={a}>
                  <input
                    type="checkbox"
                    name="alerts"
                    value={a}
                    defaultChecked={p.alerts.includes(a)}
                  />{" "}
                  {a}
                </label>
              ),
            )}
          </div>
        </section>
        <button className="primary" disabled={busy || waiting}>
          Salvar configurações
        </button>
      </form>
      <section className="surface stack security">
        <h3>
          <ShieldCheck /> Segurança
        </h3>
        <form
          className="pairs"
          onSubmit={(e) => {
            e.preventDefault();
            void run(
              "password",
              fields(e.currentTarget),
              "Senha alterada. Entre novamente.",
            );
          }}
        >
          <label>
            Senha atual
            <input type="password" name="current" required />
          </label>
          <label>
            Nova senha (mínimo de 12 caracteres)
            <input type="password" name="next" minLength={12} required />
          </label>
          <button className="primary">Alterar senha</button>
        </form>
        <button className="secondary" onClick={() => run("logout", {})}>
          Encerrar sessão
        </button>
        <h3>Atividades recentes</h3>
        {!data.audit.length && <small>Nenhuma atividade registrada.</small>}
        {data.audit.slice(0, 10).map((x, i) => (
          <small key={i}>{x}</small>
        ))}
      </section>
    </>
  );
}
