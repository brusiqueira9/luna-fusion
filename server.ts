import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface CommandAction {
  name: string;
  args: Record<string, unknown>;
}

/**
 * Roteador determinístico local para o Modo Demo.
 * Permite testar comandos de iluminação, cenas, mídia e lembretes sem chaves de IA externas.
 * Para produção, conecte um provedor externo via variável de ambiente ASSISTANT_WEBHOOK_URL.
 */
function routeLocalCommand(message: string): { reply: string; actions: CommandAction[] } {
  const lower = message.toLowerCase();
  const actions: CommandAction[] = [];

  if (lower.includes("cinema")) {
    actions.push({ name: "activateScene", args: { sceneId: "cinema" } });
    return { reply: "Cena Cinema ativada com iluminação reduzida para 20%.", actions };
  }
  if (lower.includes("relaxar")) {
    actions.push({ name: "activateScene", args: { sceneId: "relaxar" } });
    return { reply: "Cena Relaxar ativada em 40% com tom quente.", actions };
  }
  if (lower.includes("leitura")) {
    actions.push({ name: "activateScene", args: { sceneId: "leitura" } });
    return { reply: "Cena Leitura ativada em 85% com branco neutro.", actions };
  }
  if (lower.includes("dormir") || lower.includes("apagar") || lower.includes("desligar luz")) {
    actions.push({ name: "activateScene", args: { sceneId: "dormir" } });
    return { reply: "Luz do quarto desligada. Boa noite!", actions };
  }
  if (lower.includes("acender") || lower.includes("ligar luz")) {
    actions.push({ name: "setBedroomLight", args: { isOn: true, brightness: 75, kelvin: 3200 } });
    return { reply: "Luz do quarto acesa em 75% (3200K).", actions };
  }
  if (lower.includes("pausar") || lower.includes("pause")) {
    actions.push({ name: "controlMedia", args: { action: "pause" } });
    return { reply: "Reprodução pausada na TV do quarto.", actions };
  }
  if (lower.includes("reproduzir") || lower.includes("play")) {
    actions.push({ name: "controlMedia", args: { action: "play" } });
    return { reply: "Reprodução retomada na TV do quarto.", actions };
  }
  if (lower.includes("lembrete") || lower.includes("lembrar")) {
    actions.push({
      name: "addReminder",
      args: { title: message.replace(/.*lembr\w*\s*/i, "").trim() || "Novo lembrete", time: "Hoje · 20:00" },
    });
    return { reply: "Lembrete adicionado à Agenda & Alertas.", actions };
  }

  return {
    reply:
      "Modo Demo ativo. Experimente comandos como 'ativar cena cinema', 'acender luz', 'pausar mídia' ou 'criar lembrete'.",
    actions,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/api/live" });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, mode: "demo", service: "luna-fusion" });
  });

  app.post("/api/chat", (req, res) => {
    const message = String(req.body?.message ?? "").trim();
    if (!message) {
      res.status(400).json({ error: "Mensagem vazia" });
      return;
    }
    const result = routeLocalCommand(message);
    res.json({
      reply: result.reply,
      actions: result.actions,
      mode: "demo",
    });
  });

  wss.on("connection", (ws: WebSocket) => {
    ws.send(JSON.stringify({ type: "status", status: "connected", mode: "demo" }));
    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === "text" && typeof msg.text === "string") {
          const result = routeLocalCommand(msg.text);
          ws.send(JSON.stringify({ type: "reply", text: result.reply, actions: result.actions }));
        }
      } catch {
        /* ignore malformed payloads */
      }
    });
  });

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Luna Fusion rodando em http://localhost:${PORT} (modo demo)`);
  });
}

startServer().catch((err) => {
  console.error("Erro ao iniciar servidor Luna Fusion:", err);
  process.exit(1);
});
