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
  [ID]: "ascandir-rune",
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
  "ascandir-yourturn": "fa-solid fa-hourglass-half",
  "ascandir-dnd5e-character-creator": "fa-solid fa-user-plus",
  "ascandir-kompendium-importer": "fa-solid fa-book-atlas",
  "ascandir-chat-autoscroll": "fa-solid fa-comments",
  "ascandir-pf1e-pathcompanion-importer": "fa-solid fa-file-import"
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

/* -------------------------------------------- */
/*  Schlüssel von Einstellungen und Menüs        */
/* -------------------------------------------- */
// Foundry speichert je nach Version "key" kurz ("gmSettings") oder schon mit Modul davor
// ("modul.gmSettings"). Diese Helfer funktionieren mit beiden Schreibweisen.
const shortKeyOf = (obj) => {
  const k = String(obj?.key ?? "");
  const ns = String(obj?.namespace ?? "");
  return ns && k.startsWith(`${ns}.`) ? k.slice(ns.length + 1) : k;
};
const fullKeyOf = (obj) => (obj?.id && String(obj.id).includes(".") ? String(obj.id) : `${obj.namespace}.${shortKeyOf(obj)}`);

/** Menü zu einem vollen Schlüssel finden – egal, wie Foundry es abgelegt hat. */
function findMenu(fullKey) {
  const menus = game.settings.menus;
  const direct = menus?.get?.(fullKey);
  if (direct) return direct;
  for (const [mapKey, m] of menus?.entries?.() ?? []) {
    if (mapKey === fullKey || fullKeyOf(m) === fullKey) return m;
  }
  return null;
}

/** Einstellung zu einem vollen Schlüssel finden. */
function findSetting(fullKey) {
  const all = game.settings.settings;
  const direct = all?.get?.(fullKey);
  if (direct) return direct;
  for (const st of all?.values?.() ?? []) if (fullKeyOf(st) === fullKey) return st;
  return null;
}
const getSetting = (st) => game.settings.get(st.namespace, shortKeyOf(st));
const setSetting = (st, value) => game.settings.set(st.namespace, shortKeyOf(st), value);

function menusOf(modId) {
  const skip = SKIP_MENUS[modId] ?? [];
  return Array.from(game.settings.menus?.values?.() ?? [])
    .filter((m) => m.namespace === modId && !skip.includes(shortKeyOf(m)))
    .filter((m) => !m.restricted || game.user.isGM);
}

function openMenu(menu) {
  try {
    const App = menu.type;
    const app = new App();
    // { force: true } öffnet ApplicationV2 sicher; bei alten Applications ist ein Objekt ebenfalls „wahr“ (= force)
    const p = app.render({ force: true });
    Promise.resolve(p).then(() => app.bringToFront?.()).catch(() => {});
    p?.catch?.((err) => {
      console.error(`${ID} | Menü konnte nicht geöffnet werden`, menu, err);
      ui.notifications.error(`„${loc(menu.name) || shortKeyOf(menu)}“ konnte nicht geöffnet werden: ${err?.message ?? err}`);
    });
  } catch (err) {
    console.error(`${ID} | Menü konnte nicht geöffnet werden`, menu, err);
    ui.notifications.error(`„${loc(menu.name) || shortKeyOf(menu)}“ konnte nicht geöffnet werden.`);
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
        name: `menu-${shortKeyOf(menu)}`,
        title: loc(menu.name) || loc(menu.label) || shortKeyOf(menu),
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
    icon: "ascandir-rune",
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
  btn.innerHTML = `<i class="ascandir-rune" aria-hidden="true"></i> Ascandir Manager`;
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

/* -------------------------------------------- */
/*  Katalog: alle Ascandir-Module auf GitHub     */
/* -------------------------------------------- */

const GH_OWNER = "Ascandir";
const CATALOG_STORE = `${ID}.catalog.v1`;
const CATALOG_TTL = 6 * 60 * 60 * 1000;
/** Rückfallebene, falls die GitHub-API nicht antwortet (Rate-Limit o. Ä.). */
const KNOWN_REPOS = [
  "Ascandir---Groupoverview", "Ascandir---Feat-Skill-Fixes", "Ascandir---Combat-HUD", "Ascandir---DnD5e-Rest-Manager",
  "Ascandir---DnD5e-Spoils-Skullduggery", "Ascandir---DnD5e-NPC-Behavior-Automation", "Ascandir---DnD5e-InventoryDoll",
  "Ascandir---Token-Soundboard", "Ascandir---PF1e-Pathcompanion-Importer", "Ascandir---YourTurn",
  "Ascandir---DnD5e-Persistent-Thrown-Weapons-Items", "Ascandir---Mounting", "Ascandir---DnD5e-Stealth-n-Vision",
  "Ascandir---Music-Switcher", "Ascandir---Token-HUD-Folders", "Ascandir---Performance-Analyst",
  "Ascandir---DnD5e-Combat-Carousel", "Ascandir---DnD5e-Lootplacement", "Ascandir---DnD5e-Movement-Options",
  "Ascandir---DnD5e-Missionboard", "Ascandir---DnD5e-Automations", "Ascandir---Manager",
  "Ascandir---Character-Creator-v0.1.0", "Ascandir---Kompendium-Importer", "Ascandir---Chat-Autoscroll"
].map((name) => ({ name, default_branch: "main", html_url: `https://github.com/${GH_OWNER}/${name}` }));

const catalog = { status: "idle", items: [], at: 0, error: null, listeners: new Set() };

function catalogNotify() {
  for (const fn of catalog.listeners) { try { fn(); } catch (err) { console.warn(err); } }
}

function readCatalogCache() {
  try {
    const raw = window.localStorage?.getItem(CATALOG_STORE);
    return raw ? JSON.parse(raw) : null;
  } catch (err) { return null; }
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

/** Alle Repos des Kontos holen; jedes Repo mit gültiger module.json zählt als Foundry-Modul. */
async function loadCatalog({ force = false } = {}) {
  if (catalog.status === "loading") return;
  if (!force) {
    const cached = readCatalogCache();
    if (cached?.items && Date.now() - cached.at < CATALOG_TTL) {
      Object.assign(catalog, { status: "ready", items: cached.items, at: cached.at, error: null });
      return catalogNotify();
    }
  }
  catalog.status = "loading";
  catalog.error = null;
  catalogNotify();
  let repos;
  try {
    repos = (await fetchJson(`https://api.github.com/users/${GH_OWNER}/repos?per_page=100&type=owner&sort=pushed`))
      .filter((r) => !r.fork && !r.archived && !r.private);
  } catch (err) {
    console.warn(`${ID} | GitHub-Liste nicht erreichbar, nutze bekannte Repos`, err);
    repos = KNOWN_REPOS;
  }
  const items = [];
  const queue = [...repos];
  const worker = async () => {
    while (queue.length) {
      const repo = queue.shift();
      try {
        const mj = await fetchJson(`https://raw.githubusercontent.com/${GH_OWNER}/${repo.name}/${repo.default_branch || "main"}/module.json`);
        if (!mj?.id || !mj?.title || !(mj.esmodules || mj.scripts || mj.compatibility)) continue;
        items.push({
          id: mj.id,
          title: mj.title,
          version: mj.version ?? "",
          description: mj.description ?? repo.description ?? "",
          manifest: mj.manifest ?? "",
          url: repo.html_url ?? mj.url ?? "",
          minimum: mj.compatibility?.minimum ?? null,
          maximum: mj.compatibility?.maximum ?? null,
          systems: (mj.relationships?.systems ?? []).map((s) => s.id).filter(Boolean)
        });
      } catch (err) { /* kein Foundry-Modul oder nicht erreichbar */ }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  if (!items.length) {
    Object.assign(catalog, { status: "error", error: "GitHub ist gerade nicht erreichbar." });
    return catalogNotify();
  }
  items.sort((a, b) => shortTitle(a).localeCompare(shortTitle(b), "de"));
  Object.assign(catalog, { status: "ready", items, at: Date.now() });
  try { window.localStorage?.setItem(CATALOG_STORE, JSON.stringify({ items, at: catalog.at })); } catch (err) { /* egal */ }
  catalogNotify();
}

/** Katalog-Einträge, die nicht installiert sind. */
const notInstalled = () => catalog.items.filter((c) => !game.modules.get(c.id));
const catalogEntry = (id) => catalog.items.find((c) => c.id === id);

/** Neuere Version auf GitHub als installiert? */
function updateFor(mod) {
  const c = catalogEntry(mod.id);
  if (!c?.version || !mod.version) return null;
  const newer = foundry.utils?.isNewerVersion?.(c.version, mod.version);
  return newer ? c.version : null;
}

/** Hinweise zur Kompatibilität eines nicht installierten Moduls. */
function compatNotes(c) {
  const notes = [];
  const gen = Number(game.release?.generation ?? String(game.version ?? "").split(".")[0]);
  const min = Number(String(c.minimum ?? "").split(".")[0]);
  const max = Number(String(c.maximum ?? "").split(".")[0]);
  if (gen && min && gen < min) notes.push(`Benötigt Foundry v${min}`);
  if (gen && max && gen > max) notes.push(`Nur bis Foundry v${max}`);
  if (c.systems.length && game.system?.id && !c.systems.includes(game.system.id)) notes.push(`Für ${c.systems.join(", ")} (diese Welt: ${game.system.id})`);
  return notes;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    return false;
  }
}

const { ApplicationV2 } = foundry.applications.api;

const SCOPES = [
  { id: "world", label: "Für alle Spieler (Welt)", icon: "fa-solid fa-earth-europe", short: "Welt" },
  { id: "user", label: "Für deinen Benutzer", icon: "fa-solid fa-user", short: "Benutzer" },
  { id: "client", label: "Nur auf diesem Rechner", icon: "fa-solid fa-desktop", short: "Dieser Rechner" }
];
const scopeOf = (s) => SCOPES.find((x) => x.id === (s.scope ?? "client")) ?? SCOPES[2];

/** Suchbegriffe: Kleinbuchstaben, an Leerzeichen getrennt, alle müssen vorkommen. */
const norm = (s) => String(s ?? "").toLocaleLowerCase("de");
const termsOf = (q) => norm(q).split(/\s+/).filter(Boolean);

/** Text escapen und Treffer markieren. */
function hl(text, terms) {
  const src = String(text ?? "");
  if (!terms?.length || !src) return esc(src);
  const low = norm(src);
  const ranges = [];
  for (const t of terms) {
    let i = low.indexOf(t);
    while (i !== -1) { ranges.push([i, i + t.length]); i = low.indexOf(t, i + t.length); }
  }
  if (!ranges.length || low.length !== src.length) return esc(src);
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) {
    const last = merged.at(-1);
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  let out = "";
  let pos = 0;
  for (const [a, b] of merged) {
    out += esc(src.slice(pos, a)) + `<mark>${esc(src.slice(a, b))}</mark>`;
    pos = b;
  }
  return out + esc(src.slice(pos));
}

/** Schnellzugriff-Aktionen eines Moduls (ohne Einstellungs-Menüs – die stehen unter „Einrichten“). */
const actionsOf = (mod) => (mod.id === ID ? [] : toolDefsFor(mod).filter((d) => !String(d.name).startsWith("menu-")));
const setupMenusOf = (mod) => (registered.get(mod.id)?.hideMenus ? [] : menusOf(mod.id));

class AscandirConfig extends ApplicationV2 {
  static #instance = null;

  static open(moduleId) {
    this.#instance ??= new AscandirConfig();
    if (moduleId) { this.#instance.selected = moduleId; this.#instance.query = ""; }
    this.#instance.render({ force: true });
    this.#instance.bringToFront?.();
    return this.#instance;
  }

  selected = null;
  query = "";
  /** Ungespeicherte Änderungen über alle Module: "namespace.key" → Wert */
  dirty = new Map();
  #searchTimer = null;

  static DEFAULT_OPTIONS = {
    id: "ascandir-manager-config",
    tag: "div",
    classes: ["ascandir-manager"],
    window: { title: "Ascandir Manager", icon: "ascandir-rune", resizable: true },
    position: { width: 940, height: 700 },
    actions: {}
  };

  /** Klick-Aktionen des Fensters (eigene Verteilung, siehe _onFirstRender) */
  static #HANDLERS = {
      select: AscandirConfig.#onSelect,
      save: AscandirConfig.#onSave,
      discard: AscandirConfig.#onDiscard,
      clearSearch: AscandirConfig.#onClearSearch,
      revertRow: AscandirConfig.#onRevertRow,
      defaultRow: AscandirConfig.#onDefaultRow,
      resetModule: AscandirConfig.#onResetModule,
      openMenu: AscandirConfig.#onOpenMenu,
      runTool: AscandirConfig.#onRunTool,
      moduleManagement: AscandirConfig.#onModuleManagement,
      copyManifest: AscandirConfig.#onCopyManifest,
      refreshCatalog: AscandirConfig.#onRefreshCatalog
  };

  /* ---------- Aufbau ---------- */

  async _prepareContext() {
    const mods = ascandirModules();
    const isCatalog = String(this.selected ?? "").startsWith("catalog:") && catalogEntry(this.selected.slice(8));
    if (!isCatalog && !mods.some((m) => m.id === this.selected)) this.selected = (mods.find((m) => m.active && m.id !== ID) ?? mods[0])?.id ?? null;
    return { mods };
  }

  async _renderHTML({ mods }) {
    const el = document.createElement("div");
    el.className = "am-shell";
    el.innerHTML = `
      <header class="am-top">
        <div class="am-search" role="search">
          <i class="fa-solid fa-magnifying-glass am-search-icon" aria-hidden="true"></i>
          <input type="search" class="am-search-input" value="${esc(this.query)}" autocomplete="off" spellcheck="false"
            aria-label="Einstellungen aller Ascandir-Module durchsuchen" placeholder="Einstellung suchen, z. B. Lautstärke, Sichtkegel, Rationen …">
          <button type="button" class="am-icon-btn am-search-clear" data-am="clearSearch" aria-label="Suche leeren" data-tooltip="Suche leeren"${this.query ? "" : " hidden"}><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
          <kbd class="am-kbd" aria-hidden="true">Strg + F</kbd>
        </div>
        <p class="am-search-meta" aria-live="polite"></p>
      </header>
      <div class="am-body">
        <nav class="am-side" aria-label="Ascandir-Module"></nav>
        <div class="am-main" tabindex="-1"></div>
      </div>
      <footer class="am-foot">
        <p class="am-status" aria-live="polite"></p>
        <div class="am-foot-actions">
          <button type="button" class="am-btn" data-am="discard">Änderungen verwerfen</button>
          <button type="button" class="am-btn am-btn-primary" data-am="save"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Speichern</button>
        </div>
      </footer>`;
    try { this.#fillSide(el.querySelector(".am-side"), mods); } catch (err) { reportError(err); }
    try {
      this.#fillMain(el.querySelector(".am-main"), mods);
    } catch (err) {
      reportError(err);
      el.querySelector(".am-main").innerHTML = `<div class="am-state"><h2>Dieses Modul konnte nicht angezeigt werden</h2><p>${esc(err?.message ?? err)}</p></div>`;
    }
    this.#fillMeta(el, mods);
    this.#fillFooter(el);
    return el;
  }

  _replaceHTML(result, content) {
    const scroll = content.querySelector(".am-main")?.scrollTop ?? 0;
    const hadFocus = content.querySelector(".am-search-input") === document.activeElement;
    content.replaceChildren(result);
    const main = content.querySelector(".am-main");
    if (main) main.scrollTop = scroll;
    content.querySelector(".am-mod.is-selected")?.scrollIntoView?.({ block: "nearest" });
    if (hadFocus) {
      const input = content.querySelector(".am-search-input");
      input?.focus();
      input?.setSelectionRange?.(input.value.length, input.value.length);
    }
  }

  #safeFillSide() {
    const root = this.element;
    if (!root) return;
    if (this.#pointerDown) { this.#pendingSide = true; return; }
    try { this.#fillSide(root.querySelector(".am-side"), ascandirModules()); } catch (err) { reportError(err); }
  }

  #onCatalog = () => {
    const root = this.element;
    if (!root || !this.rendered) return;
    const mods = ascandirModules();
    this.#safeFillSide();
    // Hauptbereich nur neu aufbauen, wenn gerade nicht in ein Feld getippt wird
    const main = root.querySelector(".am-main");
    if (!main.contains(document.activeElement) || document.activeElement === main) {
      const scroll = main.scrollTop;
      this.#fillMain(main, mods);
      main.scrollTop = scroll;
    }
    this.#fillMeta(root, mods);
  };

  #pointerDown = false;
  #pendingSide = false;

  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    const root = this.element;
    root.addEventListener("click", (ev) => {
      const t = ev.target.closest?.("[data-am]");
      if (!t || !root.contains(t) || t.disabled) return;
      const fn = AscandirConfig.#HANDLERS[t.dataset.am];
      if (!fn) return;
      ev.preventDefault();
      ev.stopPropagation();
      try {
        const r = fn.call(this, ev, t);
        if (r instanceof Promise) r.catch((err) => reportError(err));
      } catch (err) {
        reportError(err);
      }
    });
    // Seitenleiste nie unter einem gedrückten Mausknopf ersetzen – sonst verpufft der Klick
    root.addEventListener("pointerdown", () => { this.#pointerDown = true; }, true);
    window.addEventListener("pointerup", () => {
      this.#pointerDown = false;
      if (this.#pendingSide) { this.#pendingSide = false; setTimeout(() => this.#safeFillSide(), 0); }
    }, true);
    root.addEventListener("keydown", (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "f") {
        ev.preventDefault();
        const input = root.querySelector(".am-search-input");
        input?.focus();
        input?.select();
      }
    });
    catalog.listeners.add(this.#onCatalog);
    loadCatalog();
    setTimeout(() => this.element?.querySelector(".am-search-input")?.focus(), 50);
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    const root = this.element;
    const input = root.querySelector(".am-search-input");
    input?.addEventListener("input", () => {
      clearTimeout(this.#searchTimer);
      this.#searchTimer = setTimeout(() => this.#setQuery(input.value), 90);
    });
    input?.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && input.value) {
        ev.preventDefault();
        ev.stopPropagation();
        input.value = "";
        this.#setQuery("");
      }
    });
    const main = root.querySelector(".am-main");
    main.addEventListener("change", (ev) => this.#onFieldChange(ev));
    main.addEventListener("input", (ev) => {
      if (ev.target.matches?.('input[type="text"], input[type="number"], input[type="range"], textarea')) this.#onFieldChange(ev);
    });
  }

  async close(options = {}) {
    if (this.dirty.size && !options.force) {
      const ok = await confirmDialog("Ungespeicherte Änderungen",
        `Du hast ${this.dirty.size === 1 ? "eine Änderung" : `${this.dirty.size} Änderungen`}, die noch nicht gespeichert ist. Fenster trotzdem schließen und die Änderungen verwerfen?`);
      if (!ok) return this;
      this.dirty.clear();
    }
    catalog.listeners.delete(this.#onCatalog);
    return super.close(options);
  }

  /* ---------- Teile neu zeichnen, ohne das Suchfeld zu ersetzen ---------- */

  #setQuery(q) {
    this.query = q.trim();
    const root = this.element;
    if (!root) return;
    const mods = ascandirModules();
    root.querySelector(".am-search-clear").hidden = !this.query;
    this.#fillSide(root.querySelector(".am-side"), mods);
    const main = root.querySelector(".am-main");
    this.#fillMain(main, mods);
    main.scrollTop = 0;
    this.#fillMeta(root, mods);
  }

  #refreshChrome() {
    const root = this.element;
    if (!root) return;
    this.#safeFillSide();
    this.#fillFooter(root);
  }

  /** Seitenleiste, Hauptbereich und Fußleiste direkt neu aufbauen (Suchfeld bleibt stehen). */
  #rebuild({ keepScroll = false } = {}) {
    const root = this.element;
    if (!root) return this.render({ force: true });
    const mods = ascandirModules();
    const main = root.querySelector(".am-main");
    const scroll = main.scrollTop;
    root.querySelector(".am-search-clear").hidden = !this.query;
    this.#safeFillSide();
    try {
      this.#fillMain(main, mods);
    } catch (err) {
      reportError(err);
      main.innerHTML = `<div class="am-state"><h2>Dieses Modul konnte nicht angezeigt werden</h2><p>${esc(err?.message ?? err)}</p></div>`;
    }
    main.scrollTop = keepScroll ? scroll : 0;
    this.#fillMeta(root, mods);
    this.#fillFooter(root);
    root.querySelector(".am-mod.is-selected")?.scrollIntoView?.({ block: "nearest" });
  }

  /* ---------- Seitenleiste ---------- */

  #dirtyCount(modId) {
    let n = 0;
    for (const k of this.dirty.keys()) if (k.startsWith(`${modId}.`)) n++;
    return n;
  }

  #fillSide(side, mods) {
    const sideScroll = side.scrollTop;
    this.#fillSideInner(side, mods);
    side.scrollTop = sideScroll;
  }

  #fillSideInner(side, mods) {
    const hits = this.query ? this.#searchResults(mods).counts : null;
    const hidden = hiddenModules();
    const item = (m) => {
      const selected = !this.query && m.id === this.selected;
      const dirty = this.#dirtyCount(m.id);
      const hitCount = hits?.get(m.id) ?? 0;
      const meta = [`v${m.version}`];
      const upd = updateFor(m);
      if (upd) meta.push(`Update v${upd}`);
      if (m.active && hidden.has(m.id)) meta.push("nicht in der Leiste");
      return `
        <li>
          <button type="button" class="am-mod${selected ? " is-selected" : ""}${hits && !hitCount ? " is-nohit" : ""}" data-am="select" data-module="${esc(m.id)}"
            ${selected ? 'aria-current="true"' : ""} title="${esc(m.title)}">
            <i class="${moduleIcon(m)} am-mod-icon" aria-hidden="true"></i>
            <span class="am-mod-text">
              <span class="am-mod-title">${esc(shortTitle(m))}</span>
              <span class="am-mod-meta">${esc(meta.join(" · "))}</span>
            </span>
            ${dirty ? `<span class="am-mod-dirty" data-tooltip="${dirty} ungespeichert"><i class="fa-solid fa-pen" aria-hidden="true"></i><span class="am-sr">${dirty} ungespeicherte Änderung(en)</span>${dirty}</span>` : ""}
            ${hits && hitCount ? `<span class="am-mod-hits"><span class="am-sr">Treffer: </span>${hitCount}</span>` : ""}
          </button>
        </li>`;
    };
    const active = mods.filter((m) => m.active);
    const inactive = mods.filter((m) => !m.active);
    const missing = notInstalled();
    const catItem = (c) => {
      const key = `catalog:${c.id}`;
      const selected = !this.query && this.selected === key;
      const hitCount = hits?.get(key) ?? 0;
      return `
        <li>
          <button type="button" class="am-mod am-mod-missing${selected ? " is-selected" : ""}${hits && !hitCount ? " is-nohit" : ""}" data-am="select" data-module="${esc(key)}"
            ${selected ? 'aria-current="true"' : ""} title="${esc(c.title)}">
            <i class="${moduleIcon(c)} am-mod-icon" aria-hidden="true"></i>
            <span class="am-mod-text">
              <span class="am-mod-title">${esc(shortTitle(c))}</span>
              <span class="am-mod-meta">v${esc(c.version)}${compatNotes(c).length ? " · nicht passend" : ""}</span>
            </span>
            ${hits && hitCount ? `<span class="am-mod-hits"><span class="am-sr">Treffer: </span>${hitCount}</span>` : ""}
          </button>
        </li>`;
    };
    const catalogHead = `
      <h2 class="am-side-head">Nicht installiert <span class="am-side-count">${catalog.status === "ready" ? missing.length : ""}</span>
        <button type="button" class="am-icon-btn am-side-refresh" data-am="refreshCatalog" aria-label="Liste von GitHub neu laden" data-tooltip="Von GitHub neu laden"${catalog.status === "loading" ? " disabled" : ""}>
          <i class="fa-solid fa-rotate${catalog.status === "loading" ? " fa-spin" : ""}" aria-hidden="true"></i></button>
      </h2>`;
    let catalogBody = "";
    if ((catalog.status === "loading" || catalog.status === "idle") && !catalog.items.length) catalogBody = `<p class="am-empty-small">Wird von GitHub geladen …</p>`;
    else if (catalog.status === "error" && !catalog.items.length) catalogBody = `<p class="am-empty-small">${esc(catalog.error)} <button type="button" class="am-link" data-am="refreshCatalog">Erneut versuchen</button></p>`;
    else if (catalog.items.length && !missing.length) catalogBody = `<p class="am-empty-small">Du hast alle Ascandir-Module installiert.</p>`;
    else catalogBody = `<ul class="am-list am-list-missing">${missing.map(catItem).join("")}</ul>`;
    if (!mods.length && !catalog.items.length && catalog.status !== "loading") {
      side.innerHTML = `<p class="am-empty-small">Keine Ascandir-Module installiert.</p>${catalogHead}${catalogBody}`;
      return;
    }
    side.innerHTML = `
      <h2 class="am-side-head">Aktiv <span class="am-side-count">${active.length}</span></h2>
      <ul class="am-list">${active.map(item).join("")}</ul>
      ${inactive.length ? `<h2 class="am-side-head">Nicht aktiv <span class="am-side-count">${inactive.length}</span></h2>
      <ul class="am-list am-list-inactive">${inactive.map(item).join("")}</ul>` : ""}
      ${catalogHead}${catalogBody}`;
  }

  /* ---------- Suche ---------- */

  #searchResults(mods) {
    const terms = termsOf(this.query);
    const groups = [];
    const counts = new Map();
    if (!terms.length) return { groups, counts, terms, total: 0 };
    const matches = (...fields) => {
      const hay = norm(fields.join(" \u0001 "));
      return terms.every((t) => hay.includes(t));
    };
    const score = (name, hint) => {
      const n = norm(name);
      const h = norm(hint);
      let sc = 0;
      for (const t of terms) sc += n.startsWith(t) ? 6 : n.includes(t) ? 4 : h.includes(t) ? 1 : 0;
      return sc;
    };
    for (const mod of mods.filter((m) => m.active)) {
      const modName = `${mod.title} ${shortTitle(mod)}`;
      const items = [];
      for (const s of settingsOf(mod.id)) {
        const name = loc(s.name) || shortKeyOf(s);
        const hint = loc(s.hint);
        const choices = s.choices ? Object.values(s.choices).map(loc).join(" ") : "";
        if (matches(name, hint, shortKeyOf(s), choices, modName)) items.push({ kind: "setting", s, score: score(name, hint) });
      }
      for (const m of setupMenusOf(mod)) {
        const name = loc(m.name) || loc(m.label) || shortKeyOf(m);
        const hint = loc(m.hint);
        if (matches(name, hint, loc(m.label), shortKeyOf(m), modName)) items.push({ kind: "menu", m, score: score(name, hint) });
      }
      actionsOf(mod).forEach((a, index) => {
        if (matches(a.title, a.name, modName)) items.push({ kind: "action", a, index, score: score(a.title, "") });
      });
      const titleHit = terms.every((t) => norm(modName).includes(t));
      if (!items.length && !titleHit) continue;
      items.sort((x, y) => y.score - x.score);
      const best = (titleHit ? 8 : 0) + (items[0]?.score ?? 0);
      groups.push({ mod, items, titleHit, best });
      counts.set(mod.id, items.length || 1);
    }
    for (const c of notInstalled()) {
      if (!matches(c.title, shortTitle(c), c.description)) continue;
      const sc = score(`${c.title} ${shortTitle(c)}`, c.description);
      groups.push({ mod: c, catalog: true, items: [], titleHit: true, best: sc - 1 });
      counts.set(`catalog:${c.id}`, 1);
    }
    groups.sort((a, b) => b.best - a.best || shortTitle(a.mod).localeCompare(shortTitle(b.mod), "de"));
    const total = groups.reduce((n, g) => n + (g.items.length || 1), 0);
    return { groups, counts, terms, total };
  }

  #fillMeta(root, mods) {
    const meta = root.querySelector(".am-search-meta");
    if (!meta) return;
    if (!this.query) { meta.textContent = ""; meta.hidden = true; return; }
    const { groups, total } = this.#searchResults(mods);
    meta.hidden = false;
    meta.textContent = groups.length
      ? `${total} ${total === 1 ? "Treffer" : "Treffer"} in ${groups.length} ${groups.length === 1 ? "Modul" : "Modulen"}`
      : "Keine Treffer";
  }

  /* ---------- Hauptbereich ---------- */

  #fillMain(main, mods) {
    main.replaceChildren();
    if (this.query) return main.append(this.#buildSearch(mods));
    if (String(this.selected).startsWith("catalog:")) {
      const c = catalogEntry(this.selected.slice(8));
      if (c) return main.append(this.#buildCatalog(c));
    }
    const mod = mods.find((m) => m.id === this.selected);
    if (!mod) {
      main.innerHTML = `<div class="am-state"><h2>Keine Ascandir-Module gefunden</h2><p>Sobald ein Modul mit dem Autor „Ascandir“ installiert ist, erscheint es hier.</p></div>`;
      return;
    }
    main.append(this.#buildModule(mod));
  }

  #buildSearch(mods) {
    const { groups, terms } = this.#searchResults(mods);
    const wrap = document.createElement("div");
    wrap.className = "am-results";
    if (!groups.length) {
      wrap.innerHTML = `
        <div class="am-state">
          <h2>Nichts gefunden für „${esc(this.query)}“</h2>
          <p>Gesucht wird in den Einstellungen aller aktiven Ascandir-Module und in den noch nicht installierten Modulen. Versuch ein kürzeres oder anderes Wort.</p>
          <button type="button" class="am-btn" data-am="clearSearch">Suche leeren</button>
        </div>`;
      return wrap;
    }
    for (const g of groups) {
      const sec = document.createElement("section");
      sec.className = "am-section am-result-group";
      sec.innerHTML = `
        <header class="am-result-head">
          <h2><i class="${moduleIcon(g.mod)}" aria-hidden="true"></i> ${hl(shortTitle(g.mod), terms)}${g.catalog ? ` <span class="am-tag">nicht installiert</span>` : ""}</h2>
          <button type="button" class="am-link" data-am="select" data-module="${esc(g.catalog ? `catalog:${g.mod.id}` : g.mod.id)}">${g.catalog ? "Ansehen" : "Modul öffnen"} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
        </header>`;
      const list = document.createElement("div");
      list.className = "am-rows";
      for (const it of g.items) {
        if (it.kind === "setting") list.append(this.#buildRow(it.s, terms, { showScope: true }));
        else if (it.kind === "menu") list.append(this.#buildMenuRow(it.m, terms));
        else list.append(this.#buildActionRow(g.mod, it.a, it.index, terms));
      }
      if (!g.items.length) {
        const p = document.createElement("p");
        p.className = "am-empty-small";
        p.innerHTML = g.catalog ? hl(g.mod.description || "Noch nicht installiert.", terms) : "Der Modulname passt – öffne das Modul, um alle Einstellungen zu sehen.";
        list.append(p);
      }
      sec.append(list);
      wrap.append(sec);
    }
    return wrap;
  }

  #buildCatalog(c) {
    const wrap = document.createElement("div");
    wrap.className = "am-module";
    const notes = compatNotes(c);
    const installed = game.modules.get(c.id);
    wrap.innerHTML = `
      <header class="am-head">
        <i class="${moduleIcon(c)} am-head-icon" aria-hidden="true"></i>
        <div class="am-head-text">
          <h2>${esc(c.title)}</h2>
          <p class="am-head-meta">Version ${esc(c.version)} auf GitHub · <code>${esc(c.id)}</code> · ${installed ? "installiert" : "nicht installiert"}</p>
        </div>
      </header>
      ${c.description ? `<p class="am-desc">${esc(c.description)}</p>` : ""}
      ${notes.length ? `<p class="am-warn"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><span>${esc(notes.join(" · "))}</span></p>` : ""}
      <section class="am-section">
        <h3 class="am-section-head">So installierst du es</h3>
        ${c.manifest ? `
        <div class="am-manifest">
          <label for="am-manifest-${esc(c.id)}">Manifest-URL</label>
          <div class="am-manifest-row">
            <input type="text" id="am-manifest-${esc(c.id)}" readonly value="${esc(c.manifest)}">
            <button type="button" class="am-btn am-btn-primary" data-am="copyManifest" data-url="${esc(c.manifest)}"><i class="fa-solid fa-copy" aria-hidden="true"></i> <span class="am-copy-label">Kopieren</span></button>
          </div>
        </div>` : `<p class="am-hint">Dieses Modul hat noch keine Manifest-URL – sieh auf GitHub nach.</p>`}
        <ol class="am-steps">
          <li>Manifest-URL kopieren.</li>
          <li>In Foundry zur Einrichtung wechseln: Einstellungen-Seitenleiste → <b>Zurück zur Einrichtung</b> (nur als SL).</li>
          <li>Reiter <b>Add-on-Module</b> → <b>Modul installieren</b>, die URL unten bei „Manifest-URL“ einfügen und auf <b>Installieren</b> klicken.</li>
          <li>Welt starten und das Modul unter <b>Module verwalten</b> aktivieren.</li>
        </ol>
        ${c.url ? `<p><a class="am-extlink" href="${esc(c.url)}" target="_blank" rel="noopener">Auf GitHub ansehen <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a></p>` : ""}
      </section>`;
    return wrap;
  }

  #buildModule(mod) {
    const wrap = document.createElement("div");
    wrap.className = "am-module";
    const desc = String(mod.description ?? "").trim();
    const hidden = hiddenModules();
    const showToggle = mod.active && mod.id !== ID;
    wrap.innerHTML = `
      <header class="am-head">
        <i class="${moduleIcon(mod)} am-head-icon" aria-hidden="true"></i>
        <div class="am-head-text">
          <h2>${esc(mod.title)}</h2>
          <p class="am-head-meta">Version ${esc(mod.version)} · <code>${esc(mod.id)}</code>${mod.active ? "" : " · nicht aktiv"}</p>
        </div>
        ${showToggle ? `
        <label class="am-switch" data-tooltip="Wirkt sofort, nur für dich">
          <input type="checkbox" class="am-shown" data-module="${esc(mod.id)}" ${hidden.has(mod.id) ? "" : "checked"}>
          <span>Knöpfe in der Werkzeugleiste</span>
        </label>` : ""}
      </header>
      ${desc ? `<p class="am-desc">${esc(desc)}</p>` : ""}
      ${updateFor(mod) ? `<p class="am-update"><i class="fa-solid fa-circle-up" aria-hidden="true"></i><span>Version ${esc(updateFor(mod))} ist auf GitHub verfügbar. ${game.user.isGM ? "In der Einrichtung unter Add-on-Module auf <b>Update</b> klicken." : "Sag deinem SL Bescheid."}</span></p>` : ""}`;

    if (!mod.active) {
      wrap.insertAdjacentHTML("beforeend", `
        <div class="am-state am-state-inline">
          <h3>Dieses Modul ist installiert, aber in dieser Welt nicht aktiviert.</h3>
          <p>Aktiviere es in der Modulverwaltung, dann erscheinen hier seine Einstellungen.</p>
          ${game.user.isGM ? `<button type="button" class="am-btn" data-am="moduleManagement"><i class="fa-solid fa-cube" aria-hidden="true"></i> Modulverwaltung öffnen</button>` : ""}
        </div>`);
      return wrap;
    }

    const actions = actionsOf(mod);
    if (actions.length) {
      const sec = document.createElement("section");
      sec.className = "am-section";
      sec.innerHTML = `<h3 class="am-section-head">Schnellzugriff</h3>
        <div class="am-actions">${actions.map((a, i) => {
          const pressed = a.toggle ? !!(typeof a.active === "function" ? safeCall(a.active) : a.active) : null;
          return `<button type="button" class="am-btn am-btn-quiet" data-am="runTool" data-module="${esc(mod.id)}" data-index="${i}"${pressed === null ? "" : ` aria-pressed="${pressed}"`}>
            <i class="${esc(a.icon || moduleIcon(mod))}" aria-hidden="true"></i> ${esc(a.title)}${pressed === null ? "" : `<span class="am-state-tag">${pressed ? "an" : "aus"}</span>`}</button>`;
        }).join("")}</div>`;
      wrap.append(sec);
    }

    const menus = setupMenusOf(mod);
    if (menus.length) {
      const sec = document.createElement("section");
      sec.className = "am-section";
      sec.innerHTML = `<h3 class="am-section-head">Einrichten</h3>`;
      const rows = document.createElement("div");
      rows.className = "am-rows";
      for (const m of menus) rows.append(this.#buildMenuRow(m, []));
      sec.append(rows);
      wrap.append(sec);
    }

    const settings = settingsOf(mod.id);
    for (const scope of SCOPES) {
      const list = settings.filter((s) => (s.scope ?? "client") === scope.id);
      if (!list.length) continue;
      const sec = document.createElement("section");
      sec.className = "am-section";
      sec.innerHTML = `<h3 class="am-section-head"><i class="${scope.icon}" aria-hidden="true"></i> ${scope.label}</h3>`;
      const rows = document.createElement("div");
      rows.className = "am-rows";
      for (const s of list) rows.append(this.#buildRow(s, []));
      sec.append(rows);
      wrap.append(sec);
    }

    if (settings.length) {
      wrap.insertAdjacentHTML("beforeend", `
        <div class="am-module-foot">
          <button type="button" class="am-btn am-btn-quiet" data-am="resetModule" data-module="${esc(mod.id)}"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Alle auf Standard setzen</button>
          <span class="am-hint">Trägt nur die Standardwerte ein – übernommen wird erst mit „Speichern“.</span>
        </div>`);
    } else if (!menus.length && !actions.length) {
      wrap.insertAdjacentHTML("beforeend", `<div class="am-state am-state-inline"><p>Dieses Modul hat keine Einstellungen, die du hier ändern kannst.</p></div>`);
    }
    return wrap;
  }

  /* ---------- Zeilen ---------- */

  #buildRow(s, terms, { showScope = false } = {}) {
    const key = settingKey(s);
    const saved = getSetting(s);
    const isDirty = this.dirty.has(key);
    const value = isDirty ? this.dirty.get(key) : saved;
    const inputId = `am-f-${key.replace(/[^a-z0-9_-]/gi, "_")}`;
    const row = document.createElement("div");
    row.className = `am-row${isDirty ? " is-dirty" : ""}`;
    row.dataset.key = key;
    const scope = scopeOf(s);
    row.innerHTML = `
      <div class="am-label">
        <label for="${inputId}">${hl(loc(s.name) || shortKeyOf(s), terms)}</label>
        <span class="am-tags">
          <span class="am-dirty-tag"${isDirty ? "" : " hidden"}><i class="fa-solid fa-pen" aria-hidden="true"></i> Geändert</span>
          ${showScope ? `<span class="am-tag"><i class="${scope.icon}" aria-hidden="true"></i> ${scope.short}</span>` : ""}
          ${s.requiresReload ? `<span class="am-tag"><i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Neu laden nötig</span>` : ""}
        </span>
        ${s.hint ? `<p class="am-hint">${hl(loc(s.hint), terms)}</p>` : ""}
      </div>
      <div class="am-field"></div>
      <div class="am-row-actions"></div>`;
    let input;
    try {
      input = buildInput(s, value);
      const focusable = input.matches?.("input, select, textarea") ? input : input.querySelector?.("input, select, textarea");
      if (focusable) focusable.id = inputId;
      else input.id = inputId;
    } catch (err) {
      console.warn(`${ID} | Eingabefeld für ${key} fehlgeschlagen`, err);
      input = document.createElement("span");
      input.className = "am-hint";
      input.textContent = "Dieser Einstellungstyp lässt sich hier nicht bearbeiten.";
    }
    row.querySelector(".am-field").append(input);
    this.#fillRowActions(row, s, value, isDirty);
    return row;
  }

  #fillRowActions(row, s, value, isDirty) {
    const box = row.querySelector(".am-row-actions");
    const tag = row.querySelector(".am-dirty-tag");
    if (tag) tag.hidden = !isDirty;
    const atDefault = sameValue(value, defaultOf(s));
    box.innerHTML = `
      ${isDirty ? `<button type="button" class="am-icon-btn" data-am="revertRow" data-key="${esc(row.dataset.key)}" aria-label="Änderung zurücknehmen" data-tooltip="Änderung zurücknehmen"><i class="fa-solid fa-arrow-rotate-left" aria-hidden="true"></i></button>` : ""}
      ${atDefault ? "" : `<button type="button" class="am-icon-btn" data-am="defaultRow" data-key="${esc(row.dataset.key)}" aria-label="Standardwert eintragen" data-tooltip="Standardwert eintragen"><i class="fa-solid fa-eraser" aria-hidden="true"></i></button>`}`;
  }

  #buildMenuRow(m, terms) {
    const row = document.createElement("div");
    row.className = "am-row am-row-menu";
    row.innerHTML = `
      <div class="am-label">
        <span class="am-label-text">${hl(loc(m.name) || loc(m.label) || shortKeyOf(m), terms)}</span>
        ${m.hint ? `<p class="am-hint">${hl(loc(m.hint), terms)}</p>` : ""}
      </div>
      <div class="am-field">
        <button type="button" class="am-btn" data-am="openMenu" data-key="${esc(fullKeyOf(m))}">
          <i class="${esc(m.icon || "fa-solid fa-sliders")}" aria-hidden="true"></i> ${esc(loc(m.label) || "Öffnen")}</button>
      </div>
      <div class="am-row-actions"></div>`;
    return row;
  }

  #buildActionRow(mod, a, index, terms) {
    const row = document.createElement("div");
    row.className = "am-row am-row-menu";
    row.innerHTML = `
      <div class="am-label">
        <span class="am-label-text">${hl(a.title, terms)}</span>
        <span class="am-tags"><span class="am-tag"><i class="fa-solid fa-bolt" aria-hidden="true"></i> Aktion</span></span>
      </div>
      <div class="am-field">
        <button type="button" class="am-btn" data-am="runTool" data-module="${esc(mod.id)}" data-index="${index}">
          <i class="${esc(a.icon || moduleIcon(mod))}" aria-hidden="true"></i> Ausführen</button>
      </div>
      <div class="am-row-actions"></div>`;
    return row;
  }

  /* ---------- Änderungen verfolgen ---------- */

  #onFieldChange(ev) {
    const t = ev.target;
    if (t.classList?.contains("am-shown")) return this.#toggleShown(t);
    const row = t.closest?.(".am-row[data-key]");
    if (!row) return;
    const s = findSetting(row.dataset.key);
    if (!s) return;
    const input = row.querySelector(".am-field > *");
    let value;
    try { value = readInput(input, s); } catch (err) { return; }
    const saved = getSetting(s);
    const isDirty = !sameValue(value, saved);
    if (isDirty) this.dirty.set(row.dataset.key, value);
    else this.dirty.delete(row.dataset.key);
    row.classList.toggle("is-dirty", isDirty);
    this.#fillRowActions(row, s, value, isDirty);
    this.#refreshChrome();
  }

  async #toggleShown(input) {
    const hidden = hiddenModules();
    if (input.checked) hidden.delete(input.dataset.module);
    else hidden.add(input.dataset.module);
    await game.settings.set(ID, "hiddenModules", Array.from(hidden));
    this.#refreshChrome();
  }

  #fillFooter(root) {
    const status = root.querySelector(".am-status");
    const save = root.querySelector('[data-am="save"]');
    const discard = root.querySelector('[data-am="discard"]');
    const n = this.dirty.size;
    const modCount = new Set(Array.from(this.dirty.keys()).map((k) => k.split(".")[0])).size;
    status.innerHTML = n
      ? `<i class="fa-solid fa-pen" aria-hidden="true"></i> ${n === 1 ? "1 ungespeicherte Änderung" : `${n} ungespeicherte Änderungen`}${modCount > 1 ? ` in ${modCount} Modulen` : ""}`
      : `<i class="fa-solid fa-check" aria-hidden="true"></i> Alles gespeichert`;
    status.classList.toggle("has-changes", !!n);
    save.disabled = !n;
    discard.disabled = !n;
  }

  /** Eine Zeile (wo auch immer sie gerade steht) auf einen Wert setzen. */
  #setRowValue(key, value) {
    const s = findSetting(key);
    const row = this.element?.querySelector(`.am-row[data-key="${CSS.escape(key)}"]`);
    if (!s) return;
    const saved = getSetting(s);
    if (sameValue(value, saved)) this.dirty.delete(key);
    else this.dirty.set(key, value);
    if (row) row.replaceWith(this.#buildRow(s, termsOf(this.query), { showScope: !!this.query }));
  }

  /* ---------- Aktionen ---------- */

  static #onSelect(event, target) {
    this.selected = target.dataset.module;
    if (this.query) {
      this.query = "";
      const input = this.element.querySelector(".am-search-input");
      if (input) input.value = "";
    }
    this.#rebuild();
  }

  static #onClearSearch() {
    const input = this.element.querySelector(".am-search-input");
    if (input) { input.value = ""; input.focus(); }
    this.#setQuery("");
  }

  static #onRevertRow(event, target) {
    const key = target.dataset.key;
    const s = findSetting(key);
    if (s) this.#setRowValue(key, getSetting(s));
    this.#refreshChrome();
  }

  static #onDefaultRow(event, target) {
    const key = target.dataset.key;
    const s = findSetting(key);
    if (s) this.#setRowValue(key, defaultOf(s));
    this.#refreshChrome();
  }

  static #onResetModule(event, target) {
    const modId = target.dataset.module;
    for (const s of settingsOf(modId)) this.#setRowValue(settingKey(s), defaultOf(s));
    this.#refreshChrome();
    ui.notifications.info("Standardwerte eingetragen. Übernommen wird erst mit „Speichern“, „Änderungen verwerfen“ macht es rückgängig.");
  }

  static #onDiscard() {
    if (!this.dirty.size) return;
    this.dirty.clear();
    this.#rebuild({ keepScroll: true });
  }

  static #onOpenMenu(event, target) {
    const menu = findMenu(target.dataset.key);
    if (menu) openMenu(menu);
    else ui.notifications.error(`Einstellungs-Menü „${target.dataset.key}“ nicht gefunden.`);
  }

  static #onRunTool(event, target) {
    const mod = game.modules.get(target.dataset.module);
    const def = mod && actionsOf(mod)[Number(target.dataset.index)];
    if (!def) return;
    if (def.toggle) {
      const next = !(typeof def.active === "function" ? safeCall(def.active) : def.active);
      Promise.resolve(safeCall(def.onClick ?? def.onChange, next)).then(() => {
        refreshControls();
        if (!this.query) this.#rebuild({ keepScroll: true });
      });
    } else safeCall(def.onClick ?? def.onChange, event);
  }

  static async #onCopyManifest(event, target) {
    const url = target.dataset.url;
    const ok = await copyText(url);
    if (ok) {
      ui.notifications.info("Manifest-URL kopiert.");
      target.querySelector(".am-copy-label").textContent = "Kopiert";
    } else {
      const input = target.closest(".am-manifest")?.querySelector("input");
      input?.focus();
      input?.select();
      ui.notifications.warn("Kopieren nicht erlaubt – die URL ist markiert, drück Strg + C.");
    }
  }

  static #onRefreshCatalog() {
    loadCatalog({ force: true });
  }

  static #onModuleManagement() {
    const MM = foundry.applications.sidebar?.apps?.ModuleManagement ?? globalThis.ModuleManagement;
    if (MM) new MM().render(true);
  }

  static async #onSave() {
    if (!this.dirty.size) return;
    let reloadWorld = false;
    let reloadClient = false;
    let saved = 0;
    const failed = [];
    for (const [key, value] of Array.from(this.dirty.entries())) {
      const s = findSetting(key);
      if (!s) { this.dirty.delete(key); continue; }
      try {
        await setSetting(s, value);
        this.dirty.delete(key);
        saved++;
        if (s.requiresReload) {
          if (s.scope === "world") reloadWorld = true;
          else reloadClient = true;
        }
      } catch (err) {
        console.error(`${ID} | ${key} konnte nicht gespeichert werden`, err);
        failed.push(loc(s.name) || shortKeyOf(s));
      }
    }
    if (failed.length) ui.notifications.error(`Nicht gespeichert: ${failed.join(", ")}. Die Änderungen bleiben markiert.`);
    else ui.notifications.info(saved === 1 ? "1 Einstellung gespeichert." : `${saved} Einstellungen gespeichert.`);
    refreshControls();
    this.#rebuild({ keepScroll: true });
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

const settingKey = (s) => fullKeyOf(s);

function canEdit(s) {
  if (!s.config) return false;
  if ((s.scope ?? "client") === "world") return game.user.isGM || game.user.can?.("SETTINGS_MODIFY");
  return true;
}

function settingsOf(modId) {
  return Array.from(game.settings.settings.values())
    .filter((s) => s.namespace === modId && canEdit(s) && shortKeyOf(s) !== "hiddenModules");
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
