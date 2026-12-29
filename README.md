# Ascandir - Manager

Zentrales Menü für alle Ascandir-Module in Foundry VTT v14.

## Was es macht

- **Eigene Gruppe in der linken Werkzeugleiste** (Ascandir-Rune, ganz unten). Ein Klick darauf füllt die Spalte rechts daneben mit den Steuerknöpfen aller **aktiven** Ascandir-Module – getrennt nach Modul.
- **Knopf „Ascandir Manager“** in der Einstellungen-Seitenleiste rechts (unter „Game Settings“ bzw. „DAS Settings“): öffnet das Verwaltungsfenster.
  - **Suche oben** (Strg + F): durchsucht beim Tippen die Einstellungen, Einrichtungsfenster und Aktionen aller aktiven Ascandir-Module. Treffer sind nach Modul gruppiert, die Fundstelle ist markiert, links steht die Trefferzahl je Modul. Escape leert die Suche.
  - **Modulliste links**, getrennt nach aktiv / nicht aktiv. Rechts pro Modul: Schnellzugriff, Einrichten, Einstellungen nach Geltungsbereich (Welt / Benutzer / dieser Rechner).
  - **Gesammeltes Speichern**: Änderungen in beliebig vielen Modulen bleiben erhalten, auch beim Suchen oder Modulwechsel, und werden unten mit „Speichern“ übernommen. Jede geänderte Zeile ist markiert und lässt sich einzeln zurücknehmen oder auf den Standardwert setzen. Schließen mit offenen Änderungen fragt nach.
  - „Knöpfe in der Werkzeugleiste“ pro Modul (wirkt sofort, nur für dich).
  - **Nicht installierte Ascandir-Module**: Der Manager liest alle Repos von github.com/Ascandir. Jedes mit einer `module.json` erscheint unter „Nicht installiert“, mit Beschreibung, Kompatibilitätshinweis, Manifest-URL zum Kopieren, Installationsanleitung und GitHub-Link. Neue Module tauchen automatisch auf (Liste wird 6 Std. zwischengespeichert, Neu-laden-Knopf daneben).
  - **Update-Hinweis**: Ist auf GitHub eine neuere Version als die installierte, steht das in der Liste und im Modul.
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
