# SQL-Labor

Eine SQL-Übungsseite für den Informatik-Unterricht. Sie läuft komplett im Browser, und nichts wird an einen Server geschickt.

## Dateien (alle im selben Ordner)
| Datei | Inhalt |
|---|---|
| `index.html` | Grundgerüst mit den Seiten Home, Editor und Datenbanken |
| `style.css` | Design (schlicht, hell, Arial; passt sich an Handy, Tablet und PC an) |
| `app.js` | Programmlogik: Ausführen, Seiten, Datenbanken laden |
| `baukasten.js` | Bausteine-Editor (Befehle aus Bausteinen mit leeren Feldern) |
| `datenbanken.js` | Alle eingebauten Datenbanken (Tabellen und Daten) |
| `Zoo.db` | Zoo-Datenbank (Lizenz beachten, siehe unten) |

## Datenbanken
Zoo (aus `Zoo.db`), Schule, Kino, Bibliothek, Online-Shop, Fußball-Liga und Kriminalfall. Außer Zoo sind alle Daten ausgedacht. Über **Datenbanken → Eigene Datenbank öffnen** lässt sich jede SQLite-Datei (.db) laden, auch Dateien aus SQLverine.

## Veröffentlichen mit GitHub Pages
1. Neues Repository anlegen, z. B. `sql-labor`.
2. Alle Dateien hochladen (Add file → Upload files).
3. Settings → Pages → Deploy from a branch → `main` / `(root)` → Save.
4. Adresse: `https://DEIN-NAME.github.io/sql-labor/`

Bei Änderungen an CSS oder JS in `index.html` die Zahl hinter `?v=` erhöhen. Dann laden die Browser die neue Version und nicht eine alte aus dem Zwischenspeicher.

**Lizenz der Zoo-Datenbank:** Laut der Datei dürfen nur Inhaber des Buches „Informatik Sekundarstufe I“ (C.C.Buchner) mit ihr arbeiten. Ein öffentliches Repository macht sie für alle herunterladbar. Alternative: `Zoo.db` nicht hochladen und den Schülern über die Lernplattform geben. Sie öffnen die Datei dann über „Eigene Datenbank öffnen“. Fehlt `Zoo.db`, startet die Seite automatisch mit „Schule“.

## Bedienung des Editors
- **🧩 Bausteine:** Unten auf einen Baustein tippen, z. B. `SELECT ___ FROM ___`. Danach ein leeres Feld `___` antippen und aus den Knöpfen darunter wählen: Tabelle, Spalte, Vergleich oder Wert. Ein Wert lässt sich auch eintippen.
- **⌫** löscht das markierte Feld. Tippt man auf ein Schlüsselwort wie `WHERE`, wird der ganze Baustein markiert und mit ⌫ gelöscht.
- **▶** führt den Befehl aus.
- **✏️ Selbst schreiben** schaltet auf freie Texteingabe um.

## Eigene Datenbank einbauen
In `datenbanken.js` einen neuen Eintrag anlegen, entweder mit `seed` (SQL-Befehle) oder mit `datei: "Name.db"`. Die Datei kommt in denselben Ordner.

## Ohne Internet (optional)
Die Seite lädt die SQL-Engine sql.js aus dem Internet. Für den Offline-Betrieb `sql-wasm.js` und `sql-wasm.wasm` aus dem npm-Paket `sql.js` (Ordner `dist`) in denselben Ordner legen.
