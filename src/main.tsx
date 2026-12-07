import React from "react";
import { createRoot, Root } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

const CSS_HREF = "/luna-painel/fusion/luna-fusion.css?v=20261201-onda34";
const FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300..700;1,9..40,400&family=JetBrains+Mono:wght@400;500&family=Outfit:wght@200;300;400;500;600&display=swap";

function aplicarIdentidadeNavegador() {
  if (typeof document === "undefined" || !document.head) return;
  try {
    document.title = "Luna";
    // Remove favicons e manifest padrão do Home Assistant para instalar PWA como Luna
    document.head
      .querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')
      .forEach((el) => {
        if (!el.hasAttribute("data-luna-brand")) el.remove();
      });

    // Atualiza theme-color para Obsidiana (#08090d)
    let metaTheme = document.head.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
    if (!metaTheme) {
      metaTheme = document.createElement("meta");
      metaTheme.name = "theme-color";
      document.head.appendChild(metaTheme);
    }
    metaTheme.content = "#08090d";

    if (!document.head.querySelector('link[data-luna-brand="manifest"]')) {
      const m = document.createElement("link");
      m.rel = "manifest";
      m.href = "/luna-painel/identidade/luna-fusion.webmanifest?v=20261120-5";
      m.setAttribute("data-luna-brand", "manifest");
      document.head.appendChild(m);
    }

    if (!document.head.querySelector('link[data-luna-brand="svg"]')) {
      const icones: Array<{ id: string; rel: string; type?: string; sizes?: string; href: string }> = [
        { id: "svg", rel: "icon", type: "image/svg+xml", href: "/luna-painel/identidade/favicons/favicon.svg" },
        { id: "p32", rel: "icon", type: "image/png", sizes: "32x32", href: "/luna-painel/identidade/favicons/favicon-32x32.png" },
        { id: "p16", rel: "icon", type: "image/png", sizes: "16x16", href: "/luna-painel/identidade/favicons/favicon-16x16.png" },
        { id: "ico", rel: "shortcut icon", href: "/luna-painel/identidade/favicons/favicon.ico" },
        { id: "apple", rel: "apple-touch-icon", sizes: "180x180", href: "/luna-painel/identidade/app-icons/apple-touch-icon.png" },
      ];
      for (const ic of icones) {
        const link = document.createElement("link");
        link.rel = ic.rel;
        if (ic.type) link.type = ic.type;
        if (ic.sizes) link.sizes = ic.sizes;
        link.href = ic.href;
        link.setAttribute("data-luna-brand", ic.id);
        document.head.appendChild(link);
      }
    }
  } catch {
    // ignore
  }
}

function alternarBarraLateralHA(ocultar: boolean) {
  try {
    const ha = document.querySelector("home-assistant") as any;
    const main = ha?.shadowRoot?.querySelector("home-assistant-main") as any;
    const drawer = main?.shadowRoot?.querySelector("ha-drawer") as any;
    const alvos: Array<{ root: ShadowRoot | null | undefined; css: string }> = [
      {
        root: ha?.shadowRoot,
        css: `:host { --mdc-drawer-width: 0px !important; --app-drawer-width: 0px !important; }`,
      },
      {
        root: main?.shadowRoot,
        css: `:host, ha-drawer { --mdc-drawer-width: 0px !important; --app-drawer-width: 0px !important; } ha-sidebar { display: none !important; width: 0 !important; } partial-panel-resolver { left: 0 !important; width: 100% !important; }`,
      },
      {
        root: drawer?.shadowRoot,
        css: `:host { --mdc-drawer-width: 0px !important; --app-drawer-width: 0px !important; } .mdc-drawer, aside { display: none !important; width: 0 !important; } .mdc-drawer-app-content, .content { margin-left: 0 !important; margin-inline-start: 0 !important; padding-left: 0 !important; padding-inline-start: 0 !important; left: 0 !important; width: 100% !important; max-width: 100vw !important; }`,
      },
    ];

    // Também oculta o header e margens do Lovelace dentro de /luna-home
    const resolver = main?.shadowRoot?.querySelector("partial-panel-resolver") as any;
    const lovelace = resolver?.querySelector("ha-panel-lovelace") as any;
    const huiRoot = lovelace?.shadowRoot?.querySelector("hui-root") as any;
    if (huiRoot?.shadowRoot) {
      alvos.push({
        root: huiRoot.shadowRoot,
        css: `.header { display: none !important; } #view { min-height: 100vh !important; padding: 0 !important; margin: 0 !important; width: 100% !important; }`,
      });
    }

    for (const { root, css } of alvos) {
      if (!root) continue;
      const existente = root.querySelector('style[data-luna-hide-sidebar="true"]');
      if (ocultar) {
        if (!existente) {
          const st = document.createElement("style");
          st.setAttribute("data-luna-hide-sidebar", "true");
          st.textContent = css;
          root.appendChild(st);
        }
      } else if (existente) {
        existente.remove();
      }
    }
  } catch {
    // fora do shell do Home Assistant
  }
}

function ensureStyles(target?: Document | ShadowRoot) {
  if (typeof document !== "undefined" && document.head) {
    if (!document.head.querySelector('link[data-luna-fusion-fonts="true"]')) {
      const f = document.createElement("link");
      f.rel = "stylesheet";
      f.href = FONTS_HREF;
      f.setAttribute("data-luna-fusion-fonts", "true");
      document.head.appendChild(f);
    }
    if (!document.head.querySelector('link[data-luna-fusion-css="true"]')) {
      const l = document.createElement("link");
      l.rel = "stylesheet";
      l.href = CSS_HREF;
      l.setAttribute("data-luna-fusion-css", "true");
      document.head.appendChild(l);
    }
  }
  if (target && "host" in target) {
    if (!target.querySelector('link[data-luna-fusion-css="true"]')) {
      const l = document.createElement("link");
      l.rel = "stylesheet";
      l.href = CSS_HREF;
      l.setAttribute("data-luna-fusion-css", "true");
      target.appendChild(l);
    }
  }
}

export function mountLunaFusion(
  container: HTMLElement | ShadowRoot,
  initialHass?: unknown
): { unmount: () => void; setHass: (h: unknown) => void } {
  if (initialHass) {
    (window as any).__LUNA_HASS__ = initialHass;
  }
  ensureStyles(
    "host" in container ? container : container.getRootNode() as Document | ShadowRoot
  );

  let hostDiv = container.querySelector(".luna-fusion-root") as HTMLElement | null;
  if (!hostDiv) {
    hostDiv = document.createElement("div");
    hostDiv.className = "luna-fusion-root";
    hostDiv.style.cssText =
      "position:fixed;top:0;left:0;right:0;bottom:0;width:100vw;height:100vh;z-index:9;overflow-y:auto;overflow-x:hidden;background:#08090d;color:#ece8df;";
    container.appendChild(hostDiv);
  }

  const root: Root = createRoot(hostDiv);
  root.render(<App />);

  // Oculta a barra lateral do HA e aplica a nova identidade visual da Luna
  aplicarIdentidadeNavegador();
  alternarBarraLateralHA(true);
  const timerBarra = window.setInterval(() => alternarBarraLateralHA(true), 800);

  return {
    unmount: () => {
      window.clearInterval(timerBarra);
      alternarBarraLateralHA(false);
      try {
        root.unmount();
      } catch {
        // ignore
      }
    },
    setHass: (h: unknown) => {
      (window as any).__LUNA_HASS__ = h;
    },
  };
}

export class PainelAurora extends HTMLElement {
  private _hass: unknown = null;
  private _instance: { unmount: () => void; setHass: (h: unknown) => void } | null = null;

  set hass(valor: unknown) {
    this._hass = valor;
    (window as any).__LUNA_HASS__ = valor;
    this._instance?.setHass(valor);
  }

  get hass(): unknown {
    return this._hass;
  }

  connectedCallback() {
    this.style.display = "block";
    this.style.minHeight = "100vh";
    this.style.width = "100%";
    this.style.backgroundColor = "#08090d";
    if (!this._instance) {
      this._instance = mountLunaFusion(this, this._hass);
    }
  }

  disconnectedCallback() {
    this._instance?.unmount();
    this._instance = null;
  }
}

if (typeof customElements !== "undefined" && !customElements.get("painel-aurora")) {
  customElements.define("painel-aurora", PainelAurora);
}

if (typeof document !== "undefined") {
  const standaloneRoot = document.getElementById("root");
  if (standaloneRoot && !standaloneRoot.hasAttribute("data-mounted")) {
    standaloneRoot.setAttribute("data-mounted", "true");
    createRoot(standaloneRoot).render(<App />);
  }
}
