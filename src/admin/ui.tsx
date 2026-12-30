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
import { presentCatalog } from "../catalog";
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
  stale: boolean;
  error: string;
  warn: (message: string) => void;
  ask: (title: string, description: string, action: string) => Promise<boolean>;
}>(null!);
export const usePanel = () => useContext(Context);
// Compartilha apenas leituras ainda em andamento. Nunca armazena respostas privadas.
const pending = new Map<string, Promise<unknown>>();
export function read<T>(path: "catalog" | "state" | "chat"): Promise<T> {
  const current = pending.get(path);
  if (current) return current as Promise<T>;
  const request = api(path).finally(() => {
    if (pending.get(path) === request) pending.delete(path);
  });
  pending.set(path, request);
  return request;
}
export class AccessDenied extends Error {}
export async function api(path: string, body?: object) {
  if (body) pending.delete(path === "chat" ? "chat" : "state");
  const file = body instanceof File;
  const endpoint = import.meta.env.DEV
    ? "/api/panel/" + path
    : path === "catalog" ? "/api/catalog" : "/api/panel?route=" + encodeURIComponent(path);
  const r = await fetch(endpoint, {
    cache: "no-store",
    signal: body ? undefined : AbortSignal.timeout(12000),
    method: body ? "POST" : "GET",
    headers: body
      ? { "Content-Type": file ? body.type : "application/json" }
      : {},
    body: file ? body : JSON.stringify(body),
  });
  if ((r.status === 401 || r.status === 403) && path !== "login") {
    if (body) window.dispatchEvent(new Event("expired"));
    throw new AccessDenied(
      r.status === 403 ? "Acesso não autorizado." : "Entre para continuar.",
    );
  }
  if (!r.headers.get("content-type")?.includes("application/json"))
    throw Error(
      r.status === 429
        ? "Muitas tentativas. Aguarde um minuto."
        : "API indisponível. Verifique o servidor.",
    );
  const result = await r.json().catch(() => {
    throw Error("Resposta inválida do servidor.");
  });
  if (!r.ok) throw Error(result.error || "Falha ao salvar.");
  if (
    !body &&
    (path === "state"
      ? !result?.profile ||
        !["catalog", "bookings", "chats", "notifications", "audit"].every((k) =>
          Array.isArray(result[k]),
        )
      : !Array.isArray(result))
  )
    throw Error("Dados indisponíveis. Verifique o servidor.");
  if (import.meta.env.PROD) {
    if (path === "catalog") return presentCatalog(result);
    if (Array.isArray(result?.catalog)) result.catalog = presentCatalog(result.catalog);
  }
  return result;
}
export const err = (e: unknown) =>
  e instanceof TypeError || (e instanceof Error && e.name === "TimeoutError")
    ? "Não foi possível conectar ao servidor."
    : e instanceof Error
      ? e.message
      : "Falha na conexão.";
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(
    new Date(),
  );
export const br = (day: string) => day.split("-").reverse().join("/");
export function Icon({
  icon: I,
  label,
  click,
  disabled,
  red = false,
}: {
  icon: LucideIcon;
  label: string;
  click: () => void;
  disabled?: boolean;
  red?: boolean;
}) {
  return (
    <button
      type="button"
      className={"ico " + (red ? "red" : "")}
      title={label}
      disabled={disabled}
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
  const { error, warn } = usePanel();
  useEffect(() => {
    const dialog = ref.current!;
    warn("");
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={() => {
        warn("");
        close();
      }}
    >
      <div className="flex">
        <h2>{title}</h2>
        <Icon
          icon={X}
          label="Fechar"
          click={() => {
            warn("");
            close();
          }}
        />
      </div>
      {children}
      {error && (
        <p role="alert" className="formError">
          {error}
        </p>
      )}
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
            <strong
              aria-label={value === null ? "Sem dados" : undefined}
              title={value === null ? "Sem dados" : undefined}
            >
              {value ?? "—"}
            </strong>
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
  compact,
}: {
  value: string;
  set: (v: string) => void;
  label: string;
  compact?: string;
}) {
  const [short, change] = useState(
    () => matchMedia("(max-width:600px)").matches,
  );
  useEffect(() => {
    if (!compact) return;
    const screen = matchMedia("(max-width:600px)");
    const update = () => change(screen.matches);
    screen.addEventListener("change", update);
    return () => screen.removeEventListener("change", update);
  }, [compact]);
  return (
    <label className="query">
      <Search size={22} />
      <input
        aria-label={label}
        type="search"
        value={value}
        placeholder={short && compact ? compact : label}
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
            disabled={page === 1}
            click={() => set(Math.max(1, page - 1))}
          />
          {Array.from({ length: count }, (_, i) => i + 1)
            .filter((i) => Math.abs(page - i) < 3)
            .map((i) => (
              <button
                className={"ico " + (i === page ? "picked" : "")}
                key={i}
                aria-label={"Página " + i}
                aria-current={i === page ? "page" : undefined}
                onClick={() => set(i)}
              >
                {i}
              </button>
            ))}
          <Icon
            icon={ChevronRight}
            label="Próxima"
            disabled={page === count}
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
  if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 4194304)
    throw Error("Selecione JPG ou PNG de até 4 MB.");
  return (await api("photo", file)).url as string;
}
export const fields = (f: HTMLFormElement) =>
  Object.fromEntries(new FormData(f)) as Record<string, string>;
