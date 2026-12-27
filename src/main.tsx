import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import Widget from "./Widget";
import { getCurrentWindow } from "@tauri-apps/api/window";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    {getCurrentWindow().label === "widget" ? <Widget /> : <App />}
  </React.StrictMode>,
);
