import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes, useMatch } from "react-router-dom";
import App from "./App";
import "./styles.css";
import "./legal.css";
import { connected } from "./Connected";
import { Skeleton } from "./loading";

function PageTitle() {
  const admin = Boolean(useMatch("/admin/*")) && connected;
  React.useEffect(() => {
    document.title = admin ? "Baxter Braids | Administração" : "Baxter Braids";
  }, [admin]);
  return null;
}

const Admin = import.meta.env.DEV && connected ? React.lazy(() => import("./admin/Admin")) : null;
// O Vite na porta 5173 só serve a interface pública. A sessão da
// demonstração e a API usam a mesma origem em 127.0.0.1:5174.
const localDemo =
  import.meta.env.DEV &&
  (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
  ((location.port === "5173" &&
    import.meta.env.VITE_PANEL_ENABLED !== "true" &&
    /^\/admin(?:\/|$)/i.test(location.pathname)) ||
    (location.port === "5174" &&
      import.meta.env.MODE === "demo" &&
      location.hostname === "localhost"));

if (localDemo) {
  location.replace("http://127.0.0.1:5174" + location.pathname);
} else
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <BrowserRouter>
        <PageTitle />
        <React.Suspense
          fallback={
            <Skeleton
              kind={location.pathname === "/admin/login" ? "login" : "panel"}
            />
          }
        >
          <Routes>
            {Admin && <Route path="/admin/*" element={<Admin />} />}
            <Route path="*" element={<App />} />
          </Routes>
        </React.Suspense>
      </BrowserRouter>
    </React.StrictMode>,
  );
