/**
 * Ascandir - Manager
 * Zentrales Menü für alle Ascandir-Module (Foundry v14).
 *
 * - Eigene Gruppe ganz unten in der linken Scene-Control-Leiste.
 * - Die Werkzeugspalte rechts daneben zeigt die Steuerknöpfe aller aktiven Ascandir-Module.
 * - Knopf "Ascandir" öffnet ein Fenster, in dem alle installierten Ascandir-Module
 *   aufgelistet sind und ihre Einstellungen bearbeitet werden können.
 *
 * Für andere Module:
 *   Hooks.on("ascandirManager.register", (api) => {
 *     api.registerTools("mein-modul", [
 *       { name: "open", title: "Fenster öffnen", icon: "fa-solid fa-star", onClick: () => {...} },
 *       { name: "auto", title: "Automatik", icon: "fa-solid fa-bolt", toggle: true,
 *         active: () => game.settings.get("mein-modul", "auto"),
 *         onClick: (active) => game.settings.set("mein-modul", "auto", active) }
 *     ]);
 *   });
 */

const ID = "ascandir-manager";
const CONTROL = "ascandir";
const AUTHOR = "ascandir";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const loc = (s) => (s ? game.i18n.localize(String(s)) : "");
const setting = (key) => game.settings.get(ID, key);

/* -------------------------------------------- */
/*  Ascandir-Module erkennen                    */
/* -------------------------------------------- */

function isAscandirModule(mod) {
  if (!mod) return false;
  const authors = Array.from(mod.authors ?? []);
  if (authors.some((a) => String(a?.name ?? a ?? "").trim().toLowerCase() === AUTHOR)) return true;
  if (String(mod.title ?? "").trim().toLowerCase().startsWith(AUTHOR)) return true;
  return String(mod.id ?? "").toLowerCase().startsWith(`${AUTHOR}-`);
}

/** Alle installierten Ascandir-Module (aktiv oder nicht), nach Titel sortiert. */
function ascandirModules() {
  return Array.from(game.modules.values())
    .filter(isAscandirModule)
    .sort((a, b) => shortTitle(a).localeCompare(shortTitle(b), "de"));
}

/** "Ascandir - DnD5e Rest Manager" → "Rest Manager" */
function shortTitle(mod) {
  return String(mod?.title ?? mod?.id ?? "")
    .replace(/^\s*ascandir\s*[-–:]\s*/i, "")
    .replace(/^dnd5e\s+/i, "")
    .trim() || mod?.id;
}

const MODULE_ICONS = {
  [ID]: "fa-solid fa-dragon",
  "ascandir-combat-hud": "fa-solid fa-shield-halved",
  "ascandir-dnd5e-action-economy": "fa-solid fa-gears",
  "ascandir-dnd5e-combat-carousel": "fa-solid fa-arrows-spin",
  "ascandir-dnd5e-inventorydoll": "fa-solid fa-person",
  "ascandir-dnd5e-lootplacement": "fa-solid fa-gem",
  "ascandir-nsc-group-automation": "fa-solid fa-scroll",
  "ascandir-dnd5e-movement-options": "fa-solid fa-person-running",
  "ascandir-npc-behavior": "fa-solid fa-person-walking",
  "ascandir-persistent-thrown-weapons": "fa-solid fa-khanda",
  "ascandir-dnd5e-rest-manager": "fa-solid fa-campground",
  "corpse-loot": "fa-solid fa-skull",
  "ascandir-stealth-vision": "fa-solid fa-eye",
  "ascandir-feat-skill-fixes": "fa-solid fa-wrench",
  "ascandir-groupoverview": "fa-solid fa-users",
  "ascandir-mounting": "fa-solid fa-horse",
  "ascandir-music-switcher": "fa-solid fa-music",
  "ascandir-performance-analyst": "fa-solid fa-gauge-high",
  "ascandir-token-hud-folders": "fa-solid fa-folder-tree",
  "ascandir-token-soundboard": "fa-solid fa-volume-high",
  "ascandir-yourturn": "fa-solid fa-hourglass-half"
};
const moduleIcon = (mod) => MODULE_ICONS[mod?.id] ?? "fa-solid fa-puzzle-piece";

/* -------------------------------------------- */
/*  Werkzeuge der Module                        */
/* -------------------------------------------- */

const api = (id) => game.modules.get(id)?.api;
const controlledToken = () => canvas?.tokens?.controlled?.[0] ?? null;
function needToken() {
  const t = controlledToken();
  if (!t) ui.notifications.warn("Bitte zuerst einen Token auswählen.");
  return t;
}

/**
 * Eingebaute Knöpfe für die vorhandenen Ascandir-Module (nutzen deren API).
 * gm: nur für den SL. visible: zusätzliche Bedingung beim Aufbau der Leiste.
 */
const ADAPTERS = {
  "ascandir-dnd5e-rest-manager": [
    { name: "request", title: "Lange Rast anfragen", icon: "fa-solid fa-campground", gm: true, onClick: () => api("ascandir-dnd5e-rest-manager")?.startRequest?.() },
    {
      name: "open", title: "Rastlager öffnen", icon: "fa-solid fa-fire",
      visible: () => game.user.isGM || !!safeGet("ascandir-dnd5e-rest-manager", "state")?.active,
      onClick: () => api("ascandir-dnd5e-rest-manager")?.open?.()
    }
  ],
  "ascandir-dnd5e-combat-carousel": [
    { name: "turn", title: "Zugansage erneut zeigen", icon: "fa-solid fa-bullhorn", gm: true, onClick: () => api("ascandir-dnd5e-combat-carousel")?.showTurn?.() },
    { name: "reset", title: "Position zurücksetzen", icon: "fa-solid fa-arrows-to-dot", onClick: () => api("ascandir-dnd5e-combat-carousel")?.resetPosition?.() }
  ],
  "ascandir-token-soundboard": [
    { name: "open", title: "Soundboard des gewählten Tokens öffnen", icon: "fa-solid fa-volume-high", onClick: () => { const t = needToken(); if (t) api("ascandir-token-soundboard")?.open?.(t); } },
    { name: "stop", title: "Alle Sounds des gewählten Tokens stoppen", icon: "fa-solid fa-volume-xmark", onClick: () => { const t = needToken(); if (t) api("ascandir-token-soundboard")?.stopAll?.(t); } }
  ],
  "ascandir-music-switcher": [
    {
      name: "auto", title: "Musik-Automatik an/aus", icon: "fa-solid fa-music", gm: true, toggle: true,
      active: () => !!safeGet("ascandir-music-switcher", "enabled"),
      onClick: async (active) => {
        await game.settings.set("ascandir-music-switcher", "enabled", !!active);
        ui.notifications.info(active ? "Musik-Automatik an" : "Musik-Automatik aus");
      }
    },
    { name: "refresh", title: "Musik jetzt neu prüfen", icon: "fa-solid fa-rotate", gm: true, onClick: () => api("ascandir-music-switcher")?.refresh?.() }
  ],
  "ascandir-yourturn": [
    { name: "replay", title: "„Du bist dran“-Banner erneut zeigen", icon: "fa-solid fa-hourglass-half", onClick: () => api("ascandir-yourturn")?.replay?.() },
    { name: "hide", title: "„Du bist dran“-Banner ausblenden", icon: "fa-solid fa-eye-slash", onClick: () => api("ascandir-yourturn")?.hide?.() }
  ],
  "ascandir-stealth-vision": [
    { name: "cone", title: "Sichtkegel des gewählten Tokens einstellen", icon: "fa-solid fa-circle-half-stroke", gm: true, onClick: () => { const t = needToken(); if (t) api("ascandir-stealth-vision")?.openCone?.(t.document); } }
  ],
  "ascandir-mounting": [
    {
      name: "dismount", title: "Gewählten Token absitzen lassen", icon: "fa-solid fa-person-arrow-down-to-line",
      onClick: () => {
        const t = needToken();
        if (!t) return;
        const m = api("ascandir-mounting");
        if (!m?.getMount?.(t)) return ui.notifications.warn("Dieser Token sitzt auf keinem Reittier.");
        m.dismount(t);
      }
    }
  ],
  "ascandir-token-hud-folders": [
    { name: "config", title: "Token-HUD-Ordner einrichten", icon: "fa-solid fa-folder-tree", gm: true, onClick: () => api("ascandir-token-hud-folders")?.openConfig?.() },
  ]
};

/** Einstellungs-Menüs, die durch einen eingebauten Knopf schon abgedeckt sind. */
const SKIP_MENUS = {
  "ascandir-token-hud-folders": ["folderConfig"]
};

/** Werkzeug-Namen in der Token-Leiste, die zu einem Ascandir-Modul gehören, aber nicht dessen ID tragen. */
const TOKEN_TOOL_OWNERS = {
  "ach-toggle": "ascandir-combat-hud",
  apoShow: "ascandir-groupoverview",
  apoUnlock: "ascandir-groupoverview"
};

/** Über die API angemeldete Werkzeuge: moduleId → Werkzeug-Liste */
const registered = new Map();

function safeGet(ns, key) {
  try { return game.settings.get(ns, key); } catch (err) { return undefined; }
}

function menusOf(modId) {
  const skip = SKIP_MENUS[modId] ?? [];
  return Array.from(game.settings.menus?.values?.() ?? [])
    .filter((m) => m.namespace === modId && !skip.includes(m.key))
    .filter((m) => !m.restricted || game.user.isGM);
}

function openMenu(menu) {
  try {
    const App = menu.type;
    const app = new App();
    // { force: true } öffnet ApplicationV2 sicher; bei alten Applications ist ein Objekt ebenfalls „wahr“ (= force)
    const p = app.render({ force: true });
    p?.catch?.((err) => {
      console.error(`${ID} | Menü konnte nicht geöffnet werden`, menu, err);
      ui.notifications.error(`„${loc(menu.name) || menu.key}“ konnte nicht geöffnet werden: ${err?.message ?? err}`);
    });
  } catch (err) {
    console.error(`${ID} | Menü konnte nicht geöffnet werden`, menu, err);
    ui.notifications.error(`„${loc(menu.name) || menu.key}“ konnte nicht geöffnet werden.`);
  }
}

function hiddenModules() {
  return new Set(safeGet(ID, "hiddenModules") ?? []);
}

/** Werkzeug-Definitionen eines Moduls (eigene Anmeldung > eingebaut, dazu Einstellungs-Menüs). */
function toolDefsFor(mod) {
  const defs = [];
  const own = registered.get(mod.id);
  if (own) defs.push(...own);
  else defs.push(...(ADAPTERS[mod.id] ?? []));
  if (!own?.skipMenus) {
    for (const menu of menusOf(mod.id)) {
      defs.push({
        name: `menu-${menu.key}`,
        title: loc(menu.name) || loc(menu.label) || menu.key,
        icon: menu.icon || "fa-solid fa-sliders",
        onClick: () => openMenu(menu)
      });
    }
  }
  return defs.filter((d) => (!d.gm || game.user.isGM) && (typeof d.visible !== "function" || d.visible()));
}

/* -------------------------------------------- */
/*  Scene Controls                              */
/* -------------------------------------------- */

/** Reihenfolge der Modul-Blöcke in der Spalte, für die Trennlinien. */
let toolGroups = [];

function onGetSceneControlButtons(controls) {
  const tokens = controls.tokens ?? controls.token;
  const hidden = hiddenModules();
  const active = ascandirModules().filter((m) => m.active && m.id !== ID && !hidden.has(m.id));
  const activeIds = new Set(active.map((m) => m.id));
  const tools = {};
  let order = 0;
  toolGroups = [];

  const add = (key, tool, modId) => {
    tools[key] = { ...tool, name: key, order: order++ };
    if (modId) {
      const last = toolGroups.at(-1);
      if (last?.module === modId) last.tools.push(key);
      else toolGroups.push({ module: modId, tools: [key] });
    }
  };

  add("select", { title: "Auswählen", icon: "fa-solid fa-expand" });

  // Knöpfe, die andere Ascandir-Module in die Token-Leiste hängen, hierher übernehmen
  const absorbed = new Map();
  if (tokens?.tools && !Array.isArray(tokens.tools) && safeGet(ID, "absorbTools")) {
    for (const [key, tool] of Object.entries(tokens.tools)) {
      const owner = TOKEN_TOOL_OWNERS[key] ?? active.find((m) => key.startsWith(`${m.id}-`) || key.startsWith(`${m.id}.`))?.id;
      if (!owner || !activeIds.has(owner) || tool?.visible === false) continue;
      if (!absorbed.has(owner)) absorbed.set(owner, []);
      absorbed.get(owner).push([key, tool]);
      // In der Token-Leiste bleibt ein unsichtbarer Platzhalter, damit Module, die dort ihren
      // Knopf-Zustand nachführen (z. B. tools.apoShow.active = …), weiter funktionieren.
      tokens.tools[key] = {
        name: key,
        title: tool.title,
        icon: tool.icon,
        order: tool.order,
        visible: false,
        toggle: tool.toggle,
        button: tool.button,
        get active() { return tool.active; },
        set active(v) { tool.active = v; }
      };
    }
  }

  for (const mod of active) {
    const label = shortTitle(mod);
    for (const [key, tool] of absorbed.get(mod.id) ?? []) {
      tools[key] = tool;
      tool.name = key;
      tool.order = order++;
      const last = toolGroups.at(-1);
      if (last?.module === mod.id) last.tools.push(key);
      else toolGroups.push({ module: mod.id, tools: [key] });
    }
    for (const def of toolDefsFor(mod)) {
      const key = `${ID}--${mod.id}--${def.name}`;
      const tool = {
        title: def.title.startsWith(label) ? def.title : `${label}: ${def.title}`,
        icon: def.icon || moduleIcon(mod)
      };
      if (def.toggle) {
        tool.toggle = true;
        tool.active = !!(typeof def.active === "function" ? safeCall(def.active) : def.active);
        tool.onChange = (event, isActive) => safeCall(def.onClick ?? def.onChange, isActive, event);
      } else {
        tool.button = true;
        tool.onChange = (event) => safeCall(def.onClick ?? def.onChange, event);
      }
      add(key, tool, mod.id);
    }
  }

  controls[CONTROL] = {
    name: CONTROL,
    title: "Ascandir",
    icon: "fa-solid fa-dragon",
    order: 10000, // ganz unten, unter allen anderen Gruppen
    visible: Object.keys(tools).length > 1,
    activeTool: "select",
    tools
  };
}

function safeCall(fn, ...args) {
  if (typeof fn !== "function") return undefined;
  try {
    const r = fn(...args);
    if (r instanceof Promise) r.catch((err) => reportError(err));
    return r;
  } catch (err) {
    reportError(err);
  }
}

function reportError(err) {
  console.error(`${ID} |`, err);
  ui.notifications.error(`Ascandir - Manager: ${err?.message ?? err}`);
}

/** Spalte bei vielen Knöpfen umbrechen und Modul-Blöcke optisch trennen. */
function onRenderSceneControls(app, html) {
  const root = html instanceof HTMLElement ? html : html?.[0] ?? document.getElementById("scene-controls");
  const toolsEl = root?.querySelector?.("#scene-controls-tools") ?? document.getElementById("scene-controls-tools");
  if (!toolsEl) return;
  const isOurs = (app?.control?.name ?? ui.controls?.control?.name) === CONTROL;
  toolsEl.classList.toggle("ascandir-manager-tools", isOurs);
  if (!isOurs) return;
  for (const group of toolGroups) {
    const first = toolsEl.querySelector(`[data-tool="${CSS.escape(group.tools[0])}"]`);
    (first?.closest("li") ?? first)?.classList.add("ascandir-group-start");
  }
}

/* -------------------------------------------- */
/*  Knopf in der Einstellungen-Seitenleiste     */
/* -------------------------------------------- */

/** Core-Knöpfe der Einstellungen-Seitenleiste nach "Game Settings" (davor landen Modul-Knöpfe wie DAS). */
const CORE_SETTINGS_APPS = ["controls", "modules", "world", "players", "tours", "setup", "support", "docs", "wiki", "invitations", "logout"];

function onRenderSettings(app, html) {
  const root = html instanceof HTMLElement ? html : html?.[0] ?? app?.element;
  if (!root || root.querySelector(".ascandir-manager-settings-btn")) return;
  const configure = root.querySelector('[data-app="configure"]');
  if (!configure) return;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `${configure.className} ascandir-manager-settings-btn`.trim();
  btn.innerHTML = `<i class="fa-solid fa-dragon"></i> Ascandir Manager`;
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    AscandirConfig.open();
  });

  // Hinter "Game Settings" und allen direkt folgenden Modul-Knöpfen (z. B. DAS Settings) einsetzen,
  // also vor dem ersten Core-Knopf ("Controls Configuration").
  const wrapOf = (el) => (el.parentElement?.tagName === "LI" ? el.parentElement : el);
  let anchor = wrapOf(configure);
  let next = anchor.nextElementSibling;
  while (next) {
    const b = next.matches("button") ? next : next.querySelector("button");
    if (!b || CORE_SETTINGS_APPS.includes(b.dataset.app)) break;
    anchor = next;
    next = next.nextElementSibling;
  }
  if (anchor.tagName === "LI") {
    const li = document.createElement("li");
    li.append(btn);
    anchor.after(li);
  } else anchor.after(btn);
}

function refreshControls() {
  if (!ui.controls?.rendered) return;
  try { ui.controls.render({ reset: true }); } catch (err) { ui.controls.render(); }
}

/* -------------------------------------------- */
/*  Ascandir-Module aus "Game Settings" ausblenden */
/* -------------------------------------------- */

/** IDs der Module, die im Fenster "Game Settings" nicht mehr erscheinen sollen. */
function idsHiddenFromGameSettings() {
  if (!safeGet(ID, "hideFromGameSettings")) return new Set();
  return new Set(ascandirModules().filter((m) => m.id !== ID).map((m) => m.id));
}

/** Datenebene: Kategorien der Ascandir-Module gar nicht erst aufbauen. */
function wrapSettingsConfig() {
  const SC = foundry.applications.settings?.SettingsConfig;
  const proto = SC?.prototype;
  if (!proto || typeof proto._prepareCategoryData !== "function" || proto._prepareCategoryData.__ascandir) return;
  const original = proto._prepareCategoryData;
  const wrapped = function (...args) {
    const result = original.apply(this, args);
    const strip = (data) => {
      try {
        const hide = idsHiddenFromGameSettings();
        if (!hide.size || !data || typeof data !== "object") return data;
        if (Array.isArray(data)) return data.filter((c) => !hide.has(c?.id));
        for (const id of hide) delete data[id];
        if (data.categories && typeof data.categories === "object") strip(data.categories);
      } catch (err) {
        console.warn(`${ID} | Ausblenden in den Spieleinstellungen fehlgeschlagen`, err);
      }
      return data;
    };
    return result instanceof Promise ? result.then(strip) : strip(result);
  };
  wrapped.__ascandir = true;
  proto._prepareCategoryData = wrapped;
}

/** Sicherheitsnetz im Fenster selbst: Reiter und Inhalte der Ascandir-Module entfernen. */
function onRenderSettingsConfig(app, html) {
  const hide = idsHiddenFromGameSettings();
  if (!hide.size) return;
  const root = html instanceof HTMLElement ? html : html?.[0] ?? app?.element;
  if (!root) return;
  let removedActive = false;
  for (const id of hide) {
    const sel = [`[data-tab="${CSS.escape(id)}"]`, `[data-category="${CSS.escape(id)}"]`].join(",");
    for (const el of root.querySelectorAll(sel)) {
      if (el.classList.contains("active")) removedActive = true;
      el.remove();
    }
    // Einzelne Einstellungen, falls sie in einem gemeinsamen Reiter stehen
    for (const el of root.querySelectorAll(`[name^="${CSS.escape(id)}."]`)) el.closest(".form-group")?.remove();
    for (const el of root.querySelectorAll(`[data-key^="${CSS.escape(id)}."]`)) el.closest(".form-group")?.remove();
  }
  if (removedActive) root.querySelector("nav [data-tab], nav [data-action='tab']")?.click();
}

/* -------------------------------------------- */
/*  Konfigurationsfenster                       */
/* -------------------------------------------- */

const { ApplicationV2 } = foundry.applications.api;

class AscandirConfig extends ApplicationV2 {
  static #instance = null;

  static open(moduleId) {
    this.#instance ??= new AscandirConfig();
    if (moduleId) this.#instance.selected = moduleId;
    this.#instance.render({ force: true });
    this.#instance.bringToFront?.();
    return this.#instance;
  }

  selected = null;

  static DEFAULT_OPTIONS = {
    id: "ascandir-manager-config",
    tag: "div",
    classes: ["ascandir-manager"],
    window: { title: "Ascandir – Module", icon: "fa-solid fa-dragon", resizable: true },
    position: { width: 860, height: 640 },
    actions: {
      select: AscandirConfig.#onSelect,
      save: AscandirConfig.#onSave,
      reset: AscandirConfig.#onReset,
      openMenu: AscandirConfig.#onOpenMenu,
      runTool: AscandirConfig.#onRunTool,
      moduleManagement: AscandirConfig.#onModuleManagement
    }
  };

  async _prepareContext() {
    const mods = ascandirModules();
    if (!mods.some((m) => m.id === this.selected)) this.selected = (mods.find((m) => m.active && m.id !== ID) ?? mods[0])?.id ?? null;
    return { mods, current: mods.find((m) => m.id === this.selected) ?? null };
  }

  async _renderHTML({ mods, current }) {
    const hidden = hiddenModules();
    const el = document.createElement("div");
    el.className = "am-layout";

    const list = mods.map((m) => `
      <li class="am-mod ${m.id === this.selected ? "selected" : ""} ${m.active ? "" : "inactive"}" data-action="select" data-module="${esc(m.id)}">
        <i class="${moduleIcon(m)} am-mod-icon"></i>
        <span class="am-mod-text">
          <span class="am-mod-title">${esc(shortTitle(m))}</span>
          <span class="am-mod-meta">v${esc(m.version)}${m.active ? "" : " · nicht aktiv"}${hidden.has(m.id) && m.active ? " · ausgeblendet" : ""}</span>
        </span>
        <span class="am-dot ${m.active ? "on" : "off"}"></span>
      </li>`).join("");

    el.innerHTML = `
      <aside class="am-side">
        <header class="am-side-head"><i class="fa-solid fa-dragon"></i> Ascandir-Module <span class="am-count">${mods.filter((m) => m.active).length}/${mods.length}</span></header>
        <ul class="am-list">${list || `<li class="am-empty">Keine Ascandir-Module installiert.</li>`}</ul>
      </aside>
      <section class="am-main"></section>`;

    const main = el.querySelector(".am-main");
    if (current) main.append(this.#renderModule(current, hidden));
    else main.innerHTML = `<p class="am-empty">Wähle links ein Modul aus.</p>`;
    return el;
  }

  _replaceHTML(result, content) {
    const scroll = content.querySelector(".am-main")?.scrollTop ?? 0;
    content.replaceChildren(result);
    const main = content.querySelector(".am-main");
    if (main) main.scrollTop = scroll;
  }

  #renderModule(mod, hidden) {
    const wrap = document.createElement("form");
    wrap.className = "am-detail";
    wrap.addEventListener("submit", (ev) => ev.preventDefault());
    const desc = String(mod.description ?? "").trim();

    let html = `
      <header class="am-head">
        <i class="${moduleIcon(mod)}"></i>
        <div>
          <h2>${esc(mod.title)}</h2>
          <div class="am-sub">Version ${esc(mod.version)} · <code>${esc(mod.id)}</code></div>
        </div>
      </header>
      ${desc ? `<p class="am-desc">${esc(desc)}</p>` : ""}`;

    if (!mod.active) {
      html += `<div class="am-note"><i class="fa-solid fa-power-off"></i> Dieses Modul ist installiert, aber in dieser Welt nicht aktiviert.
        ${game.user.isGM ? `<button type="button" data-action="moduleManagement"><i class="fa-solid fa-cube"></i> Modulverwaltung öffnen</button>` : ""}</div>`;
      wrap.innerHTML = html;
      return wrap;
    }

    // Anzeige im Menü (pro Benutzer)
    if (mod.id !== ID) {
      html += `
        <fieldset class="am-box">
          <legend>Ascandir-Menü</legend>
          <label class="am-check"><input type="checkbox" name="${ID}.__shown" ${hidden.has(mod.id) ? "" : "checked"}>
          Knöpfe dieses Moduls im Ascandir-Menü links anzeigen</label>
        </fieldset>`;
      const tools = toolDefsFor(mod);
      if (tools.length) {
        html += `<fieldset class="am-box"><legend>Schnellzugriff</legend><div class="am-buttons">${tools.map((t, i) => `
          <button type="button" data-action="runTool" data-module="${esc(mod.id)}" data-index="${i}"><i class="${esc(t.icon || moduleIcon(mod))}"></i> ${esc(t.title)}</button>`).join("")}</div></fieldset>`;
      }
    }

    const menus = registered.get(mod.id)?.hideMenus ? [] : menusOf(mod.id);
    // Menüs, die schon als Knopf im Schnellzugriff stehen, nicht noch einmal unter „Weitere Einstellungen“ zeigen
    const menusInQuick = mod.id !== ID && !registered.get(mod.id)?.skipMenus;
    if (menus.length && !menusInQuick) {
      html += `<fieldset class="am-box"><legend>Weitere Einstellungen</legend>${menus.map((m) => `
        <div class="am-row">
          <div class="am-label"><span>${esc(loc(m.name))}</span>${m.hint ? `<p class="am-hint">${esc(loc(m.hint))}</p>` : ""}</div>
          <div class="am-field"><button type="button" data-action="openMenu" data-key="${esc(`${m.namespace}.${m.key}`)}"><i class="${esc(m.icon || "fa-solid fa-sliders")}"></i> ${esc(loc(m.label) || loc(m.name))}</button></div>
        </div>`).join("")}</fieldset>`;
    }

    const settings = settingsOf(mod.id);
    wrap.innerHTML = html;

    if (settings.length) {
      const box = document.createElement("fieldset");
      box.className = "am-box";
      box.innerHTML = `<legend>Einstellungen</legend>`;
      const groups = [["world", "Welt (gilt für alle)"], ["user", "Benutzer"], ["client", "Nur auf diesem Rechner"]];
      for (const [scope, label] of groups) {
        const list = settings.filter((s) => (s.scope ?? "client") === scope);
        if (!list.length) continue;
        const h = document.createElement("h3");
        h.className = "am-scope";
        h.textContent = label;
        box.append(h);
        for (const s of list) box.append(buildRow(s));
      }
      wrap.append(box);
    } else if (!menus.length) {
      const p = document.createElement("p");
      p.className = "am-empty";
      p.textContent = "Dieses Modul hat keine Einstellungen, die du hier ändern kannst.";
      wrap.append(p);
    }

    const foot = document.createElement("footer");
    foot.className = "am-foot";
    foot.innerHTML = `
      ${settings.length ? `<button type="button" data-action="reset"><i class="fa-solid fa-rotate-left"></i> Standardwerte</button>` : ""}
      <button type="button" class="am-save" data-action="save"><i class="fa-solid fa-floppy-disk"></i> Speichern</button>`;
    wrap.append(foot);
    return wrap;
  }

  static #onSelect(event, target) {
    this.selected = target.dataset.module;
    this.render();
  }

  static #onOpenMenu(event, target) {
    const menu = game.settings.menus.get(target.dataset.key);
    if (menu) openMenu(menu);
  }

  static #onRunTool(event, target) {
    const mod = game.modules.get(target.dataset.module);
    const def = mod && toolDefsFor(mod)[Number(target.dataset.index)];
    if (!def) return;
    if (def.toggle) {
      const next = !(typeof def.active === "function" ? safeCall(def.active) : def.active);
      Promise.resolve(safeCall(def.onClick ?? def.onChange, next)).then(() => refreshControls());
    } else safeCall(def.onClick ?? def.onChange, event);
  }

  static #onModuleManagement() {
    const MM = foundry.applications.sidebar?.apps?.ModuleManagement ?? globalThis.ModuleManagement;
    if (MM) new MM().render(true);
  }

  static async #onReset() {
    const mod = game.modules.get(this.selected);
    if (!mod) return;
    const ok = await confirmDialog("Standardwerte", `Alle hier angezeigten Einstellungen von „${esc(shortTitle(mod))}“ auf die Standardwerte zurücksetzen?`);
    if (!ok) return;
    const form = this.element.querySelector("form.am-detail");
    for (const s of settingsOf(mod.id)) {
      const input = form?.querySelector(`[name="${CSS.escape(settingKey(s))}"]`);
      if (input) writeInput(input, s, defaultOf(s));
    }
    ui.notifications.info("Standardwerte eingetragen – zum Übernehmen „Speichern“ drücken.");
  }

  static async #onSave() {
    const mod = game.modules.get(this.selected);
    const form = this.element.querySelector("form.am-detail");
    if (!mod || !form) return;
    let reloadWorld = false;
    let reloadClient = false;
    let changed = 0;

    const shown = form.querySelector(`[name="${ID}.__shown"]`);
    if (shown) {
      const hidden = hiddenModules();
      const was = !hidden.has(mod.id);
      if (shown.checked !== was) {
        if (shown.checked) hidden.delete(mod.id);
        else hidden.add(mod.id);
        await game.settings.set(ID, "hiddenModules", Array.from(hidden));
        changed++;
      }
    }

    for (const s of settingsOf(mod.id)) {
      const key = settingKey(s);
      const input = form.querySelector(`[name="${CSS.escape(key)}"]`);
      if (!input) continue;
      let value;
      try { value = readInput(input, s); } catch (err) {
        ui.notifications.warn(`${loc(s.name) || s.key}: ungültiger Wert`);
        continue;
      }
      const current = game.settings.get(s.namespace, s.key);
      if (sameValue(current, value)) continue;
      try {
        await game.settings.set(s.namespace, s.key, value);
        changed++;
        if (s.requiresReload) {
          if (s.scope === "world") reloadWorld = true;
          else reloadClient = true;
        }
      } catch (err) {
        reportError(err);
      }
    }

    ui.notifications.info(changed ? `${shortTitle(mod)}: ${changed} Einstellung(en) gespeichert.` : "Keine Änderungen.");
    refreshControls();
    this.render();
    if (reloadWorld || reloadClient) {
      const SC = foundry.applications.settings?.SettingsConfig;
      if (SC?.reloadConfirm) await SC.reloadConfirm({ world: reloadWorld });
      else if (await confirmDialog("Neu laden", "Einige Änderungen werden erst nach einem Neuladen wirksam. Jetzt neu laden?")) foundry.utils.debouncedReload?.() ?? window.location.reload();
    }
  }
}

async function confirmDialog(title, content) {
  const D = foundry.applications.api.DialogV2;
  try {
    return await D.confirm({ window: { title }, content: `<p>${content}</p>`, rejectClose: false, modal: true });
  } catch (err) {
    return false;
  }
}

/* -------------------------------------------- */
/*  Einstellungen lesen / anzeigen              */
/* -------------------------------------------- */

const settingKey = (s) => `${s.namespace}.${s.key}`;

function canEdit(s) {
  if (!s.config) return false;
  if ((s.scope ?? "client") === "world") return game.user.isGM || game.user.can?.("SETTINGS_MODIFY");
  return true;
}

function settingsOf(modId) {
  return Array.from(game.settings.settings.values())
    .filter((s) => s.namespace === modId && canEdit(s) && s.key !== "hiddenModules");
}

function defaultOf(s) {
  const F = foundry.data.fields;
  if (s.type instanceof F.DataField) return s.default !== undefined ? s.default : s.type.getInitialValue?.({});
  return s.default;
}

function sameValue(a, b) {
  if (a === b) return true;
  if (typeof a === "object" || typeof b === "object") {
    try { return JSON.stringify(a) === JSON.stringify(b); } catch (err) { return false; }
  }
  return false;
}

function buildRow(s) {
  const row = document.createElement("div");
  row.className = "am-row";
  const value = game.settings.get(s.namespace, s.key);
  const label = document.createElement("div");
  label.className = "am-label";
  label.innerHTML = `<label>${esc(loc(s.name) || s.key)}${s.requiresReload ? ` <i class="fa-solid fa-rotate-right am-reload" data-tooltip="Erfordert Neuladen"></i>` : ""}</label>${s.hint ? `<p class="am-hint">${esc(loc(s.hint))}</p>` : ""}`;
  const field = document.createElement("div");
  field.className = "am-field";
  let input;
  try { input = buildInput(s, value); } catch (err) {
    console.warn(`${ID} | Eingabefeld für ${settingKey(s)} fehlgeschlagen`, err);
    input = document.createElement("span");
    input.className = "am-hint";
    input.textContent = "(nur in den Spieleinstellungen änderbar)";
  }
  field.append(input);
  row.append(label, field);
  return row;
}

function buildInput(s, value) {
  const name = settingKey(s);
  const F = foundry.data.fields;
  const E = foundry.applications.elements ?? {};
  const T = s.type;

  if (T instanceof F.DataField) {
    const el = T.toInput({ name, value, choices: s.choices });
    if (el instanceof HTMLElement) return el;
    const tmp = document.createElement("div");
    tmp.innerHTML = String(el);
    return tmp.firstElementChild ?? tmp;
  }

  if (T === Boolean) {
    const el = document.createElement("input");
    el.type = "checkbox";
    el.name = name;
    el.checked = !!value;
    return el;
  }

  if (s.choices) {
    const el = document.createElement("select");
    el.name = name;
    for (const [k, v] of Object.entries(s.choices)) {
      const o = document.createElement("option");
      o.value = k;
      o.textContent = loc(v);
      if (String(value) === k) o.selected = true;
      el.append(o);
    }
    return el;
  }

  if (T === Number) {
    if (s.range && E.HTMLRangePickerElement?.create) {
      return E.HTMLRangePickerElement.create({ name, value, min: s.range.min, max: s.range.max, step: s.range.step });
    }
    const el = document.createElement("input");
    el.type = "number";
    el.name = name;
    el.value = value ?? "";
    if (s.range) { el.min = s.range.min; el.max = s.range.max; el.step = s.range.step ?? "any"; } else el.step = "any";
    return el;
  }

  if (T === String || T === undefined) {
    if (s.filePicker && E.HTMLFilePickerElement?.create) {
      const type = s.filePicker === true ? "any" : s.filePicker;
      return E.HTMLFilePickerElement.create({ name, type, value: value ?? "" });
    }
    const el = document.createElement("input");
    el.type = "text";
    el.name = name;
    el.value = value ?? "";
    return el;
  }

  throw new Error("Nicht unterstützter Einstellungstyp");
}

function readInput(el, s) {
  const F = foundry.data.fields;
  const T = s.type;
  let raw;
  if (el instanceof HTMLInputElement && el.type === "checkbox") raw = el.checked;
  else if (el instanceof HTMLSelectElement && el.multiple) raw = Array.from(el.selectedOptions).map((o) => o.value);
  else if ("value" in el) raw = el.value;
  else {
    const inner = el.querySelector?.("input, select, textarea");
    if (!inner) throw new Error("Kein Eingabefeld");
    return readInput(inner, s);
  }

  if (T instanceof F.DataField) {
    if (T instanceof F.NumberField) raw = (raw === "" || raw === null) ? null : Number(raw);
    if (T instanceof F.BooleanField && typeof raw !== "boolean") raw = raw === "true" || raw === "on";
    return T.clean(raw);
  }
  if (T === Boolean) return !!raw;
  if (T === Number) {
    const n = Number(raw);
    if (!Number.isFinite(n)) throw new Error("Keine Zahl");
    return n;
  }
  return raw ?? "";
}

function writeInput(el, s, value) {
  if (el instanceof HTMLInputElement && el.type === "checkbox") el.checked = !!value;
  else if ("value" in el) el.value = value ?? "";
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

/* -------------------------------------------- */
/*  Start                                       */
/* -------------------------------------------- */

Hooks.once("init", () => {
  game.settings.register(ID, "absorbTools", {
    name: "Knöpfe aus der Token-Leiste übernehmen",
    hint: "Knöpfe, die andere Ascandir-Module in die Token-Werkzeugleiste hängen (z. B. Combat HUD, Gruppenübersicht, NSC-Belebung, Sichtkegel), erscheinen stattdessen im Ascandir-Menü.",
    scope: "world", config: true, type: Boolean, default: true,
    onChange: () => refreshControls()
  });
  game.settings.register(ID, "hideFromGameSettings", {
    name: "Ascandir-Module in den Spieleinstellungen ausblenden",
    hint: "Die Einstellungen der anderen Ascandir-Module erscheinen nicht mehr im normalen Fenster „Game Settings“, sondern nur noch im Ascandir Manager.",
    scope: "world", config: true, type: Boolean, default: true
  });
  game.settings.register(ID, "hiddenModules", {
    scope: "client", config: false, type: Array, default: [],
    onChange: () => refreshControls()
  });

  game.keybindings.register(ID, "openConfig", {
    name: "Ascandir-Modulfenster öffnen",
    editable: [],
    onDown: () => { AscandirConfig.open(); return true; }
  });

  // Erst hier anmelden: Alle anderen Module haben ihre getSceneControlButtons-Hooks
  // dann schon registriert, unserer läuft also zuletzt und sieht deren Knöpfe.
  Hooks.on("getSceneControlButtons", onGetSceneControlButtons);
  Hooks.on("renderSceneControls", onRenderSceneControls);
  Hooks.on("renderSettings", onRenderSettings);
  Hooks.on("renderSettingsConfig", onRenderSettingsConfig);
  wrapSettingsConfig();

  const publicApi = {
    /** Knöpfe für ein Modul anmelden (ersetzt die eingebauten Knöpfe dieses Moduls). */
    registerTools(moduleId, tools, { skipMenus = false, hideMenus = false } = {}) {
      if (!moduleId || !Array.isArray(tools)) throw new Error("registerTools(moduleId, tools[]) erwartet");
      const list = tools.filter((t) => t?.name && t?.title).map((t) => ({ ...t }));
      // hideMenus: das Modul bringt eigene Knöpfe für seine Menüs mit → Menüs weder im Schnellzugriff noch unter „Weitere Einstellungen“
      list.skipMenus = !!skipMenus || !!hideMenus;
      list.hideMenus = !!hideMenus;
      registered.set(moduleId, list);
      refreshControls();
    },
    unregisterTools(moduleId) {
      registered.delete(moduleId);
      refreshControls();
    },
    /** Konfigurationsfenster öffnen, optional direkt bei einem Modul. */
    open: (moduleId) => AscandirConfig.open(moduleId),
    /** Ascandir-Menü-Leiste neu aufbauen (z. B. nach Änderung eines Knopf-Zustands). */
    refresh: () => refreshControls(),
    modules: () => ascandirModules(),
    isAscandirModule
  };
  game.modules.get(ID).api = publicApi;
});

Hooks.once("setup", () => {
  Hooks.callAll("ascandirManager.register", game.modules.get(ID).api);
});

Hooks.once("ready", () => {
  // Zustände eingebauter Umschalter aktuell halten
  Hooks.on("updateSetting", (doc) => {
    if (["ascandir-music-switcher.enabled", "ascandir-dnd5e-rest-manager.state"].includes(doc?.key)) refreshControls();
  });
  refreshControls();
  console.log(`${ID} | v${game.modules.get(ID)?.version} geladen – ${ascandirModules().filter((m) => m.active).length} Ascandir-Module aktiv`);
});
