// =====================================================================
//  SQL-Labor – Programmlogik
//  (Datenbanken: datenbanken.js, Baukasten: baukasten.js)
// =====================================================================

// ---------- SQL-Engine (sql.js = SQLite im Browser) ----------
// Reihenfolge: eigene Dateien im selben Ordner → jsDelivr → cdnjs
const SQLJS_QUELLEN = [
  "",
  "https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/",
  "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/",
];

function ladeScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = fail;
    document.head.appendChild(s);
  });
}
async function ladeEngine() {
  for (const basis of SQLJS_QUELLEN) {
    try {
      if (typeof initSqlJs !== "function") await ladeScript(basis + "sql-wasm.js");
      return await initSqlJs({ locateFile: f => basis + f });
    } catch (e) { /* nächste Quelle */ }
  }
  throw new Error("sql.js nicht ladbar");
}

// ---------- Hilfen ----------
let SQL = null;
const DBS = {};        // key -> { def, db, bytes, info }
let aktiv = null;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const speicher = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("sqllabor:" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("sqllabor:" + k, JSON.stringify(v)); } catch { } },
};
const q = name => '"' + String(name).replace(/"/g, '""') + '"';

function neueDb(e) {
  if (e.bytes) return new SQL.Database(e.bytes);
  const db = new SQL.Database();
  db.exec(e.def.seed);
  return db;
}

async function bereiteVor(key) {
  const def = DATENBANKEN[key];
  const e = { key, def, bytes: null };
  if (def.datei) {
    const r = await fetch(def.datei, { cache: "no-cache" });
    if (!r.ok) throw new Error("Datei fehlt");
    e.bytes = new Uint8Array(await r.arrayBuffer());
  }
  e.db = neueDb(e);
  e.info = leseVerineInfo(e.db);
  DBS[key] = e;
}

function leseVerineInfo(db) {
  try {
    const r = db.exec("SELECT autor_name, lizenz, informationen FROM verine_info LIMIT 1");
    if (!r.length) return "";
    const [autor, lizenz, info] = r[0].values[0];
    const txt = h => { const d = document.createElement("div"); d.innerHTML = h || ""; return d.textContent.trim(); };
    return [info && txt(info), autor && "Autor: " + autor, lizenz && txt(lizenz)].filter(Boolean).map(esc).join("<br>");
  } catch { return ""; }
}

function schema(db) {
  const r = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'verine_%' ORDER BY name");
  return (r.length ? r[0].values.map(v => v[0]) : []).map(t => ({
    name: t,
    spalten: (db.exec(`PRAGMA table_info(${q(t)})`)[0]?.values || []).map(c => ({ name: c[1], typ: c[2], pk: !!c[5] })),
    zeilen: db.exec(`SELECT COUNT(*) FROM ${q(t)}`)[0].values[0][0],
  }));
}

// ---------- Fehlermeldungen auf Deutsch ----------
function fehlerText(m) {
  let x;
  if ((x = m.match(/no such table: (\S+)/))) return `Die Tabelle „${x[1]}“ gibt es nicht. Schau unter „Tabellen“ nach, wie sie heißen.`;
  if ((x = m.match(/no such column: (\S+)/))) return `Die Spalte „${x[1]}“ gibt es nicht. Prüfe die Schreibweise – oder fehlen Anführungszeichen um einen Text?`;
  if ((x = m.match(/near "([^"]*)": syntax error/))) return `Syntaxfehler bei „${x[1]}“. Prüfe Schreibweise, Kommas und Anführungszeichen in der Nähe.`;
  if (/incomplete input/.test(m)) return "Der Befehl ist unvollständig. Fehlt am Ende etwas, z. B. eine Klammer oder ein Anführungszeichen?";
  if ((x = m.match(/ambiguous column name: (\S+)/))) return `Die Spalte „${x[1]}“ gibt es in mehreren Tabellen. Schreibe die Tabelle davor, z. B. tabelle.${x[1]}`;
  if ((x = m.match(/table (\S+) already exists/))) return `Die Tabelle „${x[1]}“ gibt es schon.`;
  if (/UNIQUE constraint failed|PRIMARY KEY/.test(m)) return "Diesen Schlüssel gibt es schon – ein Primärschlüssel darf nur einmal vorkommen.";
  if ((x = m.match(/NOT NULL constraint failed: (\S+)/))) return `Das Feld „${x[1]}“ darf nicht leer sein.`;
  if ((x = m.match(/table (\S+) has (\d+) columns but (\d+) values were supplied/))) return `Die Tabelle „${x[1]}“ hat ${x[2]} Spalten, du hast aber ${x[3]} Werte angegeben.`;
  if ((x = m.match(/(\d+) values for (\d+) columns/))) return `Du hast ${x[1]} Werte für ${x[2]} Spalten angegeben – die Anzahl muss gleich sein.`;
  if (/misuse of aggregate/.test(m)) return "COUNT, SUM, AVG usw. dürfen nicht in WHERE stehen – nimm dafür HAVING.";
  if ((x = m.match(/no such function: (\S+)/))) return `Die Funktion „${x[1]}“ kennt SQLite nicht.`;
  if (/unrecognized token/.test(m)) return "Ein Zeichen wird nicht erkannt. Oft fehlt ein schließendes Anführungszeichen '.";
  return "Das hat nicht geklappt.";
}

// =====================================================================
//  SEITEN (Start, Editor, Datenbanken)
// =====================================================================
function zeigeSeite() {
  const s = (location.hash.slice(1) || "home").split("/")[0];
  const seite = ["home", "editor", "datenbanken"].includes(s) ? s : "home";
  document.querySelectorAll(".seite").forEach(m => m.hidden = m.id !== "seite-" + seite);
  document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("on", a.dataset.seite === seite));
  if (seite === "datenbanken") zeigeDbListe();
  window.scrollTo(0, 0);
}
function oeffneImEditor(key) {
  if (key && DBS[key]) wechsle(key);
  location.hash = "#editor";
}

// ---------- Home ----------
function zeigeHome() {
  $("home-dbs").innerHTML = Object.values(DBS).map(e =>
    `<button class="db-knopf" data-oeffne="${esc(e.key)}"><b>${esc(e.def.name)}</b><span>${schema(e.db).length} Tabellen</span></button>`).join("");
}
document.addEventListener("click", ev => {
  const a = ev.target.closest("[data-oeffne]");
  if (a) { ev.preventDefault(); oeffneImEditor(a.dataset.oeffne); }
});

// ---------- Datenbanken-Seite ----------
function markiere(text, such) {
  const t = esc(text);
  if (!such) return t;
  const i = text.toLowerCase().indexOf(such);
  if (i < 0) return t;
  return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + such.length)) + "</mark>" + esc(text.slice(i + such.length));
}
function zeigeDbListe() {
  const such = $("suche").value.trim().toLowerCase();
  const karten = Object.values(DBS).map(e => {
    const sch = schema(e.db);
    const trifft = !such || e.def.name.toLowerCase().includes(such) || (e.def.beschreibung || "").toLowerCase().includes(such) ||
      sch.some(t => t.name.toLowerCase().includes(such) || t.spalten.some(c => c.name.toLowerCase().includes(such)));
    if (!trifft) return "";
    return `<article class="db-eintrag">
      <div class="db-info">
        <h3>${markiere(e.def.name, such)}</h3>
        <p>${markiere(e.def.beschreibung || "", such)}</p>
        <button class="btn primary" data-oeffne="${esc(e.key)}">Im Editor öffnen</button>
      </div>
      <div class="db-tabellen">${sch.map(t => `<div class="tz"><div class="tz-kopf"><b>${markiere(t.name, such)}</b><span>${t.zeilen} Zeilen</span></div>
        <div class="sp">${t.spalten.map(c => `<span class="${c.pk ? "pk" : ""}"${c.pk ? ' title="Primärschlüssel"' : ""}>${markiere(c.name, such)}</span>`).join("")}</div></div>`).join("")}</div>
    </article>`;
  }).join("");
  $("db-liste").innerHTML = karten || `<div class="leer">Nichts gefunden für „${esc(such)}“.</div>`;
}
$("suche").addEventListener("input", zeigeDbListe);

// =====================================================================
//  EDITOR
// =====================================================================
function fuelleAuswahl() {
  $("dbsel").innerHTML = Object.values(DBS).map(e => `<option value="${esc(e.key)}">${esc(e.def.name)}</option>`).join("");
  $("dbsel").value = aktiv;
}

function wechsle(key) {
  aktiv = key;
  $("dbsel").value = key;
  Baukasten.setzeDb(DBS[key].db);
  Baukasten.leeren();
  aktualisiereSchema();
  $("msg").hidden = true;
  $("out").innerHTML = `<div class="leer">Datenbank „${esc(DBS[key].def.name)}“ geöffnet. Unter „Tabellen“ siehst du, was drin ist. Tippe auf einen Baustein, um anzufangen.</div>`;
}

function aktualisiereSchema() {
  const e = DBS[aktiv];
  const offen = new Set([...document.querySelectorAll(".tbl[open]")].map(d => d.dataset.t));
  $("p-tabellen").innerHTML = (e.def.story ? `<div class="story">${e.def.story}</div>` : "") +
    `<p class="dbinfo">${esc(e.def.beschreibung || "")}${e.info ? `<br><span style="font-size:12px">${e.info}</span>` : ""}</p>` +
    schema(e.db).map(t => `<details class="tbl" data-t="${esc(t.name)}" ${offen.has(t.name) ? "open" : ""}>
      <summary>${esc(t.name)}<span class="n">${t.zeilen} Zeilen</span></summary>
      <ul>${t.spalten.map(c => `<li class="${c.pk ? "pk" : ""}"><span class="c">${esc(c.name)}</span><span class="t">${esc(c.typ || "")}</span></li>`).join("")}</ul>
      <button class="btn klein" data-zeige="${esc(t.name)}">Inhalt anzeigen</button>
    </details>`).join("");
  $("p-tabellen").querySelectorAll("[data-zeige]").forEach(b => b.onclick = () => zeigeInhalt(b.dataset.zeige));
}

const istLeer = sql => !sql.replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").trim();

let textModus = false;
function aktuellesSql() { return textModus ? $("sql").value : Baukasten.sql(); }

function zeigeInhalt(t) { fuehreAus(`SELECT * FROM "${t.replace(/"/g, '""')}";`); }

function ausfuehren() {
  const msg = $("msg");
  if (!textModus) {
    if (Baukasten.istLeer()) { msg.hidden = false; msg.className = "err"; msg.textContent = "Tippe zuerst unten auf einen Baustein, z. B. SELECT ___ FROM ___."; return; }
    if (!Baukasten.vollstaendig()) { msg.hidden = false; msg.className = "err"; msg.textContent = "Es sind noch leere Felder ___ im Befehl. Tippe sie an und fülle sie aus."; return; }
  }
  fuehreAus(aktuellesSql());
}

function fuehreAus(sql) {
  const msg = $("msg"), out = $("out");
  msg.hidden = false;
  if (istLeer(sql)) { msg.className = "err"; msg.textContent = "Bitte zuerst einen SQL-Befehl eingeben."; return; }
  const db = DBS[aktiv].db;
  let res;
  try { res = db.exec(sql); }
  catch (e) {
    msg.className = "err";
    msg.innerHTML = esc(fehlerText(e.message)) + `<span class="orig">${esc(e.message)}</span>`;
    return;
  }
  const geaendert = db.getRowsModified();
  aktualisiereSchema();
  if (!res.length) {
    const abfrage = /^\s*(SELECT|WITH|PRAGMA)\b/i.test(sql.replace(/--.*$/gm, ""));
    msg.className = "ok";
    msg.textContent = abfrage ? "Die Abfrage hat keine Treffer (0 Zeilen)." : `Befehl ausgeführt. ${geaendert} Zeile${geaendert === 1 ? "" : "n"} geändert.`;
    out.innerHTML = `<div class="leer">${abfrage ? "Keine Zeilen gefunden." : "Schau dir das Ergebnis mit SELECT an."}</div>`;
    return;
  }
  const r = res[res.length - 1];
  msg.className = "ok";
  msg.textContent = `${r.values.length} Zeile${r.values.length === 1 ? "" : "n"}` + (res.length > 1 ? ` (Ergebnis des letzten von ${res.length} Befehlen)` : "");
  out.innerHTML = tabelleHtml(r);
}

function tabelleHtml(r, max = 1000) {
  const zeilen = r.values.slice(0, max);
  return `<table class="res"><thead><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${
    zeilen.map(z => `<tr>${z.map(v => v === null ? `<td class="null">NULL</td>`
      : typeof v === "number" ? `<td class="num">${esc(+v.toFixed(6))}</td>`
      : v instanceof Uint8Array ? `<td class="null">[Binärdaten]</td>`
      : `<td title="${esc(v)}">${esc(v)}</td>`).join("")}</tr>`).join("")
  }</tbody></table>` + (r.values.length > max ? `<div class="unten">Nur die ersten ${max} von ${r.values.length} Zeilen angezeigt.</div>` : "");
}

// ---------- Bedienung ----------
function setzeModus(text) {
  if (text === textModus) return;
  if (text) { $("sql").value = Baukasten.sql(true); }
  else if ($("sql").value.trim() && $("sql").value.trim() !== Baukasten.sql(true).trim() &&
           !confirm("Selbst geschriebener Text kann nicht in Bausteine umgewandelt werden. Zurück zu den Bausteinen?")) return;
  textModus = text;
  $("m-bau").classList.toggle("on", !text); $("m-text").classList.toggle("on", text);
  $("anzeige").hidden = text; $("bausteine").hidden = text; $("optionen").hidden = text || $("optionen").innerHTML === "";
  $("sql").hidden = !text; $("b-del").hidden = text;
  $("hinweis").textContent = text ? "Strg + Enter führt aus" : "Tippe ein Feld ___ an, um es zu füllen.";
  if (text) $("sql").focus();
}
$("m-bau").onclick = () => setzeModus(false);
$("m-text").onclick = () => setzeModus(true);
$("b-run").onclick = ausfuehren;
$("b-del").onclick = () => Baukasten.loeschen();
$("sql").addEventListener("keydown", e => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ausfuehren(); }
  if (e.key === "Tab") { e.preventDefault(); const t = e.target; t.setRangeText("  ", t.selectionStart, t.selectionEnd, "end"); }
});
$("dbsel").onchange = () => wechsle($("dbsel").value);
$("b-reset").onclick = () => {
  if (!confirm(`Alle Änderungen an „${DBS[aktiv].def.name}“ verwerfen?`)) return;
  DBS[aktiv].db.close(); DBS[aktiv].db = neueDb(DBS[aktiv]);
  wechsle(aktiv);
  $("msg").hidden = false; $("msg").className = "ok"; $("msg").textContent = "Datenbank wurde zurückgesetzt.";
};

$("b-open").onclick = () => $("file").click();
$("file").onchange = async () => {
  const f = $("file").files[0]; if (!f) return;
  try {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const key = "datei-" + f.name.replace(/\W+/g, "_");
    const e = { key, def: { name: f.name.replace(/\.(db|sqlite3?|db3)$/i, ""), beschreibung: "Eigene Datei – nur hier im Browser geöffnet, nicht hochgeladen." }, bytes };
    e.db = neueDb(e);
    e.db.exec("SELECT name FROM sqlite_master LIMIT 1");
    e.info = leseVerineInfo(e.db);
    DBS[key] = e;
    fuelleAuswahl(); zeigeHome(); oeffneImEditor(key);
  } catch { alert("Die Datei konnte nicht geöffnet werden. Ist es eine SQLite-Datenbank (.db)?"); }
  $("file").value = "";
};

// ---------- Start ----------
window.addEventListener("hashchange", zeigeSeite);
(async () => {
  try { SQL = await ladeEngine(); }
  catch {
    $("loading").innerHTML = "⚠️ Die SQL-Engine konnte nicht geladen werden.<br>Bitte Internetverbindung prüfen und die Seite neu laden.";
    return;
  }
  for (const key of Object.keys(DATENBANKEN)) {
    try { await bereiteVor(key); } catch (e) { console.warn("Datenbank übersprungen:", key, e.message); }
  }
  aktiv = Object.keys(DBS)[0];
  Baukasten.init();
  fuelleAuswahl(); zeigeHome(); wechsle(aktiv); zeigeSeite();
  if (matchMedia("(max-width: 900px)").matches) $("tabellen-box").open = false;
  $("loading").classList.add("weg");
})();
