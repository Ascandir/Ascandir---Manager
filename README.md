# Ascandir - Manager

Zentrales Menü für alle Ascandir-Module in Foundry VTT v14.

## Was es macht

- **Eigene Gruppe in der linken Werkzeugleiste** (Drachen-Symbol, ganz unten). Ein Klick darauf füllt die Spalte rechts daneben mit den Steuerknöpfen aller **aktiven** Ascandir-Module – getrennt nach Modul.
- **Knopf „Ascandir Manager“** in der Einstellungen-Seitenleiste rechts (unter „Game Settings“ bzw. „DAS Settings“): öffnet ein Fenster mit **allen installierten** Ascandir-Modulen (aktiv und inaktiv). Pro Modul:
  - Version, Beschreibung, Status
  - Schnellzugriff auf die Knöpfe des Moduls
  - weitere Einstellungs-Fenster des Moduls
  - alle normalen Einstellungen (Welt / Benutzer / nur dieser Rechner) zum direkten Bearbeiten
  - „Im Ascandir-Menü anzeigen“ (pro Benutzer)
- Knöpfe, die Ascandir-Module bisher in die Token-Leiste hängen (Combat HUD, Gruppenübersicht, NSC-Belebung, Sichtkegel …), wandern ins Ascandir-Menü. Abschaltbar in den Einstellungen.
- Die Einstellungen der anderen Ascandir-Module verschwinden aus dem normalen Fenster „Game Settings“ und sind nur noch im Manager zu finden (abschaltbar).
- Ascandir-Module werden am Autor „Ascandir“ erkannt (oder Titel bzw. ID beginnt mit „Ascandir“).

## Installation

Manifest-URL in Foundry unter „Modul installieren“:

```
https://github.com/Ascandir/Ascandir---Manager/releases/latest/download/module.json
```

## Für eigene Module (API)

```js
Hooks.on("ascandirManager.register", (manager) => {
  manager.registerTools("mein-modul", [
    { name: "open", title: "Fenster öffnen", icon: "fa-solid fa-star", onClick: () => MeinFenster.open() },
    { name: "auto", title: "Automatik", icon: "fa-solid fa-bolt", toggle: true, gm: true,
      active: () => game.settings.get("mein-modul", "auto"),
      onClick: (active) => game.settings.set("mein-modul", "auto", active) }
  ]);
});
```

Weitere Funktionen: `game.modules.get("ascandir-manager").api.open(moduleId)`, `.refresh()`, `.modules()`.
