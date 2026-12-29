import { useEffect, useEffectEvent } from "react";
import "./loading.css";

// A aba em segundo plano não precisa consultar a API. O primeiro evento de
// retorno revalida os dados mesmo antes do próximo intervalo.
export function useRefresh(
  enabled: boolean,
  interval: number,
  refresh: () => void,
) {
  const run = useEffectEvent(refresh);
  useEffect(() => {
    if (!enabled) return;
    let last = 0;
    const tick = () => {
      if (!document.hidden && Date.now() - last > 500) {
        last = Date.now();
        run();
      }
    };
    const visible = () => {
      if (document.hidden) last = 0;
      else tick();
    };
    const timer = setInterval(tick, interval);
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("online", tick);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("online", tick);
      window.removeEventListener("focus", tick);
    };
  }, [enabled, interval]);
}
export function Skeleton({
  kind = "panel",
}: {
  kind?: "panel" | "login" | "cards" | "detail";
}) {
  return (
    <div aria-busy="true" className={"bb-wait wait-" + kind}>
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}
export function Retry({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div role="alert" className="bb-retry">
      <span>{message}</span>
      <button type="button" onClick={retry}>
        Tentar novamente
      </button>
    </div>
  );
}
