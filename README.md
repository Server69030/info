# SQL-Labor

Eine SQL-Übungsseite für den Informatik-Unterricht. Sie läuft komplett im Browser: Die Datenbanken werden nur dort geladen, und nichts wird an einen Server geschickt.

## Inhalt
- `index.html`: die ganze Seite, inklusive der Datenbanken Schule, Kino und Kriminalfall, Aufgaben und Befehlsübersicht
- `Zoo.db`: die Zoo-Datenbank. Sie wird beim Start automatisch geöffnet, wenn sie neben `index.html` liegt.

## Veröffentlichen mit GitHub Pages
1. Neues Repository anlegen, z. B. `sql-labor`.
2. `index.html`, `Zoo.db` und `README.md` hochladen (Add file → Upload files).
3. Settings → Pages → Deploy from a branch → `main` / `(root)` → Save.
4. Nach 1–2 Minuten ist die Seite erreichbar unter `https://DEIN-NAME.github.io/sql-labor/`.

**Achtung, Lizenz der Zoo-Datenbank:** Laut der Datei selbst dürfen nur Inhaber des Buches „Informatik Sekundarstufe I“ (C.C.Buchner) mit ihr arbeiten. Ein öffentliches GitHub-Repository macht die Datei für alle im Internet herunterladbar. Möglichkeiten:
- `Zoo.db` **nicht** hochladen. Die Schüler öffnen die Datei dann selbst über den Knopf **„Datenbank öffnen“**, z. B. aus dem Schul-Netzlaufwerk oder der Lernplattform. Die übrigen Datenbanken funktionieren weiterhin.
- Oder die Seite nur lokal bzw. im Schulnetz nutzen.

## Bedienung
- Befehl eintippen und **Ausführen** klicken oder **Strg + Enter** drücken.
- Links stehen die Tabellen mit ihren Spalten. 🔑 markiert den Primärschlüssel.
- **Zurücksetzen** verwirft alle Änderungen, z. B. nach einem DELETE.
- **Datenbank öffnen** lädt eine beliebige SQLite-Datei (.db), auch Dateien aus SQLverine.
- Aufgaben werden automatisch geprüft. Der Fortschritt wird im Browser gespeichert.

## Eigene Aufgaben ergänzen
In `index.html` steht ganz oben im Skript der Abschnitt `DATENBANKEN`. Dort hat jede Datenbank eine Liste `aufgaben` mit den Feldern `titel`, `text`, `loesung` und optional `tipp`. `sortiert: true` setzt man, wenn die Reihenfolge zählt.

## Ohne Internet nutzen (optional)
Die Seite lädt die SQL-Engine (sql.js) aus dem Internet. Für den Offline-Betrieb legt man die Dateien `sql-wasm.js` und `sql-wasm.wasm` (aus dem npm-Paket `sql.js`, Ordner `dist`) in einen Ordner `lib/` neben `index.html`.
