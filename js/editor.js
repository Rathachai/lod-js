/* Turtle editor with syntax highlighting overlay and error marking. */
(function (root) {
  var T = root.Turtle;
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function highlight(src) {
    var out = "", last = 0, toks;
    try { toks = T.tokenize(src); } catch (e) { toks = []; }
    toks.forEach(function (t) {
      out += esc(src.slice(last, t.i));
      var cls = { cm: "t-cm", kw: "t-kw", iri: "t-iri", str: "t-str", lang: "t-str", num: "t-num", dt: "t-kw" }[t.t] || "";
      if (t.t === "word") cls = t.v === "a" ? "t-a" : /^(true|false)$/.test(t.v) ? "t-num" : /^(prefix|base)$/i.test(t.v) ? "t-kw" : "";
      if (t.t === "pname" && /^[\w-]*:$/.test(t.v)) cls = "t-iri";
      out += cls ? '<span class="' + cls + '">' + esc(t.v) + "</span>" : esc(t.v);
      last = t.i + t.v.length;
    });
    return out + esc(src.slice(last)) + "\n";
  }
  function markError(src, e, H) {
    H = H || highlight;
    var lines = src.split("\n"), pos = 0;
    for (var i = 0; i < e.line - 1; i++) pos += lines[i].length + 1;
    pos += e.col;
    var len = Math.max(1, Math.min(e.len || 1, (lines[e.line - 1] || "").length - e.col || 1));
    return H(src.slice(0, pos)).replace(/\n$/, "") + '<span class="t-bad">' + esc(src.slice(pos, pos + len) || " ") + "</span>" + H(src.slice(pos + len));
  }
  function attach(ta, hl, onInput, hf) {
    var H = hf || highlight;
    function sync() { hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; }
    ta.addEventListener("scroll", sync);
    ta.addEventListener("input", function () { hl.innerHTML = H(ta.value); sync(); onInput(false); });
    ta.addEventListener("keydown", function (e) {
      if (e.key === "Tab") { e.preventDefault(); ta.setRangeText("  ", ta.selectionStart, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input")); }
    });
    return {
      ok: function () { hl.innerHTML = H(ta.value); sync(); },
      err: function (e) { hl.innerHTML = markError(ta.value, e, H); sync(); }
    };
  }
  root.Editor = { attach: attach, highlight: highlight, esc: esc };
})(window);
