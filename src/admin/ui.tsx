import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Service } from "../data";
export type Model = Service & {
  active: boolean;
  featured: boolean;
  minutes: number | null;
  subtitle: string;
};
export type Booking = {
  id: string;
  name: string;
  service: string;
  day: string;
  time: string;
  phone: string;
  notes: string;
  internal: string;
  status: string;
  model: Model;
};
export type State = {
  catalog: Model[];
  bookings: Booking[];
  profile: {
    name: string;
    email: string;
    phone: string;
    photo: string;
    business: string;
    instagram: string;
    whatsapp: string;
    address: string;
    open: string;
    close: string;
    pause: string;
    resume: string;
    days: number[];
    alerts: string[];
    blocked: string;
  };
  notifications: string[];
  audit: string[];
  chats: {
    id: string;
    name: string;
    archived: boolean;
    messages: { text: string; at: number; mine: boolean; seen: boolean }[];
  }[];
  views: number;
  rating: number | null;
};
export const Context = createContext<{
  data: State;
  run: (action: string, body: object, msg?: string) => Promise<boolean>;
  busy: boolean;
}>(null!);
export const usePanel = () => useContext(Context);
export async function api(path: string, body?: object) {
  const file = body instanceof File;
  const r = await fetch("/api/panel/" + path, {
    cache: "no-store",
    method: body ? "POST" : "GET",
    headers: body
      ? { "Content-Type": file ? body.type : "application/json" }
      : {},
    body: file ? body : JSON.stringify(body),
  });
  if (r.status === 401) window.dispatchEvent(new Event("expired"));
  if (!r.headers.get("content-type")?.includes("application/json"))
    throw Error(
      r.status === 429
        ? "Muitas tentativas. Aguarde um minuto."
        : "API indisponível. Verifique o servidor.",
    );
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "Falha ao salvar.");
  return result;
}
export const err = (e: unknown) =>
  e instanceof Error ? e.message : "Falha na conexão.";
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(
    new Date(),
  );
export const br = (day: string) => day.split("-").reverse().join("/");
export function Icon({
  icon: I,
  label,
  click,
  red = false,
}: {
  icon: LucideIcon;
  label: string;
  click: () => void;
  red?: boolean;
}) {
  return (
    <button
      type="button"
      className={"ico " + (red ? "red" : "")}
      title={label}
      aria-label={label}
      onClick={click}
    >
      <I size={19} />
    </button>
  );
}
export function Modal({
  children,
  close,
  title,
}: {
  children: ReactNode;
  close: () => void;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog aria-label={title} ref={ref} onCancel={close}>
      <div className="flex">
        <h2>{title}</h2>
        <Icon icon={X} label="Fechar" click={close} />
      </div>
      {children}
    </dialog>
  );
}
export function Heading({
  title,
  sub,
  children,
}: {
  title: ReactNode;
  sub: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex heading">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {children}
    </div>
  );
}
export function Stats({
  items,
}: {
  items: [LucideIcon, string, number | string | null][];
}) {
  return (
    <div className="stats">
      {items.map(([I, label, value]) => (
        <div className="surface" key={label}>
          <I />
          <div>
            <span>{label}</span>
            <strong>{value ?? "—"}</strong>
          </div>
        </div>
      ))}
    </div>
  );
}
export function Query({
  value,
  set,
  label,
}: {
  value: string;
  set: (v: string) => void;
  label: string;
}) {
  return (
    <label className="query">
      <Search size={22} />
      <input
        aria-label={label}
        type="search"
        value={value}
        placeholder={label}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
export function usePage<T>(all: T[], size: number, key: string) {
  const [n, set] = useState(1);
  useEffect(() => set(1), [key]);
  const count = Math.max(1, Math.ceil(all.length / size)),
    page = Math.min(count, n),
    start = (page - 1) * size;
  return {
    rows: all.slice(start, start + size),
    pager: all.length ? (
      <div className="flex pager">
        <span>
          Mostrando {start + 1}–{Math.min(start + size, all.length)} de{" "}
          {all.length} resultados
        </span>
        <div className="line">
          <Icon
            icon={ChevronLeft}
            label="Anterior"
            click={() => set(Math.max(1, page - 1))}
          />
          {Array.from({ length: count }, (_, i) => i + 1)
            .filter((i) => Math.abs(page - i) < 3)
            .map((i) => (
              <button
                className={"ico " + (i === page ? "picked" : "")}
                key={i}
                onClick={() => set(i)}
              >
                {i}
              </button>
            ))}
          <Icon
            icon={ChevronRight}
            label="Próxima"
            click={() => set(Math.min(count, page + 1))}
          />
        </div>
      </div>
    ) : (
      <p className="empty">Nenhum resultado encontrado.</p>
    ),
  };
}
export async function upload(file: File) {
  if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 5242880)
    throw Error("Selecione JPG ou PNG de até 5 MB.");
  return (await api("photo", file)).url as string;
}
export const fields = (f: HTMLFormElement) =>
  Object.fromEntries(new FormData(f)) as Record<string, string>;
