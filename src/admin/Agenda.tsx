import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  EllipsisVertical,
  Eye,
  List,
  OctagonX,
  Pencil,
  Plus,
  CalendarX2,
} from "lucide-react";
import {
  br,
  today,
  Heading,
  Stats,
  Icon,
  Modal,
  Query,
  usePage,
  usePanel,
  fields,
  type Booking,
} from "./ui";
const statuses = ["Confirmado", "Pendente", "Cancelado", "Concluído"];
export default function Agenda() {
  const { data, run, busy, ask } = usePanel(),
    [month, set] = useState(today().slice(0, 7)),
    [day, pick] = useState(""),
    [all, period] = useState(false),
    [query, search] = useState(""),
    [status, filter] = useState(""),
    [item, select] = useState<Booking | null | undefined>(),
    [view, read] = useState(false);
  const start = new Date(month + "-01T12:00:00"),
    year = start.getFullYear(),
    m = start.getMonth(),
    count = new Date(year, m + 1, 0).getDate();
  function move(n: number) {
    set(new Date(Date.UTC(year, m + n, 1)).toISOString().slice(0, 7));
    pick("");
    period(false);
  }
  const sorted = [...data.bookings].sort((a, b) =>
    (a.day + a.time).localeCompare(b.day + b.time),
  );
  const list = sorted.filter((b) => all || b.day.startsWith(month));
  const selected = list.filter((b) => !day || b.day === day);
  const next = selected.filter(
    (b) =>
      day ||
      (new Date(b.day + "T" + b.time + ":00-03:00").getTime() > Date.now() &&
        ["Confirmado", "Pendente"].includes(b.status)),
  );
  const { rows, pager } = usePage(
    selected.filter(
      (b) =>
        (!status || b.status === status) &&
        b.name.toLowerCase().includes(query.toLowerCase()),
    ),
    4,
    query + status + month + day + all,
  );
  const badge = (b: Booking) => (
    <span className={"badge " + b.status}>{b.status}</span>
  );
  function open(b: Booking | null, details = false) {
    read(details);
    select(b);
  }
  const total = (s: string) => list.filter((b) => b.status === s).length;
  return (
    <>
      <Heading
        title="Agendamentos"
        sub="Gerencie seus agendamentos e acompanhe sua agenda."
      >
        <div className="line">
          <button
            className="primary newBooking"
            aria-label="Novo agendamento"
            onClick={() => open(null)}
          >
            <Plus />
            Agendar
          </button>
          <select
            aria-label="Período"
            value={all ? "all" : "month"}
            onChange={(e) => {
              period(e.target.value === "all");
              pick("");
            }}
          >
            <option value="month">
              {month === today().slice(0, 7)
                ? "Este mês"
                : month.split("-").reverse().join("/")}
            </option>
            <option value="all">Todos</option>
          </select>
        </div>
      </Heading>
      <Stats
        items={[
          [CalendarDays, "Total de Agendamentos", list.length],
          [CircleCheck, "Confirmados", total("Confirmado")],
          [Clock, "Pendentes", total("Pendente")],
          [OctagonX, "Cancelados", total("Cancelado")],
        ]}
      />
      <div className="agenda">
        <section className="surface calendar">
          <h3>
            <CalendarDays /> Calendário
          </h3>
          <div className="line">
            <Icon
              label="Mês anterior"
              icon={ChevronLeft}
              click={() => move(-1)}
            />
            <input
              type="month"
              aria-label="Mês"
              value={month}
              onChange={(e) => {
                if (e.target.value) {
                  set(e.target.value);
                  pick("");
                  period(false);
                }
              }}
            />
            <Icon
              label="Próximo mês"
              icon={ChevronRight}
              click={() => move(1)}
            />
          </div>
          <div className="days">
            {"Dom Seg Ter Qua Qui Sex Sáb".split(" ").map((x) => (
              <span key={x}>{x}</span>
            ))}
            {Array.from({ length: count }, (_, i) => {
              const d = month + "-" + String(i + 1).padStart(2, "0"),
                has = list.some((b) => b.day === d);
              return (
                <button
                  key={i}
                  style={{
                    gridColumnStart: i === 0 ? start.getDay() + 1 : undefined,
                  }}
                  aria-label={br(d) + (has ? " com agendamento" : "")}
                  aria-pressed={day === d}
                  aria-current={d === today() ? "date" : undefined}
                  className={(has ? "has " : "") + (d === day ? "picked" : "")}
                  onClick={() => pick(day === d ? "" : d)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </section>
        <section className="surface upcoming">
          <h3>
            <Clock />
            {day ? br(day) : "Próximos Agendamentos"}
            {day && (
              <button className="resetDay" onClick={() => pick("")}>
                Ver todos
              </button>
            )}
          </h3>
          {next.slice(0, 3).map((b) => (
            <button
              key={b.id}
              className="appointment"
              onClick={() => open(b, true)}
            >
              <img src={b.model.image} alt="" />
              <span>
                <b>{b.name}</b>
                <br />
                <CalendarDays size={18} /> {br(b.day)} • {b.time}
                <br />
                {b.model.name}
              </span>
              {badge(b)}
              <EllipsisVertical />
            </button>
          ))}
          {!next.length && (
            <p className="empty">Nenhum agendamento neste período.</p>
          )}
        </section>
      </div>
      <section className="surface listing">
        <div className="flex">
          <div className="line">
            <List />
            {day ? "Agendamentos do dia" : "Todos os agendamentos"}
          </div>
          <div className="line tools">
            <Query value={query} set={search} label="Buscar cliente..." />
            <select
              aria-label="Status"
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">Todos</option>
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="scroll">
          <table className="bookingTable" aria-label="Agendamentos">
            <thead>
              <tr>
                {["Cliente", "Serviço", "Data e Hora", "Status", "Ações"].map(
                  (x) => (
                    <th scope="col" key={x}>
                      {x}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div className="line">
                      <img src={b.model.image} alt="" />
                      {b.name}
                    </div>
                  </td>
                  <td data-label="Serviço">{b.model.name}</td>
                  <td data-label="Data e hora">
                    {br(b.day)} • {b.time}
                  </td>
                  <td>{badge(b)}</td>
                  <td>
                    <div className="line">
                      <Icon
                        icon={Eye}
                        label="Detalhes"
                        click={() => open(b, true)}
                      />
                      <Icon
                        icon={Pencil}
                        label="Editar"
                        click={() => open(b)}
                      />
                      {b.status !== "Cancelado" && (
                        <Icon
                          red
                          icon={CalendarX2}
                          label="Cancelar"
                          click={async () => {
                            if (
                              await ask(
                                "Cancelar agendamento?",
                                b.name +
                                  " • " +
                                  br(b.day) +
                                  " às " +
                                  b.time +
                                  ". O horário ficará livre para outra reserva.",
                                "Cancelar agendamento",
                              )
                            )
                              void run(
                                "booking",
                                { ...b, status: "Cancelado" },
                                "Agendamento cancelado.",
                              );
                          }}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {pager}
      {item !== undefined && (
        <Modal
          title={
            view ? "Detalhes" : item ? "Editar agendamento" : "Novo agendamento"
          }
          close={() => select(undefined)}
        >
          {view && item ? (
            <div className="stack bookingDetail">
              <img src={item.model.image} alt={item.model.name} />
              <h3>
                {item.name}
                {item.phone && " • " + item.phone}
              </h3>
              <p>
                {item.model.name} • {br(item.day)} às {item.time}
              </p>
              {badge(item)}
              <p>Observações da cliente — {item.notes || "Nenhuma"}</p>
              <p>Notas internas — {item.internal || "Nenhuma"}</p>
              <button className="primary" onClick={() => read(false)}>
                Editar agendamento
              </button>
            </div>
          ) : (
            <form
              className="pairs"
              onSubmit={async (e) => {
                e.preventDefault();
                const b = fields(e.currentTarget);
                if (
                  b.status === "Cancelado" &&
                  item?.status !== "Cancelado" &&
                  !(await ask(
                    "Cancelar agendamento?",
                    b.name +
                      " • " +
                      br(b.day) +
                      " às " +
                      b.time +
                      ". O horário ficará livre para outra reserva.",
                    "Cancelar agendamento",
                  ))
                )
                  return;
                if (
                  await run("booking", { ...item, ...b }, "Agendamento salvo.")
                ) {
                  select(undefined);
                  set(b.day.slice(0, 7));
                  pick("");
                }
              }}
            >
              <label>
                Cliente
                <input required name="name" defaultValue={item?.name} />
              </label>
              <label>
                Telefone
                <input name="phone" defaultValue={item?.phone} />
              </label>
              <label>
                Serviço
                <select
                  required
                  name="service"
                  disabled={!!item}
                  defaultValue={item?.service}
                >
                  {(item
                    ? [item.model]
                    : data.catalog.filter((s) => s.active && s.minutes)
                  ).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select name="status" defaultValue={item?.status || "Pendente"}>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Data
                <input
                  type="date"
                  required
                  name="day"
                  defaultValue={item?.day || day || today()}
                />
              </label>
              <label>
                Horário de Brasília
                <input
                  type="time"
                  required
                  name="time"
                  defaultValue={item?.time}
                />
              </label>
              <label>
                Observações da cliente
                <textarea name="notes" defaultValue={item?.notes} />
              </label>
              <label>
                Notas internas
                <textarea name="internal" defaultValue={item?.internal} />
              </label>
              <button className="primary" disabled={busy}>
                Salvar
              </button>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
