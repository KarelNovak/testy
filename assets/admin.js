// Přehled výsledků. Data z tabulky vypisovat jen přes textContent, zapisovat do ní může kdokoli.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var rows = [], FILTERS = [["fChild", "child"], ["fSubject", "subject"], ["fTest", "test"]];
  var COLORS = { Mety: "var(--s-mety)", Andy: "var(--s-andy)" };
  var date = function (d) { return d.toLocaleString("cs-CZ", { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }); };
  var dur = function (s) { return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

  $("login").addEventListener("submit", function (e) {
    e.preventDefault();
    var url = window.TESTY_CONFIG.scriptUrl;
    if (!url) return say("Chybí adresa Apps Scriptu v assets/config.js.", true);
    say("Načítám…");
    fetch(url + "?key=" + encodeURIComponent($("pin").value)).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) return say(j.error || "Data se nepodařilo načíst.", true);
      rows = j.rows.map(function (r) {
        return { when: new Date(r["Konec"] || r["Zapsáno"]), child: String(r["Dítě"]), subject: String(r["Předmět"]), test: String(r["Test"]),
          sec: Number(r["Doba (s)"]) || 0, score: Number(r["Body"]) || 0, total: Number(r["Celkem"]) || 0, pct: Number(r["Procenta"]) || 0, wrong: String(r["Chybné otázky"] || "") };
      }).filter(function (r) { return !isNaN(r.when); }).sort(function (a, b) { return a.when - b.when; });
      $("login").hidden = true; $("pin").value = "";
      $("data").hidden = false;
      render();
    }).catch(function () { say("Data se nepodařilo načíst. Zkontroluj připojení a adresu Apps Scriptu.", true); });
  });
  function say(t, err) { $("msg").textContent = t; $("msg").className = err ? "err" : "msg"; }
  FILTERS.forEach(function (f) { $(f[0]).addEventListener("change", render); });

  function render() {
    var list = rows;
    FILTERS.forEach(function (f) {               // každý filtr nabízí jen to, co zbylo po předchozích
      var s = $(f[0]), old = s.value, vals = Array.from(new Set(list.map(function (r) { return r[f[1]]; }))).sort(function (a, b) { return a.localeCompare(b, "cs"); });
      s.replaceChildren(new Option("Vše", ""));
      vals.forEach(function (v) { if (v) s.add(new Option(v, v)); });
      s.value = vals.includes(old) ? old : "";
      if (s.value) list = list.filter(function (r) { return r[f[1]] === s.value; });
    });
    say(list.length ? "Počet pokusů: " + list.length : "Zatím žádné výsledky.");
    $("rows").replaceChildren.apply($("rows"), list.slice().reverse().map(function (r) {
      var tr = document.createElement("tr");
      [[date(r.when)], [r.child], [r.subject], [r.test], [dur(r.sec), "num"], [r.score + " / " + r.total, "num"], [r.pct, "num"], [r.wrong || "bez chyby", "wrong"]].forEach(function (c) {
        var td = document.createElement("td"); td.textContent = c[0]; if (c[1]) td.className = c[1]; tr.append(td);
      });
      return tr;
    }));
    chart(list);
  }

  function svg(tag, at, text) {
    var n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in at) n.setAttribute(k, at[k]);
    if (text != null) n.textContent = text;
    return n;
  }
  function chart(list) {
    var W = Math.max(300, $("chart").clientWidth), H = 240, L = 34, R = 14, T = 12, B = 28;
    var root = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Vývoj skóre v čase, hodnoty jsou v tabulce níže" });
    var t0 = list.length ? +list[0].when : 0, t1 = list.length ? +list[list.length - 1].when : 1;
    var x = function (d) { return t1 === t0 ? (L + W - R) / 2 : L + (d - t0) / (t1 - t0) * (W - L - R); };
    var y = function (p) { return T + (100 - p) / 100 * (H - T - B); };
    [0, 25, 50, 75, 100].forEach(function (p) {
      root.append(svg("line", { x1: L, x2: W - R, y1: y(p), y2: y(p), style: "stroke:var(--line)" }), svg("text", { x: L - 8, y: y(p) + 4, "text-anchor": "end" }, p));
    });
    var day = function (d) { return new Date(d).toLocaleDateString("cs-CZ"); };
    if (list.length) {
      if (day(t0) === day(t1)) root.append(svg("text", { x: (L + W - R) / 2, y: H - 6, "text-anchor": "middle" }, day(t0)));
      else root.append(svg("text", { x: L, y: H - 6 }, day(t0)), svg("text", { x: W - R, y: H - 6, "text-anchor": "end" }, day(t1)));
    }
    var kids = Array.from(new Set(list.map(function (r) { return r.child; }))), pts = [];
    kids.forEach(function (k) {
      var own = list.filter(function (r) { return r.child === k; }), color = COLORS[k] || "var(--muted)";
      root.append(svg("path", { d: own.map(function (r, i) { return (i ? "L" : "M") + x(+r.when) + " " + y(r.pct); }).join(""), style: "fill:none;stroke-width:2;stroke-linejoin:round;stroke:" + color }));
      own.forEach(function (r) {
        root.append(svg("circle", { cx: x(+r.when), cy: y(r.pct), r: 5, style: "stroke:var(--card);stroke-width:2;fill:" + color }));
        pts.push({ x: x(+r.when), y: y(r.pct), r: r });
      });
    });
    $("legend").replaceChildren.apply($("legend"), kids.length < 2 ? [] : kids.map(function (k) {
      var s = document.createElement("span"), i = document.createElement("i"); i.style.background = COLORS[k] || "var(--muted)"; s.append(i, k); return s;
    }));
    var tip = $("tip"); tip.hidden = true;
    root.addEventListener("pointermove", show); root.addEventListener("pointerdown", show);
    root.addEventListener("pointerleave", function () { tip.hidden = true; });
    function show(e) {
      if (!pts.length) return;
      var b = root.getBoundingClientRect(), mx = (e.clientX - b.left) * W / b.width, my = (e.clientY - b.top) * H / b.height;
      var p = pts.reduce(function (a, c) { return Math.hypot(c.x - mx, c.y - my) < Math.hypot(a.x - mx, a.y - my) ? c : a; });
      tip.textContent = p.r.child + ": " + p.r.pct + " % (" + p.r.score + " / " + p.r.total + ")\n" + p.r.test + "\n" + date(p.r.when);
      tip.hidden = false;
      var host = root.parentNode;
      tip.style.left = Math.max(4, Math.min(host.offsetLeft + p.x + 12, host.offsetLeft + W - tip.offsetWidth)) + "px";
      tip.style.top = host.offsetTop + p.y + 12 + "px";
    }
    $("chart").replaceChildren(root);
  }
  window.addEventListener("resize", function () { if (!$("data").hidden) render(); });
})();
