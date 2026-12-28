// Zápis výsledků. Každý výsledek jde nejdřív do fronty v localStorage a smaže se až po potvrzení.
// V testu: <script src=".../log.js" data-child="mety" data-subject="Biologie" data-test="Měkkýši"></script>
//   TestLog.start()                          při začátku testu
//   TestLog.finish({score, total, wrong})    při výsledku, wrong = [{n, q}]
// Opakování chyb se nezapisuje, finish se při něm nevolá.
(function () {
  "use strict";
  var KEY = "testy-fronta", MAX = 200, NAMES = { mety: "Mety", andy: "Andy" };
  var meta = (document.currentScript && document.currentScript.dataset) || {};
  var startedAt = null, sending = null, memory = [];

  function read() {
    try { var q = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(q) ? q : []; } catch (e) { return memory; }
  }
  function write(q) {
    memory = q.slice(-MAX);
    try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) {}
  }
  function url() { return (window.TESTY_CONFIG && window.TESTY_CONFIG.scriptUrl) || ""; }
  function child() {
    var p = "";
    try { p = (new URLSearchParams(location.search).get("dite") || "").toLowerCase(); } catch (e) {}
    return NAMES[p] || NAMES[meta.child] || "";
  }
  function plain(html) {
    var d = new DOMParser().parseFromString(String(html == null ? "" : html), "text/html");
    return d.body.textContent.replace(/\s+/g, " ").trim();
  }
  function post(data) {
    return fetch(url(), { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(data), keepalive: true })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { if (!j.ok) throw new Error(j.error || "zápis selhal"); });
  }
  function flush() {
    if (sending) return sending;
    if (!url()) return Promise.resolve(false);
    function next() {
      var item = read()[0];
      if (!item) return true;
      return post(item.data).then(function () {
        write(read().filter(function (x) { return x.id !== item.id; }));
        return next();
      });
    }
    sending = Promise.resolve().then(next).catch(function () { return false; })
      .then(function (ok) { sending = null; return ok; });
    return sending;
  }
  function note(text) {
    var el = document.getElementById("testlog-stav");
    if (!el) {
      el = document.createElement("p");
      el.id = "testlog-stav";
      el.setAttribute("role", "status");
      el.style.cssText = "max-width:560px;margin:0 auto;padding:0 16px 24px;text-align:center;font-size:14px;color:var(--muted)";
      document.body.appendChild(el);
    }
    el.textContent = text;
  }

  window.TestLog = {
    start: function () { startedAt = new Date(); },
    finish: function (r) {
      try {
        var end = new Date(), start = startedAt || end;
        startedAt = null;
        var q = read();
        q.push({
          id: end.getTime() + "-" + Math.random().toString(36).slice(2),
          data: {
            child: child(), subject: meta.subject || "", test: meta.test || document.title,
            start: start.toISOString(), end: end.toISOString(),
            durationSec: Math.round((end - start) / 1000),
            score: r.score, total: r.total,
            wrong: (r.wrong || []).map(function (w) { return w.n + ". " + plain(w.q); }).join("\n")
          }
        });
        write(q);
        note("Ukládám výsledek…");
        // Když už běží starší odesílání, počkat na něj a pak ověřit, že je fronta prázdná.
        flush().then(function (ok) { return ok && read().length ? flush() : ok; })
          .then(function (ok) { note(ok ? "Výsledek je zapsaný." : "Výsledek je uložený v tomto zařízení a odešle se později."); });
      } catch (e) { /* zápis nesmí rozbít test */ }
    },
    flush: flush
  };
  // Hláška o zápisu patří jen k výsledku, další klepnutí ji schová (capture: dřív, než test vykreslí nový výsledek).
  document.addEventListener("click", function () { var el = document.getElementById("testlog-stav"); if (el) el.remove(); }, true);
  flush();
  window.addEventListener("online", flush);
})();
