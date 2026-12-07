import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCurvePath,
  buildHouseSummary,
  computeDimmerPercent,
  computeShutdownBannerState,
  haCondToCode,
  pluralPtBr,
  resolveDemoChatCommand,
  resolveVerticalDemoMode,
} from "./verticalLogic";
import { INITIAL_COMPUTERS, INITIAL_DOCKER_STACKS, INITIAL_LIGHT, MEDIA_CATALOG, SCENE_PRESETS } from "../data/initialState";

test("resolveVerticalDemoMode defaults to demo in standalone preview and live under Home Assistant", () => {
  assert.equal(
    resolveVerticalDemoMode({
      search: "",
      pathname: "/",
      hasInjectedHass: false,
      hasStoredTokens: false,
    }),
    true
  );

  assert.equal(
    resolveVerticalDemoMode({
      search: "?demo=0",
      pathname: "/",
      hasInjectedHass: false,
      hasStoredTokens: false,
    }),
    false
  );

  assert.equal(
    resolveVerticalDemoMode({
      search: "",
      pathname: "/luna-painel/vertical/",
      hasInjectedHass: false,
      hasStoredTokens: false,
    }),
    false
  );

  assert.equal(
    resolveVerticalDemoMode({
      search: "?demo=1",
      pathname: "/luna-painel/vertical/",
      hasInjectedHass: true,
      hasStoredTokens: true,
    }),
    true
  );

  assert.equal(
    resolveVerticalDemoMode({
      search: "",
      pathname: "/",
      hasInjectedHass: false,
      hasStoredTokens: true,
    }),
    false
  );
});

test("computeDimmerPercent clamps values between 0 and 100", () => {
  assert.equal(computeDimmerPercent(0, 100, 200), 0);
  assert.equal(computeDimmerPercent(200, 100, 200), 50);
  assert.equal(computeDimmerPercent(350, 100, 200), 100);
});

test("computeShutdownBannerState normalizes epoch units and sorts soonest target first", () => {
  const nowMs = 1_700_000_000_000;
  const computers = INITIAL_COMPUTERS.map((c, idx) => ({
    ...c,
    status: "shutting-down" as const,
    energy: {
      disponivel: true,
      habilitada: true,
      estado: "agendado",
      // Second computer scheduled sooner in epoch ms, first in epoch seconds
      agendado_em: idx === 0 ? Math.floor(nowMs / 1000) + 50 : nowMs + 30_000,
      cancelavel: true,
    },
  }));

  const summary = computeShutdownBannerState(computers, nowMs);
  assert.ok(summary);
  assert.equal(summary.primaryName, "Servidor HomeLab");
  assert.equal(summary.extraCount, 1);
  assert.equal(summary.remainingSec, 30);
  assert.equal(summary.progressPct, 50);
});

test("buildCurvePath handles short arrays and generates smooth SVG paths", () => {
  assert.deepEqual(buildCurvePath([10], 200, 40), { line: "", area: "", points: [] });
  const curve = buildCurvePath([20, 40, 35, 60], 200, 40, 4, 100);
  assert.equal(curve.points.length, 4);
  assert.ok(curve.line.startsWith("M "));
  assert.ok(curve.area.endsWith(" Z"));
});

test("buildHouseSummary and pluralPtBr format pt-BR copy cleanly", () => {
  assert.equal(pluralPtBr(1, "pendente", "pendentes"), "1 pendente");
  assert.equal(pluralPtBr(3, "pendente", "pendentes"), "3 pendentes");
  assert.equal(haCondToCode("clear-night").label, "Noite limpa");

  const summary = buildHouseSummary({
    light: INITIAL_LIGHT,
    activeSceneId: "cinema",
    scenes: SCENE_PRESETS,
    activeMedia: MEDIA_CATALOG[0],
    isPlaying: true,
    stacks: INITIAL_DOCKER_STACKS,
    plataformaDisponivel: true,
  });
  assert.match(summary, /Cena Cinema em 65%/);
  assert.match(summary, /VisionQuest na TV/);
  assert.match(summary, /18\/18 containers ativos/);
});

test("resolveDemoChatCommand parses scenes, light adjustments, and media", () => {
  const cinemaRes = resolveDemoChatCommand("Ative a cena Cinema no quarto", {
    houseSummary: "ok",
    temperaturePtBr: "26,4°C",
    city: "Santana da Vargem",
  });
  assert.equal(cinemaRes.sceneToActivate, "cinema");

  const lightRes = resolveDemoChatCommand("Deixe a luz do quarto em 80% a 4000K", {
    houseSummary: "ok",
    temperaturePtBr: "26,4°C",
    city: "Santana da Vargem",
  });
  assert.equal(lightRes.lightBrightness, 80);
  assert.equal(lightRes.lightKelvin, 4000);

  const mediaRes = resolveDemoChatCommand("Coloque Breaking Bad na TV", {
    houseSummary: "ok",
    temperaturePtBr: "26,4°C",
    city: "Santana da Vargem",
  });
  assert.equal(mediaRes.mediaQuery, "Breaking Bad");
});
