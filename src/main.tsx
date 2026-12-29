import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles.css";

import { Route, Routes } from "react-router-dom";
const Admin = React.lazy(() => import("./admin/Admin"));
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <React.Suspense fallback="Carregando…">
        <Routes>
          <Route path="/admin/*" element={<Admin />} />
          <Route path="*" element={<App />} />
        </Routes>
      </React.Suspense>
    </BrowserRouter>
  </React.StrictMode>,
);
