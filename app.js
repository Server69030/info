// =====================================================================
//  SQL-Labor – Programmlogik
//  (Datenbanken, Aufgaben und Befehle stehen in eigenen Dateien)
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
const DBS = {};        // key -> { def, aufgaben, db, bytes, info }
let aktiv = null;
let offeneAufgabe = 0;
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
  const e = { key, def, aufgaben: AUFGABEN[key] || [], bytes: null };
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
//  SEITEN (Home · Editor · Datenbanken)
// =====================================================================
function zeigeSeite() {
  const s = (location.hash.slice(1) || "home").split("/")[0];
  const seite = ["home", "editor", "datenbanken"].includes(s) ? s : "home";
  document.querySelectorAll(".seite").forEach(m => m.hidden = m.id !== "seite-" + seite);
  document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("on", a.dataset.seite === seite));
  if (seite === "datenbanken") zeigeDbListe();
  window.scrollTo(0, 0);
}
function oeffneImEditor(key, tab = "aufgaben") {
  if (key && DBS[key]) wechsle(key);
  waehleTab(tab);
  location.hash = "#editor";
}

// ---------- Home ----------
function zeigeHome() {
  $("home-dbs").innerHTML = Object.values(DBS).map(e =>
    `<button class="btn" data-oeffne="${esc(e.key)}">${esc(e.def.name)} <span class="badge">${e.aufgaben.length} Aufgaben</span></button>`).join("");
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
    const geloest = speicher.get("geloest:" + e.key, []).length;
    const passendeAufgaben = such ? e.aufgaben.filter(a => a.titel.toLowerCase().includes(such) || (a.thema || "").toLowerCase().includes(such)) : [];
    const trifft = !such || e.def.name.toLowerCase().includes(such) || (e.def.beschreibung || "").toLowerCase().includes(such) ||
      sch.some(t => t.name.toLowerCase().includes(such) || t.spalten.some(c => c.name.toLowerCase().includes(such))) || passendeAufgaben.length;
    if (!trifft) return "";
    return `<div class="karte dbkarte">
      <div class="kopfzeile"><h3>${markiere(e.def.name, such)}</h3>
        <span class="badge ${e.aufgaben.length && geloest === e.aufgaben.length ? "ok" : ""}">${e.aufgaben.length ? `${geloest}/${e.aufgaben.length} gelöst` : "freies Üben"}</span></div>
      <p>${markiere(e.def.beschreibung || "", such)}</p>
      <div class="tabs-liste">${sch.map(t => `<div class="tz"><b>${markiere(t.name, such)}</b> <span style="color:var(--muted)">· ${t.zeilen} Zeilen</span>
        <span class="sp">${t.spalten.map(c => markiere(c.name, such) + (c.pk ? " 🔑" : "")).join(", ")}</span></div>`).join("")}</div>
      ${passendeAufgaben.length ? `<div class="treffer">Aufgaben: ${passendeAufgaben.map(a => markiere(a.titel, such)).join(" · ")}</div>` : ""}
      <div class="knoepfe">
        <button class="btn primary" data-oeffne="${esc(e.key)}">Im Editor öffnen</button>
        ${e.aufgaben.length ? `<button class="btn" data-aufgaben="${esc(e.key)}">Aufgaben</button>` : ""}
      </div></div>`;
  }).join("");
  $("db-liste").innerHTML = karten || `<div class="leer">Nichts gefunden für „${esc(such)}“.</div>`;
  $("db-liste").querySelectorAll("[data-aufgaben]").forEach(b => b.onclick = () => oeffneImEditor(b.dataset.aufgaben, "aufgaben"));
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
  aktiv = key; offeneAufgabe = 0;
  $("dbsel").value = key;
  aktualisiereSchema();
  zeigeAufgaben();
  $("msg").hidden = true;
  $("out").innerHTML = `<div class="leer">Datenbank „${esc(DBS[key].def.name)}“ geöffnet. Schau unter „Tabellen“ nach, was drin ist – oder schreibe einen Befehl.</div>`;
}

function aktualisiereSchema() {
  const e = DBS[aktiv];
  const offen = new Set([...document.querySelectorAll(".tbl[open]")].map(d => d.dataset.t));
  $("p-tabellen").innerHTML = `<p class="dbinfo">${esc(e.def.beschreibung || "")}${e.info ? `<br><span style="font-size:12px">${e.info}</span>` : ""}</p>` +
    schema(e.db).map(t => `<details class="tbl" data-t="${esc(t.name)}" ${offen.has(t.name) ? "open" : ""}>
      <summary>${esc(t.name)}<span class="n">${t.zeilen} Zeilen</span></summary>
      <ul>${t.spalten.map(c => `<li class="${c.pk ? "pk" : ""}"><span class="c">${esc(c.name)}</span><span class="t">${esc(c.typ || "")}</span></li>`).join("")}</ul>
      <button class="btn klein" data-zeige="${esc(t.name)}">Inhalt anzeigen</button>
    </details>`).join("");
  $("p-tabellen").querySelectorAll("[data-zeige]").forEach(b => b.onclick = () => {
    Baukasten.sichern(); $("sql").value = `SELECT * FROM ${b.dataset.zeige};`; ausfuehren();
  });
  Baukasten.aktualisiere(e.db);
}

const istLeer = sql => !sql.replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").trim();

function ausfuehren() {
  const sql = $("sql").value, msg = $("msg"), out = $("out");
  msg.hidden = false;
  if (istLeer(sql)) { msg.className = "err"; msg.textContent = "Bitte zuerst einen SQL-Befehl eingeben."; return; }
  if (Baukasten.hatLuecken()) {
    msg.className = "err"; msg.textContent = "Im Befehl sind noch Lücken ‹…›. Fülle sie aus – mit „⇥ Nächste Lücke“ springst du hin.";
    return;
  }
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
  msg.textContent = `${r.values.length} Zeile${r.values.length === 1 ? "" : "n"}` + (res.length > 1 ? ` · Ergebnis des letzten von ${res.length} Befehlen` : "");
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

// ---------- Aufgaben prüfen ----------
function letztes(db, sql) { const r = db.exec(sql); return r.length ? r[r.length - 1] : { columns: [], values: [] }; }
function normal(v) {
  if (v === null) return "∅";
  if (typeof v === "number") return String(Math.round(v * 100) / 100);
  return String(v).trim();
}
function vergleiche(a, b, sortiert) {
  if (a.values.length !== b.values.length) return `Du hast ${a.values.length} Zeile${a.values.length === 1 ? "" : "n"}, erwartet sind ${b.values.length}.`;
  if (a.values.length && a.columns.length !== b.columns.length) return `Du hast ${a.columns.length} Spalte${a.columns.length === 1 ? "" : "n"}, erwartet sind ${b.columns.length}. Lies genau, welche Spalten gezeigt werden sollen.`;
  const fa = a.values.map(z => z.map(normal).join("\u0001")), fb = b.values.map(z => z.map(normal).join("\u0001"));
  const gleichSortiert = [...fa].sort().join("\n") === [...fb].sort().join("\n");
  if (sortiert) {
    if (fa.join("\n") === fb.join("\n")) return null;
    return gleichSortiert ? "Die richtigen Zeilen – aber die Reihenfolge stimmt noch nicht." : "Das Ergebnis stimmt noch nicht.";
  }
  return gleichSortiert ? null : "Das Ergebnis stimmt noch nicht. Vergleiche deine Bedingungen mit der Aufgabe.";
}

function pruefe(i) {
  const e = DBS[aktiv], a = e.aufgaben[i], fb = document.querySelector(`#a${i} .fb`), sql = $("sql").value;
  const zeige = (cls, html) => { fb.className = "fb " + cls; fb.innerHTML = html; };
  if (istLeer(sql)) return zeige("err", "Schreibe zuerst deine Lösung oben in das Eingabefeld.");
  if (Baukasten.hatLuecken()) return zeige("err", "Im Befehl sind noch Lücken ‹…›.");
  let d1, d2;
  try {
    d1 = neueDb(e); d2 = neueDb(e);
    let ich, soll;
    if (a.pruefung) { d1.exec(sql); d2.exec(a.loesung); ich = letztes(d1, a.pruefung); soll = letztes(d2, a.pruefung); }
    else { ich = letztes(d1, sql); soll = letztes(d2, a.loesung); }
    const f = vergleiche(ich, soll, a.sortiert);
    if (f) return zeige("err", "✗ " + esc(f));
    geloest(i);
    zeige("ok", "✓ Richtig gelöst!" + (a.pruefung ? " (Geprüft an einer frischen Kopie der Datenbank.)" : ""));
  } catch (err) { zeige("err", "✗ " + esc(fehlerText(err.message))); }
  finally { d1?.close(); d2?.close(); }
}
function pruefeAntwort(i) {
  const a = DBS[aktiv].aufgaben[i], fb = document.querySelector(`#a${i} .fb`);
  const w = document.querySelector(`#a${i} input`).value.trim().toLowerCase();
  if (a.antwort.includes(w)) { geloest(i); fb.className = "fb ok"; fb.innerHTML = a.erfolg || "✓ Richtig!"; }
  else { fb.className = "fb err"; fb.textContent = "✗ Das stimmt leider nicht. Schau dir dein Ergebnis noch einmal an."; }
}
function geloest(i) {
  const s = speicher.get("geloest:" + aktiv, []);
  if (!s.includes(i)) { s.push(i); speicher.set("geloest:" + aktiv, s); }
  $("a" + i).classList.add("fertig");
  fortschritt();
}
function fortschritt() {
  const n = DBS[aktiv].aufgaben.length, g = speicher.get("geloest:" + aktiv, []).length, el = $("prog");
  if (!el) return;
  el.querySelector("span").textContent = `${g} von ${n} gelöst`;
  el.querySelector(".bahn div").style.width = (n ? g / n * 100 : 0) + "%";
}

function zeigeAufgaben() {
  const e = DBS[aktiv], liste = e.aufgaben, g = speicher.get("geloest:" + aktiv, []), p = $("p-aufgaben");
  if (!liste.length) {
    p.innerHTML = `<div class="leer">Für diese Datenbank gibt es keine Aufgaben.<br>Übe frei – Ideen findest du unter „Befehle“.</div>`;
    return;
  }
  let thema = null;
  p.innerHTML = (e.def.story ? `<div class="story">🔍 ${e.def.story}</div>` : "") +
    `<div class="fortschritt" id="prog"><span></span><div class="bahn"><div></div></div></div>` +
    liste.map((a, i) => {
      const kopf = a.thema && a.thema !== thema ? `<div class="thema">${esc(thema = a.thema)}</div>` : "";
      return kopf + `<div class="aufgabe ${g.includes(i) ? "fertig" : ""} ${i === offeneAufgabe ? "offen" : ""}" id="a${i}">
        <button class="kopf" data-i="${i}"><span class="nr"><span>${i + 1}</span></span><span class="tt">${esc(a.titel)}</span></button>
        <div class="inhalt">
          <p>${a.text}</p>
          ${a.antwort ? `<input type="text" placeholder="Name eingeben …" aria-label="Antwort">` : ""}
          <div class="knoepfe">
            ${a.antwort ? `<button class="btn primary klein" data-a="antwort">Antwort prüfen</button>` : `<button class="btn primary klein" data-a="pruefen">Lösung prüfen</button>`}
            ${a.tipp ? `<button class="btn klein" data-a="tipp">💡 Tipp</button>` : ""}
            ${a.loesung ? `<button class="btn klein" data-a="loesung">Lösung zeigen</button>` : ""}
          </div>
          <div class="fb"></div>
        </div></div>`;
    }).join("");
  fortschritt();
  p.querySelectorAll(".aufgabe .kopf").forEach(b => b.onclick = () => {
    const i = +b.dataset.i, el = $("a" + i), war = el.classList.contains("offen");
    p.querySelectorAll(".aufgabe.offen").forEach(x => x.classList.remove("offen"));
    if (!war) { el.classList.add("offen"); offeneAufgabe = i; }
  });
  p.querySelectorAll(".aufgabe .knoepfe .btn").forEach(b => b.onclick = () => {
    const i = +b.closest(".aufgabe").id.slice(1), a = liste[i], fb = b.closest(".inhalt").querySelector(".fb");
    if (b.dataset.a === "pruefen") pruefe(i);
    else if (b.dataset.a === "antwort") pruefeAntwort(i);
    else if (b.dataset.a === "tipp") { fb.className = "fb info"; fb.textContent = "💡 " + a.tipp; }
    else if (b.dataset.a === "loesung") {
      fb.className = "fb info";
      fb.innerHTML = `Eine mögliche Lösung:<pre class="code">${esc(a.loesung)}</pre><button class="btn klein" style="margin-top:8px">In den Editor übernehmen</button>`;
      fb.querySelector("button").onclick = () => { Baukasten.sichern(); $("sql").value = a.loesung; window.scrollTo({ top: 0, behavior: "smooth" }); };
    }
  });
  p.querySelectorAll(".aufgabe input").forEach(inp => inp.onkeydown = ev => { if (ev.key === "Enter") pruefeAntwort(+inp.closest(".aufgabe").id.slice(1)); });
}

// ---------- Befehle ----------
function zeigeBefehle() {
  $("p-befehle").innerHTML = `<p class="dbinfo">Tippe auf einen Befehl für Erklärung und Beispiele. Die Beispiele laufen mit der Datenbank <b>Schule</b>.</p>` +
    BEFEHLE.map(g => `<div class="gruppe">${esc(g.gruppe)}</div>` + g.items.map(c => `
      <details class="befehl"><summary>${esc(c.name)}</summary><div class="inhalt">
        <div class="syntax">${esc(c.syntax)}</div>
        <p>${esc(c.erklaerung)}</p>
        ${c.achtung ? `<div class="achtung">⚠️ ${esc(c.achtung)}</div>` : ""}
        ${c.beispiele.map(b => `<div class="bsp"><div class="bsp-info">${esc(b.info)}</div><pre class="code">${esc(b.sql)}</pre>
          <div class="knoepfe"><button class="btn klein primary" data-bsp="${esc(b.sql)}" data-run="1">▶ Ausprobieren</button>
          <button class="btn klein" data-bsp="${esc(b.sql)}">In den Editor</button></div></div>`).join("")}
      </div></details>`).join("")).join("");
  $("p-befehle").querySelectorAll("[data-bsp]").forEach(b => b.onclick = () => {
    if (aktiv !== "schule" && DBS.schule) wechsle("schule");
    Baukasten.sichern(); $("sql").value = b.dataset.bsp;
    if (b.dataset.run) ausfuehren();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function waehleTab(name) {
  document.querySelectorAll(".tabs button").forEach(x => x.classList.toggle("on", x.dataset.tab === name));
  ["aufgaben", "tabellen", "befehle"].forEach(t => $("p-" + t).hidden = t !== name);
}

// ---------- Bedienung ----------
$("b-run").onclick = ausfuehren;
$("b-clear").onclick = () => { Baukasten.sichern(); $("sql").value = ""; };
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
document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => waehleTab(b.dataset.tab));

$("b-open").onclick = () => $("file").click();
$("file").onchange = async () => {
  const f = $("file").files[0]; if (!f) return;
  try {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const key = "datei-" + f.name.replace(/\W+/g, "_");
    const e = { key, def: { name: f.name.replace(/\.(db|sqlite3?|db3)$/i, ""), beschreibung: "Eigene Datei – nur hier im Browser geöffnet, nicht hochgeladen." }, aufgaben: [], bytes };
    e.db = neueDb(e);
    e.db.exec("SELECT name FROM sqlite_master LIMIT 1");
    e.info = leseVerineInfo(e.db);
    DBS[key] = e;
    fuelleAuswahl(); zeigeHome(); oeffneImEditor(key, "tabellen");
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
  Baukasten.init($("sql"));
  fuelleAuswahl(); zeigeBefehle(); zeigeHome(); wechsle(aktiv); zeigeSeite();
  $("loading").classList.add("weg");
})();
