// =====================================================================
//  BEFEHLSÜBERSICHT
//  Die Beispiele passen zur Datenbank „Schule“ (wird beim Ausprobieren
//  automatisch geöffnet).
//  Felder: name, syntax, erklaerung, beispiele [{ sql, info }], achtung
// =====================================================================

const BEFEHLE = [
  { gruppe: "Daten abfragen", items: [
    { name: "SELECT … FROM",
      syntax: "SELECT spalte1, spalte2 FROM tabelle;",
      erklaerung: "Der wichtigste Befehl: Er holt Daten aus einer Tabelle. Hinter SELECT stehen die Spalten, die du sehen willst, hinter FROM die Tabelle. Ein * bedeutet „alle Spalten“. Jeder Befehl endet mit einem Semikolon.",
      beispiele: [
        { sql: "SELECT * FROM schueler;", info: "alle Spalten aller Schüler" },
        { sql: "SELECT vorname, klasse FROM schueler;", info: "nur zwei Spalten" },
      ] },
    { name: "DISTINCT",
      syntax: "SELECT DISTINCT spalte FROM tabelle;",
      erklaerung: "Entfernt doppelte Zeilen aus dem Ergebnis. Praktisch, wenn du wissen willst, welche verschiedenen Werte es in einer Spalte gibt.",
      beispiele: [{ sql: "SELECT DISTINCT wohnort FROM schueler;", info: "jeder Wohnort nur einmal" }] },
    { name: "AS",
      syntax: "SELECT spalte AS neuer_name FROM tabelle;",
      erklaerung: "Gibt einer Spalte im Ergebnis einen anderen Namen (Alias). Die Tabelle selbst ändert sich dabei nicht. Besonders nützlich bei berechneten Spalten wie COUNT(*).",
      beispiele: [{ sql: "SELECT vorname AS Name, geburtsjahr AS Jahrgang FROM schueler;", info: "Spalten umbenennen" }] },
  ]},

  { gruppe: "Filtern", items: [
    { name: "WHERE",
      syntax: "SELECT … FROM tabelle WHERE bedingung;",
      erklaerung: "Filtert die Zeilen: Nur Zeilen, für die die Bedingung stimmt, kommen ins Ergebnis. Texte stehen in 'einfachen Anführungszeichen', Zahlen ohne.",
      beispiele: [
        { sql: "SELECT * FROM schueler WHERE klasse = '9a';", info: "Text vergleichen" },
        { sql: "SELECT * FROM schueler WHERE geburtsjahr = 2012;", info: "Zahl vergleichen" },
      ],
      achtung: "Doppelte Anführungszeichen \"…\" bedeuten in SQL einen Spaltennamen, keinen Text!" },
    { name: "Vergleiche  =  <>  <  >  <=  >=",
      syntax: "WHERE spalte >= wert",
      erklaerung: "= gleich, <> ungleich, < kleiner, > größer, <= kleiner oder gleich, >= größer oder gleich. Funktioniert mit Zahlen und auch mit Text (alphabetisch).",
      beispiele: [
        { sql: "SELECT * FROM schueler WHERE geburtsjahr >= 2011;", info: "2011 oder später geboren" },
        { sql: "SELECT * FROM schueler WHERE klasse <> '9a';", info: "alle außer 9a" },
      ] },
    { name: "AND · OR · NOT",
      syntax: "WHERE bedingung1 AND bedingung2",
      erklaerung: "AND: beide Bedingungen müssen stimmen. OR: mindestens eine muss stimmen. NOT kehrt eine Bedingung um. Wenn du AND und OR mischst, setze Klammern!",
      beispiele: [
        { sql: "SELECT * FROM schueler WHERE klasse = '10a' AND wohnort = 'Mühlheim';", info: "beides muss passen" },
        { sql: "SELECT * FROM schueler WHERE wohnort = 'Talheim' OR wohnort = 'Bergdorf';", info: "eins von beiden reicht" },
        { sql: "SELECT * FROM schueler WHERE klasse = '9b' AND (wohnort = 'Talheim' OR wohnort = 'Bergdorf');", info: "mit Klammern" },
      ] },
    { name: "LIKE",
      syntax: "WHERE spalte LIKE 'muster'",
      erklaerung: "Sucht Texte nach einem Muster. % steht für beliebig viele Zeichen (auch keins), _ steht für genau ein Zeichen. Groß- und Kleinschreibung wird bei normalen Buchstaben nicht unterschieden.",
      beispiele: [
        { sql: "SELECT * FROM schueler WHERE vorname LIKE 'L%';", info: "beginnt mit L" },
        { sql: "SELECT * FROM schueler WHERE nachname LIKE '%er';", info: "endet auf „er“" },
        { sql: "SELECT * FROM schueler WHERE vorname LIKE '%a%';", info: "enthält ein a" },
      ] },
    { name: "IN",
      syntax: "WHERE spalte IN (wert1, wert2, …)",
      erklaerung: "Prüft, ob ein Wert in einer Liste vorkommt. Kürzer als viele OR-Bedingungen hintereinander.",
      beispiele: [{ sql: "SELECT * FROM schueler WHERE wohnort IN ('Talheim', 'Bergdorf');", info: "Wohnort ist einer von beiden" }] },
    { name: "BETWEEN",
      syntax: "WHERE spalte BETWEEN von AND bis",
      erklaerung: "Prüft, ob ein Wert in einem Bereich liegt. Die beiden Grenzen gehören dazu.",
      beispiele: [{ sql: "SELECT * FROM belegung WHERE note BETWEEN 1 AND 2;", info: "Noten 1 und 2" }] },
    { name: "IS NULL · IS NOT NULL",
      syntax: "WHERE spalte IS NULL",
      erklaerung: "NULL bedeutet: Das Feld ist leer, es gibt keinen Wert. Leere Felder findest du nur mit IS NULL.",
      beispiele: [
        { sql: "SELECT * FROM schueler WHERE wohnort IS NULL;", info: "Wohnort fehlt" },
        { sql: "SELECT * FROM schueler WHERE wohnort IS NOT NULL;", info: "Wohnort ist eingetragen" },
      ],
      achtung: "WHERE wohnort = NULL findet nie etwas!" },
  ]},

  { gruppe: "Sortieren & Begrenzen", items: [
    { name: "ORDER BY",
      syntax: "SELECT … ORDER BY spalte [ASC|DESC];",
      erklaerung: "Sortiert das Ergebnis. ASC = aufsteigend (A→Z, 1→9, Standard), DESC = absteigend. Mehrere Spalten mit Komma: Die zweite entscheidet nur bei Gleichstand.",
      beispiele: [
        { sql: "SELECT * FROM schueler ORDER BY nachname;", info: "alphabetisch" },
        { sql: "SELECT * FROM schueler ORDER BY klasse, nachname DESC;", info: "erst Klasse, dann Nachname rückwärts" },
      ] },
    { name: "LIMIT",
      syntax: "SELECT … LIMIT anzahl;",
      erklaerung: "Zeigt nur die ersten n Zeilen. Zusammen mit ORDER BY bekommst du so z. B. die „Top 3“.",
      beispiele: [{ sql: "SELECT * FROM schueler ORDER BY geburtsjahr DESC LIMIT 3;", info: "die drei Jüngsten" }] },
  ]},

  { gruppe: "Zählen & Rechnen", items: [
    { name: "COUNT",
      syntax: "SELECT COUNT(*) FROM tabelle;",
      erklaerung: "Zählt Zeilen. COUNT(*) zählt alle Zeilen, COUNT(spalte) nur die, in denen die Spalte nicht leer ist.",
      beispiele: [
        { sql: "SELECT COUNT(*) FROM schueler;", info: "Anzahl aller Schüler" },
        { sql: "SELECT COUNT(wohnort) FROM schueler;", info: "nur mit Wohnort" },
      ] },
    { name: "SUM · AVG · MIN · MAX",
      syntax: "SELECT AVG(spalte) FROM tabelle;",
      erklaerung: "SUM = Summe, AVG = Durchschnitt, MIN = kleinster Wert, MAX = größter Wert einer Spalte.",
      beispiele: [
        { sql: "SELECT AVG(note) FROM belegung;", info: "Durchschnittsnote" },
        { sql: "SELECT MIN(geburtsjahr), MAX(geburtsjahr) FROM schueler;", info: "ältester und jüngster Jahrgang" },
      ] },
    { name: "ROUND",
      syntax: "ROUND(zahl, nachkommastellen)",
      erklaerung: "Rundet eine Zahl, z. B. einen Durchschnitt, auf die gewünschte Anzahl Nachkommastellen.",
      beispiele: [{ sql: "SELECT ROUND(AVG(note), 2) FROM belegung;", info: "auf 2 Stellen gerundet" }] },
    { name: "GROUP BY",
      syntax: "SELECT spalte, COUNT(*) FROM tabelle GROUP BY spalte;",
      erklaerung: "Fasst Zeilen mit gleichem Wert zu Gruppen zusammen. Funktionen wie COUNT oder AVG werden dann für jede Gruppe einzeln berechnet.",
      beispiele: [
        { sql: "SELECT klasse, COUNT(*) FROM schueler GROUP BY klasse;", info: "Schüler pro Klasse" },
        { sql: "SELECT kurs_id, ROUND(AVG(note), 2) FROM belegung GROUP BY kurs_id;", info: "Durchschnitt pro Kurs" },
      ],
      achtung: "Hinter SELECT dürfen dann nur die Gruppen-Spalte und Funktionen wie COUNT stehen." },
    { name: "HAVING",
      syntax: "… GROUP BY spalte HAVING bedingung;",
      erklaerung: "Filtert Gruppen nach dem Gruppieren. WHERE filtert einzelne Zeilen vorher, HAVING filtert ganze Gruppen danach – deshalb kann HAVING COUNT(*) benutzen.",
      beispiele: [{ sql: "SELECT wohnort, COUNT(*) FROM schueler GROUP BY wohnort HAVING COUNT(*) >= 5;", info: "Orte mit mindestens 5 Schülern" }] },
  ]},

  { gruppe: "Tabellen verbinden", items: [
    { name: "JOIN … ON",
      syntax: "SELECT … FROM tabelle1 JOIN tabelle2 ON tabelle1.spalte = tabelle2.spalte;",
      erklaerung: "Verbindet zwei Tabellen. Hinter ON steht, welche Spalten zusammenpassen – meist ein Fremdschlüssel (z. B. kurse.lehrer_id) mit dem Primärschlüssel der anderen Tabelle (lehrer.id). Gibt es eine Spalte in beiden Tabellen, schreibst du tabelle.spalte.",
      beispiele: [
        { sql: "SELECT kurse.titel, lehrer.name\nFROM kurse\nJOIN lehrer ON kurse.lehrer_id = lehrer.id;", info: "Kurs mit Lehrkraft" },
        { sql: "SELECT schueler.vorname, kurse.titel\nFROM schueler\nJOIN belegung ON schueler.id = belegung.schueler_id\nJOIN kurse ON belegung.kurs_id = kurse.id;", info: "drei Tabellen" },
      ] },
    { name: "LEFT JOIN",
      syntax: "SELECT … FROM tabelle1 LEFT JOIN tabelle2 ON …;",
      erklaerung: "Wie JOIN – behält aber alle Zeilen der linken Tabelle, auch wenn es rechts keinen Partner gibt. Die fehlenden Werte sind dann NULL.",
      beispiele: [{ sql: "SELECT schueler.vorname, belegung.kurs_id\nFROM schueler\nLEFT JOIN belegung ON schueler.id = belegung.schueler_id\nWHERE belegung.kurs_id IS NULL;", info: "Schüler ohne Kurs" }] },
  ]},

  { gruppe: "Daten ändern", items: [
    { name: "INSERT INTO",
      syntax: "INSERT INTO tabelle (spalte1, spalte2) VALUES (wert1, wert2);",
      erklaerung: "Fügt eine neue Zeile ein. Die Werte stehen in derselben Reihenfolge wie die Spalten. Lässt du den Primärschlüssel id weg, vergibt ihn die Datenbank selbst.",
      beispiele: [{ sql: "INSERT INTO lehrer (name, fach) VALUES ('Frau Kaya', 'Chemie');", info: "neue Lehrerin" }] },
    { name: "UPDATE … SET",
      syntax: "UPDATE tabelle SET spalte = wert WHERE bedingung;",
      erklaerung: "Ändert vorhandene Zeilen. Mehrere Änderungen mit Komma: SET a = 1, b = 2.",
      beispiele: [{ sql: "UPDATE kurse SET raum = 'R105' WHERE id = 1;", info: "Raum der Robotik AG ändern" }],
      achtung: "Ohne WHERE werden ALLE Zeilen geändert! Mit „Zurücksetzen“ holst du die Originaldaten zurück." },
    { name: "DELETE FROM",
      syntax: "DELETE FROM tabelle WHERE bedingung;",
      erklaerung: "Löscht Zeilen, auf die die Bedingung passt.",
      beispiele: [{ sql: "DELETE FROM belegung WHERE note = 4;", info: "alle Belegungen mit Note 4 löschen" }],
      achtung: "Ohne WHERE wird die ganze Tabelle geleert!" },
  ]},

  { gruppe: "Tabellen anlegen", items: [
    { name: "CREATE TABLE",
      syntax: "CREATE TABLE name (spalte TYP, …);",
      erklaerung: "Legt eine neue, leere Tabelle an. Wichtige Typen: INTEGER (ganze Zahl), REAL (Kommazahl), TEXT. PRIMARY KEY markiert den Primärschlüssel.",
      beispiele: [{ sql: "CREATE TABLE haustiere (\n  id INTEGER PRIMARY KEY,\n  name TEXT,\n  tierart TEXT,\n  schueler_id INTEGER\n);", info: "neue Tabelle" }] },
    { name: "DROP TABLE",
      syntax: "DROP TABLE name;",
      erklaerung: "Löscht eine komplette Tabelle samt allen Daten.",
      beispiele: [{ sql: "DROP TABLE haustiere;", info: "Tabelle wieder löschen" }],
      achtung: "Das lässt sich nur mit „Zurücksetzen“ rückgängig machen." },
  ]},
];
