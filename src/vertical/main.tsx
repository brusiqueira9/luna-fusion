import React from "react";
import { createRoot } from "react-dom/client";
import VerticalApp from "./VerticalApp";
import "./vertical.css";

const rootEl = document.getElementById("root");
if (rootEl && !rootEl.hasAttribute("data-mounted")) {
  rootEl.setAttribute("data-mounted", "true");
  createRoot(rootEl).render(<VerticalApp />);
}
