// =====================================================================
//  DATENBANKEN
//  seed  = SQL-Befehle, mit denen die Datenbank beim Start aufgebaut wird
//  datei = stattdessen eine SQLite-Datei laden (muss neben index.html liegen)
// =====================================================================

const DATENBANKEN = {

  zoo: {
    name: "Zoo",
    datei: "Zoo.db",
    beschreibung: "Tiere, Gehege und Tierpaten eines Zoos.",
  },

  schule: {
    name: "Schule",
    beschreibung: "Schüler, Lehrkräfte, AGs und wer welche AG belegt.",
    seed: `
CREATE TABLE lehrer (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  fach TEXT
);
INSERT INTO lehrer VALUES
 (1,'Frau Becker','Mathematik'),(2,'Herr Yilmaz','Informatik'),(3,'Frau Schulz','Deutsch'),
 (4,'Herr Wagner','Sport'),(5,'Frau Nowak','Englisch'),(6,'Herr Fischer','Biologie');

CREATE TABLE schueler (
  id INTEGER PRIMARY KEY,
  vorname TEXT NOT NULL,
  nachname TEXT NOT NULL,
  klasse TEXT,
  geburtsjahr INTEGER,
  wohnort TEXT
);
INSERT INTO schueler VALUES
 (1,'Lena','Schmidt','10a',2010,'Mühlheim'),
 (2,'Ben','Krüger','10a',2010,'Bergdorf'),
 (3,'Lukas','Wolf','10a',2009,'Neustadt'),
 (4,'Emma','Braun','10a',2010,'Mühlheim'),
 (5,'Noah','Zimmermann','10b',2010,'Talheim'),
 (6,'Hannah','Richter','10b',2009,'Neustadt'),
 (7,'Leon','Hartmann','10b',2010,NULL),
 (8,'Sophie','Lange','10b',2010,'Bergdorf'),
 (9,'Paul','Werner','9a',2011,'Mühlheim'),
 (10,'Lea','Schuster','9a',2011,'Talheim'),
 (11,'Finn','Koch','9a',2012,'Neustadt'),
 (12,'Clara','Bauer','9a',2011,'Bergdorf'),
 (13,'Elias','Meyer','9a',2011,'Mühlheim'),
 (14,'Marie','Klein','9b',2011,'Neustadt'),
 (15,'Jonas','Vogel','9b',2012,'Talheim'),
 (16,'Laura','Peters','9b',2011,'Mühlheim'),
 (17,'Felix','Engel','9b',2011,NULL),
 (18,'Ida','Roth','9b',2012,'Bergdorf'),
 (19,'Luis','Frank','10a',2009,'Talheim'),
 (20,'Amelie','Busch','10b',2010,'Mühlheim');

CREATE TABLE kurse (
  id INTEGER PRIMARY KEY,
  titel TEXT NOT NULL,
  lehrer_id INTEGER REFERENCES lehrer(id),
  raum TEXT
);
INSERT INTO kurse VALUES
 (1,'Robotik AG',2,'R101'),(2,'Theater AG',3,'Aula'),(3,'Fußball AG',4,'Sporthalle'),
 (4,'Mathe-Olympiade',1,'R204'),(5,'Englisch Drama Club',5,'R110'),(6,'Schulgarten',6,'Garten'),
 (7,'Programmieren mit Python',2,'R101');

CREATE TABLE belegung (
  schueler_id INTEGER REFERENCES schueler(id),
  kurs_id INTEGER REFERENCES kurse(id),
  note INTEGER,
  PRIMARY KEY (schueler_id, kurs_id)
);
INSERT INTO belegung VALUES
 (1,1,2),(1,4,1),(2,3,3),(2,1,2),(3,1,1),(3,7,2),(4,2,2),(4,5,1),(5,3,2),(6,2,3),
 (6,6,2),(7,3,4),(8,5,2),(9,1,3),(9,7,2),(10,2,1),(11,3,3),(11,6,2),(12,4,2),(13,1,4),
 (13,3,3),(14,5,2),(14,2,2),(15,7,1),(16,6,3),(18,2,2),(19,4,3),(19,1,2),(20,5,1),(20,6,2);
`,
  },

  kino: {
    name: "Kino",
    beschreibung: "Filme, Regisseure und Vorstellungen eines Kinos (ausgedachte Daten).",
    seed: `
CREATE TABLE regie (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  land TEXT
);
INSERT INTO regie VALUES
 (1,'Anna Lindqvist','Schweden'),(2,'Marco Bellini','Italien'),(3,'Jana Hofer','Deutschland'),
 (4,'Sam Okafor','USA'),(5,'Yuki Tanaka','Japan'),(6,'Peter Brandl','Deutschland');

CREATE TABLE filme (
  id INTEGER PRIMARY KEY,
  titel TEXT NOT NULL,
  jahr INTEGER,
  genre TEXT,
  dauer INTEGER,
  fsk INTEGER,
  regie_id INTEGER REFERENCES regie(id)
);
INSERT INTO filme VALUES
 (1,'Die letzte Welle',2019,'Drama',118,12,1),
 (2,'Pizza für alle',2021,'Komödie',95,0,2),
 (3,'Sternenstaub',2022,'Science-Fiction',142,12,4),
 (4,'Der Fuchs im Schnee',2018,'Animation',88,0,5),
 (5,'Nachtzug nach Prag',2020,'Thriller',124,16,3),
 (6,'Opa macht Urlaub',2023,'Komödie',101,6,6),
 (7,'Code Rot',2021,'Thriller',110,16,4),
 (8,'Die Insel der Drachen',2023,'Animation',96,6,5),
 (9,'Sommer am See',2017,'Drama',104,6,3),
 (10,'Robo-Freunde',2024,'Animation',92,0,4),
 (11,'Chaos im Klassenzimmer',2022,'Komödie',98,6,6),
 (12,'Die Mauer des Schweigens',2016,'Drama',131,12,3),
 (13,'Galaxis 3000',2024,'Science-Fiction',155,12,4),
 (14,'Verloren in Venedig',2019,'Komödie',106,0,2),
 (15,'Schatten der Stadt',2023,'Thriller',117,16,1),
 (16,'Mein Freund, der Roboter',2020,'Science-Fiction',99,6,5),
 (17,'Familie Fröhlich',2024,'Komödie',93,0,6),
 (18,'Das Erbe',2021,'Drama',127,12,1);

CREATE TABLE vorstellungen (
  id INTEGER PRIMARY KEY,
  film_id INTEGER REFERENCES filme(id),
  datum TEXT,
  saal TEXT,
  besucher INTEGER
);
INSERT INTO vorstellungen VALUES
 (1,3,'2026-12-11','Saal 1',120),(2,3,'2026-12-12','Saal 1',145),(3,10,'2026-12-12','Saal 2',88),
 (4,10,'2026-12-13','Saal 2',95),(5,17,'2026-12-12','Saal 3',60),(6,13,'2026-12-12','Saal 1',150),
 (7,13,'2026-12-13','Saal 1',138),(8,6,'2026-12-11','Saal 3',42),(9,8,'2026-12-13','Saal 2',77),
 (10,15,'2026-12-12','Saal 3',55),(11,2,'2026-12-11','Saal 2',30),(12,11,'2026-12-13','Saal 3',64),
 (13,13,'2026-12-14','Saal 1',97),(14,10,'2026-12-14','Saal 2',51),(15,5,'2026-12-11','Saal 3',38);
`,
  },

  bibliothek: {
    name: "Bibliothek",
    beschreibung: "Bücher, Autoren, Leser und Ausleihen der Schulbibliothek (ausgedachte Daten).",
    seed: `
CREATE TABLE autoren (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  land TEXT
);
INSERT INTO autoren VALUES
 (1,'Clara Weidner','Deutschland'),(2,'Tom Fielding','England'),(3,'Aiko Mori','Japan'),
 (4,'Luca Ferri','Italien'),(5,'Maja Lindgren','Schweden'),(6,'Jonas Brenner','Österreich');

CREATE TABLE buecher (
  id INTEGER PRIMARY KEY,
  titel TEXT NOT NULL,
  autor_id INTEGER REFERENCES autoren(id),
  jahr INTEGER,
  genre TEXT,
  seiten INTEGER
);
INSERT INTO buecher VALUES
 (1,'Das Tor im Nebel',1,2018,'Fantasy',412),
 (2,'Mord im Schullandheim',6,2020,'Krimi',236),
 (3,'Die Sternenkarte',3,2016,'Fantasy',388),
 (4,'Codename Falke',2,2021,'Krimi',301),
 (5,'Sommer mit Opa',5,2019,'Roman',178),
 (6,'Der letzte Drache',1,2022,'Fantasy',455),
 (7,'Programmieren für Einsteiger',4,2023,'Sachbuch',264),
 (8,'Das Geheimnis der Mühle',6,2017,'Krimi',212),
 (9,'Reise zum Mars',2,2024,'Science-Fiction',340),
 (10,'Wilde Tiere Europas',5,2015,'Sachbuch',196),
 (11,'Funkstille',4,2021,'Roman',224),
 (12,'Die Schattenkrone',3,2020,'Fantasy',502),
 (13,'Roboter im Klassenzimmer',2,2022,'Science-Fiction',287),
 (14,'Kochen ohne Herd',5,2018,'Sachbuch',144),
 (15,'Der falsche Zeuge',6,2023,'Krimi',268);

CREATE TABLE leser (
  id INTEGER PRIMARY KEY,
  vorname TEXT,
  nachname TEXT,
  klasse TEXT
);
INSERT INTO leser VALUES
 (1,'Emil','Sander','7a'),(2,'Greta','Hahn','8b'),(3,'Yusuf','Aksoy','7a'),(4,'Pia','Lorenz','9c'),
 (5,'Moritz','Kühn','8b'),(6,'Zoe','Arnold','10a'),(7,'Nils','Becker','9c'),(8,'Hanna','Voigt','7b');

CREATE TABLE ausleihen (
  id INTEGER PRIMARY KEY,
  buch_id INTEGER REFERENCES buecher(id),
  leser_id INTEGER REFERENCES leser(id),
  ausgeliehen TEXT,
  zurueck TEXT
);
INSERT INTO ausleihen VALUES
 (1,1,1,'2026-10-01','2026-10-20'),(2,6,1,'2026-10-21',NULL),(3,2,2,'2026-10-05','2026-10-12'),
 (4,4,2,'2026-11-02',NULL),(5,3,3,'2026-09-15','2026-10-01'),(6,9,4,'2026-11-10',NULL),
 (7,12,5,'2026-10-18','2026-11-15'),(8,7,6,'2026-11-01','2026-11-20'),(9,15,6,'2026-11-25',NULL),
 (10,5,8,'2026-10-02','2026-10-09'),(11,13,7,'2026-11-12',NULL),(12,1,8,'2026-11-03','2026-11-28'),
 (13,8,3,'2026-11-05','2026-11-19'),(14,10,4,'2026-09-20','2026-10-04'),(15,6,5,'2026-09-01','2026-09-30');
`,
  },

  shop: {
    name: "Online-Shop",
    beschreibung: "Kunden, Produkte und Bestellungen eines kleinen Online-Shops (ausgedachte Daten).",
    seed: `
CREATE TABLE kunden (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  stadt TEXT
);
INSERT INTO kunden VALUES
 (1,'Lea Brandt','Köln'),(2,'Mehmet Yıldız','Berlin'),(3,'Sophie Kraus','München'),(4,'Jan Peters','Köln'),
 (5,'Nora Fuchs','Hamburg'),(6,'David Klein','Berlin'),(7,'Elif Şahin','Leipzig'),(8,'Max Hoffmann','München');

CREATE TABLE produkte (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  kategorie TEXT,
  preis REAL
);
INSERT INTO produkte VALUES
 (1,'Kopfhörer Basic','Elektronik',19.99),(2,'Bluetooth-Box','Elektronik',39.90),(3,'USB-C-Kabel','Elektronik',7.49),
 (4,'Powerbank','Elektronik',24.95),(5,'Hoodie Schwarz','Kleidung',34.99),(6,'Cap','Kleidung',14.50),
 (7,'Socken 5er-Pack','Kleidung',9.99),(8,'Trinkflasche','Sport',12.90),(9,'Yogamatte','Sport',22.00),
 (10,'Springseil','Sport',8.50),(11,'Schreibtischlampe','Wohnen',29.99),(12,'Kissen','Wohnen',16.00);

CREATE TABLE bestellungen (
  id INTEGER PRIMARY KEY,
  kunde_id INTEGER REFERENCES kunden(id),
  datum TEXT
);
INSERT INTO bestellungen VALUES
 (1,1,'2026-11-02'),(2,2,'2026-11-03'),(3,1,'2026-11-10'),(4,3,'2026-11-11'),(5,5,'2026-11-15'),
 (6,6,'2026-11-18'),(7,2,'2026-11-22'),(8,8,'2026-11-25'),(9,4,'2026-12-01'),(10,7,'2026-12-03');

CREATE TABLE positionen (
  bestellung_id INTEGER REFERENCES bestellungen(id),
  produkt_id INTEGER REFERENCES produkte(id),
  menge INTEGER,
  PRIMARY KEY (bestellung_id, produkt_id)
);
INSERT INTO positionen VALUES
 (1,1,1),(1,3,2),(2,5,1),(2,6,1),(3,8,2),(4,2,1),(4,4,1),(4,3,1),(5,9,1),(5,10,2),
 (6,11,1),(6,12,2),(7,7,3),(8,1,2),(8,5,1),(9,6,1),(10,2,1),(10,8,1);
`,
  },

  liga: {
    name: "Fußball-Liga",
    beschreibung: "Vereine, Spieler und Spiele einer Jugendliga (ausgedachte Daten).",
    seed: `
CREATE TABLE vereine (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  stadt TEXT,
  gegruendet INTEGER
);
INSERT INTO vereine VALUES
 (1,'FC Blitz','Neustadt',1921),(2,'SV Adler','Bergdorf',1948),(3,'TuS Eiche','Talheim',1910),
 (4,'Rot-Weiß Mühlheim','Mühlheim',1965),(5,'SC Hafen','Seestadt',1999),(6,'VfB Wiesental','Wiesental',1932);

CREATE TABLE spieler (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  position TEXT,
  verein_id INTEGER REFERENCES vereine(id),
  tore INTEGER,
  geburtsjahr INTEGER
);
INSERT INTO spieler VALUES
 (1,'Kai Neumann','Sturm',1,12,2009),(2,'Ali Demir','Mittelfeld',1,4,2010),(3,'Tim Roth','Tor',1,0,2009),
 (4,'Lars Engel','Sturm',2,9,2010),(5,'Jonas Pohl','Abwehr',2,1,2009),(6,'Ben Albrecht','Mittelfeld',2,6,2011),
 (7,'Erik Sommer','Sturm',3,15,2009),(8,'Paul Krebs','Abwehr',3,0,2010),(9,'Luca Bianchi','Mittelfeld',3,3,2010),
 (10,'Noah Wendt','Sturm',4,7,2011),(11,'Finn Hagen','Tor',4,0,2010),(12,'Milan Kovač','Mittelfeld',4,5,2009),
 (13,'Theo Brandl','Sturm',5,11,2010),(14,'Samir Haddad','Abwehr',5,2,2009),(15,'Leo Graf','Mittelfeld',5,8,2010),
 (16,'Jan Möller','Sturm',6,6,2009),(17,'Emil Stark','Abwehr',6,0,2011),(18,'Mats Ritter','Tor',6,0,2010);

CREATE TABLE spiele (
  id INTEGER PRIMARY KEY,
  spieltag INTEGER,
  heim_id INTEGER REFERENCES vereine(id),
  gast_id INTEGER REFERENCES vereine(id),
  tore_heim INTEGER,
  tore_gast INTEGER
);
INSERT INTO spiele VALUES
 (1,1,1,2,3,1),(2,1,3,4,2,2),(3,1,5,6,4,0),(4,2,2,3,0,1),(5,2,4,5,1,3),(6,2,6,1,2,2),
 (7,3,1,3,1,4),(8,3,2,5,2,2),(9,3,4,6,3,0);
`,
  },

  krimi: {
    name: "Kriminalfall",
    beschreibung: "Der verschwundene Pokal – finde mit SQL heraus, wer es war!",
    story: "Am Freitag, dem 12.12., ist der <b>Schulpokal</b> aus der Vitrine im <b>Foyer</b> verschwunden. Du hast Zugriff auf die Zeugenaussagen, die Daten der Personen und das Protokoll der Türschlösser. Löse die Schritte der Reihe nach – am Ende nennst du den Namen des Täters.",
    seed: `
CREATE TABLE personen (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  rolle TEXT,
  klasse TEXT,
  jacke TEXT,
  schuhgroesse INTEGER
);
INSERT INTO personen VALUES
 (1,'Herr Lorenz','Hausmeister',NULL,'blau',44),
 (2,'Tim Albers','Schüler','10b','rot',42),
 (3,'Sara König','Schülerin','10a','rot',38),
 (4,'Frau Adler','Lehrerin',NULL,'grün',39),
 (5,'Jan Köhler','Schüler','9a','schwarz',42),
 (6,'Nele Graf','Schülerin','9b','gelb',37),
 (7,'Murat Demir','Schüler','10a','rot',42),
 (8,'Frau Weiß','Sekretärin',NULL,'rot',40),
 (9,'Kai Sommer','Schüler','10b','grau',43),
 (10,'Lina Brück','Schülerin','9a','blau',36);

CREATE TABLE zeugen (
  id INTEGER PRIMARY KEY,
  name TEXT,
  aussage TEXT
);
INSERT INTO zeugen VALUES
 (1,'Herr Lorenz (Hausmeister)','Um 15:00 Uhr stand der Pokal noch in der Vitrine. Um 16:00 Uhr war sie leer.'),
 (2,'Frau Adler (Lehrerin)','Als ich ins Foyer kam, lief gerade jemand mit einer ROTEN Jacke Richtung Ausgang.'),
 (3,'Nele Graf (Schülerin)','Vor der Vitrine war ein nasser Schuhabdruck. Der Hausmeister hat gemessen: Größe 42.');

CREATE TABLE zutritt (
  id INTEGER PRIMARY KEY,
  person_id INTEGER REFERENCES personen(id),
  raum TEXT,
  kommen TEXT,
  gehen TEXT
);
INSERT INTO zutritt VALUES
 (1,1,'Foyer','14:00','14:20'),(2,2,'Foyer','15:20','15:55'),(3,3,'Bibliothek','15:00','16:30'),
 (4,4,'Foyer','15:50','16:05'),(5,5,'Foyer','15:10','15:35'),(6,7,'Turnhalle','14:30','16:00'),
 (7,8,'Foyer','12:00','13:00'),(8,9,'Foyer','16:10','16:20'),(9,6,'Mensa','15:00','15:45'),
 (10,10,'Foyer','15:25','15:30'),(11,7,'Foyer','16:05','16:15'),(12,3,'Foyer','16:30','16:35');
`,
  },
};
