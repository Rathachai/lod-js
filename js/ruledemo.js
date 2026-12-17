/* "Click a rule -> see an example graph" modal shared by the RDFS and OWL pages. */
(function (root) {
  var g, last, $ = function (id) { return document.getElementById(id); };
  function close() { $("demo").hidden = true; }
  function open(o) {
    last = o; $("demo").hidden = false;
    $("demoT").textContent = o.title;
    $("demoEq").innerHTML = o.eq.join("<br>");
    var r = o.compute(o.header + o.ttl);
    function fill(id, list, withRule) {
      var el = $(id);
      el.innerHTML = list.length ? list.map(function (t) {
        return "<div>" + t.text.replace(/&/g, "&amp;").replace(/</g, "&lt;") + (withRule ? ' <span class="dim">(' + t.rule + ")</span>" : "") + "</div>";
      }).join("") : '<div class="dim">none</div>';
    }
    fill("demoT_", r.tbox); fill("demoA_", r.abox); fill("demoInf", r.inferred, true);
    if (!g) g = Graph.create($("demoGraph"));
    g.render(r.graph);
    $("demoClose").focus();
  }
  $("demoX").onclick = $("demoClose").onclick = close;
  $("demo").addEventListener("click", function (e) { if (e.target === $("demo")) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("demo").hidden) close(); });
  $("demoLoad").onclick = function () { if (last) { last.load(last.ttl); close(); window.scrollTo({ top: 0, behavior: "smooth" }); } };
  root.RuleDemo = { open: open };
})(window);
