// =====================================================================
//  BAUKASTEN
//  Befehle per Knopf und Dropdown in das Eingabefeld einsetzen.
//  Lücken sehen so aus: ‹tabelle› – tippe eine Lücke an, um sie zu
//  markieren, und wähle dann etwas aus einem Dropdown.
// =====================================================================

const VORLAGEN = [
  { name: "Daten anzeigen (SELECT)",       sql: "SELECT ‹spalten› FROM ‹tabelle›;" },
  { name: "Mit Bedingung (WHERE)",         sql: "SELECT ‹spalten› FROM ‹tabelle› WHERE ‹bedingung›;" },
  { name: "Sortiert (ORDER BY)",           sql: "SELECT ‹spalten› FROM ‹tabelle› ORDER BY ‹spalte› ASC;" },
  { name: "Die ersten n (LIMIT)",          sql: "SELECT ‹spalten› FROM ‹tabelle› ORDER BY ‹spalte› DESC LIMIT ‹anzahl›;" },
  { name: "Zählen pro Gruppe (GROUP BY)",  sql: "SELECT ‹spalte›, COUNT(*) FROM ‹tabelle› GROUP BY ‹spalte›;" },
  { name: "Gruppen filtern (HAVING)",      sql: "SELECT ‹spalte›, COUNT(*) FROM ‹tabelle› GROUP BY ‹spalte› HAVING COUNT(*) > ‹anzahl›;" },
  { name: "Tabellen verbinden (JOIN)",     sql: "SELECT ‹spalten›\nFROM ‹tabelle1›\nJOIN ‹tabelle2› ON ‹tabelle1.spalte› = ‹tabelle2.spalte›;" },
  { name: "Einfügen (INSERT)",             sql: "INSERT INTO ‹tabelle› (‹spalten›) VALUES (‹werte›);" },
  { name: "Ändern (UPDATE)",               sql: "UPDATE ‹tabelle› SET ‹spalte› = ‹wert› WHERE ‹bedingung›;" },
  { name: "Löschen (DELETE)",              sql: "DELETE FROM ‹tabelle› WHERE ‹bedingung›;" },
];

const SCHLUESSELWOERTER = ["SELECT", "*", "FROM", "WHERE", "AND", "OR", "NOT", "ORDER BY", "ASC", "DESC",
  "LIMIT", "GROUP BY", "HAVING", "JOIN", "ON", "DISTINCT", "AS", ",", "(", ")", ";"];

const VERGLEICHE = [
  ["=", "=  gleich"], ["<>", "<>  ungleich"], ["<", "<  kleiner"], [">", ">  größer"],
  ["<=", "<=  kleiner oder gleich"], [">=", ">=  größer oder gleich"],
  ["LIKE '‹muster›%'", "LIKE  Muster (beginnt mit …)"], ["IN (‹werte›)", "IN  ist einer von …"],
  ["BETWEEN ‹von› AND ‹bis›", "BETWEEN  liegt zwischen"], ["IS NULL", "IS NULL  ist leer"], ["IS NOT NULL", "IS NOT NULL  ist nicht leer"],
];

const FUNKTIONEN = [
  ["COUNT(*)", "COUNT(*)  Zeilen zählen"], ["COUNT(‹spalte›)", "COUNT(spalte)  Werte zählen"],
  ["SUM(‹spalte›)", "SUM  Summe"], ["AVG(‹spalte›)", "AVG  Durchschnitt"], ["MIN(‹spalte›)", "MIN  kleinster Wert"],
  ["MAX(‹spalte›)", "MAX  größter Wert"], ["ROUND(‹zahl›, 2)", "ROUND  runden"], ["UPPER(‹spalte›)", "UPPER  GROSSBUCHSTABEN"],
  ["LENGTH(‹spalte›)", "LENGTH  Textlänge"],
];

const Baukasten = (() => {
  let ta, db = null, auswahl = { start: 0, end: 0 }, letzteSpalte = null;
  const verlauf = [];
  const el = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const PH = /‹[^›]*›/;

  function merke() { auswahl = { start: ta.selectionStart, end: ta.selectionEnd }; }
  function sichern() { verlauf.push(ta.value); if (verlauf.length > 50) verlauf.shift(); }

  function waehle(s, e) {
    auswahl = { start: s, end: e };
    ta.setSelectionRange(s, e);
    if (document.activeElement !== ta && !istTouch()) ta.focus();
  }
  const istTouch = () => matchMedia("(pointer: coarse)").matches;

  // nächste Lücke ab Position markieren (am Ende wieder von vorne)
  function naechsteLuecke(ab = auswahl.end) {
    const v = ta.value;
    let m = v.slice(ab).match(PH), pos = m ? ab + m.index : -1;
    if (!m) { m = v.match(PH); pos = m ? m.index : -1; }
    if (m) waehle(pos, pos + m[0].length);
    return !!m;
  }

  function einsetzen(text) {
    sichern();
    const v = ta.value, { start, end } = auswahl;
    const markiert = v.slice(start, end);
    let t = text;
    if (!/^‹[^›]*›$/.test(markiert)) {
      const vor = v.slice(0, start), nach = v.slice(end);
      if (vor && !/[\s(]$/.test(vor) && !/^[,);]/.test(t)) t = " " + t;
      if (t === ",") t = ", ";
      else if (!/[\s(]$/.test(t) && (!nach || !/^[\s,);]/.test(nach))) t = t + " ";
    }
    ta.value = v.slice(0, start) + t + v.slice(end);
    const ende = start + t.length;
    // enthält der eingesetzte Text selbst eine Lücke? Dann diese markieren
    const inner = t.match(PH);
    if (inner) waehle(start + inner.index, start + inner.index + inner[0].length);
    else waehle(ende, ende);
    ta.dispatchEvent(new Event("input"));
  }

  function vorlage(sql) {
    if (ta.value.trim() && !confirm("Die Vorlage ersetzt deine bisherige Eingabe. Fortfahren?")) return;
    sichern();
    ta.value = sql;
    auswahl = { start: 0, end: 0 };
    naechsteLuecke(0);
  }

  // Antippen einer Lücke markiert sie komplett
  function lueckeUnterCursor() {
    const v = ta.value, p = ta.selectionStart;
    if (ta.selectionEnd !== p) return;
    const a = v.lastIndexOf("‹", p), b = v.indexOf("›", a);
    if (a !== -1 && b !== -1 && a <= p && p <= b + 1 && !v.slice(a, b).includes("\n")) waehle(a, b + 1);
  }

  function fuelle(id, platzhalter, optionen) {
    el(id).innerHTML = `<option value="">${platzhalter}</option>` + optionen;
  }

  function aktualisiere(neueDb) {
    db = neueDb;
    const tab = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'verine_%' ORDER BY name");
    const tabellen = tab.length ? tab[0].values.map(v => v[0]) : [];
    fuelle("bk-tabelle", "Tabelle ▾", tabellen.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join(""));
    fuelle("bk-spalte", "Spalte ▾", tabellen.map(t => {
      const sp = db.exec(`PRAGMA table_info("${t.replace(/"/g, '""')}")`)[0]?.values || [];
      return `<optgroup label="${esc(t)}">${sp.map(c => `<option value="${esc(t)}|${esc(c[1])}">${esc(c[1])}</option>`).join("")}</optgroup>`;
    }).join(""));
    letzteSpalte = null;
    fuelle("bk-wert", "Wert ▾ (erst Spalte wählen)", "");
  }

  function fuelleWerte(tabelle, spalte) {
    try {
      const q = `SELECT DISTINCT "${spalte.replace(/"/g, '""')}" FROM "${tabelle.replace(/"/g, '""')}" WHERE "${spalte.replace(/"/g, '""')}" IS NOT NULL ORDER BY 1 LIMIT 60`;
      const r = db.exec(q);
      const werte = r.length ? r[0].values.map(v => v[0]) : [];
      fuelle("bk-wert", `Wert aus „${esc(spalte)}“ ▾`, werte.map(w => {
        const sql = typeof w === "number" ? String(w) : "'" + String(w).replace(/'/g, "''") + "'";
        return `<option value="${esc(sql)}">${esc(String(w).slice(0, 40))}</option>`;
      }).join(""));
    } catch { fuelle("bk-wert", "Wert ▾", ""); }
  }

  function init(textarea) {
    ta = textarea;
    ["select", "keyup", "click", "input", "blur", "focus"].forEach(e => ta.addEventListener(e, merke));
    ta.addEventListener("click", () => { lueckeUnterCursor(); merke(); });

    fuelle("bk-vorlage", "Befehl wählen ▾", VORLAGEN.map((v, i) => `<option value="${i}">${esc(v.name)}</option>`).join(""));
    fuelle("bk-vergleich", "Vergleich ▾", VERGLEICHE.map(([w, n]) => `<option value="${esc(w)}">${esc(n)}</option>`).join(""));
    fuelle("bk-funktion", "Funktion ▾", FUNKTIONEN.map(([w, n]) => `<option value="${esc(w)}">${esc(n)}</option>`).join(""));
    el("bk-woerter").innerHTML = SCHLUESSELWOERTER.map(w => `<button type="button" class="chip" data-w="${esc(w)}">${esc(w)}</button>`).join("");

    // Bei Knöpfen den Fokus nicht verlieren (sonst springt der Cursor)
    el("bk-woerter").addEventListener("mousedown", e => e.preventDefault());
    el("bk-woerter").addEventListener("click", e => { const b = e.target.closest(".chip"); if (b) einsetzen(b.dataset.w); });

    el("bk-vorlage").onchange = e => { const v = VORLAGEN[e.target.value]; e.target.value = ""; if (v) vorlage(v.sql); };
    el("bk-tabelle").onchange = e => { const t = e.target.value; e.target.value = ""; if (t) einsetzen(t); };
    el("bk-spalte").onchange = e => {
      const v = e.target.value; e.target.value = ""; if (!v) return;
      const [t, s] = v.split("|");
      const mitTabelle = /\bJOIN\b/i.test(ta.value) || /tabelle1|tabelle2/.test(ta.value.slice(auswahl.start, auswahl.end));
      einsetzen(mitTabelle ? `${t}.${s}` : s);
      letzteSpalte = { t, s }; fuelleWerte(t, s);
    };
    el("bk-vergleich").onchange = e => { const v = e.target.value; e.target.value = ""; if (v) einsetzen(v); };
    el("bk-funktion").onchange = e => { const v = e.target.value; e.target.value = ""; if (v) einsetzen(v); };
    el("bk-wert").onchange = e => { const v = e.target.value; e.target.value = ""; if (v) einsetzen(v); };
    el("bk-luecke").onclick = () => { if (!naechsteLuecke()) alert("Keine Lücken ‹…› mehr im Befehl."); };
    el("bk-zurueck").onclick = () => { if (verlauf.length) { ta.value = verlauf.pop(); merke(); } };
    ["bk-luecke", "bk-zurueck"].forEach(id => el(id).addEventListener("mousedown", e => e.preventDefault()));
  }

  return { init, aktualisiere, hatLuecken: () => PH.test(ta.value), sichern };
})();
