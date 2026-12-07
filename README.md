# Luna Fusion — Painel Residencial Tátil & Modo Vertical

![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?style=flat-square&logo=threedotjs)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)

Painel residencial moderno com estética tátil inspirada em **ha-fusion**, combinando controle direto de iluminação ambiente, cinema/mídia, computadores do HomeLab e presença visual 3D (**LunaCore3D** em Three.js + GSAP). Inclui dois modos de exibição no mesmo código: **Desktop Command** e **Modo Vertical Portrait** para telas de parede.

---

## Telas em Funcionamento

### Painel Desktop (Tactile Fusion)
![Luna Fusion Desktop](docs/screenshots/fusion-desktop.png)

### Modo Vertical (Retrato / Mural)
<p align="center">
  <img src="docs/screenshots/fusion-vertical-tablet.png" alt="Luna Fusion Modo Vertical" width="420" />
</p>

---

## Principais Funcionalidades

- **Iluminação Ambiente Dinâmica (`AmbientLightCanvas`, `LightSection`)**: controle contínuo de brilho, temperatura em Kelvin (2700K–6500K) e cenas rápidas (`Cinema`, `Relaxar`, `Leitura`, `Dormir`) com reflexo visual imediato na interface.
- **Núcleo Orbital 3D (`LunaCore3D`)**: renderização WebGL com Three.js e fallback gracioso quando o dispositivo não suporta aceleração 3D.
- **Estação de Mídia & Cinema (`CinemaSection`)**: controle de reprodução, volume e atalhos de catálogo integrados ao Home Assistant / Kodi.
- **Monitoramento de Computadores & Ecossistema (`ComputersSection`, `EcosystemSection`)**: estado de energia, telemetria e atalhos operacionais do HomeLab.
- **Modo Demo Autocontido (`server.ts`)**: servidor Express + WebSocket com roteador determinístico local de comandos (`/api/chat` e `/api/live`), funcionando imediatamente sem depender de chaves externas de IA.

---

## Arquitetura

```mermaid
flowchart LR
    UI["React 19 + Tailwind v4\n(Desktop + Vertical)"] --> CORE["LunaCore3D (Three.js)\n+ AmbientLightCanvas"]
    UI -->|"REST / WebSocket"| SRV["Express + WS Server\n(Modo Demo / Webhook)"]
    UI -->|"home-assistant-js-websocket"| HA["Home Assistant\n(Opcional em Produção)"]
```

---

## Como Rodar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. Copiar variáveis de ambiente (opcional para modo demo)
cp .env.example .env

# 3. Iniciar em modo desenvolvimento (Express + Vite + Modo Demo)
npm run dev

# 4. Build de produção (Desktop ou Vertical)
npm run build
npm run build:vertical
```

Acesse `http://localhost:3000` para explorar a interface em Modo Demo.

---

## Ecossistema Luna

| Projeto | Descrição |
| :--- | :--- |
| [**luna-ha**](https://github.com/brusiqueira9/luna-ha) | Central de Comando 4.0 (TypeScript, React Three Fiber, ECharts) e Luna Home 2.0 para Home Assistant |
| [**luna-fusion**](https://github.com/brusiqueira9/luna-fusion) | Painel residencial tátil `ha-fusion` em React 19 + Three.js + Modo Vertical *(este repositório)* |
| [**luna-tablet**](https://github.com/brusiqueira9/luna-tablet) | PWA portrait mural para tablet de parede (compatível com Chrome 95+) |
| [**luna-carreiras**](https://github.com/brusiqueira9/luna-carreiras) | Plataforma full stack de gestão de candidaturas, agenda e processos seletivos |
| [**luna-automacoes**](https://github.com/brusiqueira9/luna-automacoes) | Automações Home Assistant, fluxos n8n e Controlador Audiovisual em Python |
| [**luna-design**](https://github.com/brusiqueira9/luna-design) | Design System 4.0, tokens, folhas de estilo e showcase interativo |
