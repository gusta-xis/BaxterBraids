import { useState } from "react";
import {
  CalendarDays,
  Copy,
  Eye,
  ImagePlus,
  LayoutGrid,
  MessagesSquare,
  Pencil,
  Plus,
  Star,
  Trash2,
  Brush,
  SlidersHorizontal,
} from "lucide-react";
import {
  Heading,
  Icon,
  Modal,
  Query,
  Stats,
  usePanel,
  upload,
  err,
  fields,
  usePage,
  type Model,
} from "./ui";
import { money } from "../data";
const categories = ["Box braids", "Nagô", "Com cachos"];
function Editor({ item, done }: { item?: Model; done: () => void }) {
  const { run, busy } = usePanel(),
    [image, set] = useState(item?.image || ""),
    [pending, wait] = useState(false),
    [error, warn] = useState("");
  async function choose(f?: File) {
    if (!f || pending) return;
    wait(true);
    warn("");
    try {
      set(await upload(f));
    } catch (e) {
      warn(err(e));
    } finally {
      wait(false);
    }
  }
  return (
    <form
      className="editor"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget,
          b = fields(form);
        if (!image) return warn("Adicione uma fotografia.");
        const minutes = Number(b.minutes);
        if (
          await run(
            "save",
            {
              ...item,
              ...b,
              image,
              minutes,
              price: Number(b.price.replace(",", ".")),
              duration:
                minutes === item?.minutes
                  ? item.duration
                  : Math.floor(minutes / 60) +
                    "h" +
                    (minutes % 60 ? (minutes % 60) + "min" : ""),
              active: !!b.active,
              featured: !!b.featured,
              care: item?.care || "",
            },
            "Trança salva.",
          )
        ) {
          form.reset();
          set("");
          done();
        }
      }}
    >
      <div className="photoBox">
        <label
          className="drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void choose(e.dataTransfer.files[0]);
          }}
        >
          <input
            type="file"
            accept="image/jpeg,image/png"
            aria-label="Fotografia"
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {image ? (
            <img src={image} alt="Prévia" />
          ) : (
            <>
              <ImagePlus size={56} />
              <b>{pending ? "Enviando…" : "Clique para enviar uma foto"}</b>
              <small>
                ou arraste e solte aqui
                <br />
                (PNG, JPG até 5 MB)
              </small>
            </>
          )}
        </label>
        {image && (
          <button type="button" onClick={() => set("")}>
            Remover foto
          </button>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
      <div className="pairs">
        <label>
          Título da Trança*
          <input
            name="name"
            required
            maxLength={120}
            placeholder="Ex.: Knotless"
            defaultValue={item?.name}
          />
        </label>
        <label>
          Subtítulo
          <input
            name="subtitle"
            placeholder="Ex.: Tranças com acabamento impecável"
            defaultValue={item?.subtitle}
          />
        </label>
        <label>
          Preço*
          <input
            name="price"
            required
            inputMode="decimal"
            pattern="[0-9]+([.,][0-9]{1,2})?"
            placeholder="R$ 0,00"
            defaultValue={item?.price}
          />
        </label>
        <label>
          Duração (min)*
          <input
            type="number"
            required
            min="1"
            max="1439"
            name="minutes"
            placeholder={
              item?.minutes === null ? "Revisar duração" : "Ex.: 120"
            }
            defaultValue={item?.minutes ?? ""}
          />
        </label>
        <label>
          Manutenção
          <input
            list="terms"
            name="maintenance"
            placeholder="Ex.: 4 semanas"
            defaultValue={item?.maintenance}
          />
          <datalist id="terms">
            <option>3–5 sem.</option>
            <option>4–6 sem.</option>
          </datalist>
        </label>
        <label>
          Sobre o Modelo
          <textarea
            name="description"
            placeholder="Conte um pouco sobre este modelo..."
            defaultValue={item?.description}
          />
        </label>
      </div>
      <div className="formFoot">
        <button className="primary" disabled={pending || busy}>
          <Plus />
          {item ? "Salvar alterações" : "Cadastrar Trança"}
        </button>
        <select
          name="category"
          aria-label="Categoria"
          defaultValue={item?.category}
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <label>
          <input
            type="checkbox"
            name="active"
            defaultChecked={item?.active ?? true}
          />{" "}
          Ativo
        </label>
        <label>
          <input
            type="checkbox"
            name="featured"
            defaultChecked={item?.featured}
          />{" "}
          Destaque
        </label>
      </div>
    </form>
  );
}
export default function Catalog({
  dashboard = false,
  q,
  search,
}: {
  dashboard?: boolean;
  q: string;
  search: (v: string) => void;
}) {
  const { data: d, run } = usePanel(),
    [status, filter] = useState("Todos"),
    [cat, category] = useState(""),
    [edit, set] = useState<Model | null | undefined>();
  const all = d.catalog.filter(
    (s) =>
      s.name.toLowerCase().includes(q.toLowerCase()) &&
      (!cat || s.category === cat) &&
      (status === "Todos" || s.active === (status === "Ativo")),
  );
  const { rows, pager } = usePage(all, dashboard ? 4 : 6, q + status + cat);
  const tools = (
    <div className="line tools">
      <Query value={q} set={search} label="Buscar Trança..." />
      <select
        aria-label="Status"
        value={status}
        onChange={(e) => filter(e.target.value)}
      >
        <option>Todos</option>
        <option>Ativo</option>
        <option>Inativo</option>
      </select>
      <label className="category" title={cat || "Categoria"}>
        <SlidersHorizontal color={cat ? "#a3cb66" : "white"} />
        <select
          aria-label="Filtrar categoria"
          value={cat}
          onChange={(e) => category(e.target.value)}
        >
          <option value="">Categorias</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
    </div>
  );
  const badge = (s: Model) => (
    <button
      title={s.active ? "Desativar" : "Ativar"}
      className={"badge " + (!s.active ? "off" : "")}
      onClick={() => {
        if (!s.active || confirm("Desativar " + s.name + "?"))
          void run("toggle", { id: s.id }, "Status atualizado.");
      }}
    >
      {s.active ? "Ativo" : "Inativo"}
    </button>
  );
  const actions = (s: Model) => (
    <div className="line">
      <Icon label="Editar" icon={Pencil} click={() => set(s)} />
      <Icon
        label="Duplicar"
        icon={Copy}
        click={() => run("copy", { id: s.id }, "Cópia inativa criada.")}
      />
      <Icon
        red
        label="Arquivar"
        icon={Trash2}
        click={() => {
          if (confirm("Arquivar " + s.name + "?"))
            void run("archive", { id: s.id }, "Modelo arquivado.");
        }}
      />
    </div>
  );
  const sub = "Gerencie os modelos já cadastrados.";
  return (
    <>
      {dashboard ? (
        <Heading
          title={
            <>
              Olá, {d.profile.name.split(" ")[0]}
              <em>!</em>
            </>
          }
          sub="Gerencie suas tranças, agendamentos e muito mais."
        >
          <span className="online">Seu perfil está ativo</span>
        </Heading>
      ) : (
        <>
          <Heading title="Minhas Tranças" sub={sub}>
            <button className="primary" onClick={() => set(null)}>
              <Plus />
              Cadastrar Trança
            </button>
          </Heading>
          {tools}
        </>
      )}
      <Stats
        items={[
          [Brush, "Total de Tranças", d.catalog.length],
          dashboard
            ? [CalendarDays, "Agendamentos", d.bookings.length]
            : [
                Star,
                "Em Destaque",
                d.catalog.filter((s) => s.featured && s.active).length,
              ],
          dashboard
            ? [
                MessagesSquare,
                "Mensagens",
                d.chats.reduce((n, c) => n + c.messages.length, 0),
              ]
            : [Eye, "Visualizações", d.views],
          [Star, "Avaliações", d.rating],
        ]}
      />
      {dashboard && !q && (
        <section className="surface register">
          <h2>
            <Plus /> Cadastrar Trança
          </h2>
          <p>Adicione uma nova trança ao seu catálogo.</p>
          <Editor done={() => {}} />
        </section>
      )}
      {dashboard ? (
        <section className="surface listing">
          <div className="flex">
            <div className="line">
              <LayoutGrid />
              <div>
                Minhas Tranças<small>{sub}</small>
              </div>
            </div>
            {tools}
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Foto",
                    "Título",
                    "Preço",
                    "Duração",
                    "Manutenção",
                    "Status",
                    "Ações",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <img src={s.image} alt="" />
                    </td>
                    <td>{s.name}</td>
                    <td>{money(s.price)}</td>
                    <td>{s.minutes ? s.duration : "Revisar"}</td>
                    <td>{s.maintenance}</td>
                    <td>{badge(s)}</td>
                    <td>{actions(s)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pager}
        </section>
      ) : (
        <>
          <div className="models">
            {rows.map((s) => (
              <article className="surface" key={s.id}>
                <img alt={s.name} src={s.image} />
                {badge(s)}
                <h3 title={s.name}>{s.name}</h3>
                <div>
                  <span>{money(s.price)}</span> •{" "}
                  {s.minutes ? s.duration : "Revisar duração"}
                </div>
                <p>{s.subtitle || s.description}</p>
                {actions(s)}
              </article>
            ))}
          </div>
          {pager}
        </>
      )}
      {edit !== undefined && (
        <Modal
          title={edit ? "Editar trança" : "Cadastrar Trança"}
          close={() => set(undefined)}
        >
          <Editor item={edit || undefined} done={() => set(undefined)} />
        </Modal>
      )}
    </>
  );
}
