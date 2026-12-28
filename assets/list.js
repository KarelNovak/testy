// Seznam testů dítěte podle předmětů, z tests.json.
(function () {
  var child = document.body.dataset.child, box = document.getElementById("seznam");
  try { localStorage.setItem("testy-dite", child); } catch (e) {}
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  fetch("../tests.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (all) {
    var mine = all.filter(function (t) { return t.child === child; });
    var subjects = Array.from(new Set(mine.map(function (t) { return t.subject; }))).sort(function (a, b) { return a.localeCompare(b, "cs"); });
    box.textContent = "";
    subjects.forEach(function (s) {
      box.append(el("h2", "", s));
      mine.filter(function (t) { return t.subject === s; }).sort(function (a, b) { return b.added.localeCompare(a.added); }).forEach(function (t) {
        var a = el("a", "test");
        a.href = "../" + (t.file ? t.file + "?dite=" + child : t.pdf);
        a.append(el("b", "", t.title), el("span", "", t.description));
        if (!t.file) a.append(document.createElement("br"), el("span", "print", "k tisku"));
        box.append(a);
      });
    });
  }).catch(function () { box.textContent = "Seznam testů se nepodařilo načíst. Zkus stránku obnovit."; });
})();
