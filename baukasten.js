// =====================================================================
//  BAUKASTEN (wie bei SQLverine)
//  Befehle werden aus Bausteinen zusammengesetzt. Jeder Baustein hat
//  leere Felder ___ . Ein Feld antippen → unten erscheinen passende
//  Möglichkeiten (Tabellen, Spalten, Vergleiche, Werte …).
// =====================================================================

const BAUSTEINE = {
  select:  { teile: ["SELECT", { art: "spalten" }, "FROM", { art: "tabelle" }], rang: 0, start: true },
  insert:  { teile: ["INSERT INTO", { art: "tabelle" }, "(", { art: "spalten", ohneStern: true }, ") VALUES (", { art: "werte" }, ")"], rang: 0, start: true },
  update:  { teile: ["UPDATE", { art: "tabelle" }, "SET", { art: "spalte" }, "=", { art: "wert" }], rang: 0, start: true },
  delete:  { teile: ["DELETE FROM", { art: "tabelle" }], rang: 0, start: true },
  join:    { teile: ["JOIN", { art: "tabelle" }, "ON", { art: "spalte" }, "=", { art: "spalte" }], rang: 1, mehrfach: true, nach: ["select"] },
  where:   { teile: ["WHERE", { art: "spalte" }, { art: "op" }, { art: "wert" }], rang: 2, nach: ["select", "update", "delete"] },
  and:     { teile: ["AND", { art: "spalte" }, { art: "op" }, { art: "wert" }], rang: 3, mehrfach: true, braucht: "where" },
  or:      { teile: ["OR", { art: "spalte" }, { art: "op" }, { art: "wert" }], rang: 3, mehrfach: true, braucht: "where" },
  groupby: { teile: ["GROUP BY", { art: "spalte" }], rang: 4, nach: ["select"] },
  having:  { teile: ["HAVING", { art: "agg" }, { art: "op" }, { art: "wert" }], rang: 5, braucht: "groupby" },
  orderby: { teile: ["ORDER BY", { art: "spalte" }, { art: "richtung", standard: "ASC" }], rang: 6, nach: ["select"] },
  limit:   { teile: ["LIMIT", { art: "zahl" }], rang: 7, nach: ["select"] },
};

const VERGLEICHE = ["=", "<>", "<", ">", "<=", ">=", "LIKE", "IS NULL", "IS NOT NULL"];
const FUNKTIONEN = ["COUNT", "SUM", "AVG", "MIN", "MAX"];
const FELD_TITEL = {
  tabelle: "Tabelle wählen", spalten: "Spalten wählen", spalte: "Spalte wählen", op: "Vergleich wählen",
  wert: "Wert eingeben oder wählen", zahl: "Anzahl eingeben", richtung: "Sortierrichtung", agg: "Funktion wählen", werte: "Werte eingeben",
};

const Baukasten = (() => {
  let db = null;
  let befehl = [];          // Liste von Bausteinen: { typ, felder: { teilIndex: wert } }
  let auswahl = null;       // { b: bausteinIndex, t: teilIndex } oder { b, ganz: true }
  let wartendeFunktion = null;
  let onAenderung = () => {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const qn = n => '"' + String(n).replace(/"/g, '""') + '"';

  // ---------- Hilfen zur Datenbank ----------
  function tabellen() {
    const r = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'verine_%' ORDER BY name");
    return r.length ? r[0].values.map(v => v[0]) : [];
  }
  function spaltenVon(t) {
    try { return (db.exec(`PRAGMA table_info(${qn(t)})`)[0]?.values || []).map(c => c[1]); } catch { return []; }
  }
  function tabellenImBefehl() {
    const l = [];
    befehl.forEach(b => BAUSTEINE[b.typ].teile.forEach((t, i) => { if (t.art === "tabelle" && b.felder[i]) l.push(b.felder[i]); }));
    return [...new Set(l)];
  }
  const mitJoin = () => befehl.some(b => b.typ === "join");

  // ---------- Bausteine einfügen / löschen ----------
  function verfuegbar() {
    const typen = befehl.map(b => b.typ);
    const start = befehl[0]?.typ;
    if (!start) return Object.keys(BAUSTEINE).filter(k => BAUSTEINE[k].start);
    return Object.keys(BAUSTEINE).filter(k => {
      const d = BAUSTEINE[k];
      if (d.start) return false;
      if (d.nach && !d.nach.includes(start)) return false;
      if (d.braucht && !typen.includes(d.braucht)) return false;
      if (!d.mehrfach && typen.includes(k)) return false;
      return true;
    });
  }

  function fuegeEin(typ) {
    const d = BAUSTEINE[typ], neu = { typ, felder: {} };
    d.teile.forEach((t, i) => { if (typeof t === "object") neu.felder[i] = t.standard ?? (["spalten", "werte"].includes(t.art) ? [] : null); });
    if (d.start) befehl = [neu];
    else {
      let pos = befehl.length;
      for (let i = 0; i < befehl.length; i++) if (BAUSTEINE[befehl[i].typ].rang > d.rang) { pos = i; break; }
      befehl.splice(pos, 0, neu);
    }
    const b = befehl.indexOf(neu);
    naechstesLeeresFeld();
    if (!auswahl) auswahl = { b, ganz: true };
    zeichne();
  }

  const leer = w => w === null || w === undefined || (Array.isArray(w) && !w.length);

  function loeschen() {
    if (!befehl.length) return;
    if (!auswahl) auswahl = { b: befehl.length - 1, ganz: true };
    const bs = befehl[auswahl.b];
    if (!auswahl.ganz) {
      const w = bs.felder[auswahl.t], art = BAUSTEINE[bs.typ].teile[auswahl.t].art;
      if (Array.isArray(w) && w.length) { w.pop(); zeichne(); return; }
      if (!leer(w) && art !== "richtung") { bs.felder[auswahl.t] = null; zeichne(); return; }
      auswahl = { b: auswahl.b, ganz: true }; zeichne(); return;   // leeres Feld: erst den ganzen Baustein markieren
    }
    if (BAUSTEINE[bs.typ].start) befehl = [];
    else {
      befehl.splice(auswahl.b, 1);
      // abhängige Bausteine mit entfernen
      const typen = befehl.map(b => b.typ);
      befehl = befehl.filter(b => !BAUSTEINE[b.typ].braucht || typen.includes(BAUSTEINE[b.typ].braucht));
    }
    auswahl = null; zeichne();
  }

  // ---------- Felder füllen ----------
  function setze(wert) {
    if (!auswahl || auswahl.ganz) return;
    const bs = befehl[auswahl.b], teil = BAUSTEINE[bs.typ].teile[auswahl.t];
    if (Array.isArray(bs.felder[auswahl.t])) {
      if (wert === "*") bs.felder[auswahl.t] = ["*"];
      else { bs.felder[auswahl.t] = bs.felder[auswahl.t].filter(x => x !== "*"); bs.felder[auswahl.t].push(wert); }
      zeichne(); return;   // Listen bleiben markiert → weitere Spalten/Werte möglich
    }
    bs.felder[auswahl.t] = wert;
    if (teil.art === "op" && /IS (NOT )?NULL/.test(wert)) bs.felder[auswahl.t + 1] = "";
    else if (teil.art === "op" && bs.felder[auswahl.t + 1] === "") bs.felder[auswahl.t + 1] = null;
    naechstesLeeresFeld();
    zeichne();
  }

  function naechstesLeeresFeld() {
    // zuerst leere Tabellen-Felder, damit danach nur deren Spalten angeboten werden
    for (let b = 0; b < befehl.length; b++) {
      const teile = BAUSTEINE[befehl[b].typ].teile;
      for (let t = 0; t < teile.length; t++)
        if (typeof teile[t] === "object" && teile[t].art === "tabelle" && leer(befehl[b].felder[t])) { auswahl = { b, t }; return; }
    }
    for (let b = 0; b < befehl.length; b++) {
      const teile = BAUSTEINE[befehl[b].typ].teile;
      for (let t = 0; t < teile.length; t++)
        if (typeof teile[t] === "object" && leer(befehl[b].felder[t])) { auswahl = { b, t }; return; }
    }
    auswahl = null;
  }

  function alsWert(text, immerText) {
    const s = text.trim();
    if (!immerText && /^-?\d+(\.\d+)?$/.test(s)) return s;
    return "'" + s.replace(/'/g, "''") + "'";
  }

  // ---------- SQL erzeugen ----------
  function sql(mitLuecken = false) {
    return befehl.map(b => {
      const teile = BAUSTEINE[b.typ].teile;
      return teile.map((t, i) => {
        if (typeof t === "string") return t;
        const w = b.felder[i];
        if (w === "") return null;               // z. B. Wert nach IS NULL
        if (leer(w)) return mitLuecken ? "___" : null;
        return Array.isArray(w) ? w.join(", ") : w;
      }).filter(x => x !== null).join(" ").replace(/\( /g, "(").replace(/ \)/g, ")");
    }).join("\n") + (befehl.length ? ";" : "");
  }
  const vollstaendig = () => befehl.length && befehl.every(b =>
    BAUSTEINE[b.typ].teile.every((t, i) => typeof t === "string" || !leer(b.felder[i]) || b.felder[i] === ""));

  // ---------- Anzeige ----------
  function zeichne() {
    const anz = $("anzeige");
    if (!befehl.length) {
      anz.innerHTML = `<span class="platzhalter">Tippe unten auf einen Baustein, z. B. <b>SELECT ___ FROM ___</b></span>`;
    } else {
      anz.innerHTML = befehl.map((b, bi) => {
        const teile = BAUSTEINE[b.typ].teile;
        const ganz = auswahl && auswahl.b === bi && auswahl.ganz;
        return `<div class="zeile ${ganz ? "markiert" : ""}" data-b="${bi}">` + teile.map((t, ti) => {
          if (typeof t === "string") return `<span class="kw" data-b="${bi}">${esc(t)}</span>`;
          const w = b.felder[ti];
          if (w === "") return "";
          const an = auswahl && auswahl.b === bi && auswahl.t === ti;
          const txt = leer(w) ? "___" : (Array.isArray(w) ? w.join(", ") : w);
          return `<span class="feld f-${t.art} ${leer(w) ? "luecke" : ""} ${an ? "aktiv" : ""}" data-b="${bi}" data-t="${ti}">${esc(txt)}</span>`;
        }).join(" ") + (bi === befehl.length - 1 ? `<span class="kw">;</span>` : "") + `</div>`;
      }).join("");
    }
    anz.querySelectorAll(".feld").forEach(f => f.onclick = e => { e.stopPropagation(); auswahl = { b: +f.dataset.b, t: +f.dataset.t }; wartendeFunktion = null; zeichne(); });
    anz.querySelectorAll(".kw[data-b]").forEach(k => k.onclick = e => { e.stopPropagation(); auswahl = { b: +k.dataset.b, ganz: true }; zeichne(); });
    zeichneOptionen();
    zeichneBausteine();
    onAenderung();
  }

  function knopf(text, wert, cls = "") { return `<button type="button" class="opt ${cls}" data-w="${esc(wert)}">${esc(text)}</button>`; }

  function zeichneOptionen() {
    const box = $("optionen");
    if (!auswahl || auswahl.ganz) {
      box.innerHTML = auswahl?.ganz ? `<div class="opt-titel">Baustein markiert – mit ⌫ löschen.</div>` : "";
      box.hidden = !auswahl;
      return;
    }
    box.hidden = false;
    const bs = befehl[auswahl.b], teile = BAUSTEINE[bs.typ].teile, teil = teile[auswahl.t];
    const imBefehl = tabellenImBefehl(), qual = mitJoin();
    const spaltenKnoepfe = () => {
      if (!imBefehl.length) return `<div class="opt-hinweis">Wähle zuerst die Tabelle aus – dann erscheinen hier ihre Spalten.</div>
        <button type="button" class="btn primary" id="zur-tabelle">Zur Tabelle ___</button>`;
      return imBefehl.map(t => `<div class="opt-gruppe">${imBefehl.length > 1 ? `<span>${esc(t)}</span>` : ""}${spaltenVon(t).map(c => knopf(c, qual ? `${t}.${c}` : c, "c-spalte")).join("")}</div>`).join("");
    };
    let html = `<div class="opt-titel">${FELD_TITEL[teil.art]}</div>`;

    if (teil.art === "tabelle") {
      html += tabellen().map(t => knopf(t, t, "c-tabelle")).join("");
    } else if (teil.art === "spalten") {
      if (wartendeFunktion) html += `<div class="opt-hinweis">${wartendeFunktion}( … ) – jetzt eine Spalte wählen:</div>` + spaltenKnoepfe();
      else {
        if (!teil.ohneStern && imBefehl.length) html += knopf("* (alle Spalten)", "*", "c-op");
        html += spaltenKnoepfe();
        if (!teil.ohneStern && imBefehl.length) html += `<div class="opt-gruppe"><span>Funktionen</span>${knopf("COUNT(*)", "COUNT(*)", "c-fn")}${FUNKTIONEN.map(f => `<button type="button" class="opt c-fn" data-fn="${f}">${f}( … )</button>`).join("")}</div>`;
        if (bs.felder[auswahl.t].length) html += `<div class="opt-hinweis">Tippe weitere Spalten an, um sie hinzuzufügen. ⌫ entfernt die letzte.</div>`;
      }
    } else if (teil.art === "spalte") {
      html += spaltenKnoepfe();
    } else if (teil.art === "agg") {
      if (wartendeFunktion) html += `<div class="opt-hinweis">${wartendeFunktion}( … ) – jetzt eine Spalte wählen:</div>` + spaltenKnoepfe();
      else html += knopf("COUNT(*)", "COUNT(*)", "c-fn") + FUNKTIONEN.map(f => `<button type="button" class="opt c-fn" data-fn="${f}">${f}( … )</button>`).join("");
    } else if (teil.art === "op") {
      html += VERGLEICHE.map(v => knopf(v, v, "c-op")).join("");
    } else if (teil.art === "richtung") {
      html += knopf("ASC – aufsteigend", "ASC", "c-kw") + knopf("DESC – absteigend", "DESC", "c-kw");
    } else if (teil.art === "zahl") {
      html += `<div class="opt-eingabe"><input type="number" id="opt-in" inputmode="numeric" placeholder="z. B. 5" min="0"><button type="button" class="btn primary" id="opt-ok">Einsetzen</button></div>` +
        [1, 3, 5, 10].map(n => knopf(String(n), String(n), "c-wert")).join("");
    } else if (teil.art === "wert" || teil.art === "werte") {
      const istLike = teil.art === "wert" && bs.felder[auswahl.t - 1] === "LIKE";
      html += `<div class="opt-eingabe"><input type="text" id="opt-in" placeholder="${istLike ? "Muster, z. B. L%" : "Text oder Zahl eingeben"}" autocapitalize="off" autocorrect="off" spellcheck="false">
        <button type="button" class="btn primary" id="opt-ok">Einsetzen</button></div>`;
      if (istLike) html += `<div class="opt-hinweis">% steht für beliebig viele Zeichen, _ für genau ein Zeichen.</div>`;
      // passende Werte der Spalte davor anbieten
      let spalte = null;
      if (teil.art === "wert" && teile[auswahl.t - 2]?.art === "spalte") spalte = bs.felder[auswahl.t - 2];
      if (spalte && !istLike) {
        const [t, c] = spalte.includes(".") ? spalte.split(".") : [imBefehl.find(t => spaltenVon(t).includes(spalte)) || imBefehl[0], spalte];
        try {
          const r = db.exec(`SELECT DISTINCT ${qn(c)} FROM ${qn(t)} WHERE ${qn(c)} IS NOT NULL ORDER BY 1 LIMIT 40`);
          const werte = r.length ? r[0].values.map(v => v[0]) : [];
          if (werte.length) html += `<div class="opt-gruppe"><span>Werte aus „${esc(c)}“</span>${werte.map(w =>
            knopf(String(w).slice(0, 30), typeof w === "number" ? String(w) : "'" + String(w).replace(/'/g, "''") + "'", "c-wert")).join("")}</div>`;
        } catch { }
      }
      if (teil.art === "werte" && bs.felder[auswahl.t].length) html += `<div class="opt-hinweis">Gib den nächsten Wert ein – in derselben Reihenfolge wie die Spalten. ⌫ entfernt den letzten.</div>`;
    }
    box.innerHTML = html;

    box.querySelectorAll(".opt[data-w]").forEach(o => o.onclick = () => {
      let w = o.dataset.w;
      if (wartendeFunktion) { w = `${wartendeFunktion}(${w})`; wartendeFunktion = null; }
      setze(w);
    });
    box.querySelectorAll(".opt[data-fn]").forEach(o => o.onclick = () => { wartendeFunktion = o.dataset.fn; zeichneOptionen(); });
    const zt = $("zur-tabelle");
    if (zt) zt.onclick = () => { naechstesLeeresFeld(); zeichne(); };
    const inp = $("opt-in");
    if (inp) {
      const ok = () => {
        if (!inp.value.trim()) return;
        const like = bs.felder[auswahl.t - 1] === "LIKE";
        setze(teil.art === "zahl" ? String(parseInt(inp.value, 10) || 0) : alsWert(inp.value, like));
      };
      $("opt-ok").onclick = ok;
      inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); ok(); } };
    }
  }

  function zeichneBausteine() {
    const frei = new Set(verfuegbar());
    const reihenfolge = befehl.length ? ["join", "where", "and", "or", "groupby", "having", "orderby", "limit"] : ["select", "insert", "update", "delete"];
    $("bausteine").innerHTML = reihenfolge.map(k => {
      const teile = BAUSTEINE[k].teile.map(t => typeof t === "string" ? `<b>${esc(t)}</b>` : `<i>___</i>`).join(" ");
      return `<button type="button" class="baustein ${frei.has(k) ? "" : "aus"}" data-k="${k}" ${frei.has(k) ? "" : "disabled"}>${teile}</button>`;
    }).join("");
    $("bausteine").querySelectorAll(".baustein:not(.aus)").forEach(b => b.onclick = () => fuegeEin(b.dataset.k));
  }

  // ---------- öffentliche Schnittstelle ----------
  return {
    init(cb) { onAenderung = cb || onAenderung; zeichne(); },
    setzeDb(neueDb) { db = neueDb; zeichne(); },
    leeren() { befehl = []; auswahl = null; wartendeFunktion = null; zeichne(); },
    loeschen,
    sql,
    vollstaendig,
    istLeer: () => !befehl.length,
  };
})();
